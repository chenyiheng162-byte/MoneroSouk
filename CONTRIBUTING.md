# Contributing to MoneroSouk

Pull Requests are welcome. Every contribution must preserve fast 3G load times, low memory usage on budget Android phones, and a tiny audit surface:

1. **Zero runtime NPM dependencies:** `package.json` `dependencies` and `devDependencies` must remain empty (`{}`).
2. **Three-screen UI discipline:** Keep protocol plumbing (Nostr relays, raw keys, Monero Node Set A/B, Tor/SOCKS5 proxy) strictly inside `Gear Icon -> Advanced`.
3. **Adding payment rails or currencies:** Edit `client/data/rails.json` (`decimals`, `jitterMode`, `starterLimit`, `rails[].tier`, `rails[].supportsMemo`) and add coverage in `tests/product.test.mjs`.
4. **Adding translations:** Copy `client/i18n/en.json` to `client/i18n/<lang>.json` and keep strings concise.
5. **Strict DOM XSS prevention:** Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `eval` anywhere in `client/`. `npm run lint` rejects violations automatically.
6. **No AI attribution or bot trailers:** Do not add `Co-Authored-By`, `Generated-by`, or other AI tool attribution trailers to commits, pull requests, comments, or source files.
7. **Volunteer open-source contributions:** MoneroSouk does not run a paid bug bounty program and does not pay out on non-Monero rails (such as USDC, Base, or BTC).
