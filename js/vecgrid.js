/* شبكة بيانية تفاعلية لرسم المحصلة: المتجهان مرسومان، والطالب يسحب متجه المحصلة (بالإصبع أو القلم أو الفأرة)
   إلى مكانه الصحيح بطريقة متوازي الأضلاع أو المثلث، ثم يتحقق من رسمه. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e };
  const C = { a: "#1565C0", b: "#2E7D32", r: "#C62828", ok: "#15803D", f: "#7C3AED" };
  const fmt = (p) => "\u2066(" + p[0] + ", " + p[1] + ")\u2069";
  const eq = (p, q) => p[0] === q[0] && p[1] === q[1];

  function build(box) {
    let D; try { D = JSON.parse(box.dataset.v) } catch (e) { return }
    box.classList.add("on");
    const a = D.a, b = D.b, op = D.op || 1, na = D.na || "u", nb = D.nb || "v";
    const w = op > 0 ? b : [-b[0], -b[1]], r = [a[0] + w[0], a[1] + w[1]];
    const sg = op > 0 ? "+" : "−", rname = na + sg + nb;
    /* حدود الشبكة: مربّعة وتتسع للمتجهات والمحصلة مع هامش للسحب */
    const P = [[0, 0], a, b, w, r];
    let x0 = Math.min(...P.map(p => p[0])) - 2, x1 = Math.max(...P.map(p => p[0])) + 2, y0 = Math.min(...P.map(p => p[1])) - 2, y1 = Math.max(...P.map(p => p[1])) + 2;
    let span = Math.max(x1 - x0, y1 - y0, 10);
    const px = span - (x1 - x0), py = span - (y1 - y0); x0 -= Math.floor(px / 2); x1 = x0 + span; y0 -= Math.floor(py / 2); y1 = y0 + span;
    const step = span > 16 ? 4 : 2;

    box.innerHTML = `<div class="vg-head"><span class="vg-dot" style="background:${C.r}"></span> اسحب طرفي المتجه الأحمر <b dir="ltr">${rname}</b> (أو اسحبه من منتصفه لتحريكه كاملاً)</div>
      <div class="vg-svg"></div>
      <div class="vg-pos" dir="ltr"></div>
      <div class="vg-btns"><button type="button" class="btn ok vg-check">✔ تحقّق من رسمي</button><button type="button" class="btn vg-copy">➕ نسخة من <span dir="ltr">${op > 0 ? nb : "−" + nb}</span> (للمثلث)</button><button type="button" class="btn ghost vg-reset">↺ إعادة</button></div>
      <div class="vg-btns vg-btns2">${op < 0 ? `<button type="button" class="btn vg-flip">↻ اقلب <span dir="ltr">${nb}</span> إلى <span dir="ltr">−${nb}</span></button>` : ""}<button type="button" class="btn vg-steps">👁️ شاهد الطريقة خطوة بخطوة</button></div>
      <div class="vg-cap" hidden></div>
      <div class="vg-msg" hidden></div>`;
    const m = 0.7, svg = el("svg", { direction: "ltr", viewBox: `${x0 - m} ${-(y1 + m)} ${span + 2 * m} ${span + 2 * m}`, class: "vg", role: "img", "aria-label": "شبكة بيانية لرسم المحصلة" });
    box.querySelector(".vg-svg").appendChild(svg);
    const uid = "vg" + Math.random().toString(36).slice(2, 7), defs = el("defs", {}, svg);
    for (const [k, col] of Object.entries({ a: C.a, b: C.b, r: C.r, k: "#111", ok: C.ok, f: C.f })) {
      const mk = el("marker", { id: uid + k, markerUnits: "userSpaceOnUse", markerWidth: .5, markerHeight: .5, refX: .46, refY: .25, orient: "auto", viewBox: "0 0 .5 .5" }, defs);
      el("path", { d: "M0,0L.5,.25L0,.5z", fill: col }, mk);
    }
    const G = el("g", {}, svg);
    for (let x = x0; x <= x1; x++) el("line", { x1: x, y1: -y0, x2: x, y2: -y1, stroke: x % 5 ? "#E5E7EB" : "#CBD5E1", "stroke-width": .03 }, G);
    for (let y = y0; y <= y1; y++) el("line", { x1: x0, y1: -y, x2: x1, y2: -y, stroke: y % 5 ? "#E5E7EB" : "#CBD5E1", "stroke-width": .03 }, G);
    el("line", { x1: x0, y1: 0, x2: x1 + .45, y2: 0, stroke: "#111", "stroke-width": .05, "marker-end": `url(#${uid}k)` }, G);
    el("line", { x1: 0, y1: -y0, x2: 0, y2: -(y1 + .45), stroke: "#111", "stroke-width": .05, "marker-end": `url(#${uid}k)` }, G);
    const txt = (x, y, s, at) => { const t = el("text", Object.assign({ x, y, "font-size": .42, "font-family": "Times New Roman", fill: "#374151" }, at || {}), G); t.textContent = s; return t };
    for (let x = x0 + 1; x < x1; x++) if (x && x % step === 0) txt(x, .55, x, { "text-anchor": "middle" });
    for (let y = y0 + 1; y < y1; y++) if (y && y % step === 0) txt(-.15, -y + .14, y, { "text-anchor": "end" });
    txt(x1 - .1, -.25, "x", { "font-style": "italic", "font-size": .5 }); txt(.15, -(y1 - .25), "y", { "font-style": "italic", "font-size": .5 });
    const arrow = (p, q, col, k, sw, da, par) => el("line", Object.assign({ x1: p[0], y1: -p[1], x2: q[0], y2: -q[1], stroke: col, "stroke-width": sw || .09, "stroke-linecap": "round", "marker-end": `url(#${uid}${k})` }, da ? { "stroke-dasharray": da } : {}), par || G);
    const name = (p, s, col) => { const L = Math.hypot(p[0], p[1]) || 1, cr = p[0] * r[1] - p[1] * r[0], sd = cr > 0 ? 1 : -1, nx = p[1] / L, ny = -p[0] / L;
      const t = txt(p[0] * .55 + sd * nx * .55, -(p[1] * .55 + sd * ny * .55) + .17, s, { "text-anchor": "middle", "font-weight": "bold", "font-style": "italic", "font-size": .55, fill: col }); return t };
    arrow([0, 0], a, C.a, "a"); arrow([0, 0], b, C.b, "b");
    name(a, na, C.a); name(b, nb, C.b);
    /* طبقة الحل (تظهر بعد التحقق الصحيح) */
    const S = el("g", { opacity: 0, class: "vg-sol" }, svg);
    const dsh = (p, q) => el("line", { x1: p[0], y1: -p[1], x2: q[0], y2: -q[1], stroke: "#6B7280", "stroke-width": .05, "stroke-dasharray": ".22 .16" }, S);
    dsh(a, r); dsh(w, r); if (op < 0) arrow([0, 0], w, C.b, "b", .07, ".25 .18", S);

    /* النسخة القابلة للسحب من v (أو −v) لطريقة المثلث */
    const CP = el("g", { class: "vg-cp", style: "display:none;cursor:move" }, svg);
    const cpLine = arrow([0, 0], w, C.b, "b", .08, ".25 .16", CP), cpHit = el("line", { x1: 0, y1: 0, x2: 0, y2: 0, stroke: "transparent", "stroke-width": .9, "stroke-linecap": "round" }, CP);
    const cpLab = el("text", { "font-size": .5, "font-weight": "bold", "font-style": "italic", "font-family": "Times New Roman", fill: C.b, "text-anchor": "middle" }, CP); cpLab.textContent = op > 0 ? nb : "−" + nb;

    /* المحصلة القابلة للسحب */
    const RG = el("g", { class: "vg-r" }, svg);
    const rLine = arrow([0, 0], [1, 1], C.r, "r", .12, null, RG);
    const rHit = el("line", { stroke: "transparent", "stroke-width": .9, "stroke-linecap": "round", style: "cursor:move" }, RG);
    const tailC = el("circle", { r: .2, fill: "#fff", stroke: C.r, "stroke-width": .07 }, RG), headC = el("circle", { r: .2, fill: C.r }, RG);
    const tailH = el("circle", { r: .62, fill: "transparent", style: "cursor:grab" }, RG), headH = el("circle", { r: .62, fill: "transparent", style: "cursor:grab" }, RG);
    const rLab = el("text", { "font-size": .48, "font-weight": "bold", "font-family": "Times New Roman", fill: C.r, "text-anchor": "middle" }, RG); rLab.textContent = rname;

    /* موضع البداية: أبعد مكان عن المتجهين والمحصلة الصحيحة حتى لا يكشف الحل */
    const keys = []; for (const v of [a, b, w, r]) for (let k = 0; k <= 8; k++) keys.push([v[0] * k / 8, v[1] * k / 8]);
    keys.push(a.map((x, i) => x + (r[i] - a[i]) / 2), w.map((x, i) => x + (r[i] - w[i]) / 2));
    let best = null, bs = -1;
    for (let tx = x0 + 1; tx <= x1 - 1; tx++) for (let ty = y0 + 1; ty <= y1 - 1; ty++) {
      const hx = tx + 2, hy = ty + 1; if (hx > x1 - 1 || hy > y1 - 1) continue;
      let sc = 1e9; for (const q of keys) for (const f of [0, .5, 1]) sc = Math.min(sc, Math.hypot(tx + 2 * f - q[0], ty + f - q[1]));
      if (sc > bs) { bs = sc; best = [tx, ty] }
    }
    const far = best || [x0 + 1, y0 + 1];
    const init = () => ({ t: far.slice(), h: [far[0] + 2, far[1] + 1], c: [0, 0], cpOn: false });
    let st = init(), done = false;
    const clamp = p => [Math.max(x0, Math.min(x1, p[0])), Math.max(y0, Math.min(y1, p[1]))];
    const draw = () => {
      const t = st.t, h = st.h;
      for (const [e, p, q] of [[rLine, t, h], [rHit, t, h]]) { e.setAttribute("x1", p[0]); e.setAttribute("y1", -p[1]); e.setAttribute("x2", q[0]); e.setAttribute("y2", -q[1]) }
      tailC.setAttribute("cx", t[0]); tailC.setAttribute("cy", -t[1]); tailH.setAttribute("cx", t[0]); tailH.setAttribute("cy", -t[1]);
      headC.setAttribute("cx", h[0]); headC.setAttribute("cy", -h[1]); headH.setAttribute("cx", h[0]); headH.setAttribute("cy", -h[1]);
      const L = Math.hypot(h[0] - t[0], h[1] - t[1]) || 1, nx = -(h[1] - t[1]) / L, ny = (h[0] - t[0]) / L, sd = (h[0] - t[0]) >= 0 ? 1 : -1;
      rLab.setAttribute("x", (t[0] + h[0]) / 2 + nx * .5 * sd); rLab.setAttribute("y", -((t[1] + h[1]) / 2 + ny * .5 * sd) + .16);
      const c = st.c, ce = [c[0] + w[0], c[1] + w[1]];
      for (const e of [cpLine, cpHit]) { e.setAttribute("x1", c[0]); e.setAttribute("y1", -c[1]); e.setAttribute("x2", ce[0]); e.setAttribute("y2", -ce[1]) }
      cpLab.setAttribute("x", c[0] + w[0] * .5 + .45); cpLab.setAttribute("y", -(c[1] + w[1] * .5) + .17);
      CP.style.display = st.cpOn ? "" : "none";
      box.querySelector(".vg-pos").innerHTML = `<span style="color:${C.r}">${rname}</span>: from ${fmt(t)} to ${fmt(h)}`;
    };
    /* السحب: Pointer Events تعمل مع الإصبع والقلم الإلكتروني والفأرة */
    const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, -q.y] };
    let drag = null;
    const start = (kind) => e => {
      if (done && kind !== "c") return;
      e.preventDefault(); e.stopPropagation();
      const p = pt(e); drag = { kind, p0: p, t0: st.t.slice(), h0: st.h.slice(), c0: st.c.slice(), id: e.pointerId };
      try { svg.setPointerCapture(e.pointerId) } catch (x) {}
      box.querySelector(".vg-msg").hidden = true; svg.classList.add("dragging");
    };
    tailH.addEventListener("pointerdown", start("t")); headH.addEventListener("pointerdown", start("h")); rHit.addEventListener("pointerdown", start("m"));
    cpHit.addEventListener("pointerdown", start("c")); cpLine.addEventListener("pointerdown", start("c"));
    svg.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.id) return; e.preventDefault();
      const p = pt(e), dx = Math.round(p[0] - drag.p0[0]), dy = Math.round(p[1] - drag.p0[1]);
      if (drag.kind === "t") { const n = clamp([Math.round(p[0]), Math.round(p[1])]); if (!eq(n, st.h)) st.t = n }
      else if (drag.kind === "h") { const n = clamp([Math.round(p[0]), Math.round(p[1])]); if (!eq(n, st.t)) st.h = n }
      else if (drag.kind === "m") { const t = clamp([drag.t0[0] + dx, drag.t0[1] + dy]), h = clamp([drag.h0[0] + dx, drag.h0[1] + dy]); if (h[0] - t[0] === drag.h0[0] - drag.t0[0] && h[1] - t[1] === drag.h0[1] - drag.t0[1]) { st.t = t; st.h = h } }
      else { const c = clamp([drag.c0[0] + dx, drag.c0[1] + dy]), ce = clamp([c[0] + w[0], c[1] + w[1]]); if (ce[0] - c[0] === w[0] && ce[1] - c[1] === w[1]) st.c = c }
      draw();
    });
    const end = e => { if (drag && e.pointerId === drag.id) { drag = null; svg.classList.remove("dragging") } };
    svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);

    const msg = (html, ok) => { const d = box.querySelector(".vg-msg"); d.innerHTML = html; d.className = "vg-msg " + (ok ? "ok" : "no"); d.hidden = false };
    box.querySelector(".vg-check").onclick = () => {
      const t = st.t, h = st.h;
      const par = eq(t, [0, 0]) && eq(h, r), tri = op < 0 && eq(t, b) && eq(h, a);
      if (par || tri) {
        done = true; S.setAttribute("opacity", 1); RG.classList.add("ok"); box.querySelector(".vg-svg").classList.add("ok");
        msg(par ? `✔ أحسنت! المحصلة <b dir="ltr">${rname}</b> تبدأ من نقطة الأصل وتنتهي عند <b dir="ltr">${fmt(r)}</b> — قطر متوازي الأضلاع${op < 0 ? ` المرسوم على <span dir="ltr">${na}</span> و<span dir="ltr">−${nb}</span>` : ""}.`
          : `✔ أحسنت! (طريقة المثلث) المتجه من رأس <span dir="ltr">${nb}</span> إلى رأس <span dir="ltr">${na}</span> يمثّل <b dir="ltr">${rname}</b> ويكافئ المتجه من الأصل إلى <b dir="ltr">${fmt(r)}</b>.`, true);
        return;
      }
      const dv = [h[0] - t[0], h[1] - t[1]];
      if (eq(dv, r)) msg(`طول المحصلة واتجاهها صحيحان ✓ لكن ابدأها من نقطة الأصل (ذيل <span dir="ltr">${na}</span> و<span dir="ltr">${nb}</span>)${op < 0 ? `، أو من رأس <span dir="ltr">${nb}</span> إلى رأس <span dir="ltr">${na}</span>` : ""}.`, false);
      else if (eq(t, [0, 0])) msg(`البداية صحيحة ✓ لكن رأس المحصلة ليس في مكانه. ${op > 0 ? `أكمل متوازي الأضلاع على <span dir="ltr">${na}</span> و<span dir="ltr">${nb}</span>، أو انقل نسخة من <span dir="ltr">${nb}</span> إلى رأس <span dir="ltr">${na}</span>.` : `ارسم <span dir="ltr">−${nb}</span> (عكس اتجاه <span dir="ltr">${nb}</span>) ثم أكمل متوازي الأضلاع مع <span dir="ltr">${na}</span>.`}`, false);
      else msg(`ابدأ المحصلة من نقطة الأصل — من ذيل المتجهين — ثم حدّد رأسها${op > 0 ? "" : `، أو ارسمها من رأس <span dir="ltr">${nb}</span> إلى رأس <span dir="ltr">${na}</span>`}.`, false);
    };
    box.querySelector(".vg-copy").onclick = () => { st.cpOn = !st.cpOn; draw() };
    box.querySelector(".vg-reset").onclick = () => {
      st = init(); done = false; S.setAttribute("opacity", 0); RG.classList.remove("ok"); box.querySelector(".vg-svg").classList.remove("ok");
      box.querySelector(".vg-msg").hidden = true; draw();
    };
    draw();

    /* ===== (4) قلب v إلى −v بحركة دوران حول الأصل ===== */
    const FL = el("g", { class: "vg-fl", style: "display:none" }, svg);
    const flLine = arrow([0, 0], b, C.f, "f", .1, null, FL);
    const flLab = el("text", { "font-size": .55, "font-weight": "bold", "font-style": "italic", "font-family": "Times New Roman", fill: C.f, "text-anchor": "middle" }, FL);
    let flOn = false, flAnim = 0;
    const flSet = th => { const c = Math.cos(th), s2 = Math.sin(th), e = [b[0] * c - b[1] * s2, b[0] * s2 + b[1] * c];
      flLine.setAttribute("x2", e[0]); flLine.setAttribute("y2", -e[1]); const L = Math.hypot(e[0], e[1]) || 1;
      flLab.setAttribute("x", e[0] * .6 - e[1] / L * .55); flLab.setAttribute("y", -(e[1] * .6 + e[0] / L * .55) + .18); flLab.textContent = th > 3 ? "−" + nb : nb };
    const flip = (on, cb) => { flOn = on; cancelAnimationFrame(flAnim); FL.style.display = ""; const t0 = performance.now(), from = on ? 0 : Math.PI, to = on ? Math.PI : 0;
      const tick = now => { const k = Math.min(1, (now - t0) / 900), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; flSet(from + (to - from) * e);
        if (k < 1) flAnim = requestAnimationFrame(tick); else { if (!on) FL.style.display = "none"; if (cb) cb() } }; flAnim = requestAnimationFrame(tick) };
    const fb = box.querySelector(".vg-flip"); if (fb) fb.onclick = () => { flip(!flOn); fb.classList.toggle("on", flOn) };

    /* ===== (1) الطريقة خطوة بخطوة ===== */
    const SG = el("g", { class: "vg-stp", style: "display:none" }, svg);
    const sMove = arrow([0, 0], w, op > 0 ? C.b : C.f, op > 0 ? "b" : "f", .1, ".28 .14", SG);
    const sRes = arrow([0, 0], [0, 0], C.ok, "ok", .14, null, SG);
    const sX = el("line", { stroke: "#9333EA", "stroke-width": .07, "stroke-dasharray": ".2 .12" }, SG), sY = el("line", { stroke: "#9333EA", "stroke-width": .07, "stroke-dasharray": ".2 .12" }, SG);
    const cap = box.querySelector(".vg-cap"), sb = box.querySelector(".vg-steps");
    let stp = -1, sAnim = 0;
    const ln = (e, p, q) => { e.setAttribute("x1", p[0]); e.setAttribute("y1", -p[1]); e.setAttribute("x2", q[0]); e.setAttribute("y2", -q[1]) };
    const anim = (ms, f) => { cancelAnimationFrame(sAnim); const t0 = performance.now(); const tick = now => { const k = Math.min(1, (now - t0) / ms); f(k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); if (k < 1) sAnim = requestAnimationFrame(tick) }; sAnim = requestAnimationFrame(tick) };
    const wn = op > 0 ? nb : "−" + nb, V = s3 => `<span dir="ltr">\u2066${s3}\u2069</span>`;
    const STEPS = [
      () => { RG.style.display = "none"; CP.style.display = "none"; SG.style.display = ""; sMove.style.display = "none"; sRes.style.display = "none"; sX.style.display = sY.style.display = "none";
        return `① المتجهان ${V(na)} و${V(nb)} يبدآن من نقطة الأصل.` },
      ...(op < 0 ? [() => { flip(true); return `② الطرح جمع مع المعاكس: ${V(na + " − " + nb + " = " + na + " + (−" + nb + ")")}. نقلب ${V(nb)} فيصبح ${V("−" + nb)} = ${V(fmt(w))}.` }] : []),
      () => { sMove.style.display = ""; anim(900, k => ln(sMove, [a[0] * k, a[1] * k], [a[0] * k + w[0], a[1] * k + w[1]])); return `${op < 0 ? "③" : "②"} طريقة المثلث: ننقل ${V(wn)} (دون تغيير طوله أو اتجاهه) ليبدأ ذيله من رأس ${V(na)} ${V(fmt(a))}.` },
      () => { sRes.style.display = ""; anim(800, k => ln(sRes, [0, 0], [r[0] * k, r[1] * k])); return `${op < 0 ? "④" : "③"} المحصلة ${V(rname)} تبدأ من نقطة الأصل وتنتهي عند رأس ${V(wn)} المنقول، أي عند ${V(fmt(r))}.` },
      () => { sX.style.display = sY.style.display = ""; ln(sX, [0, 0], [r[0], 0]); ln(sY, [r[0], 0], r);
        const tm = x => x < 0 ? "(−" + -x + ")" : "" + x, nm = x => x < 0 ? "−" + -x : "" + x, o2 = op > 0 ? " + " : " − ";
        return `${op < 0 ? "⑤" : "④"} جبرياً: ${V(rname + " = ⟨" + nm(a[0]) + o2 + tm(b[0]) + ", " + nm(a[1]) + o2 + tm(b[1]) + "⟩ = ⟨" + nm(r[0]) + ", " + nm(r[1]) + "⟩")}` }
    ];
    const stEnd = () => { stp = -1; cancelAnimationFrame(sAnim); SG.style.display = "none"; RG.style.display = ""; if (flOn && !(fb && fb.classList.contains("on"))) flip(false); cap.hidden = true; sb.innerHTML = "👁️ شاهد الطريقة خطوة بخطوة"; draw() };
    sb.onclick = () => { if (stp >= STEPS.length - 1) return stEnd(); stp++; cap.innerHTML = STEPS[stp](); cap.hidden = false;
      sb.innerHTML = stp >= STEPS.length - 1 ? "✕ إنهاء العرض" : "التالي ‹ (" + (stp + 1) + "/" + STEPS.length + ")" };

    /* ===== (5) وضع الاختبار: اضغط النقطة التي ينتهي عندها رأس المحصلة ===== */
    if (D.test) {
      const key = JSON.stringify([a, b, op]), A0 = IMZ_VEC.ans;
      RG.style.display = "none"; box.querySelectorAll(".vg-btns").forEach(x => x.style.display = "none");
      const TG = el("g", {}, svg), tl = arrow([0, 0], [0, 0], C.r, "r", .12, ".3 .14", TG), dot = el("circle", { r: .26, fill: C.r }, TG);
      const okG = el("g", { style: "display:none" }, svg); arrow([0, 0], r, C.ok, "ok", .12, null, okG);
      const put = p => { TG.style.display = p ? "" : "none"; if (!p) return; ln(tl, [0, 0], p); dot.setAttribute("cx", p[0]); dot.setAttribute("cy", -p[1]);
        box.querySelector(".vg-pos").innerHTML = `<span style="color:${C.r}">${rname}</span>: (0, 0) → ${fmt(p)}` };
      box.querySelector(".vg-head").innerHTML = `<span class="vg-dot" style="background:${C.r}"></span> اضغط على النقطة التي ينتهي عندها رأس المحصلة <b dir="ltr">${rname}</b> (المحصلة تبدأ من نقطة الأصل)`;
      put(A0[key]);
      if (D.done) { okG.style.display = ""; const my = A0[key], good = my && eq(my, r);
        msg(good ? `✔ رسمك صحيح: رأس المحصلة عند <b dir="ltr">${fmt(r)}</b>.` : `${my ? "✖ رأس المحصلة الصحيح" : "لم تحدّد النقطة. رأس المحصلة"} عند <b dir="ltr">${fmt(r)}</b> (السهم الأخضر).`, good) }
      else svg.addEventListener("pointerdown", e => { const q = pt(e), p = clamp([Math.round(q[0]), Math.round(q[1])]); if (eq(p, [0, 0])) return; A0[key] = p; put(p) });
    }
  }
  /* نسخة ثابتة للطباعة: المتجهان على شبكة بمحاور مرقّمة، ومكان فارغ يرسم عليه الطالب المحصلة بالقلم */
  function staticSvg(D) {
    const a = D.a, b = D.b, op = D.op || 1, na = D.na || "u", nb = D.nb || "v";
    const w = op > 0 ? b : [-b[0], -b[1]], r = [a[0] + w[0], a[1] + w[1]];
    const Pt = [[0, 0], a, b, w, r];
    let x0 = Math.min(...Pt.map(p => p[0])) - 2, x1 = Math.max(...Pt.map(p => p[0])) + 2, y0 = Math.min(...Pt.map(p => p[1])) - 2, y1 = Math.max(...Pt.map(p => p[1])) + 2;
    let span = Math.max(x1 - x0, y1 - y0, 10);
    const px = span - (x1 - x0), py = span - (y1 - y0); x0 -= Math.floor(px / 2); x1 = x0 + span; y0 -= Math.floor(py / 2); y1 = y0 + span;
    const step = span > 16 ? 4 : 2, m = 0.8, uid = "vs" + Math.random().toString(36).slice(2, 7);
    let g = `<svg class="vgs" direction="ltr" xmlns="http://www.w3.org/2000/svg" viewBox="${x0 - m} ${-(y1 + m)} ${span + 2 * m} ${span + 2 * m}" role="img" aria-label="شبكة بيانية عليها المتجهان ${na} و${nb}"><defs>`;
    for (const [k, col] of Object.entries({ a: C.a, b: C.b, k: "#111" })) g += `<marker id="${uid}${k}" markerUnits="userSpaceOnUse" markerWidth=".5" markerHeight=".5" refX=".46" refY=".25" orient="auto" viewBox="0 0 .5 .5"><path d="M0,0L.5,.25L0,.5z" fill="${col}"/></marker>`;
    g += `</defs>`;
    for (let x = x0; x <= x1; x++) g += `<line x1="${x}" y1="${-y0}" x2="${x}" y2="${-y1}" stroke="${x % 5 ? "#D7DEE8" : "#AAB6C6"}" stroke-width=".035"/>`;
    for (let y = y0; y <= y1; y++) g += `<line x1="${x0}" y1="${-y}" x2="${x1}" y2="${-y}" stroke="${y % 5 ? "#D7DEE8" : "#AAB6C6"}" stroke-width=".035"/>`;
    g += `<line x1="${x0}" y1="0" x2="${x1 + .45}" y2="0" stroke="#111" stroke-width=".06" marker-end="url(#${uid}k)"/><line x1="0" y1="${-y0}" x2="0" y2="${-(y1 + .45)}" stroke="#111" stroke-width=".06" marker-end="url(#${uid}k)"/>`;
    const tx = (x, y, s, at) => `<text x="${x}" y="${y}" font-size=".45" font-family="Times New Roman" fill="#374151" ${at || ""}>${s}</text>`;
    for (let x = x0 + 1; x < x1; x++) if (x && x % step === 0) g += tx(x, .6, x < 0 ? "\u2212" + -x : x, `text-anchor="middle"`);
    for (let y = y0 + 1; y < y1; y++) if (y && y % step === 0) g += tx(-.18, -y + .15, y < 0 ? "\u2212" + -y : y, `text-anchor="end"`);
    g += tx(x1 - .1, -.25, "x", `font-style="italic" font-size=".55"`) + tx(.15, -(y1 - .25), "y", `font-style="italic" font-size=".55"`);
    const vec = (p, col, k, s) => { const L = Math.hypot(p[0], p[1]) || 1, cr = p[0] * r[1] - p[1] * r[0], sd = cr > 0 ? 1 : -1, nx = p[1] / L, ny = -p[0] / L;
      return `<line x1="0" y1="0" x2="${p[0]}" y2="${-p[1]}" stroke="${col}" stroke-width=".12" stroke-linecap="round" marker-end="url(#${uid}${k})"/>` + tx(p[0] * .55 + sd * nx * .6, -(p[1] * .55 + sd * ny * .6) + .17, s, `text-anchor="middle" font-weight="bold" font-style="italic" font-size=".8" fill="${col}" stroke="#fff" stroke-width=".12" paint-order="stroke"`) };
    g += vec(a, C.a, "a", na) + vec(b, C.b, "b", nb);
    return g + `</svg>`;
  }
  const VRX = /<span class="vgrid" data-v='([^']*)'><\/span>/;
  window.IMZ_VEC = {
    ans: {},
    mount(root) { (root || document).querySelectorAll(".vgrid[data-v]:not(.on)").forEach(build) },
    has: html => VRX.test(html || ""),
    /* للطباعة: شكل ثابت + صياغة تناسب الورق */
    print(html) { const m = (html || "").match(VRX); if (!m) return html; let D; try { D = JSON.parse(m[1]) } catch (e) { return html }
      return html.replace(/:\s*اسحب المتجه الأحمر (\\\(.*?\\\)) إلى مكانه الصحيح بطريقة متوازي الأضلاع أو المثلث\./, " على الشبكة المرسومة بطريقة متوازي الأضلاع أو المثلث.")
        .replace(m[0], `<div class="vgsw">${staticSvg(D)}</div>`) },
    /* للاختبار الإلكتروني: الشبكة التفاعلية بلا زر «تحقّق» */
    test(html, done) { const m = (html || "").match(VRX); if (!m) return html; let D; try { D = JSON.parse(m[1]) } catch (e) { return html } D.test = 1; if (done) D.done = 1;
      return html.replace(m[0], `<span class="vgrid" data-v='${JSON.stringify(D)}'></span>`) }
  };
})();
