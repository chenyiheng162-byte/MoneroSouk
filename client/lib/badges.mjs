import { TRADE_RANKS, ROMAN_SUBLEVELS } from "./protocol.mjs";

export const KIND_BADGE_DEFINITION = 30009;
export const KIND_BADGE_AWARD = 8;
export const KIND_PROFILE_BADGES = 30008;

function escapeXml(s) {
  return String(s ?? "").replace(/[<>&"']/g, (c) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;"
  }[c]));
}

export function svgToDataUri(svg) {
  if (!svg) return "";
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const RANK_SUBLEVEL_SPECS = Object.freeze((() => {
  const list = [];
  let g = 0;
  for (const r of TRADE_RANKS) {
    if (!(r.levels > 0)) continue;
    for (let lv = 1; lv <= r.levels; lv++) {
      g += 1;
      list.push(Object.freeze({
        globalLevel: g,
        rankIndex: r.index,
        rankKey: r.key,
        rankName: r.name,
        sublevel: lv,
        maxLevels: r.levels,
        roman: ROMAN_SUBLEVELS[lv],
        maxXmr: r.maxXmr
      }));
    }
  }
  return list;
})());

export function maxSublevelsForRank(rankKey) {
  const hit = TRADE_RANKS.find((r) => r.key === String(rankKey || "").toLowerCase());
  return hit ? hit.levels : 0;
}

// ---------- Shared High-Craft Vector Primitives ----------

function heaterPath(cx, topY, w, h) {
  const hw = w / 2;
  const shoulderY = topY + h * 0.14;
  const bellyY = topY + h * 0.56;
  const botY = topY + h;
  return `M${cx},${topY} Q${cx + hw * 0.55},${topY + h * 0.08} ${cx + hw},${shoulderY} ` +
    `L${cx + hw * 0.92},${bellyY} Q${cx + hw * 0.72},${botY - h * 0.14} ${cx},${botY} ` +
    `Q${cx - hw * 0.72},${botY - h * 0.14} ${cx - hw * 0.92},${bellyY} ` +
    `L${cx - hw},${shoulderY} Q${cx - hw * 0.55},${topY + h * 0.08} ${cx},${topY} Z`;
}

function baroquePath(cx, topY, w, h) {
  const hw = w / 2;
  const botY = topY + h;
  return `M${cx},${topY} C${cx + hw * 0.36},${topY + h * 0.14} ${cx + hw * 0.8},${topY + h * 0.02} ${cx + hw},${topY + h * 0.19} ` +
    `C${cx + hw * 0.84},${topY + h * 0.34} ${cx + hw * 1.04},${topY + h * 0.56} ${cx + hw * 0.82},${topY + h * 0.74} ` +
    `C${cx + hw * 0.58},${botY - h * 0.11} ${cx + hw * 0.2},${botY - h * 0.06} ${cx},${botY} ` +
    `C${cx - hw * 0.2},${botY - h * 0.06} ${cx - hw * 0.58},${botY - h * 0.11} ${cx - hw * 0.82},${topY + h * 0.74} ` +
    `C${cx - hw * 1.04},${topY + h * 0.56} ${cx - hw * 0.84},${topY + h * 0.34} ${cx - hw},${topY + h * 0.19} ` +
    `C${cx - hw * 0.8},${topY + h * 0.02} ${cx - hw * 0.36},${topY + h * 0.14} ${cx},${topY} Z`;
}

function splitStar(cx, cy, rOut, rIn, lit, mid, dark) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push([+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)]);
  }
  const f = [];
  for (let i = 0; i < 10; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % 10];
    const col = i % 2 === 0 ? (i < 5 ? lit : mid) : dark;
    f.push(`<polygon points="${cx},${cy} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}" fill="${col}"/>`);
  }
  const ring = pts.map((p) => p.join(",")).join(" ");
  return `<g>${f.join("")}<polygon points="${ring}" fill="none" stroke="${dark}" stroke-width="0.65" stroke-linejoin="round"/></g>`;
}

function compassStar4(cx, cy, r, lit, dark) {
  const i = r * 0.28;
  return `<g>` +
    `<polygon points="${cx},${cy - r} ${cx + i},${cy - i} ${cx},${cy}" fill="${lit}"/>` +
    `<polygon points="${cx},${cy - r} ${cx},${cy} ${cx - i},${cy - i}" fill="${dark}"/>` +
    `<polygon points="${cx + r},${cy} ${cx + i},${cy + i} ${cx},${cy}" fill="${dark}"/>` +
    `<polygon points="${cx + r},${cy} ${cx},${cy} ${cx + i},${cy - i}" fill="${lit}"/>` +
    `<polygon points="${cx},${cy + r} ${cx - i},${cy + i} ${cx},${cy}" fill="${dark}"/>` +
    `<polygon points="${cx},${cy + r} ${cx},${cy} ${cx + i},${cy + i}" fill="${lit}"/>` +
    `<polygon points="${cx - r},${cy} ${cx - i},${cy - i} ${cx},${cy}" fill="${lit}"/>` +
    `<polygon points="${cx - r},${cy} ${cx},${cy} ${cx - i},${cy + i}" fill="${dark}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${(r * 0.16).toFixed(2)}" fill="#fff"/>` +
    `</g>`;
}

function featheredWings(cx, cy, tiers, hiGrad, loCol, span = 1) {
  const shapes = [];
  const feathers = tiers >= 3
    ? [
        [10, -4, 28, -16, 25, -9, 12, 0],
        [11, -1, 29, -8, 25, -2, 12, 3],
        [11, 2, 26, 0, 22, 5, 11, 6],
        [10, 5, 22, 7, 18, 11, 10, 9],
        [9, 8, 17, 13, 13, 15, 8, 11]
      ]
    : tiers === 2
      ? [
          [11, -3, 27, -14, 24, -7, 12, 1],
          [11, 0, 26, -5, 22, 0, 12, 4],
          [10, 3, 22, 3, 18, 7, 10, 7],
          [9, 6, 17, 9, 13, 12, 9, 9]
        ]
      : [
          [11, -2, 24, -10, 21, -4, 12, 2],
          [11, 1, 22, -1, 18, 4, 11, 5],
          [10, 4, 17, 6, 14, 9, 9, 7]
        ];
  for (const [x1, y1, x2, y2, x3, y3, x4, y4] of feathers) {
    const sx = (v) => +(cx + v * span).toFixed(1);
    const mx = (v) => +(cx - v * span).toFixed(1);
    const sy = (v) => +(cy + v * span).toFixed(1);
    shapes.push(
      `<path d="M${mx(x1)},${sy(y1)} Q${mx(x2 * 0.72)},${sy(y2 - 2)} ${mx(x2)},${sy(y2)} L${mx(x3)},${sy(y3)} Q${mx(x4 * 1.15)},${sy(y4 + 1)} ${mx(x4)},${sy(y4)} Z" fill="${hiGrad}" stroke="${loCol}" stroke-width="0.65" stroke-linejoin="round"/>`,
      `<path d="M${sx(x1)},${sy(y1)} Q${sx(x2 * 0.72)},${sy(y2 - 2)} ${sx(x2)},${sy(y2)} L${sx(x3)},${sy(y3)} Q${sx(x4 * 1.15)},${sy(y4 + 1)} ${sx(x4)},${sy(y4)} Z" fill="${hiGrad}" stroke="${loCol}" stroke-width="0.65" stroke-linejoin="round"/>`
    );
  }
  return `<g>${shapes.join("")}</g>`;
}

function royalCrown(cx, baseY, w, h, grad, edge, gemCol = "#ef4444", dome = false) {
  const hw = w / 2;
  const parts = [];
  if (dome) {
    parts.push(
      `<path d="M${cx - hw * 0.65},${baseY - 2} C${cx - hw * 0.72},${baseY - h * 1.15} ${cx + hw * 0.72},${baseY - h * 1.15} ${cx + hw * 0.65},${baseY - 2} Z" fill="#991b1b" stroke="${edge}" stroke-width="0.7"/>`,
      `<path d="M${cx},${baseY - h * 1.32} L${cx + 1.5},${baseY - h * 0.92} L${cx - 1.5},${baseY - h * 0.92} Z" fill="${grad}"/>`
    );
  }
  parts.push(
    `<path d="M${cx - hw},${baseY} L${cx - hw - 1.5},${baseY - h * 0.72} L${cx - hw * 0.42},${baseY - h * 0.36} L${cx},${baseY - h} L${cx + hw * 0.42},${baseY - h * 0.36} L${cx + hw + 1.5},${baseY - h * 0.72} L${cx + hw},${baseY} Z" fill="${grad}" stroke="${edge}" stroke-width="0.75" stroke-linejoin="round"/>`,
    `<rect x="${cx - hw}" y="${baseY - 2.2}" width="${w}" height="2.4" rx="1" fill="${grad}" stroke="${edge}" stroke-width="0.6"/>`,
    `<circle cx="${cx}" cy="${baseY - h * 0.55}" r="1.45" fill="${gemCol}" stroke="#fff" stroke-width="0.4"/>`,
    `<circle cx="${cx - hw * 0.6}" cy="${baseY - h * 0.35}" r="1" fill="${gemCol}"/>`,
    `<circle cx="${cx + hw * 0.6}" cy="${baseY - h * 0.35}" r="1" fill="${gemCol}"/>`
  );
  return `<g>${parts.join("")}</g>`;
}

function twinPennants(cx, topY, spanX, len, fillGrad, trim) {
  return `<g>` +
    `<path d="M${cx - spanX},${topY} L${cx - spanX - 2},${topY + len} L${cx - spanX + 2.5},${topY + len - 3.5} L${cx - spanX + 6},${topY + len} L${cx - spanX + 5.5},${topY} Z" fill="${fillGrad}" stroke="${trim}" stroke-width="0.75"/>` +
    `<path d="M${cx + spanX},${topY} L${cx + spanX + 2},${topY + len} L${cx + spanX - 2.5},${topY + len - 3.5} L${cx + spanX - 6},${topY + len} L${cx + spanX - 5.5},${topY} Z" fill="${fillGrad}" stroke="${trim}" stroke-width="0.75"/>` +
    `</g>`;
}

function miniLantern(cx, cy, s, uid) {
  return `<g transform="translate(${cx},${cy}) scale(${s})">` +
    `<line x1="0" y1="-10" x2="0" y2="-6" stroke="#f59e0b" stroke-width="1"/>` +
    `<path d="M-3.2,-6 L3.2,-6 L4.2,-3.5 L-4.2,-3.5 Z" fill="#92400e" stroke="#fde047" stroke-width="0.5"/>` +
    `<path d="M-3.8,-3.5 L3.8,-3.5 L3,4.2 L-3,4.2 Z" fill="#fffbeb" fill-opacity="0.92" stroke="#d97706" stroke-width="0.7"/>` +
    `<ellipse cx="0" cy="0.4" rx="2.4" ry="3.2" fill="#fbbf24" filter="url(#gl-${uid})"/>` +
    `<ellipse cx="0" cy="0.6" rx="1.1" ry="1.8" fill="#ffffff"/>` +
    `<path d="M-3.4,4.2 L3.4,4.2 L2.2,6.4 L-2.2,6.4 Z" fill="#78350f" stroke="#fde047" stroke-width="0.5"/>` +
    `</g>`;
}

function sparkle4(cx, cy, r, col = "#fff7bf") {
  const i = r * 0.24;
  return `<polygon points="${cx},${cy - r} ${cx + i},${cy - i} ${cx + r},${cy} ${cx + i},${cy + i} ${cx},${cy + r} ${cx - i},${cy + i} ${cx - r},${cy} ${cx - i},${cy - i}" fill="${col}"/>`;
}

// Translucent refractive gemstone renderer (never opaque pastel!)
function drawTransparentGem(shape, cx, cy, r, p, uid) {
  const out = [];
  if (shape === "emerald") {
    // Octagonal step-cut emerald with deep glassy transparency & caustic bounce
    const rx = r * 0.82;
    const ry = r;
    const c = r * 0.32;
    const outer = `${cx - rx + c},${cy - ry} ${cx + rx - c},${cy - ry} ${cx + rx},${cy - ry + c} ${cx + rx},${cy + ry - c} ${cx + rx - c},${cy + ry} ${cx - rx + c},${cy + ry} ${cx - rx},${cy + ry - c} ${cx - rx},${cy - ry + c}`;
    const mid = `${cx - rx * 0.6},${cy - ry * 0.64} ${cx + rx * 0.6},${cy - ry * 0.64} ${cx + rx * 0.68},${cy - ry * 0.44} ${cx + rx * 0.68},${cy + ry * 0.44} ${cx + rx * 0.6},${cy + ry * 0.64} ${cx - rx * 0.6},${cy + ry * 0.64} ${cx - rx * 0.68},${cy + ry * 0.44} ${cx - rx * 0.68},${cy - ry * 0.44}`;
    out.push(
      `<polygon points="${outer}" fill="url(#gb-${uid})" fill-opacity="0.86" stroke="${p.rim}" stroke-width="0.85"/>`,
      `<polygon points="${cx - rx + c},${cy - ry} ${cx + rx - c},${cy - ry} ${cx + rx * 0.6},${cy - ry * 0.64} ${cx - rx * 0.6},${cy - ry * 0.64}" fill="${p.hi}" fill-opacity="0.72"/>`,
      `<polygon points="${cx - rx},${cy - ry + c} ${cx - rx + c},${cy - ry} ${cx - rx * 0.6},${cy - ry * 0.64} ${cx - rx * 0.68},${cy + ry * 0.44} ${cx - rx},${cy + ry - c}" fill="${p.mid}" fill-opacity="0.52"/>`,
      `<polygon points="${cx + rx},${cy - ry + c} ${cx + rx},${cy + ry - c} ${cx + rx * 0.68},${cy + ry * 0.44} ${cx + rx * 0.68},${cy - ry * 0.44}" fill="${p.deep}" fill-opacity="0.68"/>`,
      `<polygon points="${cx - rx + c},${cy + ry} ${cx + rx - c},${cy + ry} ${cx + rx * 0.6},${cy + ry * 0.64} ${cx - rx * 0.6},${cy + ry * 0.64}" fill="${p.caustic}" fill-opacity="0.78"/>`,
      `<polygon points="${mid}" fill="url(#gc-${uid})" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.52" stroke-width="0.55"/>`,
      `<polygon points="${cx - rx * 0.5},${cy - ry * 0.52} ${cx + rx * 0.15},${cy - ry * 0.52} ${cx - rx * 0.22},${cy + ry * 0.05} ${cx - rx * 0.54},${cy - ry * 0.12}" fill="#ffffff" fill-opacity="0.55"/>`,
      `<ellipse cx="${cx + rx * 0.24}" cy="${cy + ry * 0.35}" rx="${(r * 0.26).toFixed(1)}" ry="${(r * 0.15).toFixed(1)}" fill="${p.caustic}" fill-opacity="0.85" filter="url(#gl-${uid})"/>`
    );
  } else if (shape === "ruby") {
    // Cushion/oval translucent ruby with deep dark wine core & crimson internal fire
    const rx = r * 0.84;
    const ry = r;
    out.push(
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gb-${uid})" fill-opacity="0.88" stroke="${p.rim}" stroke-width="0.85"/>`,
      `<polygon points="${cx},${cy - ry * 0.94} ${cx + rx * 0.72},${cy - ry * 0.42} ${cx + rx * 0.72},${cy + ry * 0.42} ${cx},${cy + ry * 0.94} ${cx - rx * 0.72},${cy + ry * 0.42} ${cx - rx * 0.72},${cy - ry * 0.42}" fill="${p.deep}" fill-opacity="0.45"/>`,
      `<polygon points="${cx - rx * 0.5},${cy - ry * 0.48} ${cx + rx * 0.48},${cy - ry * 0.48} ${cx + rx * 0.58},${cy} ${cx + rx * 0.42},${cy + ry * 0.46} ${cx - rx * 0.42},${cy + ry * 0.46} ${cx - rx * 0.58},${cy}" fill="url(#gc-${uid})" fill-opacity="0.62" stroke="#ffffff" stroke-opacity="0.48" stroke-width="0.55"/>`,
      `<polygon points="${cx - rx * 0.55},${cy - ry * 0.45} ${cx + rx * 0.1},${cy - ry * 0.72} ${cx - rx * 0.05},${cy - ry * 0.15} ${cx - rx * 0.58},${cy - ry * 0.05}" fill="#ffffff" fill-opacity="0.58"/>`,
      `<ellipse cx="${cx + rx * 0.22}" cy="${cy + ry * 0.36}" rx="${(r * 0.3).toFixed(1)}" ry="${(r * 0.18).toFixed(1)}" fill="${p.caustic}" fill-opacity="0.9" filter="url(#gl-${uid})"/>`
    );
  } else {
    // Classic brilliant-cut diamond silhouette (wide faceted crown + tapered crystal point)
    const topY = cy - r * 0.72;
    const girdleY = cy - r * 0.18;
    const botY = cy + r * 0.98;
    const topW = r * 0.76;
    const midW = r * 1.12;
    out.push(
      `<polygon points="${cx - topW},${topY} ${cx + topW},${topY} ${cx + midW},${girdleY} ${cx},${botY} ${cx - midW},${girdleY}" fill="url(#gb-${uid})" fill-opacity="0.86" stroke="${p.rim}" stroke-width="0.85" stroke-linejoin="round"/>`,
      // Crown facets
      `<polygon points="${cx - topW * 0.62},${topY} ${cx + topW * 0.62},${topY} ${cx + midW * 0.42},${girdleY} ${cx - midW * 0.42},${girdleY}" fill="${p.hi}" fill-opacity="0.72"/>`,
      `<polygon points="${cx - topW},${topY} ${cx - topW * 0.62},${topY} ${cx - midW * 0.42},${girdleY} ${cx - midW},${girdleY}" fill="#ffffff" fill-opacity="0.52"/>`,
      `<polygon points="${cx + topW * 0.62},${topY} ${cx + topW},${topY} ${cx + midW},${girdleY} ${cx + midW * 0.42},${girdleY}" fill="${p.deep}" fill-opacity="0.45"/>`,
      // Pavilion refractive facets
      `<polygon points="${cx - midW},${girdleY} ${cx - midW * 0.42},${girdleY} ${cx},${botY}" fill="${p.mid}" fill-opacity="0.55"/>`,
      `<polygon points="${cx - midW * 0.42},${girdleY} ${cx + midW * 0.42},${girdleY} ${cx},${botY}" fill="url(#gc-${uid})" fill-opacity="0.78"/>`,
      `<polygon points="${cx + midW * 0.42},${girdleY} ${cx + midW},${girdleY} ${cx},${botY}" fill="${p.deep}" fill-opacity="0.72"/>`,
      // Crisp facet lines + caustic bounce + specular flash
      `<polyline points="${cx - midW},${girdleY} ${cx + midW},${girdleY}" fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="0.6"/>`,
      `<polyline points="${cx - midW * 0.42},${girdleY} ${cx},${botY} ${cx + midW * 0.42},${girdleY}" fill="none" stroke="#ffffff" stroke-opacity="0.52" stroke-width="0.55"/>`,
      `<polygon points="${cx - topW * 0.5},${topY + 1} ${cx + topW * 0.1},${topY + 1} ${cx - midW * 0.18},${girdleY - 0.5} ${cx - midW * 0.52},${girdleY - 0.5}" fill="#ffffff" fill-opacity="0.62"/>`,
      `<polygon points="${cx + 0.5},${girdleY + 1.5} ${cx + midW * 0.34},${girdleY + 1.5} ${cx},${botY - 3}" fill="${p.caustic}" fill-opacity="0.82" filter="url(#gl-${uid})"/>`,
      sparkle4(cx - topW * 0.55, topY + 1.2, 2.4, "#ffffff")
    );
  }
  return `<g>${out.join("")}</g>`;
}

export function renderRankBadgeSvg(rankKey = "starter", level = 1, size = 64) {
  const key = String(rankKey || "starter").toLowerCase();
  const maxLv = maxSublevelsForRank(key);
  if (key === "starter" || maxLv === 0) return "";
  const lv = Math.max(1, Math.min(maxLv, Math.floor(Number(level) || 1)));
  const roman = ROMAN_SUBLEVELS[lv] || String(lv);
  const uid = `${key.replace(/[^a-z0-9]/g, "")}${lv}`;

  const defs = [
    `<filter id="gl-${uid}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    `<linearGradient id="gold-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4b8"/><stop offset="38%" stop-color="#f5b82e"/><stop offset="76%" stop-color="#b4690e"/><stop offset="100%" stop-color="#5c2d06"/></linearGradient>`,
    `<linearGradient id="goldr-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff8d6"/><stop offset="45%" stop-color="#eab308"/><stop offset="100%" stop-color="#713f12"/></linearGradient>`,
    `<linearGradient id="silv-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="42%" stop-color="#cbd5e1"/><stop offset="78%" stop-color="#64748b"/><stop offset="100%" stop-color="#334155"/></linearGradient>`,
    `<linearGradient id="plat-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="35%" stop-color="#e2f1ff"/><stop offset="72%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#475569"/></linearGradient>`,
    `<linearGradient id="brz-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f2b880"/><stop offset="40%" stop-color="#b56733"/><stop offset="78%" stop-color="#6e3514"/><stop offset="100%" stop-color="#3a1907"/></linearGradient>`,
    `<linearGradient id="irn-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b949e"/><stop offset="48%" stop-color="#484f58"/><stop offset="100%" stop-color="#1c2128"/></linearGradient>`,
    `<linearGradient id="stl-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f0f6fc"/><stop offset="38%" stop-color="#9fb0c4"/><stop offset="75%" stop-color="#4c5c6e"/><stop offset="100%" stop-color="#222c38"/></linearGradient>`,
    `<linearGradient id="redb-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#dc2626"/><stop offset="60%" stop-color="#991b1b"/><stop offset="100%" stop-color="#450a0a"/></linearGradient>`,
    `<linearGradient id="rose-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe4c4"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#9a3412"/></linearGradient>`
  ];

  const layers = [];

  // ----- ROW 1: COMMON METALS & OBSIDIAN (2 phases each) -----
  if (key === "bronze") {
    if (lv === 1) {
      layers.push(
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#brz-${uid})" stroke="#3a1907" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 13.5, 27, 36.5)}" fill="#7c3e18" fill-opacity="0.55" stroke="#f2b880" stroke-width="1"/>`,
        splitStar(32, 30, 10, 4.3, "#ffdbb3", "#d4844a", "#5c280a")
      );
    } else {
      const spikes = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const x1 = +(32 + 23.5 * Math.cos(a)).toFixed(1);
        const y1 = +(32 + 23.5 * Math.sin(a)).toFixed(1);
        const x2 = +(32 + 17.5 * Math.cos(a - 0.16)).toFixed(1);
        const y2 = +(32 + 17.5 * Math.sin(a - 0.16)).toFixed(1);
        const x3 = +(32 + 17.5 * Math.cos(a + 0.16)).toFixed(1);
        const y3 = +(32 + 17.5 * Math.sin(a + 0.16)).toFixed(1);
        spikes.push(`<polygon points="${x1},${y1} ${x2},${y2} ${x3},${y3}" fill="url(#brz-${uid})" stroke="#3a1907" stroke-width="0.7"/>`);
      }
      layers.push(
        `<g>${spikes.join("")}</g>`,
        `<circle cx="32" cy="32" r="19" fill="url(#brz-${uid})" stroke="#3a1907" stroke-width="1.3"/>`,
        `<circle cx="32" cy="32" r="14.6" fill="#632f11" stroke="#f2b880" stroke-width="1"/>`,
        splitStar(32, 32, 9.8, 4.2, "#ffdbb3", "#d4844a", "#5c280a")
      );
    }
  } else if (key === "iron") {
    if (lv === 1) {
      layers.push(
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#irn-${uid})" stroke="#0d1117" stroke-width="1.4"/>`,
        `<path d="${heaterPath(32, 14, 26.5, 35.5)}" fill="#2b3138" stroke="#6e7681" stroke-width="1"/>`,
        `<path d="M21,21 L32,16 L27,45 L20,34 Z" fill="#ffffff" fill-opacity="0.08"/>`
      );
      for (const [rx, ry] of [[32, 12.2], [18, 18], [46, 18], [18.8, 34], [45.2, 34], [32, 50.8]]) {
        layers.push(`<circle cx="${rx}" cy="${ry}" r="1.15" fill="#adbac7" stroke="#1c2128" stroke-width="0.4"/>`);
      }
    } else {
      layers.push(
        `<g fill="#484f58" stroke="#0d1117" stroke-width="0.8">` +
        `<polygon points="32,4 35,11 29,11"/><polygon points="10,14 17,17 14,22"/><polygon points="54,14 47,17 50,22"/>` +
        `<polygon points="8,31 15,28 15,34"/><polygon points="56,31 49,28 49,34"/>` +
        `<polygon points="13,47 20,42 17,38"/><polygon points="51,47 44,42 47,38"/><polygon points="32,59 29,52 35,52"/>` +
        `</g>`,
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#irn-${uid})" stroke="#0d1117" stroke-width="1.4"/>`,
        `<path d="${heaterPath(32, 14, 26.5, 35.5)}" fill="#262c33" stroke="#8b949e" stroke-width="1.1"/>`,
        `<line x1="32" y1="15" x2="32" y2="48" stroke="#8b949e" stroke-opacity="0.45" stroke-width="1.2"/>`
      );
      for (const [rx, ry] of [[32, 12.2], [18, 18], [46, 18], [18.8, 34], [45.2, 34], [32, 50.8]]) {
        layers.push(`<circle cx="${rx}" cy="${ry}" r="1.2" fill="#cdd9e5" stroke="#1c2128" stroke-width="0.4"/>`);
      }
    }
  } else if (key === "steel") {
    if (lv === 1) {
      layers.push(
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#stl-${uid})" stroke="#1f2937" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 14, 26, 35.5)}" fill="#4b5a6b" stroke="#e2e8f0" stroke-width="1"/>`,
        `<path d="M32,14 L19,19 L20,34 Q23,44 32,49.5 Z" fill="#ffffff" fill-opacity="0.22"/>`,
        `<line x1="32" y1="11" x2="32" y2="53" stroke="#ffffff" stroke-opacity="0.5" stroke-width="0.9"/>`
      );
    } else {
      layers.push(
        `<g fill="url(#stl-${uid})" stroke="#1e293b" stroke-width="0.8">` +
        `<polygon points="10,16 17,18 15,24"/><polygon points="54,16 47,18 49,24"/>` +
        `<polygon points="9,33 16,30 16,36"/><polygon points="55,33 48,30 48,36"/>` +
        `<polygon points="14,47 21,42 18,38"/><polygon points="50,47 43,42 46,38"/>` +
        `</g>`,
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#stl-${uid})" stroke="#1e293b" stroke-width="1.4"/>`,
        `<path d="${heaterPath(32, 14, 26, 35.5)}" fill="#374352" stroke="#e2e8f0" stroke-width="1"/>`,
        // Reinforced steel cross bands + rivets
        `<rect x="29.5" y="14" width="5" height="35" fill="#1e293b" fill-opacity="0.55" stroke="#cbd5e1" stroke-width="0.6"/>`,
        `<rect x="19" y="28.5" width="26" height="5" fill="#1e293b" fill-opacity="0.55" stroke="#cbd5e1" stroke-width="0.6"/>`,
        `<circle cx="32" cy="31" r="2.6" fill="url(#stl-${uid})" stroke="#0f172a" stroke-width="0.7"/>`
      );
      for (const [rx, ry] of [[22, 19], [42, 19], [22, 41], [42, 41]]) {
        layers.push(`<circle cx="${rx}" cy="${ry}" r="1.15" fill="#f8fafc" stroke="#1e293b" stroke-width="0.4"/>`);
      }
    }
  } else if (key === "obsidian") {
    defs.push(
      `<radialGradient id="lava-${uid}" cx="50%" cy="55%" r="55%"><stop offset="0%" stop-color="#fde047"/><stop offset="45%" stop-color="#f97316"/><stop offset="100%" stop-color="#9a3412" stop-opacity="0"/></radialGradient>`,
      `<linearGradient id="obs-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3f3f46"/><stop offset="35%" stop-color="#18181b"/><stop offset="100%" stop-color="#050508"/></linearGradient>`
    );
    if (lv === 1) {
      layers.push(
        `<path d="${heaterPath(32, 10, 36, 45)}" fill="none" stroke="#f97316" stroke-width="3" opacity="0.65" filter="url(#gl-${uid})"/>`,
        `<path d="M32,9 L49,18 L46,40 L32,54 L18,40 L15,18 Z" fill="url(#obs-${uid})" stroke="#f97316" stroke-width="1.3"/>`,
        // Glossy sharp obsidian glass facets
        `<polygon points="32,9 15,18 27,28 32,20" fill="#52525b" fill-opacity="0.55"/>`,
        `<polygon points="32,9 49,18 37,28 32,20" fill="#27272a" fill-opacity="0.75"/>`,
        `<polygon points="15,18 18,40 27,28" fill="#18181b"/>`,
        `<polygon points="32,20 37,28 32,45 27,28" fill="#3f3f46" fill-opacity="0.45" stroke="#71717a" stroke-opacity="0.5" stroke-width="0.6"/>`,
        `<polyline points="19,21 27,28 22,38" fill="none" stroke="#ffffff" stroke-opacity="0.32" stroke-width="0.7"/>`
      );
    } else {
      // Jagged volcanic obsidian crest with glowing molten magma fissures
      layers.push(
        `<circle cx="32" cy="33" r="22" fill="url(#lava-${uid})" opacity="0.65"/>`,
        `<path d="M18,12 L25,18 L32,8 L39,18 L46,12 L52,24 L47,30 L52,39 L43,45 L32,56 L21,45 L12,39 L17,30 L12,24 Z" fill="url(#obs-${uid})" stroke="#ea580c" stroke-width="1.4" stroke-linejoin="round"/>`,
        `<path d="M22,19 L28,27 L32,22 L36,27 L42,19 M28,27 L24,36 L32,42 L40,36 L36,27 M32,42 L32,51 M17,30 L24,36 M47,30 L40,36" fill="none" stroke="#f97316" stroke-width="2" stroke-linecap="round" filter="url(#gl-${uid})"/>`,
        `<path d="M22,19 L28,27 L32,22 L36,27 L42,19 M28,27 L24,36 L32,42 L40,36 L36,27" fill="none" stroke="#fef08a" stroke-width="0.9" stroke-linecap="round"/>`,
        `<circle cx="32" cy="31" r="2.8" fill="#fef08a" filter="url(#gl-${uid})"/>`
      );
    }

  // ----- ROW 2: PRECIOUS METALS (3 phases each) -----
  } else if (key === "silver") {
    if (lv === 1) {
      layers.push(
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#silv-${uid})" stroke="#334155" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 14, 26, 35.5)}" fill="#64748b" stroke="#ffffff" stroke-width="1"/>`,
        `<path d="M32,14 L19,19 L20,34 Q23,44 32,49.5 Z" fill="#ffffff" fill-opacity="0.34"/>`
      );
    } else if (lv === 2) {
      layers.push(
        royalCrown(32, 15, 16, 8, `url(#silv-${uid})`, "#334155", "#60a5fa"),
        `<path d="${heaterPath(32, 14, 33, 42)}" fill="url(#silv-${uid})" stroke="#334155" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 18, 25.5, 33.5)}" fill="#64748b" stroke="#ffffff" stroke-width="1"/>`,
        `<path d="M32,18 L19.5,22.5 L20.5,35 Q23.5,45 32,51.5 Z" fill="#ffffff" fill-opacity="0.28"/>`
      );
      for (const [rx, ry] of [[18, 21], [46, 21], [19, 36], [45, 36], [32, 52.8]]) {
        layers.push(`<circle cx="${rx}" cy="${ry}" r="1.1" fill="#ffffff" stroke="#334155" stroke-width="0.4"/>`);
      }
    } else {
      layers.push(
        featheredWings(32, 29, 2, `url(#silv-${uid})`, "#334155", 1.02),
        royalCrown(32, 14.5, 16, 8, `url(#silv-${uid})`, "#334155", "#60a5fa"),
        `<path d="${heaterPath(32, 14, 28, 36)}" fill="url(#silv-${uid})" stroke="#334155" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 17.5, 21.5, 29)}" fill="#475569" stroke="#ffffff" stroke-width="0.9"/>`,
        splitStar(32, 30, 8.2, 3.6, "#ffffff", "#cbd5e1", "#475569"),
        // Curved silver scroll ribbon across lower shield
        `<path d="M16,42 Q32,48 48,42 L45,48 Q32,54 19,48 Z" fill="url(#silv-${uid})" stroke="#334155" stroke-width="0.9"/>`
      );
    }
  } else if (key === "gold") {
    if (lv === 1) {
      layers.push(
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#gold-${uid})" stroke="#713f12" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 14, 26, 35.5)}" fill="url(#goldr-${uid})" stroke="#fff4b8" stroke-width="1"/>`,
        `<path d="M32,14 L19,19 L20,34 Q23,44 32,49.5 Z" fill="#ffffff" fill-opacity="0.24"/>`
      );
    } else if (lv === 2) {
      layers.push(
        royalCrown(32, 15.5, 18, 9, `url(#goldr-${uid})`, "#713f12", "#ef4444"),
        `<path d="${baroquePath(32, 14, 34, 42)}" fill="url(#gold-${uid})" stroke="#713f12" stroke-width="1.3"/>`,
        `<path d="${baroquePath(32, 18, 25, 33)}" fill="#9a5608" fill-opacity="0.45" stroke="#fff4b8" stroke-width="0.9"/>`,
        `<path d="M25,27 C25,23 31,23 32,27 C33,23 39,23 39,27 C39,33 32,39 32,43 C32,39 25,33 25,27 Z" fill="none" stroke="#fff4b8" stroke-width="1.1"/>`
      );
    } else {
      layers.push(
        twinPennants(32, 41, 10, 14, `url(#redb-${uid})`, "#facc15"),
        featheredWings(32, 28, 3, `url(#goldr-${uid})`, "#713f12", 1.02),
        royalCrown(32, 14, 17, 8.5, `url(#goldr-${uid})`, "#713f12", "#ef4444"),
        `<path d="${heaterPath(32, 14, 28, 36)}" fill="url(#gold-${uid})" stroke="#713f12" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 17.5, 21.5, 29)}" fill="#b45309" stroke="#fff4b8" stroke-width="1"/>`,
        splitStar(32, 31, 8.8, 3.8, "#fff8d6", "#f97316", "#7c2d12")
      );
    }
  } else if (key === "platinum") {
    if (lv === 1) {
      layers.push(
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#plat-${uid})" stroke="#334155" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 14, 26, 35.5)}" fill="#94a3b8" fill-opacity="0.45" stroke="#ffffff" stroke-width="1.1"/>`,
        `<path d="M32,14 L19,19 L20,34 Q23,44 32,49.5 Z" fill="#ffffff" fill-opacity="0.38"/>`
      );
    } else if (lv === 2) {
      layers.push(
        royalCrown(32, 15.5, 17, 8.5, `url(#plat-${uid})`, "#334155", "#38bdf8"),
        `<path d="${baroquePath(32, 14, 34, 42)}" fill="url(#plat-${uid})" stroke="#334155" stroke-width="1.3"/>`,
        `<path d="${baroquePath(32, 18, 25, 33)}" fill="#475569" fill-opacity="0.4" stroke="#ffffff" stroke-width="1"/>`,
        compassStar4(32, 33, 8.5, "#ffffff", "#64748b")
      );
    } else {
      layers.push(
        twinPennants(32, 41, 10, 14, `url(#plat-${uid})`, "#475569"),
        featheredWings(32, 28, 3, `url(#plat-${uid})`, "#334155", 1.04),
        royalCrown(32, 14, 17, 8.5, `url(#plat-${uid})`, "#334155", "#38bdf8"),
        `<path d="${heaterPath(32, 14, 28, 36)}" fill="url(#plat-${uid})" stroke="#334155" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 17.5, 21.5, 29)}" fill="#475569" fill-opacity="0.5" stroke="#ffffff" stroke-width="1"/>`,
        compassStar4(32, 31, 8.5, "#ffffff", "#64748b"),
        sparkle4(12, 12, 2.3, "#e0f2fe"),
        sparkle4(52, 12, 2.3, "#e0f2fe")
      );
    }

  // ----- ROW 3: TRANSPARENT GEMSTONES (4 phases each) -----
  } else if (["emerald", "ruby", "diamond", "red-diamond"].includes(key)) {
    const gMap = {
      emerald: {
        shape: "emerald", rim: "#a7f3d0", hi: "#6ee7b7", mid: "#10b981", deep: "#022c22", caustic: "#34d399",
        bezel: `url(#goldr-${uid})`, bezelEdge: "#713f12", wingGrad: `url(#goldr-${uid})`, banner: "#059669"
      },
      ruby: {
        shape: "ruby", rim: "#fecdd3", hi: "#fb7185", mid: "#e11d48", deep: "#3b0212", caustic: "#ff2a55",
        bezel: `url(#goldr-${uid})`, bezelEdge: "#713f12", wingGrad: `url(#goldr-${uid})`, banner: "#991b1b"
      },
      diamond: {
        shape: "diamond", rim: "#e0f2fe", hi: "#bae6fd", mid: "#0284c7", deep: "#082f49", caustic: "#7dd3fc",
        bezel: `url(#plat-${uid})`, bezelEdge: "#1e3a8a", wingGrad: `url(#plat-${uid})`, banner: "#1d4ed8"
      },
      "red-diamond": {
        shape: "diamond", rim: "#ffe4e6", hi: "#ff6b81", mid: "#dc2626", deep: "#3b020c", caustic: "#ff2a55",
        bezel: `url(#rose-${uid})`, bezelEdge: "#7c2d12", wingGrad: `url(#rose-${uid})`, banner: "#991b1b"
      }
    };
    const gp = gMap[key];
    defs.push(
      `<radialGradient id="gb-${uid}" cx="36%" cy="30%" r="72%"><stop offset="0%" stop-color="${gp.hi}" stop-opacity="0.88"/><stop offset="45%" stop-color="${gp.mid}" stop-opacity="0.78"/><stop offset="100%" stop-color="${gp.deep}" stop-opacity="0.94"/></radialGradient>`,
      `<linearGradient id="gc-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/><stop offset="50%" stop-color="${gp.caustic}" stop-opacity="0.45"/><stop offset="100%" stop-color="${gp.deep}" stop-opacity="0.65"/></linearGradient>`
    );

    if (lv === 1) {
      // Phase I: Bare translucent refractive gemstone
      layers.push(drawTransparentGem(gp.shape, 32, 32, 18.5, gp, uid));
    } else if (lv === 2) {
      // Phase II: Gemstone set inside metallic bezel
      if (key === "ruby") {
        layers.push(
          `<circle cx="32" cy="32" r="20.5" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="1.3"/>`,
          `<circle cx="32" cy="32" r="16.5" fill="#18050a"/>`
        );
        for (const [rx, ry] of [[32, 13.5], [50.5, 32], [32, 50.5], [13.5, 32]]) {
          layers.push(`<circle cx="${rx}" cy="${ry}" r="1.4" fill="#fff8d6" stroke="#713f12" stroke-width="0.4"/>`);
        }
      } else if (gp.shape === "diamond") {
        layers.push(
          `<polygon points="15,17 49,17 55,28 32,54 9,28" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="1.3" stroke-linejoin="round"/>`,
          `<polygon points="18,20 46,20 50.5,28.5 32,49.5 13.5,28.5" fill="#09131f"/>`
        );
      } else {
        layers.push(
          `<polygon points="32,11 49,21 49,43 32,53 15,43 15,21" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="1.3"/>`,
          `<polygon points="32,15 45.5,22.8 45.5,41.2 32,49 18.5,41.2 18.5,22.8" fill="#051710"/>`
        );
      }
      layers.push(drawTransparentGem(gp.shape, 32, 32, 14.5, gp, uid));
    } else if (lv === 3) {
      // Phase III: Spiked starburst bezel / swept wings
      if (key === "emerald") {
        const rays = [];
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          rays.push(`<polygon points="${(32 + 25 * Math.cos(a)).toFixed(1)},${(32 + 25 * Math.sin(a)).toFixed(1)} ${(32 + 17 * Math.cos(a - 0.17)).toFixed(1)},${(32 + 17 * Math.sin(a - 0.17)).toFixed(1)} ${(32 + 17 * Math.cos(a + 0.17)).toFixed(1)},${(32 + 17 * Math.sin(a + 0.17)).toFixed(1)}" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="0.6"/>`);
        }
        layers.push(
          `<g>${rays.join("")}</g>`,
          `<polygon points="32,13 48,22 48,42 32,51 16,42 16,22" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="1.2"/>`,
          `<polygon points="32,16.5 44.8,23.8 44.8,40.2 32,47.5 19.2,40.2 19.2,23.8" fill="#051710"/>`,
          drawTransparentGem(gp.shape, 32, 32, 13.5, gp, uid)
        );
      } else {
        layers.push(
          featheredWings(32, 29, 2, gp.wingGrad, gp.bezelEdge, 0.98),
          gp.shape === "diamond"
            ? `<polygon points="17,18 47,18 52,28 32,51 12,28" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="1.2" stroke-linejoin="round"/>`
            : `<polygon points="32,13 47,21 47,41 32,49 17,41 17,21" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="1.2"/>`,
          drawTransparentGem(gp.shape, 32, 31, 13.5, gp, uid)
        );
      }
    } else {
      // Phase IV: Grand crowned winged gemstone crest with ribbons & sparkles
      layers.push(
        twinPennants(32, 42, 9.5, 14, gp.banner, "#fde047"),
        featheredWings(32, 28, 3, gp.wingGrad, gp.bezelEdge, 1.03),
        key === "red-diamond"
          ? `<ellipse cx="32" cy="10.5" rx="9" ry="2.6" fill="none" stroke="#fff4b8" stroke-width="1.6" filter="url(#gl-${uid})"/>`
          : royalCrown(32, 14.5, 16, 8, gp.bezel, gp.bezelEdge, gp.caustic),
        gp.shape === "diamond"
          ? `<polygon points="18,19 46,19 50.5,28.5 32,49.5 13.5,28.5" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="1.2" stroke-linejoin="round"/>`
          : `<polygon points="32,14 46,22 46,40 32,48 18,40 18,22" fill="${gp.bezel}" stroke="${gp.bezelEdge}" stroke-width="1.2"/>`,
        drawTransparentGem(gp.shape, 32, 31, 13, gp, uid),
        sparkle4(11, 13, 2.4, "#ffffff"),
        sparkle4(53, 13, 2.4, "#ffffff")
      );
    }

  // ----- ROW 4 LEFT: MASTER (5 unique bazaar phases) -----
  } else if (key === "master") {
    if (lv === 1) {
      layers.push(
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#brz-${uid})" stroke="#451a03" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 14, 26, 35.5)}" fill="url(#goldr-${uid})" fill-opacity="0.35" stroke="#fde047" stroke-width="1"/>`,
        splitStar(32, 30, 9.2, 4, "#fff4b8", "#f59e0b", "#78350f")
      );
    } else if (lv === 2) {
      layers.push(
        `<path d="${heaterPath(32, 10, 34, 44)}" fill="url(#gold-${uid})" stroke="#5c2d06" stroke-width="1.4"/>`,
        `<path d="${heaterPath(32, 14.5, 25.5, 34.5)}" fill="#7c3e18" stroke="#fff4b8" stroke-width="1.1"/>`,
        splitStar(32, 30, 9, 3.9, "#fff8d6", "#f59e0b", "#78350f")
      );
      for (const [rx, ry] of [[32, 12.2], [18, 18], [46, 18], [19, 35], [45, 35], [32, 51]]) {
        layers.push(`<circle cx="${rx}" cy="${ry}" r="1.15" fill="#fff4b8" stroke="#5c2d06" stroke-width="0.4"/>`);
      }
    } else if (lv === 3) {
      layers.push(
        featheredWings(32, 29, 2, `url(#silv-${uid})`, "#475569", 1.02),
        royalCrown(32, 14.5, 16, 8, `url(#silv-${uid})`, "#334155", "#f59e0b"),
        `<path d="${heaterPath(32, 14, 28, 36)}" fill="url(#gold-${uid})" stroke="#5c2d06" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 17.5, 21.5, 29)}" fill="url(#silv-${uid})" fill-opacity="0.88" stroke="#fff4b8" stroke-width="0.9"/>`,
        splitStar(32, 30, 8, 3.5, "#fff8d6", "#eab308", "#78350f")
      );
    } else if (lv === 4) {
      layers.push(
        miniLantern(12, 41, 0.88, uid),
        miniLantern(52, 41, 0.88, uid),
        twinPennants(32, 41, 9, 13, `url(#redb-${uid})`, "#facc15"),
        featheredWings(32, 27, 3, `url(#goldr-${uid})`, "#713f12", 1.03),
        royalCrown(32, 13.5, 17, 8.5, `url(#goldr-${uid})`, "#713f12", "#f97316"),
        `<path d="${heaterPath(32, 13.5, 28, 36)}" fill="url(#gold-${uid})" stroke="#713f12" stroke-width="1.3"/>`,
        `<path d="${heaterPath(32, 17, 21.5, 29)}" fill="url(#goldr-${uid})" stroke="#fff8d6" stroke-width="1"/>`,
        splitStar(32, 30, 8, 3.5, "#ffffff", "#f97316", "#7c2d12")
      );
    } else {
      // Master V: Central blazing bazaar lantern inside winged crowned shield + twin hanging lanterns + red pennants
      layers.push(
        miniLantern(11, 41, 0.82, uid),
        miniLantern(53, 41, 0.82, uid),
        twinPennants(32, 41, 9.5, 14, `url(#redb-${uid})`, "#facc15"),
        featheredWings(32, 26, 3, `url(#goldr-${uid})`, "#713f12", 1.05),
        royalCrown(32, 13, 18, 9, `url(#goldr-${uid})`, "#713f12", "#ef4444"),
        `<path d="${heaterPath(32, 13, 28, 37)}" fill="url(#gold-${uid})" stroke="#713f12" stroke-width="1.4"/>`,
        `<path d="${heaterPath(32, 16.5, 21.5, 30)}" fill="#2c1204" stroke="#fff4b8" stroke-width="1"/>`,
        miniLantern(32, 31, 1.55, uid),
        sparkle4(10, 11, 2.3, "#fff4b8"),
        sparkle4(54, 11, 2.3, "#fff4b8")
      );
    }

  // ----- ROW 4 RIGHT: SULTAN (5 unique baroque imperial phases) -----
  } else if (key === "sultan") {
    if (lv === 1) {
      layers.push(
        `<path d="${baroquePath(32, 10, 34, 44)}" fill="url(#gold-${uid})" stroke="#5c2d06" stroke-width="1.4"/>`,
        `<path d="${baroquePath(32, 14.5, 25, 34.5)}" fill="#7c470e" fill-opacity="0.55" stroke="#fff4b8" stroke-width="1"/>`,
        `<path d="M24,25 C28,21 36,21 40,25 M24,38 C28,42 36,42 40,38" fill="none" stroke="#fff4b8" stroke-width="1.1"/>`
      );
    } else if (lv === 2) {
      layers.push(
        `<path d="${baroquePath(32, 9, 36, 46)}" fill="url(#gold-${uid})" stroke="#5c2d06" stroke-width="1.4"/>`,
        `<path d="${baroquePath(32, 14, 26, 36)}" fill="url(#goldr-${uid})" fill-opacity="0.5" stroke="#fff8d6" stroke-width="1.1"/>`,
        `<path d="M24,23 Q32,17 40,23 Q36,32 40,39 Q32,46 24,39 Q28,32 24,23 Z" fill="none" stroke="#fff8d6" stroke-width="1.15"/>`,
        `<circle cx="32" cy="31" r="3" fill="#fff4b8" stroke="#713f12" stroke-width="0.7"/>`
      );
    } else if (lv === 3) {
      layers.push(
        featheredWings(32, 28, 2, `url(#goldr-${uid})`, "#713f12", 1.02),
        royalCrown(32, 14, 17, 8.5, `url(#goldr-${uid})`, "#713f12", "#dc2626"),
        `<path d="${baroquePath(32, 14, 29, 38)}" fill="url(#gold-${uid})" stroke="#5c2d06" stroke-width="1.3"/>`,
        `<path d="${baroquePath(32, 18, 21, 29.5)}" fill="#7c470e" fill-opacity="0.5" stroke="#fff4b8" stroke-width="1"/>`,
        compassStar4(32, 31.5, 6.5, "#fff8d6", "#b45309")
      );
    } else if (lv === 4) {
      layers.push(
        twinPennants(32, 41, 10, 14, `url(#redb-${uid})`, "#fde047"),
        featheredWings(32, 27, 3, `url(#goldr-${uid})`, "#713f12", 1.05),
        royalCrown(32, 13.5, 18, 9, `url(#goldr-${uid})`, "#713f12", "#dc2626"),
        `<path d="${baroquePath(32, 13.5, 29, 38)}" fill="url(#gold-${uid})" stroke="#5c2d06" stroke-width="1.4"/>`,
        `<path d="${baroquePath(32, 17.5, 21.5, 30)}" fill="#9a5608" fill-opacity="0.45" stroke="#fff8d6" stroke-width="1"/>`,
        splitStar(32, 31, 8, 3.5, "#ffffff", "#facc15", "#92400e")
      );
    } else {
      // Sultan V: Ultimate imperial crest with jeweled dome crown, huge wings, crimson banners & Monero M medallion
      layers.push(
        twinPennants(32, 41, 11, 15, `url(#redb-${uid})`, "#fde047"),
        `<path d="M27,46 L32,60 L37,46 Z" fill="url(#redb-${uid})" stroke="#fde047" stroke-width="0.9"/>`,
        featheredWings(32, 26, 3, `url(#goldr-${uid})`, "#713f12", 1.08),
        royalCrown(32, 13.5, 19, 9.5, `url(#goldr-${uid})`, "#713f12", "#dc2626", true),
        `<path d="${baroquePath(32, 13.5, 30, 38)}" fill="url(#gold-${uid})" stroke="#5c2d06" stroke-width="1.4"/>`,
        `<path d="${baroquePath(32, 17, 22.5, 30.5)}" fill="#7f1d1d" stroke="#fff4b8" stroke-width="1"/>`,
        // Radiant Monero M emblem at center
        `<circle cx="32" cy="31" r="8.6" fill="#fff8d6" stroke="#f97316" stroke-width="1.3"/>`,
        `<path d="M25.6,34.8 V26.2 L32,32.4 L38.4,26.2 V34.8 H35.5 V30.3 L32,33.7 L28.5,30.3 V34.8 Z" fill="#f97316"/>`,
        sparkle4(9, 12, 2.6, "#fff8d6"),
        sparkle4(55, 12, 2.6, "#fff8d6"),
        sparkle4(12, 49, 2, "#facc15"),
        sparkle4(52, 49, 2, "#facc15")
      );
    }
  }

  layers.push(`<title>${escapeXml(`${key.toUpperCase()} ${roman}`)}</title>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Number(size) || 64}" height="${Number(size) || 64}" viewBox="0 0 64 64" role="img" aria-label="${escapeXml(`${key} ${roman}`)} rank badge"><defs>${defs.join("")}</defs>${layers.join("")}</svg>`;
}

export const ACHIEVEMENT_DEFINITIONS = Object.freeze([
  Object.freeze({
    order: 1,
    id: "beta-trader",
    name: "Beta Pioneer",
    easterEgg: false,
    description: "Completed a verified mainnet trade during the MoneroSouk beta.",
    requirement: "Complete 1 verified beta trade"
  }),
  Object.freeze({
    order: 2,
    id: "speedy-trader",
    name: "Speedy Trader",
    easterEgg: false,
    description: "Under 15m median human turn time across 5+ dispute-free trades with 3+ peers.",
    requirement: "<15m median turn, 0 disputes, 5+ trades, 3+ peers"
  }),
  Object.freeze({
    order: 3,
    id: "sapphire-referral",
    name: "Sapphire Envoy",
    easterEgg: false,
    description: "Invited a peer via #ref= link who completed a verified trade.",
    requirement: "1 referred trader completes a verified trade"
  }),
  Object.freeze({
    order: 4,
    id: "matrix-initiate",
    name: "Matrix Initiate",
    easterEgg: false,
    description: "Stepped into the #monerosouk:matrix.org community room.",
    requirement: "Open #monerosouk:matrix.org from Profile"
  }),
  Object.freeze({
    order: 5,
    id: "polyglot",
    name: "Silk Road Polyglot",
    easterEgg: false,
    description: "Completed verified trades across 3 or more distinct currencies.",
    requirement: "Settle verified trades in 3+ currencies"
  }),
  Object.freeze({
    order: 6,
    id: "market-maker",
    name: "Market Maker",
    easterEgg: false,
    description: "Balanced liquidity on both sides with 3+ verified buys and 3+ verified sells.",
    requirement: "Complete 3+ buys and 3+ sells"
  }),
  Object.freeze({
    order: 7,
    id: "bazaar-flurry",
    name: "Bazaar Flurry",
    easterEgg: false,
    description: "Settled 3+ verified trades within 24 hours across 2+ distinct peers.",
    requirement: "3+ verified trades within 24h across 2+ peers"
  }),
  Object.freeze({
    order: 8,
    id: "ironclad",
    name: "Ironclad",
    easterEgg: false,
    description: "Completed 10+ verified trades with a spotless 0-dispute record.",
    requirement: "10+ verified trades with 0 disputes"
  }),
  Object.freeze({
    order: 9,
    id: "steady-tortoise",
    name: "Steady Tortoise",
    easterEgg: true,
    description: "Deliberate & steady: 3+ dispute-free trades with over 60m median turn time.",
    requirement: "Easter Egg: Unrushed deliberation across 3+ dispute-free trades"
  }),
  Object.freeze({
    order: 10,
    id: "night-watch",
    name: "Night Watch",
    easterEgg: true,
    description: "Settled 3+ verified trades during the 00:00-05:00 UTC night watch.",
    requirement: "Easter Egg: Keep watch over the bazaar between 00:00 and 05:00 UTC"
  }),
  Object.freeze({
    order: 11,
    id: "sovereign-node",
    name: "Sovereign Node",
    easterEgg: true,
    description: "Verified or settled a trade through a Tor .onion Monero node or .onion relay.",
    requirement: "Easter Egg: Verify or settle over Tor .onion infrastructure"
  })
]);

export const ACHIEVEMENT_BY_ID = Object.freeze(
  Object.fromEntries(ACHIEVEMENT_DEFINITIONS.map((d) => [d.id, d]))
);

const ACHIEVEMENT_ALIASES = Object.freeze({
  "beta-pioneer": "beta-trader",
  "sapphire-envoy": "sapphire-referral",
  "silk-road-polyglot": "polyglot"
});

export function renderAchievementBadgeSvg(badgeId, { locked = false, size = 48 } = {}) {
  const rawId = String(badgeId || "beta-trader");
  const id = ACHIEVEMENT_ALIASES[rawId] || rawId;
  const uid = `${id.replace(/[^a-z0-9]/g, "")}${locked ? "L" : "U"}`;
  const op = locked ? ' opacity="0.34"' : "";

  const defs = [
    `<linearGradient id="ag-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff099"/><stop offset="45%" stop-color="#e59c24"/><stop offset="100%" stop-color="#6b3407"/></linearGradient>`,
    `<linearGradient id="as-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="50%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#334155"/></linearGradient>`,
    `<radialGradient id="af-${uid}" cx="50%" cy="52%" r="55%"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#fde047"/><stop offset="100%" stop-color="#ea580c" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="gb-${uid}" cx="36%" cy="30%" r="72%"><stop offset="0%" stop-color="#bae6fd" stop-opacity="0.9"/><stop offset="45%" stop-color="#0284c7" stop-opacity="0.82"/><stop offset="100%" stop-color="#082f49" stop-opacity="0.95"/></radialGradient>`,
    `<linearGradient id="gc-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/><stop offset="55%" stop-color="#38bdf8" stop-opacity="0.5"/><stop offset="100%" stop-color="#0c4a6e" stop-opacity="0.65"/></linearGradient>`,
    `<filter id="gl-${uid}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
  ];

  let body = "";
  if (id === "beta-trader") {
    // Detailed vintage brass bazaar lantern
    body = `<path d="M16,15 C16,6 32,6 32,15" fill="none" stroke="url(#ag-${uid})" stroke-width="2"/>` +
      `<circle cx="24" cy="6.5" r="2.1" fill="none" stroke="#fde047" stroke-width="1.3"/>` +
      `<path d="M16,15 L24,10.5 L32,15 Z" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="0.9"/>` +
      `<rect x="14.5" y="15" width="19" height="3" rx="1.2" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="0.8"/>` +
      `<path d="M16.5,18 L31.5,18 L30.2,36 L17.8,36 Z" fill="#2c1204" stroke="url(#ag-${uid})" stroke-width="1.3"/>` +
      `<ellipse cx="24" cy="27" rx="5.5" ry="7.8" fill="url(#af-${uid})" filter="url(#gl-${uid})"/>` +
      `<path d="M24,20.5 C26.6,24.2 27.6,27 27.6,29.5 C27.6,31.8 26,33.2 24,33.2 C22,33.2 20.4,31.8 20.4,29.5 C20.4,27 21.4,24.2 24,20.5 Z" fill="#fef08a"/>` +
      `<path d="M24,24.5 C25.2,26.6 25.6,28.2 25.6,29.6 C25.6,30.8 24.9,31.5 24,31.5 C23.1,31.5 22.4,30.8 22.4,29.6 C22.4,28.2 22.8,26.6 24,24.5 Z" fill="#ffffff"/>` +
      `<line x1="20" y1="18" x2="20.6" y2="36" stroke="#b45309" stroke-width="0.8"/>` +
      `<line x1="28" y1="18" x2="27.4" y2="36" stroke="#b45309" stroke-width="0.8"/>` +
      `<path d="M14,36 L34,36 L32,41.5 L16,41.5 Z" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="0.9"/>` +
      `<rect x="17.5" y="41.5" width="13" height="2.4" rx="1" fill="#78350f"/>`;
  } else if (id === "speedy-trader") {
    // Winged laced running sneaker + gleaming Monero coin at heel
    body = `<circle cx="34.5" cy="35.5" r="7.2" fill="url(#ag-${uid})" stroke="#7c2d12" stroke-width="1"/>` +
      `<circle cx="34.5" cy="35.5" r="5.4" fill="#f97316"/>` +
      `<path d="M31.2,37.8 V33.2 L34.5,36.2 L37.8,33.2 V37.8 H36.3 V35.4 L34.5,37.1 L32.7,35.4 V37.8 Z" fill="#ffffff"/>` +
      // Swept silver angel wing rising from ankle
      `<path d="M21,21 C25,14 33,9 41,7 C38,13 33,17 28,20 C34,17 39,14 42,13 C38,18 33,21 27,23 C32,22 36,20 38,19.5 C34,24 29,26 23,26 Z" fill="url(#as-${uid})" stroke="#334155" stroke-width="0.8" stroke-linejoin="round"/>` +
      // Side-profile laced shoe
      `<path d="M18,17 L25,18 L27,27 L31,32 C31,35 28,37.5 23,37.5 L9,37.5 C6.5,37.5 6,35 7.5,33 L15,27 Z" fill="#8b5a2b" stroke="#3a1f0a" stroke-width="1"/>` +
      `<path d="M7,36.2 L29.5,36.2 L28.5,39.2 L8,39.2 Z" fill="#e2e8f0" stroke="#475569" stroke-width="0.7"/>` +
      `<path d="M14,29 L19,28 M15.5,25.5 L20.5,24.5 M17,22 L22,21" stroke="#fef08a" stroke-width="1.2" stroke-linecap="round"/>` +
      `<path d="M5,26 H11 M3.5,30 H9" stroke="#7dd3fc" stroke-width="1.3" stroke-linecap="round"/>`;
  } else if (id === "sapphire-referral") {
    // Deep transparent brilliant-cut blue sapphire in golden winged bezel
    const sp = { rim: "#e0f2fe", hi: "#7dd3fc", mid: "#0284c7", deep: "#082f49", caustic: "#38bdf8" };
    body = `<path d="M12,24 L3,17 L6,24 L12,28 Z M36,24 L45,17 L42,24 L36,28 Z" fill="url(#ag-${uid})" stroke="#713f12" stroke-width="0.7"/>` +
      `<polygon points="11,16 37,16 42,24 24,44 6,24" fill="url(#ag-${uid})" stroke="#713f12" stroke-width="1.1" stroke-linejoin="round"/>` +
      `<polygon points="13.5,18.5 34.5,18.5 38.5,24.5 24,40.5 9.5,24.5" fill="#061629"/>` +
      drawTransparentGem("diamond", 24, 27, 11.2, sp, uid);
  } else if (id === "matrix-initiate") {
    // KEPT EXACTLY: animated falling green Japanese katakana inside dark beveled hex
    const animA = locked ? "" : `<animateTransform attributeName="transform" type="translate" values="0 -18;0 22" dur="2.6s" repeatCount="indefinite"/>`;
    const animB = locked ? "" : `<animateTransform attributeName="transform" type="translate" values="0 -22;0 18" dur="2.1s" repeatCount="indefinite"/>`;
    const animC = locked ? "" : `<animateTransform attributeName="transform" type="translate" values="0 -15;0 24" dur="3.1s" repeatCount="indefinite"/>`;
    body = `<clipPath id="mc-${uid}"><polygon points="24,8 37.2,15.5 37.2,32.5 24,40 10.8,32.5 10.8,15.5"/></clipPath>` +
      `<polygon points="24,4 41,13.5 41,34.5 24,44 7,34.5 7,13.5" fill="url(#as-${uid})" stroke="#14532d" stroke-width="1.2"/>` +
      `<polygon points="24,7.5 37.8,15.2 37.8,32.8 24,40.5 10.2,32.8 10.2,15.2" fill="#030f06" stroke="#22c55e" stroke-width="1.1"/>` +
      `<g clip-path="url(#mc-${uid})" font-family="monospace" font-size="6.2" font-weight="700">` +
      `<g>${animA}<text x="12.5" y="18" fill="#15803d">モ</text><text x="12.5" y="25" fill="#22c55e">ネ</text><text x="12.5" y="32" fill="#bbf7d0">ロ</text></g>` +
      `<g>${animB}<text x="21" y="16" fill="#16a34a">ソ</text><text x="21" y="23" fill="#4ade80">ウ</text><text x="21" y="30" fill="#dcfce7">ク</text></g>` +
      `<g>${animC}<text x="29.2" y="19" fill="#15803d">モ</text><text x="29.2" y="26" fill="#22c55e">ソ</text><text x="29.2" y="33" fill="#86efac">ク</text></g>` +
      `</g>`;
  } else if (id === "polyglot") {
    // Detailed golden nautical 8-point compass rose
    body = `<circle cx="24" cy="24" r="18" fill="none" stroke="url(#ag-${uid})" stroke-width="2.4"/>` +
      `<circle cx="24" cy="24" r="14.5" fill="#101824" stroke="#fde047" stroke-width="0.7"/>` +
      // Minor diagonal points
      `<polygon points="12,12 24,20 20,24" fill="#d97706"/><polygon points="36,12 28,24 24,20" fill="#fde047"/>` +
      `<polygon points="36,36 24,28 28,24" fill="#d97706"/><polygon points="12,36 20,24 24,28" fill="#fde047"/>` +
      // Major N/E/S/W split-bevel needles
      `<polygon points="24,4 27.5,20.5 24,24" fill="#fff099"/><polygon points="24,4 24,24 20.5,20.5" fill="#92400e"/>` +
      `<polygon points="44,24 27.5,27.5 24,24" fill="#92400e"/><polygon points="44,24 24,24 27.5,20.5" fill="#fff099"/>` +
      `<polygon points="24,44 20.5,27.5 24,24" fill="#92400e"/><polygon points="24,44 24,24 27.5,27.5" fill="#fff099"/>` +
      `<polygon points="4,24 20.5,20.5 24,24" fill="#fff099"/><polygon points="4,24 24,24 20.5,27.5" fill="#92400e"/>` +
      `<circle cx="24" cy="24" r="3" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="0.8"/>` +
      `<circle cx="24" cy="24" r="1.2" fill="#ef4444"/>`;
  } else if (id === "market-maker") {
    // Balanced brass merchant scales with BUY & SELL pans
    body = `<path d="M16,41.5 L32,41.5 L30,38.5 L18,38.5 Z" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="0.8"/>` +
      `<rect x="22.6" y="10" width="2.8" height="29" rx="1" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="0.6"/>` +
      `<path d="M9,14 Q24,10 39,14" fill="none" stroke="url(#ag-${uid})" stroke-width="2.2" stroke-linecap="round"/>` +
      `<circle cx="24" cy="10.5" r="2.4" fill="#fde047" stroke="#713f12" stroke-width="0.7"/>` +
      // Left BUY pan
      `<line x1="11" y1="14" x2="6.5" y2="28" stroke="#d97706" stroke-width="0.8"/>` +
      `<line x1="11" y1="14" x2="15.5" y2="28" stroke="#d97706" stroke-width="0.8"/>` +
      `<path d="M5,28 L17,28 Q11,34 5,28 Z" fill="#0f766e" stroke="#5eead4" stroke-width="0.8"/>` +
      `<text x="11" y="26.2" text-anchor="middle" font-family="sans-serif" font-size="4.4" font-weight="800" fill="#5eead4">BUY</text>` +
      // Right SELL pan
      `<line x1="37" y1="14" x2="32.5" y2="28" stroke="#d97706" stroke-width="0.8"/>` +
      `<line x1="37" y1="14" x2="41.5" y2="28" stroke="#d97706" stroke-width="0.8"/>` +
      `<path d="M31,28 L43,28 Q37,34 31,28 Z" fill="#991b1b" stroke="#fca5a5" stroke-width="0.8"/>` +
      `<text x="37" y="26.2" text-anchor="middle" font-family="sans-serif" font-size="4.2" font-weight="800" fill="#fca5a5">SELL</text>`;
  } else if (id === "bazaar-flurry") {
    // Twin golden lightning bolts striking a Monero-orange coin
    body = `<circle cx="24" cy="24" r="16.5" fill="url(#ag-${uid})" stroke="#5c2d06" stroke-width="1.2"/>` +
      `<circle cx="24" cy="24" r="13" fill="#2c1204" stroke="#fde047" stroke-width="0.9"/>` +
      `<path d="M22,7 L13,24.5 H20 L16.5,39 L28.5,21 H21.5 Z" fill="#fff099" stroke="#92400e" stroke-width="0.7" stroke-linejoin="round" filter="url(#gl-${uid})"/>` +
      `<path d="M31.5,9.5 L24,23.5 H29.5 L26.5,37.5 L37.5,20.5 H31 Z" fill="#f97316" stroke="#451a03" stroke-width="0.7" stroke-linejoin="round"/>` +
      sparkle4(10, 12, 2.2, "#fff099") +
      sparkle4(39, 36, 2.2, "#fde047");
  } else if (id === "ironclad") {
    // Heavy riveted steel shield with 3D padlock at center
    body = `<path d="${heaterPath(24, 5, 32, 38)}" fill="url(#as-${uid})" stroke="#1e293b" stroke-width="1.3"/>` +
      `<path d="${heaterPath(24, 8.5, 25, 31)}" fill="#334155" stroke="#e2e8f0" stroke-width="0.9"/>` +
      `<circle cx="13" cy="14" r="1" fill="#f8fafc"/><circle cx="35" cy="14" r="1" fill="#f8fafc"/>` +
      `<circle cx="14" cy="29" r="1" fill="#f8fafc"/><circle cx="34" cy="29" r="1" fill="#f8fafc"/>` +
      // Padlock shackle & body
      `<path d="M18.5,23 V17.5 C18.5,13.5 29.5,13.5 29.5,17.5 V23" fill="none" stroke="#e2e8f0" stroke-width="2.8" stroke-linecap="round"/>` +
      `<rect x="15.5" y="22.5" width="17" height="13.5" rx="2.4" fill="url(#as-${uid})" stroke="#0f172a" stroke-width="1"/>` +
      `<circle cx="24" cy="28" r="1.9" fill="#0f172a"/>` +
      `<path d="M23.1,28.8 L24.9,28.8 L25.4,33 L22.6,33 Z" fill="#0f172a"/>`;
  } else if (id === "steady-tortoise") {
    // Anatomically illustrated side-profile armored tortoise with Monero M shell
    body = // Back legs (darker depth)
      `<path d="M12,33 L10,39.5 Q12,41 14.5,39.5 L16,34 Z" fill="#5c4324" stroke="#2c1a0a" stroke-width="0.8"/>` +
      `<path d="M27,33 L26,39.5 Q28,41 30.5,39.5 L31,34 Z" fill="#5c4324" stroke="#2c1a0a" stroke-width="0.8"/>` +
      // Curved neck & head with eye and mouth
      `<path d="M31.5,28 C34.5,26.5 36.5,21.5 39.5,21 C42.5,20.5 44.5,22.5 44,25 C43.5,27 40.5,27.5 38.5,27.5 C36.5,28.5 35.5,32 32.5,33.5 Z" fill="#8b6f3e" stroke="#2c1a0a" stroke-width="0.9"/>` +
      `<circle cx="41.2" cy="23.2" r="1" fill="#0d1117"/><circle cx="41.5" cy="22.9" r="0.35" fill="#ffffff"/>` +
      `<path d="M40.5,25.8 Q42.5,26.2 43.8,25.2" fill="none" stroke="#2c1a0a" stroke-width="0.6"/>` +
      // Small curved tail
      `<path d="M9.5,31.5 Q6,32.5 5.2,34.5 Q7.8,34.8 10.5,33.2 Z" fill="#73592f" stroke="#2c1a0a" stroke-width="0.7"/>` +
      // Underbelly plastron + foreground legs with claws
      `<path d="M11,33.5 Q22,36 33,33.5 L32,31 L11,31 Z" fill="#c29b61" stroke="#451a03" stroke-width="0.7"/>` +
      `<path d="M13.5,32.5 L12.5,40.5 Q15.5,42 18,40.5 L18.5,33 Z" fill="#8b6f3e" stroke="#2c1a0a" stroke-width="0.9"/>` +
      `<path d="M29,32.5 L28.5,40.5 Q31.5,42 34,40.5 L34,32.5 Z" fill="#8b6f3e" stroke="#2c1a0a" stroke-width="0.9"/>` +
      // Domed armored bronze-gold carapace with hexagonal scutes
      `<path d="M8.5,31.5 C9,19 16,14.5 23,14.5 C30,14.5 35.5,19.5 36,30.5 C32,33 13,33.5 8.5,31.5 Z" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="1.1"/>` +
      `<path d="M9.5,30.5 C16,32.2 29,32 35,29.8" fill="none" stroke="#fef08a" stroke-width="1.1"/>` +
      `<path d="M13,22 L19,17.5 L27,17.5 L32.5,22 L30.5,29 L15,29 Z" fill="#6e3514" fill-opacity="0.55" stroke="#fde047" stroke-width="0.75"/>` +
      // Monero M emblem on shell center
      `<circle cx="22.8" cy="23.4" r="5" fill="#f97316" stroke="#fff099" stroke-width="0.8"/>` +
      `<path d="M19.8,25.6 V21.2 L22.8,24 L25.8,21.2 V25.6 H24.4 V23.3 L22.8,24.8 L21.2,23.3 V25.6 Z" fill="#ffffff"/>`;
  } else if (id === "night-watch") {
    // Silver-white crescent moon cradling a dangling glowing golden lantern
    body = `<path d="M27,7 A17,17 0 1 0 36,39.5 A13.5,13.5 0 1 1 27,7 Z" fill="url(#as-${uid})" stroke="#475569" stroke-width="0.9"/>` +
      `<circle cx="31" cy="25" r="9.5" fill="url(#af-${uid})" opacity="0.75"/>` +
      `<line x1="30.5" y1="8.5" x2="30.5" y2="17" stroke="#f59e0b" stroke-width="1"/>` +
      `<path d="M26.5,17 L30.5,14.5 L34.5,17 Z" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="0.6"/>` +
      `<rect x="26.8" y="17" width="7.4" height="10.5" rx="1.2" fill="#3b1d06" stroke="#f59e0b" stroke-width="0.9"/>` +
      `<ellipse cx="30.5" cy="22.4" rx="2.4" ry="3.4" fill="#fef08a" filter="url(#gl-${uid})"/>` +
      `<ellipse cx="30.5" cy="22.6" rx="1.1" ry="1.8" fill="#ffffff"/>` +
      `<path d="M26.5,27.5 L34.5,27.5 L32.8,30 L28.2,30 Z" fill="url(#ag-${uid})" stroke="#451a03" stroke-width="0.6"/>` +
      sparkle4(37.5, 13.5, 2, "#fff8d6") +
      `<circle cx="39" cy="24" r="0.8" fill="#e0f2fe"/><circle cx="21" cy="14" r="0.7" fill="#fff8d6"/>`;
  } else {
    // Sovereign Node: Purple & gold shield framing a glossy golden-purple layered Tor onion
    body = `<path d="${heaterPath(24, 5, 32, 38)}" fill="url(#ag-${uid})" stroke="#4c1d95" stroke-width="1.3"/>` +
      `<path d="${heaterPath(24, 8.2, 26, 31.8)}" fill="#3b0764" stroke="#e9d5ff" stroke-width="0.9"/>` +
      // Sprouting golden-green onion shoots
      `<path d="M24,15 C22.5,11 21,9.5 19.5,9 C21.5,10 22.8,12 23.5,15 M24,15 C24,10.5 24,8.5 24,7.5 M24,15 C25.5,11 27,9.5 28.5,9" fill="none" stroke="#86efac" stroke-width="1.3" stroke-linecap="round"/>` +
      // Glossy layered golden-purple onion bulb
      `<path d="M24,14 C30.5,18.5 34,23.5 34,28.5 C34,34 29.5,37.2 24,37.2 C18.5,37.2 14,34 14,28.5 C14,23.5 17.5,18.5 24,14 Z" fill="url(#ag-${uid})" stroke="#581c87" stroke-width="1"/>` +
      `<path d="M24,15.2 C28.5,19.5 30.8,24 30.8,28.5 C30.8,32.5 27.8,35.4 24,35.4 C20.2,35.4 17.2,32.5 17.2,28.5 C17.2,24 19.5,19.5 24,15.2 Z" fill="#a855f7" fill-opacity="0.58" stroke="#fde047" stroke-width="0.7"/>` +
      `<path d="M24,16.5 C26.6,20.5 27.8,24.5 27.8,28.5 C27.8,31.5 26.1,33.6 24,33.6 C21.9,33.6 20.2,31.5 20.2,28.5 C20.2,24.5 21.4,20.5 24,16.5 Z" fill="#fde047" fill-opacity="0.72" stroke="#ffffff" stroke-opacity="0.65" stroke-width="0.6"/>` +
      `<ellipse cx="21" cy="24.5" rx="1.6" ry="3.8" fill="#ffffff" fill-opacity="0.45" transform="rotate(-14 21 24.5)"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Number(size) || 48}" height="${Number(size) || 48}" viewBox="0 0 48 48" role="img" aria-label="${escapeXml(id)} badge"><defs>${defs.join("")}</defs><g${op}>${body}</g><title>${escapeXml(id)} badge</title></svg>`;
}

function medianOf(nums) {
  const clean = nums.filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  if (!clean.length) return null;
  return clean[Math.floor(clean.length / 2)];
}

export function evaluateTraderAchievements({
  selfPubkey = "",
  trades = [],
  settledTrades = 0,
  betaTrades = null,
  disputes = 0,
  medianTurnSec = null,
  distinctPeers = null,
  currencies = [],
  buyTrades = null,
  sellTrades = null,
  referrals = [],
  verifiedReferrals = null,
  matrixJoinedAt = null,
  usedOnionNodeOrRelay = false,
  nightTradesCount = null,
  isBetaEra = true,
  persistedUnlocks = {},
  nowSec = Math.floor(Date.now() / 1000)
} = {}) {
  const selfPub = String(selfPubkey || "").toLowerCase();
  const orderedTrades = [...(Array.isArray(trades) ? trades : [])]
    .filter((t) => t && typeof t === "object")
    .sort((a, b) => Number(a.settledAt || 0) - Number(b.settledAt || 0));

  const totalTrades = Math.max(Number(settledTrades || 0), orderedTrades.length);
  const totalDisputes = Math.max(
    Number(disputes || 0),
    orderedTrades.filter((t) => Boolean(t.disputed)).length
  );
  const betaCount = betaTrades != null
    ? Number(betaTrades)
    : (orderedTrades.length
        ? orderedTrades.filter((t) => t.isBeta !== false).length
        : (isBetaEra ? totalTrades : 0));

  const peerSet = new Set();
  const curSet = new Set((Array.isArray(currencies) ? currencies : []).map((c) => String(c || "").toUpperCase()).filter(Boolean));
  let buys = 0;
  let sells = 0;
  let nightCount = 0;
  let onionFromTrades = false;
  let onionAt = null;
  const turnSamples = [];
  const validReferees = new Set();
  let firstRefAt = null;

  for (const t of orderedTrades) {
    const ts = Number(t.settledAt || 0) || nowSec;
    const peer = String(t.peerPub || "").toLowerCase();
    if (peer && peer !== selfPub) peerSet.add(peer);
    const cur = String(t.currency || "").toUpperCase().trim();
    if (cur) curSet.add(cur);
    const roleStr = String(t.role || t.side || "").toUpperCase();
    if (t.isBuyer === true || roleStr === "BUYER" || roleStr === "BUY") buys += 1;
    else if (t.isBuyer === false || roleStr === "SELLER" || roleStr === "SELL") sells += 1;
    if (t.turnSec != null && Number.isFinite(Number(t.turnSec)) && Number(t.turnSec) > 0) {
      turnSamples.push(Number(t.turnSec));
    }
    if (Number(t.settledAt || 0) > 0) {
      const hr = new Date(Number(t.settledAt) * 1000).getUTCHours();
      if (hr >= 0 && hr < 5) nightCount += 1;
    }
    if (t.usedOnion === true) {
      onionFromTrades = true;
      if (!onionAt) onionAt = ts;
    }
    const refBy = String(t.referrerPub || "").toLowerCase();
    const referee = String(t.refereePub || peer || "").toLowerCase();
    if (selfPub && refBy === selfPub && referee && referee !== selfPub) {
      validReferees.add(referee);
      if (!firstRefAt) firstRefAt = ts;
    }
  }

  for (const r of Array.isArray(referrals) ? referrals : []) {
    if (!r) continue;
    const refBy = String(r.referrerPub || selfPub).toLowerCase();
    const referee = String(r.refereePub || "").toLowerCase();
    if (refBy && referee && refBy !== referee && (!selfPub || refBy === selfPub)) {
      validReferees.add(referee);
      if (!firstRefAt) firstRefAt = Number(r.settledAt || 0) || nowSec;
    }
  }

  const peerCount = distinctPeers != null ? Math.max(Number(distinctPeers), peerSet.size) : peerSet.size;
  const curCount = curSet.size;
  const totalBuys = buyTrades != null ? Math.max(Number(buyTrades), buys) : buys;
  const totalSells = sellTrades != null ? Math.max(Number(sellTrades), sells) : sells;
  const medTurn = medianTurnSec != null ? Number(medianTurnSec) : medianOf(turnSamples);
  const refCount = verifiedReferrals != null ? Math.max(Number(verifiedReferrals), validReferees.size) : validReferees.size;
  const totalNight = nightTradesCount != null ? Math.max(Number(nightTradesCount), nightCount) : nightCount;
  const hasOnion = Boolean(usedOnionNodeOrRelay || onionFromTrades);

  let bestFlurryTrades = 0;
  let flurryUnlockedAt = null;
  for (let i = 0; i < orderedTrades.length; i++) {
    const startTs = Number(orderedTrades[i].settledAt || 0);
    if (!(startTs > 0)) continue;
    const windowPeers = new Set();
    let count = 0;
    for (let j = i; j < orderedTrades.length; j++) {
      const ts = Number(orderedTrades[j].settledAt || 0);
      if (ts - startTs > 86400) break;
      count += 1;
      const p = String(orderedTrades[j].peerPub || "").toLowerCase();
      if (p && p !== selfPub) windowPeers.add(p);
      if (windowPeers.size >= 2 && count > bestFlurryTrades) bestFlurryTrades = count;
      if (count >= 3 && windowPeers.size >= 2 && !flurryUnlockedAt) {
        flurryUnlockedAt = ts;
      }
    }
  }

  const nthTs = (pred, n) => {
    let seen = 0;
    for (const t of orderedTrades) {
      if (pred(t)) {
        seen += 1;
        if (seen >= n) return Number(t.settledAt || 0) || nowSec;
      }
    }
    return nowSec;
  };

  const liveChecks = {
    "beta-trader": {
      ok: betaCount >= 1,
      at: nthTs((t) => t.isBeta !== false, 1),
      progress: `${Math.min(1, betaCount)} / 1 beta trade`
    },
    "speedy-trader": {
      ok: totalTrades >= 5 && peerCount >= 3 && totalDisputes === 0 && medTurn != null && medTurn > 0 && medTurn < 900,
      at: nthTs(() => true, 5),
      progress: `${Math.min(5, totalTrades)}/5 trades · ${Math.min(3, peerCount)}/3 peers${medTurn != null ? ` · ${Math.max(1, Math.round(medTurn / 60))}m` : ""}`
    },
    "sapphire-referral": {
      ok: refCount >= 1,
      at: firstRefAt || nowSec,
      progress: `${Math.min(1, refCount)} / 1 referred peer`
    },
    "matrix-initiate": {
      ok: Number(matrixJoinedAt || 0) > 0,
      at: Number(matrixJoinedAt || 0) || nowSec,
      progress: Number(matrixJoinedAt || 0) > 0 ? "Unlocked" : "Open #monerosouk:matrix.org"
    },
    "polyglot": {
      ok: curCount >= 3,
      at: (() => {
        const s = new Set();
        for (const t of orderedTrades) {
          if (t.currency) s.add(String(t.currency).toUpperCase());
          if (s.size >= 3) return Number(t.settledAt || 0) || nowSec;
        }
        return nowSec;
      })(),
      progress: `${Math.min(3, curCount)} / 3 currencies`
    },
    "market-maker": {
      ok: totalBuys >= 3 && totalSells >= 3,
      at: (() => {
        let b = 0;
        let s = 0;
        for (const t of orderedTrades) {
          const rs = String(t.role || t.side || "").toUpperCase();
          if (t.isBuyer === true || rs === "BUYER" || rs === "BUY") b += 1;
          else if (t.isBuyer === false || rs === "SELLER" || rs === "SELL") s += 1;
          if (b >= 3 && s >= 3) return Number(t.settledAt || 0) || nowSec;
        }
        return nowSec;
      })(),
      progress: `${Math.min(3, totalBuys)}/3 buys · ${Math.min(3, totalSells)}/3 sells`
    },
    "bazaar-flurry": {
      ok: flurryUnlockedAt != null,
      at: flurryUnlockedAt || nowSec,
      progress: `${Math.min(3, bestFlurryTrades)} / 3 trades in 24h (2+ peers)`
    },
    "ironclad": {
      ok: totalTrades >= 10 && totalDisputes === 0,
      at: nthTs(() => true, 10),
      progress: `${Math.min(10, totalTrades)} / 10 dispute-free trades`
    },
    "steady-tortoise": {
      ok: totalTrades >= 3 && totalDisputes === 0 && medTurn != null && medTurn > 3600,
      at: nthTs(() => true, 3),
      progress: "Secret Challenge"
    },
    "night-watch": {
      ok: totalNight >= 3,
      at: nthTs((t) => {
        const ts = Number(t.settledAt || 0);
        if (!(ts > 0)) return false;
        const h = new Date(ts * 1000).getUTCHours();
        return h >= 0 && h < 5;
      }, 3),
      progress: `${Math.min(3, totalNight)} / 3 night-watch trades`
    },
    "sovereign-node": {
      ok: hasOnion,
      at: onionAt || nowSec,
      progress: hasOnion ? "Unlocked" : "Secret Challenge"
    }
  };

  const nextUnlocks = {};
  if (persistedUnlocks && typeof persistedUnlocks === "object") {
    for (const [k, v] of Object.entries(persistedUnlocks)) {
      const canon = ACHIEVEMENT_ALIASES[k] || k;
      if (ACHIEVEMENT_BY_ID[canon] && Number(v) > 0) nextUnlocks[canon] = Number(v);
    }
  }

  const all = ACHIEVEMENT_DEFINITIONS.map((def) => {
    const chk = liveChecks[def.id];
    const prevAt = nextUnlocks[def.id] || null;
    const unlocked = Boolean(prevAt || chk.ok);
    const unlockedAt = prevAt || (chk.ok ? chk.at : null);
    if (unlocked && unlockedAt) nextUnlocks[def.id] = unlockedAt;
    return {
      ...def,
      unlocked,
      unlockedAt,
      progressText: unlocked ? "Unlocked" : chk.progress,
      svg: renderAchievementBadgeSvg(def.id, { locked: !unlocked, size: 48 })
    };
  });

  const earned = all
    .filter((b) => b.unlocked)
    .sort((a, b) => (Number(a.unlockedAt || 0) - Number(b.unlockedAt || 0)) || (a.order - b.order));
  const locked = all.filter((b) => !b.unlocked);

  return { earned, locked, all, nextUnlocks };
}

export const BADGE_DEFINITIONS = {
  "silver-medal": {
    id: "silver-medal",
    name: "MoneroSouk Silver Medal",
    description: "Beta-era participation: 5 settled trades or 1 signed arbiter vouch."
  },
  "gold-medal": {
    id: "gold-medal",
    name: "MoneroSouk Gold Medal",
    description: "Trusted beta-era participation: 25 settled trades and 3 signed vouches."
  }
};

export function buildBadgeDefinitionTemplate({
  badgeId,
  name,
  description,
  image = null,
  thumb = null
}) {
  if (!badgeId || !name || !description) throw new Error("BADGE_DEFINITION_MISSING_FIELDS");
  const tags = [
    ["d", String(badgeId)],
    ["name", String(name)],
    ["description", String(description)]
  ];
  if (image) tags.push(["image", String(image)]);
  if (thumb) tags.push(["thumb", String(thumb)]);
  return { kind: KIND_BADGE_DEFINITION, tags, content: "" };
}

export function buildBadgeAwardTemplate({ issuerPubHex, badgeId, recipientPubHex }) {
  if (!issuerPubHex || !badgeId || !recipientPubHex) throw new Error("BADGE_AWARD_MISSING_FIELDS");
  return {
    kind: KIND_BADGE_AWARD,
    tags: [
      ["a", `${KIND_BADGE_DEFINITION}:${issuerPubHex}:${badgeId}`],
      ["p", recipientPubHex]
    ],
    content: ""
  };
}

export function buildProfileBadgesTemplate({ badges = [] } = {}) {
  const tags = [["d", "profile_badges"]];
  for (const item of badges) {
    if (!item || !item.issuerPubHex || !item.badgeId || !item.awardEventId) {
      throw new Error("PROFILE_BADGE_INVALID_ENTRY");
    }
    tags.push(["a", `${KIND_BADGE_DEFINITION}:${item.issuerPubHex}:${String(item.badgeId)}`]);
    tags.push(["e", item.awardEventId]);
  }
  return { kind: KIND_PROFILE_BADGES, tags, content: "" };
}

export function parseProfileBadges(event) {
  if (!event || event.kind !== KIND_PROFILE_BADGES) return [];
  const out = [];
  let definition = null;
  for (const tag of event.tags || []) {
    if (tag[0] === "a" && String(tag[1] || "").startsWith(`${KIND_BADGE_DEFINITION}:`)) {
      definition = tag[1];
    } else if (tag[0] === "e" && definition && tag[1]) {
      out.push({ definition, awardEventId: tag[1] });
      definition = null;
    }
  }
  return out;
}

export function evaluateArbiterOnboarding({
  hasPersistentIdentity = false,
  settledTrades = 0,
  signedVouches = 0,
  wotScore = 0
} = {}) {
  const trades = Math.max(0, Number(settledTrades) || 0);
  const vouches = Math.max(0, Number(signedVouches) || 0);
  const wot = Math.max(0, Number(wotScore) || 0);
  const checks = [
    { id: "persistent-identity", ok: Boolean(hasPersistentIdentity) },
    { id: "beta-participation", ok: trades >= 3 },
    { id: "wot-or-vouch", ok: wot >= 2 || vouches >= 1 }
  ];
  let medal = null;
  if (trades >= 25 && vouches >= 3) medal = "gold-medal";
  else if (trades >= 5 || vouches >= 1) medal = "silver-medal";
  return {
    checks,
    eligible: checks.every((c) => c.ok),
    medal,
    missing: checks.filter((c) => !c.ok).map((c) => c.id)
  };
}
