const CACHE = "monerosouk-v0.3.0-beta.3";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./vault-worker.js",
  "./monero_2of3.wasm",
  "./manifest.webmanifest",
  "./data/rails.json",
  "./lib/ed25519.mjs",
  "./lib/nip44.mjs",
  "./lib/nostr_transport.mjs",
  "./lib/node_pools.mjs",
  "./lib/chain_sync.mjs",
  "./lib/monero_scan.mjs",
  "./lib/signer_abi.mjs",
  "./lib/wasm_signer_runtime.mjs",
  "./lib/trade_room.mjs",
  "./lib/protocol.mjs",
  "./lib/price_oracle.mjs",
  "./lib/nostr_client.mjs",
  "./lib/rpc_guard.mjs",
  "./lib/storage_idb.mjs",
  "./lib/watermark.mjs",
  "./lib/identity.mjs",
  "./lib/receipt.mjs",
  "./lib/badges.mjs",
  "./lib/rtl.mjs",
  "./i18n/en.json"
];
const ASSET_HASHES = /* ASSET_HASHES_START */{"_headers":"6764cff5ca778663c3f43238ba0f2dd6994fde4897099a1ca2e63987725311ab","app.js":"e09b19b85627878d3714a28283a259e2f3a7513cf04c47ee368a7a50e764f098","data/rails.json":"297e9817562c8c6af4179ba17315ad4e5346d5f8ce19691a1a56e8ff7aa924e9","i18n/ar.json":"9e78344423c69d20fce46aa7a0f20d8d283aa83e02ea59006b7af198ae7fa183","i18n/bn.json":"d376074076ee9cc8e640e5b26d295f67c1285a6c677d2d272bba3a3f8b9c2b16","i18n/de.json":"b2684c0b61d1e0867764fad64ff38f4dd020de96673409cee70ed102d3bc1f7d","i18n/en.json":"5d3b0e44ef2523d14fa93f5ef9250381d005a8997cc7ebd25b2ccfb629f67669","i18n/es.json":"c2075545ee49a1d8b1468ef0582e45bda1b738f4d62575c1ed4da2e197eef57d","i18n/fa.json":"1bb0d542fa2699e4d0dbb92285ac9e68379c0f98de6bf2339f9519394dd736db","i18n/fr.json":"d23e12f60237d1dd6bcd2ef99611939d5c762b1c3af97df4bd156e127f6fb5fc","i18n/ha.json":"ecb31e3a076574036b6c0a76230f6ef6d1b2389b2966026667311ecb37c84e2b","i18n/hi.json":"20748eff08ef1fecfd60b3b101f596c82b113d92eff82e15815a4a7f2989ee57","i18n/id.json":"99ea022a79fec9ccba9b9fcdf82b01fa10528b46d6eced3261b49b64bad97f02","i18n/ja.json":"e2d807e3cfad77c1971f841cf14a71ed7d9f13feb5d8cb52cfdcdf8c54f96b34","i18n/ko.json":"457d8c10ac2b80ba32e574df804e9dc2af7401b3c2e178a2d56425a77e34e07c","i18n/mr.json":"9b43124ead5c5d59d17e5b0a6e785b26c33e4c272a54637511eb95a87d6749c0","i18n/pa.json":"ff4fb80a6b9e66314e01d382d8e645e946e9e4adb1d07c5a9ff95e8d5f9ee756","i18n/pcm.json":"c03138e516f5b9c579c70836e48172f8c57fbda08ce5cd8fa116af0a7624a8ae","i18n/pt.json":"b7a3789bb462b856058a1b2272bd21b10d3445a8e2d929504a1972d6ec78feab","i18n/ru.json":"859035db8d5f263e7be715be07a1b8b1ef17defddaaf351322bd955713ff46c8","i18n/sw.json":"616f2314f5b3c996ee4ba241af824ee532b253c7ffb5847fbfd62a2668948145","i18n/ta.json":"d2ee92d5f322268e4e1f975311e40b9ba00f3fb22c7e1a9d9509d232390526cb","i18n/te.json":"c07943dedfb27ecc5eba8a3c964f49f7fcb404e9684b646d4fcc794f06cb0f43","i18n/th.json":"4a0fd15294885a4e7a03099366d2bf11752fee740b1ad80e76644a56ca540fd0","i18n/tl.json":"790f8f5e2250c377b729900003022e773e9a156e1bbadfb8ddc3ed735ddeda38","i18n/tr.json":"1b4062960027208a951544e95be8d1cbf0e1ff0e960ad41f38254ade70bed670","i18n/ur.json":"f64f5255a26d15caba95450d3cd8990d6c1552e9e187ac6d08f3eaaa42c6dcd1","i18n/vi.json":"e2bd5c4d2022d44bf35be95e00194650d20fe0450b5aa5353dc1da26266ddbf2","i18n/zh.json":"b57ea3095ea5156b9df5edb204a05757572f5940ed8f839095aa9aa6eb649fdf","index.html":"10d3f4585c6b15a215f5d474af2fd1a776befd171842718d54ddadac4842aa3a","lib/arbiter_auth.mjs":"72c6c0d3fa3fc1e85350b72d1193c1a231863b9e3e018a00742fd258b97df177","lib/arbiter_desk.mjs":"654480572162364199ba3077edac810b4fe95dd7e72510dbba86975c3053f14d","lib/arbiter_portal.mjs":"34e7ac15761946380b94c01c8003188843ab26d785dd70635a66a1bb1151efa7","lib/arbiter_qr.mjs":"deba3122fd4eb7a1ef9ca031773b3fdf7220da539ce43ed84a22c6e03ae56b6f","lib/badges.mjs":"6a0fa4ad11f4b72e8a36a493bfdcd993fcac8bbf0e61ce1ae7a9c51efcccc30c","lib/chain_sync.mjs":"422a4b4fb8077119787ceb61acf0d8b6682ec26e139029ffc942923850362560","lib/ed25519.mjs":"de1a72a002eef9290963abdb406b1af6c65c396da77549c4c977a1c81e7b843a","lib/identity.mjs":"b668a41c36efbc7924085fe5dd150e1e221b744f2f23337e586f10c265eb8995","lib/maker_desk.mjs":"467b625faf0e258c69fc0af6bc00c594e7f7f5498ec549361affcd498044af58","lib/monero_scan.mjs":"6ebac21891a1e59db66590bf24506197b8a31892dad7c292844ae84709df89ef","lib/nip44.mjs":"d1e9d78c6f31e4b23c915de0e72cbcd25cc91322baf8c71c6bfdf54af722549a","lib/node_pools.mjs":"4433148d645a33cb2e29251daf6e746eeac9430182f09f4d77222c9877d59d3a","lib/nostr_client.mjs":"1d9eee3ad4706fd03d0f69704e01d128a03bd1e45abc9572bddc80d2c3ef89fb","lib/nostr_transport.mjs":"4866a7677384ff78de3c912a72b3fbcf7a916bea63a9cf44457172725c7157d4","lib/price_oracle.mjs":"049d3d831176c930eae37d81d4ac6889ad89787d7b3d259110e7b42891592879","lib/protocol.mjs":"4703b543084eb8868234b5684afc1c9c4434e6005bb7d86ed3f30d693ddca5ac","lib/receipt.mjs":"dc012c43dfd0e351850349d125100a1f21bd15efa263b2cd8c22ba2e34621601","lib/rpc_guard.mjs":"ca89c85fc9deeb5bbc850435387e493878f5608fa3d227aec536c8fc09bc1afb","lib/rtl.mjs":"465893a99c73a1145b722a07fcbbf6155c2a0c6916ba0ccf4a1172e9980b3af6","lib/seed_backup.mjs":"dc00ace4938df69f2656ae58af70bb365c11d36d6331f304aa699c1f00a91cc1","lib/signer_abi.mjs":"a9c499aa930a3cbfed1f7240c763697a7c062b1dad7d9f6030629847dd830d32","lib/storage_idb.mjs":"bde5a03b87b9b394091ede8b7d45f593ffee99ff8d8099f85a2170fbfd0ad654","lib/trade_chat.mjs":"068daea56146730f4096d19efa5159593e71de22e9bc6214f25304d63ee67a99","lib/trade_room.mjs":"d7d6482616c40461f7b5af94b92fd5f129de3e54d18ecb54e213bf59f4975a0c","lib/wasm_signer_runtime.mjs":"54de12e9e03e9cbf96d1e7ca888eeac495844a0e7cc39be17935236f09a1fcd8","lib/watermark.mjs":"e978dd7835934c59ef9dede6932eab1e9a44080980e1209c9f415a3cb22de896","manifest.webmanifest":"9d8b7babcaed03dc5b0b01fad6da7b4d844448e13de81a1a21c014c964a4fc85","monero_2of3.wasm":"9848bab0b9c49a1831cec8cb3f0b607697959c895647de998809e47eba6805ba","styles.css":"9c50335361c6abb19ad293b8864dade32bf86275cf00f443b1cbc70fc8d5d7f5","vault-worker.js":"04deef3670eca7c8f1b8c62317f20e9eb826ccbf2a9b894dcd66e2e9b2543811"}/* ASSET_HASHES_END */;

async function sha256Hex(buf) {
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function relForUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    const scope = new URL(self.registration.scope);
    if (u.origin !== scope.origin) return null;
    const decodedPath = decodeURIComponent(u.pathname);
    if (decodedPath.includes("\0") || decodedPath.includes("..") || decodedPath.includes("//")) {
      return "__INVALID_PATH__";
    }
    if (!decodedPath.startsWith(scope.pathname)) return null;
    const rel = decodedPath.slice(scope.pathname.length);
    return !rel || rel === "/" ? "index.html" : rel;
  } catch (_) {
    return "__INVALID_PATH__";
  }
}

async function verifyAssetResponse(rel, res) {
  if (rel === "sw.js") return res;
  const want = rel && Object.prototype.hasOwnProperty.call(ASSET_HASHES, rel) ? ASSET_HASHES[rel] : null;
  if (!want) throw new Error(`SW_UNLISTED_ASSET:${rel || "unknown"}`);
  const buf = await res.clone().arrayBuffer();
  const got = await sha256Hex(buf);
  if (got !== want) throw new Error(`SW_INTEGRITY_MISMATCH:${rel}`);
  return res;
}

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const asset of CORE_ASSETS) {
      const req = new Request(asset, { cache: "no-store" });
      const res = await fetch(req);
      if (!res.ok) throw new Error(`SW_PRECACHE_HTTP_${res.status}:${asset}`);
      const rel = asset === "./" ? "index.html" : asset.replace(/^\.\//, "");
      await verifyAssetResponse(rel, res);
      await cache.put(asset, res);
    }
  })());
});

self.addEventListener("message", (e) => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    } catch (_) {}
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const rel = relForUrl(e.request.url);
  if (!rel) return;
  e.respondWith((async () => {
    try {
      if (rel === "__INVALID_PATH__") {
        return new Response("Invalid asset path", { status: 400 });
      }
      if (e.request.mode === "navigate" && self.registration && self.registration.waiting) {
        try { self.registration.waiting.postMessage("SKIP_WAITING"); } catch (_) {}
      }
      const ownCache = await caches.open(CACHE);
      const cached = (await ownCache.match(e.request, { ignoreSearch: true }))
        || (rel === "index.html" ? await ownCache.match("./index.html") : null);
      if (cached) {
        try {
          return await verifyAssetResponse(rel, cached);
        } catch (_) {
          try { await ownCache.delete(e.request, { ignoreSearch: true }); } catch (_) {}
        }
      }
      const res = await fetch(new Request(e.request, { cache: "no-store" }));
      if (!res || !res.ok) {
        return new Response("Asset unavailable", { status: res ? res.status : 503 });
      }
      const verified = await verifyAssetResponse(rel, res);
      if (CORE_ASSETS.includes(`./${rel}`) || rel === "index.html") {
        try { await ownCache.put(rel === "index.html" ? "./index.html" : `./${rel}`, verified.clone()); } catch (_) {}
      }
      return verified;
    } catch (_) {
      try { if (self.registration) void self.registration.update(); } catch (_) {}
      if (e.request.mode === "navigate" && self.registration && self.registration.waiting) {
        try { self.registration.waiting.postMessage("SKIP_WAITING"); } catch (_) {}
        return new Response(
          "<!DOCTYPE html><meta charset=\"utf-8\"><meta http-equiv=\"refresh\" content=\"1\"><title>Updating MoneroSouk</title>",
          { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
        );
      }
      return new Response("Integrity check failed", { status: 503 });
    }
  })());
});
