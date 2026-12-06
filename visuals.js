// Shared pictures: helpers, the guide (Mira), exhibits, built-in lesson visuals and generic visual blocks.
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const T = (x, y, s, opt) => `<text x="${x}" y="${y}" text-anchor="${(opt && opt.a) || "middle"}" font-size="${(opt && opt.f) || 15}" ${opt && opt.c ? `style="fill:${opt.c}"` : ""}>${esc(s)}</text>`;
const box = (x, y, w, h, c, label, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${c}"/>${T(x + w / 2, y + h / 2 + 5, label, { c: "#fff", f: f || 15 })}`;
const arrow = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#ff7a59" stroke-width="4" stroke-linecap="round" marker-end="url(#ah)"/>`;
const DEFS = `<defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0l10 5-10 5z" fill="#ff7a59"/></marker></defs>`;
const MIRA = `<circle cx="50" cy="56" r="40" fill="#ffd8b8"/><path d="M14 52c0-26 16-40 36-40s36 14 36 40c-6-10-16-16-36-16S20 42 14 52z" fill="#5a3a2a"/>
  <path d="M8 40c10-4 22-6 42-6s32 2 42 6l-4-10c-8-6-22-9-38-9S20 24 12 30z" fill="#e0a100"/><rect x="18" y="31" width="64" height="7" rx="3" fill="#ff7a59"/>
  <circle cx="36" cy="56" r="5" fill="#173033"/><circle cx="64" cy="56" r="5" fill="#173033"/><circle cx="38" cy="54" r="1.7" fill="#fff"/><circle cx="66" cy="54" r="1.7" fill="#fff"/>
  <circle cx="27" cy="68" r="6" fill="#ff9f8a" opacity=".6"/><circle cx="73" cy="68" r="6" fill="#ff9f8a" opacity=".6"/><path d="M38 72q12 10 24 0" stroke="#173033" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const miraSVG = (size) => `<svg class="mira" viewBox="0 0 100 100" aria-hidden="true" ${size ? `style="width:${size}px;height:${size}px"` : ""}>${MIRA}</svg>`;
const STAR = (on) => `<svg viewBox="0 0 24 24"><path d="m12 2 3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z" fill="${on ? "#ffc93c" : "var(--line)"}" stroke="${on ? "#d89b00" : "none"}" stroke-width="1"/></svg>`;
const ART = {
  s1: `<path d="M30 92h40L62 40H38z" fill="#f4efe6" stroke="#5a5048" stroke-width="2"/><path d="M36 42l14-14 14 14z" fill="#5a5048"/><rect x="45" y="70" width="10" height="22" fill="#5a5048"/>
       <g transform="rotate(20 50 34)" stroke="#5a5048" stroke-width="3"><path d="M50 34 22 6M50 34l28-28M50 34 22 62M50 34l28 28"/></g><g transform="rotate(20 50 34)" fill="#1f5fbf" opacity=".8"><path d="m32 14 6-6 10 10-6 6zM68 14l-6-6-10 10 6 6zM32 54l6 6 10-10-6-6zM68 54l-6 6-10-10 6-6z"/></g>`,
  s2: `<path d="M0 50h100v50H0z" fill="#3aa0c8" opacity=".35"/><path d="M38 50 50 22l14 28z" fill="#eaf7fb" stroke="#6aa9c0" stroke-width="2"/><path d="M28 50h48l10 26-20 18H34L16 76z" fill="#bfe3ef" stroke="#6aa9c0" stroke-width="2"/>`,
  s3: `<rect x="22" y="10" width="4" height="84" fill="#7a5a3a"/>${["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"].map((c, i) => `<rect x="26" y="${12 + i * 7}" width="56" height="7" fill="${c}"/>`).join("")}`,
  s4: `<path d="M16 22h32c4 0 6 3 6 6v62c0-3-2-5-6-5H16z" fill="#7a3db8"/><path d="M84 22H54v68c0-3 2-5 6-5h24z" fill="#9b5fd6"/><path d="M22 34h24M22 44h24M22 54h18M60 34h18M60 44h18M60 54h14" stroke="#fff" stroke-width="3" opacity=".7"/>`,
  s5: `<circle cx="50" cy="52" r="38" fill="#e0a100"/><circle cx="50" cy="52" r="30" fill="#fff8e6"/><path d="M50 26l8 26-8 26-8-26z" fill="#ff7a59"/><path d="M50 52l8 0-8 26-8-26z" fill="#173033"/><circle cx="50" cy="52" r="4" fill="#173033"/><rect x="45" y="8" width="10" height="8" rx="3" fill="#e0a100"/>`,
  exam: `<circle cx="50" cy="44" r="30" fill="#ffc93c" stroke="#d89b00" stroke-width="4"/><path d="m50 26 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff6d0"/><path d="M34 70 26 96l14-6 8 10 4-28zM66 70l8 26-14-6-8 10-4-28z" fill="#ff7a59"/>`
};
// A generic exhibit for generated missions: a gem on a pedestal with the mission number.
const genArt = (ink, n) => `<path d="M20 86h60v9H20z" fill="#8a7b6b"/><path d="M28 79h44v8H28z" fill="#b3a595"/><path d="M50 10 76 38 50 76 24 38z" fill="${ink}"/><path d="M50 10 62 38 50 76z" fill="#fff" opacity=".22"/><path d="M24 38h52" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><text x="50" y="49" text-anchor="middle" font-size="17" font-weight="800" fill="#fff" font-family="Fredoka,sans-serif">${esc(n)}</text>`;
// Pictures for the optional built-in chapter live in questions.js (window.BUILTIN_VIS).
// Generic visual blocks that Claude can choose for generated lessons. All text is escaped; layout is HTML so long labels wrap.
const GCOL = ["#2f6fe4", "#21a35a", "#ff7a59", "#b05cff", "#0f6b6e", "#e0a100", "#e5484d", "#14a3c7"];
const list = (a, n) => (Array.isArray(a) ? a : []).slice(0, n || 12);
const GV = {
  flow: v => `<div class="gv-flow">${list(v.items, 7).map((s, i) => `${i ? '<span class="gv-arr">→</span>' : ""}<span class="gv-box" style="background:${GCOL[i % 8]}">${esc(String(s).replace(/^→\s*/, ""))}</span>`).join("")}</div>`,
  cycle: v => `<div class="gv-cycle">${list(v.items, 8).map((s, i) => `<span class="gv-box" style="background:${GCOL[i % 8]}">${esc(s)}</span><span class="gv-arr">${i === list(v.items, 8).length - 1 ? "↺" : "→"}</span>`).join("")}</div>`,
  timeline: v => `<div class="gv-time">${list(v.items, 10).map((it, i) => `<div><b style="background:${GCOL[i % 8]}">${esc(it.label)}</b><span>${esc(it.text)}</span></div>`).join("")}</div>`,
  compare: v => `<div class="gv-cmp">${[v.left, v.right].map((s, i) => `<div style="border-color:${GCOL[i * 2]}"><h4 style="color:${GCOL[i * 2]}">${esc(s && s.title)}</h4><ul>${list(s && s.points, 6).map(p => `<li>${esc(p)}</li>`).join("")}</ul></div>`).join("")}</div>`,
  bars: v => { const it = list(v.items, 10).filter(x => isFinite(+x.value)), mx = Math.max(1, ...it.map(x => +x.value)); return `<div class="gv-bars">${it.map((x, i) => `<div><span>${esc(x.label)}</span><i style="width:${Math.max(2, +x.value / mx * 100)}%;background:${GCOL[i % 8]}"></i><em>${esc(x.value)}${v.unit ? " " + esc(v.unit) : ""}</em></div>`).join("")}</div>`; },
  bignumber: v => `<div class="gv-big"><b>${esc(v.value)}</b><span>${esc(v.label)}</span></div>`,
  tiles: v => `<div class="gv-tiles">${list(v.items, 12).map((s, i) => `<span style="background:${GCOL[i % 8]}">${esc(s)}</span>`).join("")}</div>`,
  layers: v => `<div class="gv-layers"><div class="top"><h4>${esc(v.top && v.top.title)}</h4><p>${list(v.top && v.top.items, 8).map(esc).join(" · ")}</p></div><div class="bot"><h4>${esc(v.bottom && v.bottom.title)}</h4><p>${list(v.bottom && v.bottom.items, 8).map(esc).join(" · ")}</p></div></div>`,
  term: v => `<div class="gv-term"><b>${esc(v.term)}</b><span>${esc(v.definition)}</span></div>`,
  formula: v => `<div class="gv-formula"><b>${esc(v.formula)}</b>${list(v.legend, 6).map(l => `<span><em>${esc(l.symbol)}</em> = ${esc(l.meaning)}</span>`).join("")}</div>`,
  steps: v => `<ol class="gv-steps">${list(v.items, 8).map(s => `<li>${esc(s)}</li>`).join("")}</ol>`,
  map: v => `<div class="gv-map" data-countries="${esc(JSON.stringify(list(v.countries, 30)))}"><div class="fig"><div class="zoom"><button type="button" class="zin" aria-label="Zoom in">+</button><button type="button" class="zout" aria-label="Zoom out">−</button></div><div class="maplabel">${esc(v.caption || "")}</div></div></div>`
};
const visHTML = vis => typeof vis === "string" ? ((window.BUILTIN_VIS || {})[vis] ? window.BUILTIN_VIS[vis]() : "") : vis && GV[vis.type] ? GV[vis.type](vis) : "";
