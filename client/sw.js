const CACHE = "monerosouk-v0.3.0-beta.2";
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
const ASSET_HASHES = /* ASSET_HASHES_START */{"_headers":"6764cff5ca778663c3f43238ba0f2dd6994fde4897099a1ca2e63987725311ab","app.js":"aeed98440792ac5ed4027d3278a36c2e7cbe1a3859a6b344c174414070b26281","data/rails.json":"297e9817562c8c6af4179ba17315ad4e5346d5f8ce19691a1a56e8ff7aa924e9","i18n/ar.json":"12d93b528885be18b023a92e8ab335a4c2ba740ae125446f630d3c0adc8643c5","i18n/bn.json":"436c099fb2886621fd0f020167583faecb63e5f13c8ff5bf57c6222a7129770d","i18n/de.json":"ebc1e7daa3610f08e122803ae6ef02f58d7a24e7420835eab72647135bc144c6","i18n/en.json":"becdd28d72f409459b042c0373636048effe1c758bfcf81779e725267ca2bdc1","i18n/es.json":"3f9d815d606531f037fa345dc15ab4469605b3f583f3f872cffa9a9d47d6cd2b","i18n/fa.json":"f521e88f00047fb71bf06b8bfeaa8461d2e1c41881d251a9e2851b993620519a","i18n/fr.json":"13402f4f1f04e32ac25b46854b9cc60fb4d5ba97000139f2c19adba22e54f981","i18n/ha.json":"4630889c2e29864f7bd20be85b894524b5c2cf951113f146c62724e20ca5ae80","i18n/hi.json":"0633b5f616c61999c5308a7802a18f0f755d8efe6efc45d2d87e46a72407a54a","i18n/id.json":"6385679c8ecb9d606e4a21f0d3afc82e78dc898e71dd2d80fbea405247837e8d","i18n/ja.json":"2a2a190211426eec7ea816fb582cd38def364c474404eae9f77ce30937a5c156","i18n/ko.json":"3c8e675223a1da05786f20f14d6c7e69c8b889188b8f234099468fa201d87bb2","i18n/mr.json":"cf4fae3e29a33e795b31858756707956ab07f506bb516a814a456c8c47e1e077","i18n/pa.json":"4fb859f54af69ccf7a27601c0ac89ef407749b6d224e4e066d43a98472b49e44","i18n/pcm.json":"dd0b9811c8294b40a015e975109a1ec3b118f3a3ce258fd3a2ca84e250e19a19","i18n/pt.json":"d6d0ce6f786e58b9ef4115308eaf2ca3ab2fd8449f7e05ca14e3b51b03c75f9c","i18n/ru.json":"5fb4eecfd0bf645aa8915a2e568bb2025870a3c6c2d04357710cf670dbad114b","i18n/sw.json":"16a5a17a538edd844a2dc6f7211694b0039cb913e10149280b5e75c3a2822c3f","i18n/ta.json":"7705888212e49e80c3b7373158e47bb0d101a609fa8f27b860f83722afdc2ab8","i18n/te.json":"3654dfb382867c1ec39a34180bb5d9e43040e0a234197952b7cd702206d9bb04","i18n/th.json":"925bd4f1a213b0875ad6fbf1437c6183223844a1cdbd126dbdef929ca1f4d6f9","i18n/tl.json":"5d7c8f1af956ba360dca1a4bc93c4010670c53791f7a7f3e2a4de02c48bf66d8","i18n/tr.json":"c2790bfce630699a6ec259fc35db93195b129b20a3ce9be2c053b12c7a795e14","i18n/ur.json":"bc8f54c8d459a21e74d433aef52b2722a8aa234d13d9598c3f5913e894f3bb93","i18n/vi.json":"16f8a84a658f0a2b8633c330a3bf5caee891d30a21d6a57139fc7bb549d980fc","i18n/zh.json":"1da4cd1869fff5a981900d3854c7017370ede048aaf6ff31c14bbdc3bb259070","index.html":"9e5d7fe54c2a10419d49271eaac86254607101bfa98828ce5559ca4da84dc5de","lib/arbiter_auth.mjs":"72c6c0d3fa3fc1e85350b72d1193c1a231863b9e3e018a00742fd258b97df177","lib/arbiter_desk.mjs":"37abc5d734272ee41489fccf167508d071da1fee08940b4eebf8d5cc650448b5","lib/arbiter_portal.mjs":"ea6341945ec2fb08922e6ae8aa0febbb7a37879d1b2ca458c1495e770dda3214","lib/arbiter_qr.mjs":"deba3122fd4eb7a1ef9ca031773b3fdf7220da539ce43ed84a22c6e03ae56b6f","lib/badges.mjs":"99077dcf9fbb5e6d417b3b31b6d3cbd4efb9d9bae13613dc3c9f171af6153008","lib/chain_sync.mjs":"8e0a340f2bf122269124f6cb38bee8bab2332b1ef56d4f2888cf62b5f8ddd407","lib/ed25519.mjs":"de1a72a002eef9290963abdb406b1af6c65c396da77549c4c977a1c81e7b843a","lib/identity.mjs":"b668a41c36efbc7924085fe5dd150e1e221b744f2f23337e586f10c265eb8995","lib/maker_desk.mjs":"17d68fcdbe442523596d120513fdf7e7c70767cbbe258a9caf178176e1e3f49a","lib/monero_scan.mjs":"6ebac21891a1e59db66590bf24506197b8a31892dad7c292844ae84709df89ef","lib/nip44.mjs":"d1e9d78c6f31e4b23c915de0e72cbcd25cc91322baf8c71c6bfdf54af722549a","lib/node_pools.mjs":"4433148d645a33cb2e29251daf6e746eeac9430182f09f4d77222c9877d59d3a","lib/nostr_client.mjs":"6645139c8c740ac5854ac8e1bc1ed7cc6e313fc31bad812bb03478a04543cfd2","lib/nostr_transport.mjs":"a2fce58ac6ac6abc6066f8b0eab1347e83cb3daab5f3b8e5e14c73e742cc2d87","lib/price_oracle.mjs":"049d3d831176c930eae37d81d4ac6889ad89787d7b3d259110e7b42891592879","lib/protocol.mjs":"b4b2233c1ccf5fdfec0e25a761e2f9c294824801fae503a2748395885fd379fa","lib/receipt.mjs":"cd78dc469dcc4d604291f0937fd85bc866bfce19e201da31235d185fbb0ffd4b","lib/rpc_guard.mjs":"ca89c85fc9deeb5bbc850435387e493878f5608fa3d227aec536c8fc09bc1afb","lib/rtl.mjs":"465893a99c73a1145b722a07fcbbf6155c2a0c6916ba0ccf4a1172e9980b3af6","lib/seed_backup.mjs":"dc00ace4938df69f2656ae58af70bb365c11d36d6331f304aa699c1f00a91cc1","lib/signer_abi.mjs":"a9c499aa930a3cbfed1f7240c763697a7c062b1dad7d9f6030629847dd830d32","lib/storage_idb.mjs":"bde5a03b87b9b394091ede8b7d45f593ffee99ff8d8099f85a2170fbfd0ad654","lib/trade_chat.mjs":"31f838b82c334c5cfc3cbcbb3bf368ba41373c5670a71ea211dda63b8d799398","lib/trade_room.mjs":"d7d6482616c40461f7b5af94b92fd5f129de3e54d18ecb54e213bf59f4975a0c","lib/wasm_signer_runtime.mjs":"54de12e9e03e9cbf96d1e7ca888eeac495844a0e7cc39be17935236f09a1fcd8","lib/watermark.mjs":"e978dd7835934c59ef9dede6932eab1e9a44080980e1209c9f415a3cb22de896","manifest.webmanifest":"9d8b7babcaed03dc5b0b01fad6da7b4d844448e13de81a1a21c014c964a4fc85","monero_2of3.wasm":"9848bab0b9c49a1831cec8cb3f0b607697959c895647de998809e47eba6805ba","styles.css":"da329cb66c7f33c72e19029bde5f49304c87e9c067d4a74f794409b823cee02a","vault-worker.js":"04deef3670eca7c8f1b8c62317f20e9eb826ccbf2a9b894dcd66e2e9b2543811"}/* ASSET_HASHES_END */;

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
  })());
  self.clients.claim();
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
      const cached = await caches.match(e.request);
      if (cached) return await verifyAssetResponse(rel, cached);
      const res = await fetch(e.request);
      if (!res || !res.ok) {
        return new Response("Asset unavailable", { status: res ? res.status : 503 });
      }
      return await verifyAssetResponse(rel, res);
    } catch (_) {
      return new Response("Integrity check failed", { status: 503 });
    }
  })());
});
