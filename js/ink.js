/* ============================================================
   لوح الكتابة بالقلم — الحصة التفاعلية
   الإحداثيات منطقية: العرض دائماً 1000 وحدة، والارتفاع h يزيد عند الحاجة.
   الخط: {c: لون, w: سُمك, p:[x,y,x,y,...]} — الخط المستقيم بنقطتين فقط.
   ============================================================ */
(function () {
  "use strict";
  const W = 1000;
  function Ink(host, opt) {
    opt = opt || {};
    const I = this;
    I.opt = opt; I.edit = opt.edit !== false; I.h = opt.h || 1300; I.bg = opt.bg || "grid";
    I.strokes = []; I.base = []; I.img = null; I.redo = []; I.tool = "pen"; I.color = opt.color || "#1d4ed8"; I.w = 6; /* سُمك واحد: الأكبر */
    I.penSeen = false; I.onchange = opt.onchange || null;
    host.innerHTML = ""; host.classList.add("ink-host");
    const wrap = document.createElement("div"); wrap.className = "ink-wrap";
    const cv = document.createElement("canvas"); cv.className = "ink-cv";
    wrap.appendChild(cv); host.appendChild(wrap);
    I.host = host; I.wrap = wrap; I.cv = cv; I.ctx = cv.getContext("2d");
    I.resize = () => {
      const r = wrap.getBoundingClientRect(), cw = Math.max(200, Math.round(r.width || host.clientWidth || 600)), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      I.k = cw / W; const ch = Math.round(I.h * I.k);
      cv.style.width = cw + "px"; cv.style.height = ch + "px"; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
      I.dpr = dpr; I.draw(); if (I.blocks) I._rb();
    };
    I._ro = window.ResizeObserver ? new ResizeObserver(() => { const w = Math.round(wrap.getBoundingClientRect().width); if (w && w !== I._lw) { I._lw = w; I.resize() } }) : null;
    if (I._ro) I._ro.observe(wrap); else window.addEventListener("resize", I.resize);
    if (I.edit) I._bind(); else { I.cv.style.touchAction = "pan-x pan-y pinch-zoom"; I.cv.style.cursor = "default" } /* العرض فقط: لا يمنع التمرير باللمس */
    I.resize();
  }
  const P = Ink.prototype;
  P.destroy = function () { if (this._ro) this._ro.disconnect() };
  P.load = function (strokes, h) { this.strokes = (strokes || []).slice(); if (h) this.h = Math.max(h, 400); this.redo = []; this.resize() };
  P.setBase = function (strokes, h) { this.base = strokes || []; if (h && h > this.h) this.h = h; this.resize() };
  P.setImage = function (src, cb) {
    const I = this; if (!src) { I.img = null; I.draw(); cb && cb(); return }
    const im = new Image(); im.onload = () => { I.img = im; const need = Math.ceil(W * im.naturalHeight / im.naturalWidth); if (need > I.h) I.h = need; I.resize(); cb && cb() }; im.src = src;
  };
  P.data = function () { const d = { h: this.h, s: this.strokes }; if (this.blocks && this.blocks.length) d.q = this.blocks.map(b => Object.assign({ id: b.id, y: b.y, hh: b.hh || 0 }, b.sz ? { sz: b.sz } : {}, b.src ? { src: b.src, ar: b.ar, iw: b.iw } : {})); return d };
  /* أسئلة مُدرجة داخل الصفحة: كتل نصية فوق اللوح في إحداثيات منطقية (العرض 1000) — يكتب المعلم حلّها تحتها */
  P.setBlocks = function (list, html, math) { this.blocks = list || []; if (html) this._bh = html; if (math) this._bm = math; this._rb() };
  P._rb = function () {
    const I = this; I.wrap.querySelectorAll(".ink-q").forEach(e => e.remove()); if (!I.blocks) return;
    let need = 0;
    I.blocks.forEach(b => { if (!b.src && !I._bh) return; const d = document.createElement("div"); d.dataset.id = b.id; d.style.top = (b.y * I.k) + "px"; d.style.transform = "scale(" + I.k + ")";
      if (b.src) { const w = b.iw || 760, h = Math.round(w / (b.ar || 1.5)); d.className = "ink-q ink-img"; d.style.width = w + "px"; d.innerHTML = `<img src="${b.src}" alt="" style="width:${w}px;height:${h}px">${I.edit ? `<button class="qx ink-ix" data-ix="${b.id}" title="احذف الصورة">✕</button><span class="ink-isz"><button data-iz="${b.id}" data-d="-1">−</button><button data-iz="${b.id}" data-d="1">+</button></span>` : ""}`; I.wrap.appendChild(d); b.hh = h }
      else { d.className = "ink-q sz" + (b.sz || 2); d.innerHTML = I._bh(b) || ""; I.wrap.appendChild(d); if (I._bm) I._bm(d); b.hh = d.offsetHeight }
      need = Math.max(need, b.y + b.hh + 60) });
    if (need > I.h && !I._grow) { I._grow = 1; I.h = need + 300; I.resize(); I._grow = 0 }
  };
  /* إدراج صورة (تُصغَّر وتُضغط) تحت آخر ما كُتب — يمكن الكتابة فوقها */
  P.addImage = function (file) {
    const I = this; if (!file || !/^image\//.test(file.type)) return;
    const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => {
      const mw = 1000, sc = Math.min(1, mw / im.width), c = document.createElement("canvas"); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      const src = c.toDataURL("image/jpeg", .72), ar = c.width / c.height, iw = Math.min(900, Math.max(300, Math.round(ar >= 1 ? 760 : 760 * ar)));
      let by = 20; for (const st of I.strokes) for (let i = 1; i < st.p.length; i += 2) by = Math.max(by, st.p[i] + 40); for (const b of (I.blocks || [])) by = Math.max(by, b.y + (b.hh || 0) + 40);
      I.blocks = (I.blocks || []).concat([{ id: "img" + Date.now().toString(36), y: Math.round(by), src, ar, iw }]); I._rb(); I._chg();
      const r = I.wrap.getBoundingClientRect(); window.scrollTo({ top: Math.max(0, scrollY + r.top + by * I.k - 160), behavior: "smooth" });
    }; im.src = fr.result }; fr.readAsDataURL(file);
  };
  const SHP = (t, a, b) => { const [x0, y0] = a, [x1, y1] = b;
    if (t === "rect") return [x0, y0, x1, y0, x1, y1, x0, y1, x0, y0];
    if (t === "circ") { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2, p = []; for (let i = 0; i <= 48; i++) { const t2 = i / 48 * Math.PI * 2; p.push(Math.round(cx + rx * Math.cos(t2)), Math.round(cy + ry * Math.sin(t2))) } return p }
    if (t === "arrow") { const ang = Math.atan2(y1 - y0, x1 - x0), L = Math.min(40, Math.hypot(x1 - x0, y1 - y0) * .35) + 8, a1 = ang + Math.PI * .83, a2 = ang - Math.PI * .83;
      return [x0, y0, x1, y1, Math.round(x1 + L * Math.cos(a1)), Math.round(y1 + L * Math.sin(a1)), x1, y1, Math.round(x1 + L * Math.cos(a2)), Math.round(y1 + L * Math.sin(a2))] }
    return [x0, y0, x1, y1] };
  /* مؤشر الليزر: أثر أحمر مؤقت لا يُحفظ */
  P._laserDraw = function () { const I = this; let c = I._lc; if (!c) { c = I._lc = document.createElement("canvas"); c.className = "ink-laser"; I.wrap.appendChild(c) }
    const W0 = I.cv.width, H0 = I.cv.height; if (c.width !== W0 || c.height !== H0) { c.width = W0; c.height = H0; c.style.width = I.cv.style.width; c.style.height = I.cv.style.height }
    const x = c.getContext("2d"), k = I.k * I.dpr, now = performance.now(); x.clearRect(0, 0, W0, H0); I._lz = (I._lz || []).filter(p => now - p[2] < 900);
    for (let i = 1; i < I._lz.length; i++) { const a = I._lz[i - 1], b = I._lz[i]; if (b[2] - a[2] > 200) continue; const al = 1 - (now - b[2]) / 900; x.strokeStyle = `rgba(239,68,68,${al})`; x.lineWidth = 10 * k; x.lineCap = "round"; x.shadowColor = "rgba(239,68,68,.9)"; x.shadowBlur = 14 * k; x.beginPath(); x.moveTo(a[0] * k, a[1] * k); x.lineTo(b[0] * k, b[1] * k); x.stroke() }
    if (I._lz.length) { const l = I._lz[I._lz.length - 1]; x.fillStyle = "#ef4444"; x.beginPath(); x.arc(l[0] * k, l[1] * k, 9 * k, 0, 7); x.fill() }
    if (I._lz.length) I._lr = requestAnimationFrame(() => I._laserDraw()); else I._lr = null };
  P._laser = function (pt) { this._lz = this._lz || []; this._lz.push([pt[0], pt[1], performance.now()]); if (!this._lr) this._laserDraw() };
  /* إدراج مساحة فارغة عند الارتفاع cut: كل ما تحته (كتابة وأسئلة) ينزل n وحدة */
  P.insertSpace = function (cut, n) {
    n = n || 300;
    for (const st of this.strokes) { let mn = 1e9; for (let i = 1; i < st.p.length; i += 2) mn = Math.min(mn, st.p[i]); if (mn >= cut) for (let i = 1; i < st.p.length; i += 2) st.p[i] += n }
    for (const b of (this.blocks || [])) if (b.y >= cut) b.y += n;
    this.h += n; this.resize(); this._chg();
  };
  /* «شاهد الحل يُكتب»: يعيد رسم الخطوط بترتيب كتابتها */
  P.replay = function (done) {
    const I = this; if (I._rp) cancelAnimationFrame(I._rp);
    const all = (I._all = I._all || I.strokes.slice()), out = []; let si = 0, pi = 2;
    const tick = () => {
      if (si >= all.length) { I.strokes = all.slice(); I.draw(); I._rp = null; done && done(); return }
      const s0 = all[si], n = s0.p.length;
      for (let k = 0; k < 2 && si < all.length; k++) /* أبطأ: نقطتان في كل إطار (كان 6) */ { if (pi >= n) { out.push(all[si]); si++; pi = 2; if (si >= all.length) break } else pi += 2 }
      const cur = si < all.length ? Object.assign({}, all[si], { p: all[si].p.slice(0, Math.min(pi, all[si].p.length)) }) : null;
      I.strokes = cur && cur.p.length >= 4 ? out.concat([cur]) : out.slice(); I.draw(); I._rp = requestAnimationFrame(tick);
    };
    I.strokes = []; I.draw(); I._rp = requestAnimationFrame(tick);
  };
  P.bottom = function () { let m = 0; for (const s of this.strokes) for (let i = 1; i < s.p.length; i += 2) m = Math.max(m, s.p[i]); for (const b of (this.blocks || [])) m = Math.max(m, b.y + (b.hh || 150)); return m };
  P.empty = function () { return !this.strokes.length };
  P.more = function (n) { this.h += n || 500; this.resize(); this._chg() };
  P.undo = function () { if (this.strokes.length) { this.redo.push(this.strokes.pop()); this.draw(); this._chg() } };
  P.redoOne = function () { if (this.redo.length) { this.strokes.push(this.redo.pop()); this.draw(); this._chg() } };
  P.clear = function () { if (!this.strokes.length) return; this.redo = this.strokes.slice().reverse(); this.strokes = []; this.draw(); this._chg() };
  P._chg = function () { if (this.onchange) this.onchange(this) };
  P.setBg = function (b) { this.bg = b; this.draw() };

  P.drawBg = function (x) {
    const k = this.k, cw = W * k, ch = this.h * k;
    x.fillStyle = "#fff"; x.fillRect(0, 0, cw, ch);
    if (this.img) { x.drawImage(this.img, 0, 0, cw, cw * this.img.naturalHeight / this.img.naturalWidth); return }
    if (this.bg === "plain") return;
    if (this.bg === "axes" || this.bg === "numline" || this.bg === "unit") return drawMathBg(x, this.bg, k, cw, ch);
    x.lineWidth = 1; const step = (this.bg === "grid" ? 24 : 56) * k; /* مربعات صغيرة */
    x.strokeStyle = this.bg === "grid" ? "#e8eef6" : "#dfe7f2"; x.beginPath();
    for (let y = step; y < ch; y += step) { x.moveTo(0, y + .5); x.lineTo(cw, y + .5) }
    if (this.bg === "grid") for (let xx = step; xx < cw; xx += step) { x.moveTo(xx + .5, 0); x.lineTo(xx + .5, ch) }
    x.stroke();
  };
  /* خلفيات رياضية: مستوى إحداثي، خط الأعداد، دائرة الوحدة (بوحدات منطقية عرضها 1000) */
  function drawMathBg(x, bg, k, cw, ch) {
    const L = (x1, y1, x2, y2) => { x.beginPath(); x.moveTo(x1 * k, y1 * k); x.lineTo(x2 * k, y2 * k); x.stroke() };
    const T = (t, X, Y, al) => { x.textAlign = al || "center"; x.fillText(t, X * k, Y * k) };
    const arrow = (x1, y1, x2, y2) => { L(x1, y1, x2, y2); const a = Math.atan2(y2 - y1, x2 - x1), h = 14; x.beginPath(); x.moveTo(x2 * k, y2 * k); x.lineTo((x2 - h * Math.cos(a - .4)) * k, (y2 - h * Math.sin(a - .4)) * k); x.lineTo((x2 - h * Math.cos(a + .4)) * k, (y2 - h * Math.sin(a + .4)) * k); x.closePath(); x.fill() };
    x.font = `${Math.round(17 * k)}px "Times New Roman",serif`; x.fillStyle = "#475569";
    const H = ch / k;
    if (bg === "axes") { /* مستوى إحداثي: وحدة = 40، الأصل في منتصف أول 840 */
      const u = 40, ox = 500, oy = 420, top = 20, bot = 820;
      x.lineWidth = 1; x.strokeStyle = "#e8eef6"; for (let X = ox % u; X <= 1000; X += u) L(X, top, X, bot); for (let Y = top + (oy - top) % u; Y <= bot; Y += u) L(0, Y, 1000, Y);
      x.strokeStyle = "#cbd5e1"; for (let X = ox % (5 * u); X <= 1000; X += 5 * u) L(X, top, X, bot); for (let Y = oy - 5 * u * Math.floor((oy - top) / (5 * u)); Y <= bot; Y += 5 * u) L(0, Y, 1000, Y);
      x.lineWidth = Math.max(1.5, 2 * k); x.strokeStyle = "#334155"; x.fillStyle = "#334155"; arrow(10, oy, 990, oy); arrow(ox, bot, ox, top + 2);
      x.fillStyle = "#475569"; for (let i = -12; i <= 12; i++) { if (!i) continue; const X = ox + i * u; if (X < 15 || X > 985) continue; L(X, oy - 5, X, oy + 5); if (i % 2 === 0) T(i < 0 ? "\u2212" + -i : "" + i, X, oy + 24) }
      for (let j = -9; j <= 9; j++) { if (!j) continue; const Y = oy - j * u; if (Y < top + 10 || Y > bot - 5) continue; L(ox - 5, Y, ox + 5, Y); if (j % 2 === 0) T(j < 0 ? "\u2212" + -j : "" + j, ox - 10, Y + 6, "right") }
      x.font = `italic ${Math.round(22 * k)}px "Times New Roman",serif`; T("x", 975, oy - 12); T("y", ox + 16, top + 22, "left"); T("O", ox - 8, oy + 22, "right");
      if (H > 860) { x.lineWidth = 1; x.strokeStyle = "#e8eef6"; for (let Y = 880; Y < H; Y += 24) L(0, Y, 1000, Y); for (let X = 24; X < 1000; X += 24) L(X, 860, X, H) }
    } else if (bg === "numline") { /* خطوط أعداد كل 260 وحدة */
      for (let y0 = 130; y0 < H; y0 += 260) { x.lineWidth = Math.max(1.5, 2 * k); x.strokeStyle = "#334155"; x.fillStyle = "#334155"; arrow(30, y0, 975, y0); arrow(970, y0, 25, y0);
        x.fillStyle = "#475569"; x.lineWidth = Math.max(1, 1.5 * k); for (let i = -10; i <= 10; i++) { const X = 500 + i * 44; L(X, y0 - (i % 5 ? 7 : 12), X, y0 + (i % 5 ? 7 : 12)); T(i < 0 ? "\u2212" + -i : "" + i, X, y0 + 34) } }
    } else if (bg === "unit") { /* دائرة الوحدة مع الزوايا الخاصة */
      const ox = 500, oy = 400, R = 300; x.lineWidth = Math.max(1.5, 2 * k); x.strokeStyle = "#334155"; x.fillStyle = "#334155"; arrow(120, oy, 885, oy); arrow(ox, 785, ox, 15);
      x.beginPath(); x.arc(ox * k, oy * k, R * k, 0, 2 * Math.PI); x.stroke();
      const A = [30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 0]; x.lineWidth = 1; x.strokeStyle = "#cbd5e1";
      for (const d of A) { const r = d * Math.PI / 180, X = ox + R * Math.cos(r), Y = oy - R * Math.sin(r); if (d % 90) L(ox, oy, X, Y); x.fillStyle = "#1d4ed8"; x.beginPath(); x.arc(X * k, Y * k, 4.5 * k, 0, 2 * Math.PI); x.fill();
        x.fillStyle = "#475569"; T(d + "°", ox + (R + 30) * Math.cos(r), oy - (R + 30) * Math.sin(r) + 6) }
      x.font = `italic ${Math.round(22 * k)}px "Times New Roman",serif`; T("x", 870, oy - 12); T("y", ox + 16, 35, "left"); T("1", ox + R + 10, oy + 24, "left"); T("1", ox + 12, oy - R - 8, "left");
      if (H > 820) { x.lineWidth = 1; x.strokeStyle = "#e8eef6"; for (let Y = 840; Y < H; Y += 24) L(0, Y, 1000, Y); for (let X = 24; X < 1000; X += 24) L(X, 820, X, H) }
    }
  }
  function path(x, s, k) {
    const p = s.p; if (!p || p.length < 2) return;
    x.strokeStyle = s.c; x.lineWidth = Math.max(s.a ? 1 : 2, s.w * k); /* لا يقل سُمك القلم على الشاشة الصغيرة عن 2 */ x.lineCap = "round"; x.lineJoin = "round";
    x.globalAlpha = s.a || 1;
    x.beginPath(); x.moveTo(p[0] * k, p[1] * k);
    if (p.length === 2) { x.lineTo(p[0] * k + .1, p[1] * k + .1) }
    else if (p.length === 4 || s.sh) { for (let i = 2; i < p.length; i += 2) x.lineTo(p[i] * k, p[i + 1] * k) }
    else {
      for (let i = 2; i < p.length - 2; i += 2) { const mx = (p[i] + p[i + 2]) / 2, my = (p[i + 1] + p[i + 3]) / 2; x.quadraticCurveTo(p[i] * k, p[i + 1] * k, mx * k, my * k) }
      x.lineTo(p[p.length - 2] * k, p[p.length - 1] * k);
    }
    x.stroke(); x.globalAlpha = 1;
  }
  P.draw = function () {
    const x = this.ctx; if (!x || !this.k) return;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawBg(x);
    for (const s of this.base) path(x, s, this.k);
    for (const s of this.strokes) path(x, s, this.k);
    if (this.cur) path(x, this.cur, this.k);
  };
  P._pt = function (e) { const r = this.cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / this.k), Math.round((e.clientY - r.top) / this.k)] };
  P._erase = function (pt) {
    const R = 14, keep = [];
    let hit = false;
    for (const s of this.strokes) {
      let near = false; const p = s.p;
      for (let i = 0; i < p.length; i += 2) { if (Math.abs(p[i] - pt[0]) < R && Math.abs(p[i + 1] - pt[1]) < R) { near = true; break } }
      if (!near && p.length === 4) { // قطعة مستقيمة: المسافة من النقطة إلى القطعة
        const [ax, ay, bx, by] = p, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((pt[0] - ax) * dx + (pt[1] - ay) * dy) / L));
        near = Math.hypot(ax + t * dx - pt[0], ay + t * dy - pt[1]) < R;
      }
      if (near) { hit = true; this.redo.push(s) } else keep.push(s);
    }
    if (hit) { this.strokes = keep; this.draw(); this._chg() }
  };
  P.axes = function (cx, cy) {
    const c = "#111827", w = 2.2, L = 170, a = 12, g = "ax" + Date.now().toString(36), n0 = this.strokes.length;
    this.strokes.push({ c, w, p: [cx - L, cy, cx + L, cy] }, { c, w, p: [cx, cy + L, cx, cy - L] },
      { c, w, p: [cx + L - a, cy - a * .7, cx + L, cy, cx + L - a, cy + a * .7] }, { c, w, p: [cx - a * .7, cy - L + a, cx, cy - L, cx + a * .7, cy - L + a] });
    for (let i = -4; i <= 4; i++) { if (!i) continue; const t = cx + i * 38, u = cy - i * 38; this.strokes.push({ c, w: 1.6, p: [t, cy - 5, t, cy + 5] }, { c, w: 1.6, p: [cx - 5, u, cx + 5, u] }) }
    for (let i = n0; i < this.strokes.length; i++) this.strokes[i].g = g;
    this.draw(); this._chg();
  };
  /* المحاور تتحرك: الضغط قرب مركزها بأداة المحاور ثم السحب */
  P._axAt = function (pt) {
    const seen = {};
    for (const s of this.strokes) { if (!s.g || seen[s.g] || s.p.length !== 4 || s.p[1] !== s.p[3]) continue; seen[s.g] = 1;
      const cx = (s.p[0] + s.p[2]) / 2, cy = s.p[1]; if (Math.abs(pt[0] - cx) < 60 && Math.abs(pt[1] - cy) < 60) return s.g }
    return null;
  };
  P._bind = function () {
    const I = this, cv = I.cv;
    cv.style.touchAction = "none";
    let id = null, start = null, scrollY0 = 0, sy = 0, scroller = null, mv = null;
    const findScroller = () => { let e = I.host; while (e && e !== document.body) { const o = getComputedStyle(e).overflowY; if ((o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight) return e; e = e.parentElement } return document.scrollingElement };
    I.wrap.addEventListener("click", e => { const x = e.target.closest("[data-ix],[data-iz]"); if (!x) return; e.stopPropagation();
      if (x.dataset.ix) { if (!confirm("حذف هذه الصورة من الصفحة؟")) return; I.blocks = (I.blocks || []).filter(b => b.id !== x.dataset.ix) }
      else { const b = (I.blocks || []).find(b => b.id === x.dataset.iz); if (b) b.iw = Math.max(250, Math.min(1000, Math.round((b.iw || 760) * (+x.dataset.d > 0 ? 1.2 : 1 / 1.2)))) }
      I._rb(); I._chg() });
    cv.addEventListener("pointerdown", e => {
      if (e.pointerType === "pen") I.penSeen = true;
      if ((e.pointerType === "touch" && I.penSeen) || I.hand) { // إصبع بعد استخدام القلم، أو وضع «تحريك» (بالإصبع أو القلم) = تمرير الصفحة بلا كتابة
        e.preventDefault();
        scroller = findScroller(); sy = e.clientY; scrollY0 = scroller.scrollTop; id = "scroll" + e.pointerId; cv.setPointerCapture(e.pointerId); return;
      }
      if (id !== null) return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId); id = e.pointerId; I.redo = [];
      const pt = I._pt(e); start = pt;
      if (I.tool === "erase") { I._erase(pt); return }
      if (I.tool === "axes") { const g = I._axAt(pt); if (g) { mv = { g, x: pt[0], y: pt[1] }; return } I.axes(pt[0], pt[1]); id = null; return }
      if (I.tool === "laser") { I._laser(pt); return }
      I.cur = { c: I.color, w: I.tool === "hl" ? 18 : I.w, p: pt.slice() }; if (I.tool === "hl") I.cur.a = .3; if (I.tool === "rect" || I.tool === "circ" || I.tool === "arrow") I.cur.sh = 1;
      I.draw();
    });
    cv.addEventListener("pointermove", e => {
      if (I.tool === "laser" && id === null && e.pointerType !== "touch") { I._laser(I._pt(e)); return }
      if (id === "scroll" + e.pointerId) { scroller.scrollTop = scrollY0 - (e.clientY - sy); return }
      if (e.pointerId !== id) return;
      if (mv) { const pt = I._pt(e), dx = pt[0] - mv.x, dy = pt[1] - mv.y; mv.x = pt[0]; mv.y = pt[1];
        for (const st of I.strokes) if (st.g === mv.g) for (let i = 0; i < st.p.length; i += 2) { st.p[i] += dx; st.p[i + 1] += dy } I.draw(); return }
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of evs) {
        const pt = I._pt(ev);
        if (I.tool === "erase") { I._erase(pt); continue }
        if (I.tool === "laser") { I._laser(pt); continue }
        if (!I.cur) continue;
        if (I.tool === "line" || I.tool === "rect" || I.tool === "circ" || I.tool === "arrow") { I.cur.p = SHP(I.tool, start, pt); continue }
        const p = I.cur.p, lx = p[p.length - 2], ly = p[p.length - 1];
        if (Math.abs(pt[0] - lx) + Math.abs(pt[1] - ly) >= 2) p.push(pt[0], pt[1]);
      }
      I.draw();
    });
    const end = e => {
      if (id === "scroll" + e.pointerId) { id = null; return }
      if (e.pointerId !== id) return; id = null;
      if (mv) { mv = null; I._chg(); return }
      if (I.cur) { if (I.cur.p.length >= 2) I.strokes.push(I.cur); I.cur = null; I.draw(); I._chg() }
      // الكتابة قرب نهاية الصفحة: أضف مساحة تلقائياً
      if (start && I.opt.autoGrow !== false) { const r = I._pt(e); if (r[1] > I.h - (I.opt.growAt || 160)) I.more(I.opt.growBy || 400) }
    };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  };
  /* شريط الأدوات */
  Ink.toolbar = function (I, el, o) {
    o = o || {};
    const colors = o.colors || [["#111827", "أسود"], ["#1d4ed8", "أزرق"], ["#c81e1e", "أحمر"], ["#15803d", "أخضر"]];
    const tools = o.tools || (o.pro ? ["pen", "hl", "line", "arrow", "rect", "circ", "laser", "erase", "axes"] : ["pen", "line", "hl", "erase", "axes"]);
    const TN = { pen: ["✏️", "قلم"], line: ["📏", "خط مستقيم"], hl: ["🖍", "تظليل"], erase: ["🧽", "ممحاة"], axes: ["✛", "محاور"], arrow: ["↗", "سهم"], rect: ["▭", "مستطيل"], circ: ["◯", "دائرة"], laser: ["🔴", "ليزر"] }, TT = { axes: "محاور: اضغط لإضافتها، واسحب مركزها لتحريكها", laser: "مؤشر ليزر: يشير ثم يختفي ولا يُحفظ", circ: "دائرة أو شكل بيضاوي: اسحب من زاوية لأخرى" };
    const WS = [[3, "رفيع"], [6, "متوسط"], [11, "عريض"]];
    const draw = () => {
      el.innerHTML = `<div class="ink-tb">
        ${tools.map(t => `<button class="itb ${I.tool === t ? "on" : ""}" data-t="${t}" title="${TT[t] || TN[t][1]}">${TN[t][0]}<span>${TN[t][1]}</span></button>`).join("")}
        <span class="ink-sep"></span>
        ${colors.map(([c, n]) => `<button class="isw ${I.color === c ? "on" : ""}" data-c="${c}" title="${n}" style="--c:${c}"></button>`).join("")}
        <span class="ink-sep"></span>
        ${o.pro ? WS.map(([w, n]) => `<button class="itb iw ${I.w === w ? "on" : ""}" data-w="${w}" title="سُمك ${n}"><i style="height:${Math.max(2, w * .7)}px"></i><span>${n}</span></button>`).join("") + `<span class="ink-sep"></span><button class="itb" data-a="img" title="إدراج صورة من الجهاز أو الكاميرا">🖼<span>صورة</span></button><span class="ink-sep"></span>` : ""}
        ${o.compact && !I._tbx ? `<button class="itb" data-a="tbx" title="أدوات أخرى">⋯<span>المزيد</span></button>` : ""}
        ${""/* سُمك واحد فقط: الأكبر */}${o.compact && I._tbx ? ["line", "axes"].map(t => `<button class="itb ${I.tool === t ? "on" : ""}" data-t="${t}" title="${TN[t][1]}">${TN[t][0]}<span>${TN[t][1]}</span></button>`).join("") : ""}
        <span class="ink-sep"></span>
        ${o.hand !== false ? `<button class="itb ${I.hand ? "on" : ""}" data-a="hand" title="تحريك الصفحة بالإصبع بدون كتابة">✋<span>تحريك</span></button><span class="ink-sep"></span>` : ""}
        <button class="itb" data-a="undo" title="تراجع">↶<span>تراجع</span></button>${o.compact && !I._tbx ? "" : `<button class="itb" data-a="redo" title="إعادة">↷<span>إعادة</span></button>`}
        ${o.bg !== false ? `<button class="itb" data-a="bg" title="خلفية الصفحة">${I.bg === "grid" ? "▦" : I.bg === "lines" ? "☰" : "▢"}<span>الخلفية</span></button>` : ""}
        ${o.compact && !I._tbx && !o.more ? "" : `<button class="itb" data-a="more" title="مساحة إضافية">⤓<span>مساحة</span></button>`}
        ${o.clear !== false ? `<button class="itb" data-a="clear" title="مسح الصفحة">🗑<span>مسح</span></button>` : ""}
        ${o.extra || ""}
      </div>`;
    };
    el.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.a === "tbx") { I._tbx = 1 }
      else if (b.dataset.a === "hand") { I.hand = !I.hand; I.cv.style.cursor = I.hand ? "grab" : "crosshair" }
      else if (b.dataset.t) { I.hand = false; I.cv.style.cursor = "crosshair"; I.tool = b.dataset.t; if (I.tool !== "erase" && I.tool !== "axes" && I.color === "#ffffff") I.color = colors[0][0] }
      else if (b.dataset.c) { I.hand = false; I.color = b.dataset.c; if (I.tool === "erase" || I.tool === "axes") I.tool = "pen" }
      else if (b.dataset.w) { I.w = +b.dataset.w; if (I.tool === "erase") I.tool = "pen" }
      else if (b.dataset.a === "undo") I.undo();
      else if (b.dataset.a === "redo") I.redoOne();
      else if (b.dataset.a === "more") I.more(I.opt.moreBy || 500);
      else if (b.dataset.a === "bg") I.setBg(I.bg === "grid" ? "lines" : I.bg === "lines" ? "plain" : "grid");
      else if (b.dataset.a === "clear") { if (confirm("مسح كل ما كُتب في هذه الصفحة؟")) I.clear() }
      else if (b.dataset.a === "img") { const f = document.createElement("input"); f.type = "file"; f.accept = "image/*"; f.onchange = () => I.addImage(f.files[0]); f.click() }
      else if (o.onextra) o.onextra(b.dataset.a);
      draw();
    };
    draw(); return { draw };
  };
  /* رسم ثابت مصغّر (للعرض فقط) */
  Ink.view = function (host, data, o) {
    const I = new Ink(host, Object.assign({ edit: false, bg: (o && o.bg) || "plain", h: (data && data.h) || 600 }, o || {}));
    if (o && o.base) I.setBase(o.base.s || [], o.base.h);
    let h = data && data.h;
    if (o && o.crop && data && data.s) { let my = 0; for (const st of data.s) for (let i = 1; i < st.p.length; i += 2) my = Math.max(my, st.p[i]); h = Math.max(260, Math.min(h || 99999, my + 80)) }
    if (o && o.crop && data && data.q) for (const b of data.q) h = Math.max(h || 0, Math.min(data.h || 99999, b.y + (b.hh || 200) + 60));
    I.load((data && data.s) || [], h); if (h) { I.h = h; I.resize() }
    if (data && data.q && data.q.length && ((o && o.bhtml) || data.q.some(b => b.src))) I.setBlocks(data.q.map(b => Object.assign({}, b)), o && o.bhtml, o && o.bmath);
    return I;
  };
  window.Ink = Ink;
})();
