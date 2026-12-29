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
const ASSET_HASHES = /* ASSET_HASHES_START */{"_headers":"6764cff5ca778663c3f43238ba0f2dd6994fde4897099a1ca2e63987725311ab","app.js":"c87334b3a2ac9f6bbe876e5c55c7eba14f2dc853e6b4551cc661bac836b6c6e4","data/rails.json":"297e9817562c8c6af4179ba17315ad4e5346d5f8ce19691a1a56e8ff7aa924e9","i18n/ar.json":"f54767c0be4be35fd32b5213851a80e9bc74d780d21d021ff6c388074a4bb232","i18n/bn.json":"e6340b0b106ef9a362fe99d23adc2c67ce816c59896fdfc8516c5ea68c2187b3","i18n/de.json":"d04990d9654bd5c83560ceb4d4642f0e3752e319ff8ad6c548042b7b143c40c7","i18n/en.json":"63592e1354c2090ac28d1f2c710a38840c79844ada403d44b2461fe93d8c8960","i18n/es.json":"fa616f37f57449c1d27744c8f45af4a9d56be71e1c6c583ce3be06bf3f1ea73c","i18n/fa.json":"3493201e7f899512d495f604a5fc142a45cd19881883a1a3db37e98fd6085c6c","i18n/fr.json":"2be1fb4f3c3090205ce9b25ddfe9eaeb6098c8cc3983aaaf4fa0612842a620bd","i18n/ha.json":"0f51cda0eb71f1559473e1bdaf269fc74fd63352fe5fdb87d870cc0d51f19639","i18n/hi.json":"46da48ce0994d6b0c2a7612f6446a412769c31d2ce319792c8034577ffd89a3c","i18n/id.json":"f8e510a9e839ff9b610bc580d60e99e442a8ed1f81b35a3e3f41ef37de4d42c6","i18n/ja.json":"7c65b2ba1b22a3d199834cda55c9f4750b56c104f993e6f95726bfc69d190156","i18n/ko.json":"908f0390a61dafb1724ba4230a077a86c4f80174ac424f53190d2ac5cd6c27e6","i18n/mr.json":"be95e4da6a0d4025323380d440f8f74386e0fa70bf7deca2c40d81b425996059","i18n/pa.json":"398732cdb19d056aeb9ad7e65f2d2118af99aaf21e16cc1e666db9fe28bc4c26","i18n/pcm.json":"98aaf9c1a9c4b82dbc6c7da2fd176633f42a84fd6d222b8da5021932bcc67cc8","i18n/pt.json":"892225e2f282a71dd49618b3aafd31755212e4d93c1aa77f3f0a356761d73c00","i18n/ru.json":"5f9d352da8a22907cd7dc9b322537055a5c4dfb2ae8630a4f9ae9490c9ecb81f","i18n/sw.json":"9a5c689055e0391602c9ae1ade2e6fa12c8789004c312d1194de29d3c360d118","i18n/ta.json":"c1df18332bee44f984f8ed9659f1165b5763d19b7cb20d7c5819920a4c916561","i18n/te.json":"ca9c5c7088b1529d0aa553c23d9977f0dc0749a5caf5254de513ebf3c4d14a05","i18n/th.json":"35269359fbc00632dec68155c526177b0cbde59678cb7b4a9b216e2b73a1d77c","i18n/tl.json":"3915bc46537ee863aaecf99bb8c4d398d4e0d77721fcc591f2cfd8f36dda3462","i18n/tr.json":"cd4c8746045aa47f9fce6572a3842efc55e66c3ea66163a2a516c7f61509a9b0","i18n/ur.json":"82e60457eaecdbb2ba51d2279ac228004451be59dead6b406e53d7296a970cd4","i18n/vi.json":"1aeabd855b31ff60f6fa860a5771dc0f62f30006f7d13f17ec4532b5314d424a","i18n/zh.json":"c0b2dbe7a515567de814a24dc5c437ea5bc2c47d402a6c9cd66ffeb06309028b","index.html":"7319e70264f01855de6fab5a637f9dbc55690e94ebc9a6473f152b81ada54325","lib/arbiter_auth.mjs":"72c6c0d3fa3fc1e85350b72d1193c1a231863b9e3e018a00742fd258b97df177","lib/arbiter_desk.mjs":"de36553a4f24d28830a78ebc899ae0704414c8d060f23b0ab52cc986bee0f841","lib/arbiter_portal.mjs":"8f9f45b6b55f3fb7ed0ebccde2b3e66a46e7e81056e4ae37204a5ac2f8becd38","lib/arbiter_qr.mjs":"deba3122fd4eb7a1ef9ca031773b3fdf7220da539ce43ed84a22c6e03ae56b6f","lib/badges.mjs":"6a0fa4ad11f4b72e8a36a493bfdcd993fcac8bbf0e61ce1ae7a9c51efcccc30c","lib/chain_sync.mjs":"44e0bbb28398ac197f41dd99b23641b3130f3d7c34dcc5fcb55a521c0e4049c4","lib/ed25519.mjs":"de1a72a002eef9290963abdb406b1af6c65c396da77549c4c977a1c81e7b843a","lib/identity.mjs":"b668a41c36efbc7924085fe5dd150e1e221b744f2f23337e586f10c265eb8995","lib/maker_desk.mjs":"96397ef5f96a5d83699bca995fa5a71d815bc9f53e7d1100ff4381f899d40160","lib/monero_scan.mjs":"6ebac21891a1e59db66590bf24506197b8a31892dad7c292844ae84709df89ef","lib/nip44.mjs":"d1e9d78c6f31e4b23c915de0e72cbcd25cc91322baf8c71c6bfdf54af722549a","lib/node_pools.mjs":"4433148d645a33cb2e29251daf6e746eeac9430182f09f4d77222c9877d59d3a","lib/nostr_client.mjs":"2d8e72a17b1e41739c24367ddafb7cc9bfbf5d96bb6a4fd5753e82d367562eb3","lib/nostr_transport.mjs":"ad627bb2080ccf10c490dc5d70a9bfa3daef417271b5b2e2f649f0d671bb40c8","lib/price_oracle.mjs":"5851e366cc9f224a9d33e8181055b4a91df4e4f7528748824d7cb9d7c7ac2a1e","lib/protocol.mjs":"55e184eb6d2a9b43735c60be92219af5cd61cb734359e0ea8016cc0062fd27a9","lib/receipt.mjs":"cdbd2957e89b1d98e8b6d179f0b01056e518e2339784b1d3919d55126d6f1aa4","lib/rpc_guard.mjs":"72130ab014b7bf7792c8032dffdc954cdccd6c583dbd8367e637bb6b93ad9222","lib/rtl.mjs":"465893a99c73a1145b722a07fcbbf6155c2a0c6916ba0ccf4a1172e9980b3af6","lib/seed_backup.mjs":"dc00ace4938df69f2656ae58af70bb365c11d36d6331f304aa699c1f00a91cc1","lib/signer_abi.mjs":"a9c499aa930a3cbfed1f7240c763697a7c062b1dad7d9f6030629847dd830d32","lib/storage_idb.mjs":"bde5a03b87b9b394091ede8b7d45f593ffee99ff8d8099f85a2170fbfd0ad654","lib/trade_chat.mjs":"6ac58f8b59be29423f67f038692b2ea4516e0419244b6d9c9c60aca9f109f026","lib/trade_room.mjs":"d7d6482616c40461f7b5af94b92fd5f129de3e54d18ecb54e213bf59f4975a0c","lib/wasm_signer_runtime.mjs":"54de12e9e03e9cbf96d1e7ca888eeac495844a0e7cc39be17935236f09a1fcd8","lib/watermark.mjs":"e978dd7835934c59ef9dede6932eab1e9a44080980e1209c9f415a3cb22de896","manifest.webmanifest":"9d8b7babcaed03dc5b0b01fad6da7b4d844448e13de81a1a21c014c964a4fc85","monero_2of3.wasm":"9848bab0b9c49a1831cec8cb3f0b607697959c895647de998809e47eba6805ba","styles.css":"457f26c8ee20ac7016008202a74191ba318efd0415a77f88e490ca19aab7a038","vault-worker.js":"04deef3670eca7c8f1b8c62317f20e9eb826ccbf2a9b894dcd66e2e9b2543811"}/* ASSET_HASHES_END */;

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
