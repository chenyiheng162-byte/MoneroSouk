const CACHE = "monerosouk-v0.3.0-beta.4";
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
const ASSET_HASHES = /* ASSET_HASHES_START */{"_headers":"6764cff5ca778663c3f43238ba0f2dd6994fde4897099a1ca2e63987725311ab","app.js":"93c8d1ae8ff47e3f7b32f807a49f832c52914af007a740776bf9c275d7897e88","data/rails.json":"0cf11ab2e63020b12d2a206c795c455ddd3fa77921f796f76a38a5a4718554e9","i18n/ar.json":"86ff7c249994f00a8749446f864db5daba2b5181589e1ec1dc80f11b42fcbb27","i18n/bn.json":"166f4ccacf9bc3e4014396984505e87d008a2b8ffa0a70b69924a9aba7ea0c55","i18n/de.json":"d62a970ce576b059b14a398942b77132d8d5b3e531ec0f961860d34557777705","i18n/en.json":"8bcdbb019ea980af9ae1c2f3c942d545f767b8a86ee9533a9b5f602ab5ad4340","i18n/es.json":"b0c9e10f23037db62fca9d56eb205c3078cc3fff4a9b809cddd92b9fbe9d3c92","i18n/fa.json":"a63e339032c19de1a6b9a076bb268cc34d054df810f18a5b5fc7adc5620c6b79","i18n/fr.json":"b1161a6f4f990f79185fa626c3d3647b237e68ae510af8f2d52cac192d553565","i18n/ha.json":"3a4472b81631ea56deab86109adaa359a65646f9aac8d0deb95bfdb323e00a3e","i18n/hi.json":"badf26e5ae7c89ef917c0c44466dc743abe48ededfab31040feb55e0504ecc22","i18n/id.json":"d7186fffe03f48da6e7db620abad49e168d94a47e0faf844dd34004320983311","i18n/ja.json":"df9a53e19c7007f32defd8b7c574507e8e3206645f913a6dcb6ef6b12c5b119f","i18n/ko.json":"95bc9e8ac0b56f3c9f04c3730ea5dc3f6d7abd86362acbf1ebb9b70f30120ab8","i18n/mr.json":"90ae38486e1d018eb0b1f18ef98095a244406587725e26efb516f747160a7a4e","i18n/pa.json":"c753bc32118b1ab12540beec46ca576a17beb0970b832d4262f4037e95ed4867","i18n/pcm.json":"7b2703b689e0fda0f45628d23e1a64549c76b22261b7ba573aae7ef31943273e","i18n/pt.json":"db6edba51ea5a05f3c348e21c1dd540fbceb6f83f848c5186ff00fd067bd0112","i18n/ru.json":"c562254a09434f538610f4a109b753fecdf66fc1e5221855be3aabff3a8b223d","i18n/sw.json":"43f9601be004efab1c188774a1bc4e3a885ae45381caac1d755d61b648435894","i18n/ta.json":"73a95b9fe8aa544ed8fe49a277f174320f35fd053e43014fb9e12b56e9076877","i18n/te.json":"d4a6b644b2f81671216b5ca33c890ee0611ea9e31fc5affa2b98abf49da46377","i18n/th.json":"d450f792ea5bde376a16ede9caabba813ecd9db2b9e293320095a5cd9209598d","i18n/tl.json":"4c2f1a566ef7e1726179395b588875075c9d7d4d821abdc0da7c5db69531dbc7","i18n/tr.json":"6d8b6fd396b603487f98224740086becb260cec9c0a79278999fce12536541da","i18n/ur.json":"7950e01e3563c5536073e56f8601b51ef2a7d454f9a2b38a9692abb24acf0c5a","i18n/vi.json":"9e95b862263a02800fece36c390da35a4bcfc92de298d0a70abc4b52ff929501","i18n/zh.json":"cec751178dfbe468d9f661b4e9dbac137edc4c04130efd4cf7685635a1dca4c8","index.html":"6b23a123b9741e3e84a83b55f28e894da89a3ae0dd7c17a06989184eb3d7c1b2","lib/arbiter_auth.mjs":"72c6c0d3fa3fc1e85350b72d1193c1a231863b9e3e018a00742fd258b97df177","lib/arbiter_desk.mjs":"de36553a4f24d28830a78ebc899ae0704414c8d060f23b0ab52cc986bee0f841","lib/arbiter_portal.mjs":"8f9f45b6b55f3fb7ed0ebccde2b3e66a46e7e81056e4ae37204a5ac2f8becd38","lib/arbiter_qr.mjs":"deba3122fd4eb7a1ef9ca031773b3fdf7220da539ce43ed84a22c6e03ae56b6f","lib/badges.mjs":"6a0fa4ad11f4b72e8a36a493bfdcd993fcac8bbf0e61ce1ae7a9c51efcccc30c","lib/chain_sync.mjs":"44e0bbb28398ac197f41dd99b23641b3130f3d7c34dcc5fcb55a521c0e4049c4","lib/ed25519.mjs":"de1a72a002eef9290963abdb406b1af6c65c396da77549c4c977a1c81e7b843a","lib/identity.mjs":"b668a41c36efbc7924085fe5dd150e1e221b744f2f23337e586f10c265eb8995","lib/maker_desk.mjs":"96397ef5f96a5d83699bca995fa5a71d815bc9f53e7d1100ff4381f899d40160","lib/monero_scan.mjs":"6ebac21891a1e59db66590bf24506197b8a31892dad7c292844ae84709df89ef","lib/nip44.mjs":"d1e9d78c6f31e4b23c915de0e72cbcd25cc91322baf8c71c6bfdf54af722549a","lib/node_pools.mjs":"4433148d645a33cb2e29251daf6e746eeac9430182f09f4d77222c9877d59d3a","lib/nostr_client.mjs":"2d8e72a17b1e41739c24367ddafb7cc9bfbf5d96bb6a4fd5753e82d367562eb3","lib/nostr_transport.mjs":"ad627bb2080ccf10c490dc5d70a9bfa3daef417271b5b2e2f649f0d671bb40c8","lib/price_oracle.mjs":"5851e366cc9f224a9d33e8181055b4a91df4e4f7528748824d7cb9d7c7ac2a1e","lib/protocol.mjs":"55e184eb6d2a9b43735c60be92219af5cd61cb734359e0ea8016cc0062fd27a9","lib/receipt.mjs":"f26579e82f5337ba81f01720f788c291ddf1fc42fe1635243f4bf06d8e35587e","lib/rpc_guard.mjs":"72130ab014b7bf7792c8032dffdc954cdccd6c583dbd8367e637bb6b93ad9222","lib/rtl.mjs":"465893a99c73a1145b722a07fcbbf6155c2a0c6916ba0ccf4a1172e9980b3af6","lib/seed_backup.mjs":"dc00ace4938df69f2656ae58af70bb365c11d36d6331f304aa699c1f00a91cc1","lib/signer_abi.mjs":"a9c499aa930a3cbfed1f7240c763697a7c062b1dad7d9f6030629847dd830d32","lib/storage_idb.mjs":"bde5a03b87b9b394091ede8b7d45f593ffee99ff8d8099f85a2170fbfd0ad654","lib/trade_chat.mjs":"6ac58f8b59be29423f67f038692b2ea4516e0419244b6d9c9c60aca9f109f026","lib/trade_room.mjs":"d7d6482616c40461f7b5af94b92fd5f129de3e54d18ecb54e213bf59f4975a0c","lib/wasm_signer_runtime.mjs":"54de12e9e03e9cbf96d1e7ca888eeac495844a0e7cc39be17935236f09a1fcd8","lib/watermark.mjs":"e978dd7835934c59ef9dede6932eab1e9a44080980e1209c9f415a3cb22de896","manifest.webmanifest":"9d8b7babcaed03dc5b0b01fad6da7b4d844448e13de81a1a21c014c964a4fc85","monero_2of3.wasm":"9848bab0b9c49a1831cec8cb3f0b607697959c895647de998809e47eba6805ba","styles.css":"457f26c8ee20ac7016008202a74191ba318efd0415a77f88e490ca19aab7a038","vault-worker.js":"04deef3670eca7c8f1b8c62317f20e9eb826ccbf2a9b894dcd66e2e9b2543811"}/* ASSET_HASHES_END */;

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
  if (e.data === "SKIP_WAITING" && e.source) self.skipWaiting();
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
      return new Response("Integrity check failed", { status: 503 });
    }
  })());
});
