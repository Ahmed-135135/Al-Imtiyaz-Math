/* أداة «أنشئ اختبارك» — اختبار مطبوع بأسئلة مختلطة من: الاختبارات السابقة، تمارين الكتاب، التدريب على الأفكار.
   الطالب: يطبع الاختبار فقط (بلا نموذج إجابة).  المعلم: يطبع الاختبار للطلاب، ونموذج الإجابة له وحده. */
(function () {
"use strict";
const C = window.IMTIYAZ_CONFIG;
/* في صفحة المعلم لا يوجد app.js، فنسجّل الوحدات هنا */
const REG = {};
if (!window.IMTIYAZ) window.IMTIYAZ = { registerUnit(u) { if (window.IMZ_CLEAN && !(u = window.IMZ_CLEAN(u))) return; REG[u.u] = u } };
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const AR = ["أ", "ب", "ج", "د"];
const SRC = { x: "الاختبارات السابقة", b: "تمارين الكتاب", i: "التدريب على الأفكار" };

function math(el) {
  if (!el || !window.renderMathInElement) return;
  try { renderMathInElement(el, { delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false, strict: false }) } catch (e) {}
  if (window.IMZ_IBP) IMZ_IBP.arrows(el);
  if (window.IMZ_GRAPH) IMZ_GRAPH.mount(el);
}
/* خطوات الحل بنفس أسلوب المنصة (أعمدة التعويض والقسمة المطوّلة) — لنموذج المعلم */
function colsHtml(cols) { return `<div class="zcols">${cols.map(c => `<div class="zcol">${c.map((l, i) => `<div class="zl${i === 2 ? " zr" : ""}">\\(${l}\\)</div>`).join("")}</div>`).join("")}</div>` }
function ldHtml(L) {
  const degs = []; for (let d = L.n; d >= 0; d--) degs.push(String(d));
  const cell = x => x ? `\\(${x}\\)` : "", sg = c => c ? `<span class="sgn">${c.s === "-" ? "−" : "+"}</span>\\(${c.x}\\)` : "";
  let h = `<tr class="ldq"><td></td>${degs.map(d => `<td>${cell(L.q[d])}</td>`).join("")}</tr><tr class="ldm"><td class="ldv">\\(${L.div}\\)</td>${degs.map((d, k) => `<td class="ldt${k === 0 ? " first" : ""}">${cell(L.dvd[d])}</td>`).join("")}</tr>`;
  L.rows.forEach(r => { h += r.t === "p" ? `<tr class="ldp"><td></td>${degs.map(d => `<td>${sg(r.c[d])}</td>`).join("")}</tr>` : `<tr class="ldr"><td></td>${degs.map(d => `<td>${cell(r.c[d])}</td>`).join("")}</tr>` });
  return `<div class="ldwrap"><table class="ld">${h}</table></div>`;
}
const stepHtml = t => t.startsWith("%R:") ? stepHtml(t.slice(3)) : t === "%HR" ? `<hr class="dsep">` : t[0] === "@" ? `<p class="note">${t.slice(1)}</p>` : t.startsWith("%GRAPH") && window.IMZ_GRAPH ? IMZ_GRAPH.html(t, 0, false) : (t.startsWith("%TAB") || t.startsWith("%LAW")) && window.IMZ_IBP ? IMZ_IBP.html(t, 0, false) : t.startsWith("%COLS") ? colsHtml(JSON.parse(t.slice(5))) : t.startsWith("%LD") ? ldHtml(JSON.parse(t.slice(3))) : `<div class="eq">\\[${t}\\]</div>`;

const VPQ = h => window.IMZ_VEC && IMZ_VEC.print ? IMZ_VEC.print(h) : h;
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a };

/* ---------- بنك الأسئلة ---------- */
function pool(U, cu, lessons, srcs) {
  const out = [], seen = new Set(), add = it => { const k = it.q.replace(/\s+/g, ""); if (seen.has(k)) return; seen.add(k); out.push(it) };
  const inL = l => lessons.includes(l);
  if (srcs.x && U.exams) U.exams.q.forEach(q => { if (inL(q.l)) add({ t: q.t, q: q.q, o: q.o, a: q.a, alt: q.alt, s: q.s, l: q.l, src: "x", tag: q.k + " " + q.y, s2: q.law }) });
  for (const n of lessons) {
    const L = U.lessons && U.lessons[n]; if (!L) continue;
    if (srcs.b && L.book) for (const id in L.book.q) { const q = L.book.q[id]; add({ t: "e", q: q.q, s: q.s, s2: q.law, l: n, src: "b", tag: "الكتاب " + q.l }) }
    if (srcs.m && L.mz) L.mz.g.forEach(g => g.ids.forEach(id => { const q = L.mz.q[id], tag = "الملزمة ص " + q.pg + " · " + q.l;
      if (q.ck && q.ck.keep) return add({ t: "m", q: q.q, o: q.ck.o.map(o => o.t), a: q.ck.o.findIndex(o => o.ok), s: q.s, s2: q.law, l: n, src: "m", g: n + "|mz", tag, keep: 1 });
      const pre = !/^\\\(/.test(q.q) ? "" : /الأصلية/.test(g.t) ? "أوجد الدالة الأصلية للدالة " : /ثابت/.test(g.t) ? "أوجد الدالة \\(f(x)\\) إذا كان " : /كسور جزئية/.test(g.t) ? "" : "أوجد ";
      add({ t: "e", q: pre + q.q, s: q.s, s2: q.law, l: n, src: "m", g: n + "|mz", tag }) }));
    if (srcs.i && L.ideas) L.ideas.forEach((d, k) => d.ex.forEach(e => add({ t: "e", q: e.q, s: e.s, l: n, src: "i", g: n + "|" + k, lvl: e.lvl })));
    if (srcs.i && L.mcq) for (const k in L.mcq) (window.IMZ_RESV ? IMZ_RESV.prac(L.mcq[k]) : L.mcq[k]).forEach(it => add({ t: "m", q: it.q, o: it.o.map(o => o.t), a: it.o.findIndex(o => o.ok), s: it.s, l: n, src: "i", g: n + "|m" + k }));
  }
  return out;
}
/* اختيار متوازن: نوزّع الأسئلة على الدروس والمصادر والأفكار بالتناوب */
function pick(items, n) {
  const groups = {}; items.forEach(it => { const g = it.l + "|" + it.src + "|" + (it.g || ""); (groups[g] = groups[g] || []).push(it) });
  const keys = shuffle(Object.keys(groups)); keys.forEach(k => groups[k] = shuffle(groups[k]));
  /* نُفضّل أسئلة التدريب من المستويين المتوسط والعالي */
  keys.forEach(k => groups[k].sort((a, b) => ((b.lvl || 2) >= 2) - ((a.lvl || 2) >= 2)));
  const byLesson = {}; keys.forEach(k => (byLesson[k.split("|")[0]] = byLesson[k.split("|")[0]] || []).push(k));
  const ls = shuffle(Object.keys(byLesson)), out = []; let r = 0;
  while (out.length < n && ls.some(l => byLesson[l].some(k => groups[k].length))) {
    const l = ls[r % ls.length], gs = byLesson[l].filter(k => groups[k].length);
    if (gs.length) { const k = gs[rnd(gs.length)]; out.push(groups[k].shift()) } r++;
  }
  return out;
}
function makeTest(cfg) {
  const U = cfg.units[cfg.u], cu = C.units.find(x => x.u == cfg.u), items = pool(U, cu, cfg.lessons, cfg.srcs);
  const m = pick(items.filter(x => x.t === "m"), cfg.nm), e = pick(items.filter(x => x.t === "e"), cfg.ne);
  /* نخلط خيارات أسئلة بنك الأفكار فقط؛ أسئلة الاختبارات تبقى بترتيبها الأصلي */
  m.forEach(q => { if (q.src !== "x" && !q.keep) { const ord = shuffle([0, 1, 2, 3]); q.o = ord.map(i => q.o[i]); q.a = ord.indexOf(q.a) } });
  return { cfg, cu, m, e, no: String(1000 + rnd(9000)), date: new Date().toLocaleDateString("ar-QA-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }) };
}
function scopeTitle(T) {
  const ls = T.cfg.lessons, all = T.cu.lessons.map(x => x[0]);
  if (ls.length === all.length) return T.cu.name + ": " + T.cu.title;
  return ls.map(n => "الدرس " + n + " " + ((T.cu.lessons.find(x => x[0] === n) || [])[1] || "")).join("، ");
}

/* ---------- ورقة الاختبار ---------- */
function sheetHtml(T, who) {
  const N = T.m.length + T.e.length, lines = q => Math.max(4, Math.min(11, (q.s || []).length + 2));
  const head = `<div class="ps-head">
      <div class="ps-brand"><b>${esc(C.appName || "الامتياز في الرياضيات")}</b><small>${esc(C.grade || "")}${C.teacher ? " · " + esc(C.teacher) : ""}</small></div>
      <div class="ps-title"><h1>${esc(T.cfg.title || "اختبار تدريبي")}</h1><p>${esc(scopeTitle(T))}</p></div>
      <div class="ps-no">نموذج<b>${T.no}</b></div></div>
    <div class="ps-fields"><span>اسم الطالب: <i></i></span><span>التاريخ: <i class="sh">${who === "teacher" ? "" : esc(T.date)}</i></span><span class="ps-score">الدرجة: <i class="sh"></i> / ${N}</span></div>
    <p class="ps-ins">عدد الأسئلة ${N}: ${T.m.length ? `${T.m.length} اختيار من متعدد` : ""}${T.m.length && T.e.length ? " و" : ""}${T.e.length ? `${T.e.length} مقالي` : ""}. ${T.e.length ? "اكتب خطوات الحل كاملة في المساحة المخصصة." : ""}</p>`;
  let k = 0;
  const mHtml = T.m.length ? `<h2 class="ps-sec">أولاً: الأسئلة الاختيارية — ضع علامة ✗ في مربع الإجابة الصحيحة</h2>` + T.m.map(q => `<div class="ps-q"><div class="ps-qh"><span class="ps-n">${++k}</span><div class="ps-qt">${VPQ(q.q)}</div></div>
      <div class="ps-opts">${q.o.map((o, i) => `<div class="ps-o"><span class="box"></span><span class="ov">\\(${o}\\)</span></div>`).join("")}</div></div>`).join("") : "";
  const eHtml = T.e.length ? `<h2 class="ps-sec">${T.m.length ? "ثانياً" : "أولاً"}: الأسئلة المقالية — وضّح خطوات الحل</h2>` + T.e.map(q => { const P = window.IMZ_PARTS && IMZ_PARTS.of(q);
      if (P) return `<div class="ps-q"><div class="ps-qh"><span class="ps-n">${++k}</span><div class="ps-qt">${VPQ(P.stem)}</div></div>
      <div class="ps-pg ${P.short ? "g2" : "g1"}">${P.parts.map(p => `<div class="ps-pc"><div class="ps-pch"><b>${p.L}.</b> ${VPQ(p.h)}</div><div class="ps-ans" style="height:${Math.max(P.short ? 3 : 4, Math.min(P.short ? 5 : 9, p.s.length + 1)) * 9}mm"></div></div>`).join("")}</div></div>`;
      return `<div class="ps-q"><div class="ps-qh"><span class="ps-n">${++k}</span><div class="ps-qt">${VPQ(q.q)}</div></div>
      <div class="ps-ans" style="height:${lines(q) * 9}mm"></div></div>` }).join("") : "";
  return `<div class="psheet">${head}${mHtml}${eHtml}<div class="ps-end">انتهت الأسئلة — بالتوفيق</div></div>`;
}
function keyHtml(T) {
  let k = 0; const tag = q => `<span class="ps-tag">الدرس ${q.l}${q.tag ? " · " + esc(q.tag) : ""}</span>`;
  return `<div class="psheet pkey"><div class="ps-head"><div class="ps-brand"><b>نموذج الإجابة — للمعلم فقط</b><small>${esc(C.appName || "")}</small></div>
      <div class="ps-title"><h1>${esc(T.cfg.title || "اختبار تدريبي")}</h1><p>${esc(scopeTitle(T))}</p></div><div class="ps-no">نموذج<b>${T.no}</b></div></div>
    ${T.m.length ? `<h2 class="ps-sec">مفتاح الأسئلة الاختيارية</h2><div class="ps-grid">${T.m.map(q => `<span><b>${++k}</b><i>\\(${q.o[q.a]}\\)</i>${(q.alt || []).length ? `<small>أو \\(${q.alt.map(i => q.o[i]).join("\\),\\ \\(")}\\)</small>` : ""}</span>`).join("")}</div>` : ""}
    ${(k = 0, "")}<h2 class="ps-sec">الحلول بالتفصيل</h2>
    ${T.m.map(q => `<div class="ps-q kq"><div class="ps-qh"><span class="ps-n">${++k}</span><div class="ps-qt">${VPQ(q.q)} ${tag(q)}<div class="ps-ka">الإجابة: \\(${q.o[q.a]}\\)</div></div></div><div class="handwriting">${(q.s || []).map(stepHtml).join("")}</div></div>`).join("")}
    ${T.e.map(q => `<div class="ps-q kq"><div class="ps-qh"><span class="ps-n">${++k}</span><div class="ps-qt">${VPQ(q.q)} ${tag(q)}</div></div><div class="handwriting">${(q.s || []).map(stepHtml).join("")}</div></div>`).join("")}</div>`;
}
/* نطبع من عنصر مستقل في body حتى لا يظهر أي شيء آخر من الصفحة */
function printHtml(html) {
  let z = document.getElementById("pzone"); if (!z) { z = document.createElement("div"); z.id = "pzone"; document.body.appendChild(z) }
  z.innerHTML = html; math(z); document.body.classList.add("printing");
  /* تذييل كل صفحة: رقم الصفحة واسم الاختبار واسم المنصة (Chrome وEdge؛ بعض متصفحات الجوال تتجاهله) */
  const tt = ((z.querySelector(".qx-hc b, .ps-title h1, h1") || {}).textContent || "").trim().replace(/["\\]/g, "").slice(0, 70), an = String(C.appName || "الامتياز في الرياضيات").replace(/["\\]/g, "");
  z.insertAdjacentHTML("afterbegin", `<style>@page{margin:12mm 12mm 16mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font:9pt "IBM Plex Sans Arabic",sans-serif;color:#444}@bottom-left{content:"${tt}";font:8.5pt "IBM Plex Sans Arabic",sans-serif;color:#666}@bottom-right{content:"${an}";font:8.5pt "IBM Plex Sans Arabic",sans-serif;color:#666}}</style>`);
  const done = () => { document.body.classList.remove("printing"); window.removeEventListener("afterprint", done) };
  window.addEventListener("afterprint", done); setTimeout(() => window.print(), 250); setTimeout(done, 60000);
}

/* ---------- شاشة الإنشاء ---------- */
function mount(el, opts) {
  const units = opts.units || REG, teacher = !!opts.teacher;
  const avail = C.units.filter(cu => units[cu.u]);
  if (!avail.length) { el.innerHTML = `<p class="empty">لا توجد بيانات وحدات بعد.</p>`; return }
  const st = { u: opts.unit && units[opts.unit] ? +opts.unit : avail[0].u, lessons: null, srcs: { x: 1, b: 1, m: 0, i: 1 }, nm: 5, ne: 5, title: "" };
  const cuOf = () => C.units.find(x => x.u == st.u), U = () => units[st.u];
  const lessonHas = n => { const u = U(); return (u.exams && u.exams.q.some(q => q.l === n)) || !!(u.lessons && u.lessons[n]) };
  if (opts.lesson) st.lessons = [opts.lesson];
  let T = null;
  const counts = () => { const its = pool(U(), cuOf(), st.lessons, st.srcs); return { m: its.filter(x => x.t === "m").length, e: its.filter(x => x.t === "e").length } };
  /* v320: من زر الوحدة أو الدرس — صفحة مبسطة: الوحدة محددة، ويختار عدد الاختياري والمقالي فقط */
  const simple = !!(opts.unit && units[opts.unit]);
  const simpleForm = () => {
    const cu = cuOf(), ls = cu.lessons.filter(([n]) => lessonHas(n));
    st.lessons = opts.lesson && ls.some(x => x[0] === opts.lesson) ? [opts.lesson] : ls.map(x => x[0]);
    const lsn = st.lessons.length === 1 ? ls.find(x => x[0] === st.lessons[0]) : null;
    const c = counts(); st.nm = Math.min(st.nm, c.m); st.ne = Math.min(st.ne, c.e);
    const scope = lsn ? "الدرس " + lsn[0] + " — " + lsn[1] : cu.name + " كاملة";
    st.title = st.title || (lsn ? "اختبار الدرس " + lsn[0] : "اختبار " + cu.name);
    const ctr = (k, ico, t, sub, n, max) => `<div class="pu-ctr"><div class="pu-ch"><span class="pu-ci">${ico}</span><div><b>${t}</b><small>${sub}</small></div></div>
        <div class="pu-st"><button data-d="${k},-1" ${n <= 0 ? "disabled" : ""} aria-label="أقل">−</button><b>${n}</b><button data-d="${k},1" ${n >= max ? "disabled" : ""} aria-label="أكثر">+</button></div><small class="pu-av">من ${max} متاح</small></div>`;
    el.innerHTML = `<div class="card pu" style="--pu:${opts.col || "#6d28d9"}">
      <div class="pu-hd">${opts.icon ? `<img class="pu-img" src="${opts.icon}" alt="">` : `<span class="pu-img e">📚</span>`}<div><small>${teacher ? "اختبار مطبوع لطلابك على" : "اختبارك على"}</small><h1>${esc(scope)}</h1>${lsn ? "" : `<p>${esc(cu.title || "")} · ${ls.length} دروس</p>`}</div></div>
      <div class="pu-q">كم سؤالاً تريد في الاختبار؟</div>
      <div class="pu-ctrs">${ctr("m", "☑️", "أسئلة اختيارية", "اختيار من متعدد", st.nm, c.m)}${ctr("e", "✍️", "أسئلة مقالية", "حل بالخطوات", st.ne, c.e)}</div>
      <div class="pu-sum">📋 المجموع: <b>${st.nm + st.ne}</b> ${st.nm + st.ne > 2 && st.nm + st.ne < 11 ? "أسئلة" : "سؤالاً"} من كل دروس ${lsn ? "الدرس" : "الوحدة"} · أسئلة مختلطة من الاختبارات السابقة والكتاب والتدريبات</div>
      <button class="btn primary lg pu-go" id="pgo" ${st.nm + st.ne ? "" : "disabled"}>✨ أنشئ الاختبار</button>
    </div><div id="pres"></div>`;
    el.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { const [k, d] = b.dataset.d.split(","), key = "n" + k; st[key] = Math.max(0, Math.min(c[k], st[key] + +d)); simpleForm() });
    el.querySelector("#pgo").onclick = () => { T = makeTest({ ...st, units, lessons: st.lessons.slice(), srcs: { ...st.srcs }, title: st.title }); show() };
  };
  const form = () => {
    if (simple) return simpleForm();
    const cu = cuOf(), ls = cu.lessons.filter(([n]) => lessonHas(n));
    if (!st.lessons || !st.lessons.every(n => ls.some(x => x[0] === n))) st.lessons = ls.map(x => x[0]);
    const c = counts(); st.nm = Math.min(st.nm, c.m); st.ne = Math.min(st.ne, c.e);
    const hasB = ls.some(([n]) => U().lessons && U().lessons[n] && U().lessons[n].book), hasI = ls.some(([n]) => U().lessons && U().lessons[n] && U().lessons[n].ideas), hasM = ls.some(([n]) => U().lessons && U().lessons[n] && U().lessons[n].mz);
    el.innerHTML = `<div class="card pbuild">
      <h1 class="pt">🖨️ ${teacher ? "اطبع اختباراً لطلابك" : "أنشئ اختبارك واطبعه"}</h1>
      <p class="sub">${teacher ? "اختر الأسئلة، ثم اطبع الاختبار للطلاب (أو احفظه PDF وأرسله)، واطبع نموذج الإجابة لك وحدك." : "اختر الدرس أو الوحدة وعدد الأسئلة، فتُختار لك أسئلة مختلطة في كل مرة. اطبعها أو احفظها PDF وحلّها على الورق."}</p>
      <div class="pb-row"><label><i class="pb-no">١</i>اختر الوحدة <small class="pb-k">(وحدة واحدة)</small></label><div class="pb-chips">${avail.map(x => `<button class="pchip rad ${x.u === st.u ? "on" : ""}" data-u="${x.u}">${esc(x.name)}</button>`).join("")}</div></div>
      <div class="pb-row"><label><i class="pb-no">٢</i>اختر الدروس <small class="pb-k">(درس أو أكثر، أو الوحدة كاملة)</small></label><div class="pb-chips">
        <button class="pchip all ${st.lessons.length === ls.length ? "on" : ""}" data-all="1">الوحدة كاملة</button>
        ${ls.map(([n, t]) => `<button class="pchip ${st.lessons.includes(n) && st.lessons.length !== ls.length ? "on" : ""}" data-l="${n}" title="${esc(t)}">${n} ${esc(t)}</button>`).join("")}</div></div>
      <div class="pb-row"><label><i class="pb-no">٣</i>مصادر الأسئلة <small class="pb-k">(يمكنك اختيار أكثر من مصدر)</small></label><div class="pb-chips">
        ${Object.keys(SRC).map(k => { const ok = k === "x" ? !!U().exams : k === "b" ? hasB : k === "m" ? hasM : hasI; return `<button class="pchip src ${st.srcs[k] && ok ? "on" : ""}" data-s="${k}" ${ok ? "" : "disabled"}><span class="pbx">${st.srcs[k] && ok ? "✓" : ""}</span>${SRC[k]}</button>` }).join("")}</div>
        <small class="pb-hint">💡 الأفضل أن تبقى المصادر كلها مختارة ليكون الاختبار خليطاً.</small></div>
      <div class="pb-row"><label><i class="pb-no">٤</i>عدد الأسئلة</label><div class="pb-n"><div><label>الأسئلة الاختيارية</label><div class="pstep"><button data-d="m,-1">−</button><b>${st.nm}</b><button data-d="m,1">+</button></div><small>المتاح ${c.m}</small></div>
        <div><label>الأسئلة المقالية</label><div class="pstep"><button data-d="e,-1">−</button><b>${st.ne}</b><button data-d="e,1">+</button></div><small>المتاح ${c.e}</small></div></div></div>
      <div class="pb-row"><label><i class="pb-no">٥</i>عنوان الاختبار <small class="pb-k">(اختياري)</small></label><input class="pinp" id="ptitle" value="${esc(st.title)}" placeholder="اختبار تدريبي"></div>
      <div class="pb-go"><div class="pb-sum">📋 ${teacher ? "الاختبار" : "اختبارك"}: <b>${esc(cu.name)}</b> — <b>${st.lessons.length === ls.length ? "الوحدة كاملة" : (st.lessons.length === 1 ? "درس " : "دروس ") + st.lessons.join("، ")}</b> · <b>${st.nm}</b> اختياري و<b>${st.ne}</b> مقالي${st.nm + st.ne ? "" : " <em>— اختر عدد الأسئلة أولاً</em>"}</div>
      <button class="btn primary lg" id="pgo" ${st.nm + st.ne ? "" : "disabled"}>✨ أنشئ الاختبار الآن</button></div>
    </div><div id="pres"></div>`;
    el.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { st.u = +b.dataset.u; st.lessons = null; form() });
    el.querySelectorAll("[data-all]").forEach(b => b.onclick = () => { st.lessons = ls.map(x => x[0]); form() });
    el.querySelectorAll("[data-l]").forEach(b => b.onclick = () => {
      const n = b.dataset.l, allOn = st.lessons.length === ls.length;
      if (allOn) st.lessons = [n]; else if (st.lessons.includes(n)) { st.lessons = st.lessons.filter(x => x !== n); if (!st.lessons.length) st.lessons = ls.map(x => x[0]) } else st.lessons.push(n);
      st.lessons.sort(); form() });
    el.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { st.srcs[b.dataset.s] = st.srcs[b.dataset.s] ? 0 : 1; if (!Object.values(st.srcs).some(Boolean)) st.srcs[b.dataset.s] = 1; form() });
    el.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { const [k, d] = b.dataset.d.split(","), key = "n" + k; st[key] = Math.max(0, Math.min(c[k], st[key] + +d)); form() });
    el.querySelector("#ptitle").oninput = e => st.title = e.target.value;
    el.querySelector("#pgo").onclick = () => { T = makeTest({ ...st, units, lessons: st.lessons.slice(), srcs: { ...st.srcs }, title: st.title.trim() }); show() };
  };
  const show = () => {
    const r = el.querySelector("#pres");
    r.innerHTML = `<div class="card pprev"><div class="pp-bar"><b>معاينة — نموذج ${T.no}</b><span>${T.m.length + T.e.length} سؤالاً</span></div>
      <div class="pp-act">${teacher ? `<button class="btn primary lg" id="pprint">🖨️ اطبع الاختبار للطلاب</button><button class="btn lg pkeyb" id="pkey">🔑 اطبع نموذج الإجابة (لك)</button>`
        : `<button class="btn primary lg" id="psolve">✍️ حلّه الآن على المنصة</button><button class="btn lg" id="pprint">🖨️ اطبع أو احفظ PDF</button>`}<button class="btn lg" id="pnew">🎲 أسئلة أخرى</button></div>
      ${teacher ? `<p class="pb-hint">للإرسال عبر واتساب: اضغط «اطبع الاختبار» واختر «حفظ بصيغة PDF» بدل الطابعة، ثم أرسل الملف. نموذج الإجابة يحمل الرقم نفسه (${T.no}) لتطابقه مع الاختبار.</p>` : `<p class="pb-hint">على الجوال: اختر «حفظ بصيغة PDF» أو «طباعة» من نافذة المشاركة.</p>`}
      <div class="pp-paper">${sheetHtml(T, teacher ? "teacher" : "student")}</div>
      ${teacher ? `<details class="pp-key"><summary>🔑 عرض نموذج الإجابة هنا</summary><div class="pp-paper">${keyHtml(T)}</div></details>` : ""}</div>`;
    math(r);
    r.querySelector("#pprint").onclick = () => printHtml(sheetHtml(T, teacher ? "teacher" : "student"));
    if (teacher) r.querySelector("#pkey").onclick = () => printHtml(keyHtml(T));
    else if (window.IMZ_TX) r.querySelector("#psolve").onclick = () => { let first = true; const back = location.hash;
      window.IMZ_TX({ title: (T.cfg.title || "اختبارك") + "", back,
        make: () => { if (!first) T = makeTest(T.cfg); first = false; return { m: T.m.map(q => Object.assign({}, q)), e: T.e.map(q => Object.assign({}, q)), no: T.no, cfg: T.cfg, cu: T.cu, date: T.date } },
        print: (X, key) => printHtml(key ? keyHtml(X).replace("نموذج الإجابة — للمعلم فقط", "نموذج الإجابة") : sheetHtml(X, "student")) }) };
    r.querySelector("#pnew").onclick = () => { T = makeTest(T.cfg); show() };
    setTimeout(() => r.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  form();
}
function loadUnits() {
  return Promise.all(C.units.filter(cu => cu.file && !REG[cu.u]).map(cu => new Promise(res => { const sc = document.createElement("script"); sc.src = cu.file; sc.onload = sc.onerror = res; document.head.appendChild(sc) })));
}
/* ---------- ورقة اختبار نهاية الفصل بأسلوب اختبارات الثانوية العامة ---------- */
function finalSheet(U, key, sopt) {
  sopt = sopt || {};
  const Q = U.exams.q, M = Q.filter(q => q.t === "m"), E = Q.filter(q => q.t === "e"), y = U.exams.y || U.u;
  const T = sopt.title || (U.sem === 1 ? "اختبار نهاية الفصل الدراسي الأول" : "اختبار نهاية الفصل الدراسي الثاني"), YL = sopt.year != null ? sopt.year : "العام " + y;
  const lines = q => Math.max(5, Math.min(14, (q.s || []).length + 3));
  const head = `<table class="qx-head"><tr>
      <td class="qx-hr"><b>الصف الثاني عشر</b><span>المسار العلمي</span><span>المادة: الرياضيات</span></td>
      <td class="qx-hc"><b>${T}</b>${YL ? `<span class="qx-y">${YL}</span>` : ""}<span>${key ? "نموذج الإجابة" : "نموذج تدريبي — محاكاة لورقة الاختبار"}</span></td>
      <td class="qx-hl"><b>${esc(C.appName || "الامتياز في الرياضيات")}</b><span>${esc(C.teacher || "")}</span><span>عدد الأسئلة: ${Q.length}</span></td></tr></table>`;
  const info = key ? "" : `<table class="qx-info"><tr><td>اسم الطالب: </td><td class="w"></td><td>الشعبة: </td><td class="s"></td><td>رقم الجلوس: </td><td class="s"></td></tr></table>
    <div class="qx-ins"><b>تعليمات:</b><ul><li>تتكون ورقة الاختبار من جزأين: الجزء الأول أسئلة اختيار من متعدد (${M.length} سؤالاً)، والجزء الثاني أسئلة مقالية (${E.length} سؤالاً).</li>
      <li>في أسئلة الاختيار من متعدد ظلّل الدائرة التي تمثل الإجابة الصحيحة، ولكل سؤال إجابة واحدة صحيحة فقط.</li>
      <li>في الأسئلة المقالية وضّح خطوات الحل كاملة في المساحة المخصصة.</li><li>تأكد من الإجابة عن جميع الأسئلة.</li></ul></div>`;
  const solHtml = q => `<div class="qx-sol handwriting"><span class="qx-sl">✍️ الحل</span><div class="qx-steps">${(q.s || []).map(y => y.replace(/^%R:/, "")).map(t => t[0] === "@" ? `<span class="qx-st qx-tx">${t.slice(1)}</span>` : `<span class="qx-st">\\(\\displaystyle ${t}\\)</span>`).join(`<span class="qx-ar">⟸</span>`)}</div></div>`;
  const opt = (q, o, i) => `<div class="qx-o ${key && i === q.a ? "ok" : ""}"><span class="qx-b"></span><span class="qx-l">${AR[i]}</span><span class="qx-ov">\\(\\displaystyle ${o}\\)</span></div>`;
  /* الخيارات القصيرة: أربعة في سطر — المتوسطة: ٢×٢ — الطويلة جداً: تحت بعضها */
  const plen = o => o.replace(/\\(sin|cos|tan|sec|csc|cot|ln|log)/g, "www").replace(/\\(frac|dfrac|sqrt|left|right|cdot|pi|theta|infty)/g, "w").replace(/\\text\{([^}]*)\}/g, "$1").replace(/\\[a-zA-Z]+|[{}^_ \\]/g, "").length;
  const oCls = q => { const L = Math.max(...q.o.map(plen)); return L <= 10 ? " o4" : L <= 34 ? " o2" : "" };
  const shortO = q => q.o.every(o => o.replace(/\\(sin|cos|tan|sec|ln|text\{[^}]*\})/g, "www").replace(/\\[a-z]+|[{}^_ ]/gi, "").length <= 9);
  const mHtml = `<div class="qx-part"><span>الجزء الأول</span><b>أسئلة الاختيار من متعدد</b><small>اختر الإجابة الصحيحة لكل مما يلي</small></div>` + M.map(q => `<div class="qx-q">
      <div class="qx-qh"><span class="qx-n">${q.no}</span><div class="qx-qt">${VPQ(q.q)}</div></div>
      <div class="qx-opts${key ? " qk" : oCls(q)}">${q.o.map((o, i) => opt(q, o, i)).join("")}</div>
      ${key ? solHtml(q) : ""}</div>`).join("");
  const eHtml = `<div class="qx-part"><span>الجزء الثاني</span><b>الأسئلة المقالية</b><small>أجب عن الأسئلة التالية موضحاً خطوات الحل</small></div>` + E.map(q => `<div class="qx-q">
      <div class="qx-qh"><span class="qx-n">${q.no}</span><div class="qx-qt">${VPQ(q.q)}</div></div>
      ${key ? solHtml(q) : `<div class="qx-ans" style="height:${lines(q) * 8}mm"></div>`}</div>`).join("");
  const grid = key ? `<div class="qx-part"><b>مفتاح الإجابة السريع</b></div><div class="qx-kgrid">${M.map(q => `<span><b>${q.no}</b>${AR[q.a]}</span>`).join("")}</div>` : "";
  return `<div class="qxsheet${key ? " qxkey" : ""}">${head}${info}${grid}${mHtml}${eHtml}<div class="qx-end">انتهت الأسئلة</div></div>`;
}
window.IMTIYAZ_PRINT = { mount, loadUnits, units: REG, _make: makeTest, _sheet: sheetHtml, _key: keyHtml, finalSheet, print: printHtml, math };
})();
