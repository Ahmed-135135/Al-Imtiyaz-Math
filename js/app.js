/* الامتياز في الرياضيات — منطق تطبيق الطالب */
(function () {
"use strict";
const C = window.IMTIYAZ_CONFIG, B = window.IMTIYAZ_BACKEND, V = window.IMTIYAZ_VIDEOS || {};
const UNITS = {};
window.IMTIYAZ = { registerUnit(u) { if (window.IMZ_CLEAN && !(u = window.IMZ_CLEAN(u))) return; UNITS[u.u] = u } };

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const UC = { 4: "#8a1538", 5: "#1e4fb8", 6: "#0f7a4f", 7: "#b4541b", 8: "#6d2f73" };
/* لون الوحدة من الشكل المختار (الجديد/السابق) عبر متغيرات CSS */
const UCV = u => UC[+u] ? `var(--u${+u}, ${UC[+u]})` : "#6d28d9";
/* وحدات الفصل الأول: ألوان مستقلة في ثيم «الامتياز» (وإلا ألوان الوحدات 4–6) */
const S1V = n => `var(--s1u${+n}, ${UCV(+n + 3)})`;
/* رسومات الوحدات */
const UIMG = u => u !== "cap" && themeNow() === "pastel" ? `icons/p/${u}.webp` : `icons/u/${u}.webp`;
const LVLN = { 1: "أساسي", 2: "متوسط", 3: "تفكير عليا" };
const LVLE = { 1: "🟢", 2: "🟡", 3: "🔴" };
/* فكرة «مسطّحة» (flat): تمارين بترتيب واحد بلا تصنيف مستويات */
const ideaObj = (n, i) => { try { return lessonOf(n).ideas[i - 1] } catch (e) { return null } };
const LN = (n, i, l) => { const d = ideaObj(n, i); return d && d.flat ? "التمارين" : LVLN[l] };
/* فكرة وحيدة في مرحلتها: لا صفحة وسيطة — الدخول والرجوع مباشرة */
const soleIdea = (n, i) => { try { const L = lessonOf(n), d = L.ideas[i - 1]; if (d.flat) return true; return lessonStages(L).some(st => st.ideas.length === 1 && st.ideas[0] === +i) } catch (e) { return false } };
const LE = (n, i, l) => { const d = ideaObj(n, i); return d && d.flat ? "📝" : LVLE[l] };
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") };

/* ---------- تحميل بيانات الوحدات ---------- */
function loadUnit(u) {
  if (UNITS[u]) return Promise.resolve(UNITS[u]);
  const cu = C.units.find(x => x.u == u);
  if (!cu || !cu.file) return Promise.resolve(null);
  return new Promise(res => {
    const s = document.createElement("script"); s.src = cu.file;
    s.onload = () => res(UNITS[u] || null); s.onerror = () => res(null);
    document.head.appendChild(s);
  });
}
const lessonOf = n => { const U = UNITS[+String(n).split(".")[0]]; return U && U.lessons[n] || null };
/* أسئلة محجوزة لاختبارات المعلم: سؤال من كل 4 في كل فكرة لا يظهر في التدريب واختبارات الدروس */
const PRAC = arr => (arr || []).filter((_, j) => j % 4 !== 2), RSRV = arr => (arr || []).filter((_, j) => j % 4 === 2);
window.IMZ_RESV = { prac: PRAC, res: RSRV };
const PRACTICE_SUBMIT = false; /* نتائج التدريب واختبارات الدروس لا تُرسل للمعلم: للطالب وحده */

/* ---------- التقدّم ---------- */
let P = null, dirty = false, syncT = null;
const newP = () => ({ v: 1, att: {}, days: {}, time: {}, vid: {}, pos: {}, quiz: {}, qerr: {}, xhist: {}, err: {}, alog: [], last: null, t: 0 });
/* استكمال الخانات الناقصة في تقدّم محفوظ من نسخة أقدم من التطبيق */
/* ===== إعادة تقسيم أفكار الدروس 5.2 و5.3 و5.4 (v266): نقل تقدّم الطالب لكل تمرين إلى فكرته الجديدة ===== */
const IDEA_MIG = {"5.2": {"1|q1": 1, "1|q2": 1, "1|q3": 1, "1|q9": 1, "1|q4": 2, "1|q5": 2, "1|q6": 2, "1|q7": 2, "1|q8": 2, "2|f1": 3, "2|f2": 3, "2|f3": 3, "2|q1": 3, "2|q2": 3, "2|q3": 3, "2|f4": 4, "2|q7": 4, "2|q8": 4, "2|q9": 4, "2|f5": 5, "2|f6": 5, "2|q4": 5, "2|q5": 5, "2|q6": 5, "2|q10": 5, "2|q11": 5, "2|q12": 5, "3|q1": 6, "3|q3": 6, "3|q5": 6, "3|q7": 6, "3|q10": 6, "3|q13": 6, "3|q2": 7, "3|q8": 7, "3|q9": 7, "3|q11": 7, "3|q14": 7, "3|q15": 7}, "5.3": {"1|f1": 1, "1|f2": 1, "1|f3": 1, "1|f4": 1, "1|f5": 1, "1|f6": 1, "1|q4": 1, "1|q5": 1, "1|q6": 1, "1|q1": 2, "1|q2": 2, "1|q3": 2, "1|q7": 3, "1|q8": 3, "1|q9": 3, "2|g1": 4, "2|q1": 4, "2|q2": 4, "2|q3": 4, "2|q4": 4, "2|q5": 4, "2|q6": 4, "3|q2": 5, "3|q7": 5, "3|q8": 5, "3|q11": 5, "3|q14": 5, "3|q1": 6, "3|q3": 6, "3|q4": 6, "3|q9": 6, "3|q12": 6, "3|q13": 6, "3|q15": 6}, "5.4": {"1|q1": 1, "1|q3": 1, "1|q4": 1, "1|q6": 1, "1|q7": 2, "1|q8": 2, "1|q9": 2, "1|q11": 2, "1|q10": 3, "1|q13": 3, "1|q14": 3, "1|q15": 3}}, IDEA_KIDS = {"5.2": {"1": [1, 2], "2": [3, 4, 5], "3": [6, 7]}, "5.3": {"1": [1, 2, 3], "2": [4], "3": [5, 6]}, "5.4": {"1": [1, 2, 3]}};
function migIdeas(p) {
  if (!p || p.mig266) return p;
  const re = /^(5\.[234])\|i(\d+)\|(.+)$/;
  if (p.att) { const A = {}; for (const k in p.att) { const m = re.exec(k); if (!m) { A[k] = p.att[k]; continue } const ni = (IDEA_MIG[m[1]] || {})[m[2] + "|" + m[3]]; A[ni ? m[1] + "|i" + ni + "|" + m[3] : k] = p.att[k] } p.att = A }
  if (p.quiz) { const Q = {}; for (const k in p.quiz) { const m = /^(5\.[234])\|i(\d+)$/.exec(k); if (!m) { Q[k] = p.quiz[k]; continue } ((IDEA_KIDS[m[1]] || {})[m[2]] || []).forEach(c => { Q[m[1] + "|i" + c] = p.quiz[k] }) } p.quiz = Q }
  if (p.err) for (const k in p.err) { const x = p.err[k]; if (!x || !/^5\.[234]$/.test(x.n) || !x.i) continue; const c = ((IDEA_KIDS[x.n] || {})[x.i] || [])[0]; if (!c) continue; delete p.err[k]; x.i = c; x.k = errKeyOf(x); p.err[x.k] = x }
  if (p.pos) for (const n of ["5.2", "5.3", "5.4"]) { const o = p.pos[n]; if (o && o.i) { const ni = (IDEA_MIG[n] || {})[o.i + "|" + o.q]; o.i = ni || ((IDEA_KIDS[n] || {})[o.i] || [o.i])[0] } }
  p.mig266 = 1; return p;
}
function normP(p) { const d = newP(); if (!p || typeof p !== "object") return d; for (const k in d) if (p[k] == null) p[k] = d[k]; return p }
function mergeP(a, b) {
  a = a && normP(a); b = b && normP(b);
  if (!a) return b || newP(); if (!b) return a;
  const m = newP();
  for (const src of [a, b]) {
    for (const k in src.att || {}) { const x = src.att[k], y = m.att[k]; if (!y || (x.t || 0) > (y.t || 0)) m.att[k] = Object.assign({}, x, y && { h: Math.max(x.h || 0, y.h || 0) }) }
    for (const f of ["days", "time", "vid"]) for (const k in src[f] || {}) m[f][k] = Math.max(m[f][k] || 0, src[f][k])
    if (src.last && (!m.last || src.last.t > m.last.t)) m.last = src.last;
    if (src.avatar != null && ((src.t || 0) >= (m._avt || 0))) { m.avatar = src.avatar; m._avt = src.t || 0 }
    for (const k in src.quiz || {}) { const a = src.quiz[k], b = m.quiz[k]; m.quiz[k] = !b ? a : Object.assign({}, (a.t || 0) > (b.t || 0) ? a : b, { best: Math.max(a.best || 0, b.best || 0), pass: !!(a.pass || b.pass) }) }
    for (const k in src.qerr || {}) m.qerr[k] = Math.max(m.qerr[k] || 0, src.qerr[k]);
    for (const u in src.xhist || {}) { const seen = new Set((m.xhist[u] || []).map(h => h.t + h.type)); m.xhist[u] = (m.xhist[u] || []).concat(src.xhist[u].filter(h => !seen.has(h.t + h.type))).sort((x, y) => x.t - y.t) }
    for (const k in src.pos || {}) if (!m.pos[k] || (src.pos[k].t || 0) > (m.pos[k].t || 0)) m.pos[k] = src.pos[k];
    for (const k in src.err || {}) if (!m.err[k] || (src.err[k].u || src.err[k].t || 0) > (m.err[k].u || m.err[k].t || 0)) m.err[k] = src.err[k];
    if (src.alog && src.alog.length) { const seen = new Set(m.alog.map(x => x[0] + "|" + x[7])); src.alog.forEach(x => { if (!seen.has(x[0] + "|" + x[7])) m.alog.push(x) }) }
  }
  m.alog.sort((x, y) => x[0] - y[0]); if (m.alog.length > 4000) m.alog = m.alog.slice(-4000);
  if (a.errDel || b.errDel) { m.errDel = Object.assign({}, a.errDel, b.errDel); for (const k in m.errDel) if (m.err[k] && (m.err[k].u || m.err[k].t || 0) <= m.errDel[k]) delete m.err[k] }
  m.t = Math.max(a.t || 0, b.t || 0);
  return m;
}
function saveP() { P.t = Date.now(); B.saveLocal(P); dirty = true; clearTimeout(syncT); syncT = setTimeout(sync, 15000) }
/* حفظ التقدّم في القاعدة: Firebase أو Supabase (كل دقيقة على الأكثر، وعند إغلاق الصفحة) */
let lastRemote = 0;
async function sync(force) {
  if (!dirty || !P || !B.student || B.student.teacher || B.student.viewAs) return;
  if (B.mode !== "firebase" && !(B.hasSB && B.student.code)) return;
  if (!force && Date.now() - lastRemote < 60000) { clearTimeout(syncT); syncT = setTimeout(sync, 60000 - (Date.now() - lastRemote) + 500); return }
  dirty = false; lastRemote = Date.now(); const ok = await B.saveRemote(P, summary()); if (!ok) dirty = true }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") sync(true) });
window.addEventListener("online", () => { $("#offline").hidden = true; sync() });
window.addEventListener("offline", () => { $("#offline").hidden = false });

function att(key) { return P.att[key] || (P.att[key] = {}) }
function ideaStats(n, i) {
  const S = { 1: { r: 0, w: 0, n: 0 }, 2: { r: 0, w: 0, n: 0 }, 3: { r: 0, w: 0, n: 0 } }, pre = n + "|i" + i + "|";
  for (const k in P.att) if (k.startsWith(pre)) { const a = P.att[k], s = S[a.l] || S[1]; if (a.c || a.r != null) s.n++; if (a.r === 1) s.r++; if (a.r === 0) s.w++ }
  return S;
}
/* (أُلغي الإتقان: لا يُقيَّد الطالب بأي شرط للانتقال) */
const MASTERY = Object.assign({ 1: 3, 2: 2, 3: 1 }, C.mastery || {});
const QCFG = { i: { n: 5, pass: 4, now: true, t: "تحقّق من فهمك" }, s: { n: 6, pass: 5, now: false, t: "اختبار المرحلة" }, L: { n: 8, pass: 6, now: false, t: "اختبار الدرس", timer: 12, max: 5 } };
/* اختبارات الدرس: عدة اختبارات قصيرة، أسئلة كل منها ثابتة ومختلفة عن غيره */
const MQK = it => it.id + "|" + String(it.q).slice(0, 80); /* أسئلة «تحقّق» قد تُشارك بين فكرتين من أصل واحد: لا تكرار */
function lessonSeq(n) { const L = lessonOf(n), sn = new Set(), by = L.ideas.map((d, k) => PRAC(L.mcq[k + 1]).filter(it => !sn.has(MQK(it)) && sn.add(MQK(it))).map(it => ({ it, idea: k + 1 }))), seq = []; let r = 0, more = true;
  while (more) { more = false; by.forEach(a => { if (a[r]) { seq.push(a[r]); more = true } }); r++ } return seq }
function lessonTests(n) { const L = lessonOf(n); if (!L || !L.mcq) return 0; return Math.max(1, Math.min(QCFG.L.max, Math.floor(lessonSeq(n).length / QCFG.L.n))) }
function hasCheck(n, i) { const L = lessonOf(n); return !!(L && L.mcq && PRAC(L.mcq[i]).length) }
function quizPass(k) { return !!(P.quiz && P.quiz[k] && P.quiz[k].pass) }
function quizBest(k) { return P.quiz && P.quiz[k] ? P.quiz[k].best : null }
/* الأسئلة الأساسية: 10 لكل فكرة كبيرة، والباقي «تدرّب أكثر» — تُتقن الفكرة بحل 8 من 10 */
const CORE_N = 10, CORE_PASS = 8, _coreCache = {};
function fullPool(n, i) { return lessonOf(n).ideas[i - 1].ex.slice().sort((a, b) => (a.lvl || 0) - (b.lvl || 0)) }
function isBig(n, i) { return lessonOf(n).ideas[i - 1].ex.length > CORE_N + 5 }
function corePool(n, i) {
  const k = n + "|" + i; if (_coreCache[k]) return _coreCache[k];
  const all = fullPool(n, i); if (!isBig(n, i)) return _coreCache[k] = all;
  const pick = []; for (let j = 0; j < CORE_N; j++) pick.push(all[Math.floor(j * all.length / CORE_N)]);
  return _coreCache[k] = pick;
}
function ideaNeed(n, i) {
  const d = lessonOf(n).ideas[i - 1], need = {};
  if (isBig(n, i)) need.c = CORE_N;
  else [1, 2, 3].forEach(l => { const c = d.ex.filter(e => e.lvl === l).length; if (c) need[l] = c }); /* بلا إتقان: المجموع الكلي للعرض فقط */
  if (hasCheck(n, i)) need.q = 1;
  return need;
}
function ideaMastery(n, i) { /* {got, need, per:{l:[got,need]}} */
  const S = ideaStats(n, i), need = ideaNeed(n, i), per = {}; let got = 0, tot = 0;
  for (const l in need) { const g = l === "q" ? (quizPass(n + "|i" + i) ? 1 : 0) : l === "c" ? (() => { const r = S[1].r + S[2].r + S[3].r; return r >= CORE_PASS ? CORE_N : Math.min(r, CORE_N) })() : Math.min(S[l].r, need[l]); per[l] = [g, need[l]]; got += g; tot += need[l] }
  return { got, need: tot, per };
}
function ideaState(n, i) {
  const m = ideaMastery(n, i); if (m.got >= m.need) return "done";
  const S = ideaStats(n, i); return (S[1].n + S[2].n + S[3].n) > 0 ? "started" : "new";
}
function levelDone(n, i, l) { const m = ideaMastery(n, i).per[l]; return !m || m[0] >= m[1] }
function nextLevel(n, i) { return [1, 2, 3].find(l => ideaNeed(n, i)[l] && !levelDone(n, i, l)) || 1 }
function lessonStages(L) { return L.stages || [{ t: "أفكار الدرس", ideas: L.ideas.map((d, k) => k + 1) }] }
function firstUnmastered(n) { const L = lessonOf(n); for (let i = 1; i <= L.ideas.length; i++) if (ideaState(n, i) !== "done") return i; return 0 }
/* الفكرة الحالية: آخر فكرة عمل عليها الطالب ما دام لم يتقنها، وإلا أول فكرة غير متقنة */
function currentIdea(n) { const L = lessonOf(n), ps = P.pos && P.pos[n]; if (ps && ps.i && L.ideas && L.ideas[ps.i - 1]) return ps.i; return L.ideas && L.ideas.length ? 1 : 0 }
function setPos(n, o) { if (!P.pos) P.pos = {}; P.pos[n] = Object.assign({}, P.pos[n] || {}, { t: Date.now() }, o); saveP() }
function bookOrder(L) { return L.book ? L.book.g.flatMap(g => g.ids) : [] }
function continueTarget(n) {
  const L = lessonOf(n), ps = (P.pos && P.pos[n]) || {};
  const bookNext = () => { const o = bookOrder(L); if (!o.length) return null; let st = ps.id ? o.indexOf(ps.id) : 0; if (st < 0) st = 0;
    const id = o.slice(st).concat(o.slice(0, st)).find(x => bookState(n, x) !== "right") || o[0];
    return { h: "#/b/" + n + "/" + id, label: "تابع تمارين الكتاب: تمرين " + L.book.q[id].l } };
  if (L.ideas) {
    if (ps.kind === "book" && ps.t) { /* آخر عمل كان في الكتاب */ const b = bookNext(); if (b) return b }
    const i = currentIdea(n);
    if (i) { const l = (ps.i === i && ps.l) ? ps.l : 1;
      return { h: "#/t/" + n + "/" + i + "/" + l, label: "تابع: " + L.ideas[i - 1].n, i } }
  }
  return bookNext();
}
function bookState(n, id) { const a = P.att[n + "|b|" + id]; if (!a) return ""; if (a.r === 1) return "right"; if (a.r === 0) return "wrong"; return (a.c || a.h) ? "done" : "" }
function mzState(n, id) { const a = P.att[n + "|m|" + id]; if (!a) return ""; if (a.r === 1) return "right"; if (a.r === 0) return "wrong"; return (a.c || a.h) ? "done" : "" }
function mzOrder(L) { return L.mz ? L.mz.g.flatMap(g => g.ids) : [] }
/* ================= متابعة دقيقة: سجل المحاولات + دفتر الأخطاء ================= */
const dayKey = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") };
function ideaNameOf(n, i) { const L = lessonOf(n); return L && L.ideas && L.ideas[i - 1] ? L.ideas[i - 1].n : "" }
/* e: {kind, grading:"auto"|"self", n, i, l, qid, ok, hints, saw, secs, key, label} */
function logEv(e) {
  if (!P) return; const now = Date.now();
  if (!P.alog) P.alog = []; P.alog.push([now, e.n, e.i || 0, e.l || 0, e.ok ? 1 : 0, e.grading === "auto" ? 1 : 0, e.kind, e.qid, e.saw ? 1 : 0]);
  if (P.alog.length > 4000) P.alog.splice(0, P.alog.length - 4000);
  errUpdate(e, now);
  if (B.track) try {
    const L = lessonOf(e.n);
    B.track({ lesson: e.n, idea: e.i || null, lvl: e.l || null, qid: e.qid, kind: e.kind, grading: e.grading, correct: !!e.ok, hints: e.hints || 0, saw_first: !!e.saw, secs: Math.min(1800, Math.round(e.secs || 0)),
      meta: { lt: L ? L.t : "", in: e.i ? ideaNameOf(e.n, e.i) : "", lb: e.label || "" } });
  } catch (x) { console.warn(x) }
}
/* مفتاح الخطأ ونطاق تصحيحه */
/* خطأ واحد لكل فكرة/مستوى (لا تتكرر نفس الفكرة في الدفتر)، ولكل سؤال كتاب/ملزمة/اختبار سابق */
function errKeyOf(e) { return e.kind === "train" || e.kind === "review" ? "t:" + e.n + "|" + e.i + "|" + e.l : e.kind.startsWith("quiz") ? "q:" + e.n + "|" + e.i : (e.kind === "exam" ? "x:" : "b:") + e.key }
function errMatch(x, e) {
  const ix = k => k === "train" || k === "review" || String(k).startsWith("quiz");
  if (ix(x.kind)) return ix(e.kind) && x.n === e.n && x.i === e.i && (!x.l || !e.l || x.l === e.l);
  return x.key === e.key;
}
function errUpdate(e, now) {
  if (!P.err) P.err = {};
  if (!e.ok) {
    if (e.saw && e.grading === "auto") return; /* أجاب بعد رؤية الحل: لا يُحتسب */
    const k = errKeyOf(e), old = P.err[k];
    P.err[k] = { k, kind: e.kind, n: e.n, i: e.i || 0, l: e.l || 0, qid: e.qid, key: e.key || "", label: e.label || "", t: old ? old.t : now, u: now, ok: [], miss: (old ? old.miss || 1 : 0) + 1 };
    for (const k2 in P.err) if (k2 !== k && errMatch(P.err[k2], e)) { P.err[k2].ok = []; P.err[k2].u = now }
  } else {
    const d = dayKey(now);
    for (const k2 in P.err) { const x = P.err[k2]; if (!errMatch(x, e)) continue;
      if (!x.ok.includes(d)) x.ok.push(d); x.u = now;
      if (x.ok.length >= 2) { delete P.err[k2]; if (!P.errDel) P.errDel = {}; P.errDel[k2] = now } }
  }
}
function errList() { return Object.values(P.err || {}).filter(x => lessonOf(x.n)).sort((a, b) => a.t - b.t) }
function errTitle(x) {
  if (x.i && (x.kind === "train" || x.kind === "review" || x.kind.startsWith("quiz"))) return ideaNameOf(x.n, x.i);
  return x.label || "سؤال";
}
/* مؤشر المستوى في كل فكرة — للمتابعة فقط ولا يمنع الانتقال */
function ideaLevel(n, i) {
  const A = (P.alog || []).filter(x => x[1] === n && x[2] === i && x[5] === 1 && !x[8]).slice(-10);
  if (A.length >= 3) { const p = A.filter(x => x[4]).length / A.length; return { p, src: "auto", n: A.length, lv: p >= .8 ? 3 : p >= .5 ? 2 : 1 } }
  let r = 0, w = 0, hr = 0; const pre = n + "|i" + i + "|";
  for (const k in P.att) if (k.startsWith(pre)) { const a = P.att[k]; if (a.r === 1) { r++; if (a.h) hr++ } else if (a.r === 0) w++ }
  if (A.length) A.forEach(x => x[4] ? r++ : w++);
  const t = r + w; if (t < 2) return null;
  const p = Math.max(0, (r - .4 * hr) / t); return { p, src: "self", n: t, lv: p >= .8 ? 3 : p >= .5 ? 2 : 1 };
}
const LVC = { 3: ["متمكّن", "g"], 2: ["جيد", "y"], 1: ["يحتاج تدريب", "r"] };
function lessonPct(n) {
  const L = lessonOf(n); if (!L) return 0;
  let tot = 0, got = 0;
  if (L.ideas) L.ideas.forEach((d, i) => { tot++; const m = ideaMastery(n, i + 1); got += m.need ? m.got / m.need : 0 });
  if (L.book) for (const id in L.book.q) { tot++; const s = bookState(n, id); got += s === "right" ? 1 : s ? .6 : 0 }
  if (L.mz) for (const id in L.mz.q) { if (L.mz.q[id].hid) continue; tot++; const s = mzState(n, id); got += s === "right" ? 1 : s ? .6 : 0 }
  return tot ? Math.round(100 * got / tot) : 0;
}
function summary() {
  const per = {};
  for (const U of Object.values(UNITS)) for (const n in U.lessons) {
    const L = U.lessons[n]; let r = 0, w = 0, hints = 0;
    for (const k in P.att) if (k.startsWith(n + "|")) { const a = P.att[k]; if (a.r === 1) r++; if (a.r === 0) w++; hints += a.h || 0 }
    per[n] = { pct: lessonPct(n), right: r, wrong: w, hints, minutes: Math.round((P.time[n] || 0) / 60),
      ideasDone: L.ideas ? L.ideas.filter((d, i) => ideaState(n, i + 1) === "done").length : 0, ideas: L.ideas ? L.ideas.length : 0 };
  }
  const exams = {};
  for (const u in UNITS) { const X = UNITS[u].exams; if (!X) continue; let r = 0, w = 0, d = 0; X.q.forEach(q => { const a = P.att[examKey(u, q.id)]; if (!a) return; d++; if (a.r === 1) r++; if (a.r === 0) w++ }); exams[u] = { total: X.q.length, tried: d, right: r, wrong: w } }
  const days = Object.keys(P.days).sort();
  return { exams, lastActive: days[days.length - 1] || "", activeDays: days.length, totalMinutes: Math.round(Object.values(P.days).reduce((a, b) => a + b, 0) / 60), lessons: per };
}

/* ---------- تتبّع وقت التدريب ---------- */
let lastAct = Date.now(), curLesson = null;
["pointerdown", "keydown", "scroll"].forEach(e => window.addEventListener(e, () => lastAct = Date.now(), { passive: true }));
setInterval(() => {
  if (!P || !curLesson || document.visibilityState !== "visible" || Date.now() - lastAct > 120000) return;
  const d = today(); P.days[d] = (P.days[d] || 0) + 15; P.time[curLesson] = (P.time[curLesson] || 0) + 15; saveP();
}, 15000);

/* ---------- أدوات عامة ---------- */
function math(el) {
  if (!el || !window.renderMathInElement) return;
  try { renderMathInElement(el, { delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false, strict: false }) } catch (e) {}
  if (window.IMZ_IBP) requestAnimationFrame(() => IMZ_IBP.arrows(el));
  if (window.IMZ_GRAPH) IMZ_GRAPH.mount(el);
  if (window.IMZ_VEC) IMZ_VEC.mount(el);
  requestAnimationFrame(() => fitEq(el)); setTimeout(() => fitEq(el), 120);
}
/* المعادلة الطويلة: نقسمها إلى أسطر عند ⇒ ثم عند = (المستوى الأعلى فقط)، ونصغّر فقط إذا بقي السطر أطول من البطاقة */
function topSplit(tex, tok) {
  const out = []; let dep = 0, lr = 0, cur = "", i = 0;
  while (i < tex.length) {
    const c = tex[i];
    if (c === "\\") {
      const m = /^\\[a-zA-Z]+/.exec(tex.slice(i)); const w = m ? m[0] : tex.slice(i, i + 2);
      if (w === "\\left") lr++; else if (w === "\\right") lr--;
      if (w === tok && dep === 0 && lr === 0 && cur.trim()) { out.push(cur); cur = w; i += w.length; continue }
      cur += w; i += w.length; continue;
    }
    if (c === "{") dep++; else if (c === "}") dep--;
    if (tok === "=" && c === "=" && dep === 0 && lr === 0 && cur.trim()) { out.push(cur); cur = "="; i++; continue }
    cur += c; i++;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
function eqLine(tex) { const d = document.createElement("div"); d.className = "eqln"; try { katex.render(tex, d, { displayMode: true, throwOnError: false, strict: false }) } catch (e) { d.textContent = tex } return d }
function splitEq(eq, w) {
  const tex = eq.getAttribute("data-tex"); if (!tex || !window.katex) return false;
  let parts = topSplit(tex, "\\Rightarrow");
  if (parts.length < 2) parts = topSplit(tex, "=");
  if (parts.length < 2) return false;
  const fits = t => { const d = eqLine(t); d.style.cssText = "position:absolute;visibility:hidden"; eq.appendChild(d); const k = d.querySelector(".katex"), ok = k && k.scrollWidth <= w; d.remove(); return ok };
  const lines = []; let cur = parts[0];
  for (let j = 1; j < parts.length; j++) { if (fits(cur + parts[j])) cur += parts[j]; else { lines.push(cur); cur = parts[j] } }
  lines.push(cur);
  if (lines.length < 2) return false;
  eq.innerHTML = ""; lines.forEach(t => eq.appendChild(eqLine(t))); eq.classList.add("split");
  return true;
}
function fitEq(el) {
  el.querySelectorAll(".eq").forEach(eq => {
    const d0 = eq.querySelector(".katex-display"); if (!d0) return;
    const w = d0.clientWidth;
    if (!eq.classList.contains("split")) { const k = d0.querySelector(".katex"); if (k) k.style.fontSize = ""; if (w > 40 && k && k.scrollWidth > w) splitEq(eq, w) }
    eq.querySelectorAll(".katex-display").forEach(d => {
      const k = d.querySelector(".katex"); if (!k) return;
      k.style.fontSize = ""; const ww = d.clientWidth, sw = k.scrollWidth;
      if (ww > 40 && sw > ww) k.style.fontSize = Math.max(.7, (ww / sw) * .97).toFixed(3) + "em";
    });
  });
}
/* التكامل بالأجزاء: طريقتان (الجدول/القانون) والطالب يختار */
const IBP_KEY = "imz_ibp";
const ibpPref = () => { try { return localStorage.getItem(IBP_KEY) || "t" } catch (e) { return "t" } };
function pickSteps(q) { return q.law && ibpPref() === "l" ? q.law : q.s }
/* أسماء الطريقتين: التكامل بالأجزاء (جدول/قانون) أو المساحة بين منحنيين (تكاملان منفصلان/تكامل الفرق) */
const swLab = q => q && q.mk === "sub" ? ["بالتعويض", "مشتقة الداخل"] : q && q.mk === "ar" ? ["∫∫ تكاملان منفصلان", "∫ تكامل الفرق"] : ["📋 بالجدول", "📐 بالقانون"];
function ibpSwitch(q) {
  if (!q || !q.law) return "";
  const m = ibpPref(), L = swLab(q);
  return `<div class="ibp-sw"><button class="${m === "t" ? "on" : ""}" onclick="A.ibp('t')">${L[0]}</button><button class="${m === "l" ? "on" : ""}" onclick="A.ibp('l')">${L[1]}</button></div>`;
}
/* الطريقتان داخل صفحة ثابتة (نتائج الاختبار): تبديل محلي دون إعادة رسم الصفحة */
function ibpBoth(q) {
  const hw = st => `<div class="handwriting">${st.map(z => stepHtml(z, 0, false)).join("")}</div>`;
  if (!q.law) return hw(q.s);
  if (q.mk === "sub") return subTwo(q);
  const m = ibpPref(), L = swLab(q);
  return `<div class="ibp-both" data-m="${m}"><div class="ibp-sw"><button class="${m === "t" ? "on" : ""}" onclick="A.ibpL(this,'t')">${L[0]}</button><button class="${m === "l" ? "on" : ""}" onclick="A.ibpL(this,'l')">${L[1]}</button></div><div class="ibp-t">${hw(q.s)}</div><div class="ibp-l">${hw(q.law)}</div></div>`;
}
/* v313: التكامل بالتعويض — الطريقتان متجاورتان كنموذج الأستاذ:
   يمين: الطريقة السريعة (الخارج مشتقة الداخل) · يسار: طريقة التعويض، وفي أقصى يسارها u وdu وdx */
function subTwo(q) {
  const one = st => st.map(z => stepHtml(z, 0, false)).join("");
  const lawN = q.law.filter(z => z.startsWith("%R:")).map(z => z.slice(3)), lawS = q.law.filter(z => !z.startsWith("%R:"));
  const uB = q.s.filter(z => z.startsWith("%R:")).map(z => z.slice(3)), ch = q.s.filter(z => !z.startsWith("%R:"));
  return `<div class="sub2"><div class="sub2-col sub2-q"><div class="sub2-h">⚡ الطريقة السريعة<small>الخارج مشتقة الداخل</small></div><div class="handwriting">${one(lawN)}${one(lawS)}</div></div>
    <div class="sub2-col sub2-s"><div class="sub2-h">🔁 طريقة التعويض</div><div class="sub2-in"><div class="handwriting sub2-c">${one(ch)}</div><div class="handwriting sub2-u">${one(uB)}</div></div></div></div>`;
}
/* خطوات الحل: ملاحظة (@)، أعمدة تعويض الأصفار (%COLS)، قسمة مطوّلة (%LD)، أو معادلة */
function colsHtml(cols) {
  return `<div class="zcols">${cols.map(c => `<div class="zcol">${c.map((l, i) => `<div class="zl${i === 2 ? " zr" : ""}">\\(${l}\\)</div>`).join("")}</div>`).join("")}</div>`;
}
function ldHtml(L) {
  const degs = []; for (let d = L.n; d >= 0; d--) degs.push(String(d));
  const cell = x => x ? `\\(${x}\\)` : "";
  const sg = c => c ? `<span class="sgn">${c.s === "-" ? "−" : "+"}</span>\\(${c.x}\\)` : "";
  let h = `<tr class="ldq"><td></td>${degs.map(d => `<td>${cell(L.q[d])}</td>`).join("")}</tr>`;
  h += `<tr class="ldm"><td class="ldv">\\(${L.div}\\)</td>${degs.map((d, k) => `<td class="ldt${k === 0 ? " first" : ""}">${cell(L.dvd[d])}</td>`).join("")}</tr>`;
  L.rows.forEach(r => {
    if (r.t === "p") h += `<tr class="ldp"><td></td>${degs.map(d => `<td>${sg(r.c[d])}</td>`).join("")}</tr>`;
    else h += `<tr class="ldr"><td></td>${degs.map(d => `<td>${cell(r.c[d])}</td>`).join("")}</tr>`;
  });
  return `<div class="ldwrap"><table class="ld">${h}</table></div>`;
}
/* بطاقة القاعدة: صيغة KaTeX، ومعها رسم خاص إذا طلبته الفكرة (rx) */
function trigCycle() {
  const arr = d => `<path d="${d}" marker-end="url(#tcAh)"/>`;
  return `<div class="tcyc" dir="ltr"><svg viewBox="0 0 300 230" aria-hidden="true"><defs><marker id="tcAh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#4338CA"/></marker></defs>
    <g fill="none" stroke="#8a1538" stroke-width="2.4" stroke-linecap="round">${arr("M112 30 Q62 34 50 84")}${arr("M48 140 Q58 192 108 200")}${arr("M192 200 Q242 192 252 140")}${arr("M250 84 Q238 34 188 30")}</g></svg>
    <span class="tn t">\\(\\sin kx\\)</span><span class="tn l">\\(-\\cos kx\\)</span><span class="tn b">\\(-\\sin kx\\)</span><span class="tn r">\\(\\cos kx\\)</span>
    <span class="tc">تكامل<br>الدوال المثلثية<small>في كل خطوة نقسم على \\(k\\)</small></span></div>`;
}
function ruleHtml(d) { return (d.rx === "trigcycle" ? trigCycle() : "") + `<div class="rule">\\[${d.r}\\]</div>` + (d.rn ? `<div class="rulenote">${d.rn}</div>` : "") }
const escA = t => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const stepHtml = (t, d, anim) => t.startsWith("%L:") ? `<div class="sl">${stepHtml(t.slice(3), d, anim)}</div>` : t.startsWith("%R:") ? `<div class="sd">${stepHtml(t.slice(3), d, anim)}</div>` : t === "%HR" ? `<hr class="dsep">` : t[0] === "@" ? `<p class="note">${t.slice(1)}</p>`
  : (t.startsWith("%TAB") || t.startsWith("%LAW")) && window.IMZ_IBP ? IMZ_IBP.html(t, d || 0, anim !== false)
  : t.startsWith("%GRAPH") && window.IMZ_GRAPH ? IMZ_GRAPH.html(t, d || 0, anim !== false)
  : t.startsWith("%COLS") ? colsHtml(JSON.parse(t.slice(5)))
  : t.startsWith("%LD") ? ldHtml(JSON.parse(t.slice(3)))
  : `<div class="eq" data-tex="${escA(t)}">\\[${t}\\]</div>`;
function toast(msg, btn, fn, ms) {
  const t = $("#toast"); t.innerHTML = esc(msg) + (btn ? ` <button>${esc(btn)}</button>` : ""); t.hidden = false;
  if (btn) t.querySelector("button").onclick = () => { t.hidden = true; fn && fn() };
  clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, ms || 3500);
}
function ytId(u) {
  if (!u) return ""; u = String(u).trim();
  const m = u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); if (m) return m[1];
  return /^[\w-]{11}$/.test(u) ? u : "";
}
function videoFor(n, kind, id) { const x = V[n] && V[n][kind]; return x ? ytId(x[id]) : "" }
function openVideo(vid, title, key) {
  if (!navigator.onLine) { toast("تحتاج اتصالاً بالإنترنت لمشاهدة الفيديو"); return }
  $("#vtitle").textContent = title || "";
  $("#vframe").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&rel=0&modestbranding=1&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(title)}"></iframe>`;
  $("#vmodal").hidden = false;
  P.vid[key] = (P.vid[key] || 0) + 1; saveP();
}
function closeVideo() { $("#vmodal").hidden = true; $("#vframe").innerHTML = "" }
$("#vclose").onclick = closeVideo;
$("#vmodal").onclick = e => { if (e.target.id === "vmodal") closeVideo() };

/* ---------- الشريط العلوي والتنقّل ---------- */
let parentRoute = "#/";
function setBar(title, parent) {
  $("#bar").hidden = false; $("#barTitle").textContent = title;
  parentRoute = parent; $("#barBack").disabled = !parent;
  $("#barHome").hidden = !parent || parent === "#/"; /* 🏠 يعيد للرئيسية بضغطة واحدة من أي مكان */
  { let o = $("#barOut"); if (TMODE() && !o) { o = document.createElement("button"); o.id = "barOut"; o.className = "bar-out"; o.title = "تسجيل خروج المعلم"; o.innerHTML = '<img class="boimg" src="icons/e/logout.webp" alt=""><small>خروج</small>'; o.onclick = () => A.tout(); $("#bar").appendChild(o) } if (o) o.hidden = !TMODE() }
  document.title = title + " — " + C.shortName;
  bnav();
}
$("#barBack").onclick = () => { if (parentRoute) location.hash = parentRoute };
$("#barHome").onclick = () => { location.hash = "#/" };
/* الشريط السفلي على الجوال: الرئيسية · تابع · فصلي · اختباراتي · تقريري */
/* «فصلي» يظهر فقط لمن هو داخل فصل، و«اختباراتي وواجباتي» لمن هو في فصل أو له اختبارات سابقة.
   تُحفظ آخر حالة معروفة على الجهاز فتظهر الصفحة فوراً، ثم تُحدَّث من الخادم */
const stuKey = k => "imz_" + k + "_" + ((B.student && B.student.code) || "");
const lsGet = k => { try { return localStorage.getItem(stuKey(k)) } catch (e) { return null } };
const lsSet = (k, v) => { try { localStorage.setItem(stuKey(k), v) } catch (e) {} };
function inClass() { if (!asgOK()) return false; if (MYC.d) return !!MYC.d.class; return lsGet("incls") === "1" }
function hasAsg() { if (ASG.list) return ASG.list.length > 0; return lsGet("hasasg") === "1" }
function showAsg() { return asgOK() && (inClass() || hasAsg()) }
function visSync() { /* بعد معرفة الحالة من الخادم: نحفظها ونعيد الرسم إن تغيّرت */
  const was = lsGet("incls") + "|" + lsGet("hasasg");
  if (MYC.d) lsSet("incls", MYC.d.class ? "1" : "0"); if (ASG.list) lsSet("hasasg", ASG.list.length ? "1" : "0");
  if (lsGet("incls") + "|" + lsGet("hasasg") !== was) { try { bnav() } catch (e) {} if ($("#gates") && !TMODE()) renderHome(); try { renderSide() } catch (e) {} }
}
function bnav() {
  const nv = $("#bnav"); if (!nv) return;
  if (!B.student || !P) { nv.hidden = true; document.body.classList.remove("hasbnav"); return }
  const r = location.hash || "#/", hc = homeContinue(), it = [["#/", '<img class="icimg" src="icons/e/home.webp" alt="">', "الرئيسية", r === "#/" || r === "#"]];
  if (TMODE()) { /* المعلم: لوحته فقط بدل أزرار الطالب (v304) */
    it.push(["teacher.html", '<img class="icimg" src="icons/teacher.webp" alt="">', "لوحة المعلم", false]);
    nv.innerHTML = it.map(([h, ic, t, on]) => `<a href="${h}" class="${on ? "on" : ""}"><span>${ic}</span><small>${t}</small></a>`).join("");
    nv.hidden = false; document.body.classList.add("hasbnav"); return;
  }
  it.push(["#/st", '<img class="icimg" src="icons/m/finals.webp" alt="">', "الوحدات", /^#\/(st|u|l|i|t|r|b|m|mz|q|x|fe|fe1|xp|lt)(\/|$)/.test(r)]);
  if (showAsg()) it.push(["#/as", "📝", "اختباراتي", /^#\/as/.test(r)]);
  it.push(["#/me", "📊", "تقريري", /^#\/me/.test(r)]);
  nv.innerHTML = it.map(([h, ic, t, on]) => `<a href="${h}" class="${on ? "on" : ""}"><span>${ic}</span><small>${t}</small></a>`).join("");
  nv.hidden = false; document.body.classList.add("hasbnav");
}
async function logout() {
  if (BROWSE()) return endBrowse(0);
  if (B.student && B.student.teacher) { try { sessionStorage.removeItem("imz_tmode") } catch (e) {} location.href = "teacher.html"; return }
  if (B.student && B.student.viewAs) { try { sessionStorage.removeItem("imz_vas") } catch (e) {} location.href = "teacher.html"; return }
  await sync(); await B.logout(); P = null; location.hash = "#/"; render() }
const TMODE = () => !!(B.student && B.student.teacher);
function teacherBanner() { return TMODE() ? `<div class="tbanner"><span><img class="emi" src="icons/teacher.webp" alt=""> <b>وضع المعلم</b> — كل المحتوى مفتوح، ولا تُسجَّل إجاباتك في تقارير الطلاب.</span><a class="btn sm" href="teacher.html">لوحة المعلم</a></div>` : "" }
/* شريط «تشاهد كـ فلان» — وضع العرض فقط */
function vasBar() {
  if (document.getElementById("vasbar")) return; document.body.classList.add("vmode");
  const at = B.vasAt ? new Date(B.vasAt).toLocaleString("ar-QA", { dateStyle: "medium", timeStyle: "short" }) : null;
  document.body.insertAdjacentHTML("afterbegin", `<div id="vasbar"><span>👁 تشاهد المنصة كـ <b>${esc(B.student.name)}</b> — للعرض فقط، لا يُحفظ شيء باسمه.${at ? ` <small>آخر تحديث لتقدّمه: ${at}</small>` : ` <small>لم يُرفع تقدّمه بعد — سيظهر بعد أن يفتح المنصة بالتحديث الجديد.</small>`}</span><button type="button" id="vasx">✕ خروج</button></div>`);
  document.getElementById("vasx").onclick = () => { try { sessionStorage.removeItem("imz_vas") } catch (e) {} if (window.opener) window.close(); location.href = "teacher.html" };
  window.addEventListener("imz-viewonly", () => toast("👁 للعرض فقط — لا يمكن الحل أو الإرسال باسم الطالب"));
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a[href^="class.html"]'); if (a) { e.preventDefault(); toast("فصولك وحصصك تجدها في لوحة المعلم ← ابدأ حصتك") } }, true);
}
function setLast(label) { P.last = { h: location.hash, label, t: Date.now() }; saveP() }


/* ---------- القائمة الجانبية ---------- */
/* الصور الرمزية: صور الطلاب والطالبات (p1..p9) */
const AVATARS = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => "p" + i);
/* حفظ الصورة في حساب الطالب ليراها الأستاذ */
function avPush() { try { if (B.sb && B.student && B.student.reg && !B.student.teacher && avSrc(P.avatar)) B.sb.rpc("student_set_avatar", { p_code: B.student.code, p_av: P.avatar }).then(() => {}, () => {}) } catch (e) {} }
/* آخر طالب دخل من هذا الجهاز: رقمه واسمه وصورته */
const lastStu = () => { try { const o = JSON.parse(localStorage.getItem("imz_last") || "null"); return o && o.phone ? o : null } catch (e) { return null } };
function lastAv() { try { const o = lastStu(); if (o && B.student && B.student.reg) { o.av = P && P.avatar || o.av; o.name = B.student.name || o.name; localStorage.setItem("imz_last", JSON.stringify(o)) } } catch (e) {} }
const avSrc = k => /^p[1-9]$/.test(k || "") ? "icons/av/" + k.slice(1) + ".webp" : null;
const DESK = matchMedia("(min-width:1000px)");
let SIDE_COLLAPSED = false, SIDE_USER = null, SIDE_OPEN_UNITS = null, SIDE_THEME = false;
function avatarHtml(cls) {
  const a = P && avSrc(P.avatar);
  return a ? `<span class="av img ${cls || ""}"><img src="${a}" alt=""></span>`
    : `<span class="av letter ${cls || ""}">${B.student.browse ? "👀" : esc((B.student.name || "؟").trim().charAt(0))}</span>`;
}
function semesterPct() { const ls = []; for (const U of Object.values(UNITS)) ls.push(...Object.keys(U.lessons)); return ls.length ? Math.round(ls.reduce((a, n) => a + lessonPct(n), 0) / ls.length) : 0 }
function lastLesson() { let n = null, t = 0; for (const k in (P.pos || {})) if ((P.pos[k].t || 0) > t && lessonOf(k)) { t = P.pos[k].t; n = k } return n }
function renderSide() {
  const el = $("#side");
  if (!B.student || !P) { el.hidden = true; document.body.classList.remove("hasside", "sidecol"); return }
  el.hidden = false; document.body.classList.add("hasside");
  const routeLesson = ((location.hash.match(/^#\/[lirtbq]\/(\d+\.\d+)/) || [])[1]) || null, cur = routeLesson || lastLesson();
  if (!SIDE_OPEN_UNITS) SIDE_OPEN_UNITS = {}; /* v273: كل الوحدات مطوية دائماً، وتُفتح بالضغط فقط */
  renderSide.rl = routeLesson;
  const sp = semesterPct(), ic = { 4: "u4", 5: "u5", 6: "u6", 7: "u7", 8: "u8" }; for (const k in ic) ic[k] = `<img class="sdui" src="${UIMG(ic[k])}" alt="">`;
  el.innerHTML = `<div class="sd-top">
      <button class="sd-av" onclick="A.avatar()" title="غيّر صورتك الرمزية">${avatarHtml("lg")}<span class="pen">✎</span></button>
      <div class="sd-who"><b>${esc(B.student.name)}</b><small>الفصل الثاني · ${sp}%</small></div>
      <button class="sd-col" onclick="A.sideToggle()" title="${SIDE_COLLAPSED && DESK.matches ? "فتح القائمة" : "طيّ القائمة"}">${SIDE_COLLAPSED && DESK.matches ? "»" : "«"}</button>
    </div>
    <nav class="sd-nav">
      <a class="sd-item dup ${!location.hash || location.hash === "#/" ? "on" : ""}" href="#/"><span class="si"><img class="icimg" src="icons/e/home.webp" alt=""></span><span class="st">الرئيسية</span></a>
      ${inClass() ? (() => { const ml = myMzLesson() || (cur && lessonOf(cur) && lessonOf(cur).mz ? cur : null); return `<a class="sd-item dup sd-mz ${location.hash === "#/mzh" ? "on" : ""}" href="#/mzh"><span class="si sdmzi">📒</span><span class="st">ملزمتي${ml ? `<small>آخر درس: ${ml}</small>` : ""}</span></a>` })() : ""}
      ${C.units.map(cu => {
        const U = UNITS[cu.u], open = !!SIDE_OPEN_UNITS[cu.u];
        if (!U) return `<div class="sd-unit soon"><span class="si">${ic[cu.u]}</span><span class="st">${esc(cu.name)}<small>قريباً</small></span></div>`;
        return `<div class="sd-unit u${cu.u} ${open ? "open" : ""}"><button class="sd-uh" onclick="A.sideUnit(${cu.u})" title="${esc(cu.name)}"><span class="si">${ic[cu.u]}</span><span class="st">${esc(cu.name)}<small>${esc(cu.title)}</small></span><span class="chev">${open ? "▾" : "‹"}</span></button>
          ${open ? `<div class="sd-ls">${cu.lessons.map(([n, t]) => { const L = U.lessons[n]; if (!L) return `<span class="sd-l soon"><span class="ln">${n}</span><span class="lt">${esc(t)}</span></span>`;
            const pc = lessonPct(n);
            return `<a class="sd-l ${n === routeLesson ? "on" : ""} ${n === cur && n !== routeLesson ? "cur" : ""}" href="#/l/${n}"><span class="ln">${pc >= 100 ? "✓" : n}</span><span class="lt">${esc(t)}<span class="lp"><i style="width:${pc}%"></i></span></span></a>` }).join("")}</div>` : ""}</div>`;
      }).join("")}
${showAsg() ? `<a class="sd-item dup ${location.hash.indexOf("#/as") === 0 ? "on" : ""}" href="#/as"><span class="si">📝</span><span class="st">اختباراتي وواجباتي</span></a>` : ""}
      ${TMODE() ? "" : `<a class="sd-item sd-fe sd-print ${location.hash.indexOf("#/fe") === 0 || /^#\/xl?\//.test(location.hash) ? "on" : ""}" href="#/fe"><span class="si">🎓</span><span class="st">الاختبارات السابقة</span></a>`}
      <a class="sd-item sd-mk${TMODE() ? " sd-print" : ""} ${location.hash.indexOf("#/lt") === 0 || location.hash.indexOf("#/p") === 0 ? "on" : ""}" href="${TMODE() ? "#/p" : "#/lt"}"><span class="si">📝</span><span class="st">${TMODE() ? "اطبع اختباراً لطلابك" : "أنشئ اختبارك"}</span></a>
      <a class="sd-item dup sd-me ${location.hash.indexOf("#/me") === 0 ? "on" : ""}" href="#/me"><span class="si">📊</span><span class="st">تقريري ودفتر أخطائي${errList().length ? ` <span class="errb">${errList().length}</span>` : ""}</span></a>
      ${(() => { try { return localStorage.getItem("imz_installed") === "1" || matchMedia("(display-mode: standalone)").matches } catch (e) { return false } })() || TMODE() ? "" : `<button class="sd-item sd-inst" onclick="A.install()"><span class="si">📲</span><span class="st">ثبّت التطبيق على جهازك</span></button>`}
    </nav>
    <div class="sd-th2 ${SIDE_THEME ? "open" : ""}"><button class="sd-item" onclick="A.sideTheme()"><span class="si">🎨</span><span class="st">ألوان المنصة</span><span class="chev">${SIDE_THEME ? "▾" : "‹"}</span></button>${SIDE_THEME ? `<div class="sd-theme"><span class="st"><span class="thc">${[["imz", "الامتياز", ["#2563EB", "#DB2777", "#059669", "#D97706", "#7C3AED"]], ["pastel", "باستيل", ["#9fb2f2", "#c9a3ee", "#9ed3bf", "#f6c27e", "#f2a7c6"]], ["new", "دافئ", ["#8a1538", "#1e4fb8", "#0f7a4f", "#b4541b", "#6d2f73"]], ["classic", "هادئ", ["#1E40AF", "#6D28D9", "#0F766E", "#EA580C", "#7C3AED"]]].map(([k, t, cs]) => `<button class="${themeNow() === k ? "on" : ""}" onclick="A.theme('${k}')"><b>${t}</b><span class="thsw2">${cs.map(c => `<i style="background:${c}"></i>`).join("")}</span></button>`).join("")}</span></span></div>` : ""}</div>
    <button class="sd-out" onclick="A.logout()"><span class="si"><img class="icimg" src="icons/e/logout.webp" alt=""></span><span class="st">${TMODE() ? "خروج من وضع المعلم" : "تسجيل الخروج"}</span></button>`;
  document.body.classList.toggle("sidecol", SIDE_COLLAPSED && DESK.matches);
  if (typeof renderSideClass === "function") try { renderSideClass() } catch (e) {}
}
function openDrawer(v) { document.body.classList.toggle("drawer", v); $("#scrim").hidden = !v }
$("#barMenu").onclick = () => openDrawer(true);
$("#scrim").onclick = () => openDrawer(false);
DESK.addEventListener("change", () => { openDrawer(false); renderSide() });

/* ---------- الشاشات ---------- */
const view = () => $("#view");

const goAfter = () => { let a = null; try { a = sessionStorage.getItem("imz_after"); sessionStorage.removeItem("imz_after") } catch (e) {} location.hash = a || "#/"; render() };
function renderLogin(err) {
  try { if (/^#\/l\/[\d.]+\/mz/.test(location.hash)) sessionStorage.setItem("imz_after", location.hash) } catch (e) {} /* v271: رمز QR من الملزمة يعود لصفحته بعد الدخول */
  /* رابط واحد للجميع: المعلم المسجَّل دخوله يذهب مباشرة إلى لوحته */
  const wantT = /[?&]login=t/.test(location.search);
  try { const t = JSON.parse(localStorage.getItem("imz-teacher-auth") || "null"); if (!wantT && !err && t && (t.access_token || t.refresh_token || t.currentSession)) { location.replace("teacher.html"); return } } catch (e) {}
  $("#bar").hidden = true; curLesson = null;
  view().innerHTML = `<div class="login lx"><div class="lxbg" aria-hidden="true">${["∫", "π", "Σ", "√", "dx", "∞", "lim", "f′", "e^x", "Δ", "θ", "∂"].map((t, i) => `<span style="--i:${i}">${t}</span>`).join("")}</div>
    <img src="icons/icon-192.png" alt="">
    <h1>${esc(C.appName)}</h1>
    <div class="t2">${esc(C.teacher)}</div>
    <div class="t3">${esc(C.grade)}</div>
    <div class="lstats" id="lstats" hidden></div>
    <form id="lf" autocomplete="off">
      ${B.hasSB ? `<div class="roles" role="tablist"><button type="button" class="on" data-role="s" role="tab"><img class="roleimg" src="icons/students.webp" alt=""> طالب</button><button type="button" data-role="t" role="tab"><img class="roleimg" src="icons/teacher.webp" alt=""> معلم</button></div><h2 class="lttl" id="lttl">تسجيل دخول الطالب</h2>` : ""}
      <div id="lstu">${B.hasSB ? `<div id="sph">${(() => { const lb = lastStu(); return lb ? `<div class="lxback" id="lxback">${avSrc(lb.av) ? `<img src="${avSrc(lb.av)}" alt="">` : `<span class="lxl">${esc((lb.name || "؟").trim().charAt(0))}</span>`}<div><b>مرحباً بعودتك${lb.name ? "، " + esc(lb.name.split(" ")[0]) : ""} 👋</b><small dir="ltr">${esc(lb.phone)}</small></div><button type="button" class="lnk" id="notme">ليس أنا؟</button></div>` : "" })()}
        <div id="sphw" ${lastStu() ? "hidden" : ""}><label for="sphone">رقم جوالك</label>
        <input id="sphone" class="codein tin" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="مثال: 55123456" value="${esc((lastStu() || {}).phone || "")}"></div>
        <label style="margin-top:8px">رمزك السري (4 أرقام)</label>
        <div class="pinrow"><div class="pinb" dir="ltr">${[0, 1, 2, 3].map(i => `<input class="pinc" type="password" inputmode="numeric" maxlength="1" autocomplete="${i ? "off" : "one-time-code"}" aria-label="الرقم ${i + 1}">`).join("")}</div><button type="button" class="peye" id="seye" aria-label="إظهار"><img class="eyi" src="icons/e/eye.webp" alt=""></button></div>
        <input id="spin" type="hidden">
        <input type="checkbox" id="srem" checked hidden><div class="lrow lrow1"><button type="button" class="lnk" id="sforgot">نسيت الرمز السري؟</button></div></div>` : ""}
        <div id="scode" ${B.hasSB ? "hidden" : ""}><label for="code">رمز الدخول الخاص بك</label>
        <input id="code" class="codein" inputmode="text" autocapitalize="characters" spellcheck="false" maxlength="16" placeholder="الرمز"></div></div>
      <div id="ltea" hidden><label for="temail">البريد الإلكتروني للمعلم</label>
      <input id="temail" class="codein tin" type="email" dir="ltr" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="teacher@example.com">
      <label for="tpass" style="margin-top:8px">كلمة المرور</label>
      <div class="pwrap"><input id="tpass" class="codein tin" type="password" dir="ltr" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="كلمة المرور"><button type="button" class="peye" id="peye" aria-label="إظهار كلمة المرور"><img class="eyi" src="icons/e/eye.webp" alt=""></button></div></div>
      <div class="err" id="lerr">${err ? esc(err) : ""}</div>
      <button class="btn primary block lg" id="lbtn">دخول</button>
      ${B.hasSB ? `<div id="sreg" class="lnew2"><button type="button" class="lxreg" onclick="renderRegister()">✨ طالب جديد؟ <b>أنشئ حسابك وادخل فوراً</b></button></div>
      <button type="button" class="lxbrowse" onclick="startBrowse()">👀 تصفّح المنصة دون تسجيل</button>
      ${B.LS.get("imz_guest", null) ? `<button type="button" class="lnk lxg" id="toguest">👤 دخول الضيف من هذا الجهاز</button>` : ""}
      ` : ""}
    </form>
    <div class="lxtag">كل فكرة تتقنها خطوة نحو الامتياز ✨</div>
    <div class="lxfeat"><span><img class="fimg" src="icons/e/ideas.webp" alt="">أفكار متدرجة</span><span><img class="fimg" src="icons/e/solve.webp" alt="">حل وتصحيح</span><span><img class="fimg" src="icons/e/follow.webp" alt="">متابعة وتقارير</span></div>
    <a class="lxpriv" href="privacy.html">🔒 سياسة الخصوصية</a>
    ${B.mode !== "firebase" && !B.hasSB && !(C.students || []).length ? `<div class="demo">وضع التجربة: جرّب الرمز <b class="ltr">${esc(C.demoStudents[0].code)}</b> — التقدّم يُحفظ على هذا الجهاز فقط.</div>` : ""}
  </div>`;
  let role = "s", smode = B.hasSB ? "phone" : "code";
  const kicked = B.LS.get("imz_kicked", null); if (kicked) { B.LS.del("imz_kicked"); $("#lerr").textContent = kicked === "suspended" ? "تم إيقاف حسابك. تواصل مع الأستاذ." : "لم يعد حسابك مفعّلاً. تواصل مع الأستاذ." }
  const reg = B.LS.get("imz_reg", null); if (reg && $("#sphone")) { $("#sphone").value = reg.phone; if (!err && !kicked) $("#lerr").innerHTML = `<span class="okmsg">⏳ طلب تسجيلك أُرسل. ادخل برقمك ورمزك بعد موافقة الأستاذ.</span>` }
  if (B.publicStats) B.publicStats().then(st => { const min = C.statsMin == null ? 30 : C.statsMin, e = $("#lstats"); if (!st || !e || (st.students || 0) < min) return;
    const f = n => Number(n || 0).toLocaleString("en-US"); e.innerHTML = `<span>🚀 <b>${f(st.students)}</b> طالباً انضموا</span><span>👀 <b>${f(st.visits)}</b> زيارة</span>`; e.hidden = false });
  if ($("#sforgot")) $("#sforgot").onclick = async () => {
    const ph = $("#sphone").value; if (B.normPhone(ph).length < 10) { $("#lerr").textContent = "اكتب رقم جوالك أولاً، ثم اضغط «نسيت الرمز السري؟»."; $("#sphone").focus(); return }
    const k = "imz_forgot_" + B.normPhone(ph); if (B.LS.get(k, 0) > Date.now() - 10 * 60000) { $("#lerr").innerHTML = `<span class="okmsg">طلبك أُرسل للأستاذ. سيرسل لك رمزاً جديداً على واتساب.</span>`; return }
    try { await B.forgotPin(ph); B.LS.set(k, Date.now()); $("#lerr").innerHTML = `<span class="okmsg">✅ وصل طلبك للأستاذ. سيرسل لك رمزاً سرياً جديداً على واتساب.</span>` }
    catch (x) { $("#lerr").textContent = x.message === "offline" ? "لا يوجد اتصال بالإنترنت." : "تعذّر إرسال الطلب. تواصل مع الأستاذ." }
  };
  if ($("#seye")) $("#seye").onclick = () => { const bx = [...document.querySelectorAll(".pinc")], show = bx[0].type === "password"; bx.forEach(x => x.type = show ? "text" : "password"); $("#seye").innerHTML = show ? '<img class="eyi" src="icons/e/eyeoff.webp" alt="">' : '<img class="eyi" src="icons/e/eye.webp" alt="">' };
  /* خانات الرمز السري الأربع: انتقال تلقائي، ولصق، ودخول تلقائي بعد الرقم الرابع */
  { const bx = [...document.querySelectorAll(".pinc")]; const sync = () => { $("#spin").value = bx.map(x => x.value).join("") };
    const digit = v => String(v || "").replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/\D/g, "");
    bx.forEach((x, i) => {
      x.addEventListener("input", () => { const d = digit(x.value); if (d.length > 1) { d.slice(0, 4 - i).split("").forEach((c, j) => bx[i + j].value = c); } else x.value = d; sync();
        const nx = bx.findIndex(y => !y.value); if (nx >= 0 && x.value) bx[nx].focus(); else if (nx < 0) { x.blur(); if (B.normPhone($("#sphone").value)) $("#lf").requestSubmit() } });
      x.addEventListener("keydown", e => { if (e.key === "Backspace" && !x.value && i) { bx[i - 1].value = ""; bx[i - 1].focus(); sync(); e.preventDefault() } });
      x.addEventListener("paste", e => { const d = digit((e.clipboardData || window.clipboardData).getData("text")); if (d) { e.preventDefault(); d.slice(0, 4).split("").forEach((c, j) => { if (bx[j]) bx[j].value = c }); sync(); (bx[Math.min(d.length, 4) - 1] || bx[0]).focus(); if (d.length >= 4 && B.normPhone($("#sphone").value)) $("#lf").requestSubmit() } });
      x.addEventListener("focus", () => x.select());
    });
    if ($("#notme")) $("#notme").onclick = () => { try { localStorage.removeItem("imz_last") } catch (e) {} $("#lxback").remove(); $("#sphw").hidden = false; $("#sphone").value = ""; $("#sphone").focus() };
    if (lastStu() && bx[0]) setTimeout(() => bx[0].focus(), 50) }
  if ($("#tocode")) $("#tocode").onclick = () => { smode = smode === "code" ? "phone" : "code"; $("#sph").hidden = smode === "code"; $("#scode").hidden = smode !== "code"; $("#tocode").textContent = smode === "code" ? "الدخول برقم الجوال" : "لديّ رمز دخول من الأستاذ"; $("#lerr").textContent = "" };
  if ($("#peye")) $("#peye").onclick = () => { const i = $("#tpass"); i.type = i.type === "password" ? "text" : "password"; $("#peye").innerHTML = i.type === "password" ? '<img class="eyi" src="icons/e/eye.webp" alt="">' : '<img class="eyi" src="icons/e/eyeoff.webp" alt="">' };
  document.querySelectorAll(".roles [data-role]").forEach(r => r.onclick = () => {
    role = r.dataset.role; document.querySelectorAll(".roles [data-role]").forEach(x => x.classList.toggle("on", x === r)); $("#lf").classList.toggle("lft", role === "t");
    $("#lstu").hidden = role !== "s"; $("#ltea").hidden = role !== "t"; $("#lerr").textContent = ""; if ($("#sreg")) $("#sreg").hidden = role !== "s";
    $("#lbtn").textContent = role === "t" ? "دخول لوحة المعلم" : "دخول"; (role === "t" ? $("#temail") : smode === "code" ? $("#code") : $("#sphone")).focus();
    if ($("#lttl")) $("#lttl").textContent = role === "t" ? "دخول المعلم" : "تسجيل دخول الطالب";
    if ($("#toteach")) $("#toteach").textContent = role === "t" ? "🎓 دخول الطالب" : "👨‍🏫 دخول المعلم";
    if ($("#tocode")) $("#tocode").hidden = role === "t";
  });
  if ($("#toguest")) $("#toguest").onclick = () => renderGuest();
  if ($("#toteach")) { $("#toteach").hidden = true; const sp = $("#toteach").nextElementSibling; if (sp && sp.tagName === "SPAN") sp.hidden = true } /* الاختيار بين طالب ومعلم صار في الأعلى */
  document.querySelectorAll(".roles [data-role]").forEach(r => r.addEventListener("click", () => { if ($("#toguest")) $("#toguest").hidden = r.dataset.role === "t"; const f = document.querySelector(".lfoot"); if (f) f.hidden = r.dataset.role === "t" }));
  if (wantT && document.querySelector('.roles [data-role="t"]')) document.querySelector('.roles [data-role="t"]').click();
  if ($("#toteach")) $("#toteach").onclick = () => document.querySelector(`.roles [data-role="${role === "t" ? "s" : "t"}"]`).click();
  $("#lf").onsubmit = async e => {
    e.preventDefault(); const b = $("#lbtn"); b.disabled = true; b.textContent = "جارٍ الدخول…"; $("#lerr").textContent = "";
    if (role === "t") {
      try { await B.teacherLogin($("#temail").value, $("#tpass").value); location.href = "teacher.html" }
      catch (x) { const msg = String(x && x.message || ""); $("#lerr").textContent = /invalid|credentials/i.test(msg) ? "البريد أو كلمة المرور غير صحيحة." : /confirm/i.test(msg) ? "الحساب غير مؤكَّد في Supabase." : /fetch|network/i.test(msg) ? "تعذّر الاتصال. تحقق من الإنترنت." : "تعذّر الدخول: " + msg; b.disabled = false; b.textContent = "دخول لوحة المعلم" }
      return;
    }
    if (smode === "phone") {
      const ph = $("#sphone").value, pin = $("#spin").value;
      if (!B.normPhone(ph) || !pin) { $("#lerr").textContent = "اكتب رقم جوالك ورمزك السري."; b.disabled = false; b.textContent = "دخول"; return }
      try { await B.phoneLogin(ph, pin, $("#srem").checked); try { const o = lastStu() || {}; localStorage.setItem("imz_last", JSON.stringify({ phone: B.normPhone(ph), name: B.student.name, av: o.phone === B.normPhone(ph) ? o.av : null })) } catch (e) {} await startSession(); goAfter() }
      catch (x) {
        const m = { none: "هذا الرقم غير مسجّل. اضغط «سجّل الآن» أولاً.", wrong: "الرمز السري غير صحيح.", pending: "⏳ طلبك قيد المراجعة. ستتمكن من الدخول بعد موافقة الأستاذ.", rejected: "لم يُقبل طلب تسجيلك. تواصل مع الأستاذ.",
          suspended: "حسابك موقوف. تواصل مع الأستاذ.", locked: "محاولات خاطئة كثيرة. حاول بعد 15 دقيقة.", offline: "لا يوجد اتصال بالإنترنت.", server: "تعذّر الاتصال بالخادم. حاول بعد قليل." }[x.message] || "تعذّر الدخول.";
        $("#lerr").textContent = m; b.disabled = false; b.textContent = "دخول";
        if (x && x.message === "wrong") { const pb = document.querySelector(".pinb"); if (pb) { pb.classList.remove("shake"); void pb.offsetWidth; pb.classList.add("shake"); document.querySelectorAll(".pinc").forEach(y => y.value = ""); $("#spin").value = ""; const f = document.querySelector(".pinc"); if (f) f.focus() } }
      }
      return;
    }
    try { await B.login($("#code").value); await startSession(); goAfter() }
    catch (x) {
      const m = { empty: "اكتب رمز الدخول أولاً.", badcode: "الرمز غير صحيح. تأكد منه وحاول مرة أخرى.", inactive: "هذا الحساب موقوف. تواصل مع الأستاذ.", noprofile: "الحساب غير مكتمل. تواصل مع الأستاذ.", network: "لا يوجد اتصال بالإنترنت. أول دخول يحتاج اتصالاً." }[x.message] || "تعذّر الدخول، حاول مرة أخرى.";
      $("#lerr").textContent = m; b.disabled = false; b.textContent = "دخول";
    }
  };
}


/* ---------- دخول الضيف: الاسم فقط، ثم موافقة الأستاذ ---------- */
function renderGuest(msg) {
  $("#bar").hidden = true;
  const g = B.LS.get("imz_guest", null);
  if (g) {
    view().innerHTML = `<div class="login lx"><div class="lxbg" aria-hidden="true">${["∫", "π", "Σ", "√", "dx", "∞", "lim", "f′", "e^x", "Δ", "θ", "∂"].map((t, i) => `<span style="--i:${i}">${t}</span>`).join("")}</div><div class="gl-ic">👤</div><h1>دخول الضيف</h1>
      <div class="card gwait"><p>مرحباً <b>${esc(g.name)}</b> 👋</p><p>⏳ طلبك وصل إلى الأستاذ. ستدخل المنصة من هذا الجهاز بعد موافقته.</p>
      <div class="err" id="gerr">${msg ? esc(msg) : ""}</div>
      <button class="btn primary block lg" id="gchk">🔄 ادخل الآن</button>
      <button type="button" class="lnk" id="gnew">ليس اسمي؟ أرسل طلباً جديداً</button></div>
      <button type="button" class="lnk" onclick="renderLogin()">‹ العودة</button></div>`;
    const go = async quiet => { const b = $("#gchk"); if (!b) return; b.disabled = true;
      try { await B.guestLogin(); clearInterval(renderGuest._t); await startSession(); goAfter() }
      catch (x) { b.disabled = false; if (quiet) return; const m = { pending: "⏳ لم يوافق الأستاذ بعد. حاول بعد قليل.", rejected: "لم يوافق الأستاذ على طلبك.", suspended: "تم إيقاف حساب الضيف.", none: "انتهى طلبك. أرسل طلباً جديداً.", offline: "لا يوجد اتصال بالإنترنت." }[x.message] || "تعذّر الاتصال، حاول مرة أخرى.";
        if (x.message === "none" || x.message === "rejected") return renderGuest(m); $("#gerr").textContent = m } };
    $("#gchk").onclick = () => go(false);
    $("#gnew").onclick = () => { B.LS.del("imz_guest"); renderGuest() };
    clearInterval(renderGuest._t); renderGuest._t = setInterval(() => { if (!$("#gchk")) return clearInterval(renderGuest._t); go(true) }, 20000);
    return;
  }
  /* لم يعد هناك طلب دخول كضيف: كل الطلاب يسجّلون، والأستاذ يختار الصفة */
  return renderLogin(msg || "");
  view().innerHTML = `<div class="login"><div class="gl-ic">👤</div><h1>دخول الضيف</h1><div class="t2">${esc(C.teacher)}</div>
    <form id="gf" autocomplete="off" class="card"><label for="gname">اكتب اسمك</label><input id="gname" class="codein tin" maxlength="60" placeholder="مثال: أحمد علي">
    <p class="sub" style="font-size:.85rem">بدون رقم جوال أو رمز سري. يصل اسمك إلى الأستاذ، وبعد موافقته تدخل من هذا الجهاز ويُفتح لك ثلث محتوى المنصة.</p>
    <div class="err" id="gerr">${msg ? esc(msg) : ""}</div><button class="btn primary block lg" id="gbtn">أرسل طلب الدخول</button></form>
    <button type="button" class="lnk" onclick="renderLogin()">‹ العودة</button></div>`;
  $("#gf").onsubmit = async e => {
    e.preventDefault(); const n = $("#gname").value.trim(); if (n.length < 2) { $("#gerr").textContent = "اكتب اسمك."; return }
    const b = $("#gbtn"); b.disabled = true; b.textContent = "جارٍ الإرسال…";
    try { await B.guestRequest(n); renderGuest() }
    catch (x) { b.disabled = false; b.textContent = "أرسل طلب الدخول"; $("#gerr").textContent = x.message === "offline" ? "لا يوجد اتصال بالإنترنت." : x.message === "busy" ? "طلبات كثيرة بانتظار الأستاذ، حاول لاحقاً." : "تعذّر إرسال الطلب." }
  };
}

/* ---------- تسجيل طالب جديد (ينتظر موافقة الأستاذ) ---------- */
function renderRegister() {
  $("#bar").hidden = true;
  view().innerHTML = `<div class="login lx"><div class="lxbg" aria-hidden="true">${["∫", "π", "Σ", "√", "dx", "∞", "lim", "f′", "e^x", "Δ", "θ", "∂"].map((t, i) => `<span style="--i:${i}">${t}</span>`).join("")}</div>
    <img src="icons/icon-192.png" alt="">
    <h1>${esc(C.appName)}</h1>
    <div class="t2">${esc(C.teacher)}</div>
    <form id="rf" autocomplete="off">
      <div class="atabs"><button type="button" onclick="renderLogin()">دخول</button><button type="button" class="on">🆕 حساب جديد</button></div>
      <label for="rname">اسمك الثلاثي</label><input id="rname" class="codein tin" maxlength="60" placeholder="مثال: أحمد علي محمد">
      <label for="rphone" style="margin-top:8px">رقم جوالك (واتساب)</label><input id="rphone" class="codein tin" type="tel" inputmode="tel" dir="ltr" placeholder="مثال: 55123456">
      <label for="rparent" style="margin-top:8px">رقم جوال ولي الأمر (واتساب)</label><input id="rparent" class="codein tin" type="tel" inputmode="tel" dir="ltr" placeholder="مثال: 66123456">
      <label for="rpin" style="margin-top:8px">اختر رمزاً سرياً من 4 أرقام</label><input id="rpin" class="codein tin" type="password" inputmode="numeric" dir="ltr" maxlength="8" placeholder="اكتب 4 أرقام">
      <label for="rpin2" style="margin-top:8px">أعد كتابة الرمز السري</label><input id="rpin2" class="codein tin" type="password" inputmode="numeric" dir="ltr" maxlength="8" placeholder="اكتب 4 أرقام">
      <p class="sub" style="font-size:.8rem;margin:8px 0 0">احفظ رمزك السري — ستدخل به مع رقم جوالك. رقم ولي الأمر يُستخدم لإرسال تقارير مستواك فقط.</p>
      <div class="err" id="rerr"></div>
      <button class="btn primary block lg" id="rbtn">✨ أنشئ حسابي وادخل</button>
      <button type="button" class="lnk" onclick="renderLogin()">لديّ حساب — العودة للدخول</button>
    </form></div>`;
  $("#rf").onsubmit = async e => {
    e.preventDefault(); const b = $("#rbtn"), er = $("#rerr"); er.textContent = "";
    const name = $("#rname").value.trim(), ph = $("#rphone").value, pa = $("#rparent").value, pin = $("#rpin").value.replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).trim();
    if (name.split(/\s+/).length < 2) return er.textContent = "اكتب اسمك الثلاثي.";
    if (B.normPhone(ph).length < 10) return er.textContent = "رقم جوالك غير صحيح.";
    if (B.normPhone(pa).length < 10) return er.textContent = "رقم جوال ولي الأمر غير صحيح.";
    if (B.normPhone(ph) === B.normPhone(pa)) return er.textContent = "رقم ولي الأمر يجب أن يختلف عن رقمك.";
    if (!/^\d{4,8}$/.test(pin)) return er.textContent = "الرمز السري 4 أرقام على الأقل.";
    if (pin !== $("#rpin2").value.replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).trim()) return er.textContent = "الرمزان غير متطابقين.";
    b.disabled = true; b.textContent = "جارٍ الإرسال…";
    try {
      await B.register(name, ph, pa, pin);
      try { await B.phoneLogin(ph, pin, true); try { localStorage.setItem("imz_last", JSON.stringify({ phone: B.normPhone(ph), name: B.student.name, av: null })) } catch (e) {} await startSession(); location.hash = "#/"; render(); toast("🎉 أهلاً " + esc(name.split(/\s+/)[0]) + "! تم إنشاء حسابك"); return } catch (e) {}
      view().innerHTML = `<div class="login lx"><img src="icons/icon-192.png" alt=""><h1>✅ تم إرسال طلبك</h1>
        <p class="sub" style="text-align:center;line-height:1.9">شكراً ${esc(name.split(/\s+/)[0])}! طلبك الآن عند الأستاذ للمراجعة.<br>بعد الموافقة ادخل برقم جوالك <b class="ltr">${esc(B.normPhone(ph))}</b> ورمزك السري.</p>
        <button class="btn primary block lg" onclick="renderLogin()">العودة لصفحة الدخول</button></div>`;
    } catch (x) {
      er.textContent = { exists: "هذا الرقم مسجّل ومقبول مسبقاً — ادخل برقمك ورمزك.", suspended: "هذا الحساب موقوف. تواصل مع الأستاذ.", same: "رقم ولي الأمر يجب أن يختلف عن رقمك.", invalid: "تأكد من البيانات المدخلة.",
        full: "طلبات التسجيل كثيرة الآن. تواصل مع الأستاذ.", offline: "لا يوجد اتصال بالإنترنت.", server: "تعذّر الاتصال بالخادم. هل أعدّ الأستاذ التسجيل؟" }[x.message] || "تعذّر إرسال الطلب.";
      b.disabled = false; b.textContent = "✨ أنشئ حسابي وادخل";
    }
  };
}
window.renderRegister = renderRegister; window.renderLogin = () => renderLogin();
/* الوحدات تُحمَّل في الخلفية من الإقلاع؛ الدخول ينتظرها، وصفحة الدخول لا تنتظر */
let UREADY = Promise.resolve();
async function startSession() { await UREADY; if (!B.student.viewAs) setTimeout(() => { try { lastAv() } catch (e) {} }, 3000);
  const local = B.loadLocal(); const remote = await B.loadRemote();
  P = migIdeas(mergeP(migIdeas(local), migIdeas(remote))); B.saveLocal(P);
  if (B.student.viewAs) { if (!P.avatar && B.student.avatar) P.avatar = B.student.avatar; vasBar() }
  else if (remote && local && JSON.stringify(remote).length !== JSON.stringify(P).length) { dirty = true; setTimeout(() => sync(true), 4000) } /* دمج جهازين: نرفع النسخة المدمجة */
  else if (!remote && local) { dirty = true; setTimeout(() => sync(true), 4000) } /* أول رفع للتقدّم */
  if (asgOK()) { const k0 = String(NCL()) + inClass(); mycFetch(true).then(() => { renderSideClass(); mycCard(); accInfo(); if (String(NCL()) + inClass() !== k0 && B.student) render() }), mycLoop() }
}

function homeContinue() {
  /* الدرس الذي عمل فيه الطالب مؤخراً، وإلا أول درس في أول وحدة جاهزة */
  let n = null, t = 0;
  for (const k in (P.pos || {})) if ((P.pos[k].t || 0) > t && lessonOf(k)) { t = P.pos[k].t; n = k }
  if (!n) return null; /* طالب جديد: لا يظهر شيء */
  const ps = P.pos[n], L = lessonOf(n);
  if (ps.kind === "book" && ps.id && L.book && L.book.q[ps.id]) return { h: "#/b/" + n + "/" + ps.id, label: "الدرس " + n + " — تمرين " + L.book.q[ps.id].l + " من الكتاب" };
  if (ps.i && L.ideas && L.ideas[ps.i - 1]) return { h: "#/t/" + n + "/" + ps.i + "/" + (ps.l || 1) + (ps.q ? "/" + ps.q : ""), label: "الدرس " + n + " — " + L.ideas[ps.i - 1].n };
  return { h: "#/l/" + n, label: "الدرس " + n };
}
function weekStats() {
  const now = new Date(); let days = 0, sec = 0;
  for (let k = 0; k < 7; k++) { const d = new Date(now); d.setDate(now.getDate() - k);
    const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    if (P.days[key]) { days++; sec += P.days[key] } }
  let ideas = 0; for (const k in P.att) if (P.att[k].r === 1) ideas++; /* عدد الأسئلة المحلولة صحيحاً */
  return { days, min: Math.round(sec / 60), ideas };
}
/* بطاقة وحدة: رسمة + شارة الوحدة + العنوان + التقدّم */
function uCard(cls, href, img, badge, title, meta, pc, done) {
  return `<button class="unit uim ${cls} ${done ? "udone" : ""}" onclick="location.hash='${href}'">${img ? `<img class="uimg" src="${img}" alt="">` : ""}<span class="ubx"><span class="un">${badge}${done ? ' <em class="uok">✓</em>' : ""}</span><b>${title}</b><small>${meta}</small></span><div class="prog"><i style="width:${pc}%"></i></div></button>`;
}
/* =================================================================
   الصفحة الأولى: ترحيب + «مهمتك الآن» + ثلاثة أبواب فقط
   ================================================================= */
/* ===== تواصل مع الأستاذ (واتساب) — للطالب غير المسجّل في فصل ===== */
const TPHONE = "97455743944";
function contactHtml() {
  const nm = (B.student && B.student.name) || "", msg = `السلام عليكم أستاذ أحمد، أنا ${nm}${C.grade ? " (" + C.grade + ")" : ""}. أرغب في الانضمام إلى أحد الفصول.`;
  return `<a class="tcontact" href="https://wa.me/${TPHONE}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><span class="tci">💬</span><span class="tct"><b>تواصل مع الأستاذ</b><small>لستَ ضمن فصل حالياً؟ راسل الأستاذ على واتساب للانضمام إلى فصل أو حجز حصة</small></span><em>‹</em></a>`;
}
/* ===== فيديوهات الدرس (روابط تليجرام أو يوتيوب) — يضيفها المعلم ويراها الطلاب ===== */
let LV = null, LVP = null;
function lvLoad(force) {
  if (LV && !force) return Promise.resolve(LV); if (LVP && !force) return LVP;
  LVP = (async () => { try { const c = (TMODE() && B.teacherClient && B.teacherClient()) || B.sb; const { data, error } = await c.from("lesson_videos").select("lesson,links"); if (error) throw error; LV = {}; (data || []).forEach(r => { LV[r.lesson] = Array.isArray(r.links) ? r.links : [] }) } catch (e) { LV = LV || {}; LV._err = 1 } LVP = null; return LV })();
  return LVP;
}
/* v328: فيديو لكل سؤال في الملزمة (روابط تليجرام) — تُحفظ في نفس جدول فيديوهات الدرس بعنصر {q, u} */
const QV0 = { "4.3": { n10: "https://t.me/c/3038522806/136" } }; /* روابط مبدئية — ما يضيفه المعلم من المنصة يُضاف إليها */
function qvOf(n, id) { const x = ((LV || {})[n] || []).find(y => y && y.q === id && y.u); return x ? x.u : (QV0[n] || {})[id] || "" }
function qvCount(n, ids) { return ids.filter(id => qvOf(n, id)).length }
function tgInvite() { const x = ((LV || {})._channel || [])[0]; return x && x.u || "" }
function qvBtn(n, id) { const u = qvOf(n, id), TM = TMODE();
  return (u ? `<button class="btn sm qvb" onclick="A.qvOpen('${n}','${id}')">🎬 شرح بالفيديو</button>` : "") + (TM ? `<button class="btn sm qve" onclick="A.qvEdit('${n}','${id}')" title="${u ? "تعديل رابط فيديو هذا السؤال" : "أضف رابط فيديو لهذا السؤال"}">🎬 ${u ? "✏️" : "+"}</button>` : "") }
async function lvFill(n) {
  const el = $("#lvid"); if (!el) return; const V0 = await lvLoad(); const el2 = $("#lvid"); if (!el2 || curLesson !== n) return;
  const all = (V0[n] || []).filter(x => x && x.u), links = all.filter(x => !x.q), TM = TMODE();
  const L0 = lessonOf(n), qmap = L0 && L0.mz ? mzPages(L0).map(pp => ({ pg: pp.pg, ids: pp.ids.filter(id => qvOf(n, id)) })).filter(pp => pp.ids.length) : [];
  let h = (qmap.length ? `<div class="lvh">🎬 أسئلة الملزمة المشروحة بالفيديو</div><div class="qvl">${qmap.map(pp => `<div class="qvp"><b>ص ${pp.pg}</b>${pp.ids.map(id => `<a class="qvq" href="#/l/${n}/mz/${pp.pg}/${id}">س${esc(L0.mz.q[id].l)}</a>`).join("")}</div>`).join("")}</div>
    <p class="qvtg">📢 الفيديوهات في قناة الأستاذ على تليجرام${tgInvite() ? ` — <a href="${esc(tgInvite())}" target="_blank" rel="noopener">اشترك في القناة</a>` : ""}</p>` : "") + (links.length ? `<div class="lvh">🎬 شرح الدرس بالفيديو</div><div class="lvl">${links.map((x, k) => `<button class="lvb ${lockedL(n) ? "glk" : ""}" onclick="${lockedL(n) ? "A.ncl()" : `A.lvOpen('${n}',${k})`}"><span>▶️</span><b>${esc(x.t || (links.length > 1 ? "الجزء " + (k + 1) : "شاهد شرح الدرس"))}</b><small>${/t\.me|telegram/i.test(x.u) ? "تليجرام" : /youtu/i.test(x.u) ? "يوتيوب" : "رابط"}</small></button>`).join("")}</div>` : "");
  if (TM) h += `<details class="lved"><summary>🎬 فيديوهات الدرس (${links.length}) <span class="lvedit">✏️ ${links.length ? "تعديل" : "إضافة"}</span> <small>· يظهر لك فقط</small></summary>
      <p class="small">ضع كل رابط في سطر. ويمكنك كتابة عنوان قبله ثم علامة | مثل: <b dir="ltr">الحصة الأولى | https://t.me/c/123/45</b><br><b>لفيديو سؤال من الملزمة</b> اكتب رقم السؤال (ورقم الصفحة إن تكرر الرقم): <b dir="ltr">س8 | https://t.me/c/123/136</b> أو <b dir="ltr">ص29 س8 | https://t.me/c/123/136</b></p>
      <textarea id="lvta" dir="ltr" rows="5" placeholder="https://t.me/...">${esc(all.map(x => (x.q && L0 && L0.mz.q[x.q] ? "ص" + L0.mz.q[x.q].pg + " س" + L0.mz.q[x.q].l + " | " : x.t ? x.t + " | " : "") + x.u).join("\n"))}</textarea>
      <div class="lvinv"><label>📢 رابط دعوة القناة (يظهر للطلاب ليشتركوا): <input id="lvinv" dir="ltr" placeholder="https://t.me/+..." value="${esc(tgInvite())}"></label></div>
      <div class="lvact"><button class="btn primary" onclick="A.lvSave('${n}')">💾 احفظ للطلاب</button>${V0._err ? `<small class="lverr">تعذّر تحميل الروابط — هل نُفّذ ملف SQL الخاص بهذا التحديث؟</small>` : ""}</div></details>`;
  el2.innerHTML = h; el2.hidden = !h;
}
/* ===== v271: صفحة «ملزمتي» لطالب الفصل ===== */
async function renderMyMz() {
  curLesson = null; setBar("📒 ملزمتي", "#/"); view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
  const CU = (C.units || []).filter(cu => cu.file); await Promise.all(CU.map(cu => loadUnit(cu.u).catch(() => null)));
  const d = inClass() ? await mycFetch() : null; if (location.hash !== "#/mzh") return;
  const ml = myMzLesson(), last = ml && P.mzl[ml], lq = last && lessonOf(ml) && lessonOf(ml).mz.q[last.id];
  const HW = ((d && d.hw) || []).filter(x => lessonOf(x.lesson) && (x.pages || []).length).map(x => { const [r, t] = hwDone(x.lesson, x.pages); return Object.assign({ r, t, ok: t && r >= t }, x) });
  const open = HW.filter(x => !x.ok), done = HW.filter(x => x.ok);
  const hwCard = x => { const pg = x.pages.slice().sort((a, b) => a - b); return `<a class="mzhw ${x.ok ? "ok" : ""}" href="#/l/${x.lesson}/mz/${pg[0]}"><span class="hwi">${x.ok ? "✅" : "📌"}</span><span><b>الدرس ${esc(x.lesson)} — ${pg.length > 1 ? "الصفحات" : "صفحة"} ${pg.join("، ")}</b>${x.note ? `<small>${esc(x.note)}</small>` : ""}<small>${x.ok ? "أنجزته كاملاً 👏" : "أنجزت " + x.r + " من " + x.t}</small></span><em>‹</em></a>` };
  let h = `<div class="mymz-h"><h1>📒 ملزمتي</h1><p>كل ما تحتاجه من ملزمة الأستاذ في مكان واحد: الواجبات، ومن حيث توقفت، وتقدّمك في كل درس.</p></div>`;
  if (lq) h += `<a class="mzh-go big" href="#/l/${ml}/mz/${last.pg}/${last.id}" style="--uc:${UCV(ml.split(".")[0])}">▶ تابع من حيث توقفت: الدرس ${ml} · صفحة ${last.pg} · سؤال ${esc(lq.l)}</a>`;
  h += `<div class="lsec3"><span class="lsn">📌</span>واجبات الملزمة${open.length ? ` <small class="mymz-n">${open.length} مطلوب</small>` : ""}</div>` + (HW.length ? `<div class="mymz-hw">${open.map(hwCard).join("")}${done.slice(0, 4).map(hwCard).join("")}</div>` : `<p class="small mymz-empty">لا توجد واجبات من الأستاذ حالياً.</p>`);
  h += `<div class="lsec3"><span class="lsn">📊</span>ملزمة كل درس</div>`;
  CU.forEach(cu => { const U = UNITS[cu.u]; if (!U) return; const col = UCV(cu.u), L0 = cu.lessons.filter(([n]) => U.lessons[n] && U.lessons[n].mz);
    if (!L0.length) return; let ur = 0, ut = 0;
    const tiles = L0.map(([n, t]) => { const o = mzOrder(U.lessons[n]), r = o.filter(id => mzState(n, id) === "right").length, w = o.filter(id => mzState(n, id) === "wrong").length, pc = o.length ? Math.round(100 * r / o.length) : 0; ur += r; ut += o.length;
      return `<a class="mymz-l ${pc >= 100 ? "full" : ""} ${n === ml ? "cur" : ""}" href="#/l/${n}"><span class="mymz-n2">${n}</span><b>${esc(t)}</b><small>حللت ${r} من ${o.length}${w ? ` · <i>${w} خطأ</i>` : ""}</small><span class="mzh-bar"><i style="width:${pc}%"></i></span></a>` }).join("");
    const upc = ut ? Math.round(100 * ur / ut) : 0;
    h += `<details class="mymz-u" style="--uc:${col}"><summary class="mymz-uh"><b>${esc(cu.name)}</b><small>${esc(cu.title)}</small><em>${upc}%</em><i class="mymz-ch">▾</i></summary><div class="mymz-g">${tiles}</div></details>` });
  view().innerHTML = h; setLast("ملزمتي");
}
function mzHomeCard() { if (TMODE() || !inClass()) return ""; const ml = myMzLesson(), last = ml && P.mzl[ml];
  return `<a class="gate gmz" href="#/mzh">${LICI("m")}<b>ملزمتي</b><small id="mzhomeS">${last ? "آخر صفحة: " + ml + " · ص " + last.pg : "تقدّمك في كل درس"}</small></a>` }
async function mzHomeFill() { if (TMODE() || !inClass()) return; const d = await mycFetch(); const el = $("#mzhomeS"); if (!el) return;
  const open = ((d && d.hw) || []).filter(x => lessonOf(x.lesson) && (x.pages || []).length).filter(x => { const [r, t] = hwDone(x.lesson, x.pages); return !(t && r >= t) });
  if (open.length) { el.textContent = "📌 " + (open.length === 1 ? "واجب واحد" : open.length === 2 ? "واجبان" : open.length + " واجبات"); el.parentNode.classList.add("hashw"); el.parentNode.insertAdjacentHTML("beforeend", `<i class="gbadge">${open.length}</i>`) } }
/* v329: سطر «تابع من حيث توقفت» في الرئيسية — آخر سؤال في الملزمة لطالب الفصل، وإلا آخر ما فتحه */
function contBar() {
  const ml = inClass() && myMzLesson(), last = ml && P.mzl[ml], L = ml && lessonOf(ml), lq = last && L && L.mz && L.mz.q[last.id];
  if (lq) return `<a class="contbar" href="#/l/${ml}/mz/${last.pg}/${last.id}" style="--uc:${UCV(ml.split(".")[0])}"><span class="cbi">▶</span><span><small>تابع من حيث توقفت</small><b>الدرس ${ml} · صفحة ${last.pg} · سؤال ${esc(lq.l)}</b></span><em>‹</em></a>`;
  const hc = homeContinue(); return hc ? `<a class="contbar" href="${hc.h}"><span class="cbi">▶</span><span><small>تابع من حيث توقفت</small><b>${esc(hc.label)}</b></span><em>‹</em></a>` : "" }
function renderHome() {
  curLesson = null; setBar(C.appName, "");
  const TM = TMODE(), ok = asgOK(), cls = inClass(), sa = showAsg(), ng = (sa ? 1 : 0) + 1 + (TM ? 0 : 1), ls = []; for (const U of Object.values(UNITS)) ls.push(...Object.keys(U.lessons));
  const pct = ls.length ? Math.round(ls.reduce((a, n) => a + lessonPct(n), 0) / ls.length) : 0;
  view().innerHTML = teacherBanner() + guestBanner() + browseBanner() + fullBanner() + `<div class="hw"><button class="hav" onclick="A.avatar()" title="غيّر صورتك الرمزية">${avatarHtml("md")}</button>
      <div class="hwt"><b>مرحباً ${esc(TM ? B.student.name : B.student.name.split(" ")[0])} 👋</b></div>
      ${TM ? "" : `<div class="hwp"><small>تقدّمك</small><b>${pct}%</b><span class="ltp"><i style="width:${pct}%"></i></span></div>`}</div>
    <div id="mission">${missionHtml(null, [])}</div>${TM ? "" : contBar()}
    <div class="gates g${ng}" id="gates">
      <a class="gate gst" href="#/st"><img src="icons/m/finals.webp" alt=""><span><b>دروسي وملزمتي</b><small>${cls && !TM ? "الدروس والملزمة والاختبارات السابقة" : "كل الدروس والاختبارات السابقة"}</small></span><i class="gch">‹</i></a>${sa ? `<a class="gate gasg" href="#/as" id="gasg"><img src="icons/u/fin.webp" alt=""><b>اختباراتي وواجباتي</b><small id="gasgS">…</small></a>` : ""}${TM ? "" : `<a class="gate gme" href="#/me"><span class="gmi">📊</span><b>تقريري</b><small>تقدّمك ودفتر أخطائك</small></a>`}
    </div>${TM || cls ? "" : contactHtml()}${TM ? "" : installOnce()}`;
  if (ok) homeLive();
}
/* أولوية «مهمتك الآن»: حصة الآن ← مطلوب من الأستاذ ← تابع من حيث توقفت ← ابدأ */
function missionHtml(c, todo) {
  const lv = c && c.live && c.live.mode === "practice"; /* v322: لا مدخل للحصة إلا إذا فتح الأستاذ تدريب الحصة */
  if (lv) return `<a class="mission live" href="class.html"><small>🔴 الآن في الحصة</small><b>الأستاذ أرسل تدريب الحصة${c.live.lesson ? " — الدرس " + esc(c.live.lesson) : ""}</b><span>${esc(c.name)}</span><em>ادخل التدريب ‹</em></a>`;
  if (todo.length) { const a = todo.slice().sort((x, y) => new Date(x.due_at) - new Date(y.due_at))[0], h = (new Date(a.due_at).getTime() - asgNow()) / 36e5;
    const when = h < 0 ? "انتهى موعده — سلّمه الآن" : h < 1 ? "ينتهي خلال أقل من ساعة" : h < 24 ? "ينتهي اليوم" : h < 48 ? "ينتهي غداً" : "ينتهي بعد " + Math.round(h / 24) + " أيام";
    const st = asgState(a);
    return `<a class="mission" href="#/as/${a.id}"><small>مهمتك الآن${todo.length > 1 ? ` · ${todo.length} مطلوبة` : ""}</small><b>${a.kind === "test" ? "اختبار" : "واجب"}: ${esc(a.title)}</b><span>${a.nq} أسئلة${a.minutes ? " · " + a.minutes + " دقيقة" : ""} · ${when}</span><em>${st === "doing" ? "أكمل الآن" : "ابدأ الآن"} ‹</em></a>` }
  return ""; /* بلا حصة ولا مطلوب: لا تظهر البطاقة — «آخر ما فتحته» داخل باب «الوحدات والدروس» */
}
async function homeLive() {
  const [d, L] = await Promise.all([mycFetch(), asgFetch()]); if (!$("#gates")) return;
  const c = d && d.class, lv = c && c.live && c.live.mode === "practice", todo = (L || []).filter(a => ["open", "doing", "late", "retake"].includes(asgState(a)));
  const m = $("#mission"); if (m) m.innerHTML = missionHtml(c, todo);
  const g = $("#gates"); g.classList.toggle("dim", !!lv);
  const cs = $("#gclsS"); if (cs && c) cs.textContent = lv ? "الحصة الآن" : c.name;
  const gc = $("#gcls"); if (gc) { gc.classList.toggle("live", !!lv); gc.querySelector(".gbadge") || (lv && gc.insertAdjacentHTML("beforeend", `<i class="gbadge red">●</i>`)) }
  const as = $("#gasgS"); if (as) as.textContent = todo.length ? `${todo.length} ${todo.length === 1 ? "مطلوب" : "مطلوبة"}` : "لا يوجد مطلوب";
  const ga = $("#gasg"); if (ga && todo.length && !ga.querySelector(".gbadge")) ga.insertAdjacentHTML("beforeend", `<i class="gbadge">${todo.length}</i>`);
  const key = lv ? c.live.mode + c.live.lesson + c.live.g : "";
  if (MYC.live !== null && key && key !== MYC.live) toast("🔴 الأستاذ أرسل تدريب الحصة — ادخل الآن", "ادخل", () => location.href = "class.html", 12000);
  MYC.live = key;
}
/* «تدريباتي»: الفصلان، والوحدات، واختبارات نهاية الفصل، وتقريري */
function renderStudy() {
  curLesson = null; setBar("الوحدات والدروس", "#/");
  if (SEM === 1 && reviewList().length) return renderSem1Home();
  const ls = []; for (const U of Object.values(UNITS)) ls.push(...Object.keys(U.lessons));
  const pct = ls.length ? Math.round(ls.reduce((a, n) => a + lessonPct(n), 0) / ls.length) : 0;
  const TM = TMODE(), hc = TM ? null : homeContinue(), w = weekStats(); /* المعلم: لا «تابع التدريب» ولا إحصاءات */
  view().innerHTML = teacherBanner() + (reviewList().length ? semSwitch() : "") + `<div class="sthead"><h1 class="pt">الوحدات والدروس</h1><span class="stp">تقدّمك في الفصل الثاني <b>${pct}%</b></span><a class="btn sm" href="#/me">تقريري ودفتر أخطائي ‹</a></div>
    <div class="units">${C.units.map(cu => {
      const U = UNITS[cu.u];
      if (!U) return "";
      const ns = Object.keys(U.lessons);
      if (!ns.length) { const xp = examPct(cu.u); return uCard(`u${cu.u}`, `#/u/${cu.u}`, UIMG("u" + cu.u), esc(cu.name), esc(cu.title), `⏳ الدروس قريباً · ${U.exams ? U.exams.q.length : 0} سؤالاً من الاختبارات`, xp) }
      const up = Math.round(ns.reduce((a, n) => a + lessonPct(n), 0) / ns.length);
      return uCard(`u${cu.u}`, `#/u/${cu.u}`, UIMG("u" + cu.u), esc(cu.name), esc(cu.title), `${ns.length} دروس · أنجزت ${up}%`, up, up >= 100);
    }).join("")}${C.units.some(cu => !UNITS[cu.u]) ? `<div class="soonline">⏳ قريباً: ${C.units.filter(cu => !UNITS[cu.u]).map(cu => esc(cu.name)).join(" · ")}</div>` : ""}${finalsList().length ? uCard("ufin", "#/fe", UIMG("fin"), "الاختبارات السابقة", "حسب السنة أو حسب الدرس", `${finalsList().length} اختبارات · <span class="ltr nw">${Math.min(...finalsList().map(U => +U.u || 0))} – ${Math.max(...finalsList().map(U => +U.u || 0))}</span>`, Math.round(finalsList().reduce((a, U) => a + examPct(U.u), 0) / finalsList().length)) : ""}${TMODE() ? "" : uCard("umk", "#/lt", UIMG("fin"), "أنشئ اختبارك", "درس أو وحدة أو الفصل الأول", "إلكتروني أو للطباعة", 0)}</div>`;
}

function studyTail() {}
/* شريط التثبيت يظهر مرة واحدة فقط في الصفحة الأولى (ويبقى التثبيت متاحاً من القائمة) */
let INST_NOW = false; /* يبقى ظاهراً طوال الزيارة الأولى، ثم لا يعود */
function installOnce() { let seen = 0; try { seen = +localStorage.getItem("imz_inst_seen") } catch (e) {} if (seen && !INST_NOW) return ""; const h = installHtml(); if (h) { INST_NOW = true; try { localStorage.setItem("imz_inst_seen", Date.now()) } catch (e) {} } return h }
function renderUnit(u) {
  const cu = C.units.find(x => x.u == u), U = UNITS[u];
  if (!U) { location.hash = "#/"; return }
  curLesson = null; setBar(cu.name, "#/st");
  /* الدروس مربعات متجاورة بلون الوحدة الفاتح، وشريط علوي بلونها القوي فيه التقدّم و«تابع» */
  const col = UCV(u), av = cu.lessons.filter(([n]) => U.lessons[n]);
  const up = av.length ? Math.round(av.reduce((a, [n]) => a + lessonPct(n), 0) / av.length) : 0;
  let ln = null, lt = 0; for (const [n] of av) { const t = (P.pos && P.pos[n] && P.pos[n].t) || 0; if (t > lt) { lt = t; ln = n } }
  if (!ln) { const f = av.find(([n]) => lessonPct(n) < 100); ln = f ? f[0] : null }
  const cont = ln && lessonOf(ln);
  view().innerHTML = `<div class="ustrip" style="--uc:${col}"><img class="usimg" src="${UIMG("u" + u)}" alt=""><div class="ust"><small>${esc(cu.name)}</small><b>${esc(cu.title)}</b></div>
      <div class="usp"><small>تقدّمك في الوحدة</small><b>${up}%</b><span class="ltp"><i style="width:${up}%"></i></span></div>
      ${cont ? `<button class="usc" onclick="location.hash='#/l/${ln}${cont.ideas ? "/ideas" : ""}'"><small>${lt ? "تابع من حيث توقفت" : "ابدأ من هنا"}</small><b>الدرس ${ln} ‹</b></button>` : ""}</div>
    <div class="ugrid" style="--uc:${col}">${cu.lessons.map(([n, t]) => {
      const L = U.lessons[n];
      if (!L) return `<div class="utile soon"><span class="unum">${n}</span><b>${esc(t)}</b><small>⏳ قريباً</small></div>`;
      const parts = []; if (L.ideas) parts.push(L.ideas.length + (L.ideas.length > 10 ? " فكرة" : L.ideas.length > 2 ? " أفكار" : " فكرة")); if (L.mz) parts.push(mzOrder(L).length + " ملزمة"); if (L.book) parts.push(Object.keys(L.book.q).length + " كتاب");
      const pc = lessonPct(n);
      return `<button class="utile ${pc >= 100 ? "done" : ""} ${n === ln ? "now" : ""}" onclick="location.hash='#/l/${n}${L.ideas ? "/ideas" : ""}'"><span class="unum">${pc >= 100 ? "✓" : n}</span><b>${esc(t)}</b><small>${pc >= 100 ? "الدرس " + n + " · " : ""}${parts.join(" · ")}</small><span class="upb"><span class="ltp"><i style="width:${pc}%"></i></span><em>${pc}%</em></span></button>`;
    }).join("")}</div>
    ${(av.some(([n]) => U.lessons[n].mz) && !GUEST() && !BROWSE()) || TMODE() ? `<div class="ubot" style="--uc:${col}">${av.some(([n]) => U.lessons[n].mz) && !GUEST() && !BROWSE() ? `<button class="ubc mzp" onclick="A.mzpru(${u})"><span class="ico3d">📘</span><b>اطبع ملزمة الوحدة PDF</b><small>كل الدروس بنفس ترتيب الأسئلة</small></button>` : ""}${TMODE() ? `<button class="ubc pr" onclick="location.hash='#/p/${u}'"><span class="ico3d">🖨️</span><b>أنشئ اختباراً على الوحدة</b><small>للطباعة · مع نموذج الإجابة</small></button>` : ""}</div>` : ""}`;
}

/* =================================================================
   الملزمة بالصفحات (تجربة على الدرس 4.1 قبل التعميم):
   صفحات الملزمة كبطاقات ← عند فتح صفحة تظهر كل أسئلتها، والتحقق والحل والتقييم داخل الصفحة
   ================================================================= */
const MZP_ON = null; /* null = كل الدروس */
const MZP = n => { const L = lessonOf(n); return !!(L && L.mz && (!MZP_ON || MZP_ON.includes(n)) && Object.values(L.mz.q).every(q => q.pg)) };
function mzPages(L) { const M = L.mz, pages = {}, order = [];
  M.g.forEach(g => g.ids.forEach(id => { const q = M.q[id]; if (!q) return; const p = +q.pg || 0; if (!pages[p]) { pages[p] = { pg: p, ids: [], gs: [] }; order.push(p) } pages[p].ids.push(id); if (!pages[p].gs.includes(g)) pages[p].gs.push(g) }));
  return order.sort((a, b) => a - b).map(p => pages[p]) }
function mzPrintHtml(html) {
  let z = document.getElementById("pzone"); if (!z) { z = document.createElement("div"); z.id = "pzone"; document.body.appendChild(z) }
  z.innerHTML = html; try { math(z) } catch (e) {} document.body.classList.add("printing");
  const tt = ((z.querySelector(".ps-title h1") || {}).textContent || "").trim().replace(/["\\]/g, "").slice(0, 70);
  z.insertAdjacentHTML("afterbegin", `<style>@page{margin:12mm 12mm 16mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font:9pt sans-serif;color:#444}@bottom-left{content:"${tt}";font:8.5pt sans-serif;color:#666}}</style>`);
  const done = () => { document.body.classList.remove("printing"); window.removeEventListener("afterprint", done) };
  window.addEventListener("afterprint", done); setTimeout(() => window.print(), 300); setTimeout(done, 60000);
}
/* v310: «🖨️ اطبع الملزمة» للطالب — أسئلة الملزمة بنفس ترتيبها وترقيمها وصفحاتها، مع مساحة للحل (بلا حلول) */
/* ملفات الملزمة الأصلية (مأخوذة من ملف الوورد): ملف لكل درس وملف للوحدة */
const MZPDF = { u4: "u4.pdf", "4.1": "4.1.pdf", "4.2": "4.2.pdf", "4.3": "4.3.pdf", "4.4": "4.4.pdf", "4.5": "4.5.pdf",
  u5: "u5.pdf", "5.1": "5.1.pdf", "5.2": "5.2.pdf", "5.3": "5.3.pdf", "5.4": "5.4.pdf", "5.5": "5.5.pdf", "5.6": "5.6.pdf" };
function mzPrint(ns, title) {
  if (GUEST() || BROWSE()) return BROWSE() ? browseModal() : renderLocked();
  const ok = ns.filter(n => { const L = lessonOf(n); return L && L.mz && !lockedL(n) });
  if (!ok.length) return A.ncl();
  /* v318: إن وُجد ملف الملزمة الأصلية PDF (نفس التصميم والترقيم وعدد الصفحات) يُفتح هو للطباعة */
  { const u = String(ok[0]).split(".")[0], all = ns.length > 1, key = all && ok.length === ns.length ? "u" + u : !all ? ok[0] : null;
    if (key && MZPDF[key]) { const url = "mz/" + MZPDF[key]; const w = window.open(url, "_blank"); if (!w) location.href = url; return } }
  const sp = q => Math.max(28, Math.min(80, 18 + 6 * ((q.s || []).length || 3)));
  const body = ok.map(n => { const L = lessonOf(n);
    return `<section class="mzpr-l">${ns.length > 1 ? `<h2 class="mzpr-lt">الدرس ${esc(n)}: ${esc(L.t)}</h2>` : ""}${mzPages(L).map(pp => `<div class="mzpr-p"><div class="mzpr-ph">ملزمة ص ${pp.pg} · ${esc(pp.gs.map(g => g.t).join(" · "))}</div>${pp.ids.map(id => { const q = L.mz.q[id];
      return `<div class="ps-q mzpr-q"><div class="ps-qh"><span class="ps-n">${esc(q.l)}</span><div class="ps-qt">${q.q}</div></div><div class="mzpr-sp" style="height:${sp(q)}mm"></div></div>` }).join("")}</div>`).join("")}</section>` }).join("");
  const who = B.student && B.student.name ? " · " + esc(B.student.name) : "";
  mzPrintHtml(`<div class="psheet mzpr"><div class="ps-title"><h1>${esc(title)}</h1><p>${esc(C.appName || "الامتياز في الرياضيات")} — أ. أحمد حمدان${who}</p></div>${body}</div>`);
  toast("اختر «حفظ كـ PDF» أو الطابعة من نافذة الطباعة");
}
/* v317: شبكة صفحات الملزمة الخضراء — مشتركة بين صفحة الدرس وصفحة الملزمة */
function mzGrid(n, curPg) {
  const L = lessonOf(n), P0 = mzPages(L), qOK = !GUEST() && !BROWSE() && !lockedL(n);
  const stat = pp => { const r = pp.ids.filter(id => mzState(n, id) === "right").length, w = pp.ids.filter(id => mzState(n, id) === "wrong").length; return { r, w, all: pp.ids.length } };
  return `<div class="mzpg">${P0.map(pp => { const st = stat(pp), full = st.r === st.all, pc = Math.round(100 * st.r / st.all), hw = pp.gs.some(g => /الواجب|H\.W/i.test(g.t));
    return `<div class="mzp ${full ? "full" : ""} ${hw ? "hw" : ""} ${curPg === pp.pg ? "cur" : ""}"><a class="mzpa" href="#/l/${n}/mz/${pp.pg}">${hw ? `<span class="mzhw">📌 واجب</span>` : ""}<b>ص ${pp.pg}${full ? " ✓" : ""}</b><small>${esc(pp.gs.map(g => g.t.replace(/^الواجب H\.W:\s*/, "")).join(" · "))}</small>
      <span class="mzbar"><i style="width:${pc}%"></i></span><em>${st.r} من ${st.all}${st.w ? ` · <span class="mzw">${st.w} خطأ</span>` : ""}${qvCount(n, pp.ids) ? ` · 🎬 ${qvCount(n, pp.ids)}` : ""}</em></a>${qOK ? `<button class="mzqt" onclick="A.mzqt('${n}',${pp.pg})" title="اختبار سريع على أسئلة هذه الصفحة">⚡ اختبار سريع</button>` : ""}</div>` }).join("")}</div>`;
}
function lTools(n) {
  const L = lessonOf(n), u = +String(n).split(".")[0], XQ = (examsOf(u) || []).filter(q => q.l === n), lt = quizBest(n + "|T");
  const a = (href, ico, t, sub, c) => `<a class="ltool ${c}" href="${href}"><span>${ico}</span><span class="ltx3"><b>${t}</b>${sub ? `<small>${sub}</small>` : ""}</span></a>`;
  return `<div class="ltools">${L.ideas ? a("#/r/" + n, "🎯", "وضع التدريب", "الحل بعد كل سؤال", "c1") + a("#/lt/" + n, "📝", "وضع الاختبار", lt != null ? "أفضل " + lt + "%" : "درجة في النهاية", "c2") : ""}${XQ.length ? a("#/xl/" + n, "🎓", "الاختبارات السابقة", XQ.length + " سؤالاً", "c3") : ""}${L.book ? a("#/l/" + n + "/book", "📖", "الكتاب المدرسي", Object.keys(L.book.q).length + " تمريناً", "c4") : ""}</div>`;
}
function renderMzPages(n) {
  if ((inClass() || TMODE()) && lessonOf(n) && lessonOf(n).ideas) { location.replace("#/l/" + n); return } /* v317: صفحة الدرس هي صفحة الملزمة نفسها */
  const L = lessonOf(n), P0 = mzPages(L); curLesson = n; setBar("الملزمة — الدرس " + n, "#/l/" + n);
  const stat = pp => { const r = pp.ids.filter(id => mzState(n, id) === "right").length, w = pp.ids.filter(id => mzState(n, id) === "wrong").length; return { r, w, all: pp.ids.length } };
  const tot = P0.reduce((a, pp) => a + pp.ids.length, 0), totR = P0.reduce((a, pp) => a + stat(pp).r, 0), nx = P0.find(pp => stat(pp).r < pp.ids.length);
  view().innerHTML = `<h1 class="pt" style="margin-bottom:4px">الملزمة — ${esc(L.t)}</h1><p class="sub">نفس صفحات ملزمتك وأسئلتها وترقيمها. افتح الصفحة التي تحلّ منها.</p>
    <button class="btn mzprb" onclick="A.mzpr('${n}')">🖨️ اطبع ملزمة الدرس PDF</button>
    ${nx ? `<a class="card mzgo" href="#/l/${n}/mz/${nx.pg}"><span>▶ تابع من <b>ص ${nx.pg}</b></span><small>حللت ${totR} من ${tot}</small></a>` : `<div class="card mzgo done"><span>🌟 أنهيت كل صفحات الملزمة</span><small>${totR} من ${tot}</small></div>`}
    ${lTools(n)}${mzGrid(n, nx && nx.pg)}`;
  setLast("الدرس " + n + ": الملزمة");
}
const MZO = {}; const MZI = {}; /* اللوحات المفتوحة لكل سؤال: k اختيارات، w مساحة الحل، s الحل — وحلّ الطالب بالقلم */
/* أسئلة الملزمة التي شرحها الأستاذ لفصل الطالب (من سبورات الحصص) — زر «🎬 شرحه الأستاذ» */
const TBX = {};
const tbxBtn = (n, id) => `<a class="btn sm tbx" href="class.html#sq=${n}|${id}">🎬 شرحه الأستاذ</a>`;
async function tbxLoad(n) {
  if (!inClass() || !B.sb || !B.student || !B.student.reg || B.student.teacher) return;
  const c = TBX[n]; if (c && Date.now() - c.at < 120000) return;
  try { const { data, error } = await B.sb.rpc("class_boards_for", { p_code: B.student.code, p_lesson: n }); if (error) return;
    const ids = new Set(); (data || []).forEach(b => (b.pages || []).forEach(p => (p.q || []).forEach(x => x && x.id && ids.add(x.id)))); TBX[n] = { at: Date.now(), ids };
    ids.forEach(id => { const el = document.querySelector("#mzq-" + CSS.escape(id) + " .mzact"); if (el && !el.querySelector(".tbx")) el.insertAdjacentHTML("beforeend", tbxBtn(n, id)) });
  } catch (e) {}
}
function mzCard(n, id) {
  const L = lessonOf(n), q = L.mz.q[id], key = n + "|m|" + id, a = P.att[key] || {}, st = mzState(n, id), o = MZO[id] || {}, any = o.k || o.w || o.s, vid = videoFor(n, "mz", id);
  return `<div class="card mzq ${st}" id="mzq-${id}"><div class="mzqh"><span class="lnum">${esc(q.l)}</span>${st === "right" ? `<span class="mzst ok">✔ صحيح</span>` : st === "wrong" ? `<span class="mzst no">✖ أعد حلّه</span>` : ""}</div>
    <div class="qtext">${o.w && PARTS(q) ? PARTS(q).stem : q.q}</div>
    <div class="mzact">${q.ck ? `<button class="btn sm ${o.k ? "on" : ""}" onclick="A.mzt('${n}','${id}','k')">🎯 الاختيارات</button>` : ""}<button class="btn sm ${o.w ? "on" : ""}" onclick="A.mzt('${n}','${id}','w')">✍️ مساحة الحل</button><button class="btn sm ${o.s ? "on" : ""}" onclick="A.mzt('${n}','${id}','s')">📘 الحل</button>${vid ? `<button class="btn sm" onclick="A.mzv('${n}','${id}')">▶️ شرح</button>` : ""}${qvBtn(n, id)}${TBX[n] && TBX[n].ids.has(id) ? tbxBtn(n, id) : ""}</div>
    ${o.k && q.ck ? `<div class="mzck"><b>اختر الناتج الذي وصلت إليه:</b><div class="ckops">${q.ck.o.map((x, k) => `<button class="ckop ${a.ck != null ? (x.ok ? "ok" : a.ck === k ? "bad" : "") : ""}" onclick="A.mzk('${n}','${id}',${k})" dir="ltr">\\(${x.t}\\)</button>`).join("")}</div>${a.ck != null ? ckMsg(q, a.ck) : ""}</div>` : ""}
    ${o.w ? (PARTS(q) ? partsHtml(PARTS(q), "mz|" + n + "|" + id) : `<div class="ltink mzw"><div class="ltitb" data-z="${id}"></div><div class="ltipad" data-z="${id}"></div></div>`) : ""}
    ${o.s ? `<div class="mzsol">${ibpBoth({ s: q.s || [], law: q.law, mk: q.mk })}<div class="selfrow"><span>قارن بصدق:</span><button class="btn yes ${a.r === 1 ? "on" : ""}" onclick="A.mzr('${n}','${id}',1)">✔ حلّي صحيح</button><button class="btn no ${a.r === 0 ? "on" : ""}" onclick="A.mzr('${n}','${id}',0)">✖ أخطأت</button></div></div>` : ""}
    ${any ? `<div class="mzback"><button class="btn sm" onclick="A.mzx('${n}','${id}')">↩ رجوع للسؤال</button></div>` : ""}</div>`;
}
/* ===== فقرات السؤال: لكل فقرة مساحة حل وحل خاص بها (شبكة فقرتين في الصف للفقرات القصيرة) ===== */
const PINK = {};
const PARTS = q => window.IMZ_PARTS ? IMZ_PARTS.of(q) : null;
function partsHtml(P, key) {
  return `<div class="pgrid ${P.short ? "g2" : "g1"}">${P.parts.map(p => `<div class="pcell"><div class="pch"><span class="plet">${p.L}</span><div class="pqt">${p.h}</div></div>
    <div class="ltink pink"><div class="ltitb" data-p="${esc(key + "|" + p.L)}"></div><div class="ltipad" data-p="${esc(key + "|" + p.L)}" data-sz="${P.short ? 170 : 240}"></div></div>
    <div class="pcf"><button class="btn sm" type="button" onclick="A.psol(this)">📘 حل الفقرة ${p.L}</button></div><div class="psol" hidden>${ibpBoth({ s: P.pre.concat(p.s) })}</div></div>`).join("")}</div>`;
}
function partsMount(root) {
  if (!window.Ink || !root) return;
  root.querySelectorAll(".ltipad[data-p]").forEach(el => { if (el.dataset.on) return; el.dataset.on = 1;
    const id = el.dataset.p, d = PINK[id], w = el.clientWidth || 400, u = px => Math.round(px * 1000 / w);
    const I = new Ink(el, { h: Math.max(d && d.h || 0, u(+el.dataset.sz || 200)), bg: "grid", color: "#111827", w: 4, growBy: u(90), growAt: u(50), moreBy: u(110) });
    if (d && d.s) I.load(d.s, d.h); I.onchange = x => { PINK[id] = x.data() };
    Ink.toolbar(I, root.querySelector(`.ltitb[data-p="${CSS.escape(id)}"]`), { colors: [["#111827", "أسود"], ["#1d4ed8", "أزرق"], ["#c81e1e", "أحمر"], ["#15803d", "أخضر"]], tools: ["pen", "erase"], bg: false, compact: true, more: false }) });
}
function mzMount(root) {
  partsMount(root);
  if (!window.Ink) return;
  root.querySelectorAll(".ltipad[data-z]").forEach(el => { const id = el.dataset.z, d = MZI[id], w = el.clientWidth || 600, u = px => Math.round(px * 1000 / w);
    const I = new Ink(el, { h: Math.max(d && d.h || 0, u(260)), bg: "grid", color: "#111827", w: 4, growBy: u(110), growAt: u(60), moreBy: u(130) });
    if (d && d.s) I.load(d.s, d.h); I.onchange = x => { MZI[id] = x.data() };
    Ink.toolbar(I, root.querySelector(`.ltitb[data-z="${id}"]`), { colors: [["#111827", "أسود"], ["#1d4ed8", "أزرق"], ["#c81e1e", "أحمر"], ["#15803d", "أخضر"]], tools: ["pen", "erase"], bg: false, compact: true, more: true }) });
}
function renderMzPage(n, pg, qid) {
  const L = lessonOf(n), P0 = mzPages(L), ix = P0.findIndex(pp => pp.pg === pg); if (ix < 0) { location.hash = "#/l/" + n + "/mz"; return }
  const pp = P0[ix]; curLesson = n; setBar("الملزمة ص " + pg, (inClass() || TMODE()) && L.ideas ? "#/l/" + n : "#/l/" + n + "/mz"); setLast("الدرس " + n + ": الملزمة ص " + pg);
  let lastG = null, h = `<div class="mzstrip">${P0.map(q0 => { const full = q0.ids.every(id => mzState(n, id) === "right"); return `<a class="mzs ${q0.pg === pg ? "on" : ""} ${full ? "full" : ""}" href="#/l/${n}/mz/${q0.pg}">ص ${q0.pg}${full ? " ✓" : ""}</a>` }).join("")}</div>
    <h1 class="pt" style="margin-bottom:8px">📗 ص ${pg} — ${esc([...new Set(pp.gs.map(g => g.t.replace(/\s*[①②③④⑤⑥]$/, "")))].join(" · "))}</h1>`;
  pp.ids.forEach(id => { const g = L.mz.g.find(G => G.ids.includes(id)); if (g !== lastG) { lastG = g; if (pp.gs.length > 1 || (g.d && !/^ص /.test(g.d))) h += `<div class="mzgh"><b>${esc(g.t)}</b>${g.d && !/^ص /.test(g.d) ? `<small>${g.d}</small>` : ""}</div>` } h += mzCard(n, id) });
  const pv = P0[ix - 1], nx = P0[ix + 1];
  h += `<div class="mznav">${pv ? `<a class="btn" href="#/l/${n}/mz/${pv.pg}">‹ ص ${pv.pg}</a>` : "<span></span>"}<a class="btn" href="#/l/${n}/mz">كل الصفحات</a>${nx ? `<a class="btn primary" href="#/l/${n}/mz/${nx.pg}">ص ${nx.pg} ›</a>` : "<span></span>"}</div>`;
  view().innerHTML = h; math(view()); mzMount(view()); window.scrollTo(0, 0); tbxLoad(n);
  if (!LV) lvLoad().then(() => { if (curLesson !== n || !/\/mz\//.test(location.hash)) return; pp.ids.forEach(id => { if (qvOf(n, id) && !(QV0[n] || {})[id] || TMODE()) mzRefresh(n, id) }) });
  { const on = view().querySelector(".mzs.on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "center" }) }
  if (qid && L.mz.q[qid]) { mzLast(n, pg, qid); setTimeout(() => { const el = document.getElementById("mzq-" + qid); if (!el) return; const bh = (document.querySelector(".bar") || {}).offsetHeight || 0; window.scrollTo({ top: scrollY + el.getBoundingClientRect().top - bh - 10, behavior: "smooth" }); el.classList.add("mzflash"); setTimeout(() => el.classList.remove("mzflash"), 2200) }, 120) }
}
function mzRefresh(n, id) { const el = document.getElementById("mzq-" + id); if (!el) return; el.outerHTML = mzCard(n, id); const nw = document.getElementById("mzq-" + id); if (nw) { math(nw); mzMount(nw) } }
/* v308: ظهور خطوات الحل واحدة تلو الأخرى، وحركة الإجابة — تعمل مرة واحدة عند ضغط الطالب فقط */
function fxSteps(box) { if (!box) return; box.querySelectorAll(".handwriting").forEach(h => [...h.children].forEach((c, i) => { c.classList.add("fx-step"); c.style.animationDelay = Math.min(i * .35, 4.2).toFixed(2) + "s"; c.addEventListener("animationend", e => { if (e.target === c) { c.classList.remove("fx-step"); c.style.animationDelay = "" } }) })) }
function fxAns(root) { if (!root) return; root.querySelectorAll(".qopt.right,.ckop.ok").forEach(b => b.classList.add("fx-ok")); root.querySelectorAll(".qopt.wrong,.ckop.bad").forEach(b => b.classList.add("fx-no")) }
function mzCur(n, id) { const q = lessonOf(n).mz.q[id]; if (!CUR || CUR.key !== n + "|m|" + id) CUR = { kind: "mz", n, id, key: n + "|m|" + id, steps: pickSteps(q), q, t0: Date.now(), A: {} }; return CUR }
/* ===== v270: الملزمة أولاً — بطاقة الملزمة الكبيرة في صفحة الدرس + واجب الحصة ===== */
const LIC = {
  t: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
  m: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6z"/><path d="M6 3v18M10 8h6M10 12h6M10 16h4"/></svg>',
  b: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 6v13.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v3H8z"/><path d="M8 5.5H6v15.5h12V5.5h-2"/><path d="M9 13.5l2 2 4-4.5"/></svg>',
  e: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 9L12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.5c1.5 1.6 3.4 2.4 5.5 2.4s4-.8 5.5-2.4V11"/><path d="M21.5 9v5"/></svg>',
  s: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h5v-5h5v-5h5V5h3"/></svg>',
  v: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="13" height="14" rx="2.5"/><path d="M16 10l5-3v10l-5-3"/></svg>',
  w: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20l4-4 4 4M7 9l3 2.5L14 8l3 2"/></svg>'
};
const LIM = { t: "icons/e/solve.webp", x: "icons/u/fin.webp", e: "icons/m/finals.webp", b: "icons/e/explain.webp", m: "icons/m/report.webp", w: "icons/teacher.webp", s: "icons/e/ideas.webp", v: "icons/e/start.webp" };
const LICI = k => LIM[k] ? `<img src="${LIM[k]}" alt="" loading="lazy">` : LIC[k];
function mzLast(n, pg, id) { if (!P.mzl) P.mzl = {}; const o = P.mzl[n]; if (o && o.pg === pg && o.id === id) return; P.mzl[n] = { pg, id, t: Date.now() }; saveP() }
function myMzLesson() { const M = P.mzl || {}; let b = null; for (const k in M) if (lessonOf(k) && (!b || (M[k].t || 0) > (M[b].t || 0))) b = k; return b }
function mzHero(n, col) {
  const L = lessonOf(n), mo = mzOrder(L), mR = mo.filter(x => mzState(n, x) === "right").length, pc = mo.length ? Math.round(100 * mR / mo.length) : 0;
  const byPg = MZP(n), P0 = byPg ? mzPages(L) : [], last = P.mzl && P.mzl[n], lq = last && L.mz.q[last.id];
  const nxP = P0.find(pp => pp.ids.some(id => mzState(n, id) !== "right"));
  let go;
  if (lq && byPg) go = `<a class="mzh-go" href="#/l/${n}/mz/${last.pg}/${last.id}">▶ تابع: صفحة ${last.pg} · سؤال ${esc(lq.l)}</a>`;
  else if (nxP) { const id0 = nxP.ids.find(id => mzState(n, id) !== "right"); go = `<a class="mzh-go" href="#/l/${n}/mz/${nxP.pg}/${id0}">${mR ? "▶ تابع: صفحة " + nxP.pg + " · سؤال " + esc(L.mz.q[id0].l) : "▶ ابدأ الملزمة من صفحة " + nxP.pg}</a>` }
  else go = byPg ? `<span class="mzh-go done">🌟 أنهيت كل أسئلة الملزمة</span>` : `<a class="mzh-go" href="#/l/${n}/mz">▶ افتح الملزمة</a>`;
  /* «خطوتك التالية»: الملزمة (حتى 70%) ← اختبر نفسك ← راجع أخطاءك ← الاختبارات السابقة ← أتقنت */
  let path = "";
  if (mo.length && !(typeof lockedL === "function" && lockedL(n))) {
    const u = +String(n).split(".")[0], XQ = (examsOf(u) || []).filter(q => q.l === n), xd = XQ.filter(q => examState(u, q)).length, tb = quizBest(n + "|T"), ER = errList().filter(x => x.n === n);
    let st, ns;
    const nxL = (() => { for (const cu of C.units) { const i = cu.lessons.findIndex(l => l[0] === n); if (i >= 0) return cu.lessons[i + 1] ? cu.lessons[i + 1][0] : null } return null })();
    if (pc < 70) { st = 0; ns = go.replace('class="mzh-go"', 'class="mzh-go nx"').replace(/>▶ /, `><small>خطوتك التالية</small>▶ `) }
    else if (tb == null) { st = 1; ns = `<a class="mzh-go nx" href="#/lt/${n}"><small>خطوتك التالية</small><b>⚡ اختبر نفسك</b><em>أنهيت ${pc}% من الملزمة · أسئلة على كل أفكار الدرس</em></a>` }
    else if (tb < 70) { st = 1; ns = ER.length ? `<a class="mzh-go nx" href="#/w/${encodeURIComponent(ER[0].k)}"><small>خطوتك التالية</small><b>🔁 راجع أخطاءك (${ER.length})</b><em>نتيجتك ${tb}% · بعدها أعد الاختبار</em></a>` : `<a class="mzh-go nx" href="#/lt/${n}"><small>خطوتك التالية</small><b>⚡ أعد اختبار نفسك</b><em>نتيجتك ${tb}% · الهدف 70% أو أكثر</em></a>` }
    else if (XQ.length && xd < XQ.length) { st = 2; ns = `<a class="mzh-go nx" href="#/xl/${n}"><small>خطوتك التالية</small><b>🎓 أسئلة الاختبارات السابقة</b><em>حللت ${xd} من ${XQ.length} · نتيجة اختبارك ${tb}%</em></a>` }
    else { st = 3; ns = `<a class="mzh-go nx done" href="${nxL ? "#/l/" + nxL : "#/"}"><small>🌟 أتقنت هذا الدرس</small>${nxL ? "انتقل إلى الدرس " + nxL + " ‹" : "عُد للرئيسية"}</a>` }
    const NM = ["الملزمة", "اختبر نفسك", "الاختبارات السابقة", "أتقنت"];
    path = `<div class="nxl">طريقك في هذا الدرس</div><div class="nxp">${NM.map((t, i) => `<span class="${i < st ? "ok" : i === st ? "now" : ""}"><i></i>${i + 1} ${t}</span>`).join("")}</div>`;
    if (st > 0 && byPg) go = ns + `<a class="nxalt" href="${(go.match(/href="([^"]+)"/) || [])[1] || "#/l/" + n + "/mz"}">${nxP ? "أو تابع الملزمة: صفحة " + nxP.pg : "أو راجع الملزمة"}</a>`; else go = ns;
  }
  const pages = byPg ? `<div class="mzh-l">صفحات الملزمة</div>${mzGrid(n, last ? last.pg : nxP && nxP.pg)}` : "";
  setTimeout(() => { lvFill(n); mzHwFill(n) }, 0);
  return `<div class="mzhero" style="--uc:${col}"><div class="mzh-h"><span class="mzh-i">${LICI("m")}</span><span class="mzh-t"><b>ملزمة الدرس ${n}</b><small>${mo.length} سؤالاً · حللت ${mR}</small></span><em class="mzh-pc">${pc}%</em></div>
    <span class="mzh-bar"><i style="width:${pc}%"></i></span>${path}${go}<div id="mzhw"></div>${pages}
    <div class="lvid inhero" id="lvid"></div>
    <div class="mzh-x">${inClass() && !TMODE() ? `<a href="class.html#sb=${n}"><img class="mzxi" src="${LIM.w}" alt=""><span>شرح الأستاذ في الحصة</span></a>` : ""}${TMODE() && byPg ? `<a href="class.html#/hw/${n}">📌 واجب أو ⚡ اختبار سريع لفصل</a>` : ""}</div></div>`;
}
function hwDone(n, pages) { const L = lessonOf(n); if (!L || !L.mz) return [0, 0]; const ids = mzOrder(L).filter(id => pages.includes(+L.mz.q[id].pg)); return [ids.filter(id => mzState(n, id) === "right").length, ids.length] }
async function mzHwFill(n) {
  if (TMODE() || !inClass()) return; const d = await mycFetch(); const el = $("#mzhw"); if (!el || curLesson !== n) return;
  const H = ((d && d.hw) || []).filter(x => x.lesson === n && (x.pages || []).length); if (!H.length) { el.innerHTML = ""; return }
  el.innerHTML = H.slice(0, 2).map(x => { const pg = x.pages.slice().sort((a, b) => a - b), [r, t] = hwDone(n, pg), ok = t && r >= t;
    return `<a class="mzhw ${ok ? "ok" : ""}" href="#/l/${n}/mz/${pg[0]}"><span class="hwi">${ok ? "✅" : "📌"}</span><span><b>واجب الحصة: ${pg.length > 1 ? "الصفحات " : "صفحة "}${pg.join("، ")}</b>${x.note ? `<small>${esc(x.note)}</small>` : ""}<small>${ok ? "أنجزت الواجب كاملاً 👏" : "أنجزت " + r + " من " + t}</small></span><em>‹</em></a>` }).join("");
}
function renderLesson(n, tab, pg, qid) {
  const L = lessonOf(n); if (!L) { location.hash = "#/"; return }
  const u = n.split(".")[0]; curLesson = n;
  if (tab !== "ideas" && tab !== "book" && tab !== "mz") tab = "";
  if (tab === "ideas" && !L.ideas) tab = "";
  if (!tab && L.ideas) tab = "ideas"; /* v270: صفحة الدرس الموحّدة */
  if (tab === "mz" && L.mz && MZP(n)) return pg ? renderMzPage(n, +pg, qid) : renderMzPages(n);
  setBar("الدرس " + n, tab === "ideas" || !tab ? "#/u/" + u : L.ideas ? "#/l/" + n + "/ideas" : "#/u/" + u);
  const pct = lessonPct(n);
  const bo = bookOrder(L), bRight = bo.filter(x => bookState(n, x) === "right").length;
  const mo = mzOrder(L), mRight = mo.filter(x => mzState(n, x) === "right").length;
  const ideaProg = () => { let g = 0, t = 0; (L.ideas || []).forEach((d, k) => { const m = ideaMastery(n, k + 1); for (const l in m.per) if (l !== "q") { g += m.per[l][0]; t += m.per[l][1] } }); return [g, t] };
  let h = `<div class="lhead">
      <div class="lh1"><div><span class="lhn">الدرس ${n}</span><h1>${esc(L.t)}</h1></div>
        <div class="lpct"><small>تقدّمك في الدرس</small><b>${pct}%</b></div></div>
      <div class="lprog"><i style="width:${pct}%"></i></div>
      ${L.mz && !GUEST() && !BROWSE() ? `<button class="lprb" onclick="A.mzpr('${n}')">🖨️ اطبع الدرس PDF</button>` : ""}
    </div>`;
  if (!tab) {
    delete OPEN_STAGE[n]; /* عند دخول التدريبات من جديد تكون كل المراحل مطوية */
    /* أربع أيقونات: التدريبات، الملزمة، الكتاب المدرسي، أنشئ اختباراً */
    const stages = L.ideas ? lessonStages(L) : [], cur = currentIdea(n), csi = cur ? Math.max(0, stages.findIndex(st => st.ideas.includes(cur))) : 0;
    const [ig, it] = ideaProg(), pc = (a, b) => b ? Math.round(100 * a / b) : 0;
    const tile = (cls, href, ico, title, sub, a, b) => `<button class="ltile ${cls}" onclick="location.hash='${href}'"><span class="ltbg">${ico}</span><span class="lti">${ico}</span><span class="ltx"><b>${title}</b><small>${sub}</small><span class="ltpw"><span class="ltp"><i style="width:${pc(a, b)}%"></i></span><em>${pc(a, b)}%</em></span></span><span class="ltg">‹</span></button>`;
    const IC = {
      t: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><path d="M15 9l5-5M17 4h3v3"/></svg>',
      m: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6z"/><path d="M6 3v18M4 7h4M4 12h4M4 17h4M10 8h6M10 12h6"/></svg>',
      b: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 6v13.5"/></svg>',
      x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9.5 12.5l1.5 1.5 3-3M9.5 17.5h5"/></svg>'
    };
    h += `<div class="ltlabel">اختر ما تريد مذاكرته</div><div class="ltiles">
      ${L.ideas ? tile("tr", "#/l/" + n + "/ideas", IC.t, "التدريبات", (L.ideas.length) + (L.ideas.length > 10 ? " فكرة" : L.ideas.length > 2 ? " أفكار" : " فكرة") + " · حللت " + ig + " من " + it, ig, it) : ""}
      ${L.mz ? tile("mz", "#/l/" + n + "/mz", IC.m, "الملزمة", "أسئلة الأستاذ · " + mo.length + " سؤالاً · حللت " + mRight, mRight, mo.length) : ""}
      ${L.book ? tile("bk", "#/l/" + n + "/book", IC.b, "الكتاب المدرسي", "تمارين الكتاب · " + bo.length + " تمريناً · حللت " + bRight, bRight, bo.length) : ""}
      ${L.ideas ? tile("ts", "#/lt/" + n, IC.x, "اختبر نفسك", "تدريب أو اختبار على الدرس كله · وللطباعة", 0, 0) : ""}
    </div>`;
    setLast("الدرس " + n + ": " + L.t);
    view().innerHTML = h; return;
  }
  if (tab === "ideas") {
    /* المراحل بطاقات متجاورة، والضغط يُظهر أفكارها شبكةً بلون أفتح؛ وفي الأسفل بطاقة «ختام الدرس» */
    const stages = lessonStages(L), ci = currentIdea(n), cst = ci ? stages.findIndex(st => st.ideas.includes(ci)) : -1;
    const sel = OPEN_STAGE[n] != null ? OPEN_STAGE[n] : -1, col = UCV(u);
    const nx = firstUnmastered(n), nxd = nx && L.ideas[nx - 1], pct = lessonPct(n);
    const SP = st => { let g = 0, t = 0; st.ideas.forEach(i => { const m = ideaMastery(n, i); for (const l in m.per) if (l !== "q") { g += m.per[l][0]; t += m.per[l][1] } }); return [g, t] };
    const cls = (inClass() || TMODE()) && !!L.mz, LK = lockedL(n), tH = i => LK ? `#/i/${n}/${i}` : `#/t/${n}/${i}/0`;
    const tl = (c, href, ico, title, sub, wide) => `<button class="ltl ${c} ${wide ? "wide" : ""}" onclick="location.hash='${href}'"><span class="lti2">${LICI(ico)}</span><span class="ltx2"><b>${title}</b><small>${sub}</small></span>${wide ? `<em class="ltg2">‹</em>` : ""}</button>`;
    const stList = () => `<div class="stlist" style="--uc:${col}">${stages.map((st, si) => { const [g, t] = SP(st), p2 = t ? Math.round(100 * g / t) : 0;
        const here = si === (cst < 0 ? 0 : cst), dn = t && g >= t;
        if (st.ideas.length === 1) { const i = st.ideas[0], d = L.ideas[i - 1], m = ideaMastery(n, i), qb = quizBest(n + "|i" + i), vid = videoFor(n, "ideas", i);
          return `<div class="strow st1 ${here ? "here" : ""} ${dn ? "done" : ""}"><button class="strh" onclick="location.hash='${tH(i)}'"><span class="stn">${dn ? "✓" : si + 1}</span><span class="stx"><b>${esc(st.t === d.n ? d.n : st.t)}${here ? ` <em class="sthere">أنت هنا</em>` : ""}</b><small>${st.t !== d.n ? "💡 " + esc(d.n) + " · " : ""}${g} من ${t}${vid ? " · ▶️" : ""}</small><span class="ltp"><i style="width:${p2}%"></i></span></span></button>
            <div class="itbx"><button onclick="location.hash='#/t/${n}/${i}/0'">🎯 تمارين <small>${g}/${t}</small></button>${m.per.q ? `<button class="${m.per.q[0] ? "ok" : ""}" onclick="location.hash='#/q/${n}/i/${i}'">✅ تحقّق <small>${qb != null ? qb + "/" + QCFG.i.n : "ابدأ"}</small></button>` : ""}</div></div>` }
        let r = `<div class="strow ${si === sel ? "on" : ""} ${here ? "here" : ""} ${dn ? "done" : ""}"><button class="strh" onclick="A.stage('${n}',${si === sel ? -1 : si})" aria-expanded="${si === sel}"><span class="stn">${dn ? "✓" : si + 1}</span><span class="stx"><b>${esc(st.t)}${here ? ` <em class="sthere">أنت هنا</em>` : ""}</b><small>${st.ideas.length} ${st.ideas.length > 2 ? "أفكار" : st.ideas.length === 2 ? "فكرتان" : "فكرة"} · ${g} من ${t}</small><span class="ltp"><i style="width:${p2}%"></i></span></span><em class="stchev">${si === sel ? "▴" : "▾"}</em></button></div>`;
        if (si === sel) r += `<div class="igrid2" style="--uc:${col}">` + st.ideas.map(i => { const d = L.ideas[i - 1], m = ideaMastery(n, i), vid = videoFor(n, "ideas", i);
          let g2 = 0, t2 = 0; for (const k in m.per) if (k !== "q") { g2 += m.per[k][0]; t2 += m.per[k][1] } const p3 = t2 ? Math.round(100 * g2 / t2) : 0, qb = quizBest(n + "|i" + i);
          return `<div class="itile ${i === ci ? "now" : ""} ${m.got >= m.need ? "done" : ""}"><button class="itn" onclick="location.hash='${tH(i)}'"><span class="inum">${i}</span><b>${esc(d.n)}</b>${vid ? `<span class="vi">▶️</span>` : ""}</button>
            <span class="ltp"><i style="width:${p3}%"></i></span>
            <div class="itbx"><button onclick="location.hash='#/t/${n}/${i}/0'">🎯 تمارين <small>${g2}/${t2}</small></button>${m.per.q ? `<button class="${m.per.q[0] ? "ok" : ""}" onclick="location.hash='#/q/${n}/i/${i}'">✅ تحقّق <small>${qb != null ? qb + "/" + QCFG.i.n : "ابدأ"}</small></button>` : ""}</div></div>` }).join("") + `</div>`;
        return r }).join("")}</div>`;
    const lt = quizBest(n + "|T"), ltr = P.quiz[n + "|T"], XQ = (examsOf(+u) || []).filter(q => q.l === n), xd = XQ.filter(q => examState(+u, q)).length;
    const tTr = tl("c-tr", "#/r/" + n, "t", "وضع التدريب", "الحل بعد كل سؤال"), tTs = tl("c-ts", "#/lt/" + n, "x", "وضع الاختبار", ltr && lt != null ? "أفضل نتيجة " + lt + "%" : "درجة في النهاية · وللطباعة");
    const tXp = XQ.length ? tl("c-xp", "#/xl/" + n, "e", "أسئلة الاختبارات السابقة", XQ.length + " سؤالاً على هذا الدرس · حللت " + xd, !cls) : "";
    const tBk = L.book ? tl("c-bk", "#/l/" + n + "/book", "b", "الكتاب المدرسي", bo.length + " تمريناً · حللت " + bRight) : "";
    const sec = (k, t, c) => `<div class="lsec3 ${c || ""}"><span class="lsn">${k}</span>${t}</div>`;
    h = `<div class="lh2 ${cls ? "slim" : ""}" style="--uc:${col}"><div class="lh2t"><h1>${esc(L.t)}</h1><span class="lh2p"><b>${pct}%</b><span class="ltp"><i style="width:${pct}%"></i></span></span></div>
        ${cls || LK ? "" : nxd ? `<button class="lh2go" onclick="location.hash='#/t/${n}/${nx}/0'">▶ تابع: ${esc(nxd.n)}</button>` : `<span class="lnxd">🌟 أتقنت كل أفكار الدرس</span>`}${L.mz && !GUEST() && !BROWSE() && !lockedL(n) ? `<button class="lprb" onclick="A.mzpr('${n}')">🖨️ اطبع الدرس PDF</button>` : ""}</div>`;
    if (cls) {
      h += lTools(n) + mzHero(n, col);
      h += `<details class="stdet" ${sel >= 0 ? "open" : ""}><summary><span class="stdi">${LICI("s")}</span><span><b>مراحل الدرس للمراجعة الذاتية</b><small>${stages.length} ${stages.length > 2 ? "مراحل" : "مرحلة"} · تمارين متدرّجة لكل فكرة</small></span><em>▾</em></summary>${stList()}</details>`;
    } else {
      h += `<div class="lvid" id="lvid" style="--uc:${col}"></div>${(setTimeout(() => lvFill(n), 0), "")}`;
      h += sec("①", "مراحل الدرس") + stList();
      if (L.mz || L.book) h += sec("②", "تدرّب أكثر") + `<div class="ltl-g">${L.mz ? tl("c-mz", "#/l/" + n + "/mz", "m", "الملزمة", mo.length + " سؤالاً · حللت " + mRight) : ""}${tBk}</div>`;
      h += sec(L.mz || L.book ? "③" : "②", "اختبر نفسك في الدرس") + `<div class="ltl-g">${tTr}${tTs}${tXp}</div>`;
      if (NOTCLS() || BROWSE()) h += sec(L.mz || L.book ? "④" : "③", "مع الأستاذ في الفصل") + `<div class="ltl-g">${["w|شرح الأستاذ|شرح أسئلة الملزمة على السبورة", "m|واجب الملزمة|يتابع الأستاذ إنجازك", "x|الاختبار السريع|على صفحات الملزمة بعد الحصة", "v|الحصة المباشرة|مع الأستاذ وزملائك"].map(x => { const [ic, t, sub] = x.split("|"); return `<button class="ltl c-cls glk" onclick="A.ncl()"><span class="lti2">${LICI(ic)}</span><span class="ltx2"><b>${t}</b><small>${sub}</small></span></button>` }).join("")}</div>`;
    }
    setLast("الدرس " + n + ": التدريبات");
    view().innerHTML = h; math(view()); return;
  }
  h = `<h1 class="pt" style="margin-bottom:6px">${tab === "mz" && L.mz ? "الملزمة" : "الكتاب المدرسي"}</h1>`;
  if (false) {
    h += `<div class="mline">اضغط على أي مرحلة لتختار فكرة منها <button class="mhelp" onclick="A.mhelp()">ⓘ ما معنى الإتقان؟</button></div>
    ${cur ? (() => { const d = L.ideas[cur - 1], st = ideaState(n, cur), m = ideaMastery(n, cur), vid = videoFor(n, "ideas", cur);
      return `<div class="icur"><button class="irow2 ${st} cur" onclick="location.hash='#/i/${n}/${cur}'"><span class="inum">${cur}</span><span class="inm"><small>الفكرة الحالية</small><b>${esc(d.n)}</b></span>${vid ? `<span class="ico3d vi">▶️</span>` : ""}<span class="go">‹</span></button>
        <div class="ilv">${[1, 2, 3].filter(l => m.per[l]).map(l => `<button class="lvb l${l} ${m.per[l][0] >= m.per[l][1] ? "ok" : ""}" onclick="location.hash='#/t/${n}/${cur}/${l}'">${LN(n, cur, l)} <small>${m.per[l][0]}/${m.per[l][1]}</small></button>`).join("")}${m.per.q ? `<button class="lvb lq ${m.per.q[0] ? "ok" : ""}" onclick="location.hash='#/q/${n}/i/${cur}'">تحقّق <small>${m.per.q[0] ? "✓" : "ابدأ"}</small></button>` : ""}</div></div>` })()
      : `<div class="mdone">🌟 أتقنت كل أفكار الدرس! انتقل إلى تمارين الكتاب أو راجع الدرس.</div>`}
    <div class="rvrow"><button class="btn" onclick="location.hash='#/r/${n}'">🎲 مراجعة الدرس</button>${L.mcq ? `<div class="qtests"><b>🏁 اختبارات الدرس</b><div>` + Array.from({ length: lessonTests(n) }, (_, k) => { const b = quizBest(n + "|L" + (k + 1)); return `<button class="btn qbtn ${quizPass(n + "|L" + (k + 1)) ? "ok" : ""}" onclick="location.hash='#/q/${n}/L/${k + 1}'">اختبار ${k + 1}${b != null ? " · " + b + "/" + QCFG.L.n : ""}</button>` }).join("") + `</div></div>` : ""}</div>`;
    setLast("الدرس " + n + ": " + L.t);
  } else if (tab === "mz") {
    const M = L.mz, pgN = pg ? +pg : 0;
    h += `<div class="mzhead"><span class="ico3d">📘</span><div><b>تمارين الملزمة</b><small>نفس أسئلة ملزمتك وبنفس الترقيم. حُلّ في الملزمة أولاً، ثم اختر السؤال هنا: «🎯 تحقق من إجابتك» ثم شاهد الحل النموذجي خطوة بخطوة.</small></div></div>
      <div class="legend"><span><i style="background:linear-gradient(145deg,#4ADE80,#15803D)"></i>حللته صحيحاً</span><span><i style="background:linear-gradient(145deg,#F87171,#B91C1C)"></i>أخطأت فيه — أعد حلّه</span><span><i class="l-done"></i>بدأت فيه</span><span><i style="background:linear-gradient(145deg,#60A5FA,#4338CA)"></i>لم تبدأ بعد</span></div>
      ${M.g.map(g => { const pages = [...new Set(g.ids.map(id => M.q[id].pg))], hit = pgN && pages.includes(pgN);
        return `<div class="card bgroup ${hit ? "pghit" : ""}" ${hit ? 'id="pghit"' : ""}><h3>${esc(g.t)} <span class="pgchip">ص ${pages.length > 1 ? pages[0] + "–" + pages[pages.length - 1] : pages[0]}</span></h3>${g.d && !/^ص /.test(g.d) ? `<p class="d">${g.d}</p>` : ""}<div class="nums">${g.ids.map(id => `<button class="num ${mzState(n, id)} ${pgN && M.q[id].pg === pgN ? "pgq" : ""}" onclick="location.hash='#/m/${n}/${id}'">${esc(M.q[id].l)}</button>`).join("")}</div></div>` }).join("")}`;
    setLast("الدرس " + n + ": تمارين الملزمة");
    view().innerHTML = h; math(view());
    const ph = $("#pghit"); if (ph) setTimeout(() => ph.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    return;
  } else {
    const B2 = L.book;
    if (L.pdf && (GUEST() || BROWSE())) h += `<div class="pdfs"><span class="glk">🔒 ورقة الطالب والحلول PDF متاحة للطلاب المسجّلين</span></div>`;
    else if (L.pdf) h += `<div class="pdfs"><a class="w" href="${L.pdf.worksheet}" download>🖨️ ورقة الطالب PDF</a><a class="s" href="${L.pdf.solutions}" download>📥 الحلول PDF</a></div>`;
    if (B2) {
      h += `<div class="legend"><span><i style="background:linear-gradient(145deg,#4ADE80,#15803D)"></i>حللته صحيحاً</span><span><i style="background:linear-gradient(145deg,#F87171,#B91C1C)"></i>أخطأت فيه — أعد حلّه</span><span><i class="l-done"></i>بدأت فيه</span><span><i style="background:linear-gradient(145deg,#60A5FA,#4338CA)"></i>لم تبدأ بعد</span></div>
      ${B2.g.map(g => `<div class="card bgroup"><h3>${esc(g.t)}</h3>${g.d ? `<p class="d">${g.d}</p>` : ""}<div class="nums">${g.ids.map(id => `<button class="num ${bookState(n, id)}" onclick="location.hash='#/b/${n}/${id}'">${esc(B2.q[id].l)}</button>`).join("")}</div></div>`).join("")}`;
    }
    setLast("الدرس " + n + ": تمارين الكتاب");
  }
  view().innerHTML = h; math(view());
}

function renderIdea(n, i) {
  const L = lessonOf(n); if (!L || !L.ideas || !L.ideas[i - 1]) { location.hash = "#/"; return }
  const d = L.ideas[i - 1], S = ideaStats(n, i), M = ideaMastery(n, i), vid = videoFor(n, "ideas", i), last = i === L.ideas.length;
  const stages = lessonStages(L), stageIx = stages.findIndex(st => st.ideas.includes(i)), stageEnd = stageIx >= 0 && stages[stageIx].ideas[stages[stageIx].ideas.length - 1] === i;
  curLesson = n; setBar("الدرس " + n, "#/l/" + n + "/ideas");
  view().innerHTML = `${stageIx >= 0 ? `<span class="chip">المرحلة ${stageIx + 1}: ${esc(stages[stageIx].t)}</span>` : ""}
    <h1 class="pt">${esc(d.n)}</h1>
    <div class="card">
      ${ruleHtml(d)}
      ${vid ? `<button class="vbtn" id="vb"><span class="pl ico3d">▶️</span><span>شاهد شرح الفكرة<small>فيديو من ${esc(C.teacher)}</small></span></button>` : ""}
    </div>
    <div class="card ladder"><b>طريقك لإتقان الفكرة</b>
      ${(() => { let g = 0, t = 0; for (const k in M.per) if (k !== "q") { g += M.per[k][0]; t += M.per[k][1] } return `<button class="trainbig" onclick="location.hash='#/t/${n}/${i}/0'"><span class="ico3d">🎯</span><span><b>ابدأ التدريب</b><small>${t} ${t > 10 ? "تمريناً" : "تمارين"} · حللت ${g} من ${t}</small></span><span class="go">‹</span></button>` })()}
      ${M.per.q ? (() => { const k = n + "|i" + i, b = quizBest(k); return `<button class="qcheck ${M.per.q[0] ? "ok" : ""}" onclick="location.hash='#/q/${n}/i/${i}'"><span class="ico3d">✅</span><span><b>تحقّق من فهمك</b><small>${QCFG.i.n} أسئلة اختيار من متعدد · النجاح ${QCFG.i.pass} من ${QCFG.i.n}${b != null ? " · أفضل نتيجة " + b + "/" + QCFG.i.n : ""}</small></span><span class="qst">${M.per.q[0] ? "اجتزته ✓" : "ابدأ ›"}</span></button>` })() : ""}
      ${isBig(n, i) ? (() => { const mc = M.per.c, ok = mc && mc[0] >= CORE_N; return `<button class="trainbig more ${ok ? "" : "lock"}" ${ok ? `onclick="location.hash='#/t/${n}/${i}/9'"` : "disabled"}><span class="ico3d">💪</span><span><b>تدرّب أكثر</b><small>${ok ? (fullPool(n, i).length - CORE_N) + " سؤالاً إضافياً" : "يُفتح بعد إتقان الفكرة"}</small></span></button>` })() : ""}
    </div>
    ${stageEnd ? `<button class="btn block lg" style="margin-top:10px" onclick="location.hash='#/r/${n}/${stageIx + 1}'">📝 اختبر نفسك في المرحلة ${stageIx + 1}</button>` : ""}
    <button class="btn block lg nextidea primary" onclick="location.hash='${last ? "#/l/" + n + "/ideas" : "#/i/" + n + "/" + (i + 1)}'">${last ? "عودة إلى التدريبات ›" : "الفكرة التالية: " + esc(L.ideas[i].n) + " ›"}</button>`;
  if (vid) $("#vb").onclick = () => openVideo(vid, d.n, n + "|i" + i);
  math(view()); setLast("الدرس " + n + " — " + d.n);
}

/* ---------- السؤال (تدريب / مراجعة / كتاب) ---------- */
let CUR = null; const ANS = {};
function _unusedPickEx(n, i, l, avoid) {
  const pool = lessonOf(n).ideas[i - 1].ex.filter(e => e.lvl === l);
  const fresh = pool.filter(e => !P.att[n + "|i" + i + "|" + e.id] && e.id !== avoid);
  const from = fresh.length ? fresh : pool.filter(e => e.id !== avoid).length ? pool.filter(e => e.id !== avoid) : pool;
  return from[Math.floor(Math.random() * from.length)];
}
function trainState(n, i, id) { const a = P.att[n + "|i" + i + "|" + id]; if (!a) return ""; if (a.r === 1) return "right"; if (a.r === 0) return "wrong"; return (a.c || a.h) ? "done" : "" }
function lvlMsg() { /* بعد الأسئلة الأساسية: زر «تدرّب أكثر» */
  if (!CUR || CUR.kind !== "train" || !isBig(CUR.n, CUR.i)) return "";
  if (CUR.l === 9) return `<button class="ideaLink" onclick="location.hash='#/t/${CUR.n}/${CUR.i}/0'">↩ العودة للأسئلة الأساسية (${CORE_N})</button>`;
  const extra = fullPool(CUR.n, CUR.i).length - CORE_N, m = ideaMastery(CUR.n, CUR.i).per.c;
  return m && m[0] >= CORE_N ? `<button class="ideaLink more" onclick="location.hash='#/t/${CUR.n}/${CUR.i}/9'">💪 أتقنت الفكرة! تدرّب أكثر (${extra} سؤالاً إضافياً)</button>`
    : `<div class="coremsg">حلّ ${CORE_PASS} من ${CORE_N} صحيحاً لتُتقن الفكرة — بعدها تفتح لك ${extra} سؤالاً إضافياً.</div>`;
}
function curEv(ok, grading, saw) {
  const a = P.att[CUR.key] || {}, tr = CUR.kind === "train" || CUR.kind === "review", L = lessonOf(CUR.n);
  const lab = tr ? "" : (CUR.kind === "mz" ? "سؤال " + CUR.q.l + " من الملزمة (ص " + CUR.q.pg + ")" : "تمرين " + CUR.q.l + " من الكتاب");
  if (grading === "auto") CUR.autoDone = 1;
  return { kind: CUR.kind, grading, n: CUR.n, i: tr ? CUR.i : (CUR.q.idea || 0), l: tr ? CUR.l : 0, qid: tr ? CUR.ex.id : CUR.id, key: CUR.key, ok, hints: a.h || 0, saw, secs: (Date.now() - (CUR.t0 || Date.now())) / 1000, label: lab };
}
/* شريط ثابت في صفحات التدريب: رجوع خطوة · إنهاء التدريب · الرئيسية */
const tendRow = () => CUR && CUR.kind === "review" ? `<div class="mdrow">${CUR.stage ? stageSw(CUR.n, CUR.stage, "r") : modeSw(CUR.n, "r")}<button class="tendb end sm" onclick="A.tend()">🏁 إنهاء التدريب</button></div>` : `<div class="tend"><button class="tendb back" onclick="A.tback()">‹ رجوع</button><button class="tendb end" onclick="A.tend()">🏁 إنهاء التدريب</button><button class="tendb home" onclick="location.hash='#/'"><img class="emi" src="icons/e/home.webp" alt=""> الرئيسية</button></div>`;
function renderTrain(n, i, l, review, qid) {
  const L = lessonOf(n); if (!L || !L.ideas) { location.hash = "#/"; return }
  curLesson = n; const stg = review === true ? 0 : +review || 0; /* true = مراجعة الدرس كاملاً */
  if (review) {
    const only = stg > 0 ? (lessonStages(L)[stg - 1] || {}).ideas : null;
    const all = []; L.ideas.forEach((d, k) => { if (!only || only.includes(k + 1)) d.ex.forEach(e => all.push([k + 1, e])) });
    const fresh = all.filter(([k, e]) => trainState(n, k, e.id) !== "right" && !(CUR && CUR.ex && CUR.ex.id === e.id && CUR.i === k));
    const from = fresh.length ? fresh : all;
    const [k, e] = from[Math.floor(Math.random() * from.length)];
    i = k; l = e.lvl; CUR = { kind: "review", n, i, l, ex: e, stage: stg };
    setBar("الدرس " + n + " — " + (stg > 0 ? "المرحلة " + stg + " · وضع التدريب" : "وضع التدريب"), "#/l/" + n + "/ideas"); setLast("الدرس " + n + ": " + (stg > 0 ? "مراجعة المرحلة " + stg : "مراجعة الدرس"));
  } else {
    const d0 = L.ideas[i - 1]; if (!d0) { location.hash = "#/l/" + n; return }
    l = l === 9 && isBig(n, i) ? 9 : 0; /* 0 = الأسئلة الأساسية (10)، 9 = «تدرّب أكثر» بباقي الأسئلة */
    const core = corePool(n, i), pool = l === 9 ? fullPool(n, i).filter(x => !core.includes(x)) : core; if (!pool.length) { location.hash = "#/i/" + n + "/" + i; return }
    let e = qid && pool.find(x => x.id === qid);
    if (!e) { e = pool.find(x => trainState(n, i, x.id) !== "right") || pool[0]; history.replaceState(null, "", "#/t/" + n + "/" + i + "/" + l + "/" + e.id) }
    CUR = { kind: "train", n, i, l, ex: e, pool, ix: pool.indexOf(e) };
    setPos(n, { kind: "train", i, l, q: e.id });
    setBar("التمارين", "#/l/" + n + "/ideas");
    setLast("الدرس " + n + " — " + d0.n);
  }
  CUR.key = n + "|i" + i + "|" + CUR.ex.id; CUR.steps = pickSteps(CUR.ex); CUR.q = CUR.ex; CUR.t0 = Date.now();
  const d = L.ideas[i - 1], vid = videoFor(n, "ideas", i);
  /* بلا أرقام للأسئلة: زر واحد لسؤال عشوائي */
  const canMore = review || CUR.pool.length > 1;
  /* شريط أدوات هادئ ورفيع فوق السؤال: المستويات + القاعدة + سؤال آخر — والسؤال هو العنصر البارز */
  const nav = ""; /* زر «غيّر السؤال» صار كبيراً في المنتصف تحت السؤال */
  const swapB = canMore ? `<button class="qswb" onclick="A.again()" title="سؤال آخر من نفس الفكرة">🔄 سؤال آخر</button>` : "";
  const ruleB = d.r ? `<button class="tbtn rulebtn ${RULE_OPEN ? "on" : ""}" onclick="A.rule()" aria-expanded="${RULE_OPEN}" title="القاعدة"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/></svg><span>القاعدة</span></button>` : "";
  const seg = review ? `<span class="tlabel">${stg > 0 ? "المرحلة " + stg + " · وضع التدريب" : "وضع التدريب"}</span>`
    : `<span class="tlabel"><b>${CUR.l === 9 ? "تدرّب أكثر — " : ""}سؤال ${CUR.ix + 1} من ${CUR.pool.length}</b> · ${esc(d.n)}</span>`;
  const homeBtn = `<a class="lhome" href="#/l/${n}/ideas" title="أفكار الدرس">📚<span> أفكار الدرس</span></a>`;
  const top = `<div class="card qcard"><div class="qtools">${seg}<span class="tsp"></span>${swapB}${homeBtn}${ruleB}${nav}</div>
    ${d.r ? `<div class="rulebox" id="rulebox" ${RULE_OPEN ? "" : "hidden"}>${ruleHtml(d)}</div>` : ""}
    <div class="qbox">${CUR.ex.ch ? `<span class="chb" title="سؤال بشكل غير مألوف — حاوله بعد الأسئلة الأسهل">⭐ تحدٍّ</span>` : ""}<div class="qtext">${PARTS(CUR.ex) ? PARTS(CUR.ex).stem + `<p class="pnote">✍️ الفقرات ومساحة حل كل فقرة في «مساحة الحل»</p>` : CUR.ex.q}</div></div></div>`;
  const extra = (review ? "" : lvlMsg()) + (vid ? `<button class="ideaLink v" id="qv"><span class="ico3d">▶️</span> شاهد شرح الفكرة</button>` : "");
  view().innerHTML = tendRow() + `<div class="qlayout"><div class="qside">${top}<div class="card hints" id="hints" hidden></div>${extra ? `<div class="card qextra">${extra}</div>` : ""}</div><div class="qmain">${solveHtml(PARTS(CUR.ex))}</div></div>`;
  if (vid) $("#qv").onclick = () => openVideo(vid, d.n, n + "|i" + i);
  mountSolve(); math(view().querySelector(".qtext")); if ($("#rulebox")) math($("#rulebox"));
  if (PARTS(CUR.ex)) { partsMount(view()); view().querySelectorAll(".pqt").forEach(e => math(e)) }
}
function renderBookQ(n, id, src) {
  const mz = src === "m", L = lessonOf(n), D = L && (mz ? L.mz : L.book); if (!D || !D.q[id]) { location.hash = "#/"; return }
  curLesson = n;
  const q = D.q[id], order = D.g.flatMap(g => g.ids), ix = order.indexOf(id), g = D.g.find(g => g.ids.includes(id)), R = mz ? "#/m/" : "#/b/", stF = mz ? mzState : bookState;
  CUR = { kind: mz ? "mz" : "book", n, id, key: n + (mz ? "|m|" : "|b|") + id, steps: pickSteps(q), q, t0: Date.now() };
  setPos(n, { kind: mz ? "mz" : "book", id });
  setBar(mz ? "الملزمة ص " + q.pg + " — سؤال " + q.l : "الدرس " + n + " — تمرين " + q.l, "#/l/" + n + (mz ? "/mz" + (MZP(n) ? "/" + q.pg : "") : "/book")); setLast(mz ? "الدرس " + n + ": سؤال " + q.l + " من الملزمة (ص " + q.pg + ")" : "الدرس " + n + ": تمرين " + q.l + " من الكتاب");
  const idea = q.idea && L.ideas ? L.ideas[q.idea - 1] : null, vid = videoFor(n, mz ? "mz" : "book", id), sa = att(CUR.key);
  view().innerHTML = `<div class="card qcard">
      <div class="bknav"><button class="btn" ${ix <= 0 ? "disabled" : ""} onclick="location.replace('${R}${n}/${order[ix - 1]}')">‹ السابق</button>
      <span class="chip">${mz ? "📘 ص " + q.pg + " · " : ""}${esc(g.t)}</span>
      <button class="btn" ${ix >= order.length - 1 ? "disabled" : ""} onclick="location.replace('${R}${n}/${order[ix + 1]}')">التالي ›</button></div>
      ${q.ch && !mz ? `<div class="chrow"><span class="chb">⭐ تحدٍّ</span><a class="chsim" href="#/t/${n}/${n === "5.2" ? 2 : 1}/0">🎯 تدرّب أولاً على أسئلة مشابهة أبسط ›</a></div>` : ""}
      <div class="qtext"><span class="lnum">${esc(q.l)}</span> ${PARTS(q) ? PARTS(q).stem + `<p class="pnote">✍️ الفقرات ومساحة حل كل فقرة في «مساحة الحل»</p>` : q.q}</div>
      ${idea ? (mz ? `<button class="ideaLink more" onclick="location.hash='#/i/${n}/${q.idea}'">💪 تدرّب أكثر: ${esc(idea.n)}</button>` : `<button class="ideaLink" onclick="location.hash='#/i/${n}/${q.idea}'">📘 هذا التمرين من فكرة: ${esc(idea.n)} — راجعها إن تعثّرت</button>`) : ""}
      ${vid ? `<button class="ideaLink" id="qv">▶️ شاهد شرح حلّ هذا التمرين</button>` : ""}
    </div>${q.ck ? `<div class="card ckbox" id="ckbox"><b>🎯 تحقق من إجابتك</b><small>حُلّ أولاً في الملزمة أو في مساحة الحل، ثم اختر الناتج الذي وصلت إليه:</small><div class="ckops">${q.ck.o.map((o, k) => `<button class="ckop ${sa.ck != null ? (o.ok ? "ok" : sa.ck === k ? "bad" : "") : ""}" onclick="A.ck(${k})" dir="ltr">\\(${o.t}\\)</button>`).join("")}</div><div class="ckmsg" id="ckmsg">${sa.ck != null ? ckMsg(q, sa.ck) : ""}</div></div>` : ""}<div class="card hints" id="hints" hidden></div>` + `<div class="card qnums"><b>${mz ? "أسئلة الملزمة" : "تمارين الدرس"}</b>${mz ? D.g.map(gg => `<div class="mzg"><small>${esc(gg.t)}</small><div class="nums">${gg.ids.map(x => `<button class="num sm ${stF(n, x)} ${x === id ? "cur" : ""}" onclick="location.replace('${R}${n}/${x}')">${esc(D.q[x].l)}</button>`).join("")}</div></div>`).join("") : `<div class="nums" style="margin-top:8px">${order.map(x => `<button class="num sm ${stF(n, x)} ${x === id ? "cur" : ""}" onclick="location.replace('${R}${n}/${x}')">${esc(D.q[x].l)}</button>`).join("")}</div>`}</div>`;
  view().innerHTML = tendRow() + `<div class="qlayout"><div class="qside">${view().innerHTML}</div><div class="qmain">${solveHtml(PARTS(q))}</div></div>`;
  if (BLOCK(n, id)) { const m0 = view().querySelector(".qmain"); if (m0) m0.innerHTML = bLockCard(); ["#ckbox", "#qv"].forEach(s0 => { const e0 = view().querySelector(s0); if (e0) e0.remove() }); view().querySelectorAll(".ideaLink,.chrow").forEach(e0 => e0.remove()); math(view().querySelector(".card")); return }
  if (vid) $("#qv").onclick = () => openVideo(vid, "تمرين " + q.l, n + (mz ? "|m" : "|b") + id);
  mountSolve(); math(view().querySelector(".card")); if ($("#ckbox")) math($("#ckbox"));
  if (PARTS(q)) { partsMount(view()); view().querySelectorAll(".pqt").forEach(e => math(e)) }
}

function ckMsg(q, k) {
  const o = q.ck.o[k];
  return o.ok ? `<p class="ckok">✔ إجابتك صحيحة! شاهد الحل النموذجي لتتأكد من خطواتك.</p>` : `<p class="ckno">✖ ليست هذه. ${o.why || ""}</p><p class="ckhint">راجع حلّك ثم قارن بالحل النموذجي.</p>`;
}
function solveHtml(P) {
  return `<div class="card ${P ? "haspart" : ""}" id="wcard">
    <h3 class="wtitle">✍️ مساحة الحل${P ? ` <small>— لكل فقرة مساحتها وحلّها</small>` : ""}</h3>${P ? partsHtml(P, CUR.key) : ""}
    <div class="tools" id="tools">
      <div class="pen-wrap"><button id="penbtn"><span class="sw" id="pensw"></span> القلم ▾</button>
        <div class="pen-menu" id="penmenu" hidden>
          <div class="pm-lbl">اللون</div><div class="pm-row">
            <button data-c="#111111"><span class="sw" style="background:#111"></span> أسود</button>
            <button data-c="#1f4fd8"><span class="sw" style="background:#1f4fd8"></span> أزرق</button>
            <button data-c="#c0392b"><span class="sw" style="background:#c0392b"></span> أحمر</button></div>
          <div class="pm-lbl">السُمك</div><div class="pm-row"><button data-w="3.5">عادي</button><button data-w="5.5">سميك</button></div>
        </div></div>
      <button id="eraser">🧽 ممحاة</button><button id="undo">↶ تراجع</button><button id="clr">🗑 مسح</button>
      <button id="pan" title="الإصبع يمرّر الصفحة، والقلم الإلكتروني فقط يكتب">✋ تمرير بالإصبع</button>
    </div>
    <div class="pad" id="padw"><canvas id="pad" aria-label="صفحة مسطّرة للكتابة"></canvas></div>
    <button class="padh" id="padh" type="button" title="اسحب لتكبير مساحة الحل أو تصغيرها، أو المس لإضافة سطر"><span></span></button>
    <p class="cap">اكتب كل خطوة في سطر — تكبر المساحة تلقائياً عندما تصل لآخر سطر، ويمكنك سحب المقبض أسفلها. الإصبع يمرّر الصفحة، فاضغط «القلم» لتكتب بإصبعك. القلم الإلكتروني يكتب دائماً.</p>
    <details class="typed-box" id="typedbox"><summary>⌨️ أو اكتب حلّك بالمعادلات</summary><div id="mlines" style="margin-top:8px"></div><button class="addln" id="addln">+ سطر جديد</button></details>
    <div class="actions"><button class="btn lg hintbtn" id="hintbtn"></button><button class="btn ok lg" id="cmpbtn"></button></div>
  </div>
  <div class="card" id="res" hidden></div>${qrepBtn(CUR && CUR.key)}`;
}
/* بلاغ خطأ في سؤال: يصل للمعلم في لوحته */
function qrepBtn(qid) { return qid && B.student && B.student.reg && !B.student.teacher && !GUEST() ? `<p class="qrep"><button type="button" class="lnk" onclick="A.qrep('${esc(String(qid)).replace(/'/g, "")}')">🚩 أبلغ عن خطأ في هذا السؤال</button></p>` : "" }

/* ---------- لوح الكتابة ---------- */
/* الوضع الافتراضي على الأجهزة اللمسية: التمرير بالإصبع، ويتحوّل للكتابة عند اختيار القلم */
const TOOL = { c: "#111111", w: 3.5, e: false }; /* قلم أسمك مثل سبورة الشرح */ let PAN = (navigator.maxTouchPoints || 0) > 0 || matchMedia("(pointer:coarse)").matches, ro = null;
function mountSolve() {
  const k = CUR.key; const A0 = ANS[k] || (ANS[k] = { s: [], H: 192, tx: [""], ink: null, show: false, hint: 0 });
  CUR.A = A0; const a = att(k); TOOL.e = false; /* سؤال جديد يبدأ بلا ممحاة */
  CUR.A.hint = Math.max(CUR.A.hint, 0);
  const cv = $("#pad"), cx = cv.getContext("2d"), wrap = $("#padw");
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let K = 1; /* سُمك الخط ثابت على الشاشة مهما تغيّر المقياس */
  const setS = (x, s, w) => { x.globalCompositeOperation = s.e ? "destination-out" : "source-over"; x.strokeStyle = s.e ? "#000" : s.c; x.lineWidth = (s.e ? s.w * 8 : w) / K; x.lineCap = x.lineJoin = "round" };
  const seg = (x, s, i) => { const p = s.p; if (i == 1) { setS(x, s, p[0][2]); const m = mid(p[0], p[1]); x.beginPath(); x.moveTo(p[0][0], p[0][1]); x.lineTo(m[0], m[1]); x.stroke(); return } const m1 = mid(p[i - 2], p[i - 1]), m2 = mid(p[i - 1], p[i]); setS(x, s, p[i - 1][2]); x.beginPath(); x.moveTo(m1[0], m1[1]); x.quadraticCurveTo(p[i - 1][0], p[i - 1][1], m2[0], m2[1]); x.stroke() };
  const endSeg = (x, s) => { const p = s.p, n = p.length; if (n < 2) return; const m = mid(p[n - 2], p[n - 1]); setS(x, s, p[n - 1][2]); x.beginPath(); x.moveTo(m[0], m[1]); x.lineTo(p[n - 1][0], p[n - 1][1]); x.stroke() };
  const paint = (x, s) => { const p = s.p; if (p.length == 1) { setS(x, s, p[0][2]); x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(p[0][0], p[0][1], (s.e ? s.w * 8 : p[0][2]) / 2 / K, 0, 6.3); x.fill(); return } for (let i = 1; i < p.length; i++)seg(x, s, i); endSeg(x, s) };
  const redraw = () => { cx.globalCompositeOperation = "source-over"; cx.clearRect(0, 0, A0.refW || cv.clientWidth, A0.H); for (const s of A0.s) paint(cx, s) };
  /* كل النقاط تُخزَّن بعرض مرجعي ثابت (refW) وتُعرض بمقياس العرض الحالي:
     فعند تدوير الجهاز أو تغيير حجم النافذة يتكيّف الحل المكتوب بدل أن يُقصّ */
  const size = () => { const w = wrap.clientWidth, d = window.devicePixelRatio || 1; if (!w) return; if (!A0.refW) A0.refW = w; const k = w / A0.refW; K = k;
    cv.style.width = w + "px"; cv.style.height = Math.round(A0.H * k) + "px"; cv.width = Math.round(w * d); cv.height = Math.round(A0.H * k * d);
    cx.setTransform(d * k, 0, 0, d * k, 0, 0); wrap.style.backgroundSize = (24 * k) + "px " + (24 * k) + "px"; redraw() };
  const pt = e => { const r = cv.getBoundingClientRect(), k = r.width / (A0.refW || r.width); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k] };
  const pw = e => TOOL.w * (.55 + .9 * e.pressure);
  let st = null, penT = 0;
  const add = e => { const q = pt(e), l = st.p[st.p.length - 1], dd = Math.hypot(q[0] - l[0], q[1] - l[1]); if (dd < 1.2) return; let w; if (e.pointerType === "pen" && e.pressure > 0) w = pw(e); else { const v = dd / Math.max(1, e.timeStamp - st.t); w = l[2] * .7 + TOOL.w * Math.max(.62, Math.min(1.25, 1.3 - v * .45)) * .3 } st.t = e.timeStamp; st.p.push([q[0], q[1], w]); seg(cx, st, st.p.length - 1) };
  const LINE = 96, MINH = 192;
  const contentBottom = () => { let y = 0; for (const t of A0.s) if (!t.e) for (const q of t.p) y = Math.max(y, q[1] + (q[2] || 0)); return y };
  const minFit = () => Math.max(MINH, Math.ceil((contentBottom() + 12) / LINE) * LINE);
  const grow = st => { if (st.e) return; let y = 0, len = 0; for (let k = 0; k < st.p.length; k++) { y = Math.max(y, st.p[k][1]); if (k) len += Math.hypot(st.p[k][0] - st.p[k - 1][0], st.p[k][1] - st.p[k - 1][1]) }
    if (len < 10) return; /* لمسة أو نقطة: لا تكبير */
    if (y > A0.H - LINE * 0.45) { A0.H = Math.ceil((y + LINE * 0.45) / LINE) * LINE; size() } };
  /* تصغير تلقائي بعد التراجع أو المسح: على قدر الكتابة + سطر فارغ */
  const shrink = () => { const h = Math.max(MINH, minFit() + (contentBottom() ? LINE : 0)); if (h < A0.H) { A0.H = h; size() } };
  cv.addEventListener("pointerdown", e => {
    if (e.pointerType === "pen") penT = Date.now();
    if (e.pointerType === "touch" && (PAN || Date.now() - penT < 1200)) return;
    if (!e.isPrimary || e.button > 0 || st) return;
    const q = pt(e), er = TOOL.e || (e.pointerType === "pen" && (e.buttons & 32) > 0);
    st = { c: TOOL.c, w: TOOL.w, e: er, p: [[q[0], q[1], e.pointerType === "pen" && e.pressure > 0 ? pw(e) : TOOL.w]], t: e.timeStamp, id: e.pointerId };
    A0.s.push(st); paint(cx, st); try { cv.setPointerCapture(e.pointerId) } catch (x) {} e.preventDefault();
  });
  cv.addEventListener("pointermove", e => { if (!st || st.id !== e.pointerId) return; const L = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (L.length) for (const c of L) add(c); else add(e); e.preventDefault() });
  const up = e => { if (st && st.id === e.pointerId) { endSeg(cx, st); const s = st; st = null; grow(s); onInk() } };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  if (ro) ro.disconnect(); ro = new ResizeObserver(size); ro.observe(wrap); size();
  CUR.redraw = redraw; CUR.size = size; CUR.paint = paint; CUR.setK = v => { const o = K; K = v; return o };

  /* الأدوات */
  const penbtn = $("#penbtn"), menu = $("#penmenu");
  const upd = () => {
    penbtn.classList.toggle("on", !PAN && !TOOL.e); $("#eraser").classList.toggle("on", !PAN && TOOL.e); $("#pensw").style.background = TOOL.c;
    menu.querySelectorAll("[data-c]").forEach(b => b.classList.toggle("on", b.dataset.c === TOOL.c));
    menu.querySelectorAll("[data-w]").forEach(b => b.classList.toggle("on", +b.dataset.w === TOOL.w));
    $("#pan").classList.toggle("on", PAN); wrap.classList.toggle("panmode", PAN);
  };
  penbtn.onclick = e => { e.stopPropagation(); if (PAN || TOOL.e) { PAN = false; TOOL.e = false; menu.hidden = true } else menu.hidden = !menu.hidden; upd() };
  menu.onclick = e => { e.stopPropagation(); const b = e.target.closest("button"); if (!b) return; if (b.dataset.c) { TOOL.c = b.dataset.c; menu.hidden = true } if (b.dataset.w) TOOL.w = +b.dataset.w; TOOL.e = false; PAN = false; upd() };
  $("#eraser").onclick = () => { TOOL.e = PAN ? true : !TOOL.e; PAN = false; menu.hidden = true; upd() };
  $("#pan").onclick = () => { PAN = !PAN; menu.hidden = true; upd() };
  $("#undo").onclick = () => { A0.s.pop(); redraw(); shrink(); onInk() };
  /* مقبض أسفل مساحة الحل: اسحبه لتكبير المساحة أو تصغيرها، أو المسه لإضافة سطر */
  const hdl = $("#padh"); let hd = null;
  hdl.addEventListener("pointerdown", e => { hd = { y: e.clientY, h: A0.H, moved: false }; try { hdl.setPointerCapture(e.pointerId) } catch (x) {} e.preventDefault() });
  hdl.addEventListener("pointermove", e => { if (!hd) return; const k = wrap.clientWidth / (A0.refW || wrap.clientWidth), dy = (e.clientY - hd.y) / k;
    if (Math.abs(dy) > 6) hd.moved = true; const h = Math.max(minFit(), Math.round((hd.h + dy) / LINE) * LINE); if (h !== A0.H) { A0.H = h; size() } });
  const hup = () => { if (hd && !hd.moved) { A0.H += LINE; size() } hd = null };
  hdl.addEventListener("pointerup", hup); hdl.addEventListener("pointercancel", () => hd = null);
  let ct = null; const clr = $("#clr");
  const resetClr = () => { clearTimeout(ct); clr.classList.remove("confirm"); clr.textContent = "🗑 مسح" };
  clr.onclick = () => {
    if (!clr.classList.contains("confirm")) { clr.classList.add("confirm"); clr.textContent = "⚠️ اضغط مرة أخرى لمسح حلّك"; ct = setTimeout(resetClr, 3500); return }
    resetClr(); A0.s = []; A0.tx = [""]; A0.ink = null; A0.H = 192; A0.refW = 0; size(); drawLines(); if (A0.show) renderRes();
  };
  upd();

  /* الكتابة بالمعادلات (تُحمَّل عند الحاجة) */
  const tb = $("#typedbox"); tb.open = A0.tx.some(t => t.trim());
  tb.addEventListener("toggle", () => { if (tb.open) ensureMathLive().then(drawLines) });
  if (tb.open) ensureMathLive().then(drawLines);
  $("#addln").onclick = () => { A0.tx.push(""); drawLines() };

  $("#hintbtn").onclick = () => { if (A0.hint < CUR.steps.length) { do { A0.hint++ } while (A0.hint < CUR.steps.length && CUR.steps[A0.hint - 1] === "%HR"); a.h = Math.max(a.h || 0, A0.hint); a.t = Date.now(); saveP() } renderHints(true) };
  $("#cmpbtn").onclick = () => {
    A0.show = !A0.show;
    if (A0.show) { A0.ink = A0.s.length ? inkImage() : null; a.c = 1; a.t = Date.now(); if (CUR.kind === "train" || CUR.kind === "review") a.l = (CUR.ex && CUR.ex.lvl) || 1; saveP() }
    renderRes(); if (A0.show) setTimeout(() => $("#res").scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  if (CUR.kind === "train" || CUR.kind === "review") { a.l = (CUR.ex && CUR.ex.lvl) || 1 }
  renderHints(false); renderRes();
}
let inkT = null;
function onInk() { const A0 = CUR.A; if (!A0.show) return; clearTimeout(inkT); inkT = setTimeout(() => { A0.ink = A0.s.length ? inkImage() : null; renderMine() }, 700) }
function inkImage() {
  const A0 = CUR.A, cv = $("#pad"), w = Math.round(A0.refW || cv.clientWidth), H = A0.H;
  const L = document.createElement("canvas"); L.width = w; L.height = H; const lx = L.getContext("2d");
  const tmp = { s: A0.s };
  // إعادة الرسم على لوح مؤقت بنفس الدوال
  const oldK = CUR.setK(1); for (const s of tmp.s) CUR.paint(lx, s); CUR.setK(oldK);
  const d = lx.getImageData(0, 0, w, H).data; let x0 = w, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (x1 < 0) return null;
  const pad = 14; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, k = Math.min(1, 900 / cw);
  const O = document.createElement("canvas"); O.width = Math.round(cw * k); O.height = Math.round(ch * k); const ox = O.getContext("2d");
  ox.fillStyle = "#fff"; ox.fillRect(0, 0, O.width, O.height); ox.drawImage(L, x0, y0, cw, ch, 0, 0, O.width, O.height);
  return O.toDataURL("image/png");
}
let mlP = null;
function ensureMathLive() {
  if (window.MathfieldElement) return Promise.resolve();
  if (mlP) return mlP;
  mlP = new Promise(res => { const s = document.createElement("script"); s.src = "vendor/mathlive/mathlive.min.js";
    s.onload = () => { try { MathfieldElement.fontsDirectory = "vendor/mathlive/fonts/"; MathfieldElement.soundsDirectory = null } catch (e) {} res() };
    s.onerror = () => res(); document.head.appendChild(s) });
  return mlP;
}
function drawLines() {
  const A0 = CUR.A, box = $("#mlines"); if (!box) return; box.innerHTML = "";
  A0.tx.forEach((t, i) => {
    const r = document.createElement("div"); r.className = "mrow";
    let f;
    if (window.MathfieldElement) { f = document.createElement("math-field"); f.setAttribute("dir", "ltr"); f.value = t; f.addEventListener("input", () => { A0.tx[i] = f.value || ""; if (A0.show) { clearTimeout(inkT); inkT = setTimeout(renderMine, 600) } }) }
    else { f = document.createElement("input"); f.className = "codein"; f.style.cssText = "font-size:1rem;letter-spacing:0;text-transform:none"; f.value = t; f.oninput = () => A0.tx[i] = f.value }
    const d = document.createElement("button"); d.className = "del"; d.textContent = "×"; d.title = "حذف السطر";
    d.onclick = () => { A0.tx.splice(i, 1); if (!A0.tx.length) A0.tx = [""]; drawLines(); if (A0.show) renderMine() };
    r.append(f, d); box.append(r);
  });
}
function renderHints(scroll) {
  const A0 = CUR.A, tot = CUR.steps.length, h = A0.hint, el = $("#hints"), b = $("#hintbtn");
  b.textContent = h === 0 ? "💡 تلميح" : h < tot ? `💡 الخطوة التالية (${h}/${tot})` : "💡 انتهت الخطوات";
  b.disabled = h >= tot;
  el.hidden = h === 0 || A0.show;
  if (!h || A0.show) { el._n = 0; el._k = ""; el._s = null; return }
  const sw = el.querySelector(".stepsw"), head = el.querySelector("h4");
  if (el._k === CUR.key && el._s === CUR.steps && sw && el._n && el._n <= h) {
    /* نضيف الخطوات الجديدة فقط: لا يُعاد رسم ما سبق، فلا تهتز الصفحة */
    sw.querySelectorAll(".step-reveal,.ibp-in,.fresh").forEach(x => x.classList.remove("fresh"));
    for (let i = el._n; i < h; i++) { const t = document.createElement("div"); t.className = "fresh"; t.innerHTML = stepHtml(CUR.steps[i], 0, i === h - 1); sw.appendChild(t); math(t) }
    head.textContent = `💡 خطوات الحل (${h} من ${tot}) — حاول أن تكمل بنفسك`;
  } else {
    el.innerHTML = `<h4>💡 خطوات الحل (${h} من ${tot}) — حاول أن تكمل بنفسك</h4><div class="stepsw">` + ibpSwitch(CUR.q) + CUR.steps.slice(0, h).map((s, i) => stepHtml(s, 0, i === h - 1)).join("") + `</div>`; math(el);
  }
  el._n = h; el._k = CUR.key; el._s = CUR.steps;
  if (scroll) setTimeout(() => { const r = el.getBoundingClientRect(), vh = window.innerHeight; if (r.bottom > vh || r.top < 60) el.scrollIntoView({ behavior: "smooth", block: r.height > vh - 80 ? "start" : "nearest" }) }, 180);
}
function renderMine() {
  const A0 = CUR.A, el = $("#mine"); if (!el) return;
  let m = A0.ink ? `<img src="${A0.ink}" alt="حلّك">` : "";
  const tx = A0.tx.filter(t => t.trim()); if (tx.length) m += `<div style="border-top:1px dashed var(--line);margin-top:6px">${tx.map(t => `<div class="eq">\\[${t}\\]</div>`).join("")}</div>`;
  el.innerHTML = m || `<p class="empty">لم تكتب حلاً بعد. حاول أن تحلّ بنفسك أولاً.</p>`; math(el);
}
function renderRes() {
  const A0 = CUR.A, res = $("#res"), b = $("#cmpbtn"), a = att(CUR.key);
  b.innerHTML = A0.show ? '<img class="emi" src="icons/e/eyeoff.webp" alt=""> إخفاء المقارنة' : "✅ قارن حلّي بالنموذجي";
  res.hidden = !A0.show; renderHints(false);
  if (!A0.show) return;
  let nextBtn = "";
  if (CUR.kind === "review") nextBtn = `<button class="btn primary" onclick="A.again()">🎲 سؤال آخر</button>`;
  else if (CUR.kind === "train") {
    const L = lessonOf(CUR.n), more = CUR.pool.length > 1, nq = CUR.pool[CUR.ix + 1];
    const nxt = (nq ? `<button class="btn" onclick="A.pick('${nq.id}')">السؤال التالي ›</button>` : (CUR.l !== 9 && isBig(CUR.n, CUR.i) ? `<button class="btn" onclick="location.hash='#/t/${CUR.n}/${CUR.i}/9'">💪 تدرّب أكثر ›</button>` : ""))
      + (CUR.i < L.ideas.length ? `<button class="btn" onclick="location.hash='#/i/${CUR.n}/${CUR.i + 1}'">الفكرة التالية ›</button>`
      : `<button class="btn" onclick="location.hash='#/l/${CUR.n}/ideas'">عودة إلى التدريبات</button>`);
    nextBtn = (more ? `<button class="btn primary" onclick="A.again()">🎲 سؤال آخر ›</button>` : "") + nxt;
  }
  const xb = CUR.kind === "exam" ? (() => { const Q = examsOf(CUR.u), ix = Q.findIndex(q => q.id === CUR.id); return ix < Q.length - 1 ? `<button class="btn primary" onclick="location.replace('#/x/${CUR.u}/${Q[ix + 1].id}')">السؤال التالي ›</button>` : `<button class="btn primary" onclick="location.hash='#/x/${CUR.u}'">أنهيت الأسئلة ✓ — عودة للقائمة</button>` })() : "";
  const nb = (CUR.kind === "book" || CUR.kind === "mz") ? (() => { const L = lessonOf(CUR.n), D = CUR.kind === "mz" ? L.mz : L.book, o = D.g.flatMap(g => g.ids), ix = o.indexOf(CUR.id); return ix < o.length - 1 ? `<button class="btn primary" onclick="location.hash='${CUR.kind === "mz" ? "#/m/" : "#/b/"}${CUR.n}/${o[ix + 1]}'">${CUR.kind === "mz" ? "السؤال التالي في الملزمة ›" : "التمرين التالي ›"}</button>` : "" })() : "";
  res.innerHTML = `<div class="cmp"><div class="pane"><h4>✍️ حلّك</h4><div id="mine"></div></div>
    <div class="pane model"><h4>✅ الحل النموذجي</h4>${ibpSwitch(CUR.q)}<div class="handwriting">${(() => { let d = 0; return CUR.steps.map(s => { const h = `<div class="${renderRes.noAnim ? "" : "step-reveal"}" style="animation-delay:${d.toFixed(2)}s">${stepHtml(s, d, !renderRes.noAnim)}</div>`; d += s === "%HR" ? .1 : s.startsWith("%GRAPH") && window.IMZ_GRAPH ? IMZ_GRAPH.dur(s) : window.IMZ_IBP ? IMZ_IBP.dur(s) : .35; return h }).join("") })()}</div></div></div>
    <div class="self"><p>قارن بصدق: هل كان حلّك صحيحاً؟</p><div class="selfrow">
      <button class="btn yes ${a.r === 1 ? "on" : ""}" onclick="A.self(1)">✔ حلّي صحيح</button>
      <button class="btn no ${a.r === 0 ? "on" : ""}" onclick="A.self(0)">✖ أخطأت</button></div></div>
    <div class="after">${W && W.on && errList().length && CUR.kind !== "exam" ? `<button class="btn primary" onclick="location.hash='#/w'">🔁 التالي من أخطائي (${errList().length})</button>` : ""}${nextBtn}${nb}${xb}</div>`;
  math(res.querySelector(".model")); renderMine();
}
const OPEN_STAGE = {};
/* قائمة منسدلة بأسئلة المستوى: تُفتح باللمس في كل الأجهزة، وبمرور المؤشر على الكمبيوتر */
const HOVER = matchMedia("(hover:hover) and (pointer:fine)").matches;
function stAttrs(n, si) { return `onclick="A.stmenu(event,'${n}',${si})"` + (HOVER ? ` onmouseenter="A.sthover(event,'${n}',${si})" onmouseleave="A.lvleave()"` : "") }
let lvTimer = null, lvKey = "";
/* مرحلة بفكرة واحدة: الدخول مباشرة بلا قائمة منسدلة */
function stDirect(n, si) {
  try { const L = lessonOf(n), st = lessonStages(L)[si]; if (!st || st.ideas.length !== 1) return "";
    const i = st.ideas[0], d = L.ideas[i - 1]; return "#/t/" + n + "/" + i + "/" + (d.flat ? 1 : nextLevel(n, i)) } catch (e) { return "" }
}
function stBuild(btn, n, si) {
  const menu = $("#lvmenu"), L = lessonOf(n), st = lessonStages(L)[si], cur = currentIdea(n);
  const done = st.ideas.filter(i => ideaState(n, i) === "done").length;
  menu.innerHTML = `<div class="lvmh">المرحلة ${si + 1}: ${esc(st.t)} <small>${st.ideas.length} أفكار</small></div>
    ${st.ideas.map(i => { const s2 = ideaState(n, i), vid = videoFor(n, "ideas", i);
      return `<button class="lvmi ${s2} ${i === cur ? "now" : ""}" onclick="location.hash='#/i/${n}/${i}'"><span class="qn">${s2 === "done" ? "✓" : "•"}</span><span class="nm">${esc(L.ideas[i - 1].n)}</span>${vid ? `<span>▶️</span>` : ""}${i === cur ? `<span class="itag">الحالية</span>` : s2 === "done" ? `<span class="okt">متقنة</span>` : ""}</button>` }).join("")}
    <button class="lvmi quiz" onclick="location.hash='#/r/${n}/${si + 1}'"><span class="qn">📝</span><span class="nm">اختبر نفسك في المرحلة ${si + 1}${L.mcq && quizBest(n + "|s" + (si + 1)) != null ? " · أفضل " + quizBest(n + "|s" + (si + 1)) + "/" + QCFG.s.n : ""}</span>${L.mcq && quizPass(n + "|s" + (si + 1)) ? `<span class="okt">ناجح</span>` : ""}</button>`;
  menu.hidden = false;
  const r = btn.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 16);
  menu.style.width = w + "px";
  let left = r.left + r.width / 2 - w / 2; left = Math.max(8, Math.min(left, window.innerWidth - w - 8)); menu.style.left = left + "px";
  const below = window.innerHeight - r.bottom - 12, above = r.top - 70;
  menu.style.maxHeight = Math.min(Math.max(below, above), 460) + "px";
  if (below >= 220 || below >= above) { menu.style.top = (r.bottom + 6) + "px"; menu.style.bottom = "auto" }
  else { menu.style.top = "auto"; menu.style.bottom = (window.innerHeight - r.top + 6) + "px" }
  lvKey = n + "|" + si;
}
function lvClose() { const m = $("#lvmenu"); if (m) { m.hidden = true; lvKey = "" } }
document.addEventListener("click", e => { if (!e.target.closest("#lvmenu") && !e.target.closest(".sstep")) lvClose() });
window.addEventListener("scroll", () => { if (!HOVER) return; lvClose() }, { passive: true });
window.addEventListener("hashchange", lvClose);
let RULE_OPEN = false;
function themeNow() { try { const t = localStorage.getItem("imz-theme"); return t === "classic" || t === "new" || t === "pastel" ? t : "imz" } catch (e) { return "imz" } }
window.A = {
  /* بدء الاختبار/الواجب بضغطة: الواجب مباشرة، والاختبار المؤقَّت بنافذة تأكيد صغيرة */
  asgTab(k) { ASG.tab = k; renderAsgList() },
  asgPrac(id) { /* v324: تدريب على اختبار فاتك — نفس الأسئلة بلا درجة تُحسب */
    const a = (ASG.lastL || []).find(x => x.id === id); if (!a) return;
    const qids = a.qids && a.qids.length ? a.qids : asgPick(a, 1);
    const mk = () => { const m = [], e = []; qids.forEach((qid, i) => { const it = asgItem(qid); if (!it) return; const n = String(qid).split("|")[0];
        if (it.essay) e.push({ id: "ap" + i, q: it.q, s: it.s, l: n, src: "x", tag: "" });
        else if (it.o) m.push({ id: "ap" + i, q: it.q, o: it.o.map(o => typeof o === "string" ? o : o.t), a: typeof it.a === "number" ? it.a : it.o.findIndex(o => o.ok), s: it.s, l: n, src: "x", tag: "" }) });
      const ls = a.lessons || [], n0 = ls[0] || "4.1", cu = C.units.find(x => x.u == String(n0).split(".")[0]) || { name: "", lessons: [] };
      return { m, e, no: String(1000 + Math.floor(Math.random() * 9000)), cfg: { title: "تدريب: " + a.title, lessons: ls }, cu, date: new Date().toLocaleDateString("ar-QA-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }) } };
    window.IMZ_TX({ title: "🔁 تدريب: " + a.title, back: "#/as", make: mk }) },
  asgGo(id) {
    const a = (ASG.lastL || []).find(x => x.id === id); const go = () => { try { sessionStorage.setItem("imz_asg_go", id) } catch (e) {} location.hash = "#/as/" + id };
    if (!a) { location.hash = "#/as/" + id; return }
    const st = asgState(a); if (st === "result" || st === "sent" || st === "missed") { location.hash = "#/as/" + id; return }
    if (a.kind !== "test" || !a.minutes || st === "doing") return go();
    const nE = (a.qids || []).filter(asgIsE).length;
    let d = document.getElementById("asgdlg"); if (!d) { d = document.createElement("div"); d.id = "asgdlg"; d.className = "tendd"; document.body.appendChild(d) }
    d.innerHTML = `<div class="tendbox"><div class="tic">📝</div><h2>${esc(a.title)}</h2><p>⏱ المدة <b>${a.minutes} دقيقة</b> تبدأ الآن · ${st === "retake" ? "محاولتك الثانية" : "محاولة واحدة"}</p>${nE ? `<p>✍️ منها ${nE} مقالي: اكتب حلك أو صوّره</p>` : ""}<p class="small">📊 النتيجة والحل بعد انتهاء الموعد</p>
      <div class="tendact"><button class="btn primary lg" id="asgok">ابدأ الآن ←</button><button class="btn" id="asgno">لاحقاً</button></div></div>`;
    d.hidden = false; const x = () => { d.hidden = true }; d.querySelector("#asgno").onclick = x; d.onclick = e => { if (e.target === d) x() }; d.querySelector("#asgok").onclick = () => { x(); go() };
  },
  tback() { const h = location.hash; history.back(); setTimeout(() => { if (location.hash === h) location.hash = CUR && CUR.n ? "#/l/" + CUR.n + "/ideas" : "#/" }, 350) },
  tend() {
    const c = CUR || {}, n = c.n; let msg = "";
    if (c.kind === "train" && c.pool) { const r = c.pool.filter(x => trainState(n, c.i, x.id) === "right").length; msg = `حللت صحيحاً <b>${r}</b> من <b>${c.pool.length}</b> سؤالاً في هذه الفكرة.` }
    const back = !n ? "#/" : c.kind === "train" ? "#/i/" + n + "/" + c.i : c.kind === "mz" ? "#/l/" + n + "/mz" : c.kind === "book" ? "#/l/" + n + "/book" : "#/l/" + n + "/ideas";
    let d = document.getElementById("tendd"); if (!d) { d = document.createElement("div"); d.id = "tendd"; d.className = "tendd"; document.body.appendChild(d) }
    d.innerHTML = `<div class="tendbox"><div class="tic">🏁</div><h2>انتهى التدريب</h2>${msg ? `<p>${msg}</p>` : ""}<p class="small">تقدّمك محفوظ، ويمكنك المتابعة من حيث توقفت في أي وقت.</p>
      <div class="tendact"><a class="btn primary" href="${back}">📚 ${c.kind === "train" ? "صفحة الفكرة" : "صفحة الدرس"}</a><a class="btn" href="#/">🏠 الرئيسية</a><button class="btn" id="tendx">↩ أكمل التدريب</button></div></div>`;
    d.hidden = false; const x = () => { d.hidden = true }; d.querySelector("#tendx").onclick = x; d.querySelectorAll("a").forEach(a => a.addEventListener("click", x)); d.onclick = e => { if (e.target === d) x() };
  },
  agGo(k) { const Z = ASG.cur; if (!Z) return; asgKeepE(); Z.idx = Math.max(0, Math.min(Z.items.length - 1, k)); asgDraw(); window.scrollTo(0, 0) },
  agPick(oi) { const Z = ASG.cur; if (!Z) return; Z.ans[Z.items[Z.idx].qid] = oi; try { localStorage.setItem(Z.key, JSON.stringify(Z.ans)) } catch (e) {} const y = window.scrollY; asgDraw(); window.scrollTo(0, y) },
  agSend() { asgSend(false) },
  async qrep(qid) {
    const note = prompt("🚩 ما الخطأ في هذا السؤال؟\n(مثال: الإجابة الصحيحة خاطئة، خطوة في الحل غير صحيحة، الرسم لا يطابق السؤال)");
    if (note == null) return; if (!B.sb) return toast("تعذّر الإرسال الآن");
    try { const { data, error } = await B.sb.rpc("report_question", { p_code: B.student.code, p_qid: String(qid), p_place: location.hash, p_note: note.trim() });
      if (error) throw error; toast(data && data.ok ? (data.dup ? "وصل بلاغك عن هذا السؤال من قبل — شكراً لك" : "✅ وصل بلاغك للأستاذ — شكراً لك") : data && data.err === "many" ? "وصلت للحد اليومي للبلاغات" : "تعذّر إرسال البلاغ") }
    catch (e) { toast("تعذّر إرسال البلاغ — تأكد من الإنترنت") }
  },
  theme(k) { try { localStorage.setItem("imz-theme", k) } catch (e) {} document.documentElement.setAttribute("data-th", k); const l = document.getElementById("themecss"); if (l) l.href = k === "classic" ? "css/classic.css" : "css/app.css";
    const PX = k === "imz" || k === "pastel"; let x = document.getElementById("themex"); if (PX && !x) { x = document.createElement("link"); x.rel = "stylesheet"; x.id = "themex"; x.href = "css/imz.css"; document.head.appendChild(x) } if (!PX && x) x.remove();
    let y = document.getElementById("themep"); if (k === "pastel" && !y) { y = document.createElement("link"); y.rel = "stylesheet"; y.id = "themep"; y.href = "css/pastel.css"; document.head.appendChild(y) } if (k !== "pastel" && y) y.remove(); let v = document.getElementById("themev"); if (k === "imz" && !v) { v = document.createElement("link"); v.rel = "stylesheet"; v.id = "themev"; v.href = "css/vivid.css"; document.head.appendChild(v) } if (k !== "imz" && v) v.remove();
    document.querySelectorAll('meta[name="theme-color"]').forEach((m, i) => m.content = k === "classic" ? "#1B2A57" : k === "imz" ? (i ? "#1e3a8a" : "#1d4ed8") : k === "pastel" ? (i ? "#4a1f86" : "#7b3fc4") : i ? "#5e0f27" : "#8a1538"); renderSide(); render(); toast("تم التحويل إلى ألوان «" + { imz: "الامتياز", pastel: "باستيل", new: "دافئ", classic: "هادئ" }[k] + "»") },
  sem(k) { SEM = k; try { localStorage.setItem("imz-sem", k) } catch (e) {} renderStudy(); studyTail() },
  s1t() { window.S1T_draw && S1T_draw() },
  s1gen() { const PR = window.IMTIYAZ_PRINT, st = window.S1T, P = Object.values(UNITS).filter(U => U.sem === 1 && st.src[U.kind]).flatMap(U => U.exams.q.filter(q => st.u[q.u1]));
    const M = shuffle(P.filter(q => q.t === "m")).slice(0, st.nm), E = shuffle(P.filter(q => q.t === "e")).slice(0, st.ne);
    if (!M.length && !E.length) { toast("اختر وحدة ومصدراً على الأقل"); return }
    const q = [...M, ...E].map((x, i) => Object.assign({}, x, { no: String(i + 1) })), U = { u: "", sem: 1, exams: { y: new Date().getFullYear(), q } }, o = { title: "اختبار تدريبي — الفصل الدراسي الأول", year: "" };
    window.S1T_last = { M, E, U, o };
    $("#s1out").innerHTML = `<div class="card pprev"><div class="pp-act"><button class="btn primary lg" onclick="A.s1solve()">✍️ حلّه الآن على المنصة</button><button class="btn lg" id="s1p">🖨️ اطبع الورقة أو احفظها PDF</button><button class="btn lg" id="s1k">🔑 اطبع نموذج الإجابة</button></div><div class="pp-paper qxpaper">${PR.finalSheet(U, false, o)}</div></div>`;
    PR.math($("#s1out")); $("#s1p").onclick = () => PR.print(PR.finalSheet(U, false, o)); $("#s1k").onclick = () => PR.print(PR.finalSheet(U, true, o)); $("#s1out").scrollIntoView({ behavior: "smooth" }) },
  s1solve() { const PR = window.IMTIYAZ_PRINT, L0 = window.S1T_last; if (!L0) return; let first = true;
    const conv = x => x.t === "m" ? { id: x.id, q: x.q, o: x.o, a: x.a, alt: x.alt, s: x.s, law: x.law, tag: (x.k || "") + " " + (x.y || "") } : { id: x.id, q: x.q, s: x.s, law: x.law, tag: (x.k || "") + " " + (x.y || "") };
    window.IMZ_TX({ title: "اختبار تدريبي — الفصل الأول", back: "#/s1t",
      make: () => { let M = L0.M, E = L0.E; if (!first) { const st = window.S1T, P = Object.values(UNITS).filter(U => U.sem === 1 && st.src[U.kind]).flatMap(U => U.exams.q.filter(q => st.u[q.u1])); M = shuffle(P.filter(q => q.t === "m")).slice(0, M.length); E = shuffle(P.filter(q => q.t === "e")).slice(0, E.length) } first = false;
        return { m: M.map(conv), e: E.map(conv), no: String(1000 + Math.floor(Math.random() * 9000)), _raw: M.concat(E) } },
      print: (T, key) => { const q = T._raw.map((x, i) => Object.assign({}, x, { no: String(i + 1) })), U = { u: "", sem: 1, exams: { y: new Date().getFullYear(), q } }; PR.print(PR.finalSheet(U, !!key, L0.o)) } }) },
  rule() { RULE_OPEN = !RULE_OPEN; const b = document.getElementById("rulebox"), t = document.querySelector(".rulebtn"); if (b) { b.hidden = !RULE_OPEN; if (RULE_OPEN) fitEq(b) } if (t) { t.classList.toggle("on", RULE_OPEN); t.setAttribute("aria-expanded", RULE_OPEN) } },
  xtab(u, t, where) { XTAB[u] = t; if (where === "list") { renderExams(u); return } const el = $("#xnums"), id = location.hash.split("/")[3], Q = examsOf(u), q = Q.find(x => x.id === id); if (el && q) el.outerHTML = examNums(u, q, Q), XTAB[u] = t; },
  ibpL(btn, m) { try { localStorage.setItem(IBP_KEY, m) } catch (e) {} const w = btn.closest(".ibp-both"); w.dataset.m = m; w.querySelectorAll(".ibp-sw button").forEach((b, i) => b.classList.toggle("on", (i === 0) === (m === "t"))); if (window.IMZ_IBP) IMZ_IBP.arrows(w, true) },
  ibp(m) { try { localStorage.setItem(IBP_KEY, m) } catch (e) {} const y = window.scrollY, A0 = CUR && CUR.A, open = !!(A0 && A0.show);
    if (CUR && CUR.q && CUR.q.law) { CUR.steps = pickSteps(CUR.q); if (A0) A0.hint = Math.min(A0.hint, CUR.steps.length); if ($("#res")) { renderRes.noAnim = false; renderRes(); renderHints(false) } else render() } else render();
    window.scrollTo(0, y) },
  xresetAsk(u) {
    const Q = examsOf(u), has = t => Q.some(q => q.t === t && examState(u, q)), cur = XTAB[u] || "m";
    const d = document.createElement("div"); d.className = "vmodal"; d.id = "xrmodal";
    const opt = (t, label) => has(t) ? `<button class="btn ${t === cur ? "primary" : ""}" data-r="${t}">${label}</button>` : "";
    d.innerHTML = `<div class="ibox xrbox"><div class="vhead"><b>↻ ابدأ من جديد</b><button aria-label="إغلاق" data-r="">✕</button></div>
      <p>ستعود الأسئلة التي اخترتها إلى اللون الأزرق لتحلّها من جديد. نتيجة محاولتك الحالية تُحفظ وتظهر لك «المحاولة السابقة».</p>
      <div class="xrbtns">${opt("m", "☑️ الاختياري فقط")}${opt("e", "✍️ المقالي فقط")}${has("m") && has("e") ? `<button class="btn" data-r="me">الاثنين معاً</button>` : ""}<button class="btn ghost" data-r="">إلغاء</button></div></div>`;
    document.body.appendChild(d);
    d.onclick = e => { const b = e.target.closest("[data-r]"); if (!b && e.target !== d) return; d.remove(); const r = b ? b.dataset.r : "";
      if (!r) return; examReset(u, r.split("")); renderExams(u); renderSide(); toast("بدأت من جديد — بالتوفيق 💪") };
  },
  xpick(u, id, i) { const Q = examsOf(u), q = Q.find(x => x.id === id), a = att(examKey(u, id)); delete a.reset; a.p = i; a.r = (i === q.a || (q.alt || []).includes(i)) ? 1 : 0; a.n = (a.n || 0) + 1; a.t = Date.now();
    if (a.n === 1 && lessonOf(q.l)) logEv({ kind: "exam", grading: "auto", n: q.l, i: 0, l: 0, qid: q.id, key: examKey(u, id), ok: !!a.r, label: "اختبار سابق " + (q.k || "") + " " + (q.y || "") + " — سؤال " + (q.no || "") });
    saveP(); const y = window.scrollY; renderExamQ(u, id); window.scrollTo(0, y); fxAns(view()) },
  xretry(u, id) { renderExamQ.retry = true; const y = window.scrollY; renderExamQ(u, id); window.scrollTo(0, y) },
  xsend(u) { examSubmit(u); toast("📤 أُرسلت نتيجتك للمعلم" + (navigator.onLine === false ? " (ستصل عند عودة الاتصال)" : "")) },
  qpick(oi) { const q = QZ.items[QZ.idx]; if (QZ.now && q.pick != null) return; q.pick = oi; const y = window.scrollY; drawQ(); window.scrollTo(0, y); if (QZ.now) fxAns(view()) },
  qmove(d) { QZ.idx = Math.max(0, Math.min(QZ.items.length - 1, QZ.idx + d)); drawQ(); window.scrollTo(0, 0) },
  qgo(k) { QZ.idx = Math.max(0, Math.min(QZ.items.length - 1, k)); drawQ(); window.scrollTo(0, 0) },
  qfinish() { const miss = QZ.items.findIndex(x => x.pick == null); if (miss >= 0) { const n = QZ.items.filter(x => x.pick == null).length; QZ.idx = miss; drawQ(); window.scrollTo(0, 0); toast("بقي " + n + " سؤال دون إجابة — نقلتك إلى السؤال " + (miss + 1)); return } finishQuiz() },
  qagain() { const z = QZ; QZ = null; if (z.kind === "i") startQuiz(z.n, z.kind, z.arg, false); else renderQuiz(z.n, z.kind, z.arg) },
  logout() { logout() },
  async tout() { if (!confirm("تسجيل خروج المعلم من المنصة والحصة التفاعلية ولوحة المعلم؟")) return;
    try { const c = B.teacherClient && B.teacherClient(); if (c) await c.auth.signOut() } catch (e) {} try { localStorage.removeItem("imz-teacher-auth"); sessionStorage.removeItem("imz_tmode") } catch (e) {} location.href = "index.html" },
  sideToggle() { if (!DESK.matches) { openDrawer(false); return } SIDE_COLLAPSED = !SIDE_COLLAPSED; SIDE_USER = SIDE_COLLAPSED; renderSide() },
  sideUnit(u) { if (DESK.matches && SIDE_COLLAPSED) { SIDE_COLLAPSED = false; SIDE_USER = false; SIDE_OPEN_UNITS = { [u]: true }; renderSide(); return } SIDE_OPEN_UNITS = SIDE_OPEN_UNITS[u] ? {} : { [u]: true }; renderSide() },
  ncl() { nclModal() },
  mzqt(n, pg) { const L = lessonOf(n); if (!L || !L.mz || lockedL(n)) return; const pp = mzPages(L).find(x => x.pg === pg); if (!pp) return;
    const mk = () => { const m = [], e = []; pp.ids.forEach(id => { const q = L.mz.q[id]; if (!q) return; const G = pp.gs.find(g => g.ids.includes(id)) || { t: "" }, tag = "الملزمة ص " + pg + " · س" + q.l;
        if (q.ck && q.ck.keep) return m.push({ id: "mz" + id, q: q.q, o: q.ck.o.map(o => o.t), a: q.ck.o.findIndex(o => o.ok), s: q.s, law: q.law, mk: q.mk, l: n, src: "m", tag });
        const pre = !/^\\\(/.test(q.q) ? "" : /الأصلية/.test(G.t) ? "أوجد الدالة الأصلية للدالة " : /ثابت/.test(G.t) ? "أوجد الدالة \\(f(x)\\) إذا كان " : /كسور جزئية/.test(G.t) ? "" : "أوجد ";
        e.push({ id: "mz" + id, q: pre + q.q, s: q.s, law: q.law, mk: q.mk, l: n, src: "m", tag }) });
      const cu = C.units.find(x => x.u == String(n).split(".")[0]) || { name: "", lessons: [[n, L.t]] };
      return { m, e, no: String(1000 + Math.floor(Math.random() * 9000)), cfg: { title: "اختبار سريع — الملزمة ص " + pg, lessons: [n] }, cu, date: new Date().toLocaleDateString("ar-QA-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }) } };
    const PR = window.IMTIYAZ_PRINT;
    window.IMZ_TX({ title: "⚡ اختبار سريع — الملزمة ص " + pg, back: location.hash, make: mk, print: PR ? (X, key) => PR.print(key ? PR._key(X).replace("نموذج الإجابة — للمعلم فقط", "نموذج الإجابة") : PR._sheet(X, "student")) : null }) },
  mzpr(n) { const L = lessonOf(n); if (L) mzPrint([n], "ملزمة الدرس " + n + ": " + L.t) },
  mzpru(u) { const cu = C.units.find(x => x.u == u), U = UNITS[u]; if (!cu || !U) return; mzPrint(cu.lessons.map(([n]) => n).filter(n => U.lessons[n] && U.lessons[n].mz), "ملزمة " + cu.name + ": " + cu.title) },
  qvOpen(n, id) { const u = qvOf(n, id); if (!u) return; if (lockedL(n)) return A.ncl(); const L = lessonOf(n), q = L && L.mz && L.mz.q[id];
    P.vid["qv|" + n + "|" + id] = (P.vid["qv|" + n + "|" + id] || 0) + 1; saveP();
    const yt = /youtu/i.test(u) ? ytId(u) : ""; if (yt) return openVideo(yt, "شرح س" + (q ? q.l : "") + " — الدرس " + n, "qv|" + n);
    const go = () => { const w = window.open(u, "_blank", "noopener"); if (!w) location.href = u };
    let seen = false; try { seen = localStorage.getItem("imz_tg_ok") === "1" } catch (e) {}
    if (seen) return go();
    const inv = tgInvite(), m = document.createElement("div"); m.className = "qvmod"; m.innerHTML = `<div class="qvbox"><b>🎬 الفيديو في قناة الأستاذ على تليجرام</b><p>سيُفتح الفيديو في تطبيق تليجرام على هذا السؤال مباشرة. القناة خاصة، فيجب أن تكون <b>مشتركاً فيها</b> لترى الفيديو.</p>
      <div class="qvbtns">${inv ? `<a class="btn" href="${esc(inv)}" target="_blank" rel="noopener">📢 اشترك في القناة</a>` : ""}<button class="btn primary" id="qvgo">▶️ شاهد الفيديو</button></div><button class="qvx" aria-label="إغلاق">✕</button></div>`;
    document.body.appendChild(m); const close = () => m.remove(); m.querySelector(".qvx").onclick = close; m.onclick = e => { if (e.target === m) close() };
    m.querySelector("#qvgo").onclick = () => { try { localStorage.setItem("imz_tg_ok", "1") } catch (e) {} close(); go() } },
  async qvEdit(n, id) { const c = B.teacherClient && B.teacherClient(); if (!c) return toast("سجّل دخولك كمعلم أولاً"); const L = lessonOf(n), q = L.mz.q[id], cur = qvOf(n, id);
    const v = window.prompt("رابط فيديو س" + q.l + " (ص " + q.pg + ") — الصقه هنا، أو امسحه لحذف الفيديو:", cur); if (v == null) return; const u = v.trim();
    if (u && !/^https?:\/\/\S+$/i.test(u)) return toast("رابط غير صحيح"); await lvLoad(true);
    const links = ((LV || {})[n] || []).filter(x => x && x.u && x.q !== id); if (u) links.push({ q: id, u });
    const { error } = await c.from("lesson_videos").upsert({ lesson: n, links, updated_at: new Date().toISOString() });
    if (error) return toast("تعذّر الحفظ"); if (!u && (QV0[n] || {})[id]) delete QV0[n][id]; await lvLoad(true); mzRefresh(n, id); toast(u ? "حُفظ فيديو السؤال ✓ يراه الطلاب الآن" : "حُذف فيديو السؤال") },
  lvOpen(n, k) { const x = ((LV || {})[n] || [])[k]; if (!x) return; P.vid["lv|" + n + "|" + k] = (P.vid["lv|" + n + "|" + k] || 0) + 1; saveP();
    const id = /youtu/i.test(x.u) ? ytId(x.u) : ""; if (id) openVideo(id, x.t || "شرح الدرس " + n, "lv|" + n); else window.open(x.u, "_blank", "noopener") },
  async lvSave(n) { const ta = $("#lvta"); if (!ta) return; const c = B.teacherClient && B.teacherClient(); if (!c) return toast("سجّل دخولك كمعلم أولاً");
    const L0 = lessonOf(n), links = []; for (const line of ta.value.split(/\n+/)) { const t = line.trim(); if (!t) continue; const m = t.split("|"); const u = m.pop().trim(), title = m.join("|").trim();
      if (!/^https?:\/\/\S+$/i.test(u)) return toast("رابط غير صحيح: " + u.slice(0, 40));
      const qm = title.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/^(?:ص\s*(\d+)\s*)?س\s*(\d+)$/);
      if (qm && L0 && L0.mz) { const ids = Object.keys(L0.mz.q).filter(id => !L0.mz.q[id].hid && String(L0.mz.q[id].l) === qm[2] && (!qm[1] || String(L0.mz.q[id].pg) === qm[1]));
        if (!ids.length) return toast("لا يوجد في ملزمة الدرس " + n + " سؤال بهذا الرقم: " + title); if (ids.length > 1) return toast("الرقم " + title + " مكرر في الملزمة — اكتب الصفحة معه مثل: ص29 س8");
        links.push({ q: ids[0], u }); continue }
      links.push(title ? { t: title, u } : { u }) }
    const inv = ($("#lvinv") || {}).value; if (inv != null && inv.trim() !== tgInvite()) { const iv = inv.trim(); if (iv && !/^https?:\/\/\S+$/i.test(iv)) return toast("رابط الدعوة غير صحيح");
      await c.from("lesson_videos").upsert({ lesson: "_channel", links: iv ? [{ u: iv }] : [], updated_at: new Date().toISOString() }) }
    const { error } = await c.from("lesson_videos").upsert({ lesson: n, links, updated_at: new Date().toISOString() });
    if (error) return toast("تعذّر الحفظ — نفّذ ملف SQL الخاص بهذا التحديث أولاً"); await lvLoad(true); lvFill(n); toast(links.length ? "حُفظت روابط الفيديو ✓ يراها الطلاب الآن" : "حُذفت روابط الفيديو") },
  psol(b) { const c = b.closest(".pcell"), el = c && c.querySelector(".psol"); if (!el) return; el.hidden = !el.hidden; b.classList.toggle("on", !el.hidden);
    if (!el.hidden && !el.dataset.m) { el.dataset.m = 1; math(el) } },
  sideTheme() { if (DESK.matches && SIDE_COLLAPSED) { SIDE_COLLAPSED = false; SIDE_USER = false } SIDE_THEME = !SIDE_THEME; renderSide() },
  avatar() { $("#agrid").innerHTML = AVATARS.map(k => `<button class="avb ${P.avatar === k ? "on" : ""}" onclick="A.setAvatar('${k}')" aria-label="صورة ${k.slice(1)}"><img src="${avSrc(k)}" alt=""></button>`).join(""); $("#amodal").hidden = false },
  setAvatar(k) { P.avatar = k; P.t = Date.now(); saveP(); avPush(); lastAv(); $("#amodal").hidden = true; renderSide(); if (!location.hash || location.hash === "#/") render() },
  stmenu(ev, n, si) { ev.stopPropagation(); const one = stDirect(n, si); if (one) { lvClose(); location.hash = one; return } const k = n + "|" + si; if (lvKey === k && !$("#lvmenu").hidden && !HOVER) { lvClose(); return } stBuild(ev.currentTarget, n, si) },
  sthover(ev, n, si) { if (stDirect(n, si)) return; clearTimeout(lvTimer); const b = ev.currentTarget; lvTimer = setTimeout(() => stBuild(b, n, si), 150) },
  lvleave() { clearTimeout(lvTimer); lvTimer = setTimeout(() => { if (!$("#lvmenu").matches(":hover")) lvClose() }, 250) },
  ltN(k, d) { const { M, E } = ltPool(LT.n), mx = k === "nm" ? M.length : E.length, v = Math.max(0, Math.min(mx, LT[k] + d)); if (v === LT[k] || (LT.nm + LT.ne - LT[k] + v) < 1) return;
    if (Object.keys(LT.pick || {}).length && !confirm("تغيير عدد الأسئلة ينشئ اختباراً جديداً وتُمسح إجاباتك الحالية. متابعة؟")) return; LT[k] = v; A.ltGo() },
  ltGo() { if (LT.ext && Object.keys(LT.pick).length + Object.keys(LT.ink || {}).length && LT.mode !== "result" && !confirm("ستُنشأ أسئلة جديدة وتُمسح إجاباتك. متابعة؟")) return;
    if (window.IMZ_VEC) IMZ_VEC.ans = {};
    LT.T = LT.ext ? LT.ext.make() : ltMake(LT.n, LT.nm, LT.ne); LT.mode = "solve"; LT.pick = {}; LT.self = {}; LT.ink = {}; LT.saved = 0; render(); window.scrollTo(0, 0) },
  ltBack() { LT.mode = "build"; render() },
  ltSolve() { LT.mode = "solve"; LT.pick = {}; LT.self = {}; LT.saved = 0; render() },
  ltPick(j, i) { LT.pick[j] = i; const y = window.scrollY; render(); window.scrollTo(0, y) },
  ltFinish() { const left = LT.T.m.filter((q, j) => LT.pick[j] == null).length; if (left && !confirm("بقي " + left + " سؤالاً اختيارياً دون إجابة. هل تريد إنهاء الاختبار؟")) return;
    LT.mode = "result"; LT.T.m.forEach((q, j) => { const p = LT.pick[j]; if (q.src === "i" && !(p === q.a)) P.qerr[q.id] = (P.qerr[q.id] || 0) + 1 }); ltSave(); render(); window.scrollTo(0, 0) },
  ltSelf(j, v) { LT.self[j] = v; ltSave(); const y = window.scrollY; render(); window.scrollTo(0, y) },
  ltPrint(key) { const PR = window.IMTIYAZ_PRINT; if (!PR) return toast("تعذّر تحميل أداة الطباعة"); const T = LT.T; if (LT.ext && LT.ext.print) return LT.ext.print(T, key);
    PR.print(key ? PR._key(T).replace("نموذج الإجابة — للمعلم فقط", "نموذج الإجابة") : PR._sheet(T, "student")) },
  stage(n, si) { OPEN_STAGE[n] = si; const y = window.scrollY; render(); window.scrollTo(0, y) },
  video(n, i) { const d = lessonOf(n).ideas[i - 1]; openVideo(videoFor(n, "ideas", i), d.n, n + "|i" + i) },
  mhelp() { $("#ititle").textContent = "ما معنى «أتقنت الفكرة»؟"; $("#ibody").innerHTML = `<p>لكل فكرة ثلاثة مستويات. تُعتبر الفكرة <b>متقنة</b> عندما تحلّ صحيحاً:</p><ul>${[1, 2, 3].map(l => `<li>${LVLE[l]} <b>${MASTERY[l]}</b> ${MASTERY[l] === 1 ? "سؤال" : "أسئلة"} في مستوى ${LVLN[l]}</li>`).join("")}<li>✅ واجتياز «تحقّق من فهمك» (${QCFG.i.pass} من ${QCFG.i.n} أسئلة اختيارية) — في الدروس التي فيها أسئلة اختيارية</li></ul><p>لا يلزمك حلّ كل التمارين؛ الباقي للتدريب الإضافي متى أردت. وتعرف أن حلّك صحيح بمقارنته بالحل النموذجي والضغط على «✔ حلّي صحيح».</p>`; $("#imodal").hidden = false },
  level(l) { location.hash = "#/t/" + CUR.n + "/" + CUR.i + "/" + l },
  pick(id) { location.replace("#/t/" + CUR.n + "/" + CUR.i + "/" + CUR.l + "/" + id) }, /* لا نضيف كل سؤال لسجل الرجوع */
  go(d) { const x = CUR.pool[CUR.ix + d]; if (x) A.pick(x.id) },
  again() {
    if (CUR.kind === "review") { renderTrain(CUR.n, 0, 0, CUR.stage || true); window.scrollTo(0, 0); return }
    const others = CUR.pool.filter(x => x.id !== CUR.ex.id), fresh = others.filter(x => trainState(CUR.n, CUR.i, x.id) !== "right");
    const from = fresh.length ? fresh : others; if (from.length) { A.pick(from[Math.floor(Math.random() * from.length)].id); window.scrollTo(0, 0) }
  },
  mzk(n, id, k) { const C0 = mzCur(n, id), q = C0.q, a = att(C0.key), o = q.ck.o[k]; a.ck = k; a.r = o.ok ? 1 : 0; a.t = Date.now();
    if (!C0.logged) { C0.logged = 1; logEv(curEv(!!o.ok, "auto", !!(MZO[id] && MZO[id].s))) } saveP(); mzRefresh(n, id); fxAns(document.getElementById("mzq-" + id)) },
  mzt(n, id, k) { if (BLOCK(n, id)) return browseModal(); mzCur(n, id); { const q = lessonOf(n).mz.q[id]; if (q && q.pg) mzLast(n, +q.pg, id) } const o = MZO[id] || (MZO[id] = {}); o[k] = !o[k]; if (k === "s" && o.s) { const a = att(n + "|m|" + id); a.c = 1; saveP() } mzRefresh(n, id); if (k === "s" && o.s) { const e0 = document.getElementById("mzq-" + id); fxSteps(e0 && e0.querySelector(".mzsol")) } },
  mzx(n, id) { delete MZO[id]; mzRefresh(n, id); const el = document.getElementById("mzq-" + id); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }) },
  mzr(n, id, r) { const C0 = mzCur(n, id), a = att(C0.key); a.r = r; a.t = Date.now();
    if (!C0.logged) { C0.logged = 1; logEv(curEv(!!r, "self", true)) } else if (C0.logged === 1 && !r !== !C0.lastOk && !C0.autoDone) errUpdate(curEv(!!r, "self", true), Date.now());
    C0.lastOk = !!r; saveP(); mzRefresh(n, id); toast(r ? "أحسنت! 🌟" : "لا بأس — راجع خطوات الحل ثم أعد المحاولة 💪") },
  mzv(n, id) { const v = videoFor(n, "mz", id), q = lessonOf(n).mz.q[id]; if (v) openVideo(v, "سؤال " + q.l, n + "|m" + id) },
  ck(k) {
    const q = CUR.q; if (!q || !q.ck) return;
    const a = att(CUR.key), o = q.ck.o[k]; a.ck = k; a.r = o.ok ? 1 : 0; a.t = Date.now();
    if (!CUR.logged) { CUR.logged = 1; logEv(curEv(!!o.ok, "auto", !!CUR.A.show)) }
    saveP();
    document.querySelectorAll(".ckop").forEach((b, i) => { b.classList.toggle("ok", !!q.ck.o[i].ok); b.classList.toggle("bad", i === k && !o.ok) });
    const m = $("#ckmsg"); m.innerHTML = ckMsg(q, k); math(m);
    const cb = document.querySelector(".num.cur"); if (cb) { cb.classList.remove("right", "wrong", "done"); cb.classList.add(o.ok ? "right" : "wrong") }
    if (!CUR.A.show) $("#cmpbtn").click(); else { renderRes.noAnim = true; renderRes(); renderRes.noAnim = false }
    toast(o.ok ? "أحسنت! 🌟" : "لا بأس — راجع خطوات الحل 💪");
  },
  self(r) {
    const a = att(CUR.key); a.r = r; a.t = Date.now(); if (CUR.kind === "train" || CUR.kind === "review") a.l = (CUR.ex && CUR.ex.lvl) || 1;
    if (!CUR.logged) { CUR.logged = 1; logEv(curEv(!!r, "self", false)) }
    else if (CUR.logged === 1 && !r !== !CUR.lastOk && !CUR.autoDone) { /* غيّر تقييمه الذاتي: نحدّث دفتر الأخطاء محلياً فقط */ errUpdate(curEv(!!r, "self", false), Date.now()) }
    CUR.lastOk = !!r; saveP();
    document.querySelectorAll(".selfrow .btn").forEach(b => b.classList.toggle("on", b.classList.contains(r ? "yes" : "no")));
    const cb = document.querySelector(".num.cur"); if (cb) { cb.classList.remove("right", "wrong", "done"); cb.classList.add(r ? "right" : "wrong") }
    if (CUR.kind === "train") { const res = $("#res"), sc = window.scrollY; renderRes.noAnim = true; renderRes(); renderRes.noAnim = false; window.scrollTo(0, sc); const lt = $("#lvlmsg"); if (lt) lt.outerHTML = lvlMsg() }
    toast(r ? "أحسنت! 🌟" : "لا بأس — راجع خطوات الحل ثم أعد المحاولة 💪");
  }
};



/* ================= إعادة التدريب على الأخطاء ================= */
let W = null;
function goRetrain(key) {
  const L0 = errList(); if (!L0.length) { toast("🌟 دفتر أخطائك فارغ — أحسنت!"); location.replace("#/me"); return }
  let x = key ? (P.err || {})[key] : null;
  if (!x) { const last = W && W.last; x = L0.find(e => e.k !== last) || L0[0] }
  W = { on: true, last: x.k };
  const L = lessonOf(x.n);
  if (x.kind === "train" || x.kind === "review" || x.kind.startsWith("quiz")) {
    const d = L.ideas && L.ideas[x.i - 1]; if (!d) { delete P.err[x.k]; saveP(); return goRetrain("") }
    let pool = d.ex.filter(e => !x.l || e.lvl === x.l); if (!pool.length) pool = d.ex;
    const other = pool.filter(e => e.id !== x.qid), fresh = other.filter(e => trainState(x.n, x.i, e.id) !== "right");
    const from = fresh.length ? fresh : other.length ? other : pool, e = from[Math.floor(Math.random() * from.length)];
    toast("🔁 سؤال جديد على فكرة أخطأت فيها"); location.replace("#/t/" + x.n + "/" + x.i + "/" + e.lvl + "/" + e.id); return;
  }
  if (x.kind === "exam") { const m = x.key.match(/^x(\d+)\|(.+)$/); if (m) { location.replace("#/x/" + m[1] + "/" + m[2]); return } }
  if (x.kind === "book" || x.kind === "mz") { toast("🔁 أعد حلّ هذا السؤال"); location.replace((x.kind === "mz" ? "#/m/" : "#/b/") + x.n + "/" + x.qid); return }
  delete P.err[x.k]; saveP(); goRetrain("");
}
/* ================= صفحة «تقريري» للطالب ================= */
function renderMe() {
  curLesson = null; setBar("تقريري", "#/"); setLast("تقريري ودفتر أخطائي");
  const now = Date.now(), wk = weekStats(), M30 = (P.alog || []).filter(x => x[5] === 1 && !x[8] && now - x[0] < 30 * 864e5), acc = M30.length ? Math.round(100 * M30.filter(x => x[4]).length / M30.length) : null;
  const E = errList(), lv = [];
  for (const cu of C.units) { const U = UNITS[cu.u]; if (!U) continue; for (const [n] of cu.lessons) { const L = U.lessons[n]; if (!L || !L.ideas) continue; L.ideas.forEach((d, k) => { const r = ideaLevel(n, k + 1); if (r) lv.push({ n, i: k + 1, d, r }) }) } }
  const weak = lv.filter(x => x.r.lv < 3).sort((a, b) => a.r.p - b.r.p).slice(0, 3);
  const byL = {}; E.forEach(x => (byL[x.n] = byL[x.n] || []).push(x));
  const dots = x => `<span class="edots">${[0, 1].map(j => `<i class="${x.ok[j] ? "on" : ""}"></i>`).join("")}</span>`;
  const qz = Object.entries(P.quiz || {}).filter(([k]) => lessonOf(k.split("|")[0])).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)).slice(0, 8);
  const qn = k => { try { const [n, t] = k.split("|"); return quizTitle(n, t[0], t.slice(1)) } catch (e) { return k } };
  let h = `<h1 class="pt">📊 تقريري</h1><p class="sub">أخطاؤك التي تحتاج إعادة تدريب، والأفكار التي تحتاج تدريباً أكثر.</p>
  <div class="card measg"><h2 style="margin:0 0 8px;font-size:1.15rem">📝 اختباراتي ودرجاتي</h2><div id="meAsg"><p class="small">جارٍ التحميل…</p></div></div>
  <div class="card errcard"><div class="trow"><h2>📕 دفتر الأخطاء <span class="errb">${E.length}</span></h2><span class="tsp"></span>${E.length ? `<button class="btn primary" onclick="location.hash='#/w'">🔁 أعد التدريب على أخطائي</button>` : ""}</div>
    <p class="sub" style="margin:4px 0 8px">كل سؤال تخطئ فيه يبقى هنا حتى تحلّ صحيحاً مرتين في يومين مختلفين على نفس الفكرة. ستأتيك <b>أسئلة جديدة</b> من نفس الفكرة، لا نفس السؤال.</p>
    ${E.length ? Object.entries(byL).map(([n, a]) => `<div class="elgrp"><b>الدرس ${n}: ${esc(lessonOf(n).t)}</b>${a.map(x => `<button class="erow" onclick="location.hash='#/w/${encodeURIComponent(x.k)}'"><span class="ek">${x.kind.startsWith("quiz") ? "📝" : x.kind === "exam" ? "🎓" : x.kind === "mz" ? "📒" : x.kind === "book" ? "📖" : "🎯"}</span><span class="et">${esc(errTitle(x))}${x.miss > 1 ? ` <small class="emiss">أخطأت ${x.miss} مرات</small>` : ""}</span>${dots(x)}<span class="go">‹</span></button>`).join("")}</div>`).join("")
      : `<div class="mdone">🌟 لا توجد أخطاء معلّقة. استمر!</div>`}
  </div>`;
  if (weak.length) h += `<div class="card"><h2 style="margin:0 0 8px">🎯 يحتاج تدريباً أكثر</h2>${weak.map(x => `<button class="erow" onclick="location.hash='#/i/${x.n}/${x.i}'"><span class="lvdot ${LVC[x.r.lv][1]}"></span><span class="et">الدرس ${x.n} · ${esc(x.d.n)} <small>${Math.round(100 * x.r.p)}% · ${LVC[x.r.lv][0]}${x.r.src === "self" ? " (تقييم ذاتي)" : ""}</small></span><span class="go">‹</span></button>`).join("")}</div>`;
  /* «مستواك في الأفكار» أُلغي من تقرير الطالب */
  if (qz.length) h += `<div class="card"><h2 style="margin:0 0 8px">📝 آخر نتائج الاختبارات القصيرة</h2>${qz.map(([k, q]) => { const N = QCFG[k.split("|")[1][0]] ? QCFG[k.split("|")[1][0]].n : 0;
    return `<div class="qzrow"><span>${esc(qn(k))}</span><span class="sc2 ${q.pass ? "g" : "r"}">آخر ${q.last}${N ? "/" + N : ""} · الأفضل ${q.best}</span></div>` }).join("")}</div>`;
  view().innerHTML = h;
  meAsg();
}
/* الاختبارات والواجبات التي حلّها الطالب ودرجته فيها */
async function meAsg() {
  const el = $("#meAsg"); if (!el) return;
  if (!asgOK()) { el.innerHTML = `<p class="small">تظهر هنا الاختبارات والواجبات بعد أن يضيفك الأستاذ إلى فصلك.</p>`; return }
  const L = await asgFetch(true); if (!$("#meAsg")) return;
  const D = (L || []).map(a => { const S = (a.subs || []).filter(x => x.submitted_at); return { a, x: S[S.length - 1], n: S.length } }).filter(z => z.x)
    .sort((p, q) => String(q.x.submitted_at).localeCompare(String(p.x.submitted_at)));
  if (!D.length) { el.innerHTML = `<p class="small">لم تحلّ أي اختبار أو واجب بعد.</p>`; return }
  const cl = v => v >= 80 ? "g" : v >= 55 ? "y" : "r";
  el.innerHTML = `<div class="mea">${D.map(({ a, x, n }) => { const sc = x.score, wait = x.pending ? (asgMc(a, x) ? `☑️ الاختيارات ${asgMc(a, x)} · ✍️ ينتظر المقالي` : "✍️ ينتظر تصحيح الأستاذ") : sc == null ? (a.kind === "test" ? "⏳ تظهر الدرجة بعد انتهاء الموعد" : "⏳ تظهر بعد التصحيح") : "";
    return `<a class="mear" href="#/as/${a.id}"><span class="meak">${a.kind === "test" ? "📝" : "📚"}</span><span class="meat"><b>${esc(a.title)}</b><small>${a.kind === "test" ? "اختبار" : "واجب"} · ${fmtDT(x.submitted_at)}${n > 1 ? " · المحاولة " + n : ""}${x.late ? " · متأخر" : ""}</small></span>
      ${wait ? `<span class="meas w">${wait}</span>` : `<span class="meas ${cl(sc)}">${sc}%</span>`}</a>` }).join("")}</div>`;
}
/* ---------- تثبيت التطبيق على أي جهاز ---------- */
let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredPrompt = e });
/* بعد التثبيت لا يظهر شريط التثبيت مرة أخرى على هذا الجهاز */
const markInstalled = () => { try { localStorage.setItem("imz_installed", "1") } catch (e) {} document.querySelectorAll(".instbar,.sd-inst").forEach(x => x.remove()) };
window.addEventListener("appinstalled", () => { deferredPrompt = null; markInstalled(); toast("تم تثبيت التطبيق ✓") });
const isStandalone = () => ["standalone", "fullscreen", "minimal-ui", "window-controls-overlay"].some(m => matchMedia("(display-mode: " + m + ")").matches) || navigator.standalone === true
  || /android-app:/.test(document.referrer) || (() => { try { return localStorage.getItem("imz_installed") === "1" } catch (e) { return false } })();
if (["standalone", "fullscreen", "minimal-ui"].some(m => matchMedia("(display-mode: " + m + ")").matches) || navigator.standalone === true) markInstalled();
function deviceKind() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/HuaweiBrowser|HUAWEI|HONOR/i.test(ua) && /Android/i.test(ua)) return "huawei";
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Android/i.test(ua)) return "android";
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return "macsafari";
  return "desktop";
}
const instLater = () => { try { return Date.now() - (+localStorage.getItem("imz_inst_later") || 0) < 7 * 864e5 } catch (e) { return false } };
const installHtml = () => (isStandalone() || instLater()) ? "" : `<div class="instbar"><span class="ico3d">📲</span><span class="it">ثبّت التطبيق على جهازك</span><button class="ib" onclick="A.install()">تثبيت</button><button class="il" onclick="A.instLater(this)">لاحقاً</button></div>`;
const INSTALL_STEPS = {
  ios: ["افتح الرابط في متصفح <b>Safari</b>.", "اضغط زر المشاركة <b>⬆️</b> (أسفل الشاشة في الآيفون، وأعلاها في الآيباد).", "اختر <b>«إضافة إلى الشاشة الرئيسية»</b> ثم <b>«إضافة»</b>."],
  samsung: ["اضغط زر القائمة <b>☰</b> أسفل الشاشة.", "اختر <b>«إضافة الصفحة إلى»</b>.", "اختر <b>«الشاشة الرئيسية»</b> ثم <b>«إضافة»</b>."],
  huawei: ["افتح الرابط في <b>متصفح هواوي</b>.", "اضغط زر القائمة <b>⋮</b> أو <b>☰</b>.", "اختر <b>«إضافة إلى الشاشة الرئيسية»</b> أو <b>«تثبيت»</b>.", "إن ظهرت الأيقونة في قائمة التطبيقات لا في الشاشة الرئيسية، اسحبها منها إلى الشاشة."],
  android: ["افتح الرابط في <b>Chrome</b>.", "اضغط زر القائمة <b>⋮</b> أعلى الشاشة.", "اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>."],
  macsafari: ["في Safari افتح قائمة <b>«ملف»</b> أعلى الشاشة.", "اختر <b>«إضافة إلى Dock»</b>."],
  desktop: ["افتح الرابط في <b>Chrome</b> أو <b>Edge</b>.", "اضغط أيقونة التثبيت في شريط العنوان (شاشة صغيرة عليها سهم)، أو من القائمة <b>⋮</b> اختر <b>«تثبيت»</b>.", "يمكنك أيضاً استخدام المنصة مباشرة من المتصفح دون تثبيت."]
};
A.instLater = btn => { try { localStorage.setItem("imz_inst_later", Date.now()) } catch (e) {} const b = btn.closest(".instbar"); if (b) b.remove() };
A.install = async () => {
  if (deferredPrompt) { deferredPrompt.prompt(); try { const c = await deferredPrompt.userChoice; if (c && c.outcome === "accepted") markInstalled() } catch (e) {} deferredPrompt = null; return }
  const k = deviceKind(), names = { ios: "الآيفون والآيباد", samsung: "متصفح سامسونج", huawei: "أجهزة هواوي", android: "أندرويد", macsafari: "ماك", desktop: "الكمبيوتر" };
  $("#ititle").textContent = "تثبيت التطبيق على " + names[k];
  $("#ibody").innerHTML = `<ol>${INSTALL_STEPS[k].map(x => `<li>${x}</li>`).join("")}</ol><button class="btn primary" onclick="A.instDone()">✓ ثبّتّه على جهازي</button>`;
  $("#imodal").hidden = false;
};
$("#iclose").onclick = () => $("#imodal").hidden = true;
A.instDone = () => { markInstalled(); $("#imodal").hidden = true; toast("لن يظهر شريط التثبيت مرة أخرى ✓") };
$("#aclose").onclick = () => $("#amodal").hidden = true;
$("#amodal").onclick = e => { if (e.target.id === "amodal") $("#amodal").hidden = true };
$("#imodal").onclick = e => { if (e.target.id === "imodal") $("#imodal").hidden = true };


/* ---------- الأسئلة الاختيارية ---------- */
let QZ = null, qzTimer = null;
const AR = ["أ", "ب", "ج", "د"];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
function quizPool(n, kind, arg) {
  const L = lessonOf(n), ideas = kind === "i" ? [arg] : kind === "s" ? (lessonStages(L)[arg - 1] || {}).ideas || [] : L.ideas.map((d, k) => k + 1);
  const all = [], seen = new Set(); ideas.forEach(i => PRAC(L.mcq[i]).forEach(it => { const k = it.id + "|" + String(it.q).slice(0, 80); if (seen.has(k)) return; seen.add(k); all.push({ it, idea: i }) }));
  return all;
}
function pickQuiz(n, kind, arg) {
  const cfg = QCFG[kind], all = quizPool(n, kind, arg);
  if (kind === "L") { const T = lessonTests(n), seq = lessonSeq(n), k = (arg || 1) - 1; return shuffle(seq.filter((_, j) => j % T === k).slice(0, cfg.n)).map(x => ({ ...x, order: shuffle([0, 1, 2, 3]), pick: null })) }
  /* توزيع متوازن على الأفكار، مع تفضيل ما أخطأ فيه الطالب سابقاً */
  const by = {}; all.forEach(x => (by[x.idea] = by[x.idea] || []).push(x));
  Object.values(by).forEach(arr => arr.sort(() => Math.random() - .5).sort((a, b) => (P.qerr[b.it.id] || 0) - (P.qerr[a.it.id] || 0)));
  const out = [], keys = shuffle(Object.keys(by)); let r = 0;
  while (out.length < Math.min(cfg.n, all.length)) { const k = keys[r % keys.length], arr = by[k]; if (arr.length) out.push(arr.shift()); r++; if (r > 500) break }
  return shuffle(out).map(x => ({ ...x, order: shuffle([0, 1, 2, 3]), pick: null }));
}
function quizKey(n, kind, arg) { return n + "|" + (kind === "i" ? "i" + arg : kind === "s" ? "s" + arg : "L" + (arg || 1)) }
function quizTitle(n, kind, arg) { const L = lessonOf(n); return kind === "T" ? "اختبارك على الدرس " + n + ": " + L.t : kind === "i" ? "تحقّق من فهمك — " + L.ideas[arg - 1].n : kind === "s" ? "اختبار المرحلة " + arg + ": " + lessonStages(L)[arg - 1].t : "اختبار " + (arg || 1) + " — الدرس " + n + ": " + L.t }
function quizBack(n, kind, arg) { return kind === "i" ? (soleIdea(n, +arg) ? "#/l/" + n + "/ideas" : "#/i/" + n + "/" + arg) : "#/l/" + n + "/ideas" }
function renderQuiz(n, kind, arg) {
  const L = lessonOf(n); if (!L || !L.mcq) { location.hash = "#/"; return }
  arg = kind === "L" ? Math.min(Math.max(1, +arg || 1), lessonTests(n)) : +arg; curLesson = n; clearInterval(qzTimer);
  const cfg = QCFG[kind], key = quizKey(n, kind, arg), best = quizBest(key);
  setBar(cfg.t + " — الدرس " + n, quizBack(n, kind, arg));
  if (kind === "i") { startQuiz(n, kind, arg, false); return }
  view().innerHTML = (kind === "s" ? stageSw(n, +arg, "t") : "") + `<div class="card qintro"><span class="ico3d big">${kind === "L" ? "🏁" : "📝"}</span><h1 class="pt">${esc(quizTitle(n, kind, arg))}</h1>
    <ul class="qinfo"><li>${cfg.n} ${cfg.n <= 10 ? "أسئلة اختيارية" : "سؤالاً اختيارياً"} من ${kind === "L" ? "كل أفكار الدرس" : "أفكار هذه المرحلة"}${kind === "L" && lessonTests(n) > 1 ? " — أسئلة هذا الاختبار تختلف عن الاختبارات الأخرى" : ""}</li><li>النجاح: ${cfg.pass} من ${cfg.n}</li><li>تظهر النتيجة والتصحيح في النهاية، مثل الاختبار الحقيقي</li>${best != null ? `<li>أفضل نتيجة سابقة: <b>${best}/${cfg.n}</b>${quizPass(key) ? " ✓" : ""}</li>` : ""}</ul>
    ${cfg.timer ? `<label class="qtimer"><input type="checkbox" id="qtm"> ⏱️ بمؤقت ${cfg.timer} دقيقة (محاكاة الاختبار)</label>` : ""}
    <button class="btn primary lg" id="qgo">ابدأ الاختبار ›</button></div>`;
  $("#qgo").onclick = () => startQuiz(n, kind, arg, cfg.timer && $("#qtm") && $("#qtm").checked);
}
function startQuiz(n, kind, arg, timed) {
  const cfg = QCFG[kind];
  QZ = { n, kind, arg, key: quizKey(n, kind, arg), items: pickQuiz(n, kind, arg), idx: 0, now: cfg.now, end: timed ? Date.now() + cfg.timer * 60000 : 0, done: false, t0: Date.now() };
  if (timed) qzTimer = setInterval(() => { const el = $("#qtimer"); if (!QZ || QZ.done) { clearInterval(qzTimer); return } const left = QZ.end - Date.now();
    if (left <= 0) { clearInterval(qzTimer); toast("انتهى الوقت ⏱️"); finishQuiz(); return } if (el) el.textContent = fmtTime(left) }, 1000);
  drawQ();
}
const fmtTime = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") };
function drawQ() {
  const q = QZ.items[QZ.idx], it = q.it, N = QZ.items.length, L = lessonOf(QZ.n), answered = q.pick != null;
  const dots = QZ.items.map((x, k) => `<button class="qd ${k === QZ.idx ? "cur" : ""} ${x.pick != null ? (QZ.now ? (x.it.o[x.pick].ok ? "r" : "w") : "a") : ""}" title="السؤال ${k + 1}" onclick="A.qgo(${k})">${k + 1}</button>`).join("");
  const left = QZ.items.filter(x => x.pick == null).length;
  let fb = "";
  if (QZ.now && answered) {
    const ok = it.o[q.pick].ok;
    fb = `<div class="qfb ${ok ? "ok" : "no"}"><b>${ok ? "✓ إجابة صحيحة، أحسنت!" : "✗ إجابة غير صحيحة"}</b>${ok ? "" : `<p>${it.o[q.pick].why || ""}</p>`}
      <details ${ok ? "" : "open"}><summary>عرض الحل</summary>${ibpBoth(it)}</details>${qrepBtn(QZ.n + "|" + (q.idea || "") + "|" + (it.id || ""))}</div>`;
  }
  view().innerHTML = (QZ.kind === "s" ? stageSw(QZ.n, +QZ.arg, "t") : "") + `<div class="card quiz">
    <div class="qtop"><span class="chip">${esc(quizTitle(QZ.n, QZ.kind, QZ.arg))}</span>${QZ.end ? `<span class="qclock">⏱️ <b id="qtimer">${fmtTime(QZ.end - Date.now())}</b></span>` : ""}</div>
    <div class="qprog"><b>السؤال ${QZ.idx + 1} من ${N}</b><small class="qleft">${left ? "بقي " + left + " دون إجابة" : "✓ أجبت عن كل الأسئلة"}</small></div>
    <div class="qdots">${dots}</div><p class="qhint">💡 إذا لم تعرف حل سؤال، انتقل لغيره واضغط رقمه لتعود إليه لاحقاً.</p>
    ${QZ.kind !== "i" ? `<span class="chip">${esc(L.ideas[q.idea - 1].n)}</span>` : ""}
    <div class="qtext">${it.q}</div>
    <div class="qopts">${q.order.map((oi, k) => { const o = it.o[oi]; let cls = "";
      if (answered) { if (QZ.now) { if (o.ok) cls = "right"; else if (oi === q.pick) cls = "wrong"; else cls = "dim" } else if (oi === q.pick) cls = "sel" }
      return `<button class="qopt ${cls}" ${QZ.now && answered ? "disabled" : ""} onclick="A.qpick(${oi})"><span class="ql">${AR[k]}</span><span class="qv">\\(${o.t}\\)</span></button>` }).join("")}</div>
    ${fb}
    <div class="qnavq">${QZ.idx > 0 ? `<button class="btn" onclick="A.qmove(-1)">‹ السابق</button>` : "<span></span>"}
      ${QZ.idx < N - 1 ? `<button class="btn ${answered ? "primary" : "skip"}" onclick="A.qmove(1)">${answered ? "التالي ›" : "تخطَّ الآن ›"}</button>` : `<button class="btn primary" onclick="A.qfinish()">${QZ.now ? "النتيجة ›" : "إنهاء الاختبار ✓"}</button>`}</div>
    ${QZ.idx < N - 1 && !left ? `<div class="qnavq" style="justify-content:center"><button class="btn primary" onclick="A.qfinish()">${QZ.now ? "النتيجة ›" : "إنهاء الاختبار ✓"}</button></div>` : ""}
  </div>`;
  math(view());
}
function finishQuiz() {
  if (!QZ || QZ.done) return; QZ.done = true; clearInterval(qzTimer);
  const N = QZ.items.length, score = QZ.items.filter(x => x.pick != null && x.it.o[x.pick].ok).length, cfg = QCFG[QZ.kind], pass = score >= cfg.pass * N / cfg.n;
  QZ.items.forEach(x => { if (!(x.pick != null && x.it.o[x.pick].ok)) P.qerr[x.it.id] = (P.qerr[x.it.id] || 0) + 1 });
  const qsecs = (Date.now() - (QZ.t0 || Date.now())) / 1000 / Math.max(1, QZ.items.length);
  QZ.items.forEach(x => { if (x.pick == null && !QZ.end) return; logEv({ kind: "quiz-" + QZ.kind, grading: "auto", n: QZ.n, i: x.idea || (QZ.kind === "i" ? +QZ.arg : 0), l: 0, qid: x.it.id, key: "", ok: !!(x.pick != null && x.it.o[x.pick].ok), secs: qsecs,
    label: quizTitle(QZ.n, QZ.kind, QZ.arg) }) });
  const prev = P.quiz[QZ.key] || {}; P.quiz[QZ.key] = { best: Math.max(prev.best || 0, score), last: score, n: (prev.n || 0) + 1, pass: !!(prev.pass || pass), t: Date.now() };
  saveP();
  /* إرسال النتيجة إلى لوحة المعلم (Supabase) */
  if (PRACTICE_SUBMIT && B.submit) try {
    B.submit({ title: quizTitle(QZ.n, QZ.kind, QZ.arg), score: N ? 100 * score / N : 0,
      answers: { type: "quiz", kind: QZ.kind, lesson: QZ.n, arg: QZ.arg || null, correct: score, total: N, pass, timed: !!QZ.end,
        items: QZ.items.map(x => ({ id: x.it.id, idea: x.idea || null, pick: x.pick == null ? null : x.pick, ok: !!(x.pick != null && x.it.o[x.pick].ok) })) } });
  } catch (e) { console.warn(e) }
  const L = lessonOf(QZ.n), back = quizBack(QZ.n, QZ.kind, QZ.arg);
  view().innerHTML = `<div class="card qres ${pass ? "ok" : "no"}"><div class="qscore"><b>${score}</b><span>من ${N}</span></div>
      <h2>${pass ? (QZ.kind === "i" ? "🌟 أحسنت! اجتزت «تحقّق من فهمك»" : "🌟 أحسنت! نجحت في الاختبار") : "💪 لم تصل لدرجة النجاح بعد (" + Math.ceil(cfg.pass * N / cfg.n) + " من " + N + ")"}</h2>
      <p>${pass ? (QZ.kind === "i" ? "أحسنت! تابع التدريب على الفكرة أو انتقل إلى التالية." : "يمكنك المتابعة أو إعادة الاختبار لتحسين نتيجتك.") : "راجع الأخطاء أدناه، ثم أعد المحاولة — ستظهر لك أسئلة مختلفة."}</p>
      <div class="after"><button class="btn primary" onclick="A.qagain()">↻ أعد ${QZ.kind === "i" ? "المحاولة" : "الاختبار"}</button><button class="btn" onclick="location.hash='${back}'">رجوع ›</button></div></div>
    <h3 class="qrevh">مراجعة الإجابات</h3>
    ${QZ.items.map((x, k) => { const ok = x.pick != null && x.it.o[x.pick].ok, right = x.it.o.find(o => o.ok);
      return `<div class="card qrev ${ok ? "ok" : "no"}"><div class="qrh"><span class="qrn">${ok ? "✓" : "✗"}</span><span>السؤال ${k + 1}${QZ.kind !== "i" && x.idea && (lessonOf(QZ.n).ideas || [])[x.idea - 1] ? " · " + esc(lessonOf(QZ.n).ideas[x.idea - 1].n) : ""}</span></div>
        <div class="qtext sm">${x.it.q}</div>
        ${ok ? `<p class="qa ok">إجابتك: \\(${right.t}\\)</p>` : `<p class="qa no">إجابتك: ${x.pick != null ? "\\(" + x.it.o[x.pick].t + "\\)" : "لم تُجب"}</p><p class="qa ok">الصحيح: \\(${right.t}\\)</p>${x.pick != null && x.it.o[x.pick].why ? `<p class="qwhy">💡 ${x.it.o[x.pick].why}</p>` : ""}`}
        <details><summary>عرض الحل</summary>${ibpBoth(x.it)}</details></div>` }).join("")}`;
  math(view()); window.scrollTo(0, 0);
}

/* ---------- اختبارات الوحدة (أسئلة الأعوام السابقة) ---------- */
const uname = u => (C.units.find(x => x.u == u) || {}).name || (UNITS[u] && UNITS[u].name) || "";
const isFinal = u => !!(UNITS[u] && UNITS[u].final);
const xTitle = u => isFinal(u) ? UNITS[u].exams.t : xTitle(u);
let SEM = (() => { try { return +localStorage.getItem("imz-sem") || 2 } catch (e) { return 2 } })();
function finalsList(sem = 2) { return Object.values(UNITS).filter(U => U.final && (U.sem || 2) === sem && U.kind !== "review").sort((a, b) => b.u - a.u) }
function reviewList() { return Object.values(UNITS).filter(U => U.kind === "review").sort((a, b) => a.u - b.u) }
const semSwitch = () => `<div class="semsw" role="tablist"><button class="${SEM === 1 ? "on" : ""}" onclick="A.sem(1)">الفصل الأول</button><button class="${SEM === 2 ? "on" : ""}" onclick="A.sem(2)">الفصل الثاني</button></div>`;
function renderSem1Home() {
  const R = reviewList(), F = finalsList(1), ic = ["📘", "📗", "📙"];
  curLesson = null; setBar("الوحدات والدروس", "#/");
  view().innerHTML = teacherBanner() + semSwitch() + `<div class="sthead"><h1 class="pt">الوحدات والدروس — الفصل الأول</h1><span class="stp">مراجعة نهائية: قواعد كل وحدة وأسئلتها، واختبارات الأعوام السابقة.</span></div>
    <div class="ltlabel">مراجعة سريعة لكل وحدة</div>
    <div class="units">${R.map((U, k) => `<button class="unit u${4 + k} s1u s1u${U.unitNo}" style="--s1c:${S1V(U.unitNo)}" onclick="location.hash='#/x/${U.u}'"><span class="un"><span class="ico3d">${ic[k] || "📘"}</span> الوحدة ${U.unitNo}</span><b>${esc(U.title)}</b><small>القواعد + ${U.exams.q.length} سؤالاً بتصحيح فوري</small><div class="prog"><i style="width:${examPct(U.u)}%"></i></div></button>`).join("")}
    ${F.length ? `<button class="unit ufin" onclick="location.hash='#/fe1'"><span class="un"><span class="ico3d">🎓</span> اختبارات نهاية الفصل</span><b>اختبارات نهاية الفصل الدراسي الأول</b><small>${F.length} اختبارات · ${F.map(U => U.exams.y).join(" · ")}</small><div class="prog"><i style="width:${Math.round(F.reduce((a, U) => a + examPct(U.u), 0) / F.length)}%"></i></div></button>` : ""}
    <button class="unit u8" onclick="location.hash='#/lt/s1'"><span class="un"><span class="ico3d">🖨️</span> أنشئ اختباراً</span><b>اختبار مختلط للطباعة</b><small>اختر الوحدات وعدد الأسئلة · مع نموذج الإجابة</small></button></div>`;
}
function renderSem1Test() {
  const PR = window.IMTIYAZ_PRINT; curLesson = null; setBar("أنشئ اختباراً — الفصل الأول", "#/st");
  if (!PR) { location.hash = "#/"; return }
  const st = window.S1T || (window.S1T = { u: { 1: 1, 2: 1, 3: 1 }, src: { exam: 1, review: 1 }, nm: 10, ne: 5 });
  const pool = () => Object.values(UNITS).filter(U => U.sem === 1 && st.src[U.kind]).flatMap(U => U.exams.q.filter(q => st.u[q.u1]));
  const draw = () => { const P = pool(), M = P.filter(q => q.t === "m"), E = P.filter(q => q.t === "e");
    view().innerHTML = `<h1 class="pt">🖨️ أنشئ اختباراً — الفصل الأول</h1><p class="sub">اختر الوحدات والمصادر وعدد الأسئلة، فتُختار لك أسئلة مختلطة في كل مرة. اطبعها أو احفظها PDF.</p>
      <div class="card s1t"><h3>الوحدات</h3><div class="chips">${[[1, "النهايات والاتصال"], [2, "الاشتقاق"], [3, "تطبيقات الاشتقاق"]].map(([k, t]) => `<button class="chipb ${st.u[k] ? "on" : ""}" onclick="S1T.u[${k}]=S1T.u[${k}]?0:1;A.s1t()">${st.u[k] ? "✓ " : ""}الوحدة ${k}: ${t}</button>`).join("")}</div>
      <h3>المصادر</h3><div class="chips">${[["exam", "اختبارات نهاية الفصل السابقة"], ["review", "أسئلة المراجعة"]].map(([k, t]) => `<button class="chipb ${st.src[k] ? "on" : ""}" onclick="S1T.src.${k}=S1T.src.${k}?0:1;A.s1t()">${st.src[k] ? "✓ " : ""}${t}</button>`).join("")}</div>
      <div class="s1cnt"><label>الأسئلة الاختيارية <input type="number" min="0" max="${M.length}" value="${Math.min(st.nm, M.length)}" onchange="S1T.nm=+this.value"> <small>المتاح ${M.length}</small></label>
      <label>الأسئلة المقالية <input type="number" min="0" max="${E.length}" value="${Math.min(st.ne, E.length)}" onchange="S1T.ne=+this.value"> <small>المتاح ${E.length}</small></label></div>
      <div class="pp-act"><button class="btn primary lg" onclick="A.s1gen()">✨ أنشئ الاختبار</button></div></div><div id="s1out"></div>`;
    PR.math(view()) };
  window.S1T_draw = draw; draw();
}
function finalsList_all() { return Object.values(UNITS).filter(U => U.final) }
function renderFinalPaper(u) {
  if (!isFinal(u) || !window.IMTIYAZ_PRINT) { location.hash = "#/fe"; return }
  const U = UNITS[u], PR = window.IMTIYAZ_PRINT; curLesson = null; setBar("ورقة " + U.exams.t, "#/x/" + u);
  view().innerHTML = `<div class="card pprev"><div class="pp-bar"><b>🖨️ ورقة ${esc(U.exams.t)}</b><span>${U.exams.q.length} سؤالاً</span></div>
    <div class="pp-act"><button class="btn primary lg" id="xpp">🖨️ اطبع الورقة أو احفظها PDF</button><button class="btn lg pkeyb" id="xpk">🔑 اطبع نموذج الإجابة</button></div>
    <p class="pb-hint">للحفظ PDF: اضغط «اطبع» ثم اختر «حفظ بصيغة PDF» بدل الطابعة.</p>
    <div class="pp-paper qxpaper">${PR.finalSheet(U, false)}</div>
    <details class="pp-key"><summary>🔑 عرض نموذج الإجابة هنا</summary><div class="pp-paper qxpaper">${PR.finalSheet(U, true)}</div></details></div>`;
  PR.math(view());
  $("#xpp").onclick = () => PR.print(PR.finalSheet(U, false));
  $("#xpk").onclick = () => PR.print(PR.finalSheet(U, true));
}
/* «الاختبارات السابقة»: تبويبان — حسب السنة (الورقة كاملة) أو حسب الدرس (أسئلة الأعوام على دروس كل وحدة) */
const pxTabs = on => `<div class="mdsw"><button class="${on === "y" ? "on" : ""}" onclick="location.hash='#/fe'">📅 حسب السنة</button><button class="${on === "l" ? "on" : ""}" onclick="location.hash='#/fe/l'">📚 حسب الدرس</button></div>`;
function renderPastByLesson() {
  curLesson = null; setBar("الاختبارات السابقة", "#/st");
  const us = C.units.filter(cu => { const U = UNITS[cu.u]; return U && U.exams && !U.final && U.exams.q.length });
  view().innerHTML = pxTabs("l") + `<h1 class="pt">🎓 الاختبارات السابقة — حسب الدرس</h1><p class="sub">أسئلة اختبارات الأعوام السابقة مرتّبة على دروس كل وحدة. اختر الوحدة.</p>
    <div class="pxu">${us.map(cu => { const U = UNITS[cu.u], Q = U.exams.q, pc = examPct(cu.u), by = {}; Q.forEach(q => by[q.l] = (by[q.l] || 0) + 1);
      return `<a class="card pxc" href="#/x/${cu.u}" style="--uc:${UCV(cu.u)}"><div class="pxh"><b>${esc(cu.name)} — ${esc(cu.title)}</b><span>${Q.length} سؤالاً · حللت ${pc}%</span></div>
        <div class="pxl">${Object.keys(by).sort().map(l => `<span>الدرس ${esc(l)} <i>${by[l]}</i></span>`).join("")}</div><span class="lprog"><i style="width:${pc}%"></i></span></a>` }).join("")}</div>`;
}
function renderFinals(sem = 2) {
  const F = finalsList(sem), sn = sem === 1 ? "الأول" : "الثاني"; curLesson = null; setBar("اختبارات نهاية الفصل " + sn, "#/st");
  view().innerHTML = (sem === 2 ? pxTabs("y") : "") + `<h1 class="pt">🎓 اختبارات نهاية الفصل الدراسي ${sn}</h1><p class="sub">اختبارات الأعوام السابقة كاملة، الأحدث أولاً. كل اختبار مستقل بنتيجته.</p>
    <div class="fng">${F.map(U => { const Q = U.exams.q, M = Q.filter(q => q.t === "m"), m = M.length, d = Q.filter(q => examState(U.u, q)).length, pc = Math.round(100 * d / Q.length);
      /* أفضل نتيجة في الاختياري: الحالية أو أي محاولة سابقة محفوظة */
      const rm = M.filter(q => examState(U.u, q) === "right").length, H = (P.xhist && P.xhist[U.u] || []).filter(h => h.type === "m" && h.total);
      const best = Math.max(M.some(q => examState(U.u, q) === "right" || examState(U.u, q) === "wrong") && m ? Math.round(100 * rm / m) : -1, ...H.map(h => Math.round(100 * h.right / h.total)));
      const ts = Math.max(0, ...Q.map(q => (P.att[examKey(U.u, q.id)] || {}).t || 0), ...H.map(h => h.t || 0));
      const st = d === 0 ? ["s-new", "لم يبدأ"] : d < Q.length ? ["s-go", `جارٍ · ${d} من ${Q.length}`] : ["s-ok", "✓ مكتمل"];
      return `<button class="fnt2 ${st[0]}" onclick="location.hash='#/x/${U.u}'"><span class="fny2">${esc(U.exams.y || U.u)}</span><span class="fst ${st[0]}">${st[1]}</span>
        <small class="fnm">${m} اختياري · ${Q.length - m} مقالي</small>
        <span class="fnb">${best >= 0 ? `أفضل نتيجة في الاختياري: <b>${best}%</b>` : "&nbsp;"}</span>
        <small class="fnd">${ts ? "آخر محاولة: " + new Date(ts).toLocaleDateString("ar-QA", { day: "numeric", month: "long" }) : "&nbsp;"}</small>
        <span class="fnp"><i style="width:${pc}%"></i></span></button>` }).join("")}</div>`;
}
function examsOf(u) { const U = UNITS[u]; return U && U.exams ? U.exams.q : null }
/* أسئلة الاختبارات السابقة على درس واحد: XF = {u, l} */
let XF = null;
function examsV(u) { const Q = examsOf(u); return Q && XF && XF.u === u ? Q.filter(q => q.l === XF.l) : Q }
function examKey(u, id) { return "x" + u + "|" + id }
function examState(u, q) { const a = P.att[examKey(u, q.id)]; if (!a) return ""; if (a.r === 1) return "right"; if (a.r === 0) return "wrong"; return (a.c || (a.h && !a.reset)) ? "done" : "" }
/* البدء من جديد: نحفظ نتيجة المحاولة في السجل، ونكتب لكل سؤال سجلاً أحدث فارغاً (فلا يعود الحل القديم عند المزامنة) */
function examReset(u, types) {
  const Q = examsOf(u), now = Date.now(); if (!P.xhist) P.xhist = {}; const H = P.xhist[u] || (P.xhist[u] = []);
  types.forEach(type => { const arr = Q.filter(q => q.t === type), st = arr.map(q => examState(u, q));
    if (st.some(Boolean)) { const rec = { t: now, type, total: arr.length, tried: st.filter(Boolean).length, right: st.filter(x => x === "right").length, wrong: st.filter(x => x === "wrong").length }; H.push(rec);
      if (PRACTICE_SUBMIT && B.submit) try { B.submit({ title: xTitle(u) + " (" + (type === "m" ? "اختياري" : "مقالي") + ")", score: rec.total ? 100 * rec.right / rec.total : 0,
        answers: Object.assign({ type: "exam", unit: u, part: type, items: arr.map((q, i) => ({ id: q.id, state: st[i] || "" })) }, rec) }) } catch (e) { console.warn(e) } }
    arr.forEach(q => { const k = examKey(u, q.id); if (P.att[k]) P.att[k] = { t: now, reset: 1 }; delete ANS[k] }) });
  saveP();
}
function lastAttempt(u, type) { const H = (P.xhist && P.xhist[u] || []).filter(h => h.type === type); return H[H.length - 1] }
function examPct(u) { const Q = examsOf(u); return Q ? Math.round(100 * Q.filter(q => examState(u, q)).length / Q.length) : 0 }
const examYear = q => `<span class="ych ${q.k === "نهائي" ? "fin" : ""}">${q.k === "نهائي" ? "🎓 نهائي" : "🧪 تجريبي"} ${q.y}</span>`;
function examCard(u) {
  const Q = examsOf(u), ys = [...new Set(Q.map(q => q.y))], m = Q.filter(q => q.t === "m").length;
  return `<button class="xcard" onclick="location.hash='#/x/${u}'"><span class="ico3d">📝</span><span class="ln"><b>${esc(UNITS[u].exams.t)}</b><small>${Q.length} سؤالاً من الاختبارات السابقة ${ys[0]} – ${ys[ys.length - 1]} · ${m} اختياري و${Q.length - m} مقالي</small></span><span class="pc">${examPct(u)}%</span></button>`;
}
const XTAB = {};
/* شبكة مربعات مرقّمة مجمّعة حسب الاختبار — تُستعمل في صفحة القسم وأثناء الحل */
function examGrid(u, type, curId) {
  const Q = examsV(u), arr = Q.filter(q => q.t === type), groups = [];
  arr.forEach((q, k) => { const g = q.y + "|" + q.k; let G = groups[groups.length - 1]; if (!G || G.g !== g) groups.push(G = { g, q, items: [] }); G.items.push([q, k + 1]) });
  return `<div class="xgrid">${groups.map(G => `<div class="xg"><div class="xgh">${examYear(G.q)}</div><div class="xgn">${G.items.map(([q, n]) => `<button class="num sm ${examState(u, q)} ${q.id === curId ? "cur" : ""}" title="سؤال ${esc(q.no)} في الاختبار · الدرس ${q.l}" onclick="location.hash='#/x/${u}/${q.id}'">${n}</button>`).join("")}</div></div>`).join("")}</div>`;
}
function examTabs(u, type, where) {
  const Q = examsV(u), tab = (t, ico, name) => { const a = Q.filter(q => q.t === t), d = a.filter(q => examState(u, q)).length, pc = Math.round(100 * d / a.length);
    return `<button class="xtab x${t} ${type === t ? "on" : ""}" onclick="A.xtab(${u},'${t}','${where}')">
      <span class="xti"><b>${ico} ${name}</b><small>${a.length} سؤالاً</small><small>حللت ${d} · بقي ${a.length - d}</small></span>
      <span class="xring" style="--p:${pc}"><i>${pc}%</i></span></button>` };
  if (!Q.some(q => q.t === "e") || !Q.some(q => q.t === "m")) return "";
  return `<div class="xtabs">${tab("m", "☑️", "الاختياري")}${tab("e", "✍️", "المقالي")}</div>`;
}
function renderExams(u, les) {
  XF = les ? { u, l: les } : null;
  const Q = examsV(u); if (!Q || !Q.length) { location.hash = "#/"; return }
  if (XF && !Q.some(q => q.t === (XTAB[u] || "m"))) XTAB[u] = Q[0].t;
  const cu = { name: uname(u) }, type = XTAB[u] || "m", fin = isFinal(u);
  const RV = UNITS[u].kind === "review";
  curLesson = null; setBar(XF ? "الاختبارات السابقة — الدرس " + XF.l : fin ? UNITS[u].exams.t : UNITS[u].exams.t + " — " + cu.name, XF ? "#/l/" + XF.l + "/ideas" : RV ? "#/st" : fin ? (UNITS[u].sem === 1 ? "#/fe1" : "#/fe") : "#/fe/l");
  const ys = [...new Set(Q.map(q => q.y))], right = Q.filter(q => examState(u, q) === "right").length;
  view().innerHTML = (!fin && !RV && !XF ? pxTabs("l") : "") + `<h1 class="pt">📝 ${XF ? "أسئلة الاختبارات السابقة على الدرس " + esc(XF.l) : esc(UNITS[u].exams.t)}</h1><p class="sub">${XF ? "كل ما جاء على هذا الدرس في الاختبارات التجريبية والنهائية للأعوام السابقة، مرتّباً حسب السنة. اضغط على أي رقم لتحلّ السؤال." : RV ? "راجع قواعد الوحدة، ثم حلّ الأسئلة: كل سؤال يُصحَّح فوراً ومعه الحل. اضغط على أي رقم." : fin ? "أسئلة الاختبار كاملة: الاختياري يُصحَّح فوراً، والمقالي تقارن حلّك بالحل النموذجي. اضغط على أي رقم لتحلّ السؤال." : esc(cu.name) + " — أسئلة الوحدة من الاختبارات السابقة (" + ys[0] + " – " + ys[ys.length - 1] + ") مرتّبة حسب الأعوام. اضغط على أي رقم لتحلّ السؤال."}</p>
    ${RV ? (() => { const col = S1V(UNITS[u].unitNo), pc = examPct(u); return `<div class="ustrip" style="--uc:${col}"><div class="ust"><small>الفصل الأول · الوحدة ${UNITS[u].unitNo}</small><b>${esc(UNITS[u].title)}</b></div><div class="usp"><small>حللت من الأسئلة</small><b>${pc}%</b><span class="ltp"><i style="width:${pc}%"></i></span></div></div>` })() : ""}
    ${RV ? `<div class="card s1rules" style="--uc:${S1V(UNITS[u].unitNo)}"><h3>📐 قواعد الوحدة</h3><div class="s1rg">${UNITS[u].rules.map(r => `<div class="s1r">${(() => { try { return katex.renderToString(r, { displayMode: true, throwOnError: false, strict: false }) } catch (e) { return esc(r) } })()}</div>`).join("")}</div></div>` : ""}
    ${fin && !RV && window.IMTIYAZ_PRINT ? `<button class="xcard pcard" onclick="location.hash='#/xp/${u}'"><span class="ico3d">🖨️</span><span class="ln"><b>حوّل الاختبار إلى ورقة للطباعة</b><small>بأسلوب ورقة اختبار الثانوية العامة · مع نموذج الإجابة</small></span><span class="go">‹</span></button>` : ""}
    ${RV ? "" : examTabs(u, type, "list")}
    ${(() => { const h = lastAttempt(u, type); return h ? `<p class="xprev">🕘 المحاولة السابقة في ${type === "m" ? "الاختياري" : "المقالي"} (${new Date(h.t).toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long" })}): <b>${h.right} صحيحة</b> من ${h.total} · حللت ${h.tried}${(P.xhist[u] || []).filter(x => x.type === type).length > 1 ? ` · عدد المحاولات السابقة ${(P.xhist[u] || []).filter(x => x.type === type).length}` : ""}</p>` : "" })()}
    <div class="card xbox">${examGrid(u, type, null)}<p class="xleg"><span class="lg0"></span> لم يُحلّ <span class="lg1"></span> صحيح <span class="lg2"></span> خطأ <span class="lg3"></span> شاهد الحل</p></div>
    <p class="xsum">أجبت ${Q.filter(q => examState(u, q)).length} من ${Q.length} سؤالاً · ${right} صحيحة</p>
    ${Q.some(q => examState(u, q)) ? `<div class="xreset">${B.hasSB ? `<button class="btn primary" onclick="A.xsend(${u})">📤 أرسل نتيجتي للمعلم</button>` : ""}<button class="btn" onclick="A.xresetAsk(${u})">↻ ابدأ من جديد</button></div>` : ""}`;
}
/* إرسال نتيجة الاختبارات السابقة الحالية للمعلم دون مسح الحلول */
function examSubmit(u) {
  const Q = examsOf(u); if (!Q || !B.submit || !PRACTICE_SUBMIT) return;
  ["m", "e"].forEach(type => { const arr = Q.filter(q => q.t === type), st = arr.map(q => examState(u, q)); if (!st.some(Boolean)) return;
    const right = st.filter(x => x === "right").length;
    B.submit({ title: xTitle(u) + " (" + (type === "m" ? "اختياري" : "مقالي") + ")", score: arr.length ? 100 * right / arr.length : 0,
      answers: { type: "exam", unit: u, part: type, total: arr.length, tried: st.filter(Boolean).length, right, wrong: st.filter(x => x === "wrong").length, items: arr.map((q, i) => ({ id: q.id, state: st[i] || "" })) } }) });
}
function examHead(u, q, Q) {
  const same = Q.filter(x => x.t === q.t), k = same.indexOf(q), ix = Q.indexOf(q);
  return `<div class="bknav"><button class="btn" ${ix <= 0 ? "disabled" : ""} onclick="location.replace('#/x/${u}/${(Q[ix - 1] || {}).id}')">‹ السابق</button>
      <span class="chip">${q.t === "m" ? "اختياري" : "مقالي"} — ${k + 1} من ${same.length}</span>
      <button class="btn" ${ix >= Q.length - 1 ? "disabled" : ""} onclick="location.replace('#/x/${u}/${(Q[ix + 1] || {}).id}')">التالي ›</button></div>
    <div class="xmeta">${examYear(q)}<span class="lch">سؤال ${esc(q.no)} في الاختبار</span>${lessonOf(q.l) ? `<button class="lch lnk" onclick="location.hash='#/l/${q.l}'">الدرس ${q.l} ‹</button>` : q.l ? `<span class="lch">الدرس ${q.l}</span>` : q.u1 && UNITS[u].kind !== "review" ? `<span class="lch">الوحدة ${q.u1}</span>` : ""}</div>
    <div class="qtext">${q.q}</div>${q.note ? `<p class="xnote">✏️ ${esc(q.note)}</p>` : ""}`;
}
const examNums = (u, q, Q) => { const t = XTAB[u] || q.t; return `<div class="card qnums xnums" id="xnums"><b>اختر السؤال الذي تريد حلّه</b>${examTabs(u, t, "q")}${examGrid(u, t, q.id)}</div>` };
function renderExamQ(u, id) {
  const QA = examsOf(u), q = QA && QA.find(x => x.id === id); if (!q) { location.hash = QA ? "#/x/" + u : "#/"; return }
  if (XF && (XF.u !== u || XF.l !== q.l)) XF = null;
  const Q = examsV(u);
  XTAB[u] = q.t; curLesson = q.l; const k = examKey(u, id), title = (q.t === "m" ? "اختياري " : "مقالي ") + (Q.filter(x => x.t === q.t).indexOf(q) + 1);
  setBar(UNITS[u].exams.t + " — " + title, XF ? "#/xl/" + XF.l : "#/x/" + u); setLast(isFinal(u) ? UNITS[u].exams.t + ": سؤال " + title : UNITS[u].exams.t + " (" + uname(u) + "): سؤال " + title + " (" + q.y + ")");
  if (q.t === "e") {
    CUR = { kind: "exam", u, id, key: k, steps: pickSteps(q), q };
    view().innerHTML = `<div class="qlayout"><div class="qside"><div class="card qcard qcol" style="--qc:${QCOL[Math.max(0, Q.indexOf(q)) % QCOL.length]}">${examHead(u, q, Q)}</div><div class="card hints" id="hints" hidden></div>${examNums(u, q, Q)}</div><div class="qmain">${BROWSE() ? bLockCard() : solveHtml()}</div></div>`;
    if (BROWSE()) { math(view().querySelector(".qside")); return }
    mountSolve(); math(view().querySelector(".qside")); return;
  }
  const a = P.att[k], picked = a && a.p != null && !a.reset && !renderExamQ.retry ? a.p : null; renderExamQ.retry = false;
  const okp = i => i === q.a || (q.alt || []).includes(i), ok = picked != null && okp(picked), nx = Q[Q.indexOf(q) + 1];
  view().innerHTML = `<div class="card quiz qcol" style="--qc:${QCOL[Math.max(0, Q.indexOf(q)) % QCOL.length]}">${examHead(u, q, Q)}
    <div class="qopts">${q.o.map((o, i) => { const cls = picked == null ? "" : okp(i) ? "right" : i === picked ? "wrong" : "dim";
      return `<button class="qopt ${cls}" ${picked != null || BROWSE() ? "disabled" : ""} ${BROWSE() ? "" : `onclick="A.xpick(${u},'${id}',${i})"`}><span class="ql">${AR[i]}</span><span class="qv">\\(${o}\\)</span></button>` }).join("")}</div>
    ${picked != null ? `<div class="qfb ${ok ? "ok" : "no"}"><b>${ok ? "✓ إجابة صحيحة، أحسنت!" : "✗ إجابة غير صحيحة — الصحيح هو (" + AR[q.a] + ")"}</b>
      <details ${ok ? "" : "open"}><summary>عرض الحل</summary>${ibpSwitch(q)}<div class="handwriting">${pickSteps(q).map(z => stepHtml(z)).join("")}</div></details>${qrepBtn(u + "|x|" + id)}</div>
      <div class="after"><button class="btn" onclick="A.xretry(${u},'${id}')">↻ أعد المحاولة</button>${nx ? `<button class="btn primary" onclick="location.replace('#/x/${u}/${nx.id}')">السؤال التالي ›</button>` : ""}</div>` : ""}
  </div>${BROWSE() ? bLockCard() : ""}${examNums(u, q, Q)}`;
  math(view());
}

/* ---------- أنشئ اختبارك واطبعه ---------- */
function renderPrint(u, n) {
  curLesson = null; setBar(u ? "اختبار على " + ((C.units.find(x => x.u == u) || {}).name || "الوحدة") : "أنشئ اختبارك واطبعه", n ? "#/l/" + n : u ? "#/u/" + u : "#/");
  view().innerHTML = `<div id="pbox"></div>`;
  if (!window.IMTIYAZ_PRINT) { view().innerHTML = `<p class="empty">تعذّر تحميل أداة الطباعة.</p>`; return }
  IMTIYAZ_PRINT.mount($("#pbox"), { units: UNITS, unit: u ? +u : null, lesson: n || null, teacher: TMODE(), col: u ? UCV(u) : null, icon: u ? "icons/u/u" + (+u) + ".webp" : null });
}

/* ---------- «أنشئ اختباراً على الدرس»: يختار الطالب عدد الاختياري والمقالي (3 و1 افتراضياً)، ثم يحلّه هنا أو يطبعه بنفس الأسئلة ---------- */
let LT = null;
/* نطاق «أنشئ اختبارك»: درس (4.1) أو وحدة (u4) أو الفصل الأول كاملاً (s1) أو وحدة منه (s1u2) */
const S1U = [[1, "النهايات والاتصال"], [2, "الاشتقاق"], [3, "تطبيقات الاشتقاق"]];
function ltScope(n) { n = String(n || "");
  let m = /^u(\d+)$/.exec(n); if (m) { const u = +m[1], cu = C.units.find(x => x.u == u), U = UNITS[u]; if (!cu || !U) return null;
    return { kind: "u", u, cu, lessons: Object.keys(U.lessons).filter(k => (U.lessons[k] || {}).ideas), title: cu.name + " — " + cu.title } }
  m = /^s1(?:u(\d))?$/.exec(n); if (m) { const has = Object.values(UNITS).some(U => U.sem === 1); if (!has) return null; const uu = m[1] ? +m[1] : 0;
    return { kind: "s1", u1: uu, title: uu ? "الفصل الأول — " + (S1U.find(x => x[0] === uu) || [0, ""])[1] : "الفصل الدراسي الأول كاملاً" } }
  const L = lessonOf(n); return L && L.ideas ? { kind: "l", n, title: "الدرس " + n + " — " + L.t } : null }
function ltPool(n) {
  const sc = ltScope(n);
  if (sc && sc.kind === "u") { const M = [], E = []; sc.lessons.forEach(k => { const r = ltPool(k); M.push(...r.M); E.push(...r.E) }); return { M, E } }
  if (sc && sc.kind === "s1") { const M = [], E = [];
    Object.values(UNITS).filter(U => U.sem === 1).forEach(U => U.exams.q.forEach(q => { if (sc.u1 && +q.u1 !== sc.u1) return;
      const it = { id: "s1" + U.u + ":" + q.id, q: q.q, s: q.s, law: q.law, l: "", idea: +q.u1 || 0, src: U.kind === "review" ? "r" : "x", tag: (q.k || (U.kind === "review" ? "مراجعة" : "")) + " " + (q.y || "") };
      if (q.t === "m" && q.o) M.push(Object.assign(it, { o: q.o, a: q.a, alt: q.alt })); else if (q.t !== "m") E.push(it) }));
    return { M, E } }
  const L = lessonOf(n), U = UNITS[+String(n).split(".")[0]], M = [], E = [], g = GUEST(), okI = i => !g || (i >= 1 && ideaOK(n, i));
  const sMQ = new Set(); (L.ideas || []).forEach((d, k) => { if (!okI(k + 1)) return;
    PRAC((L.mcq || {})[k + 1]).filter(it => !sMQ.has(MQK(it)) && sMQ.add(MQK(it))).forEach(it => M.push({ id: it.id, q: it.q, o: it.o.map(o => o.t), a: it.o.findIndex(o => o.ok), s: it.s, law: it.law, mk: it.mk, l: n, idea: k + 1, src: "i", tag: "تدريبات المنصة" }));
    (d.ex || []).forEach(x => E.push({ id: "ex" + (k + 1) + ":" + x.id, q: x.q, s: x.s, law: x.law, mk: x.mk, l: n, idea: k + 1, src: "i", tag: "تدريبات المنصة" })) });
  if (L.mz) L.mz.g.forEach(G => G.ids.forEach(id => { const q = L.mz.q[id], i = +q.idea || 0; if (!q || (g && !okI(i))) return; const tag = "الملزمة س" + q.l;
    if (q.ck && q.ck.keep) return M.push({ id: "mz" + id, q: q.q, o: q.ck.o.map(o => o.t), a: q.ck.o.findIndex(o => o.ok), s: q.s, law: q.law, mk: q.mk, l: n, idea: i, src: "m", tag });
    const pre = !/^\\\(/.test(q.q) ? "" : /الأصلية/.test(G.t) ? "أوجد الدالة الأصلية للدالة " : /ثابت/.test(G.t) ? "أوجد الدالة \\(f(x)\\) إذا كان " : /كسور جزئية/.test(G.t) ? "" : "أوجد ";
    E.push({ id: "mz" + id, q: pre + q.q, s: q.s, law: q.law, mk: q.mk, l: n, idea: i, src: "m", tag }) }));
  if (L.book && !g) for (const id in L.book.q) { const q = L.book.q[id]; if (q && q.q) E.push({ id: "bk" + id, q: q.q, s: q.s, law: q.law, mk: q.mk, l: n, idea: +q.idea || 0, src: "b", tag: "الكتاب س" + (q.l || "") }) }
  if (U && U.exams && !g) U.exams.q.forEach(q => { if (q.l !== n) return; const it = { id: "px" + q.id, q: q.q, s: q.s, law: q.law, l: n, idea: 0, src: "x", tag: (q.k || "") + " " + (q.y || "") };
    if (q.t === "m" && q.o) M.push(Object.assign(it, { o: q.o, a: q.a, alt: q.alt })); else if (q.t !== "m") E.push(it) });
  return { M, E };
}
function ltPick(arr, k) { /* توزيع متوازن على الأفكار والمصادر */
  const by = {}; shuffle(arr).forEach(x => (by[x.idea + "|" + x.src] = by[x.idea + "|" + x.src] || []).push(x));
  const keys = shuffle(Object.keys(by)), out = []; let r = 0;
  while (out.length < Math.min(k, arr.length) && r < 3000) { const a = by[keys[r % keys.length]]; if (a.length) out.push(a.shift()); r++ }
  return out;
}
function ltMake(n, nm, ne) {
  const { M, E } = ltPool(n), m = ltPick(M, nm).map(q => { q = Object.assign({}, q); if (q.src === "i") { const ord = shuffle(q.o.map((_, i) => i)); q.o = ord.map(i => q.o[i]); q.a = ord.indexOf(q.a) } return q }), e = ltPick(E, ne).map(q => Object.assign({}, q));
  const sc = ltScope(n), L = sc.kind === "l" ? lessonOf(n) : null;
  const cfg = sc.kind === "l" ? { title: "اختبار الدرس " + n, lessons: [n] } : sc.kind === "u" ? { title: "اختبار " + sc.cu.name, lessons: sc.cu.lessons.map(x => x[0]) } : { title: "اختبار الفصل الدراسي الأول", lessons: [] };
  const cu = sc.kind === "l" ? (C.units.find(x => x.u == String(n).split(".")[0]) || { name: "", lessons: [[n, L.t]] }) : sc.kind === "u" ? sc.cu : { name: "الفصل الدراسي الأول", title: sc.title, lessons: [] };
  return { cfg, cu, m, e, no: String(1000 + Math.floor(Math.random() * 9000)),
    date: new Date().toLocaleDateString("ar-QA-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }) };
}
/* «اختبر نفسك»: وضعان للدرس نفسه — تدريب (الحل بعد كل سؤال) أو اختبار (درجة في النهاية) */
const modeSw = (n, on) => `<div class="mdsw"><span class="mdl">الوضع:</span><button class="mr ${on === "r" ? "on" : ""}" onclick="location.hash='#/r/${n}'">🎲 وضع التدريب</button><button class="mt ${on === "t" ? "on" : ""}" onclick="location.hash='#/lt/${n}'">📝 وضع الاختبار</button></div>`;
/* المرحلة: وضع التدريب (مراجعة كتابية) أو وضع الاختبار (اختيار من متعدد) */
const stageSw = (n, si, on) => lessonOf(n).mcq ? `<div class="mdsw"><span class="mdl">الوضع:</span><button class="${on === "r" ? "on" : ""}" onclick="location.hash='#/r/${n}/${si}'">🎲 وضع التدريب</button><button class="${on === "t" ? "on" : ""}" onclick="location.hash='#/q/${n}/s/${si}'">📝 وضع الاختبار</button></div>` : "";
function ltPicker(n) {
  const sel = v => v === String(n) ? " selected" : "";
  let h = `<select class="ltsel" onchange="location.hash='#/lt/'+this.value" aria-label="نطاق الاختبار">`;
  C.units.forEach(cu => { const U = UNITS[cu.u]; if (!U) return; h += `<optgroup label="${esc(cu.name)} — ${esc(cu.title)}"><option value="u${cu.u}"${sel("u" + cu.u)}>📚 ${esc(cu.name)} كاملة</option>` +
    Object.keys(U.lessons).filter(k => U.lessons[k].ideas).map(k => `<option value="${k}"${sel(k)}>الدرس ${k} — ${esc(U.lessons[k].t)}</option>`).join("") + `</optgroup>` });
  if (Object.values(UNITS).some(U => U.sem === 1)) h += `<optgroup label="الفصل الدراسي الأول"><option value="s1"${sel("s1")}>📚 الفصل الأول كاملاً</option>${S1U.map(([k, t]) => `<option value="s1u${k}"${sel("s1u" + k)}>${esc(t)}</option>`).join("")}</optgroup>`;
  return `<div class="card ltpick"><b>📝 أنشئ اختبارك على:</b>${h}</select></div>`;
}
function renderLT(n) {
  if (!n) n = (LT && LT.n && LT.n !== "tx" && ltScope(LT.n)) ? LT.n : curLesson && ltScope(curLesson) ? curLesson : "u" + (C.units[0] || {}).u;
  const SC = ltScope(n); if (!SC) { location.hash = "#/"; return }
  const isL = SC.kind === "l", L = isL ? lessonOf(n) : null;
  curLesson = isL ? n : null; setBar(isL ? "الدرس " + n + " — وضع الاختبار" : "أنشئ اختبارك", isL ? "#/l/" + n : SC.kind === "u" ? "#/u/" + SC.u : "#/st");
  if (!LT || LT.n !== n || PREV_ROUTE.indexOf("#/lt") !== 0) LT = { n, nm: isL ? 3 : 5, ne: isL ? 1 : 2, T: null, mode: "build" };
  const { M, E } = ltPool(n); LT.nm = Math.min(LT.nm, M.length); LT.ne = Math.min(LT.ne, E.length);
  const rec = P.quiz[n + "|T"], col = isL ? UCV(String(n).split(".")[0]) : SC.kind === "u" ? UCV(SC.u) : "#6d28d9";
  /* الدخول مباشرة إلى الاختبار (3 اختياري + 1 مقالي)، والتحكم بالعدد والطباعة من الشريط أعلاه */
  if (LT.mode === "build" || LT.mode === "ready" || !LT.T) { if (LT.nm + LT.ne === 0) LT.nm = Math.min(3, M.length); LT.T = ltMake(n, LT.nm, LT.ne); LT.mode = "solve"; LT.pick = {}; LT.self = {}; LT.saved = 0 }
  if (false) {
    view().innerHTML = `<div class="card ltb" style="--uc:${col}"><h1 class="pt">📝 أنشئ اختباراً على الدرس ${n}</h1><p class="sub">${esc(L.t)} — اختر عدد الأسئلة، فتُختار لك أسئلة مختلطة من أفكار الدرس في كل مرة.</p>
      <div class="ltn"><div><label>☑️ الأسئلة الاختيارية</label><div class="pstep"><button onclick="A.ltN('nm',-1)">−</button><b>${LT.nm}</b><button onclick="A.ltN('nm',1)">+</button></div><small>المتاح ${M.length}</small></div>
        <div><label>✍️ الأسئلة المقالية</label><div class="pstep"><button onclick="A.ltN('ne',-1)">−</button><b>${LT.ne}</b><button onclick="A.ltN('ne',1)">+</button></div><small>المتاح ${E.length}</small></div></div>
      <button class="btn primary lg" onclick="A.ltGo()" ${LT.nm + LT.ne ? "" : "disabled"}>✨ أنشئ الاختبار</button>
      ${rec ? `<p class="small ltrec">آخر نتيجة ${rec.last}% · أفضل نتيجة ${rec.best}% · حاولت ${rec.n} ${rec.n > 2 && rec.n < 11 ? "مرات" : "مرة"}</p>` : ""}
      ${GUEST() ? `<p class="small">👤 حساب الضيف: الأسئلة من الأفكار المتاحة لك فقط.</p>` : ""}</div>`;
    return;
  }
  const T = LT.T, N = T.m.length + T.e.length;
  if (false) {
    view().innerHTML = `<div class="card ltb" style="--uc:${col}"><h1 class="pt">✅ اختبارك جاهز — نموذج ${T.no}</h1><p class="sub">${N} ${N > 2 && N < 11 ? "أسئلة" : "سؤالاً"}: ${T.m.length} اختياري و${T.e.length} مقالي. نفس الأسئلة في الحل هنا وفي الورقة المطبوعة.</p>
      <div class="ltact"><button class="ltbig go" onclick="A.ltSolve()"><span class="ico3d">▶️</span><b>حلّه الآن</b><small>على المنصة · يُصحَّح فوراً</small></button>
        <button class="ltbig pr" onclick="A.ltPrint(0)"><span class="ico3d">🖨️</span><b>اطبعه</b><small>ورقة اختبار · أو احفظه PDF</small></button>
        <button class="ltbig ky" onclick="A.ltPrint(1)"><span class="ico3d">🔑</span><b>نموذج الإجابة</b><small>الحلول كاملة للاختياري والمقالي</small></button></div>
      <div class="pp-act"><button class="btn" onclick="A.ltGo()">🎲 أسئلة أخرى</button><button class="btn" onclick="A.ltBack()">✏️ غيّر عدد الأسئلة</button></div></div>`;
    return;
  }
  const tbar = LT.mode === "result" ? "" : `<div class="card ltbar" style="--uc:${col}"><span class="ltbl">عدد الأسئلة</span>
      <div class="ltc"><span>☑️ اختياري</span><button onclick="A.ltN('nm',-1)" ${LT.nm <= 0 || LT.nm + LT.ne <= 1 ? "disabled" : ""}>−</button><b>${LT.nm}</b><button onclick="A.ltN('nm',1)" ${LT.nm >= M.length ? "disabled" : ""}>+</button></div>
      <div class="ltc"><span>✍️ مقالي</span><button onclick="A.ltN('ne',-1)" ${LT.ne <= 0 || LT.nm + LT.ne <= 1 ? "disabled" : ""}>−</button><b>${LT.ne}</b><button onclick="A.ltN('ne',1)" ${LT.ne >= E.length ? "disabled" : ""}>+</button></div>
      <span class="tsp"></span><button class="btn sm ltb-new" onclick="A.ltGo()">🎲 أسئلة أخرى</button><button class="btn sm ltb-pr" onclick="A.ltPrint(0)">🖨️ اطبع</button>
      ${rec ? `<small class="ltrec2">آخر نتيجة ${rec.last}% · أفضل ${rec.best}%</small>` : ""}</div>`;
  ltView({ top: (isL ? modeSw(n, "t") : "") + (LT.mode === "result" || isL ? "" : ltPicker(n)) + tbar, col, title: `${isL ? "اختبار الدرس " + n : "اختبار: " + SC.title} — نموذج ${T.no}`, back: isL ? `#/l/${n}/ideas` : SC.kind === "u" ? `#/u/${SC.u}` : "#/st", backT: "‹ رجوع" });
}
/* =================================================================
   محرّك الاختبار الإلكتروني الموحّد (اختبر نفسك، أنشئ اختبارك، اختبار الفصل الأول):
   يحلّ الطالب الاختياري ويكتب المقالي بالقلم، ولا تظهر أي نتيجة قبل «أنهيت»،
   ثم تظهر نتيجة الاختياري فوراً، وبعد تقييم المقالي تظهر الدرجة النهائية
   ================================================================= */
/* يبدأ اختباراً إلكترونياً من أي مصدر: make() تعيد {m, e, no} */
window.IMZ_TX = (ext) => { const T = ext.make(); if (!T || !(T.m.length + T.e.length)) return toast("لا توجد أسئلة كافية — غيّر الاختيار");
  LT = { n: "tx", ext, T, mode: "solve", pick: {}, self: {}, ink: {}, saved: 0 }; if (location.hash === "#/tx") render(); else location.hash = "#/tx" };
function renderTX() {
  if (!LT || !LT.ext || !LT.T) { location.hash = "#/"; return }
  curLesson = null; setBar(LT.ext.title, LT.ext.back);
  const done = LT.mode === "result";
  const top = done ? "" : `<div class="card ltbar"><b>${esc(LT.ext.title)}</b><span class="tsp"></span><button class="btn sm" onclick="A.ltGo()">🎲 أسئلة أخرى</button><button class="btn sm" onclick="A.ltPrint(0)">🖨️ اطبع</button><button class="btn sm" onclick="A.ltPrint(1)">🔑 نموذج الإجابة</button></div>`;
  ltView({ top, col: "#6d28d9", title: LT.ext.title + " — نموذج " + LT.T.no, back: LT.ext.back, backT: "‹ رجوع" });
}
const fmtH = x => { const w = Math.floor(x), h = x - w >= .5; return h ? (w ? w + "½" : "½") : String(w) };
const QCOL = ["#2563eb", "#0d9488", "#7c3aed", "#db2777", "#d97706"]; /* v326: لون مختلف لكل سؤال بالتناوب */
function ltView(o) {
  const T = LT.T, N = T.m.length + T.e.length, done = LT.mode === "result", sc = ltScore(); LT.ink = LT.ink || {};
  let k = 0;
  const mH = T.m.map((q, j) => { const p = LT.pick[j], ok = p === q.a || (q.alt || []).includes(p);
    return `<div class="card ltq mc ${done ? (ok ? "ok" : "no") : p != null ? "ans" : ""}" style="--qc:${QCOL[j % QCOL.length]}"><div class="ltqh"><span class="ltqn">${++k}</span><span class="small ltty">☑️ اختياري${done && q.tag ? " · " + esc(q.tag) : ""}</span>${done ? `<b class="ltm">${ok ? "✔ 1" : p == null ? "— 0" : "✖ 0"}</b>` : ""}</div>
      <div class="qtext">${window.IMZ_VEC && IMZ_VEC.test ? IMZ_VEC.test(q.q, done) : q.q}</div><div class="qopts">${q.o.map((x, i) => { let c = ""; if (done) c = i === q.a ? "right" : i === p ? "wrong" : "dim"; else if (i === p) c = "sel";
        return `<button class="qopt ${c}" ${done ? "disabled" : ""} onclick="A.ltPick(${j},${i})"><span class="ql">${AR[i]}</span><span class="qv">\\(${x}\\)</span></button>` }).join("")}</div>
      ${done ? `<details ${ok ? "" : "open"}><summary>عرض الحل</summary>${ibpBoth({ s: q.s || [], law: q.law, mk: q.mk })}</details>` : ""}</div>` }).join("");
  const eH = T.e.map((q, j) => { const v = LT.self[j], has = LT.ink[j] && LT.ink[j].s && LT.ink[j].s.length;
    return `<div class="card ltq es ${done && v != null ? (v === 1 ? "ok" : v ? "mid" : "no") : ""}" style="--qc:${QCOL[(T.m.length + j) % QCOL.length]}"><div class="ltqh"><span class="ltqn">${++k}</span><span class="small ltty">✍️ مقالي${done && q.tag ? " · " + esc(q.tag) : ""}</span>${done ? `<b class="ltm">${v == null ? "⏳ قيّمه" : v === 1 ? "✔ 1" : v ? "⚠ ½" : "✖ 0"}</b>` : ""}</div>
      <div class="qtext">${window.IMZ_VEC && IMZ_VEC.test ? IMZ_VEC.test(q.q, done) : q.q}</div>
      ${done ? `${has ? `<div class="ltmine"><b>حلّك</b><div class="ltipv" data-j="${j}"></div></div>` : ""}<div class="ltsol"><b>الحل النموذجي — قارنه بحلّك</b>${ibpBoth({ s: q.s || [], law: q.law, mk: q.mk })}</div>
        <div class="ltself"><span>قيّم حلّك:</span><button class="${v === 1 ? "on" : ""}" onclick="A.ltSelf(${j},1)">✔ صحيح</button><button class="${v === .5 ? "on" : ""}" onclick="A.ltSelf(${j},.5)">⚠ صحيح جزئياً</button><button class="${v === 0 ? "on" : ""}" onclick="A.ltSelf(${j},0)">✖ خطأ</button></div>`
      : `<div class="ltink"><div class="ltitb" data-j="${j}"></div><div class="ltipad" data-j="${j}"></div><p class="small ltw">✏️ اكتب حلّك هنا بالقلم أو بإصبعك (أو في ورقتك)، وبعد «أنهيت» يظهر لك الحل النموذجي لتقارن وتقيّم.</p></div>`}</div>` }).join("");
  const mGot = T.m.filter((q, j) => LT.pick[j] === q.a || (q.alt || []).includes(LT.pick[j])).length;
  const left = T.m.filter((q, j) => LT.pick[j] == null).length, eLeft = T.e.filter((q, j) => LT.self[j] == null).length;
  const res = !done ? "" : `<div class="card ltres ${eLeft ? "" : sc.pct >= 75 ? "hi" : sc.pct >= 50 ? "mid" : "lo"}">
      ${T.m.length ? `<div><small>نتيجة الاختياري</small><b>${mGot} / ${T.m.length}</b></div>` : ""}
      ${T.e.length ? `<div><small>المقالي</small><b>${eLeft ? `⏳ قيّم ${eLeft}` : fmtH(T.e.reduce((a, q, j) => a + (LT.self[j] || 0), 0)) + " / " + T.e.length}</b></div>` : ""}
      <div class="ltfin"><small>الدرجة النهائية</small><b>${eLeft ? "تظهر بعد تقييم المقالي" : `${fmtH(sc.got)} / ${N} · ${sc.pct}%`}</b></div></div>`;
  const ansN = T.m.length - left;
  view().innerHTML = o.top + `<div class="card lthead" style="--uc:${o.col}"><small class="ltttl">${esc(o.title)}</small>${done ? "" : `<div class="ltprog"><b>أجبت ${ansN} من ${T.m.length} اختياري${T.e.length ? ` · ${T.e.length} مقالي` : ""}</b><span class="ltpb"><i style="width:${T.m.length ? Math.round(100 * ansN / T.m.length) : 100}%"></i></span></div>`}</div>
    ${res}${mH}${eH}
    <div class="pp-act">${done ? `<button class="btn primary lg" onclick="A.ltGo()">🎲 اختبار جديد</button><button class="btn lg" onclick="A.ltPrint(1)">🔑 اطبع نموذج الإجابة</button><button class="btn lg" onclick="location.hash='${o.back}'">${o.backT}</button>`
      : `<button class="btn primary lg ltfinb" onclick="A.ltFinish()">✅ سلّم واعرض النتيجة</button>`}</div>`;
  math(view());
  if (window.Ink) {
    view().querySelectorAll(".ltipad").forEach(el => { const j = +el.dataset.j, d = LT.ink[j], w = el.clientWidth || 600, u = px => Math.round(px * 1000 / w);
      const I = new Ink(el, { h: Math.max(d && d.h || 0, u(240)), bg: "grid", color: "#111827", w: 4, growBy: u(110), growAt: u(60), moreBy: u(130) });
      if (d && d.s) I.load(d.s, d.h); I.onchange = x => { LT.ink[j] = x.data() };
      Ink.toolbar(I, view().querySelector(`.ltitb[data-j="${j}"]`), { colors: [["#111827", "أسود"], ["#1d4ed8", "أزرق"], ["#c81e1e", "أحمر"], ["#15803d", "أخضر"]], tools: ["pen", "erase"], bg: false, compact: true, more: true }) });
    view().querySelectorAll(".ltipv").forEach(el => { const d = LT.ink[+el.dataset.j]; if (d) Ink.view(el, d, { bg: "grid", crop: true }) });
  } else view().querySelectorAll(".ltink").forEach(el => el.innerHTML = `<p class="small ltw">✏️ اكتب حلّك كاملاً في ورقتك، وبعد «أنهيت» يظهر لك الحل النموذجي لتقارن وتقيّم.</p>`);
}
function ltScore() { const T = LT.T, N = T.m.length + T.e.length; let got = 0;
  T.m.forEach((q, j) => { const p = LT.pick[j]; if (p === q.a || (q.alt || []).includes(p)) got++ }); T.e.forEach((q, j) => { got += LT.self[j] || 0 });
  return { got, pct: N ? Math.round(100 * got / N) : 0 } }
function ltSave() { if (LT.ext) return; const k = LT.n + "|T", sc = ltScore(), prev = P.quiz[k] || {};
  if (LT.saved) { P.quiz[k] = Object.assign({}, prev, { last: sc.pct, best: Math.max(LT.prevBest || 0, sc.pct), t: Date.now() }) }
  else { LT.saved = 1; LT.prevBest = prev.best || 0; P.quiz[k] = { best: Math.max(prev.best || 0, sc.pct), last: sc.pct, n: (prev.n || 0) + 1, pass: !!(prev.pass || sc.pct >= 75), t: Date.now() } }
  P.quiz[k].pass = !!(P.quiz[k].pass || P.quiz[k].last >= 75); saveP() }

/* ---------- الموجّه ---------- */
let PREV_ROUTE = "", CUR_ROUTE = "";
/* =================================================================
   فصلي: اسم فصل الطالب بلونه، والحصة المباشرة، ورسائل الأستاذ
   ================================================================= */
const CPAL = ["#0f766e", "#1d4ed8", "#c2410c", "#7c3aed", "#15803d", "#be185d", "#b45309", "#4338ca"];
const MYC = { d: null, at: 0, t: null, live: null };
const mycKey = () => "imz_posts_seen_" + (B.student && B.student.code);
async function mycFetch(force) {
  if (!asgOK()) return null;
  if (!force && MYC.d && Date.now() - MYC.at < 25000) return MYC.d;
  try { const { data, error } = await B.sb.rpc("my_class", { p_code: B.student.code }); if (!error && data && data.ok) { MYC.d = data; MYC.at = Date.now(); setTimeout(visSync, 0) } } catch (e) {}
  return MYC.d;
}
const mycColor = () => MYC.d && MYC.d.class ? CPAL[(MYC.d.class.sort || 0) % CPAL.length] : "#64748b";
const mycUnseen = () => { const P0 = (MYC.d && MYC.d.posts) || [], seen = localStorage.getItem(mycKey()) || ""; return P0.filter(p => p.at > seen).length };
/* أعلى الصفحة الرئيسية: بطاقتا «فصلي» و«اختباراتي» كبيرتين وواضحتين + اختصارا الشروح والتصحيحات */
const GIP = { cls: '<rect x="2.5" y="3.5" width="19" height="12.5" rx="2"/><path d="M8 20.5l4-4.5 4 4.5"/><path d="M6.5 12.5l3-3 2 2 4-4.5"/>',
  w: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.8h6V4"/><path d="M8.5 12.5l2.2 2.2 4.8-5"/>',
  bk: '<path d="M3 5.5c2.8-1.2 5.8-1.2 9 1 3.2-2.2 6.2-2.2 9-1V19c-2.8-1.2-5.8-1.2-9 1-3.2-2.2-6.2-2.2-9-1z"/><path d="M12 6.5V20"/>',
  tg: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  pen: '<path d="M4 20l1.2-4.6L16 4.6a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M14 7l3 3"/><path d="M4 20h7"/>' };
const gicS = (k, a, b) => `<span class="sgic" style="--a:${a};--b:${b}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GIP[k]}</svg></span>`;
async function mycCard() {
  const el = $("#myClass"); if (!el) return;
  const [d, L] = await Promise.all([mycFetch(), asgFetch()]); if (!$("#myClass")) return;
  const c = d && d.class, lv = c && c.live && c.live.mode === "practice", P0 = (d && d.posts) || [], un = d ? mycUnseen() : 0;
  const todo = (L || []).filter(a => ["open", "doing", "late", "retake"].includes(asgState(a))), soon = todo.map(a => new Date(a.due_at).getTime()).sort((x, y) => x - y)[0];
  const left = t => { const h = (t - asgNow()) / 36e5; return h < 1 ? "ينتهي خلال أقل من ساعة" : h < 24 ? "ينتهي اليوم" : h < 48 ? "ينتهي غداً" : "ينتهي بعد " + Math.round(h / 24) + " أيام" };
  el.innerHTML = `${lv ? `<a class="stlive" href="class.html"><span class="dot"></span><span><b>الأستاذ أرسل تدريب الحصة — ادخل الآن</b><small>${esc(c.name)}</small></span><b class="go">ادخل الآن ←</b></a>` : ""}
    <div class="sttiles">
      <a class="sttile asg ${todo.length ? "hot" : ""}" href="#/as">${gicS("w", "#f59e0b", "#c2410c")}<span class="stt"><b>اختباراتي وواجباتي</b>
        <small>${todo.length ? `${todo.length} ${todo.length === 1 ? "مطلوب" : todo.length === 2 ? "مطلوبان" : "مطلوبات"}` : "✓ لا يوجد مطلوب"}</small>
        <em class="${todo.length ? "on" : ""}">${todo.length ? left(soon) : "اعرض النتائج"}</em></span>${todo.length ? `<i class="badge">${todo.length}</i>` : ""}</a>
    </div>
    ${c ? `<div class="stmini"><a href="class.html#mine"><span class="sgic pimg"><img class="" src="icons/e/solve.webp" alt=""></span><b>ردّ الأستاذ على حلولي</b></a></div>` : ""}
    ${P0.length ? `<a class="mcpost ${un ? "new" : ""}" href="#/news"><span>📢 ${un ? `<i class="badge">${un}</i> ` : ""}${esc(P0[0].body.length > 90 ? P0[0].body.slice(0, 90) + "…" : P0[0].body)}</span><small>${fmtDT(P0[0].at)} · كل الرسائل ›</small></a>` : ""}`;
  const key = lv ? c.live.mode + c.live.lesson + c.live.g : "";
  if (MYC.live !== null && key && key !== MYC.live) toast("🔴 الأستاذ أرسل تدريب الحصة — ادخل الآن", "ادخل", () => location.href = "class.html", 12000);
  MYC.live = key;
}
function mycLoop() { clearInterval(MYC.t); if (!asgOK()) return; MYC.t = setInterval(async () => { if (document.hidden) return; await mycFetch(true); mycCard(); if ($("#gates")) homeLive(); renderSideClass() }, 30000) }
function renderSideClass() { const e = $("#sdClass"); if (!e || !MYC.d) return; /* أُزيل مدخل الحصة من القائمة (v322) */ const c = MYC.d.class; e.style.setProperty("--cc", mycColor()); e.querySelector(".st").textContent = c ? "الحصة التفاعلية: " + c.name : "الحصة التفاعلية"; const n = mycUnseen(), b = e.querySelector(".badge"); if (b) { b.hidden = !n; b.textContent = n } }
async function renderNews() {
  curLesson = null; setBar("رسائل الأستاذ", "#/");
  if (!asgOK()) { location.hash = "#/"; return }
  const d = await mycFetch(true), P0 = (d && d.posts) || [];
  view().innerHTML = `<h1 class="pt">📢 رسائل الأستاذ</h1>${d && d.class ? `<p class="sub">رسائل فصلك «${esc(d.class.name)}» والرسائل لكل الطلاب.</p>` : ""}
    ${P0.length ? P0.map(p => `<div class="card newsi" style="--cc:${p.all ? "#8a1538" : mycColor()}"><small>${p.all ? "لكل الطلاب" : "لفصلك"} · ${fmtDT(p.at)}</small><p>${esc(p.body).replace(/\n/g, "<br>")}</p></div>`).join("") : `<div class="card"><p class="empty">لا توجد رسائل.</p></div>`}`;
  if (P0[0]) { try { localStorage.setItem(mycKey(), P0[0].at) } catch (e) {} }
  renderSideClass();
}

/* =================================================================
   اختباراتي وواجباتي: ما يرسله المعلم (محاولة واحدة، والنتيجة بعد الموعد)
   ================================================================= */
const ASG = { list: null, at: 0, cur: null, t: null };
const asgOK = () => !!(B.student && B.student.reg && !B.student.guest && !B.student.teacher && B.sb);
const fmtDT = d => { try { return new Date(d).toLocaleString("ar-QA-u-nu-latn", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) } catch (e) { return "" } };
async function asgFetch(force) {
  if (!asgOK()) return [];
  if (!force && ASG.list && Date.now() - ASG.at < 60000) return ASG.list;
  try { const { data, error } = await B.sb.rpc("my_assignments", { p_code: B.student.code }); if (error) throw error; ASG.list = data || []; ASG.at = Date.now(); ASG.off = 0; setTimeout(visSync, 0);
    if (ASG.list[0] && ASG.list[0].now) ASG.off = new Date(ASG.list[0].now).getTime() - Date.now() } catch (e) { ASG.list = ASG.list || [] }
  return ASG.list;
}
const asgNow = () => Date.now() + (ASG.off || 0);
/* درجة الاختيارات في واجب ينتظر تصحيح المقالي */
const asgMc = (a, x) => { const n = (a.qids || []).filter(q => !asgIsE(q)).length; return x && x.pending && x.auto_c != null && n ? `${x.auto_c} من ${n}` : "" };
function asgState(a) {
  const subs = a.subs || [], last = subs[subs.length - 1], due = new Date(a.due_at).getTime(), past = asgNow() > due;
  if (last && !last.submitted_at) return "doing";
  if (!last) return past ? (a.kind === "test" ? "missed" : "late") : "open";
  if (a.retake && subs.length < 2) return "retake";
  return past ? "result" : "sent";
}
async function asgCard() { /* صارت ضمن بطاقات أعلى الصفحة (mycCard) */ }
/* سهم الرجوع في «اختباراتي وواجباتي» يعيد الطالب إلى الصفحة التي دخل منها (التقرير مثلاً)، لا إلى الرئيسية دائماً */
let ASG_FROM = "#/"; const ASG_BACK = {};
const asgEntry = () => { const pr = PREV_ROUTE || ""; return pr && pr.indexOf("#/as") !== 0 && pr !== location.hash ? pr : null };
async function renderAsgList() {
  { const f = asgEntry(); if (f) ASG_FROM = f }
  curLesson = null; setBar("اختباراتي وواجباتي", ASG_FROM);
  if (!asgOK()) { location.hash = "#/"; return }
  view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
  const [L, dC] = await Promise.all([asgFetch(true), inClass() ? mycFetch().catch(() => null) : null]);
  /* v329: واجبات الملزمة (صفحات يحددها الأستاذ) تظهر هنا أيضاً */
  const MH = ((dC && dC.hw) || []).filter(x => lessonOf(x.lesson) && (x.pages || []).length).map(x => { const [r, t] = hwDone(x.lesson, x.pages); return Object.assign({ r, t, ok: t && r >= t, pg: x.pages.slice().sort((a, b) => a - b) }, x) });
  const mhOpen = MH.filter(x => !x.ok), mhDone = MH.filter(x => x.ok);
  const mhCard = x => `<a class="card asgi mzhwc" href="#/l/${x.lesson}/mz/${x.pg[0]}"><div class="asgh"><span class="chip">📒 واجب الملزمة</span><b>الدرس ${esc(x.lesson)} — ${x.pg.length > 1 ? "الصفحات" : "صفحة"} ${x.pg.join("، ")}</b></div>${x.note ? `<p class="small">${esc(x.note)}</p>` : ""}<div class="mzhwp"><span class="ltpb"><i style="width:${x.t ? Math.round(100 * x.r / x.t) : 0}%"></i></span><small>حللت ${x.r} من ${x.t}</small><em class="btn sm primary">${x.r ? "أكمل" : "ابدأ"} ‹</em></div></a>`;
  const mhRow = x => `<a class="ar-row" href="#/l/${x.lesson}/mz/${x.pg[0]}"><span class="ar-d">${(() => { try { const d0 = x.created_at || x.at; return d0 ? new Date(d0).toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long" }) : "" } catch (e) { return "" } })()}</span><span class="ar-t">📒 <span class="ar-n">واجب الملزمة ص ${x.pg.join("، ")}</span><span class="ar-c">${esc(x.lesson)}</span></span><span class="ar-r g">✓ أنجزته</span><span class="ar-a">الصفحة ‹</span></a>`;
  const K = { open: ["🟢 متاح الآن", "ابدأ"], doing: ["⏳ بدأته ولم تسلّمه", "أكمل"], late: ["⏰ انتهى الموعد — تستطيع التسليم متأخراً", "ابدأ"], retake: ["🔁 سمح لك الأستاذ بإعادته", "أعد الاختبار"], sent: ["✅ سلّمته — النتيجة بعد الموعد", ""], result: ["📊 النتيجة متاحة", "اعرض النتيجة"], missed: ["❌ فاتك هذا الاختبار", ""] };
  const card = a => { const st = asgState(a), hw = a.kind !== "test", lastS = (a.subs || []).filter(x => x.submitted_at).slice(-1)[0], k = st === "sent" && hw ? (lastS && lastS.pending ? [asgMc(a, lastS) ? `☑️ درجة الاختيارات: <b>${asgMc(a, lastS)}</b> — ✍️ الدرجة الكاملة بعد تصحيح المقالي` : "✍️ سلّمته — ينتظر تصحيح الأستاذ", ""] : lastS && lastS.score != null ? ["✅ صُحّح واجبك — الحل يظهر بعد الموعد", ""] : K[st]) : K[st], subs = a.subs || [], sc = subs.filter(x => x.score != null).map(x => x.score + "%").join(" ثم ") + (subs.some(x => x.pending && x.submitted_at) && st === "result" ? " ⏳ المقالي قيد التصحيح" : "");
    return `<div class="card asgi s-${st}"><div class="asgh"><span class="chip">${a.kind === "test" ? "📝 اختبار" : "📚 واجب"}</span><b>${esc(a.title)}</b></div>
      <div class="small">${a.nq} أسئلة${a.minutes ? " · المدة " + a.minutes + " دقيقة" : ""} · ${st === "open" || st === "doing" ? "آخر موعد" : "الموعد"}: ${fmtDT(a.due_at)}</div>
      <div class="asgs">${k[0]}${sc ? ` — <b>${sc}</b>` : ""}</div>${["open", "late", "retake"].includes(st) ? `<div class="small asgnote">${a.kind === "test" ? "📊 النتيجة والحل بعد انتهاء الموعد" : "📊 الدرجة بعد التصحيح، والحل بعد الموعد"}</div>` : ""}${k[1] ? `<button class="btn ${st === "result" ? "" : "primary"}" onclick="A.asgGo('${a.id}')">${k[1]}</button>` : ""}</div>` };
  ASG.lastL = L;
  const now = L.filter(a => ["open", "doing", "late", "retake"].includes(asgState(a))), rest = L.filter(a => !now.includes(a));
  /* v324: ملخّص + المطلوب الآن + السابقة أسطراً مختصرة */
  const lastSc = a => { const x = (a.subs || []).filter(y => y.submitted_at && y.score != null).slice(-1)[0]; return x ? x.score : null };
  const done = L.filter(a => (a.subs || []).some(x => x.submitted_at)), scs = L.map(lastSc).filter(x => x != null), avg = scs.length ? Math.round(scs.reduce((p, q) => p + q, 0) / scs.length) : null;
  const missedN = rest.filter(a => asgState(a) === "missed").length;
  const chipOf = a => { const ls = a.lessons || []; if (ls.length === 1) return ls[0]; const us = [...new Set(ls.map(n => String(n).split(".")[0]))]; return us.length === 1 && ls.length ? "الوحدة " + us[0] : "" };
  const nameOf = a => String(a.title || "").replace(/\s*[—–-]\s*(الدرس|الوحدة)\s*[\d.]+\s*$/, "").replace(/^اختبار\s+(?=بداية)/, "");
  const icoOf = a => /بداية الحصة/.test(a.title || "") ? "⚡" : a.kind === "test" ? "📝" : "📌";
  const shortD = d => { try { return new Date(d).toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long" }) } catch (e) { return "" } };
  const row = a => { const st = asgState(a), sc = lastSc(a), pend = (a.subs || []).some(x => x.pending && x.submitted_at);
    const badge = st === "missed" ? `<span class="ar-r red">فاتك</span>` : st === "result" && sc != null && !pend ? `<span class="ar-r ${sc >= 80 ? "g" : sc >= 50 ? "y" : "red"}">${sc}%</span>` : pend ? `<span class="ar-r w">⏳ يُصحَّح</span>` : st === "sent" ? `<span class="ar-r b">✓ سلّمته</span>` : `<span class="ar-r w">—</span>`;
    const act = st === "missed" ? `<button class="ar-a tr" onclick="event.stopPropagation();A.asgPrac('${a.id}')">🔁 تدرّب</button>` : st === "result" ? `<span class="ar-a">النتيجة ‹</span>` : st === "sent" ? `<span class="ar-a">بعد الموعد</span>` : `<span class="ar-a"></span>`;
    return `<div class="ar-row" onclick="A.asgGo('${a.id}')" role="button" tabindex="0"><span class="ar-d">${shortD(a.due_at)}</span><span class="ar-t">${icoOf(a)} <span class="ar-n">${esc(nameOf(a))}</span>${chipOf(a) ? `<span class="ar-c">${esc(chipOf(a))}</span>` : ""}</span>${badge}${act}</div>` };
  const tab = ASG.tab || "all", flt = a => tab === "all" || (tab === "t" && a.kind === "test") || (tab === "h" && a.kind !== "test") || (tab === "m" && asgState(a) === "missed");
  const rs = rest.filter(flt);
  const box = (c, n, t) => `<div class="ar-s" style="--c:${c}"><b>${n}</b><small>${t}</small></div>`;
  view().innerHTML = `<div class="ar-sum">${box("#ea580c", now.length + mhOpen.length, "📝 مطلوب الآن")}${box("#15803d", done.length + mhDone.length, "✅ أنجزت")}${box("#4f46e5", avg == null ? "—" : avg + "%", "📊 متوسطك")}${box("#b91c1c", missedN, "❌ فاتك")}</div>
    ${now.length + mhOpen.length ? `<h3 class="sec">🔥 المطلوب الآن</h3>${now.map(card).join("")}${mhOpen.map(mhCard).join("")}` : `<div class="ar-none">✓ لا يوجد مطلوب الآن</div>`}
    ${rest.length + mhDone.length ? `<h3 class="sec">📚 السابقة</h3><div class="ar-tabs">${[["all", "الكل"], ["t", "الاختبارات"], ["h", "الواجبات"], ["m", "فاتني"]].map(([k, t]) => `<button class="${tab === k ? "on" : ""}" onclick="A.asgTab('${k}')">${t}</button>`).join("")}</div>
      <div class="ar-list">${rs.length + (tab === "all" || tab === "h" ? mhDone.length : 0) ? rs.map(row).join("") + (tab === "all" || tab === "h" ? mhDone.map(mhRow).join("") : "") : `<p class="empty">لا يوجد شيء هنا</p>`}</div>` : ""}`;
}
/* اختيار الأسئلة: من الأسئلة المحجوزة لدروس الاختبار، بترتيب ثابت لكل طالب */
function asgRng(seed) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) } return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const asgShuf = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
/* الاختياري: "الدرس|الفكرة|الرقم" — المقالي: "الدرس|E|mz:الرقم" أو "الدرس|E|ex:الفكرة:الرقم" */
const ASG_EP = 3; /* درجة السؤال المقالي */
const asgIsE = qid => String(qid).split("|")[1] === "E";
function asgItem(qid) {
  const [n, k, id] = String(qid).split("|"), L = lessonOf(n); if (!L) return null;
  const P = String(id).split(":"), U = UNITS[+String(n).split(".")[0]], px = i => U && U.exams && (U.exams.q || []).find(x => String(x.id) === i);
  if (k === "M") { /* اختياري من الملزمة أو من اختبارات سابقة */
    if (P[0] === "mz") { const q = L.mz && L.mz.q && L.mz.q[P[1]]; return q && q.ck && q.ck.o ? { q: String(q.q).replace(/<div class="opts[^"]*">(?:<div>[\s\S]*?<\/div>)*<\/div>/, ""), o: q.ck.o, s: q.s } : null }
    if (P[0] === "px") { const x = px(P[1]); return x && x.o ? { q: x.q, o: x.o.map((t, i) => ({ t, ok: i === x.a })), s: x.s } : null }
    return null;
  }
  if (k !== "E") return L.mcq && (L.mcq[k] || []).find(x => String(x.id) === id) || null;
  if (P[0] === "bk") { const q = L.book && L.book.q && L.book.q[P[1]]; return q && q.q ? { essay: true, q: q.q, s: q.s } : null }
  if (P[0] === "px") { const x = px(P[1]); return x ? { essay: true, q: x.q, s: x.s } : null }
  if (P[0] === "mz") { const q = L.mz && L.mz.q && L.mz.q[P[1]]; return q && q.q ? { essay: true, q: q.q, s: q.s } : null }
  if (P[0] === "ex") { const I = L.ideas && L.ideas[P[1] - 1], x = I && (I.ex || []).find(y => String(y.id) === P[2]); return x ? { essay: true, q: x.q, s: x.s } : null }
  return null;
}
let asgInkP = null;
const asgNeedInk = () => window.Ink && window.Ink.toolbar ? Promise.resolve() : asgInkP || (asgInkP = new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "js/ink.js"; sc.onload = res; sc.onerror = () => { asgInkP = null; rej() }; document.head.appendChild(sc) }));
function asgPhoto(file) { /* تصغير صورة الدفتر قبل رفعها */
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej;
    fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
      const mx = 1400, k = Math.min(1, mx / Math.max(im.width, im.height)), cv = document.createElement("canvas");
      cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
      let q = .62, d = cv.toDataURL("image/jpeg", q); while (d.length > 700000 && q > .3) { q -= .1; d = cv.toDataURL("image/jpeg", q) } res(d) }; im.src = fr.result };
    fr.readAsDataURL(file) });
}
const asgHasE = (Z, qid) => { const h = Z.ess[qid]; return !!(h && (h.photo || (h.ink && h.ink.s && h.ink.s.length))) };
const asgDone = (Z, x) => x.it.essay ? asgHasE(Z, x.qid) : Z.ans[x.qid] != null;
function asgKeepE() { /* حفظ ما كتبه الطالب في السؤال المقالي الحالي */
  const Z = ASG.cur; if (!Z || !Z.I) return; const q = Z.items[Z.idx]; if (!q || !q.it.essay) return;
  const h = Z.ess[q.qid] || {}, ink = Z.I.empty() ? null : Z.I.data();
  if (JSON.stringify(ink) !== JSON.stringify(h.ink || null)) { Z.ess[q.qid] = { ink, photo: h.photo || null }; Z.dirty[q.qid] = 1; asgSaveE() }
}
async function asgSaveE() { /* رفع حلول المقالي المعدَّلة إلى الخادم */
  const Z = ASG.cur; if (!Z) return true; if (Z.saving) return Z.saving;
  Z.saving = (async () => { let ok = true;
    for (const qid of Object.keys(Z.dirty)) { const h = Z.ess[qid] || {}, has = asgHasE(Z, qid);
      try { const { data, error } = await B.sb.rpc("assign_essay", { p_code: B.student.code, p_id: Z.a.id, p_qid: qid, p_ink: has ? h.ink || null : null, p_photo: has ? h.photo || null : null });
        if (!error && data && data.ok) delete Z.dirty[qid]; else ok = false } catch (e) { ok = false } }
    try { localStorage.setItem(Z.key + "_e", JSON.stringify(Object.fromEntries(Object.entries(Z.ess).map(([k, v]) => [k, { ink: v.ink }])))) } catch (e) {}
    Z.saving = null; const m = $("#asgsv"); if (m) m.textContent = ok ? "✓ حُفظ حلك" : "⚠️ لم يُحفظ — تأكد من الإنترنت"; return ok })();
  return Z.saving;
}
function asgPick(a, attempt) {
  const r = asgRng(B.student.code + "|" + a.id + "|" + attempt), res = [], prac = [];
  if (a.qids && a.qids.length) return asgShuf(a.qids.filter(q => !asgIsE(q)), r).concat(asgShuf(a.qids.filter(asgIsE), r)); /* أسئلة اختارها المعلم: نفسها للجميع بترتيب مختلف، والمقالي في الآخر */
  for (const n of a.lessons) { const L = lessonOf(n); if (!L || !L.mcq) continue; for (const k in L.mcq) { RSRV(L.mcq[k]).forEach(x => res.push(n + "|" + k + "|" + x.id)); PRAC(L.mcq[k]).forEach(x => prac.push(n + "|" + k + "|" + x.id)) } }
  return asgShuf(res, r).concat(asgShuf(prac, r)).slice(0, a.nq);
}
async function renderAsg(id) {
  { const f = asgEntry(); if (f) ASG_BACK[id] = f }
  curLesson = null; setBar("اختباراتي وواجباتي", ASG_BACK[id] || "#/as");
  if (!asgOK()) { location.hash = "#/"; return }
  view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
  const a = (await asgFetch(true)).find(x => x.id === id); if (!a) { view().innerHTML = `<div class="card"><p class="empty">غير موجود.</p></div>`; return }
  await Promise.all([...new Set(a.lessons.map(n => +String(n).split(".")[0]))].map(u => loadUnit(u)));
  const st = asgState(a), nE = (a.qids || []).filter(asgIsE).length;
  if (st === "result" || st === "missed" || (st === "sent")) return asgResult(a);
  let go = false; try { go = sessionStorage.getItem("imz_asg_go") === id; sessionStorage.removeItem("imz_asg_go") } catch (e) {}
  setBar(a.title, ASG_BACK[a.id] || "#/as");
  view().innerHTML = `<div class="card asgintro"><span class="chip">${a.kind === "test" ? "📝 اختبار" : "📚 واجب"}</span><h1 class="pt">${esc(a.title)}</h1>
    <ul class="asgr"><li>عدد الأسئلة: <b>${a.nq}</b>${nE ? ` — منها <b>${nE} مقالي</b>` : ""}</li>${nE ? `<li>✍️ السؤال المقالي: اكتب حلك على الشاشة بالقلم أو بإصبعك، أو اكتبه في دفترك وصوّره. يصحّحه الأستاذ ويضع درجته (${ASG_EP} درجات لكل سؤال مقالي).</li>` : ""}${a.minutes ? `<li>المدة: <b>${a.minutes} دقيقة</b> تبدأ من لحظة الضغط على «ابدأ»، ويُسلَّم تلقائياً عند انتهائها.</li>` : ""}
      <li>آخر موعد: <b>${fmtDT(a.due_at)}</b>${st === "late" ? " <span class='err'>(انتهى — سيُسجَّل تسليمك متأخراً)</span>" : ""}</li>
      <li>${st === "retake" ? "هذه محاولتك الثانية التي سمح بها الأستاذ." : "محاولة واحدة فقط."} تستطيع التنقل بين الأسئلة وتغيير إجابتك قبل التسليم.</li>
      <li>${a.kind === "test" ? "النتيجة والحل تظهر لك <b>بعد انتهاء الموعد</b>." : "درجتك تظهر <b>بعد التصحيح</b>، والحل بعد انتهاء الموعد."}</li></ul>
    <div class="pp-act"><button class="btn primary lg" id="asgo">${st === "doing" ? "أكمل ⬅" : "ابدأ ⬅"}</button></div></div>`;
  if (go) { const ci = view().querySelector(".asgintro"); if (ci) ci.style.visibility = "hidden"; view().insertAdjacentHTML("afterbegin", `<p class="empty" id="asgld">جارٍ فتح الأسئلة…</p>`) }
  $("#asgo").onclick = async () => {
    const b = $("#asgo"); b.disabled = true; b.textContent = "…";
    const unhide = () => { const ci = view().querySelector(".asgintro"), ld = $("#asgld"); if (ci) ci.style.visibility = ""; if (ld) ld.remove() };
    const attempt = (a.subs || []).filter(x => x.submitted_at).length + 1;
    if (B.student && B.student.viewAs) return toast("👁 للعرض فقط — لا يمكن بدء الواجب باسم الطالب");
    let r; try { r = await B.sb.rpc("assign_start", { p_code: B.student.code, p_id: a.id, p_qids: asgPick(a, attempt) }) } catch (e) { r = { error: e } }
    const d = r && r.data;
    if (!d || !d.ok) { unhide(); b.disabled = false; b.textContent = "ابدأ ⬅"; toast({ done: "سلّمته من قبل.", closed: "انتهى موعد الاختبار.", notyet: "لم يبدأ بعد." }[d && d.err] || "تعذّر البدء — تأكد من الإنترنت."); return }
    ASG.off = new Date(d.now).getTime() - Date.now();
    const key = "imz_asg_" + a.id + "_" + d.attempt, saved = (() => { try { return JSON.parse(localStorage.getItem(key)) || {} } catch (e) { return {} } })();
    const items = (d.qids || []).map(q => ({ qid: q, it: asgItem(q) })).filter(x => x.it);
    if (items.some(x => x.it.essay)) { try { await asgNeedInk() } catch (e) { b.disabled = false; b.textContent = "ابدأ ⬅"; toast("تعذّر التحميل — تأكد من الإنترنت."); return } }
    const ess = Object.assign({}, d.essay || {}), dirty = {};
    try { const le = JSON.parse(localStorage.getItem(key + "_e")) || {}; for (const q in le) if (le[q] && le[q].ink && !(ess[q] && ess[q].ink)) { ess[q] = Object.assign({}, ess[q] || {}, { ink: le[q].ink }); dirty[q] = 1 } } catch (e) {}
    ASG.cur = { a, attempt: d.attempt, key, items, ans: saved, ess, dirty, idx: 0, end: a.minutes ? new Date(d.started_at).getTime() + a.minutes * 60000 : 0 };
    asgDraw();
  };
  if (go) $("#asgo").click();
}
function asgDraw() {
  const Z = ASG.cur; if (!Z) return; const N = Z.items.length, q = Z.items[Z.idx], it = q.it;
  if (Z.I) { try { Z.I.destroy && Z.I.destroy() } catch (e) {} Z.I = null }
  const order = it.essay ? [] : asgShuf(it.o.map((_, i) => i), asgRng(B.student.code + "|" + q.qid)), left = Z.items.filter(x => !asgDone(Z, x)).length, h = Z.ess[q.qid] || {};
  view().innerHTML = `<div class="card quiz qcol" style="--qc:${QCOL[Z.idx % QCOL.length]}"><div class="qtop"><span class="chip">${esc(Z.a.title)}</span>${Z.end ? `<span class="qclock">⏱️ <b id="asgt">${fmtTime(Z.end - asgNow())}</b></span>` : ""}</div>
    <div class="qprog"><b>السؤال ${Z.idx + 1} من ${N}</b><small class="qleft">${left ? "بقي " + left + " دون إجابة" : "✓ أجبت عن كل الأسئلة"}</small></div>
    <div class="qdots">${Z.items.map((x, k) => `<button class="qd ${k === Z.idx ? "cur" : ""} ${asgDone(Z, x) ? "a" : ""} ${x.it.essay ? "e" : ""}" onclick="A.agGo(${k})">${x.it.essay ? "✍️" : k + 1}</button>`).join("")}</div>
    ${it.essay ? `<span class="chip esq">✍️ سؤال مقالي · ${ASG_EP} درجات</span>` : ""}<div class="qtext">${it.q}</div>
    ${it.essay ? `<div class="esbox"><p class="small">اكتب حلك خطوة بخطوة على اللوح، أو اكتبه في دفترك ثم <b>صوّره</b>. <span id="asgsv"></span></p>
      <div class="trow"><label class="btn sm">📷 صوّر حلك من الدفتر<input type="file" accept="image/*" capture="environment" id="asgph" hidden></label></div>
      ${h.photo ? `<div class="esph"><img src="${h.photo}" alt="صورة الحل"><button class="btn sm" id="asgpx">✕ احذف الصورة واكتب على الشاشة</button></div>` : `<div id="asgtb"></div><div id="asgink" class="board sm"></div>`}</div>` : ""}
    <div class="qopts">${order.map((oi, k) => `<button class="qopt ${Z.ans[q.qid] === oi ? "sel" : ""}" onclick="A.agPick(${oi})"><span class="ql">${AR[k]}</span><span class="qv">\\(${it.o[oi].t}\\)</span></button>`).join("")}</div>
    <div class="qnavq">${Z.idx > 0 ? `<button class="btn" onclick="A.agGo(${Z.idx - 1})">‹ السابق</button>` : "<span></span>"}${Z.idx < N - 1 ? `<button class="btn primary" onclick="A.agGo(${Z.idx + 1})">التالي ›</button>` : `<span></span>`}</div>
    <div class="qnavq" style="justify-content:center"><button class="btn ${left ? "" : "primary"} lg" onclick="A.agSend()">📤 سلّم ${Z.a.kind === "test" ? "الاختبار" : "الواجب"}</button></div></div>`;
  math(view());
  if (it.essay) {
    if (!h.photo && window.Ink && Ink.toolbar) { Z.I = new Ink($("#asgink"), { h: (h.ink && h.ink.h) || 700, bg: "grid", color: "#111827", w: 4 }); if (h.ink) Z.I.load(h.ink.s || [], h.ink.h);
      Ink.toolbar(Z.I, $("#asgtb"), { colors: [["#111827", "أسود"], ["#1d4ed8", "أزرق"], ["#c81e1e", "أحمر"], ["#15803d", "أخضر"]], tools: ["pen", "erase"], bg: false, compact: true });
      let tm = null; Z.I.onchange = () => { clearTimeout(tm); tm = setTimeout(asgKeepE, 2500) } }
    $("#asgph").onchange = async e => { const f = e.target.files && e.target.files[0]; if (!f) return; let d; try { d = await asgPhoto(f) } catch (er) { return toast("تعذّر قراءة الصورة") }
      Z.ess[q.qid] = { ink: null, photo: d }; Z.dirty[q.qid] = 1; asgDraw(); asgSaveE() };
    const px = $("#asgpx"); if (px) px.onclick = () => { Z.ess[q.qid] = { ink: null, photo: null }; Z.dirty[q.qid] = 1; asgDraw(); asgSaveE() };
  }
  clearInterval(ASG.t);
  if (Z.end) ASG.t = setInterval(() => { const e = $("#asgt"); const ms = Z.end - asgNow(); if (ms <= 0) { clearInterval(ASG.t); toast("انتهى الوقت — يُسلَّم الآن"); asgSend(true); return } if (e) e.textContent = fmtTime(ms) }, 1000);
}
async function asgSend(auto) {
  const Z = ASG.cur; if (!Z || Z.sending) return;
  asgKeepE();
  const left = Z.items.filter(x => !asgDone(Z, x)).length;
  if (!auto && left && !confirm("بقي " + left + " سؤال دون إجابة. هل تريد التسليم الآن؟")) return;
  Z.sending = true; clearInterval(ASG.t);
  if (Object.keys(Z.dirty).length) { toast("جارٍ رفع حلولك المقالية…"); let ok = false; for (let k = 0; k < 3 && !ok; k++) { if (Z.saving) await Z.saving; ok = await asgSaveE(); if (!Object.keys(Z.dirty).length) ok = true }
    if (!ok) { Z.sending = false; toast("تعذّر رفع الحل المقالي — تأكد من الإنترنت ثم اضغط «سلّم» مرة أخرى."); if (auto) asgDraw(); return } }
  const M = Z.items.filter(x => !x.it.essay), nE = Z.items.length - M.length;
  const correct = M.filter(x => Z.ans[x.qid] != null && x.it.o[Z.ans[x.qid]] && x.it.o[Z.ans[x.qid]].ok).length;
  for (let k = 0; k < 4; k++) {
    try { const { data, error } = await B.sb.rpc("assign_submit", { p_code: B.student.code, p_id: Z.a.id, p_answers: Z.ans, p_correct: correct, p_total: M.length + ASG_EP * nE });
      if (!error && data && data.ok) { try { localStorage.removeItem(Z.key); localStorage.removeItem(Z.key + "_e") } catch (e) {} ASG.cur = null; ASG.list = null;
        view().innerHTML = `<div class="card glocked"><div class="gl-ic">✅</div><h1 class="pt">تم التسليم</h1><p>وصل ${Z.a.kind === "test" ? "اختبارك" : "واجبك"} إلى الأستاذ.<br>${Z.a.kind === "test" ? `النتيجة والحل تظهر لك بعد انتهاء الموعد: <b>${fmtDT(Z.a.due_at)}</b>.` : nE ? (M.length ? `درجة الاختيارات: <b>${correct} من ${M.length}</b><br>✍️ الدرجة الكاملة تظهر بعد أن يصحّح الأستاذ الأسئلة المقالية، والحل بعد انتهاء الموعد.` : "درجتك تظهر بعد أن يصحّح الأستاذ الأسئلة المقالية، والحل بعد انتهاء الموعد.") : `درجتك: <b>${M.length ? Math.round(100 * correct / M.length) : 0}%</b> (${correct} من ${M.length}) — والحل يظهر بعد انتهاء الموعد.`}</p><div class="pp-act"><a class="btn primary lg" href="#/as">اختباراتي وواجباتي</a></div></div>`; return }
      if (data && data.err === "nosub") break } catch (e) {}
    await new Promise(r => setTimeout(r, 1500));
  }
  Z.sending = false; toast("تعذّر التسليم — تأكد من الإنترنت ثم اضغط «سلّم» مرة أخرى. إجاباتك محفوظة.");
  if (auto) asgDraw();
}
async function asgResult(a) {
  setBar(a.title, ASG_BACK[a.id] || "#/as");
  let r; try { r = await B.sb.rpc("assign_result", { p_code: B.student.code, p_id: a.id }) } catch (e) { r = {} }
  const d = r && r.data;
  if (!d || d.locked) { view().innerHTML = `<div class="card glocked"><div class="gl-ic">${a.kind !== "test" && (a.subs || []).some(x => x.score != null) ? "✅" : "⏳"}</div><h1 class="pt">${esc(a.title)}</h1>${(() => { const ls = (a.subs || []).filter(x => x.submitted_at).slice(-1)[0];
      if (a.kind !== "test" && ls) return ls.pending ? (asgMc(a, ls) ? `<div class="asgscore"><div><b>${asgMc(a, ls)}</b><small>درجة الاختيارات</small></div></div><p>✍️ الدرجة الكاملة تظهر بعد أن يصحّح الأستاذ الأسئلة المقالية.</p>` : `<p>سلّمته ✓ — درجتك تظهر بعد أن يصحّح الأستاذ الأسئلة المقالية.</p>`) : ls.score != null ? `<div class="asgscore"><div><b>${ls.score}%</b><small>درجتك في الواجب</small></div></div><p>الحل يظهر بعد انتهاء الموعد: <b>${fmtDT(a.due_at)}</b>.</p>` : `<p>سلّمته ✓</p>`;
      return `<p>${ls ? "سلّمته ✓ " : ""}النتيجة والحل تظهر بعد انتهاء الموعد: <b>${fmtDT(a.due_at)}</b>.</p>` })()}<div class="pp-act"><a class="btn lg" href="#/as">رجوع</a></div></div>`; return }
  const subs = d.subs || [];
  if (!subs.length) { view().innerHTML = `<div class="card glocked"><div class="gl-ic">❌</div><h1 class="pt">${esc(a.title)}</h1><p>لم تحل هذا ${a.kind === "test" ? "الاختبار" : "الواجب"}.</p><div class="pp-act"><a class="btn lg" href="#/as">رجوع</a></div></div>`; return }
  const S = subs[subs.length - 1];
  view().innerHTML = `<div class="card"><span class="chip">${a.kind === "test" ? "📝 اختبار" : "📚 واجب"}</span><h1 class="pt">${esc(a.title)}</h1>
      <div class="asgscore">${subs.map(x => x.pending ? `<div><b>⏳</b><small>المقالي قيد التصحيح عند الأستاذ — الاختياري: ${x.correct} من ${(x.qids || []).filter(q => !asgIsE(q)).length}</small></div>` : `<div><b>${x.score}%</b><small>${x.correct} من ${x.total}${subs.length > 1 ? " · المحاولة " + x.attempt : ""}${x.late ? " · متأخر" : ""}</small></div>`).join("")}</div></div>
    ${(S.qids || []).map((qid, k) => { const it = asgItem(qid); if (!it) return "";
      if (it.essay) { const h = (S.essay || {})[qid], rv = (S.review || {})[qid], sc = rv ? rv.sc : null, cls = S.pending ? "" : sc === ASG_EP ? "ok" : sc ? "half" : "no";
        return `<div class="card asgq qcol ${cls}" style="--qc:${QCOL[k % QCOL.length]}"><div class="qprog"><b>السؤال ${k + 1} ✍️</b><span>${S.pending ? "⏳ قيد التصحيح" : !h ? "— لم تحل" : sc + " من " + ASG_EP}</span></div><div class="qtext">${it.q}</div>
          ${h ? `<p class="small">حلك${rv && rv.ink ? " وتصحيح الأستاذ بالأحمر" : ""}:</p><div class="board sm asgrv" data-q="${esc(qid)}"></div>` : ""}
          <details ${S.pending || sc === ASG_EP ? "" : "open"}><summary>الحل النموذجي</summary>${(it.s || []).map(t => stepHtml(t)).join("")}</details></div>` } const p = (S.answers || {})[qid], ok = p != null && it.o[p] && it.o[p].ok;
      return `<div class="card asgq qcol ${ok ? "ok" : "no"}" style="--qc:${QCOL[k % QCOL.length]}"><div class="qprog"><b>السؤال ${k + 1}</b><span>${ok ? "✓ صحيح" : p == null ? "— لم تجب" : "✗ خطأ"}</span></div><div class="qtext">${it.q}</div>
        <div class="qopts">${it.o.map((o, oi) => `<div class="qopt ${o.ok ? "right" : oi === p ? "wrong" : "dim"}"><span class="qv">\\(${o.t}\\)</span>${oi === p ? " ← إجابتك" : ""}</div>`).join("")}</div>
        <details ${ok ? "" : "open"}><summary>الحل</summary>${ibpBoth(it)}</details></div>` }).join("")}
    <div class="pp-act"><a class="btn lg" href="#/as">‹ اختباراتي وواجباتي</a></div>`;
  math(view());
  const RV = view().querySelectorAll(".asgrv"); if (RV.length) { try { await asgNeedInk() } catch (e) {}
    RV.forEach(host => { if (!(window.Ink && Ink.toolbar)) return; const qid = host.dataset.q, h = (S.essay || {})[qid] || {}, rv = (S.review || {})[qid];
      const I = new Ink(host, { edit: false, h: (h.ink && h.ink.h) || 500, bg: h.photo ? "plain" : "grid" });
      if (h.ink) I.setBase(h.ink.s || [], h.ink.h); if (h.photo) I.setImage(h.photo); if (rv && rv.ink) I.load(rv.ink.s || [], Math.max(I.h, rv.ink.h || 0)) }) }
}

/* ---------- الضيف: الثلث الأول من المحتوى متاح، واختبار نهائي واحد فقط ---------- */
const GUEST = () => !!(B.student && B.student.guest);
const third = len => Math.max(1, Math.ceil(len / 3));
const halfOK = (arr, x) => { const i = arr.indexOf(x); return i >= 0 && i < third(arr.length) };
const ideaOK = (n, i) => { const L = lessonOf(n); return !!L && +i >= 1 && +i <= third((L.ideas || []).length) };
const freeFinal = (sem = 2) => { const F = finalsList(sem); return F.length ? F[0].u : null };
function guestOK(h) {
  try {
    switch (h[0]) {
      case "": case undefined: case "st": case "tx": case "u": case "l": case "mz": case "me": case "fe": case "fe1": return true;
      case "i": case "t": return ideaOK(h[1], h[2]);
      case "q": return h[2] === "i" ? ideaOK(h[1], h[3]) : +h[3] === 1;  /* تحقّق الفكرة يتبع الأفكار، والمرحلة/الدرس: الأول فقط */
      case "m": { const L = lessonOf(h[1]); return !!L && halfOK(mzOrder(L), h[2]) }
      case "b": { const L = lessonOf(h[1]); return !!L && halfOK(bookOrder(L), h[2]) }
      case "x": { const u = +h[1], U = UNITS[u]; if (!(U && U.exams)) return false;
        if (U.final && U.kind !== "review") return u === freeFinal(U.sem || 2);  /* اختبار نهائي واحد فقط من كل فصل */
        return !h[2] || halfOK(U.exams.q.map(q => q.id), h[2]) }
      case "xl": { const U = UNITS[+String(h[1]).split(".")[0]]; return !!(U && U.exams) }
      case "xp": return +h[1] === freeFinal(2) || +h[1] === freeFinal(1);
      case "lt": return true;  /* أسئلته من الثلث المفتوح فقط */
      default: return false;
    }
  } catch (e) { return false }
}
/* ---------- v272: الطالب المسجّل غير المنضم لفصل — الدرسان الأولان من كل وحدة كاملان، وفي باقي الدروس شرح الأفكار والكتاب ---------- */
const UFREE = n => { const u = +String(n).split(".")[0], cu = (C.units || []).find(x => +x.u === u); return !cu || cu.lessons.slice(0, 2).some(l => l[0] === n) };
function accInfo() { if (MYC.d) { const o = { f: MYC.d.full_until || null, k: MYC.d.kind || null }; lsSet("acc", JSON.stringify(o)); return o } try { return JSON.parse(lsGet("acc") || "null") || {} } catch (e) { return {} } }
const fullUntil = () => { const f = accInfo().f; return f && new Date(f).getTime() > Date.now() ? f : null };
const NOTCLS = () => asgOK() && !inClass() && !(!MYC.d && lsGet("incls") === null);
const NCL = () => NOTCLS() && !fullUntil() && accInfo().k !== "gift";
const BROWSE = () => !!(B.student && B.student.browse);
const UFREE1 = n => { const u = +String(n).split(".")[0], cu = (C.units || []).find(x => +x.u === u); return !cu || cu.lessons[0][0] === n };
const LOCKM = () => BROWSE() || NCL();
const lockedL = n => LOCKM() && !!lessonOf(n) && !(BROWSE() ? false : UFREE(n));
/* v306: التصفّح دون حساب = مشاهدة فقط — يرى نصوص الأسئلة، ولا حلول نموذجية ولا حلّ ولا تدريب، إلا سؤال عيّنة واحد */
const BSAMPLE = () => { try { const L = lessonOf("4.1"); return L && L.mz ? "4.1|" + L.mz.g[0].ids[0] : "" } catch (e) { return "" } };
const BLOCK = (n, id) => BROWSE() && (n + "|" + id) !== BSAMPLE();
const bLockCard = () => `<div class="card glocked bview"><div class="gl-ic">🔒</div><h2 class="pt">الحل والتدريب للطلاب المسجّلين</h2><p>أنت تتصفح المنصة للمشاهدة فقط. أنشئ حسابك مجاناً وادخل فوراً لتحلّ وترى الحلول النموذجية.</p><button class="btn primary lg" onclick="endBrowse(1)">✨ أنشئ حسابك</button></div>`;
function browseOK(h) {
  switch (h[0]) {
    case "": case undefined: case "u": case "l": case "mz": case "x": case "xl": case "b": case "m": case "fe": case "fe1": case "news": case "st": case "tx": case "me": return true;
    default: return false;
  }
}
async function startBrowse() { B.student = { uid: "browse", code: "browse", name: "زائر", browse: 1 }; try { sessionStorage.setItem("imz_session", JSON.stringify(B.student)) } catch (e) {} await startSession(); location.hash = "#/"; render() }
window.startBrowse = startBrowse;
["copy", "cut", "contextmenu", "dragstart"].forEach(ev => document.addEventListener(ev, e => { if (BROWSE() && !(e.target.closest && e.target.closest("input,textarea"))) { e.preventDefault(); if (ev === "copy") toast("النسخ غير متاح أثناء التصفّح — أنشئ حسابك مجاناً") } }, true));
async function endBrowse(reg) { { const m = document.getElementById("nclm"); if (m) m.remove() } try { localStorage.removeItem("imz_progress_browse") } catch (e) {} await B.logout(); P = null; try { history.replaceState(null, "", location.pathname + location.search + "#/") } catch (e) {} renderSide(); bnav(); if (reg) renderRegister(); else render() }
window.endBrowse = endBrowse;
function browseBanner() { return BROWSE() ? `<div class="brbn"><span>👀 أنت تتصفح المنصة للمشاهدة فقط — الحلول والتدريب للطلاب المسجّلين.</span><button class="btn sm primary" onclick="endBrowse(1)">✨ أنشئ حسابك</button></div>` : "" }
function nclOK(h) {
  switch (h[0]) {
    case "t": case "q": case "m": case "r": case "xl": return !lockedL(h[1]);
    case "lt": return /^\d+\.\d+$/.test(h[1] || "") ? !lockedL(h[1]) : false;
    case "l": return !(h[2] === "mz" && lockedL(h[1]));
    case "x": { if (!h[2]) return true; const U = UNITS[+h[1]], q = U && U.exams && (U.exams.q || []).find(x => String(x.id) === String(h[2])); return !(q && q.l && lockedL(q.l)) }
    case "xp": return false;
    default: return true;
  }
}
const nclWA = () => `https://wa.me/${TPHONE}?text=${encodeURIComponent("السلام عليكم أستاذ أحمد، أنا " + ((B.student && B.student.name) || "") + ". أرغب في الانضمام لأحد الفصول.")}`;
function nclModal() {
  if (BROWSE()) return browseModal();
  let m = document.getElementById("nclm"); if (m) m.remove();
  m = document.createElement("div"); m.id = "nclm"; m.className = "nclm"; m.onclick = e => { if (e.target === m) m.remove() };
  m.innerHTML = `<div class="nclbox"><div class="ncli">🔒</div><b>أنت غير منضم لأحد الفصول</b><p>هذا الجزء لطلاب الفصول. الدرسان الأولان من كل وحدة مفتوحان لك كاملين، وفي باقي الدروس: شرح الأفكار والكتاب المدرسي.</p>
    <a class="btn primary lg" href="${nclWA()}" target="_blank" rel="noopener">💬 للانضمام</a><button class="lnk" onclick="document.getElementById('nclm').remove()">إغلاق</button></div>`;
  document.body.appendChild(m);
}
function browseModal() {
  let m = document.getElementById("nclm"); if (m) m.remove();
  m = document.createElement("div"); m.id = "nclm"; m.className = "nclm"; m.onclick = e => { if (e.target === m) m.remove() };
  m.innerHTML = `<div class="nclbox"><div class="ncli">✨</div><b>أنشئ حسابك لتكمل</b><p>أنت تتصفح المنصة دون حساب. أنشئ حسابك مجاناً وادخل فوراً: يُفتح لك الدرسان الأولان من كل وحدة كاملين، وشرح الأفكار والكتاب في كل الدروس، ويُحفظ تقدّمك.</p>
    <button class="btn primary lg" onclick="endBrowse(1)">✨ أنشئ حسابك</button><button class="lnk" onclick="document.getElementById('nclm').remove()">إغلاق</button></div>`;
  document.body.appendChild(m);
}
function renderNclLock() {
  if (BROWSE()) { curLesson = null; setBar("أنشئ حسابك لتكمل", "#/"); view().innerHTML = `<div class="card glocked"><div class="gl-ic">✨</div><h1 class="pt">أنشئ حسابك لتكمل</h1><p>أنت تتصفح المنصة دون حساب. أنشئ حسابك مجاناً وادخل فوراً ليُفتح لك المزيد ويُحفظ تقدّمك.</p><div class="pp-act"><button class="btn primary lg" onclick="endBrowse(1)">✨ أنشئ حسابك</button><button class="btn lg" onclick="history.length > 1 ? history.back() : (location.hash = '#/')">‹ رجوع</button></div></div>`; return }
  curLesson = null; setBar("أنت غير منضم لأحد الفصول", "#/");
  view().innerHTML = `<div class="card glocked"><div class="gl-ic">🔒</div><h1 class="pt">أنت غير منضم لأحد الفصول</h1>
    <p>هذا الجزء لطلاب الفصول. الدرسان الأولان من كل وحدة مفتوحان لك كاملين، وفي باقي الدروس: شرح الأفكار والكتاب المدرسي.</p>
    <div class="pp-act"><a class="btn primary lg" href="${nclWA()}" target="_blank" rel="noopener">💬 للانضمام</a><button class="btn lg" onclick="history.length > 1 ? history.back() : (location.hash = '#/')">‹ رجوع</button></div></div>`;
}
document.addEventListener("click", e => { if (!LOCKM()) return; const t = e.target.closest && e.target.closest("#view .glk, #side .glk"); if (!t) return; e.preventDefault(); e.stopPropagation(); nclModal() }, true);
function fullBanner() { const f = NOTCLS() && accInfo().k !== "gift" && fullUntil(); if (!f) return ""; let d = ""; try { d = new Date(f).toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long" }) } catch (e) {} return `<div class="fullbn">🔓 لديك وصول كامل للمنصة حتى <b>${d}</b></div>` }
function renderLocked() {
  curLesson = null; setBar("غير متاح للضيف", "#/");
  view().innerHTML = `<div class="card glocked"><div class="gl-ic">🔒</div><h1 class="pt">هذا الجزء غير متاح في حساب الضيف</h1>
    <p>حساب الضيف يفتح <b>الثلث الأول</b> من الأفكار والأسئلة والتدريبات، و<b>اختباراً نهائياً واحداً من كل فصل</b>. الأجزاء المتاحة بدون قفل 🔒.</p>
    <div class="pp-act"><button class="btn primary lg" onclick="history.length > 1 ? history.back() : (location.hash = '#/')">‹ رجوع</button><a class="btn lg" href="#/">الرئيسية</a></div></div>`;
}
function guestBanner() { return GUEST() ? `<div class="gbanner">👤 <span>حساب ضيف — <b>ثلث المحتوى متاح</b>، والأجزاء المقفلة عليها 🔒</span></div>` : "" }
/* علامة 🔒 على كل زر أو رابط يقود إلى جزء غير متاح للضيف */
function markLocks() {
  const G = GUEST(), N = !G && LOCKM(); if (!G && !N) return;
  view().querySelectorAll("[onclick],a[href^='#/']").forEach(el => {
    const src = el.getAttribute("onclick") || el.getAttribute("href") || "", m = src.match(/#\/[^'"`)\s]*/); if (!m) return;
    const hh = m[0].slice(2).split("/"), ok = G ? guestOK(hh) : nclOK(hh); el.classList.toggle("glk", !ok);
  });
}
new MutationObserver(() => { clearTimeout(markLocks._t); markLocks._t = setTimeout(markLocks, 30) }).observe(document.getElementById("view") || document.body, { childList: true, subtree: true });
function render() {
  PREV_ROUTE = CUR_ROUTE; CUR_ROUTE = location.hash;
  document.body.dataset.md = /^#\/lt\//.test(location.hash) ? "t" : /^#\/r\//.test(location.hash) ? "r" : /^#\/tx/.test(location.hash) ? "t" : ""; /* v325: لون الصفحة يتبع الوضع */
  const QRX = /^#\/((t|r|b|m|tx)\/|x\/\d+\/\w|mz\/[\d.]+\/\d)/, isQ = QRX.test(location.hash), wasQ = QRX.test(PREV_ROUTE);
  if (!/^#\/q\//.test(location.hash)) { clearInterval(qzTimer); QZ = null }
  if (!/^#\/(t|b|m|x|w)\//.test(location.hash + "/")) W = null;
  if (isQ !== wasQ || SIDE_USER === null) { SIDE_COLLAPSED = isQ; SIDE_USER = null }
  openDrawer(false);
  window.scrollTo(0, 0); view().className = isQ ? "wide" : ""; closeVideo();
  if (!B.student || !P) { renderSide(); bnav(); renderLogin(); return }
  setTimeout(renderSide, 0);
  const h = (location.hash || "#/").slice(2).split("/");
  { const cu0 = /^(u|l|i|t|q|b|m|mz|lt)$/.test(h[0]) && h[1] ? String(h[1]).split(".")[0] : h[0] === "x" || h[0] === "p" ? h[1] : null;
    if (cu0 && UC[+cu0]) document.body.style.setProperty("--cu", UCV(cu0)); else document.body.style.removeProperty("--cu") }
  if (GUEST() && !guestOK(h)) return renderLocked();
  document.body.classList.toggle("nocopy", BROWSE());
  if (BROWSE() && !browseOK(h)) return renderNclLock();
  if (!GUEST() && !BROWSE() && LOCKM() && !nclOK(h)) return renderNclLock();
  try {
    switch (h[0]) {
      case "u": return renderUnit(+h[1]);
      case "l": if (PREV_ROUTE !== "#/l/" + h[1] && !["#/l/", "#/i/", "#/t/", "#/q/"].some(p => PREV_ROUTE.indexOf(p + h[1] + "/") === 0)) delete OPEN_STAGE[h[1]]; return renderLesson(h[1], h[2], h[3], h[4]);
      case "i": { const d0 = ideaObj(h[1], +h[2]); if (d0 && soleIdea(h[1], +h[2])) { location.replace("#/t/" + h[1] + "/" + h[2] + "/" + (d0.flat ? 1 : nextLevel(h[1], +h[2]))); return } return renderIdea(h[1], +h[2]); }
      case "t": return renderTrain(h[1], +h[2], +h[3], false, h[4]);
      case "r": return renderTrain(h[1], 0, 0, h[2] ? +h[2] : true);
      case "b": return renderBookQ(h[1], h[2]);
      case "m": return renderBookQ(h[1], h[2], "m");
      case "mz": return renderLesson(h[1], "mz", h[2]);
      case "q": return renderQuiz(h[1], h[2], h[3]);
      case "fe": return h[1] === "l" ? renderPastByLesson() : renderFinals(2);
      case "fe1": return renderFinals(1);
      case "s1t": location.replace("#/lt/s1"); return;
      case "xp": return renderFinalPaper(+h[1]);
      case "x": if (!h[2]) XF = null; return h[2] ? renderExamQ(+h[1], h[2]) : renderExams(+h[1]);
      case "xl": return renderExams(+String(h[1]).split(".")[0], h[1]);
      case "p": if (TMODE()) return renderPrint(h[1], h[2]); location.replace("#/lt/" + (h[2] || (h[1] ? "u" + h[1] : ""))); return;
      case "lt": return renderLT(h[1]);
      case "me": W = null; return renderMe();
      case "news": W = null; return renderNews();
      case "as": W = null; return h[1] ? renderAsg(h[1]) : renderAsgList();
      case "mzh": W = null; return renderMyMz();
      case "st": W = null; renderStudy(); return studyTail();
      case "tx": W = null; return renderTX();
      case "w": return goRetrain(h[1] ? decodeURIComponent(h.slice(1).join("/")) : "");
      default: return renderHome();
    }
  } catch (e) { console.error(e); renderHome(); toast("حدث خطأ غير متوقع في هذه الصفحة — أعد المحاولة، وإن تكرر أخبر الأستاذ") }
}
window.addEventListener("hashchange", render);
document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && $("#undo") && !e.target.closest("math-field,input")) { e.preventDefault(); $("#undo").click() } });
document.addEventListener("click", ev => { const m = $("#penmenu"); if (m && !m.hidden && !ev.target.closest(".pen-wrap")) m.hidden = true });

/* ---------- الإقلاع ---------- */
(async function boot() {
  $("#offline").hidden = navigator.onLine;
  view().innerHTML = `<p class="empty" style="padding-top:30vh">جارٍ التحميل…</p>`;
  UREADY = Promise.all(C.units.filter(u => u.file).map(u => loadUnit(u.u))); UREADY.catch(() => {});
  /* وضع المعلم: يُفتح من لوحة المعلم (index.html?teacher=1) ويبقى حتى «خروج من وضع المعلم» */
  let tm = /[?&]teacher=1/.test(location.search); try { tm = tm || sessionStorage.getItem("imz_tmode") === "1" } catch (e) {}
  if (tm && await B.teacherMode()) { try { sessionStorage.setItem("imz_tmode", "1") } catch (e) {} document.body.classList.add("tmode"); if (/[?&]teacher=1/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash) }
  else { if (tm) toast("سجّل دخولك في لوحة المعلم أولاً"); try { sessionStorage.removeItem("imz_tmode") } catch (e) {} }
  /* «ادخل كأنك الطالب»: index.html?as=رمز الطالب — من لوحة المعلم فقط */
  { let vas = (location.search.match(/[?&]as=([\w-]+)/) || [])[1]; try { vas = vas || sessionStorage.getItem("imz_vas") } catch (e) {}
    if (vas) { if (await B.viewAs(vas)) { try { sessionStorage.setItem("imz_vas", vas); sessionStorage.removeItem("imz_tmode") } catch (e) {} document.body.classList.remove("tmode"); if (/[?&]as=/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash) }
      else { try { sessionStorage.removeItem("imz_vas") } catch (e) {} toast("سجّل دخولك في لوحة المعلم أولاً"); B.student = null } } }
  const s = B.student && (B.student.teacher || B.student.viewAs) ? B.student : await B.restore();
  if (s) { try { await startSession() } catch (e) {} }
  else { try { await Promise.race([UREADY, new Promise(r => setTimeout(r, 1200))]) } catch (e) {} } /* صفحة الدخول تظهر دون انتظار كل الوحدات */
  render();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").then(reg => {
      reg.addEventListener("updatefound", () => { const w = reg.installing; w && w.addEventListener("statechange", () => {
        if (w.state === "installed" && navigator.serviceWorker.controller) toast("تحديث جديد متاح للمنصة", "تحديث", () => w.postMessage("skip"), 15000) }) });
    }).catch(() => {});
    let rl = false; navigator.serviceWorker.addEventListener("controllerchange", () => { if (!rl) { rl = true; location.reload() } });
  }
})();
})();
