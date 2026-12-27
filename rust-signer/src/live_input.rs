//! BUILD_LIVE_INPUT: verify a real RingCT deposit output and construct the
//! `build_tx` input stream from chain-supplied get_outs ring members.
use monero_wallet::ed25519::{Commitment, CompressedPoint, Scalar as MScalar};
use monero_wallet::ringct::EncryptedAmount;
use monero_wallet::transaction::{Pruned, Transaction};

use crate::crypto::keccak256;

fn take<'a>(buf: &'a [u8], off: &mut usize, n: usize) -> Result<&'a [u8], i32> {
  let end = off.checked_add(n).ok_or(-2)?;
  if end > buf.len() {
    return Err(-2);
  }
  let s = &buf[*off .. end];
  *off = end;
  Ok(s)
}

fn varint(n: u64, out: &mut Vec<u8>) {
  let mut v = n;
  while v >= 0x80 {
    out.push(((v & 0x7f) as u8) | 0x80);
    v >>= 7;
  }
  out.push(v as u8);
}

fn u32le(b: &[u8]) -> u32 {
  u32::from_le_bytes([b[0], b[1], b[2], b[3]])
}

fn u64le(b: &[u8]) -> u64 {
  u64::from_le_bytes(b[.. 8].try_into().unwrap())
}

fn hash_scalar(data: &[u8]) -> MScalar {
  MScalar::hash(data)
}

fn ms_bytes(s: MScalar) -> [u8; 32] {
  let mut v = Vec::new();
  s.write(&mut v).expect("scalar write");
  let mut out = [0u8; 32];
  out.copy_from_slice(&v);
  out
}

fn extract_tx_keys(extra: &[u8]) -> Result<(Vec<[u8; 32]>, Vec<[u8; 32]>), i32> {
  let mut i = 0usize;
  let mut primary: Option<[u8; 32]> = None;
  let mut extra_keys: Vec<[u8; 32]> = Vec::new();
  while i < extra.len() {
    let tag = extra[i];
    i += 1;
    match tag {
      0 => continue,
      1 => {
        let b: [u8; 32] = extra.get(i .. i + 32).ok_or(-2)?.try_into().unwrap();
        i += 32;
        if primary.is_none() {
          primary = Some(b);
        }
      }
      2 | 3 => {
        // Both tx_extra_nonce (0x02) and merge-mining (0x03) carry varint lengths.
        let mut val = 0u64;
        let mut shift = 0;
        loop {
          if i >= extra.len() || shift > 63 {
            return Err(-2);
          }
          let b = extra[i];
          i += 1;
          val |= ((b & 0x7f) as u64) << shift;
          if b & 0x80 == 0 {
            break;
          }
          shift += 7;
        }
        let len = usize::try_from(val).map_err(|_| -2)?;
        if tag == 2 && len > 255 {
          return Err(-2);
        }
        let next = i.checked_add(len).ok_or(-2)?;
        if next > extra.len() {
          return Err(-2);
        }
        i = next;
      }
      4 => {
        let mut count = 0u64;
        let mut shift = 0;
        loop {
          if i >= extra.len() || shift > 63 {
            return Err(-2);
          }
          let b = extra[i];
          i += 1;
          count |= ((b & 0x7f) as u64) << shift;
          if b & 0x80 == 0 {
            break;
          }
          shift += 7;
        }
        if count > 256 {
          return Err(-2);
        }
        for _ in 0 .. count {
          let end = i.checked_add(32).ok_or(-2)?;
          let b: [u8; 32] = extra.get(i .. end).ok_or(-2)?.try_into().unwrap();
          i = end;
          extra_keys.push(b);
        }
      }
      0xDE => {
        let mut count = 0u64;
        let mut shift = 0;
        loop {
          if i >= extra.len() || shift > 63 {
            return Err(-2);
          }
          let b = extra[i];
          i += 1;
          count |= ((b & 0x7f) as u64) << shift;
          if b & 0x80 == 0 {
            break;
          }
          shift += 7;
        }
        let len = usize::try_from(count).map_err(|_| -2)?;
        i = i.checked_add(len).ok_or(-2)?;
      }
      _ => return Err(-2),
    }
    if i > extra.len() {
      return Err(-2);
    }
  }
  let primary = primary.ok_or(-2)?;
  Ok((vec![primary], extra_keys))
}

fn eight_ecdh(tx_key: &[u8; 32], view: &curve25519_dalek::scalar::Scalar) -> Result<[u8; 32], i32> {
  use curve25519_dalek::traits::Identity as _;
  let pt = curve25519_dalek::edwards::CompressedEdwardsY(*tx_key)
    .decompress()
    .ok_or(-2)?;
  if pt.mul_by_cofactor() == curve25519_dalek::edwards::EdwardsPoint::identity() {
    return Err(-2);
  }
  let d = pt * view;
  Ok(d.mul_by_cofactor().compress().to_bytes())
}

pub fn monero_tx_hash(tx_blob: &[u8]) -> Result<[u8; 32], i32> {
  if tx_blob.is_empty() {
    return Err(-1);
  }
  let mut rd = &tx_blob[..];
  let tx: Transaction = Transaction::read(&mut rd).map_err(|_| -2)?;
  if !rd.is_empty() {
    return Err(-2);
  }
  Ok(tx.hash())
}

fn decrypt_commitment(shared: MScalar, enc: &EncryptedAmount) -> Result<(MScalar, u64), i32> {
  let shared_bytes = ms_bytes(shared);
  match enc {
    EncryptedAmount::Compact { amount } => {
      let mut mask_in = b"commitment_mask".to_vec();
      mask_in.extend_from_slice(&shared_bytes);
      let mask = hash_scalar(&mask_in);
      let mut amount_in = b"amount".to_vec();
      amount_in.extend_from_slice(&shared_bytes);
      let amount_mask = keccak256(&amount_in);
      let amount_u64 = u64::from_le_bytes((*amount).into()) ^ u64::from_le_bytes(amount_mask[.. 8].try_into().unwrap());
      Ok((mask, amount_u64))
    }
    EncryptedAmount::Original { mask, amount } => {
      let mask_shared = hash_scalar(&shared_bytes);
      let mask_shared_b = ms_bytes(mask_shared);
      let amount_shared = hash_scalar(&mask_shared_b);
      let amount_shared_b = ms_bytes(amount_shared);
      let m = curve25519_dalek::Scalar::from_bytes_mod_order(*mask)
        - curve25519_dalek::Scalar::from_bytes_mod_order(mask_shared_b);
      let a = curve25519_dalek::Scalar::from_bytes_mod_order(*amount)
        - curve25519_dalek::Scalar::from_bytes_mod_order(amount_shared_b);
      let ab = a.to_bytes();
      let amount_u64 = u64::from_le_bytes(ab[.. 8].try_into().unwrap());
      Ok((MScalar::from(curve25519_dalek::Scalar::from_bytes_mod_order(m.to_bytes())), amount_u64))
    }
  }
}

fn parse_ring(buf: &[u8]) -> Result<(Vec<(u64, [u8; 32], [u8; 32])>, u32), i32> {
  if buf.len() < 4 {
    return Err(-2);
  }
  let count = u32le(&buf[.. 4]) as usize;
  if count != 16 || buf.len() != 4 + count * 72 + 4 {
    return Err(-2);
  }
  let mut off = 4usize;
  let mut out: Vec<(u64, [u8; 32], [u8; 32])> = Vec::with_capacity(count);
  for i in 0 .. count {
    let pos = u64le(take(buf, &mut off, 8)?);
    if i > 0 && pos <= out.last().unwrap().0 {
      return Err(-2);
    }
    let key: [u8; 32] = take(buf, &mut off, 32)?.try_into().unwrap();
    let com: [u8; 32] = take(buf, &mut off, 32)?.try_into().unwrap();
    out.push((pos, key, com));
  }
  let real_index = u32le(take(buf, &mut off, 4)?);
  if real_index as usize >= count {
    return Err(-1);
  }
  Ok((out, real_index))
}

pub fn build_live_input(
  tx_blob: &[u8],
  view_scalar: &[u8],
  spend_pub: &[u8],
  ring_buf: &[u8],
) -> Result<Vec<u8>, i32> {
  if view_scalar.len() != 32 || spend_pub.len() != 32 {
    return Err(-1);
  }
  let (ring, real_index) = parse_ring(ring_buf)?;
  let tx = Transaction::<Pruned>::read(&mut &tx_blob[..]).map_err(|_| -2)?;
  let (prefix, proofs) = match &tx {
    Transaction::V2 { prefix, proofs: Some(p) } => (prefix, p),
    _ => return Err(-2),
  };
  let proofs_base = &proofs.base;
  let (keys, extra_keys) = extract_tx_keys(&prefix.extra)?;
  let view_dalek = curve25519_dalek::Scalar::from_bytes_mod_order(view_scalar.try_into().unwrap());
  let real = ring[real_index as usize];
  let real_key = CompressedPoint::from(real.1);
  let real_com = CompressedPoint::from(real.2);

  if proofs_base.encrypted_amounts.len() != prefix.outputs.len() || proofs_base.commitments.len() != prefix.outputs.len() {
    return Err(-2);
  }
  for (o, output) in prefix.outputs.iter().enumerate() {
    if output.key != real_key {
      continue;
    }
    if CompressedPoint::from(proofs_base.commitments[o]) != real_com {
      continue;
    }
    let mut tx_key_list = keys.clone();
    if let Some(k) = extra_keys.get(o).copied() {
      if !tx_key_list.contains(&k) {
        tx_key_list.push(k);
      }
    }
    for k in extra_keys.iter().take(16).copied() {
      if !tx_key_list.contains(&k) {
        tx_key_list.push(k);
      }
    }
    for tx_key in &tx_key_list {
      let Ok(der) = eight_ecdh(tx_key, &view_dalek) else {
        continue;
      };
      if let Some(vt) = output.view_tag {
        let mut vt_in = b"view_tag".to_vec();
        vt_in.extend_from_slice(&der);
        varint(o as u64, &mut vt_in);
        if keccak256(&vt_in)[0] != vt {
          continue;
        }
      }
      let mut si = Vec::with_capacity(32 + 8);
      si.extend_from_slice(&der);
      varint(o as u64, &mut si);
      let shared = MScalar::hash(&si);
      let (mask, amount) = decrypt_commitment(shared, &proofs_base.encrypted_amounts[o])?;
      if amount == 0 {
        continue;
      }
      let com = Commitment::new(mask, amount);
      if com.commit().compress() != real_com {
        continue;
      }
      // Verify the output key is spend_key + shared * G.
      let spend = curve25519_dalek::edwards::CompressedEdwardsY(spend_pub.try_into().unwrap())
        .decompress()
        .ok_or(-2)?;
      let shared_b = ms_bytes(shared);
      let shared_d = curve25519_dalek::Scalar::from_bytes_mod_order(shared_b);
      let derived = (curve25519_dalek::constants::ED25519_BASEPOINT_POINT * shared_d) + spend;
      if CompressedPoint::from(derived.compress().to_bytes()) != real_key {
        continue;
      }
      let mask_b = ms_bytes(mask);
      let mut out = Vec::with_capacity(4 + 4 + ring.len() * 72 + 4 + 32 + 32 + 8);
      out.extend_from_slice(&1u32.to_le_bytes());
      out.extend_from_slice(&(ring.len() as u32).to_le_bytes());
      for (pos, k, c) in &ring {
        out.extend_from_slice(&pos.to_le_bytes());
        out.extend_from_slice(k);
        out.extend_from_slice(c);
      }
      out.extend_from_slice(&real_index.to_le_bytes());
      out.extend_from_slice(&shared_b);
      out.extend_from_slice(&mask_b);
      out.extend_from_slice(&amount.to_le_bytes());
      return Ok(out);
    }
  }
  Err(-3)
}

const MONERO_B58: &[u8; 58] = b"123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

fn decode_monero_b58_block(chars: &[u8], out_len: usize) -> Result<Vec<u8>, i32> {
  let mut acc: u128 = 0;
  for &ch in chars {
    let idx = MONERO_B58.iter().position(|&c| c == ch).ok_or(-2)? as u128;
    acc = acc.checked_mul(58).and_then(|v| v.checked_add(idx)).ok_or(-2)?;
  }
  if out_len < 8 && acc >= (1u128 << (out_len * 8)) {
    return Err(-2);
  }
  if out_len == 8 && acc > u128::from(u64::MAX) {
    return Err(-2);
  }
  let bytes = (acc as u64).to_be_bytes();
  Ok(bytes[8 - out_len ..].to_vec())
}

pub fn decode_monero_standard_or_subaddress(addr_bytes: &[u8]) -> Result<(u8, [u8; 32], [u8; 32]), i32> {
  if addr_bytes.len() != 95 {
    return Err(-1);
  }
  let mut raw = Vec::with_capacity(69);
  for blk in 0 .. 8 {
    raw.extend_from_slice(&decode_monero_b58_block(&addr_bytes[blk * 11 .. (blk + 1) * 11], 8)?);
  }
  raw.extend_from_slice(&decode_monero_b58_block(&addr_bytes[88 .. 95], 5)?);
  if raw.len() != 69 {
    return Err(-2);
  }
  let chk = keccak256(&raw[.. 65]);
  if chk[.. 4] != raw[65 .. 69] {
    return Err(-2);
  }
  let net_tag = raw[0];
  let spend: [u8; 32] = raw[1 .. 33].try_into().unwrap();
  let view: [u8; 32] = raw[33 .. 65].try_into().unwrap();
  Ok((net_tag, spend, view))
}

/// Verify that a full serialized RingCT v2 transaction contains an output paying `fee_addr_bytes`
/// unlocked by `fee_tx_scalar` (32-byte output tx secret key), returning:
/// `txid (32B) | fee_amount_atomic (u64 LE, 8B) | exclusive_flag (1B)`.
pub fn verify_fee_output(tx_blob: &[u8], fee_tx_scalar: &[u8], fee_addr_bytes: &[u8]) -> Result<Vec<u8>, i32> {
  use curve25519_dalek::constants::ED25519_BASEPOINT_POINT;
  use curve25519_dalek::edwards::CompressedEdwardsY;
  use curve25519_dalek::traits::Identity as _;

  if tx_blob.is_empty() || fee_tx_scalar.len() != 32 || fee_addr_bytes.len() != 95 {
    return Err(-1);
  }
  let mut rd = &tx_blob[..];
  let tx: Transaction = Transaction::read(&mut rd).map_err(|_| -2)?;
  if !rd.is_empty() {
    return Err(-2);
  }
  let txid = tx.hash();
  let (prefix, proofs) = match &tx {
    Transaction::V2 { prefix, proofs: Some(p) } => (prefix, p),
    _ => return Err(-2),
  };
  let proofs_base = &proofs.base;
  if proofs_base.encrypted_amounts.len() != prefix.outputs.len()
    || proofs_base.commitments.len() != prefix.outputs.len()
  {
    return Err(-2);
  }

  let (net_tag, spend_b, view_b) = decode_monero_standard_or_subaddress(fee_addr_bytes)?;
  // Mainnet standard=18, subaddress=42; Stagenet standard=24, subaddress=36; Testnet standard=53, subaddress=63
  let is_subaddr = match net_tag {
    42 | 36 | 63 => true,
    18 | 24 | 53 => false,
    _ => return Err(-2),
  };
  let d_pt = CompressedEdwardsY(spend_b).decompress().ok_or(-2)?;
  let c_pt = CompressedEdwardsY(view_b).decompress().ok_or(-2)?;
  if d_pt.mul_by_cofactor() == curve25519_dalek::edwards::EdwardsPoint::identity()
    || c_pt.mul_by_cofactor() == curve25519_dalek::edwards::EdwardsPoint::identity()
  {
    return Err(-2);
  }
  let r_arr: [u8; 32] = fee_tx_scalar.try_into().unwrap();
  let r_scalar = Option::<curve25519_dalek::Scalar>::from(
    curve25519_dalek::Scalar::from_canonical_bytes(r_arr),
  )
  .ok_or(-2)?;
  if r_scalar == curve25519_dalek::Scalar::ZERO {
    return Err(-2);
  }

  let expected_tx_pub = if is_subaddr {
    (d_pt * r_scalar).compress().to_bytes()
  } else {
    (ED25519_BASEPOINT_POINT * r_scalar).compress().to_bytes()
  };
  let (primary_keys, extra_keys) = extract_tx_keys(&prefix.extra)?;
  let pub_in_extra = primary_keys.contains(&expected_tx_pub) || extra_keys.contains(&expected_tx_pub);
  if !pub_in_extra {
    return Err(-3);
  }

  let der = (c_pt * r_scalar).mul_by_cofactor().compress().to_bytes();
  let mut matched_fee: Option<u64> = None;
  let mut matched_count = 0usize;

  for (o, output) in prefix.outputs.iter().enumerate() {
    if let Some(vt) = output.view_tag {
      let mut vt_in = b"view_tag".to_vec();
      vt_in.extend_from_slice(&der);
      varint(o as u64, &mut vt_in);
      if keccak256(&vt_in)[0] != vt {
        continue;
      }
    }
    let mut si = Vec::with_capacity(32 + 8);
    si.extend_from_slice(&der);
    varint(o as u64, &mut si);
    let shared = MScalar::hash(&si);
    let shared_b = ms_bytes(shared);
    let shared_d = curve25519_dalek::Scalar::from_bytes_mod_order(shared_b);
    let derived_key = (ED25519_BASEPOINT_POINT * shared_d) + d_pt;
    if CompressedPoint::from(derived_key.compress().to_bytes()) != output.key {
      continue;
    }
    let Ok((mask, amount)) = decrypt_commitment(shared, &proofs_base.encrypted_amounts[o]) else {
      continue;
    };
    if amount == 0 {
      continue;
    }
    let com = Commitment::new(mask, amount);
    if com.commit().compress() != CompressedPoint::from(proofs_base.commitments[o]) {
      continue;
    }
    matched_count += 1;
    matched_fee = Some(matched_fee.unwrap_or(0).saturating_add(amount));
  }

  let fee_amt = matched_fee.ok_or(-3)?;
  let exclusive = if matched_count == 1 && !primary_keys.contains(&expected_tx_pub) { 1u8 } else { 0u8 };
  let mut out = Vec::with_capacity(41);
  out.extend_from_slice(&txid);
  out.extend_from_slice(&fee_amt.to_le_bytes());
  out.push(exclusive);
  Ok(out)
}

#[cfg(test)]
mod tests {
  use super::extract_tx_keys;

  #[test]
  fn extract_tx_keys_handles_merge_mining_before_tx_pubkey() {
    let mut extra = vec![0x03, 0x04, 0xaa, 0xbb, 0xcc, 0xdd, 0x01];
    let pk = [0x42u8; 32];
    extra.extend_from_slice(&pk);
    let (primary, additional) = extract_tx_keys(&extra).expect("tag 0x03 must advance past varint + body");
    assert_eq!(primary, vec![pk]);
    assert!(additional.is_empty());
  }

  #[test]
  fn extract_tx_keys_handles_long_varint_nonce_before_tx_pubkey() {
    // 130-byte tx_extra_nonce encoded as varint [0x82, 0x01] followed by tx pubkey tag 0x01.
    let mut extra = vec![0x02, 0x82, 0x01];
    extra.extend_from_slice(&[0xaa; 130]);
    extra.push(0x01);
    let pk = [0x55u8; 32];
    extra.extend_from_slice(&pk);
    let (primary, additional) = extract_tx_keys(&extra).expect("varint nonce >= 128 bytes must parse");
    assert_eq!(primary, vec![pk]);
    assert!(additional.is_empty());
  }

  #[test]
  fn verify_fee_output_proves_real_signed_escrow_fee_to_mainnet_subaddress() {
    use crate::abi::{
      build_escrow_tx, dkg_finalize, dkg_id_pub, dkg_r1, dkg_r2, encode_address, frame,
      test_input, tx_complete, tx_necessary_fee, tx_preprocess_escrow, tx_share, MAINNET_FEE_ADDRESS,
    };
    use super::{decode_monero_standard_or_subaddress, verify_fee_output};

    let (tag, _, _) = decode_monero_standard_or_subaddress(MAINNET_FEE_ADDRESS.as_bytes()).expect("valid fee subaddress");
    assert_eq!(tag, 42);

    // Run 3-party DKG
    let id1 = [0x11u8; 32];
    let id2 = [0x22u8; 32];
    let id3 = [0x33u8; 32];
    let mut pins = Vec::new();
    for id in [&id1, &id2, &id3] {
      pins.extend_from_slice(&dkg_id_pub(id).unwrap());
    }
    let r1_1 = dkg_r1(1, 2, 3, &[0x41; 32], &id1).unwrap();
    let r1_2 = dkg_r1(2, 2, 3, &[0x42; 32], &id2).unwrap();
    let r1_3 = dkg_r1(3, 2, 3, &[0x43; 32], &id3).unwrap();
    let h1 = u32::from_le_bytes(r1_1[..4].try_into().unwrap());
    let h2 = u32::from_le_bytes(r1_2[..4].try_into().unwrap());
    let h3 = u32::from_le_bytes(r1_3[..4].try_into().unwrap());
    let mut r1_all = Vec::new();
    r1_all.extend_from_slice(&r1_1[4..]);
    r1_all.extend_from_slice(&r1_2[4..]);
    r1_all.extend_from_slice(&r1_3[4..]);

    let r2_1 = dkg_r2(h1, &[0x51; 32], &r1_all, &pins).unwrap();
    let r2_2 = dkg_r2(h2, &[0x52; 32], &r1_all, &pins).unwrap();
    let r2_3 = dkg_r2(h3, &[0x53; 32], &r1_all, &pins).unwrap();
    let mut r2_all = Vec::new();
    r2_all.extend_from_slice(&r2_1);
    r2_all.extend_from_slice(&r2_2);
    r2_all.extend_from_slice(&r2_3);

    let fin1 = dkg_finalize(h1, &r1_all, &pins, &r2_all).unwrap();
    let fin2 = dkg_finalize(h2, &r1_all, &pins, &r2_all).unwrap();
    let group_pub = &fin1[0..32];
    let view_scalar = &fin1[32..64];
    let keys1 = &fin1[64..];
    let keys2 = &fin2[64..];
    let escrow_addr = encode_address(0, group_pub, view_scalar).unwrap();
    let buyer_addr = encode_address(0, &dkg_id_pub(&[0x71; 32]).unwrap(), &[0x72; 32]).unwrap();
    let seller_addr = encode_address(0, &dkg_id_pub(&[0x81; 32]).unwrap(), &[0x82; 32]).unwrap();

    let inputs = test_input(group_pub, 99).unwrap(); // 2.395898 XMR
    let principal: u64 = 1_500_000_000_000; // 1.50 XMR (> old 1 XMR cap!)
    let sec_dep: u64 = 300_000_000_000; // 0.30 XMR
    let ovk = [0x99u8; 32];

    let built = build_escrow_tx(
      16, 0, &ovk, &inputs,
      &buyer_addr, &seller_addr, sec_dep,
      MAINNET_FEE_ADDRESS.as_bytes(), 100, principal,
      &escrow_addr, 20_000, 10_000,
    ).unwrap();
    assert_eq!(built[0], 2);
    let miner_fee = u64::from_le_bytes(built[1..9].try_into().unwrap());
    let input_total = u64::from_le_bytes(built[9..17].try_into().unwrap());
    let fee_amt = u64::from_le_bytes(built[17..25].try_into().unwrap());
    assert_eq!(fee_amt, 15_000_000_000); // 1.00% of 1.50 XMR = 0.015 XMR
    let tx_len = u32::from_le_bytes(built[33..37].try_into().unwrap()) as usize;
    let txblob = &built[37 .. 37 + tx_len];
    assert_eq!(tx_necessary_fee(txblob).unwrap(), miner_fee);

    let mut off = 37 + tx_len;
    let nkeys = u32::from_le_bytes(built[off .. off + 4].try_into().unwrap()) as usize;
    off += 4;
    let mut tx_keys = Vec::new();
    for _ in 0 .. nkeys {
      let mut k = [0u8; 32];
      k.copy_from_slice(&built[off .. off + 32]);
      tx_keys.push(k);
      off += 32;
    }
    let lock_digest = &built[off .. off + 32];

    let pre1 = tx_preprocess_escrow(
      keys1, txblob, &[0xa1; 32], lock_digest,
      &buyer_addr, &seller_addr, sec_dep,
      MAINNET_FEE_ADDRESS.as_bytes(), 100, principal, &escrow_addr, input_total,
    ).unwrap();
    let pre2 = tx_preprocess_escrow(
      keys2, txblob, &[0xa2; 32], lock_digest,
      &buyer_addr, &seller_addr, sec_dep,
      MAINNET_FEE_ADDRESS.as_bytes(), 100, principal, &escrow_addr, input_total,
    ).unwrap();
    let th1 = u32::from_le_bytes(pre1[..4].try_into().unwrap());
    let th2 = u32::from_le_bytes(pre2[..4].try_into().unwrap());
    let sh1 = tx_share(th1, &frame(2, &pre2[4..])).unwrap();
    let sh2 = tx_share(th2, &frame(1, &pre1[4..])).unwrap();
    assert!(tx_complete(th2, &frame(0, &sh1)).is_err(), "id 0 frame must reject without panic");
    let done = tx_complete(th1, &frame(2, &sh2)).unwrap();
    let expected_txid = &done[0..32];
    let signed_tx = &done[32..];

    let mut verified_hit = None;
    for k in &tx_keys {
      if let Ok(res) = verify_fee_output(signed_tx, k, MAINNET_FEE_ADDRESS.as_bytes()) {
        verified_hit = Some(res);
        break;
      }
    }
    let proof = verified_hit.expect("one txKey must prove the 1.00% fee output");
    assert_eq!(&proof[0..32], expected_txid);
    let proved_fee = u64::from_le_bytes(proof[32..40].try_into().unwrap());
    assert_eq!(proved_fee, fee_amt);
    assert!(verify_fee_output(signed_tx, &[0x01; 32], MAINNET_FEE_ADDRESS.as_bytes()).is_err());
  }
}
