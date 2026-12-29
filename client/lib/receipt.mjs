import { bytesToHex, sha256, utf8Bytes } from "./ed25519.mjs";
import { isExactAnonymousRail } from "./protocol.mjs";

export const RECEIPT_CODE_ALPHABET = "23456789BCDFGHJKLMNPQRSTVWXYZ";
export const BANK_COMMIT_FORMAT = "monerosouk-bank-commit-v1";

export async function generateFiatVerificationCode({ tradeId, receiverSeedHex }) {
  if (typeof tradeId !== "string" || tradeId.length < 3) throw new Error("BAD_TRADE_ID");
  if (typeof receiverSeedHex !== "string" || !/^[0-9a-f]{64}$/i.test(receiverSeedHex)) {
    throw new Error("BAD_RECEIVER_SEED");
  }
  const digest = await sha256(
    utf8Bytes(`MONEROSOUK_FIAT_RECEIPT_CODE_V1|${receiverSeedHex.toLowerCase()}|${tradeId}`)
  );
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += RECEIPT_CODE_ALPHABET[digest[i] % RECEIPT_CODE_ALPHABET.length];
  }
  return code;
}

export function formatFiatVerificationCode(code) {
  if (typeof code !== "string" || !/^[0-9A-Z]{8}$/.test(code)) throw new Error("BAD_RECEIPT_CODE");
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function normalizeAccountHolderName(rawName) {
  const norm = String(rawName || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
  if (norm.length < 3 || norm.length > 120) {
    throw new Error("BANK_HOLDER_NAME_INVALID");
  }
  return norm;
}

export async function createBankNameCommitment({
  holderName,
  saltHex,
  nowSec = Math.floor(Date.now() / 1000)
}) {
  const normalized = normalizeAccountHolderName(holderName);
  const cleanSalt = String(saltHex || "").toLowerCase();
  if (!/^[0-9a-f]{32,64}$/.test(cleanSalt)) throw new Error("BANK_COMMIT_BAD_SALT");
  const ts = Number(nowSec);
  if (!Number.isInteger(ts) || ts <= 0) throw new Error("BANK_COMMIT_BAD_TIMESTAMP");
  const commitmentHex = bytesToHex(
    await sha256(utf8Bytes(`MONEROSOUK_BANK_HOLDER_V1|${cleanSalt}|${normalized}`))
  );
  return {
    format: BANK_COMMIT_FORMAT,
    commitmentHex,
    saltHex: cleanSalt,
    committedAt: ts,
    tokenCount: normalized.split(" ").length
  };
}

export function evaluateBankCommitmentAge(commitment, nowSec = Math.floor(Date.now() / 1000)) {
  if (!commitment || commitment.format !== BANK_COMMIT_FORMAT) {
    throw new Error("BANK_COMMIT_INVALID");
  }
  if (!/^[0-9a-f]{64}$/.test(String(commitment.commitmentHex || "").toLowerCase())) {
    throw new Error("BANK_COMMIT_INVALID");
  }
  if (!/^[0-9a-f]{32,64}$/.test(String(commitment.saltHex || "").toLowerCase())) {
    throw new Error("BANK_COMMIT_INVALID");
  }
  const committedAt = Number(commitment.committedAt || 0);
  if (!Number.isInteger(committedAt) || committedAt <= 0) throw new Error("BANK_COMMIT_INVALID");
  const ageSec = Math.max(0, Number(nowSec) - committedAt);
  const ageDays = Math.floor(ageSec / 86400);
  const ageTier = ageDays >= 7 ? "ESTABLISHED (7d+)" : ageDays >= 1 ? "AGING (1-7d)" : "NEW (<24h)";
  return { ageSec, ageDays, ageTier, commitmentHex: commitment.commitmentHex.toLowerCase() };
}

export async function verifyBankSenderAgainstCommitment({
  commitment,
  observedSenderName,
  nowSec = Math.floor(Date.now() / 1000)
}) {
  const age = evaluateBankCommitmentAge(commitment, nowSec);
  const normalized = normalizeAccountHolderName(observedSenderName);
  const observedHashHex = bytesToHex(
    await sha256(utf8Bytes(`MONEROSOUK_BANK_HOLDER_V1|${commitment.saltHex.toLowerCase()}|${normalized}`))
  );
  let diff = 0;
  for (let i = 0; i < 64; i++) {
    diff |= observedHashHex.charCodeAt(i) ^ age.commitmentHex.charCodeAt(i);
  }
  const match = diff === 0;
  return {
    match,
    commitmentHex: age.commitmentHex,
    observedHashHex,
    ageDays: age.ageDays,
    ageTier: age.ageTier,
    warning: match ? null : "THIRD_PARTY_SENDER_MISMATCH"
  };
}

export const PAYMENT_BUCKET_FORMAT = "monerosouk-payment-bucket-v1";
export const PAYMENT_NAME_MATCH_WARNING =
  "Enter at least your First Name and Last Initial (e.g. Samuel W) matching the name your bank or payment app shows during or after the transfer. If it does not match, the seller must not release Monero and you may lose your security deposit.";
export const PAYMENT_CUSTOM_NAME_WARNING =
  "If this custom method is a bank transfer or payment app that shows a name (such as PayPal, PayPay, Wise, or Revolut), enter at least your First Name and Last Initial matching the account. New accounts start at a 0.2 XMR buy cap until 1 signed trade plus 7 days post-trade.";

const RAIL_ALIAS_MAP = Object.freeze({
  "PROMPTPAY": "PROMPTPAY",
  "PROMPTPAY QR": "PROMPTPAY",
  "SEPA": "SEPA",
  "SEPA INSTANT": "SEPA",
  "PAYPAL": "PAYPAL",
  "PAYPAL F F": "PAYPAL",
  "PAYPAL FRIENDS FAMILY": "PAYPAL",
  "PAYPAL FRIENDS AND FAMILY": "PAYPAL",
  "PAYPAY": "PAYPAY",
  "WISE": "WISE",
  "TRANSFERWISE": "WISE",
  "REVOLUT": "REVOLUT",
  "ZELLE": "ZELLE",
  "ZELLE DOMESTIC PUSH": "ZELLE",
  "ACH": "ACH",
  "ACH BANK TRANSFER": "ACH",
  "FPS": "FPS",
  "FASTER PAYMENTS": "FPS",
  "INTERAC": "INTERAC",
  "INTERAC E TRANSFER": "INTERAC",
  "THAI INSTANT BANK TRANSFER": "THAI BANK TRANSFER",
  "THAI BANK TRANSFER": "THAI BANK TRANSFER",
  "CASH IN PERSON": "CASH IN PERSON",
  "CASH BY MAIL": "CASH BY MAIL",
  "CASH BY MAIL TRACKED": "CASH BY MAIL",
  "CARDLESS": "CARDLESS ATM",
  "CARDLESS ATM": "CARDLESS ATM"
});

export function canonicalRailMatchKey(railIdOrName) {
  let s = String(railIdOrName || "").normalize("NFKC").trim().toUpperCase();
  if (!s) return "";
  s = s.replace(/^(?:(?:CUSTOM|OTHER)\s*:\s*)+/i, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return RAIL_ALIAS_MAP[s] || s;
}

export function railsMatchForBucket(bucketRailId, offerRailId) {
  const a = canonicalRailMatchKey(bucketRailId);
  const b = canonicalRailMatchKey(offerRailId);
  return Boolean(a && b && a === b);
}

export function classifyPaymentRailForNameWarning(railIdOrName) {
  const raw = String(railIdOrName || "").trim();
  const up = raw.toUpperCase();
  if (!raw || up === "OTHER" || up.startsWith("CUSTOM:") || up.startsWith("OTHER:")) return "CUSTOM";
  return isExactAnonymousRail(raw) ? "ANON" : "BANK";
}

export function namesMatchFirstAndLastInitial(committedName, observedName) {
  try {
    const a = normalizeAccountHolderName(committedName);
    const b = normalizeAccountHolderName(observedName);
    if (a === b) return true;
    const at = a.split(" ");
    const bt = b.split(" ");
    if (at.length < 2 || bt.length < 2 || at[0] !== bt[0]) return false;
    const al = at[at.length - 1];
    const bl = bt[bt.length - 1];
    return al === bl || (al.length === 1 && bl.startsWith(al)) || (bl.length === 1 && al.startsWith(bl));
  } catch (_) {
    return false;
  }
}

export function requiresNamedPaymentBucket(railIdOrName) {
  const token = String(railIdOrName || "").trim();
  if (!token) return true;
  return !isExactAnonymousRail(token);
}

export async function createPaymentBucket({
  id = "",
  railId,
  currency = "",
  label = "",
  holderName = "",
  accountDetails = "",
  addressNote = "",
  acknowledgeNameMatchWarning = false,
  saltHex,
  nowSec = Math.floor(Date.now() / 1000)
}) {
  const rail = String(railId || "").trim();
  if (!rail) throw new Error("PAYMENT_BUCKET_RAIL_REQUIRED");
  const named = requiresNamedPaymentBucket(rail);
  let commitment = null;
  let cleanHolder = "";
  if (named) {
    if (acknowledgeNameMatchWarning !== true) {
      throw new Error("PAYMENT_BUCKET_NAME_WARNING_ACK_REQUIRED");
    }
    cleanHolder = normalizeAccountHolderName(holderName);
    commitment = await createBankNameCommitment({ holderName: cleanHolder, saltHex, nowSec });
  } else if (String(holderName || "").trim()) {
    cleanHolder = normalizeAccountHolderName(holderName);
    commitment = await createBankNameCommitment({ holderName: cleanHolder, saltHex, nowSec });
  }
  const details = String(accountDetails || "").trim();
  if (named && details.length < 3) {
    throw new Error("PAYMENT_BUCKET_DETAILS_REQUIRED");
  }
  const bucketId = String(id || `bkt-${rail.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${nowSec}`);
  let accountCommitmentHex = null;
  if (commitment) {
    const detNorm = details.toUpperCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 160);
    accountCommitmentHex = bytesToHex(
      await sha256(utf8Bytes(`MONEROSOUK_PAY_ACCT_V1|${commitment.saltHex}|${canonicalRailMatchKey(rail)}|${cleanHolder}|${detNorm}`))
    );
  }
  return {
    format: PAYMENT_BUCKET_FORMAT,
    id: bucketId,
    railId: rail,
    currency: String(currency || "").toUpperCase().trim(),
    label: String(label || rail).trim().slice(0, 60),
    requiresNameMatch: named,
    holderName: cleanHolder,
    accountDetails: details.slice(0, 600),
    addressNote: String(addressNote || "").trim().slice(0, 240),
    nameCommitment: commitment,
    accountCommitmentHex,
    createdAt: Number(nowSec)
  };
}

export function buildProtocolPaymentPayload({
  bucket,
  currency = "",
  nowSec = Math.floor(Date.now() / 1000)
}) {
  if (!bucket || bucket.format !== PAYMENT_BUCKET_FORMAT) {
    throw new Error("PAYMENT_BUCKET_INVALID");
  }
  const age = bucket.nameCommitment ? evaluateBankCommitmentAge(bucket.nameCommitment, nowSec) : null;
  return {
    railId: bucket.railId,
    currency: String(currency || bucket.currency || "").toUpperCase().trim(),
    requiresNameMatch: Boolean(bucket.requiresNameMatch),
    committedHolderName: bucket.holderName || null,
    accountDetails: bucket.accountDetails,
    addressNote: bucket.addressNote || null,
    commitmentHex: age ? age.commitmentHex : null,
    accountCommitmentHex: bucket.accountCommitmentHex || (age ? age.commitmentHex : null),
    nameCommitment: bucket.nameCommitment ? {
      format: bucket.nameCommitment.format,
      commitmentHex: String(bucket.nameCommitment.commitmentHex || "").toLowerCase(),
      saltHex: String(bucket.nameCommitment.saltHex || "").toLowerCase(),
      committedAt: Number(bucket.nameCommitment.committedAt || 0),
      tokenCount: Number(bucket.nameCommitment.tokenCount || 1)
    } : null,
    accountAgeDays: age ? age.ageDays : 0,
    accountAgeTier: age ? age.ageTier : "UNCOMMITTED",
    counterpartyWarning: bucket.requiresNameMatch
      ? "Verify that the sender name on your bank or payment app matches committedHolderName. If it does not match, do not complete the trade; open a dispute."
      : null
  };
}

export async function verifyProtocolPaymentPayload(payload, nowSec = Math.floor(Date.now() / 1000)) {
  if (!payload || typeof payload !== "object") return null;
  const railId = String(payload.railId || "").trim().slice(0, 80);
  const currency = String(payload.currency || "").toUpperCase().trim().slice(0, 12);
  const accountDetails = String(payload.accountDetails || "").trim().slice(0, 600);
  const addressNote = payload.addressNote ? String(payload.addressNote).trim().slice(0, 240) : null;
  const hasCommitClaim = Boolean(payload.committedHolderName || payload.commitmentHex || payload.nameCommitment);
  if (!hasCommitClaim) {
    return {
      railId,
      currency,
      requiresNameMatch: requiresNamedPaymentBucket(railId),
      committedHolderName: null,
      commitmentHex: null,
      accountCommitmentHex: null,
      nameCommitment: null,
      commitmentVerified: false,
      accountDetails,
      addressNote,
      accountAgeDays: 0,
      accountAgeTier: "UNCOMMITTED"
    };
  }
  const nc = payload.nameCommitment;
  if (!nc || !payload.committedHolderName) throw new Error("BUCKET_COMMITMENT_PROOF_MISSING");
  if (Number(nc.committedAt || 0) > Number(nowSec) + 300) throw new Error("BUCKET_COMMITMENT_IN_FUTURE");
  const check = await verifyBankSenderAgainstCommitment({
    commitment: nc,
    observedSenderName: String(payload.committedHolderName),
    nowSec
  });
  if (!check.match) throw new Error("BUCKET_COMMITMENT_HASH_MISMATCH");
  if (payload.commitmentHex && String(payload.commitmentHex).toLowerCase() !== check.commitmentHex) {
    throw new Error("BUCKET_COMMITMENT_HEX_MISMATCH");
  }
  const rawAcctHex = String(payload.accountCommitmentHex || "").toLowerCase();
  return {
    railId,
    currency,
    requiresNameMatch: requiresNamedPaymentBucket(railId),
    accountCommitmentHex: /^[0-9a-f]{64}$/.test(rawAcctHex) ? rawAcctHex : check.commitmentHex,
    committedHolderName: normalizeAccountHolderName(payload.committedHolderName),
    commitmentHex: check.commitmentHex,
    nameCommitment: {
      format: BANK_COMMIT_FORMAT,
      commitmentHex: check.commitmentHex,
      saltHex: String(nc.saltHex).toLowerCase(),
      committedAt: Number(nc.committedAt),
      tokenCount: Number(nc.tokenCount || 1)
    },
    commitmentVerified: true,
    accountDetails,
    addressNote,
    accountAgeDays: check.ageDays,
    accountAgeTier: check.ageTier
  };
}
