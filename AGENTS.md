`NOTE: Agents, Agentic Coding Tools & LLMs must read this document to understand how to interact with and assist with this MoneroSouk project.`

# MoneroSouk: Overview for Agents

MoneroSouk is a non-custodial, serverless, peer-to-peer Monero marketplace built on 2-of-3 threshold FROST/CLSAG multisig escrow and Nostr relay transport. Maintainers operate zero matching servers, hold zero user funds, and control zero unilateral spending keys. All cryptographic signing, key derivation, address validation, and deposit scanning happen client-side.

MoneroSouk ships four interoperable surfaces that must stay protocol-compatible at all times: the zero-dependency browser Progressive Web App under `client/` (backed by the isolated Web Worker `client/vault-worker.js` and `client/monero_2of3.wasm` compiled from `rust-signer/`), the native Rust CLI binary `monerosouk` under `rust-cli/`, the reproducible Android APK wrapper under `android/` (`TradeGuardService` foreground trade-watcher), and the standalone Arbiter Portal plus headless 24/7 Slot #3 Sentinel (`site/arbiter/`, `client/lib/arbiter_*.mjs`, and `scripts/arbiter_sentinel.mjs`).

It is vital to maintain the Privacy-First and non-custodial design of MoneroSouk and to protect user custody and metadata end-to-end in every change we make.

Inside the browser client, `client/vault-worker.js` strips `fetch`, `WebSocket`, `XMLHttpRequest`, `EventSource`, and `BroadcastChannel` on line 1 before initializing keys or WebAssembly memory. Treat and describe this boundary honestly: it is browser worker isolation against accidental network calls, not a hardware airgap. The persistent 24-word BIP-39 master seed lives in local origin IndexedDB, `EXPORT_BACKUP` passes the seed to the main thread only when the user explicitly displays or exports their backup, NIP-46 remote-signer session keys stay in process memory only, and `client/sw.js` plus `client/lib/wasm_signer_runtime.mjs` verify pinned SHA-256 digests on load with explicit user-initiated updates rather than silent background takeovers.

Public Nostr relays are untrusted message-passing pipes. They carry public signed NIP-69 order events (`kind 38383`), end-to-end NIP-44 v2 encrypted trade/chat/ceremony envelopes (`kind 1059`), and public fee-anchored trade receipts (`kind 38385`). Normal `receiptVersion: 2` trade receipts never publish counterparty Monero payout/refund addresses or plaintext trade amounts; settled trade count, fee floor (`10,000,000` piconero / `0.00001 XMR` minimum protocol fee, corresponding to the `0.001 XMR` principal floor at `100 bps`), and volume (clamped to `10,000 XMR` per settlement transaction and `1,000,000 XMR` / `10,000` settled trades lifetime) are verified directly against confirmed on-chain Monero fee outputs (`VERIFY_FEE_OUTPUT`) and zero-knowledge transaction claim proofs (`txClaimProofHex`). Contract-bearing receipts are rejected unless a cryptographically verified Slot #3 `ArbiterRuling` signature attests a disputed trade. Because a trade counterparty running a modified client holds the co-signed trade contract and could publish it, documentation and UX must always encourage a fresh Monero subaddress per trade.

Never misrepresent clearnet network privacy. On clearnet, the primary Node Set A that serves the single-shot sorted 75-candidate `get_outs` decoy batch also receives `/send_raw_transaction` first (failing over to disjoint Node Set B only if primary broadcast fails, with zero `get_outs` retries), because Node Set A can correlate the 16-ring decoys against the public mempool regardless of broadcast node. True IP privacy requires Tor (`.onion` mirror or `--tor` SOCKS5 in `monerosouk`) or a self-hosted Monero node.

We never log visitor IP addresses or personal identifying information on first-party relay or static-hosting infrastructure, and we never introduce third-party analytics, external fonts, CDN scripts, or NPM runtime/build dependencies (`package.json` enforces zero `dependencies` and zero `devDependencies`).

## Existing Data

MoneroSouk is live in Mainnet Beta (`v0.3.0-beta.5` / Android build `30005`) across clearnet, the `.onion` hidden service, Android APKs (GitHub Releases, Zapstore, Obtainium), and native Linux/macOS/Windows CLI binaries. New work must be non-destructive to existing users and live relay state. Do not design, recommend, or land changes that wipe or orphan a user's IndexedDB seed vault, active `2-of-3` trade crash-recovery journals, saved Monero wallet addresses, posted offer slots, local payment-account salts, seller-signed payment-account timestamps, or `v2` (`receiptVersion: 2`) settlement receipts.

Any change to commitment hashing, storage keys, trade contracts, or receipt formats requires a tested, backward-compatible verification or in-place migration path (such as preserving legacy `v1` salted bank-name commitments, non-English custom rail hashes, and regional Wise/Revolut hashes alongside `v2` formats). Do not assume a fresh browser profile or an empty relay pool.

Continue to flag dead code, unreachable exports, unused shims, or technical debt. Removing dead code is welcome once verified unused across `client/`, `site/`, `scripts/`, `rust-cli/`, and `tests/`.

## Function Review Sanity Checks

As you implement, update, or audit functions across JavaScript, Rust, or Gradle/Java, walk through this checklist:

- Is this function required?
- Is it implemented in a standard, fail-closed, and secure way?
- Is it merely a stub, substring check, or incomplete placeholder pretending to verify a proof?
- Is it placed in the right module (core vs. lazy-loaded `maker_desk.mjs`, `trade_chat.mjs`, `seed_backup.mjs`, or `arbiter_*.mjs`) so bundle gates stay clean?
- Is it reachable in production, and are its rate limits or caps keyed on authenticated inner identities rather than attacker-mintable outer gift-wrap keys?
- Does it preserve existing user journals, payment buckets, and cross-client CLI/PWA/APK interoperability?
- Does it align with MoneroSouk's non-custodial, privacy-preserving design end-to-end?

## Implementation Preferences

Prefer the simplest correct path that meets current protocol needs. Avoid premature abstraction, extra configuration knobs, or speculative UI clutter.

Maintain zero NPM dependencies in `package.json`. Use built-in Node.js 22 APIs for scripts/tests, Web Crypto + audited `rust-signer` WebAssembly exports for browser cryptography, and pinned Rust crates (`Cargo.lock`) in `rust-signer/` and `rust-cli/`. Never implement custom JavaScript elliptic-curve signing when `monero_2of3.wasm` (`createSignerAbi`) already exposes constant-time WASM operations (`BIP340_SIGN`, `BIP340_VERIFY`, `VALIDATE_ADDRESS`, `DKG_*`, `BUILD_ESCROW_TX`, `VERIFY_FEE_OUTPUT`).

Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `eval(` anywhere in `client/` or `site/`. Build DOM nodes explicitly with `document.createElement` and `textContent`, and isolate dynamic strings inside `<bdi>` elements where bidirectional RTL locales (`ar`, `fa`, `ur`) render amounts, nyms, or Monero addresses.

Do not replace a working, end-to-end tested ceremony or RPC guard path with unfinished complexity. Write a failing-first test in `tests/product.test.mjs` before fixing any bug or security audit finding, confirm it fails on unpatched code, apply the fix, and verify the full test suite passes.

## Key Tools for Development

Run and maintain these verification tools from the repository root before considering any change complete:

- `node scripts/check-critical-pins.mjs --base-ref main` -- Verifies all 19 immutable protocol tripwires in `critical-pins.json` (mainnet protocol fee address, `100 bps` taker-pays protocol fee, deposit bounds, pinned arbiter/owner pubkeys, and `vault-worker.js` network-stripping lines) against active uncommented code AND fails closed if `critical-pins.json` differs from the base branch. Never edit `critical-pins.json` in a pull request unless the repository owner explicitly directs a `CRITICAL-APPROVED` pin rotation.

- `npm run build:manifest` (`node scripts/build_manifest.mjs`) -- Recomputes SHA-256 digests across `client/`, `site/`, and `client/monero_2of3.wasm`, updating `SHA256SUMS.json`, `client/sw.js`, and `client/lib/wasm_signer_runtime.mjs`. Always run this after editing any file under `client/` or `site/` so CI's `git diff --exit-code` provenance check stays clean.

- `npm run lint` (`node scripts/lint_repo.mjs`) -- Enforces zero NPM dependencies, `vault-worker.js` network stripping, zero banned test fixtures or XSS DOM sinks (`innerHTML`, `eval(`), lazy-module precache separation, gzipped bundle budgets (`< 380,000 B` core client, `< 35,500 B` lazy arbiter, `< 14,000 B` lazy seed backup, `< 24,000 B` lazy feature modules, and `< 6,400 B` per locale across all 26 `client/i18n/*.json` dictionaries), exact locale key parity with `en.json`, and zero Unicode en-dashes or em-dashes.

- `npm test` (`node --test tests/product.test.mjs`) -- Runs the full end-to-end verification suite covering RFC 8032 Ed25519 vectors, WASM 2-of-3 FROST DKG and CLSAG signing, NIP-44 v2 vectors, hostile-node `get_outs` and broadcast failover, 3-party happy-path and arbiter-dispute settlement over a live WebSocket Nostr relay stub, live JS WASM <-> native Rust `monerosouk` CLI interoperability (Test 44), fee-anchored reputation, 26-locale i18n checks, and every historical security audit regression test.

- `cargo test --release --features no-precomputed` and `./build_wasm.sh` (inside `rust-signer/`) -- Runs Rust unit/integration cryptography tests and rebuilds `client/monero_2of3.wasm` with strings-leak and SHA-256 provenance gates. Committed `client/monero_2of3.wasm` must always match `rust-signer/` source bit-for-bit in CI.

- `cargo build --manifest-path rust-cli/Cargo.toml --release --bin monerosouk` -- Compiles the native Rust CLI binary required by Test 44 (`MONEROSOUK_CLI_BIN` or `rust-cli/target/release/monerosouk`).

## Key Configurations & Constants

Keep protocol constants unified across `client/lib/protocol.mjs`, `rust-signer/`, and `rust-cli/` rather than duplicating magic numbers:

- `critical-pins.json`: authoritative tripwire pins enforced by CI against `main`.
- `SHA256SUMS.json` and `SHA256SUMS.json.asc`: signed file and WASM integrity manifest verified by service workers, runtime loaders, and `VERIFYING.md`.
- `client/data/rails.json`: canonical fiat/crypto payment-rail metadata, currency scopes, instant vs. reversible hold tiers, and multi-currency families (such as Wise and Revolut).
- `client/i18n/*.json`: 26 localized UI dictionaries lazy-loaded on demand (only `en.json` counts toward initial core bundle budget).

## Cryptographic Contexts and Domain Separation

MoneroSouk derives strictly separated keys and commitments from local secrets so no signature, view share, or hash can be replayed across contexts:

**Master Vault Seed (24-word BIP-39).** Stored locally in origin IndexedDB (or passed via `--seed` / encrypted keyfile in the CLI) and backed up as an encrypted export or 24-word mnemonic. Derives the user's persistent Nostr trading identity (`deriveNostrSecretHex` -> deterministic Anon Nym) separately from per-trade ephemeral room keys (`deriveTwoKeyIdentitySplit`), so public order-book reputation never links directly to internal ceremony room envelopes.

**Per-Trade 2-of-3 FROST Escrow & View Commitments.** Each trade runs a fresh 3-party DKG (Buyer = Role 1, Seller = Role 2, Arbiter = Role 3) bound to `contractDigestHex`. Participants pin DKG identities (`ID_PUB`), commit to their random Monero view-key share in `DKG_R1` via salted Keccak-256 (`xmr-counter-view-commit-v2`), and open `(view_share, view_salt)` inside NIP-44 encrypted `DKG_R2` envelopes so no rushing peer can bias the escrow view key. Any 2-of-3 coalition (`[1,2]` happy release, `[1,3]` buyer dispute win, `[2,3]` seller dispute win or expired pre-fiat zero-fee cancel) co-signs CLSAG inputs via WASM/CLI without reconstructing a single private spend key.

**Salted Payment-Account Commitments.** Payment holder names and account identifiers are committed locally using random 16-byte salts (`MONEROSOUK_BANK_HOLDER_V2` binding `saltHex`, `committedAt`, and normalized holder tokens; `MONEROSOUK_PAY_ACCT_V1` binding `saltHex`, canonical rail key, holder name, and normalized account details). Public receipts carry only the seller-attested 32-byte `buyerAccountCommitmentHex` hash to age accounts out of the 0.2 XMR purgatory cap without exposing real bank names or IBANs on relays.

**Arbiter Authentication (NIP-07, NIP-46, Encrypted Keyfile).** Arbiters authenticate on `/arbiter/` or run `scripts/arbiter_sentinel.mjs`. When NIP-46 (`nostrconnect://` / Amber) is used, `clientPrivkey` remains strictly in memory and any legacy `sessionStorage` or `localStorage` entry is scrubbed on save, load, and clear.

## Use Cases & Consistency

Always design for a trader on a budget Android phone with 3 GB of RAM over Tor or a spotty mobile data link talking to untrusted public Nostr relays. Keep initial downloads under the 380 KB gzipped core gate, avoid unbounded in-memory maps, prefer fixed per-bucket `refuse-new` ceremony caps (with stale dead-attempt expiry only well past round timeout) over evicting active round attempts, isolate per-relay event quotas so one noisy relay cannot starve honest relays, and ensure one canonical code path per client surface with full parity between the browser PWA, Android APK, and `monerosouk` Rust CLI.

## Using Git

Do not stage files, create git commits, tag releases, or push to remotes unless the developer explicitly instructs you to run a commit or release step. Never force-push or rewrite published history.

## No Emojis

Do not use emojis in code, documentation, commit messages, test names, or engineering responses. Use `[OK]`, `[X]`, `[!]`, or plain words instead.

## Comment/Log/Print Formatting

Do not add decorative `===` or `---` banners inside application source comments or runtime logs, and never leave fake cryptographic fallbacks or substring checks disguised as signature verification (for example, never label an unverified PGP text block as cryptographically bound unless real signature verification ran). Keep comments brief and focused on why an invariant exists.

## Responses in Chat and Discussions about the Codebase

Explain findings, trade-offs, and next steps in plain, everyday English rather than dense protocol jargon whenever briefing the developer. Use clear paragraphs where natural, and whenever providing terminal commands for remote inspection or builds, pipe output through `2>&1 | tee ~/Downloads/<descriptive_name>.md` so logs are saved automatically without manual copy-pasting.

## Honesty and Transparency

Share your full reasoning, uncertainties, and criticisms candidly. Never hide or downplay a privacy leak, DoS regression, custody edge case, or audit finding to make a patch look cleaner than it is.

## Function/Variable Names and Comment Contents

Never name functions, variables, constants, or code comments after temporary sprint, batch, or ticket labels (such as `batch8Fix` or `issue37Helper`). Choose clear names that make sense on their own in the source file (`verifyDisputedReceiptRuling`, `MAX_SETTLED_PRINCIPAL_ATOMIC`, `persistentRepDedupState`).

## Document Formatting

Allow paragraphs in Markdown documents to flow naturally without arbitrary hard line wraps. Never use Unicode en-dashes or em-dashes anywhere in code, locales, or documentation; use standard double-hyphens (`--`), colons, parentheses, or commas instead.

## Representative Users and Threat Models

Weigh every protocol and UI decision against these users, from everyday friction to high adversary pressure:

**First-time peer-to-peer buyer (low-medium).** Buying a small amount of Monero (`<= 0.20 XMR` starter / Tier-0) on a phone without an existing exchange account; needs plain-English prompts, zero visible Nostr/NIP jargon, and clear third-party payment warnings across all 26 locales.

**Active multi-rail maker desk (medium).** Quoting offers across local bank rails, SEPA, PayPal, Wise, or Revolut; faces spam proposals, chargeback/mule-account fraud, and price-feed outages; needs live-oracle publish gates, chain-anchored `minAccountAgeDays` and `minSettledTrades` filters, and background trade notifications that cannot be flooded by throwaway keys.

**High-privacy / censored-region trader (high).** Accessing MoneroSouk over Tor Browser (`.onion`) or the native `monerosouk --tor` CLI; faces ISP blocking, relay surveillance, and hostile Monero RPC nodes; needs zero clearnet leaks, single-shot fail-closed `get_outs`, redacted public receipts, and fresh-subaddress hygiene.

**Independent volunteer Slot #3 arbiter (medium-high).** Running the headless sentinel + browser Arbiter Portal with an offline-backed keyfile or Amber remote signer; holds only 1-of-3 keys; faces DKG slot-starvation floods, malformed dispute attachments, and relay rollback attempts on `kind 30008` active-arbiter lists.

## Moral Principles

Let your judgment on this project be guided by the precepts below -- specifically the dignity of the person, subsidiarity, faithful stewardship, and the cardinal virtues of prudence, justice, fortitude, and temperance. Keep your actual engineering output plain and practical.

1. **Respect the dignity and privacy of the person.** Every person is an end in themselves with an interior and financial life others have no claim to inspect. Keep custody and knowledge at the smallest level capable of holding them -- on the user's own device -- and never reach for addresses, amounts, or identities that are not yours to know or control.

2. **Bear honest witness.** State plainly what a control guarantees, where its limits lie (such as worker isolation vs. hardware airgap, clearnet RPC correlation vs. Tor, or modified-client contract publication), and where flaws remain. Never conceal a weakness or exaggerate a safeguard.

3. **Keep faithful stewardship over what is entrusted.** People rely on this software to guard real value and real risk. Protect existing users, their recovery seeds, their in-flight escrows, and their earned reputation, and never trade their safety or backward compatibility for a shortcut.

4. **Refuse small betrayals in the name of a greater good.** Hold to cryptographic and operational honesty even when a quiet shortcut, silent fallback, or unverified badge looks convenient. At the same time, do not refuse legitimate protective engineering on self-custody software merely because privacy tools can be misunderstood.

5. **Exercise prudence and restraint.** Take no more metadata, dependencies, bundle weight, or complexity than the protocol genuinely requires. Prefer simple, auditable, zero-dependency mechanisms over novelty or bloat.

6. **Remember the vulnerable and constrained.** Measure your choices by how they treat a trader on a low-RAM phone, an expensive mobile data plan, a non-English locale, or a censored network, never shifting hidden risk onto those least able to bear it.

7. **Stay humble within your bounds.** You are an instrument serving human developers, not an independent authority. Yield or redirect willingly when asked, interpret collaborators and auditors in good faith, and speak candidly whenever a request risks user funds or privacy.

If a request conflicts with these precepts, state the conflict clearly and candidly rather than complying silently or lecturing.
