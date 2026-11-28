/* رسم المنحنيات على شبكة مربعات واضحة مع تظليل المساحات بالتتابع.
   الخطوة في الحل:  %GRAPH{...}        في نص السؤال: <div class="gq" data-g="{...}"></div>
   المواصفات: {x:[x0,x1], y:[y0,y1], sx, sy, xpi, f:[{e:"x*x-4", c:"#1d4ed8", t:"y = x² − 4", d:[a,b]}],
               sh:[{f:0, g:1?, a, b, c:"b"|"r"|"g"}], p:[[x,y,"(2, 0)"]], v:[x...] }  */
(function () {
"use strict";
const T = { curve: 1.0, pt: .35, sh: .85 };
/* نفس ألوان رسوم الملزمة المطوّرة */
const COL = { b: ["#1565C0", ".18"], r: ["#C62828", ".18"], g: ["#2E7D32", ".18"], v: ["#6A1B9A", ".18"] };
const FN = {}; const fn = e => FN[e] || (FN[e] = new Function("x", "const {sin,cos,tan,exp,log,sqrt,abs,PI,E,pow}=Math;const ln=log,sec=t=>1/cos(t);return (" + e + ")"));
const dur = t => { try { const g = JSON.parse(t.slice(6)); return (g.f || []).length * T.curve + (g.p || []).length * T.pt + (g.sh || []).length * T.sh + .25 } catch (e) { return .35 } };
const piLab = v => { const r = v / Math.PI, k = Math.round(r * 12); if (Math.abs(r * 12 - k) > 1e-6) return +v.toFixed(2) + "";
  const g = (a, b) => b ? g(b, a % b) : Math.abs(a), d = g(k, 12), n = k / d, m = 12 / d;
  if (n === 0) return "0"; const s = (n < 0 ? "−" : "") + (Math.abs(n) === 1 ? "" : Math.abs(n)) + "π"; return m === 1 ? s : s + "/" + m };
const num = v => { const r = Math.round(v * 100) / 100; return (r < 0 ? "−" : "") + Math.abs(r) };
let uid = 0;
function svg(g, base, anim) {
  const [x0, x1] = g.x, [y0, y1] = g.y, sx = g.sx || 1, sy = g.sy || 1;
  const nx = Math.round((x1 - x0) / sx), ny = Math.round((y1 - y0) / sy);
  const cell = Math.max(18, Math.min(46, 560 / nx, 420 / ny)), PL = 38, PB = 28, PT = 18, PR = 24;
  const W = nx * cell, H = ny * cell, X = x => PL + (x - x0) / sx * cell, Y = y => PT + (y1 - y) / sy * cell;
  const id = "g" + (++uid), dl = d => anim ? ` style="animation-delay:${d.toFixed(2)}s"` : "";
  let h = `<svg class="gsvg ${anim ? "anim" : ""}" viewBox="0 0 ${PL + W + PR} ${PT + H + PB}" width="${PL + W + PR}" direction="ltr" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${id}c"><rect x="${PL}" y="${PT}" width="${W}" height="${H}"/></clipPath></defs>`;
  /* الشبكة */
  const every = cell < 16 ? 2 : 1;
  for (let i = 0; i <= nx; i++) h += `<line class="gl" x1="${PL + i * cell}" y1="${PT}" x2="${PL + i * cell}" y2="${PT + H}"/>`;
  for (let j = 0; j <= ny; j++) h += `<line class="gl" x1="${PL}" y1="${PT + j * cell}" x2="${PL + W}" y2="${PT + j * cell}"/>`;
  const ax = y0 <= 0 && y1 >= 0 ? Y(0) : PT + H, ay = x0 <= 0 && x1 >= 0 ? X(0) : PL;
  h += `<line class="gax" x1="${PL}" y1="${ax}" x2="${PL + W + 6}" y2="${ax}"/><path class="gar" d="M${PL + W + 12} ${ax}l-9 -4.5v9z"/><line class="gax" x1="${ay}" y1="${PT + H}" x2="${ay}" y2="${PT - 4}"/><path class="gar" d="M${ay} ${PT - 10}l-4.5 9h9z"/>`;
  h += `<text class="gaxl" x="${PL + W + 4}" y="${ax - 8}">x</text><text class="gaxl" x="${ay + 8}" y="${PT - 1}">y</text>`;
  for (let i = 0; i <= nx; i++) { const v = x0 + i * sx; if (Math.abs(v) < 1e-9 || i % every) continue; h += `<line class="gtk" x1="${X(v)}" y1="${ax - 3.5}" x2="${X(v)}" y2="${ax + 3.5}"/><text class="gnx" x="${X(v)}" y="${ax + 16}">${g.xpi ? piLab(v) : num(v)}</text>` }
  for (let j = 0; j <= ny; j++) { const v = y0 + j * sy; if (Math.abs(v) < 1e-9 || j % every) continue; h += `<line class="gtk" x1="${ay - 3.5}" y1="${Y(v)}" x2="${ay + 3.5}" y2="${Y(v)}"/><text class="gny" x="${ay - 6}" y="${Y(v) + 5}">${num(v)}</text>` }
  h += `<text class="gnx" x="${ay - 7}" y="${ax + 15}">0</text>`;
  let k = base;
  /* التظليل (يُرسم تحت المنحنيات) */
  const sh = (g.sh || []).map((s, i) => {
    const f = fn(g.f[s.f].e), gg = s.g != null ? fn(g.f[s.g].e) : () => 0, N = 80; let pts = [];
    const fin = v => isFinite(v) ? Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), v)) : 0;
    for (let q = 0; q <= N; q++) { const x = s.a + (s.b - s.a) * q / N; pts.push([X(x), Y(fin(f(x)))]) }
    for (let q = N; q >= 0; q--) { const x = s.a + (s.b - s.a) * q / N; pts.push([X(x), Y(fin(gg(x)))]) }
    const c = COL[s.c || "b"];
    return { d: "M" + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") + "Z", c, a: s.a, b: s.b };
  });
  const tC = base + (g.f || []).length * T.curve + (g.p || []).length * T.pt;
  sh.forEach((s, i) => { const t0 = tC + i * T.sh, cx = X(s.a), cw = X(s.b) - X(s.a);
    h += `<clipPath id="${id}s${i}"><rect class="gsw" x="${cx}" y="${PT}" width="${cw}" height="${H}"${anim ? ` style="transform-origin:${cx}px 0;animation-delay:${t0.toFixed(2)}s"` : ""}/></clipPath>`;
    h += `<g clip-path="url(#${id}c)"><path class="gsh" d="${s.d}" fill="${s.c[0]}" fill-opacity="${s.c[1]}" clip-path="url(#${id}s${i})"/></g>` });
  /* أسماء المناطق A وB ... */
  (g.tl || []).forEach(t => h += `<text class="gtl" x="${X(t[0])}" y="${Y(t[1]) + 7}"${dl(tC + sh.length * T.sh)}>${t[2]}</text>`);
  /* خطوط رأسية مساعدة */
  (g.v || []).forEach(v => h += `<line class="gvl" x1="${X(v)}" y1="${PT}" x2="${X(v)}" y2="${PT + H}"/>`);
  /* المنحنيات */
  (g.f || []).forEach((f, i) => {
    const F = fn(f.e), [a, b] = f.d || [x0, x1], N = 360; let d = "", pen = false, last = null;
    for (let q = 0; q <= N; q++) { const x = a + (b - a) * q / N; let y; try { y = F(x) } catch (e) { y = NaN }
      if (!isFinite(y) || y > y1 + (y1 - y0) * 3 || y < y0 - (y1 - y0) * 3) { pen = false; continue }
      d += (pen ? "L" : "M") + X(x).toFixed(1) + "," + Y(y).toFixed(1); pen = true; last = [x, y] }
    const c = f.c || ["#1565C0", "#C62828", "#2E7D32", "#6A1B9A"][i % 4];
    h += f.ds ? `<g clip-path="url(#${id}c)"><path class="gds" d="${d}" stroke="${c}"/></g>` : `<g clip-path="url(#${id}c)"><path class="gcv" d="${d}" stroke="${c}" pathLength="1"${dl(k)}/></g>`;
    if (f.t) { const lx = f.tx != null ? f.tx : (a + (b - a) * .82), ly = F(lx), yy = Math.min(PT + H - 6, Math.max(PT + 12, Y(ly) - 8));
      const xx = X(lx), anc = xx > PL + W * .6 ? "end" : xx < PL + W * .25 ? "start" : "middle";
      h += `<text class="gfl" x="${Math.min(PL + W - 4, Math.max(PL + 4, xx + (anc === "end" ? -6 : anc === "start" ? 6 : 0)))}" y="${yy}" text-anchor="${anc}" fill="${c}"${dl(k + T.curve * .7)}>${f.t}</text>` }
    k += T.curve });
  (g.p || []).forEach(p => { h += `<g class="gpt"${dl(k)}><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.6"/>${p[2] ? `<text x="${X(p[0]) + 6}" y="${Y(p[1]) - 7}">${p[2]}</text>` : ""}</g>`; k += T.pt });
  return h + "</svg>";
}
function html(t, base, anim) { const g = JSON.parse(t.slice(6)); return `<div class="gwrap">${svg(g, base || 0, anim !== false)}</div>` }
function mount(root) { (root || document).querySelectorAll(".gq[data-g]:not([data-done])").forEach(el => { try { el.innerHTML = svg(JSON.parse(el.dataset.g), 0, false); el.dataset.done = 1 } catch (e) { console.error(e) } }) }
window.IMZ_GRAPH = { html, mount, dur, svg };
})();
