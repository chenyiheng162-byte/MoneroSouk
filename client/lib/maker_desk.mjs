import {
  MAINNET_FEE_ADDRESS,
  PROTOCOL_FEE_BPS,
  MIN_DEPOSIT_BPS,
  MAX_DEPOSIT_BPS,
  MAX_PROTOCOL_TRADE_XMR,
  normalizeCustomRailName,
  canonicalAnyTradeContract,
  anyTradeContractDigestHex
} from "./protocol.mjs";
import { formatAnonNym } from "./identity.mjs";
import { buildNip69OrderTemplate } from "./nostr_transport.mjs";
import { DEFAULT_SENTINEL_PUBKEY, KIND_TRADE_RECEIPT } from "./nostr_client.mjs";
import { getLookupPoolInfo, fetchTransactions } from "./chain_sync.mjs";
import { confirmationsForHeight } from "./monero_scan.mjs";

import {
  sha256 as edSha256,
  bytesToHex as edBytesToHex,
  hexToBytes as edHexToBytes,
  utf8Bytes as edUtf8Bytes,
  ed25519ScalarToPoint,
  ed25519ScalarReduce,
  ed25519PointScalarMul,
  ed25519PointAdd
} from "./ed25519.mjs";
import { extractTxPublicKeys } from "./monero_scan.mjs";

const ED25519_L = 7237005577332262213973186563042994240857116359379907606001950938285454250989n;

function bytesToLeBigInt(b) {
  let v = 0n;
  for (let i = b.length - 1; i >= 0; i--) v = (v << 8n) | BigInt(b[i]);
  return v;
}

function leBigIntToBytes32(n) {
  const out = new Uint8Array(32);
  let x = ((n % ED25519_L) + ED25519_L) % ED25519_L;
  for (let i = 0; i < 32; i++) {
    out[i] = Number(x & 0xffn);
    x >>= 8n;
  }
  return out;
}

function concatBytes(...arrs) {
  const len = arrs.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(len);
  let off = 0;
  for (const a of arrs) { out.set(a, off); off += a.length; }
  return out;
}

export function extractTxPubkeysFromRawTxHex(txHex) {
  if (typeof txHex !== "string" || txHex.length < 80 || txHex.length % 2 !== 0) return [];
  const buf = edHexToBytes(txHex);
  let off = 0;
  const readVarint = () => {
    let val = 0n;
    let shift = 0n;
    while (off < buf.length) {
      const b = buf[off++];
      val |= BigInt(b & 0x7f) << shift;
      if ((b & 0x80) === 0) return Number(val);
      shift += 7n;
      if (shift > 63n) throw new Error("BAD_TX_VARINT");
    }
    throw new Error("TRUNCATED_TX_VARINT");
  };
  const ver = readVarint();
  if (ver < 1 || ver > 2) return [];
  readVarint();
  const vinLen = readVarint();
  for (let i = 0; i < vinLen; i++) {
    const tag = buf[off++];
    if (tag === 0xff) {
      readVarint();
    } else if (tag === 0x02) {
      readVarint();
      const nOff = readVarint();
      for (let j = 0; j < nOff; j++) readVarint();
      off += 32;
    } else {
      return [];
    }
  }
  const voutLen = readVarint();
  for (let i = 0; i < voutLen; i++) {
    readVarint();
    const outTag = buf[off++];
    if (outTag === 0x02) off += 32;
    else if (outTag === 0x03) off += 33;
    else return [];
  }
  const extraLen = readVarint();
  if (extraLen <= 0 || off + extraLen > buf.length) return [];
  const { primary, additional } = extractTxPublicKeys(buf.subarray(off, off + extraLen));
  return [primary, ...(additional || [])].filter(Boolean).map((u) => edBytesToHex(u).toLowerCase());
}

function txClaimMessageBytes({ settlementTxid, contractDigestHex, buyerNostrPub, sellerNostrPub }) {
  return edUtf8Bytes(
    `monerosouk-tx-claim-v1|${String(settlementTxid).toLowerCase()}|${String(contractDigestHex).toLowerCase()}|${String(buyerNostrPub).toLowerCase()}|${String(sellerNostrPub).toLowerCase()}`
  );
}

export async function createTxClaimProofHex({
  txKeys = [],
  txHex,
  feeTxKeyHex = "",
  settlementTxid,
  contractDigestHex,
  buyerNostrPub,
  sellerNostrPub
}) {
  const onChainPubs = new Set(extractTxPubkeysFromRawTxHex(txHex).map((p) => p.toLowerCase()));
  if (!onChainPubs.size) return null;
  const cleanFee = String(feeTxKeyHex || "").toLowerCase();
  let chosenScalar = null;
  let chosenPub = null;
  for (const rawKey of txKeys || []) {
    const kHex = String(rawKey || "").toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(kHex) || kHex === cleanFee) continue;
    const sc = edHexToBytes(kHex);
    if (bytesToLeBigInt(sc) <= 0n || bytesToLeBigInt(sc) >= ED25519_L) continue;
    const pub = edBytesToHex(ed25519ScalarToPoint(sc)).toLowerCase();
    if (onChainPubs.has(pub)) {
      chosenScalar = sc;
      chosenPub = edHexToBytes(pub);
      break;
    }
  }
  if (!chosenScalar || !chosenPub) return null;
  const msg = txClaimMessageBytes({ settlementTxid, contractDigestHex, buyerNostrPub, sellerNostrPub });
  const kBytes = ed25519ScalarReduce(await edSha256(concatBytes(edUtf8Bytes("msouk-txclaim-nonce"), chosenScalar, msg)));
  const K = ed25519ScalarToPoint(kBytes);
  const cBytes = ed25519ScalarReduce(await edSha256(concatBytes(edUtf8Bytes("msouk-txclaim-chal"), K, chosenPub, msg)));
  const sInt = (bytesToLeBigInt(kBytes) + bytesToLeBigInt(cBytes) * bytesToLeBigInt(chosenScalar)) % ED25519_L;
  const sBytes = leBigIntToBytes32(sInt);
  return edBytesToHex(concatBytes(chosenPub, K, sBytes));
}

export async function verifyTxClaimProofHex({
  txClaimProofHex,
  onChainPubkeys = [],
  feeTxKeyHex = "",
  settlementTxid,
  contractDigestHex,
  buyerNostrPub,
  sellerNostrPub
}) {
  const clean = String(txClaimProofHex || "").toLowerCase();
  if (!/^[0-9a-f]{192}$/.test(clean)) return false;
  const pubHex = clean.slice(0, 64);
  const allowed = new Set((onChainPubkeys || []).map((p) => String(p).toLowerCase()));
  if (!allowed.has(pubHex)) return false;
  if (/^[0-9a-f]{64}$/.test(String(feeTxKeyHex || ""))) {
    const feeBasePub = edBytesToHex(ed25519ScalarToPoint(edHexToBytes(String(feeTxKeyHex).toLowerCase()))).toLowerCase();
    if (pubHex === feeBasePub) return false;
  }
  const raw = edHexToBytes(clean);
  const R = raw.subarray(0, 32);
  const K = raw.subarray(32, 64);
  const s = raw.subarray(64, 96);
  const sInt = bytesToLeBigInt(s);
  if (sInt <= 0n || sInt >= ED25519_L) return false;
  try {
    const msg = txClaimMessageBytes({ settlementTxid, contractDigestHex, buyerNostrPub, sellerNostrPub });
    const cBytes = ed25519ScalarReduce(await edSha256(concatBytes(edUtf8Bytes("msouk-txclaim-chal"), K, R, msg)));
    const lhs = edBytesToHex(ed25519ScalarToPoint(s));
    const rhs = edBytesToHex(ed25519PointAdd(K, ed25519PointScalarMul(R, cBytes)));
    return lhs === rhs;
  } catch {
    return false;
  }
}
export const MAX_TESTIMONIAL_CHARS = 200;

export function sanitizeTestimonialText(rawText) {
  const clean = String(rawText || "")
    .replace(/[\u0000-\u001f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length > MAX_TESTIMONIAL_CHARS) {
    throw new Error("TESTIMONIAL_TOO_LONG");
  }
  return clean;
}

export class MakerLiquidityDesk {
  constructor({
    maxOpenXmr = MAX_PROTOCOL_TRADE_XMR,
    securityDepositBps = MIN_DEPOSIT_BPS,
    allowFirstBuyZeroDeposit = false,
    rows = []
  } = {}) {
    this.maxOpenXmr = Math.max(0.01, Number(maxOpenXmr || MAX_PROTOCOL_TRADE_XMR));
    this.setDepositBps(securityDepositBps);
    this.allowFirstBuyZeroDeposit = Boolean(allowFirstBuyZeroDeposit);
    this.rows = [];
    this.activeReservations = new Map();
    this.collapsedGroups = new Set();
    for (const row of rows) this.addRow(row);
  }
  setDepositBps(bps) {
    const v = Number(bps);
    if (!Number.isInteger(v) || v < MIN_DEPOSIT_BPS || v > MAX_DEPOSIT_BPS) {
      throw new Error("DEPOSIT_BPS_OUT_OF_RANGE");
    }
    this.securityDepositBps = v;
  }
  addRow({
    id,
    offerGroupId = null,
    side = "MAKER_SELLS_XMR",
    currency,
    rails = [],
    isCustomRail = false,
    customDetails = "",
    marginBps = 150,
    pricingMode = "FLOATING_SPOT",
    floorPriceFiat = null,
    ceilingPriceFiat = null,
    amountMin = 50,
    amountMax = 1000,
    minXmr = null,
    maxXmr = null,
    minSettledTrades = 0,
    minAccountAgeDays = 0,
    operatingHours = "Always available",
    timezone = "UTC",
    offerLifespanSec = 604800
  }) {
    const cur = String(currency || "").toUpperCase().trim();
    if (!cur) throw new Error("DESK_ROW_CURRENCY_REQUIRED");
    const normSide = String(side).includes("BUY") ? "MAKER_BUYS_XMR" : "MAKER_SELLS_XMR";
    const rawRails = (Array.isArray(rails) ? rails : [rails]).map((r) => String(r || "").trim()).filter(Boolean);
    const pm = [...new Set(rawRails.map((r) => (isCustomRail ? normalizeCustomRailName(r) : r)))];
    if (!pm.length) throw new Error("DESK_ROW_RAIL_REQUIRED");
    for (const candidate of pm) {
      const key = candidate.toUpperCase();
      for (const existing of this.rows) {
        if (existing.paused) continue;
        if (existing.side === normSide && existing.currency === cur) {
          if (existing.rails.some((er) => er.toUpperCase() === key)) {
            throw new Error(`DUPLICATE_OFFER_CORRIDOR:${normSide}:${cur}:${candidate}`);
          }
        }
      }
    }
    const min = Number(amountMin);
    const max = Number(amountMax);
    if (!(min > 0) || !(max >= min)) throw new Error("INVALID_OFFER_RANGE");
    const rowId = String(id || `DESK-${cur}-${this.rows.length + 1}`);
    const row = {
      id: rowId,
      offerGroupId: String(offerGroupId || `GRP-${rowId}`),
      side: normSide,
      currency: cur,
      rails: pm,
      isCustomRail: Boolean(isCustomRail),
      customDetails: String(customDetails || "").slice(0, 500),
      marginBps: Number(marginBps || 0),
      pricingMode: String(pricingMode || "FLOATING_SPOT"),
      floorPriceFiat: floorPriceFiat != null && floorPriceFiat !== "" ? Number(floorPriceFiat) : null,
      ceilingPriceFiat: ceilingPriceFiat != null && ceilingPriceFiat !== "" ? Number(ceilingPriceFiat) : null,
      amountMin: min,
      amountMax: max,
      minXmr: minXmr != null && Number.isFinite(Number(minXmr)) && Number(minXmr) > 0 ? Number(minXmr) : null,
      maxXmr: maxXmr != null && Number.isFinite(Number(maxXmr)) && Number(maxXmr) > 0 ? Number(maxXmr) : null,
      minSettledTrades: Math.max(0, Number(minSettledTrades || 0)),
      minAccountAgeDays: Math.max(0, Number(minAccountAgeDays || 0)),
      operatingHours: String(operatingHours || "Always available"),
      timezone: String(timezone || "UTC"),
      offerLifespanSec: Math.max(300, Number(offerLifespanSec || 604800)),
      paused: false
    };
    this.rows.push(row);
    return row;
  }
  setRowPaused(rowId, paused = true) {
    const hit = this.rows.find((r) => r.id === rowId);
    if (!hit) throw new Error("OFFER_ROW_NOT_FOUND");
    hit.paused = Boolean(paused);
    return hit;
  }
  removeRow(rowId) {
    const idx = this.rows.findIndex((r) => r.id === rowId);
    if (idx >= 0) this.rows.splice(idx, 1);
  }
  reservedXmr() {
    let sum = 0;
    for (const v of this.activeReservations.values()) sum += v;
    return sum;
  }
  availableXmr() {
    return Math.max(0, Number((this.maxOpenXmr - this.reservedXmr()).toFixed(8)));
  }
  reserveTrade(tradeId, xmrAmount, offerGroupId = null) {
    const tid = String(tradeId || "").trim();
    const amt = Number(xmrAmount);
    if (!tid || !(amt > 0)) throw new Error("BAD_RESERVATION");
    if (offerGroupId && this.collapsedGroups.has(String(offerGroupId))) {
      throw new Error("OFFER_GROUP_ALREADY_TAKEN");
    }
    if (this.activeReservations.has(tid)) return this.availableXmr();
    if (this.reservedXmr() + amt > this.maxOpenXmr + 1e-9) {
      throw new Error("MAKER_POOL_CAPACITY_EXCEEDED");
    }
    this.activeReservations.set(tid, amt);
    if (offerGroupId) this.collapsedGroups.add(String(offerGroupId));
    return this.availableXmr();
  }
  releaseReservation(tradeId, offerGroupId = null) {
    this.activeReservations.delete(String(tradeId || "").trim());
    if (offerGroupId) this.collapsedGroups.delete(String(offerGroupId));
    return this.availableXmr();
  }
  buildOrderTemplates({ arbiterPubHex = DEFAULT_SENTINEL_PUBKEY, splitByRail = false } = {}) {
    const lockedXmrToPost = 0;
    const activeRows = this.rows.filter((r) => !r.paused && !this.collapsedGroups.has(r.offerGroupId));
    const templates = [];
    for (const row of activeRows) {
      if (splitByRail && row.rails.length > 1) {
        row.rails.forEach((singleRail, idx) => {
          templates.push(buildNip69OrderTemplate({
            offerId: `${row.id}-R${idx + 1}`,
            offerGroupId: row.offerGroupId,
            side: row.side,
            currency: row.currency,
            rails: [singleRail],
            isCustomRail: row.isCustomRail,
            customDetails: row.customDetails,
            amountMin: row.amountMin,
            amountMax: row.amountMax,
            minXmr: row.minXmr,
            maxXmr: row.maxXmr,
            marginBps: row.marginBps,
            pricingMode: row.pricingMode,
            floorPriceFiat: row.floorPriceFiat,
            ceilingPriceFiat: row.ceilingPriceFiat,
            depositBps: this.securityDepositBps,
            allowFirstBuyZeroDeposit: this.allowFirstBuyZeroDeposit && row.side === "MAKER_SELLS_XMR",
            minSettledTrades: row.minSettledTrades,
            minAccountAgeDays: row.minAccountAgeDays,
            operatingHours: row.operatingHours,
            timezone: row.timezone,
            offerLifespanSec: row.offerLifespanSec,
            arbiterPubHex
          }));
        });
      } else {
        templates.push(buildNip69OrderTemplate({
          offerId: row.id,
          offerGroupId: row.offerGroupId,
          side: row.side,
          currency: row.currency,
          rails: row.rails,
          isCustomRail: row.isCustomRail,
          customDetails: row.customDetails,
          amountMin: row.amountMin,
          amountMax: row.amountMax,
          minXmr: row.minXmr,
          maxXmr: row.maxXmr,
          marginBps: row.marginBps,
          pricingMode: row.pricingMode,
          floorPriceFiat: row.floorPriceFiat,
          ceilingPriceFiat: row.ceilingPriceFiat,
          depositBps: this.securityDepositBps,
          allowFirstBuyZeroDeposit: this.allowFirstBuyZeroDeposit && row.side === "MAKER_SELLS_XMR",
          minSettledTrades: row.minSettledTrades,
          minAccountAgeDays: row.minAccountAgeDays,
          operatingHours: row.operatingHours,
          timezone: row.timezone,
          offerLifespanSec: row.offerLifespanSec,
          arbiterPubHex
        }));
      }
    }
    return {
      lockedXmrToPost,
      availableXmr: this.availableXmr(),
      templates
    };
  }
}

export function collapseOfferGroupFromBook(offers = [], acceptedOfferOrGroupId) {
  const groupId = typeof acceptedOfferOrGroupId === "string"
    ? acceptedOfferOrGroupId
    : acceptedOfferOrGroupId?.offerGroupId;
  const offerId = typeof acceptedOfferOrGroupId === "object" ? acceptedOfferOrGroupId?.offerId : null;
  const makerPub = typeof acceptedOfferOrGroupId === "object" ? acceptedOfferOrGroupId?.pubkey : null;
  return (offers || []).filter((o) => {
    if (!o) return false;
    if (offerId && o.offerId === offerId) return false;
    if (groupId && o.offerGroupId === groupId && (!makerPub || o.pubkey === makerPub)) return false;
    return true;
  });
}

export function buildSignedTradeReceiptTemplate({
  contractDigestHex,
  contractSignatures,
  buyerNostrPub,
  sellerNostrPub,
  principalAtomic = null,
  settlementTxid,
  feeTxKeyHex = null,
  txClaimProofHex = null,
  currency = null,
  makerSide = null,
  turnSec = null,
  referrerPub = null,
  usedOnion = false,
  isBeta = true,
  disputed = false,
  arbiterRuling = null,
  contract = null,
  ratingStars = null,
  testimonial = "",
  makerReplySec = null,
  signedBuyerAccountCommitmentHex = null,
  accountSignedBySeller = false
}) {
  const digest = String(contractDigestHex || "").toLowerCase();
  const buyerPub = String(buyerNostrPub || "").toLowerCase();
  const sellerPub = String(sellerNostrPub || "").toLowerCase();
  const buyerSig = String(contractSignatures?.buyer || contractSignatures?.buyerSignature || "").toLowerCase();
  const sellerSig = String(contractSignatures?.seller || contractSignatures?.sellerSignature || "").toLowerCase();
  const txid = String(settlementTxid || "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(digest)) throw new Error("RECEIPT_BAD_CONTRACT_DIGEST");
  if (!/^[0-9a-f]{64}$/.test(buyerPub) || !/^[0-9a-f]{64}$/.test(sellerPub) || buyerPub === sellerPub) {
    throw new Error("RECEIPT_BAD_PARTIES");
  }
  if (!/^[0-9a-f]{128}$/.test(buyerSig) || !/^[0-9a-f]{128}$/.test(sellerSig)) {
    throw new Error("RECEIPT_DUAL_SIGNATURES_REQUIRED");
  }
  if (!/^[0-9a-f]{64}$/.test(txid)) throw new Error("RECEIPT_BAD_SETTLEMENT_TXID");
  if (principalAtomic != null && String(principalAtomic).trim() !== "") {
    const principal = BigInt(principalAtomic);
    if (principal <= 0n) throw new Error("RECEIPT_BAD_PRINCIPAL");
  }

  let cleanFeeKey = null;
  if (feeTxKeyHex != null && String(feeTxKeyHex).trim() !== "") {
    const fk = String(feeTxKeyHex).trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(fk)) throw new Error("RECEIPT_BAD_FEE_TX_KEY");
    cleanFeeKey = fk;
  }

  let cleanCur = null;
  if (currency != null && String(currency).trim() !== "") {
    const c = String(currency).trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
    if (c.length >= 2) cleanCur = c;
  }

  let cleanSide = null;
  if (makerSide != null && String(makerSide).trim() !== "") {
    cleanSide = String(makerSide).toUpperCase().includes("BUY") ? "MAKER_BUYS_XMR" : "MAKER_SELLS_XMR";
  }

  let cleanRef = null;
  if (referrerPub != null && String(referrerPub).trim() !== "") {
    const rp = String(referrerPub).trim().toLowerCase();
    if (/^[0-9a-f]{64}$/.test(rp) && rp !== buyerPub && rp !== sellerPub) {
      cleanRef = rp;
    }
  }

  let stars = null;
  if (ratingStars != null && ratingStars !== "") {
    const s = Number(ratingStars);
    if (!Number.isInteger(s) || s < 1 || s > 5) throw new Error("RECEIPT_STARS_OUT_OF_RANGE");
    stars = s;
  }
  const cleanNote = sanitizeTestimonialText(testimonial);
  const replySec = makerReplySec != null && Number.isFinite(Number(makerReplySec)) && Number(makerReplySec) >= 0
    ? Math.round(Number(makerReplySec))
    : null;
  const cleanTurnSec = turnSec != null && Number.isFinite(Number(turnSec)) && Number(turnSec) > 0
    ? Math.round(Number(turnSec))
    : replySec;

  const tags = [
    ["d", `monerosouk-v1:receipt:${digest}:${stars != null ? "review" : "base"}`],
    ["t", "monerosouk-v1"],
    ["p", buyerPub],
    ["p", sellerPub]
  ];
  if (cleanRef) tags.push(["p", cleanRef]);

  const payload = {
    receiptVersion: 2,
    contractDigestHex: digest,
    contractSignatures: { buyer: buyerSig, seller: sellerSig },
    buyerNostrPub: buyerPub,
    sellerNostrPub: sellerPub,
    settlementTxid: txid,
    disputed: Boolean(disputed),
    ...(disputed && arbiterRuling ? { arbiterRuling, ...(contract && typeof contract === "object" ? { contract } : {}) } : {}),
    ratingStars: stars,
    testimonial: cleanNote,
    makerReplySec: replySec
  };
  let cleanClaimProof = null;
  if (txClaimProofHex != null && String(txClaimProofHex).trim() !== "") {
    const cp = String(txClaimProofHex).trim().toLowerCase();
    if (!/^[0-9a-f]{192}$/.test(cp)) throw new Error("RECEIPT_BAD_TX_CLAIM_PROOF");
    cleanClaimProof = cp;
  }
  if (cleanFeeKey) payload.feeTxKeyHex = cleanFeeKey;
  if (cleanClaimProof) payload.txClaimProofHex = cleanClaimProof;
  if (cleanCur) payload.currency = cleanCur;
  if (cleanSide) payload.makerSide = cleanSide;
  if (cleanTurnSec != null) payload.turnSec = cleanTurnSec;
  if (cleanRef) payload.referrerPub = cleanRef;
  if (usedOnion) payload.usedOnion = true;
  if (isBeta === false) payload.isBeta = false;
  const cleanAcct = String(signedBuyerAccountCommitmentHex || "").trim().toLowerCase();
  if (accountSignedBySeller === true && !disputed && /^[0-9a-f]{64}$/.test(cleanAcct)) {
    payload.buyerAccountCommitmentHex = cleanAcct;
    payload.accountSignedBySeller = true;
  }

  return {
    kind: KIND_TRADE_RECEIPT,
    tags,
    content: JSON.stringify(payload)
  };
}

export async function findFeeTxKeyHex({
  txHex,
  txKeys = [],
  feeAddress = MAINNET_FEE_ADDRESS,
  minFeeAtomic = 1n,
  signer
} = {}) {
  if (typeof txHex !== "string" || !/^[0-9a-f]{80,}$/i.test(txHex)) return null;
  if (!Array.isArray(txKeys) || typeof signer !== "function") return null;
  const minFee = BigInt(minFeeAtomic || 0);
  let fallback = null;
  for (const rawKey of txKeys) {
    const k = String(rawKey || "").toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(k)) continue;
    try {
      const out = await signer("VERIFY_FEE_OUTPUT", { txHex, feeTxKeyHex: k, feeAddress });
      if (out && BigInt(out.feeAmountAtomic || "0") >= minFee) {
        if (out.exclusive) return k;
        if (!fallback) fallback = k;
      }
    } catch (_) {}
  }
  return fallback;
}

export const MIN_SETTLED_PRINCIPAL_ATOMIC = 1_000_000_000n;
export const MIN_SETTLED_FEE_ATOMIC = 10_000_000n;
export const MAX_SETTLED_PRINCIPAL_ATOMIC = BigInt(MAX_PROTOCOL_TRADE_XMR) * 1_000_000_000_000n;

async function verifyDisputedReceiptContract({ body, digestHex, buyerPub, sellerPub, signer }) {
  if (
    body?.disputed !== true
    || !body.arbiterRuling || typeof body.arbiterRuling !== "object"
    || !body.contract || typeof body.contract !== "object"
  ) {
    return null;
  }
  try {
    const { verifyArbiterRuling } = await import("./arbiter_desk.mjs");
    const canonContract = canonicalAnyTradeContract(body.contract);
    const calcDigest = await anyTradeContractDigestHex(canonContract);
    if (
      calcDigest !== digestHex
      || canonContract.buyerNostrPub !== buyerPub
      || canonContract.sellerNostrPub !== sellerPub
      || canonContract.arbiterNostrPub === buyerPub
      || canonContract.arbiterNostrPub === sellerPub
    ) {
      return null;
    }
    await verifyArbiterRuling({
      ruling: body.arbiterRuling,
      contract: canonContract,
      contractDigestHex: digestHex,
      groupPubHex: null,
      depositAddress: null,
      depositInputsHex: null,
      signer
    });
    return canonContract;
  } catch {
    return null;
  }
}
const MIN_RECEIPT_EPOCH_SEC = 1_700_000_000;
const MAX_RECEIPT_FUTURE_SKEW_SEC = 300;
const MAX_RECEIPT_PREBLOCK_SKEW_SEC = 600;

export async function verifyFeeProofsForReceipts({
  receiptEvents = [],
  targetPubkeys = [],
  lookupNodes = [],
  proofCache = new Map(),
  verifyEvent = null,
  signer = null,
  fetchImpl = globalThis.fetch,
  minConfirmations = 10,
  maxTxLookups = 32,
  nowSec = Math.floor(Date.now() / 1000),
  timeoutMs = 12_000
} = {}) {
  if (typeof verifyEvent !== "function" || typeof signer !== "function") {
    throw new Error("REP_VERIFIERS_REQUIRED");
  }
  const cache = proofCache instanceof Map ? proofCache : new Map();
  const targetSet = new Set(
    (Array.isArray(targetPubkeys) ? targetPubkeys : [])
      .map((p) => String(p || "").toLowerCase())
      .filter((p) => /^[0-9a-f]{64}$/.test(p))
  );
  const authorVerifyAttempts = new Map();
  const pairQueues = new Map();

  for (const ev of receiptEvents || []) {
    if (!ev || ev.kind !== KIND_TRADE_RECEIPT) continue;
    const evTs = Number(ev.created_at || 0);
    if (!Number.isFinite(evTs) || evTs < MIN_RECEIPT_EPOCH_SEC || evTs > Number(nowSec) + MAX_RECEIPT_FUTURE_SKEW_SEC) {
      continue;
    }
    let body;
    try { body = JSON.parse(ev.content || "{}"); } catch { continue; }
    const txid = String(body.settlementTxid || "").toLowerCase();
    const feeKey = String(body.feeTxKeyHex || "").toLowerCase();
    const claimProof = String(body.txClaimProofHex || "").toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(txid) || !/^[0-9a-f]{64}$/.test(feeKey) || !/^[0-9a-f]{192}$/.test(claimProof)) continue;
    const cached = cache.get(txid);
    if (cached && Number(cached.confirmations || 0) >= minConfirmations && Number(cached.blockTimestamp || 0) > 0) continue;

    const buyerPub = String(body.buyerNostrPub || "").toLowerCase();
    const sellerPub = String(body.sellerNostrPub || "").toLowerCase();
    const authorPub = String(ev.pubkey || "").toLowerCase();
    const refPub = typeof body.referrerPub === "string" ? body.referrerPub.trim().toLowerCase() : "";
    if (!/^[0-9a-f]{64}$/.test(buyerPub) || !/^[0-9a-f]{64}$/.test(sellerPub) || buyerPub === sellerPub) continue;
    if (authorPub !== buyerPub && authorPub !== sellerPub) continue;
    if (targetSet.size > 0 && !targetSet.has(buyerPub) && !targetSet.has(sellerPub) && !targetSet.has(refPub)) {
      continue;
    }

    const digestHex = String(body.contractDigestHex || "").toLowerCase();
    const sigs = body.contractSignatures || {};
    const buyerSig = String(sigs.buyer || sigs.buyerSignature || body.buyerContractSig || "").toLowerCase();
    const sellerSig = String(sigs.seller || sigs.sellerSignature || body.sellerContractSig || "").toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(digestHex) || !/^[0-9a-f]{128}$/.test(buyerSig) || !/^[0-9a-f]{128}$/.test(sellerSig)) {
      continue;
    }

    const hasEmbeddedContract = body.contract != null;
    if (hasEmbeddedContract && !(body.disputed === true && body.arbiterRuling && typeof body.arbiterRuling === "object" && typeof body.contract === "object")) {
      continue;
    }
    const rVer = Number(body.receiptVersion || 1);
    let minRequiredFee = MIN_SETTLED_FEE_ATOMIC;
    if (rVer >= 2) {
      if (body.principalAtomic != null) continue;
    } else {
      if (!/^\d{1,20}$/.test(String(body.principalAtomic || ""))) continue;
      const legacyPrincipal = BigInt(body.principalAtomic);
      if (legacyPrincipal < MIN_SETTLED_PRINCIPAL_ATOMIC || legacyPrincipal > MAX_SETTLED_PRINCIPAL_ATOMIC) continue;
      const calcFee = (legacyPrincipal * PROTOCOL_FEE_BPS) / 10_000n;
      if (calcFee < MIN_SETTLED_FEE_ATOMIC) continue;
      minRequiredFee = calcFee;
    }

    const prevAttempts = authorVerifyAttempts.get(authorPub) || 0;
    if (prevAttempts >= 64) continue;
    if (!(await verifyEvent(ev))) continue;
    authorVerifyAttempts.set(authorPub, prevAttempts + 1);

    const bOk = await signer("BIP340_VERIFY", { pubHex: buyerPub, msgHex: digestHex, sigHex: buyerSig });
    if (!bOk || !bOk.valid) continue;
    const sOk = await signer("BIP340_VERIFY", { pubHex: sellerPub, msgHex: digestHex, sigHex: sellerSig });
    if (!sOk || !sOk.valid) continue;
    if (hasEmbeddedContract) {
      const attestedContract = await verifyDisputedReceiptContract({ body, digestHex, buyerPub, sellerPub, signer });
      if (!attestedContract) continue;
    }

    const pairKey = buyerPub < sellerPub ? `${buyerPub}:${sellerPub}` : `${sellerPub}:${buyerPub}`;
    let q = pairQueues.get(pairKey);
    if (!q) {
      if (pairQueues.size >= 256) continue;
      q = [];
      pairQueues.set(pairKey, q);
    }
    if (q.length < maxTxLookups) {
      q.push({ txid, feeKey, claimProof, digestHex, buyerPub, sellerPub, minRequiredFee });
    }
  }

  const candidatesByTxid = new Map();
  let progressed = true;
  while (candidatesByTxid.size < maxTxLookups && progressed) {
    progressed = false;
    for (const q of pairQueues.values()) {
      while (q.length > 0) {
        const item = q.shift();
        let mapByDigest = candidatesByTxid.get(item.txid);
        if (!mapByDigest) {
          if (candidatesByTxid.size >= maxTxLookups) break;
          mapByDigest = new Map();
          candidatesByTxid.set(item.txid, mapByDigest);
        }
        if (!mapByDigest.has(item.digestHex) && mapByDigest.size < 4) {
          mapByDigest.set(item.digestHex, item);
          progressed = true;
          break;
        }
      }
      if (candidatesByTxid.size >= maxTxLookups) break;
    }
  }

  if (candidatesByTxid.size === 0 || !Array.isArray(lookupNodes) || lookupNodes.length < 2) {
    return cache;
  }

  const txids = [...candidatesByTxid.keys()];
  const poolInfo = await getLookupPoolInfo(lookupNodes, { fetchImpl, timeoutMs });
  const minChainHeight = Math.min(...poolInfo.infos.map((i) => Number(i.height || 0)));
  const responses = await fetchTransactions(lookupNodes, txids, {
    decodeAsJson: false,
    fetchImpl,
    timeoutMs
  });

  for (const wantTxid of txids) {
    const records = [];
    let missing = false;
    for (const resp of responses) {
      const missed = Array.isArray(resp.missed_tx) && resp.missed_tx.some((m) => String(m).toLowerCase() === wantTxid);
      const rec = (resp.txs || []).find((t) => String(t.tx_hash || "").toLowerCase() === wantTxid);
      if (missed || !rec || rec.in_pool === true || !(Number(rec.block_height || 0) > 0)) {
        missing = true;
        break;
      }
      records.push(rec);
    }
    if (missing || records.length < 2) continue;

    const blockHeight = Number(records[0].block_height);
    const confs = confirmationsForHeight({ blockHeight, chainHeight: minChainHeight });
    if (confs < minConfirmations) continue;

    const extractHex = (r) => String(
      r.as_hex || ((r.pruned_as_hex && r.prunable_as_hex) ? `${r.pruned_as_hex}${r.prunable_as_hex}` : "")
    ).toLowerCase();
    const txHex = extractHex(records[0]);
    if (!/^[0-9a-f]{80,}$/.test(txHex)) continue;

    let mismatch = false;
    const timestamps = [];
    for (const rec of records) {
      if (Number(rec.block_height) !== blockHeight || extractHex(rec) !== txHex) {
        mismatch = true;
        break;
      }
      const bts = Number(rec.block_timestamp || 0);
      if (Number.isFinite(bts) && bts > 0) timestamps.push(bts);
    }
    if (mismatch) continue;
    if (timestamps.length >= 2 && Math.max(...timestamps) - Math.min(...timestamps) > 120) {
      continue;
    }
    const blockTimestamp = timestamps.length ? Math.max(...timestamps) : 0;
    if (!(blockTimestamp > 0)) continue;

    const onChainPubkeys = extractTxPubkeysFromRawTxHex(txHex);
    if (!onChainPubkeys.length) continue;
    const candEntries = candidatesByTxid.get(wantTxid);
    for (const cand of candEntries.values()) {
      try {
        const claimOk = await verifyTxClaimProofHex({
          txClaimProofHex: cand.claimProof,
          onChainPubkeys,
          feeTxKeyHex: cand.feeKey,
          settlementTxid: wantTxid,
          contractDigestHex: cand.digestHex,
          buyerNostrPub: cand.buyerPub,
          sellerNostrPub: cand.sellerPub
        });
        if (!claimOk) continue;
        const verified = await signer("VERIFY_FEE_OUTPUT", {
          txHex,
          feeTxKeyHex: cand.feeKey,
          feeAddress: MAINNET_FEE_ADDRESS
        });
        if (!verified || String(verified.txidHex || "").toLowerCase() !== wantTxid) continue;
        const feeAmt = BigInt(verified.feeAmountAtomic || "0");
        const reqFee = cand.minRequiredFee || MIN_SETTLED_FEE_ATOMIC;
        if (feeAmt < MIN_SETTLED_FEE_ATOMIC || feeAmt < reqFee) continue;
        if (cache.size >= 512) {
          const oldest = cache.keys().next().value;
          if (oldest !== undefined) cache.delete(oldest);
        }
        cache.set(wantTxid, {
          txid: wantTxid,
          feeAddress: MAINNET_FEE_ADDRESS,
          feeAmountAtomic: feeAmt.toString(),
          exclusive: Boolean(verified.exclusive),
          confirmations: confs,
          blockHeight,
          blockTimestamp,
          onChainPubkeys,
          feeTxKeyHex: cand.feeKey,
          contractDigestHex: cand.digestHex,
          buyerNostrPub: cand.buyerPub,
          sellerNostrPub: cand.sellerPub
        });
        break;
      } catch (_) {}
    }
  }

  return cache;
}

export async function evaluateFeeAnchoredReputation({
  pubkey,
  receiptEvents = [],
  verifyEvent = null,
  signer = null,
  confirmedFeeProofs = new Map(),
  nowSec = Math.floor(Date.now() / 1000),
  dedupState = null
} = {}) {
  const target = String(pubkey || "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(target)) throw new Error("BAD_REP_PUBKEY");
  if (typeof verifyEvent !== "function" || typeof signer !== "function") {
    throw new Error("REP_VERIFIERS_REQUIRED");
  }

  const ordered = [...(receiptEvents || [])]
    .filter((ev) => ev && ev.kind === KIND_TRADE_RECEIPT)
    .sort((a, b) => (Number(a.created_at || 0) - Number(b.created_at || 0)) || String(a.id || "").localeCompare(String(b.id || "")));

  const settledByTxid = dedupState?.settledByTxid instanceof Map ? dedupState.settledByTxid : new Map();
  const globalSeenContracts = dedupState?.globalSeenContracts instanceof Map ? dedupState.globalSeenContracts : new Map();
  const reviewsByTxAndAuthor = new Set();
  const referralsByReferee = new Set();
  const endorsements = [];
  const replySamples = [];
  const referrals = [];
  const signedAccounts = new Map();

  for (const ev of ordered) {
    if (!(await verifyEvent(ev))) continue;
    let body;
    try { body = JSON.parse(ev.content || "{}"); } catch { continue; }
    const buyerPub = String(body.buyerNostrPub || "").toLowerCase();
    const sellerPub = String(body.sellerNostrPub || "").toLowerCase();
    const authorPub = String(ev.pubkey || "").toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(buyerPub) || !/^[0-9a-f]{64}$/.test(sellerPub)) continue;
    if (buyerPub === sellerPub) continue;
    if (authorPub !== buyerPub && authorPub !== sellerPub) continue;

    const digestHex = String(body.contractDigestHex || "").toLowerCase();
    const sigs = body.contractSignatures || {};
    const buyerSig = String(sigs.buyer || sigs.buyerSignature || body.buyerContractSig || "").toLowerCase();
    const sellerSig = String(sigs.seller || sigs.sellerSignature || body.sellerContractSig || "").toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(digestHex) || !/^[0-9a-f]{128}$/.test(buyerSig) || !/^[0-9a-f]{128}$/.test(sellerSig)) {
      continue;
    }

    const txid = String(body.settlementTxid || "").toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(txid)) continue;

    if (globalSeenContracts.has(digestHex) && globalSeenContracts.get(digestHex) !== txid) continue;
    if (settledByTxid.has(txid) && settledByTxid.get(txid).digestHex !== digestHex) continue;

    const evTs = Number(ev.created_at || 0);
    if (!Number.isFinite(evTs) || evTs < MIN_RECEIPT_EPOCH_SEC || evTs > Number(nowSec) + MAX_RECEIPT_FUTURE_SKEW_SEC) {
      continue;
    }

    const proof = confirmedFeeProofs instanceof Map ? confirmedFeeProofs.get(txid) : confirmedFeeProofs[txid];
    if (!proof || proof.feeAddress !== MAINNET_FEE_ADDRESS || Number(proof.confirmations || 0) < 10) continue;
    const blockTs = Number(proof.blockTimestamp || 0);
    if (!(blockTs > 0) || evTs < blockTs - MAX_RECEIPT_PREBLOCK_SKEW_SEC) {
      continue;
    }
    const feePaid = BigInt(proof.feeAmountAtomic || "0");
    if (feePaid < MIN_SETTLED_FEE_ATOMIC) continue;
    const rawAnchoredPrincipal = (feePaid * 10_000n) / PROTOCOL_FEE_BPS;
    const chainAnchoredPrincipal = rawAnchoredPrincipal > MAX_SETTLED_PRINCIPAL_ATOMIC
      ? MAX_SETTLED_PRINCIPAL_ATOMIC
      : rawAnchoredPrincipal;

    const bOk = await signer("BIP340_VERIFY", { pubHex: buyerPub, msgHex: digestHex, sigHex: buyerSig });
    if (!bOk || !bOk.valid) continue;
    const sOk = await signer("BIP340_VERIFY", { pubHex: sellerPub, msgHex: digestHex, sigHex: sellerSig });
    if (!sOk || !sOk.valid) continue;

    let attestedDisputeContract = null;
    if (body.contract != null) {
      attestedDisputeContract = await verifyDisputedReceiptContract({ body, digestHex, buyerPub, sellerPub, signer });
      if (!attestedDisputeContract) continue;
    }
    const rulingAttested = Boolean(attestedDisputeContract);

    const rVer = Number(body.receiptVersion || 1);
    let principal;
    if (rVer >= 2) {
      if (body.principalAtomic != null) continue;
      principal = chainAnchoredPrincipal;
      if (attestedDisputeContract) {
        const contractAmt = BigInt(attestedDisputeContract.amountAtomic);
        if (contractAmt < principal) principal = contractAmt;
      }
    } else {
      if (!/^\d{1,20}$/.test(String(body.principalAtomic || ""))) continue;
      const legacyPrincipal = BigInt(body.principalAtomic);
      const minFee = (legacyPrincipal * PROTOCOL_FEE_BPS) / 10_000n;
      if (
        legacyPrincipal < MIN_SETTLED_PRINCIPAL_ATOMIC
        || legacyPrincipal > MAX_SETTLED_PRINCIPAL_ATOMIC
        || minFee < MIN_SETTLED_FEE_ATOMIC
        || feePaid < minFee
      ) {
        continue;
      }
      principal = legacyPrincipal <= chainAnchoredPrincipal ? legacyPrincipal : chainAnchoredPrincipal;
    }

    const rawCur = typeof body.currency === "string" ? body.currency.trim().toUpperCase() : "";
    const currency = /^[A-Z0-9]{2,12}$/.test(rawCur) ? rawCur : null;
    const rawTurn = body.turnSec ?? body.makerReplySec;
    const turnSec = rawTurn != null && Number.isFinite(Number(rawTurn)) && Number(rawTurn) > 0
      ? Math.round(Number(rawTurn))
      : null;
    const usedOnion = body.usedOnion === true;
    const isBeta = body.isBeta !== false;

    const __boundProof = confirmedFeeProofs instanceof Map ? confirmedFeeProofs.get(txid) : null;
    if (
      !__boundProof
      || !__boundProof.contractDigestHex
      || !__boundProof.buyerNostrPub
      || !__boundProof.sellerNostrPub
      || String(__boundProof.contractDigestHex).toLowerCase() !== digestHex
      || String(__boundProof.buyerNostrPub).toLowerCase() !== buyerPub
      || String(__boundProof.sellerNostrPub).toLowerCase() !== sellerPub
    ) {
      continue;
    }
    if (Array.isArray(__boundProof.onChainPubkeys) && __boundProof.onChainPubkeys.length) {
      const __claimOk = await verifyTxClaimProofHex({
        txClaimProofHex: body.txClaimProofHex,
        onChainPubkeys: __boundProof.onChainPubkeys,
        feeTxKeyHex: __boundProof.feeTxKeyHex || body.feeTxKeyHex || "",
        settlementTxid: txid,
        contractDigestHex: digestHex,
        buyerNostrPub: buyerPub,
        sellerNostrPub: sellerPub
      });
      if (!__claimOk) continue;
    }
    const disputedAuthors = new Set(body.disputed === true ? [authorPub] : []);

    if (!settledByTxid.has(txid)) {
      globalSeenContracts.set(digestHex, txid);
      settledByTxid.set(txid, {
        txid,
        digestHex,
        buyerPub,
        sellerPub,
        principal,
        disputedAuthors,
        rulingAttested,
        disputed: rulingAttested,
        createdAt: blockTs,
        settledAt: blockTs,
        currency,
        turnSec,
        usedOnion,
        isBeta
      });
    } else {
      const prev = settledByTxid.get(txid);
      if (body.disputed === true) prev.disputedAuthors.add(authorPub);
      if (rulingAttested) prev.rulingAttested = true;
      prev.disputed = Boolean(
        prev.rulingAttested
        || (prev.disputedAuthors.has(prev.buyerPub) && prev.disputedAuthors.has(prev.sellerPub))
      );
      if (!prev.currency && currency) prev.currency = currency;
      if (prev.turnSec == null && turnSec != null) prev.turnSec = turnSec;
      if (usedOnion) prev.usedOnion = true;
    }

    const sRec = settledByTxid.get(txid);
    const sAcct = String(body.buyerAccountCommitmentHex || "").trim().toLowerCase();
    if (
      sRec
      && body.accountSignedBySeller === true
      && authorPub === sellerPub
      && /^[0-9a-f]{64}$/.test(sAcct)
    ) {
      sRec.signedBuyerAcct = sAcct;
    }

    const rawRef = typeof body.referrerPub === "string" ? body.referrerPub.trim().toLowerCase() : "";
    if (rawRef === target && target !== buyerPub && target !== sellerPub) {
      const refKey = `${target}:${authorPub}`;
      if (!referralsByReferee.has(refKey)) {
        referralsByReferee.add(refKey);
        referrals.push({
          referrerPub: target,
          refereePub: authorPub,
          settlementTxid: txid,
          settledAt: blockTs
        });
      }
    }

    const reviewedPub = authorPub === buyerPub ? sellerPub : buyerPub;
    const reviewKey = `${txid}:${authorPub}`;
    if (reviewedPub === target && !reviewsByTxAndAuthor.has(reviewKey)) {
      const stars = Number(body.ratingStars);
      let cleanText = "";
      try { cleanText = sanitizeTestimonialText(body.testimonial || ""); } catch { cleanText = ""; }
      const hasStars = Number.isInteger(stars) && stars >= 1 && stars <= 5;
      if (hasStars) {
        reviewsByTxAndAuthor.add(reviewKey);
        endorsements.push({
          stars,
          testimonial: cleanText,
          reviewerPub: authorPub,
          reviewerName: formatAnonNym(authorPub).humanName,
          settlementTxid: txid,
          createdAt: evTs
        });
      }
      const sampleSec = body.makerReplySec != null && Number.isFinite(Number(body.makerReplySec)) && Number(body.makerReplySec) >= 0
        ? Math.round(Number(body.makerReplySec))
        : turnSec;
      if (sampleSec != null) {
        replySamples.push(sampleSec);
      }
    }
  }

  let settledTrades = 0;
  let disputes = 0;
  let buyTrades = 0;
  let sellTrades = 0;
  let volumeAtomic = 0n;
  let firstSeenAt = null;
  const peerSet = new Set();
  const currencySet = new Set();
  const tradeRecords = [];

  for (const t of settledByTxid.values()) {
    if (t.buyerPub !== target && t.sellerPub !== target) continue;
    const isBuyer = t.buyerPub === target;
    const peerPub = isBuyer ? t.sellerPub : t.buyerPub;
    settledTrades += 1;
    if (isBuyer) buyTrades += 1;
    else sellTrades += 1;
    if (peerPub && peerPub !== target) peerSet.add(peerPub);
    if (t.currency) currencySet.add(t.currency);
    volumeAtomic += t.principal;
    if (t.disputed) disputes += 1;
    else if (isBuyer && t.signedBuyerAcct) {
      const sAt = Number(t.settledAt || t.createdAt);
      const prevAt = signedAccounts.get(t.signedBuyerAcct);
      if (!prevAt || sAt < prevAt) signedAccounts.set(t.signedBuyerAcct, sAt);
    }
    if (t.createdAt > 0 && (firstSeenAt === null || t.createdAt < firstSeenAt)) {
      firstSeenAt = t.createdAt;
    }
    tradeRecords.push({
      txid: t.txid,
      settledAt: t.settledAt || t.createdAt,
      peerPub,
      currency: t.currency || "",
      isBuyer,
      turnSec: t.turnSec,
      disputed: Boolean(t.disputed),
      usedOnion: Boolean(t.usedOnion),
      isBeta: t.isBeta !== false
    });
  }

  const ratingsCount = endorsements.length;
  const averageStars = ratingsCount
    ? Number((endorsements.reduce((acc, r) => acc + r.stars, 0) / ratingsCount).toFixed(1))
    : null;
  replySamples.sort((a, b) => a - b);
  const medianReplySec = replySamples.length
    ? replySamples[Math.floor(replySamples.length / 2)]
    : null;
  const fastSettler = settledTrades >= 2 && medianReplySec != null && medianReplySec <= 600;

  const nymObj = formatAnonNym(target);
  const xmrVol = Number(volumeAtomic) / 1e12;
  const volumeTier = xmrVol >= 10 ? "T3 (10+ XMR)" : xmrVol >= 1 ? "T2 (1+ XMR)" : xmrVol > 0 ? "T1 (<1 XMR)" : "T0 (New)";
  const ageDays = firstSeenAt ? Math.max(0, Math.floor((Number(nowSec) - firstSeenAt) / 86400)) : 0;
  return {
    signedAccounts: Object.fromEntries(signedAccounts),
    pubkey: target,
    nym: nymObj.display,
    humanName: nymObj.humanName,
    settledTrades,
    disputes,
    buyTrades,
    sellTrades,
    distinctPeers: peerSet.size,
    currencies: [...currencySet].sort(),
    tradeRecords,
    referrals,
    volumeAtomic: volumeAtomic.toString(),
    volumeTier,
    firstSeenAt,
    ageDays,
    averageStars,
    ratingsCount,
    testimonials: endorsements.filter((e) => e.testimonial.length > 0),
    endorsements,
    medianReplySec,
    fastSettler,
    tier0Eligible: settledTrades === 0
  };
}

export async function refreshVerifiedReputationMap({
  pubkeys = [],
  receiptEvents = [],
  lookupNodes = [],
  proofCache = new Map(),
  dedupState: externalDedupState = null,
  verifyEvent = null,
  signer = null,
  fetchImpl = globalThis.fetch,
  minConfirmations = 10,
  nowSec = Math.floor(Date.now() / 1000),
  timeoutMs = 12_000
} = {}) {
  const confirmedFeeProofs = await verifyFeeProofsForReceipts({
    receiptEvents,
    targetPubkeys: pubkeys,
    lookupNodes,
    proofCache,
    verifyEvent,
    signer,
    fetchImpl,
    minConfirmations,
    nowSec,
    timeoutMs
  });
  const dedupState = (
    externalDedupState
    && externalDedupState.settledByTxid instanceof Map
    && externalDedupState.globalSeenContracts instanceof Map
  )
    ? externalDedupState
    : { settledByTxid: new Map(), globalSeenContracts: new Map() };
  while (dedupState.settledByTxid.size > 2048) {
    const oldestTx = dedupState.settledByTxid.keys().next().value;
    if (oldestTx === undefined) break;
    dedupState.settledByTxid.delete(oldestTx);
  }
  while (dedupState.globalSeenContracts.size > 2048) {
    const oldestDig = dedupState.globalSeenContracts.keys().next().value;
    if (oldestDig === undefined) break;
    dedupState.globalSeenContracts.delete(oldestDig);
  }
  const reputations = new Map();
  for (const rawPub of pubkeys || []) {
    const pub = String(rawPub || "").toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(pub) || reputations.has(pub)) continue;
    const rep = await evaluateFeeAnchoredReputation({
      pubkey: pub,
      receiptEvents,
      verifyEvent,
      signer,
      confirmedFeeProofs,
      nowSec,
      dedupState
    });
    reputations.set(pub, rep);
  }
  return { reputations, confirmedFeeProofs, dedupState };
}


const COMBO_REGISTRY = new Map();

export function refreshComboDisplay(sel) {
  const api = COMBO_REGISTRY.get(sel);
  if (api) api.sync();
}

export function enhanceSearchableSelect(sel, placeholder = "Type to filter...") {
  const doc = sel?.ownerDocument;
  if (!sel || !doc || !sel.parentNode || COMBO_REGISTRY.has(sel)) return;
  const wrap = doc.createElement("div");
  wrap.className = "combo-wrap";
  sel.parentNode.insertBefore(wrap, sel);
  sel.classList.add("hidden");
  wrap.appendChild(sel);

  const btn = doc.createElement("button");
  btn.type = "button";
  btn.className = "combo-btn";
  btn.setAttribute("aria-expanded", "false");
  const btnLbl = doc.createElement("span");
  const caret = doc.createElement("span");
  caret.textContent = "\u25be";
  btn.append(btnLbl, caret);

  const panel = doc.createElement("div");
  panel.className = "combo-panel hidden";
  const search = doc.createElement("input");
  search.type = "search";
  search.className = "combo-search";
  search.placeholder = placeholder;
  search.autocomplete = "off";
  const list = doc.createElement("div");
  list.className = "combo-list";
  panel.onclick = (ev) => ev.stopPropagation();
  panel.append(search, list);
  wrap.append(btn, panel);

  const close = () => {
    panel.classList.add("hidden");
    btn.setAttribute("aria-expanded", "false");
  };
  const renderOpts = () => {
    const q = search.value.trim().toLowerCase();
    list.textContent = "";
    for (const opt of [...sel.options]) {
      const txt = opt.textContent || opt.value;
      if (q && opt.value !== "OTHER" && !txt.toLowerCase().includes(q) && !opt.value.toLowerCase().includes(q)) {
        continue;
      }
      const item = doc.createElement("button");
      item.type = "button";
      item.className = `combo-opt${opt.value === sel.value ? " selected" : ""}`;
      item.textContent = txt;
      item.onclick = () => {
        sel.value = opt.value;
        search.value = "";
        close();
        sync();
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      };
      list.appendChild(item);
    }
  };
  const sync = () => {
    const curOpt = [...sel.options].find((o) => o.value === sel.value) || sel.options[0];
    btnLbl.textContent = curOpt ? curOpt.textContent : "";
    if (!panel.classList.contains("hidden")) renderOpts();
  };
  btn.onclick = () => {
    const opening = panel.classList.contains("hidden");
    for (const other of COMBO_REGISTRY.values()) other.close();
    if (opening) {
      search.value = "";
      panel.classList.remove("hidden");
      btn.setAttribute("aria-expanded", "true");
      renderOpts();
    }
  };
  btn.onkeydown = (ev) => {
    if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault();
      for (const other of COMBO_REGISTRY.values()) other.close();
      panel.classList.remove("hidden");
      btn.setAttribute("aria-expanded", "true");
      search.value = ev.key;
      search.focus();
      renderOpts();
    }
  };
  search.oninput = renderOpts;
  search.onkeydown = (ev) => {
    if (ev.key === "Escape") {
      close();
      btn.focus();
    } else if (ev.key === "Enter") {
      const first = list.querySelector(".combo-opt");
      if (first) {
        ev.preventDefault();
        first.click();
      }
    }
  };
  doc.addEventListener("click", (ev) => {
    if (!wrap.contains(ev.target)) close();
  });
  COMBO_REGISTRY.set(sel, { sync, close });
  sync();
}
