/* التكامل بالأجزاء: رسم «الجدول» و«القانون» مع ظهور متتابع وأسهم متحركة.
   %TAB{u:[..], v:[..], s:['+','-',..]}   الجدول: عمود الاشتقاق ثم التكامل ثم الإشارات ثم الأسهم
   %LAW{u, dv, du, v}                       القانون: u و dv ثم du و v مع سهمين (u→v ثم v→du) */
(function () {
"use strict";
const T = { cell: .45, sign: .3, arrow: .45, law: .4 };
const dur = t => {
  if (t.startsWith("%TAB")) { const d = JSON.parse(t.slice(4)), n = d.u.length; return n * T.cell * 2 + n * T.sign + (n - 1) * T.arrow + .2 }
  if (t.startsWith("%LAW")) return 4 * T.law + 2 * T.arrow + .2;
  return .35;
};
const st = (d, anim) => anim ? ` style="animation-delay:${d.toFixed(2)}s"` : "";
function tab(d, base, anim) {
  const n = d.u.length; let k = base, h = "";
  const du = d.u.map((_, i) => k + i * T.cell); k += n * T.cell;
  const dv = d.v.map((_, i) => k + i * T.cell); k += n * T.cell;
  const ds = d.s.map((_, i) => k + i * T.sign); k += n * T.sign;
  h += `<div class="ih ihs"></div><div class="ih ihu">الاشتقاق</div><div class="ih ihv">التكامل</div>`;
  for (let i = 0; i < n; i++) h += `<div class="ig sg ${d.s[i] === "-" ? "neg" : "pos"}"${st(ds[i], anim)}>${d.s[i] === "-" ? "−" : "+"}</div><div class="ig cu" data-r="${i}"${st(du[i], anim)}>\\(${d.u[i]}\\)</div><div class="ig cv" data-r="${i}"${st(dv[i], anim)}>\\(${d.v[i]}\\)</div>`;
  return `<div class="ibp ibp-tab ${anim ? "" : "noanim"}" dir="ltr" data-a0="${k.toFixed(2)}"><div class="ibp-grid">${h}</div><svg class="ibp-svg" aria-hidden="true"></svg></div>`;
}
function law(d, base, anim) {
  const t = i => base + i * T.law;
  return `<div class="ibp ibp-law ${anim ? "" : "noanim"}" dir="ltr" data-a0="${t(4).toFixed(2)}"><div class="ibp-lgrid">
    <div class="ig lu"${st(t(0), anim)}>\\(u=${d.u}\\)</div><div class="ig ldv"${st(t(1), anim)}>\\(dv=${d.dv}\\)</div>
    <div class="ig ldu"${st(t(2), anim)}>\\(du=${d.du}\\)</div><div class="ig lv"${st(t(3), anim)}>\\(v=${d.v}\\)</div>
  </div><svg class="ibp-svg" aria-hidden="true"></svg></div>`;
}
function html(t, base, anim) {
  if (t.startsWith("%TAB")) return tab(JSON.parse(t.slice(4)), base || 0, anim !== false);
  if (t.startsWith("%LAW")) return law(JSON.parse(t.slice(4)), base || 0, anim !== false);
  return null;
}
/* الأسهم: تُرسم بعد KaTeX لأنها تعتمد على مواضع الخلايا */
const NS = "http://www.w3.org/2000/svg";
function line(svg, x1, y1, x2, y2, delay, anim, cls) {
  const l = document.createElementNS(NS, "line");
  l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
  l.setAttribute("class", "ia " + (cls || "")); l.setAttribute("marker-end", "url(#iah)");
  const len = Math.hypot(x2 - x1, y2 - y1); l.style.strokeDasharray = len; l.style.strokeDashoffset = anim ? len : 0;
  if (anim) { l.style.opacity = 0; l.style.animation = `ibpDraw .4s ease-out ${Math.max(0, delay).toFixed(2)}s forwards` }
  svg.appendChild(l);
}
function arrows(root, force) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll(".ibp").forEach(box => {
    const svg = box.querySelector(".ibp-svg"); if (!svg) return;
    if (box.dataset.drawn && !force) return;
    const R = box.getBoundingClientRect(); if (!R.width) return;
    /* الحركة تبدأ مع ظهور الجدول؛ نطرح الوقت المنقضي منذ رسمه في الصفحة */
    if (!box.dataset.t0) box.dataset.t0 = String(performance.now());
    const anim = !box.classList.contains("noanim") && !box.dataset.drawn, el = (performance.now() - (+box.closest("[data-t0]").dataset.t0)) / 1000;
    svg.innerHTML = `<defs><marker id="iah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#2563EB"/></marker></defs>`;
    svg.setAttribute("width", R.width); svg.setAttribute("height", R.height);
    const rel = el => { const r = el.getBoundingClientRect(); return { l: r.left - R.left, r: r.right - R.left, t: r.top - R.top, b: r.bottom - R.top, cy: (r.top + r.bottom) / 2 - R.top, cx: (r.left + r.right) / 2 - R.left } };
    const a0 = +box.dataset.a0 || 0;
    if (box.classList.contains("ibp-tab")) {
      const U = [...box.querySelectorAll(".cu")], V = [...box.querySelectorAll(".cv")];
      for (let i = 0; i < U.length - 1; i++) {
        const uk = U[i].querySelector(".katex") || U[i], vk = V[i + 1].querySelector(".katex") || V[i + 1];
        const a = rel(uk), b = rel(vk);
        line(svg, a.r + 4, a.cy + 2, b.l - 6, b.cy - 2, a0 + i * T.arrow - el, anim);
      }
    } else {
      const u = rel(box.querySelector(".lu .katex") || box.querySelector(".lu")), v = rel(box.querySelector(".lv .katex") || box.querySelector(".lv")), du = rel(box.querySelector(".ldu .katex") || box.querySelector(".ldu"));
      line(svg, u.r + 4, u.b, v.l - 6, v.cy - 4, a0 - el, anim);
      line(svg, v.l - 6, v.cy + 6, du.r + 6, du.cy + 6, a0 + T.arrow - el, anim, "back");
    }
    box.dataset.drawn = "1";
  });
}
let rt = null;
window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => arrows(document.body, true), 150) });
document.addEventListener("toggle", e => { if (e.target && e.target.open) setTimeout(() => arrows(e.target, true), 30) }, true);
window.IMZ_IBP = { html, arrows, dur };
})();
