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
    await sha256(utf8Bytes(`MONEROSOUK_BANK_HOLDER_V2|${cleanSalt}|${ts}|${normalized}`))
  );
  return {
    format: BANK_COMMIT_FORMAT,
    version: 2,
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
  const saltLow = commitment.saltHex.toLowerCase();
  const ts = Number(commitment.committedAt);
  const v2HashHex = bytesToHex(
    await sha256(utf8Bytes(`MONEROSOUK_BANK_HOLDER_V2|${saltLow}|${ts}|${normalized}`))
  );
  const eqConst = (a, b) => {
    let d = 0;
    for (let i = 0; i < 64; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
  };
  let observedHashHex = v2HashHex;
  let match = eqConst(v2HashHex, age.commitmentHex);
  if (!match && Number(commitment.version || 1) !== 2) {
    const v1HashHex = bytesToHex(
      await sha256(utf8Bytes(`MONEROSOUK_BANK_HOLDER_V1|${saltLow}|${normalized}`))
    );
    if (eqConst(v1HashHex, age.commitmentHex)) {
      observedHashHex = v1HashHex;
      match = true;
    }
  }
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
  "Enter at least your First Name and Last Initial (e.g. Clint E) matching the name your bank or payment app shows during or after the transfer. If it does not match, the seller must not release Monero and you may lose your security deposit.";
export const PAYMENT_CUSTOM_NAME_WARNING =
  "If this custom method is a bank transfer or payment app that shows a name (such as PayPal, PayPay, Wise, or Revolut), enter at least your First Name and Last Initial matching the account. New accounts start at a 0.2 XMR buy cap until 1 signed trade plus 7 days post-trade.";

const RAIL_ALIAS_MAP = Object.freeze({
  "PROMPTPAY": "PROMPTPAY",
  "PROMPTPAY QR": "PROMPTPAY",
  "SEPA": "SEPA",
  "SEPA INSTANT": "SEPA",
  "SEPA BANK TRANSFER": "SEPA",
  "PAYPAL": "PAYPAL",
  "PAYPAL FF": "PAYPAL",
  "PAYPAL FNF": "PAYPAL",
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
  "ACH USD": "ACH",
  "ACH BANK TRANSFER": "ACH",
  "FPS": "FPS",
  "UK FPS": "FPS",
  "HK FPS": "FPS",
  "FASTER PAYMENTS": "FPS",
  "UK FASTER PAYMENTS": "FPS",
  "UK FASTER PAYMENTS FPS": "FPS",
  "FASTER PAYMENT SYSTEM": "FPS",
  "INTERAC": "INTERAC",
  "INTERAC E TRANSFER": "INTERAC",
  "THAI INSTANT BANK TRANSFER": "THAI BANK TRANSFER",
  "THAI BANK TRANSFER": "THAI BANK TRANSFER",
  "PIX": "PIX",
  "PIX INSTANT": "PIX",
  "MPESA": "M PESA",
  "M PESA": "M PESA",
  "WECHAT": "WECHAT PAY",
  "WECHAT PAY": "WECHAT PAY",
  "ALIPAY": "ALIPAY",
  "LIGHTNING": "BITCOIN LIGHTNING",
  "BTC LN": "BITCOIN LIGHTNING",
  "BTC LIGHTNING": "BITCOIN LIGHTNING",
  "BITCOIN LIGHTNING": "BITCOIN LIGHTNING",
  "CASH IN PERSON": "CASH IN PERSON",
  "CASH BY MAIL": "CASH BY MAIL",
  "CASH BY MAIL TRACKED": "CASH BY MAIL",
  "CARDLESS": "CARDLESS ATM",
  "CARDLESS ATM": "CARDLESS ATM"
});

export const MULTI_CURRENCY_FAMILIES = Object.freeze({
  WISE: "Wise",
  REVOLUT: "Revolut"
});

export function canonicalRailMatchKey(railIdOrName) {
  let s = String(railIdOrName || "").normalize("NFKC").trim().toUpperCase();
  if (!s) return "";
  s = s.replace(/^(?:(?:CUSTOM|OTHER)\s*:\s*)+/i, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (/^(?:WISE|REVOLUT)\s+[A-Z]{3}$/.test(s)) s = s.split(" ")[0];
  return RAIL_ALIAS_MAP[s] || s;
}

export function getMultiCurrencyFamily(railIdOrName) {
  const k = canonicalRailMatchKey(railIdOrName);
  return Object.prototype.hasOwnProperty.call(MULTI_CURRENCY_FAMILIES, k) ? k : null;
}

const GENERIC_RAIL_PARTS = new Set([
  "BANK", "BANK TRANSFER", "TRANSFER", "INSTANT", "INSTANT EFT",
  "DOMESTIC PUSH", "CASH", "BY MAIL", "L2", "ON CHAIN", "ON CHAIN L2",
  "TRACKED", "TRACKED MAIL", "PORTUGAL", "MADEIRA", "BALI", "JAKARTA", "TOKYO", "OSAKA"
]);

function catalogRailMatchKeys(railObj) {
  const keys = new Set();
  const add = (raw) => {
    const k = canonicalRailMatchKey(raw);
    if (k && k.length >= 2 && !GENERIC_RAIL_PARTS.has(k)) keys.add(k);
  };
  const name = String(railObj?.name || "").trim();
  const id = String(railObj?.id || "").trim();
  if (id) add(id);
  if (name) {
    add(name);
    const noParens = name.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    if (noParens) add(noParens);
    for (const m of name.matchAll(/\(([^)]{2,30})\)/g)) {
      const inner = String(m[1] || "").trim();
      if (/^[A-Z0-9-]{3,12}$/.test(inner)) add(inner);
    }
    for (const seg of noParens.split("/")) {
      const clean = seg.trim();
      if (clean.length >= 3) add(clean);
    }
  }
  return keys;
}

export function findCatalogRailMatch(rawName, catalogRails = []) {
  const want = canonicalRailMatchKey(rawName);
  if (!want || want.length < 2) return null;
  let fallback = null;
  for (const r of catalogRails || []) {
    if (!r || !r.name) continue;
    const exactName = String(r.name).normalize("NFKC").trim().toUpperCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const rawClean = String(rawName || "").normalize("NFKC").trim().toUpperCase().replace(/^(?:(?:CUSTOM|OTHER)\s*:\s*)+/i, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (exactName === rawClean) return r;
    const keys = catalogRailMatchKeys(r);
    if (keys.has(want) && !fallback) fallback = r;
  }
  return fallback;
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
  currencies = null,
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
  const cleanCur = String(currency || "").toUpperCase().trim();
  const cleanCurs = Array.isArray(currencies) && currencies.length
    ? [...new Set(currencies.map((c) => String(c || "").toUpperCase().trim()).filter(Boolean))].sort()
    : (cleanCur ? [cleanCur] : []);
  const primaryCur = cleanCur || cleanCurs[0] || "";
  return {
    format: PAYMENT_BUCKET_FORMAT,
    id: bucketId,
    railId: rail,
    currency: primaryCur,
    ...(cleanCurs.length > 1 || getMultiCurrencyFamily(rail) ? { currencies: cleanCurs.length ? cleanCurs : (primaryCur ? [primaryCur] : []) } : {}),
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
      ...(bucket.nameCommitment.version ? { version: Number(bucket.nameCommitment.version) } : {}),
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
  if (Number(nc.committedAt || 0) < 1_700_000_000) throw new Error("BUCKET_COMMITMENT_TIMESTAMP_INVALID");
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
  const cleanHolder = normalizeAccountHolderName(payload.committedHolderName);
  const saltLower = String(nc.saltHex).toLowerCase();
  const detNormUni = accountDetails.toUpperCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 160);
  const detNormAscii = accountDetails.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim().slice(0, 160);
  const railKeyCur = canonicalRailMatchKey(railId);
  const railKeyLegacyAscii = String(railId || "").trim().toUpperCase().replace(/^(?:(?:CUSTOM|OTHER)\s*:\s*)+/i, "").replace(/[^A-Z0-9]+/g, " ").trim();
  const hashAcct = async (rk, dn) => bytesToHex(await sha256(utf8Bytes(`MONEROSOUK_PAY_ACCT_V1|${saltLower}|${rk}|${cleanHolder}|${dn}`)));
  const expectedAcctHex = await hashAcct(railKeyCur, detNormUni);
  const allowedAcctHashes = new Set([expectedAcctHex, check.commitmentHex]);
  allowedAcctHashes.add(await hashAcct(railKeyLegacyAscii, detNormAscii));
  allowedAcctHashes.add(await hashAcct(railKeyCur, detNormAscii));
  const fam = getMultiCurrencyFamily(railId);
  if (fam && /^[A-Z]{3}$/.test(currency)) {
    allowedAcctHashes.add(await hashAcct(`${fam} ${currency}`, detNormUni));
    allowedAcctHashes.add(await hashAcct(`${fam} ${currency}`, detNormAscii));
  }
  const rawAcctHex = String(payload.accountCommitmentHex || "").toLowerCase();
  if (rawAcctHex) {
    if (!/^[0-9a-f]{64}$/.test(rawAcctHex) || !allowedAcctHashes.has(rawAcctHex)) {
      throw new Error("BUCKET_ACCOUNT_COMMITMENT_MISMATCH");
    }
  }
  return {
    railId,
    currency,
    requiresNameMatch: requiresNamedPaymentBucket(railId),
    accountCommitmentHex: rawAcctHex || expectedAcctHex,
    committedHolderName: cleanHolder,
    commitmentHex: check.commitmentHex,
    nameCommitment: {
      format: BANK_COMMIT_FORMAT,
      ...(nc.version ? { version: Number(nc.version) } : {}),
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
