/* ============================================================
   الامتياز — الحصة التفاعلية
   المعلم: الفصول، الشرح بالقلم لكل فصل، إرسال التدريب، المتابعة المباشرة، التصحيح.
   الطالب: التدريب أثناء الحصة (اختياري + مقالي بخطه أو صورة الدفتر)، شرح الأستاذ لفصله، تصحيحاته.
   ============================================================ */
(function () {
  "use strict";
  const C = window.IMTIYAZ_CONFIG || {}, B = window.IMTIYAZ_BACKEND, SBC = C.supabase || {};
  /* كل دروس الوحدات (4–8) مفعّلة في الحصة التفاعلية — كلها لها أسئلة ملزمة */
  const UNITS_C = (C.units || []).filter(cu => cu.file), LESSONS = UNITS_C.flatMap(cu => cu.lessons.map(l => l[0]));
  const POLL_S = 3000, POLL_T = 3000;
  const $ = s => document.querySelector(s), view = () => $("#view");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } };
  const AR = ["أ", "ب", "ج", "د", "هـ"];
  const CPAL2 = ["#0f766e", "#1d4ed8", "#c2410c", "#7c3aed", "#15803d", "#be185d", "#b45309", "#4338ca"];
  const fmtT = d => { try { return new Date(d).toLocaleString("ar-QA-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) } catch (e) { return "" } };
  function toast(t, ms) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => el.hidden = true, ms || 2600) }
  /* نص السؤال المُدرج في صفحة الشرح (للطالب وللعرض) */
  function qBlkS(L, id) { const q = L && L.mz && L.mz.q[id]; return q ? `<b class="qn">س${esc(q.l || "")}</b> ${q.q}` : "" }
  function math(el) { if (el && window.IMZ_GRAPH) try { IMZ_GRAPH.mount(el) } catch (e) {} if (el && window.renderMathInElement) try { renderMathInElement(el, { delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false, strict: false }) } catch (e) {} }
  const tex = t => { try { return katex.renderToString(String(t), { throwOnError: false, strict: false }) } catch (e) { return esc(t) } };
  const steps = s => (s || []).map(x => { x = String(x).replace(/^%R:/, ""); return x.charAt(0) === "@" ? `<p class="stp">${x.slice(1)}</p>` : x.startsWith("%GRAPH") ? (window.IMZ_GRAPH ? IMZ_GRAPH.html(x, 0, false) : "") : x.charAt(0) === "%" ? "" : `<div class="stp">\\[${x}\\]</div>` }).join("");
  function bar(title, back, right) {
    document.body.classList.remove("sess-on"); $("#bar").hidden = false; $("#barTitle").textContent = title; view().classList.toggle("wide", title === "ردّ الأستاذ");
    $("#barBack").hidden = !back; $("#barBack").onclick = typeof back === "function" ? back : () => { if (/^#/.test(back)) location.hash = back; else if (window.CL && CL.go) CL.go(back); else location.href = back };
    /* v322: الطالب يرجع إلى الصفحة التي جاء منها في المنصة (الدرس مثلاً) بزر واضح */
    const ref = (() => { try { const r = document.referrer; return r && new URL(r).origin === location.origin && /index\.html|\/$/.test(new URL(r).pathname) ? r : "index.html" } catch (e) { return "index.html" } })();
    const plat = window.CL_T ? `<a class="bbtn bpl" href="index.html?teacher=1" onclick="CL.go(this.href);return false" title="المنصة الرئيسية"><img src="icons/icon-192.png?v=3" alt="">المنصة</a>`
      : `<a class="bbtn bpl stb" href="${ref}" title="رجوع إلى المنصة">↩ رجوع للمنصة</a>`;
    $("#barRight").innerHTML = plat + (window.CL_T ? `<a class="bbtn" href="teacher.html" onclick="CL.go(this.href);return false" title="العودة إلى لوحة المعلم"><img src="icons/teacher.webp" alt=""><span class="bl">لوحة المعلم</span></a><button class="bbtn bout" onclick="CL.tout()" title="تسجيل خروج المعلم"><img class="" src="icons/e/logout.webp" alt="">خروج</button>` : "") + (right || "").replace(/<a class="bbtn" href="(?:\.\/)?index\.html[^"]*"[^>]*>[\s\S]*?<\/a>/g, "");
  }
  /* ---------- بيانات الدروس ---------- */
  const UNITS = {};
  window.IMTIYAZ = { registerUnit(u) { if (window.IMZ_CLEAN && !(u = window.IMZ_CLEAN(u))) return; UNITS[u.u] = u } };
  const loading = {};
  function loadUnit(u) {
    if (UNITS[u]) return Promise.resolve(UNITS[u]);
    if (loading[u]) return loading[u];
    const cu = (C.units || []).find(x => x.u === u);
    return loading[u] = new Promise((res, rej) => { if (!cu || !cu.file) return rej(new Error("nounit")); const s = document.createElement("script"); s.src = cu.file; s.onload = () => res(UNITS[u]); s.onerror = rej; document.head.appendChild(s) });
  }
  const UCOL = { 4: "#1e40af", 5: "#6d28d9", 6: "#0f766e", 7: "#c2410c", 8: "#be185d" }, ucol = n => UCOL[+String(n).split(".")[0]] || "#334155";
  /* ارتفاع اللوح على قدر الكتابة فقط (بدل صفحة طويلة فارغة) */
  const fitH = L => { let m = 0; for (const S0 of L) for (const st of S0) for (let i = 1; i < st.p.length; i += 2) m = Math.max(m, st.p[i]); return Math.max(320, Math.round(m + 110)) };
  const lessonTitle = n => { const cu = (C.units || []).find(x => x.u === +String(n).split(".")[0]); const l = cu && cu.lessons.find(x => x[0] === n); return l ? l[1] : "" };
  async function lesson(n) { const U = await loadUnit(+String(n).split(".")[0]); return U.lessons[n] }
  /* v271: صفحات الملزمة — كل صفحة وأسئلتها مع المجموعة التي ينتمي لها كل سؤال */
  function mzPgs(L) { const R = {}; groups(L).forEach(G => G.qs.forEach(q => { const p = +q.pg || 0; (R[p] = R[p] || []).push({ id: q.id, l: q.l, gi: G.gi }) })); return Object.keys(R).map(Number).sort((a, b) => a - b).map(p => ({ pg: p, qs: R[p] })) }
  const gPages = G => { const s = [...new Set(G.qs.map(q => +q.pg).filter(Boolean))].sort((a, b) => a - b); return s.length ? (s.length > 1 ? "ص " + s[0] + "–" + s[s.length - 1] : "ص " + s[0]) : "" };
  function groups(L) { return ((L.mz && L.mz.g) || []).map((G, gi) => ({ gi, t: G.t, d: G.d, qs: G.ids.map(id => Object.assign({ id }, L.mz.q[id])).filter(q => q.q) })) }
  function ideasOf(G) { return [...new Set(G.qs.map(q => q.idea).filter(Boolean))] }
  /* أسئلة القسم: أولاً أسئلة الملزمة بترتيبها في الملزمة (core)، ثم — لمن أراد — تدريبات المنصة (extra) وتُعلَّم أنها ليست من الملزمة.
     set: { list: [أرقام أسئلة الملزمة المرسلة], mode: "e" كتابةً | "m" اختيار من متعدد } — أسئلة الواجب الاختيارية تبقى اختيارية دائماً */
  const noOpts = t => String(t || "").replace(/<div class="opts[^"]*">(?:<div>[\s\S]*?<\/div>)*<\/div>/, "");
  function pool(L, gi, set) {
    if (typeof set === "string" || set == null) set = { ex: set || null };
    const G = groups(L)[gi]; if (!G) return { M: [], E: [], core: [], extra: [] };
    const M = [], E = [], core = [], extra = [], want = Array.isArray(set.list) ? new Set(set.list) : null;
    G.qs.forEach(q => {
      const base = "mz:" + q.id, hasO = /class="opts/.test(q.q);
      const m = q.ck && q.ck.o ? { id: base + ":m", base, kind: "m", lvl: 1, q: noOpts(q.q), o: q.ck.o, s: q.s, src: "الملزمة", l: q.l } : null;
      const e = { id: base + ":e", base, kind: "e", lvl: 1, q: q.q, s: q.s, src: "الملزمة", l: q.l };
      if (m) M.push(m); E.push(e);
      if (want ? want.has(q.id) : q.id !== set.ex) core.push(m && (hasO || set.mode === "m") ? m : e);
    });
    for (const k of ideasOf(G)) {
      (L.mcq && L.mcq[k] || []).forEach((m, i) => { if (i % 4 === 2) return; const x = { id: "mcq:" + m.id, base: "mcq:" + m.id, kind: "m", lvl: m.lvl || (i < 4 ? 1 : 2), q: m.q, o: m.o, s: m.s, plat: 1 }; M.push(x); extra.push(x) });
      const I = L.ideas && L.ideas[k - 1];
      (I && I.ex || []).forEach(x => { const y = { id: "ex:" + k + ":" + x.id, base: "ex:" + k + ":" + x.id, kind: "e", lvl: x.lvl || 1, q: x.q, s: x.s, plat: 1 }; E.push(y); extra.push(y) });
    }
    extra.sort((a, b) => a.lvl - b.lvl);
    return { M, E, core, extra, G };
  }
  function rng(seed) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19 } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296 } }
  const shuf = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  function mcqView(it, seed) { // ترتيب الاختيارات ثابت لكل طالب
    const r = rng(seed + it.id), idx = shuf(it.o.map((_, i) => i), r);
    return idx.map(i => it.o[i]);
  }
  /* محرّك التدريب — حتمي ويستخدمه الطالب والمعلم: أسئلة الملزمة بترتيبها، ثم تدريبات المنصة لمن اختار الزيادة */
  function walk(p, set, seed, done, more) {
    const order = p.core.map(x => x.id), W = { order, core: order.length, rem: {}, phase: "core", cur: null, i: done.length };
    if (W.i < W.core) { W.cur = order[W.i]; return W }
    const used = new Set(done.map(d => d.id)), x = more || done.some(d => !/^mz:/.test(d.id));
    W.phase = x ? "more" : "done";
    if (x) { const nx = p.extra.find(y => !used.has(y.id)); W.cur = nx ? nx.id : null; if (!nx) W.phase = "end" }
    return W;
  }
  function photoData(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader(); fr.onerror = rej;
      fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
        const mx = 1400, k = Math.min(1, mx / Math.max(im.width, im.height)), cv = document.createElement("canvas");
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        let q = .62, d = cv.toDataURL("image/jpeg", q); while (d.length > 700000 && q > .3) { q -= .1; d = cv.toDataURL("image/jpeg", q) } res(d) }; im.src = fr.result };
      fr.readAsDataURL(file);
    });
  }

  /* =================================================================
     دخول
     ================================================================= */
  let T = null; // عميل Supabase للمعلم
  function tclient() { if (!T && window.supabase && SBC.url && SBC.key) T = window.supabase.createClient(SBC.url, SBC.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "imz-teacher-auth" } }); return T }
  async function boot() {
    const t = tclient();
    if (t && !/[?&]student/.test(location.search)) {
      try { const { data } = await t.auth.getSession(); if (data && data.session) return Teacher.start() } catch (e) {}
    }
    await B.restore();
    if (B.student && B.student.reg) return Student.start();
    /* الدخول من صفحة واحدة: صفحة دخول المنصة */
    location.replace(/[?&]teacher/.test(location.search) || location.hash === "#/login-t" ? "index.html?login=t" : "index.html");
  }
  function shell(html) { $("#bar").hidden = true; view().innerHTML = `<div class="login">${html}</div>` }
  function studentLogin(err) {
    shell(`<div class="lg-ic">✍️</div><h1>الحصة التفاعلية</h1><div class="t2">${esc(C.teacher || "")}</div>
      <div class="card lg-card"><h2>دخول الطالب</h2>
      <label>رقم الجوال<input id="sp" inputmode="tel" autocomplete="username" placeholder="مثال: 55123456"></label>
      <label>الرمز السري<input id="sk" type="password" inputmode="numeric" autocomplete="current-password" placeholder="مثال: 1234"></label>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}
      <button class="btn primary lg" id="sgo">دخول</button>
      <p class="small">تدخل بنفس رقم الجوال والرمز السري الخاصين بمنصة «الامتياز — التدريب».</p></div>
      <a class="small tlink" href="#/login-t" id="tlk">دخول المعلم</a>`);
    $("#tlk").onclick = e => { e.preventDefault(); teacherLogin() };
    $("#sgo").onclick = async () => {
      const b = $("#sgo"); b.disabled = true; b.textContent = "جارٍ الدخول…";
      try { await B.phoneLogin($("#sp").value, $("#sk").value, true); Student.start() }
      catch (e) { const m = { none: "الرقم غير مسجّل في المنصة.", wrong: "الرمز السري غير صحيح.", locked: "محاولات كثيرة، حاول بعد 15 دقيقة.", pending: "حسابك بانتظار موافقة الأستاذ.", offline: "لا يوجد اتصال بالإنترنت." }; studentLogin(m[e.message] || "تعذّر الدخول، حاول مرة أخرى.") }
    };
  }
  function teacherLogin(err) {
    shell(`<div class="lg-ic">✍️</div><h1>الحصة التفاعلية</h1><div class="t2">دخول المعلم</div>
      <div class="card lg-card"><label>البريد الإلكتروني<input id="te" type="email" autocomplete="username" dir="ltr"></label>
      <label>كلمة المرور<input id="tp" type="password" autocomplete="current-password" dir="ltr"></label>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn primary lg" id="tgo">دخول</button></div>
      <a class="small tlink" href="#" id="slk">دخول الطالب</a>`);
    $("#slk").onclick = e => { e.preventDefault(); studentLogin() };
    $("#tgo").onclick = async () => {
      const t = tclient(); if (!t) return teacherLogin("إعدادات Supabase غير موجودة.");
      $("#tgo").disabled = true;
      const { error } = await t.auth.signInWithPassword({ email: $("#te").value.replace(/\s+/g, "").toLowerCase(), password: $("#tp").value.replace(/^\s+|\s+$/g, "") });
      if (error) return teacherLogin("البريد أو كلمة المرور غير صحيحة.");
      location.hash = "#/"; Teacher.start();
    };
  }

  /* =================================================================
     المعلم
     ================================================================= */
  const Teacher = (() => {
    let classes = [], members = [], students = [], settings = { enabled: true }, ok = false;
    const S = { cls: null, n: null, L: null, G: [], g: 0, ink: null, page: 0, board: null, dirty: false, mon: false, subs: [], seenIds: {}, pollT: null };
    const db = () => tclient();
    async function loadAll() {
      const t = db();
      const [a, b, c, d] = await Promise.all([
        t.from("classes").select("*").order("sort", { ascending: true }).order("created_at", { ascending: true }),
        t.from("class_members").select("*"),
        t.from("students").select("*").order("name", { ascending: true }),
        t.from("class_settings").select("*")]);
      const e = a.error || b.error || c.error;
      if (e) throw e;
      classes = a.data || []; members = b.data || []; students = (c.data || []).filter(s => s.status === "approved"); settings = (d.data && d.data[0]) || { enabled: true };
    }
    const cname = id => (classes.find(c => c.id === id) || {}).name || "";
    /* لون ثابت لكل فصل حسب ترتيب إنشائه */
    const CPAL = ["#0f766e", "#1d4ed8", "#c2410c", "#7c3aed", "#15803d", "#be185d", "#b45309", "#4338ca"];
    const ccol = c => CPAL[((c && c.sort) || 0) % CPAL.length];
    /* غير المسجّلين = الضيوف والهدايا: زر «🙈 إخفاء غير المسجلين» في صفحة الفصل (يُحفظ على هذا الجهاز) — صفحة الإدارة تعرض الجميع دائماً */
    const isReg = s => (s.kind || "student") === "student" && !/^guest-/.test(s.phone || "");
    let HU = (() => { try { return localStorage.getItem("imz_chide") === "1" } catch (e) { return false } })();
    const memAll = id => members.filter(m => m.class_id === id).map(m => students.find(s => s.code === m.code)).filter(Boolean);
    const memOf = (id, all) => memAll(id).filter(s => all || !HU || isReg(s));
    const sname = code => (students.find(s => s.code === code) || {}).name || "طالب";
    const avI = st => st && /^p[1-9]$/.test(st.avatar || "") ? `<img class="stav" src="icons/av/${st.avatar.slice(1)}.webp" alt="">` : "";
    const avC = code => avI(students.find(s => s.code === code));
    async function start() {
      try { const { data } = await db().rpc("is_teacher"); ok = !!data } catch (e) { ok = false }
      if (!ok) { await db().auth.signOut(); return teacherLogin("هذا الحساب ليس حساب المعلم.") }
      window.CL_T = true;
      try { await loadAll() } catch (e) {
        bar("الحصة التفاعلية");
        view().innerHTML = `<div class="card"><h2>تعذّر تحميل البيانات</h2><p class="small ltr">${esc(e.message || e)}</p><p>إذا كانت أول مرة: نفّذ ملف <b>supabase_class.sql</b> في Supabase ← SQL Editor ثم أعد فتح الصفحة.</p></div>`; return;
      }
      window.addEventListener("hashchange", route); route();
    }
    /* عند الخروج من السبورة: هل انتهت الحصة؟ نعم = تُغلق عند الطلاب فوراً */
    function askEnd(cid, then) {
      const c = classes.find(x => x.id === cid);
      if (!c || c.live_mode === "idle") { then && then(); return }
      const d = document.createElement("div"); d.className = "dlg"; d.id = "enddlg";
      d.innerHTML = `<div class="dbox endq"><div class="eic">🏁</div><h3>هل انتهت حصة «${esc(c.name)}»؟</h3>
        <p class="small">إذا انتهت تُغلق الحصة على جوالات الطلاب${c.live_mode === "practice" ? " ويتوقف التدريب" : ""}، ويبقى شرحك محفوظاً لهم.</p>
        <div class="dact"><button class="btn primary big" id="eyes">نعم، أنهِ الحصة</button><button class="btn big" id="eno">لا، سأعود إليها</button></div></div>`;
      document.body.appendChild(d);
      d.querySelector("#eno").onclick = () => { d.remove(); then && then() };
      d.querySelector("#eyes").onclick = async () => { d.querySelector("#eyes").disabled = true;
        const r = await db().from("classes").update({ live_mode: "idle", live_at: new Date().toISOString() }).eq("id", cid);
        if (!r.error) { c.live_mode = "idle"; toast("انتهت الحصة ✓ — أُغلقت عند الطلاب، وشرحك محفوظ") } else toast("تعذّر إنهاء الحصة");
        d.remove(); then ? then() : route() };
    }
    /* ---------- ⚡ اختبار بداية الحصة: يختار الأستاذ الدرس وعدد الأسئلة ونوعها، ونتائج مباشرة ---------- */
    async function q0Bank(n) {
      const U = await loadUnit(+String(n).split(".")[0]), L = U.lessons[n] || {}, B0 = { px: [], mz: [], pl: [] };
      ((U.exams && U.exams.q) || []).forEach(x => { if (x.l === n && x.o && x.a != null) B0.px.push({ qid: n + "|M|px:" + x.id, q: x.q, o: x.o.map((t, i) => ({ t, ok: i === x.a })) }) });
      ((L.mz && L.mz.g) || []).forEach(G => G.ids.forEach(id => { const q = L.mz.q[id]; if (q && !q.xsrc && q.ck && q.ck.o) B0.mz.push({ qid: n + "|M|mz:" + id, q: String(q.q).replace(/<div class="opts[^"]*">(?:<div>[\s\S]*?<\/div>)*<\/div>/, ""), o: q.ck.o, l: q.l }) }));
      for (const k in (L.mcq || {})) (L.mcq[k] || []).forEach(x => { if (x.o) B0.pl.push({ qid: n + "|" + k + "|" + x.id, q: x.q, o: x.o }) });
      return B0;
    }
    const q0Shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
    async function q0Page(cid) {
      const c = classes.find(x => x.id === cid); if (!c) { location.hash = "#/"; return }
      bar("⚡ اختبار بداية الحصة — " + c.name, "#/c/" + cid);
      const bq = await db().from("class_boards").select("lesson,updated_at").eq("class_id", cid).order("updated_at", { ascending: false });
      const last = (c.live_lesson && LESSONS.includes(c.live_lesson) ? c.live_lesson : null) || ((bq.data || []).map(r => r.lesson).find(x => LESSONS.includes(x))) || LESSONS[0];
      const sv = LS.get("q0_cfg", { nm: 5, ne: 0, m: 15 });
      view().innerHTML = `<div class="card q0c"><h2>⚡ اختبار بداية الحصة</h2><p class="small">حدّد عدد الأسئلة والمدة، وتختارها المنصة عشوائياً من الدرس، وتصل لطلاب «${esc(c.name)}» فوراً، وترى النتائج مباشرة.</p>
        <label>الدرس <select id="q0n">${UNITS_C.map(cu => `<optgroup label="${esc(cu.name)}">${cu.lessons.map(l => `<option value="${l[0]}" ${l[0] === last ? "selected" : ""}>${l[0]} — ${esc(l[1])}</option>`).join("")}</optgroup>`).join("")}</select></label>
        <div class="q0t" id="q0t"></div>
        <label>المدة <input id="q0m" type="number" min="3" max="60" value="${sv.m}"> دقيقة</label>
        <p class="small" id="q0sum"></p>
        <button class="btn primary big" id="q0go">⚡ أرسل الاختبار الآن</button></div>`;
      /* v307: اختيار عشوائي — تحدّد عدد الاختياري وعدد المقالي والمدة فقط */
      let B0 = null, EB = [];
      const st = (id, lab, max, v) => `<div class="q0r ${max ? "" : "off"}"><b>${lab}</b><small>متاح ${max}</small><span class="q0s"><button data-d="-1" data-k="${id}">−</button><input id="${id}" type="number" min="0" max="${max}" value="${Math.min(v || 0, max)}"><button data-d="1" data-k="${id}">+</button></span></div>`;
      const sum = () => { const m = +($("#q0nm") || {}).value || 0, e = +($("#q0ne") || {}).value || 0, t = m + e; $("#q0sum").textContent = t ? `${t} ${t > 10 ? "سؤالاً" : t > 2 ? "أسئلة" : t === 2 ? "سؤالان" : "سؤال"}${e ? ` (منها ${e} مقالي يُصحَّح من «ينتظر تصحيحك»)` : ""} — تُختار عشوائياً من الدرس.` : "حدّد عدد الأسئلة." };
      const load = async () => { $("#q0t").innerHTML = `<p class="small">جارٍ التحميل…</p>`; const n = $("#q0n").value; B0 = await q0Bank(n);
        const U = await loadUnit(+String(n).split(".")[0]), L = U.lessons[n] || {}; EB = [];
        ((U.exams && U.exams.q) || []).forEach(x => { if (x.l === n && !x.o) EB.push({ qid: n + "|E|px:" + x.id, px: 1 }) });
        ((L.mz && L.mz.g) || []).forEach(G => G.ids.forEach(id => { const q = L.mz.q[id]; if (q && !q.xsrc && !q.hid && q.q && !(q.ck && q.ck.o)) EB.push({ qid: n + "|E|mz:" + id }) }));
        const nm = B0.px.length + B0.mz.length + B0.pl.length;
        $("#q0t").innerHTML = st("q0nm", "🔘 عدد أسئلة الاختيار من متعدد", nm, sv.nm ?? 5) + st("q0ne", "✍️ عدد الأسئلة المقالية", EB.length, sv.ne ?? 0);
        $("#q0t").querySelectorAll("button[data-k]").forEach(b => b.onclick = () => { const i = $("#" + b.dataset.k); i.value = Math.max(0, Math.min(+i.max, (+i.value || 0) + +b.dataset.d)); sum() });
        $("#q0t").querySelectorAll("input").forEach(i => i.oninput = sum); sum() };
      $("#q0n").onchange = load; await load();
      $("#q0go").onclick = async () => {
        const n = $("#q0n").value, mins = Math.max(3, Math.min(60, +$("#q0m").value || 15));
        const nm = Math.min(+$("#q0nm").value || 0, +$("#q0nm").max), ne = Math.min(+$("#q0ne").value || 0, +$("#q0ne").max);
        if (!nm && !ne) return toast("حدّد عدد الأسئلة"); LS.set("q0_cfg", { m: mins, nm, ne });
        const mc = q0Shuf(B0.px).concat(q0Shuf(B0.mz), q0Shuf(B0.pl)).slice(0, nm), es = q0Shuf(EB.filter(x => x.px)).concat(q0Shuf(EB.filter(x => !x.px))).slice(0, ne);
        const pick = q0Shuf(mc).concat(es);
        const now = new Date(), akey = {}; pick.forEach(x => { if (x.o) akey[x.qid] = x.o.map((o, i) => o.ok ? i : -1).filter(i => i >= 0) });
        const row = { class_id: cid, kind: "test", title: "⚡ اختبار بداية الحصة — الدرس " + n, lessons: [n], qids: pick.map(x => x.qid), nq: pick.length, minutes: mins, opens_at: now.toISOString(), due_at: new Date(now.getTime() + (mins + 3) * 60000).toISOString(), akey };
        $("#q0go").disabled = true;
        let r = await db().from("assignments").insert(row).select("id").single();
        if (r.error && /akey/.test(r.error.message || "")) { delete row.akey; r = await db().from("assignments").insert(row).select("id").single() }
        if (r.error || !r.data) { $("#q0go").disabled = false; return toast("تعذّر إرسال الاختبار") }
        location.hash = "#/q0r/" + r.data.id + "/" + cid;
      };
    }
    async function q0Res(aid, cid) {
      const c = classes.find(x => x.id === cid); bar("⚡ النتائج المباشرة", "#/c/" + cid);
      const ar = await db().from("assignments").select("*").eq("id", aid).single(); const a = ar.data; if (!a) { view().innerHTML = `<p class="empty">الاختبار غير موجود.</p>`; return }
      const n = a.lessons[0], B0 = await q0Bank(n), IT = {}; ["px", "mz", "pl"].forEach(k => B0[k].forEach(x => IT[x.qid] = x));
      const Q = (a.qids || []).filter(q => IT[q]), mem = memOf(cid, true), end = new Date(a.opens_at).getTime() + a.minutes * 60000;
      view().innerHTML = `<div class="card q0h"><div><b>${esc(a.title)}</b><small>${esc(c ? c.name : "")} · ${Q.length} اختياري${(a.qids || []).length > Q.length ? " + " + ((a.qids || []).length - Q.length) + " مقالي (تصحّحه من «ينتظر تصحيحك»)" : ""}</small></div><div class="q0clk" id="q0clk">--:--</div></div>
        <div class="q0k" id="q0k"></div><div id="q0b"></div>
        <div class="crow"><button class="btn danger" id="q0end">🏁 أنهِ الاختبار الآن</button><a class="btn" href="#/s/${cid}/${n}/0">✍️ ابدأ الشرح</a></div>`;
      const clk = () => { const el = $("#q0clk"); if (!el) return false; const s = Math.max(0, Math.round((end - Date.now()) / 1000)); el.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); el.classList.toggle("up", !s); return true };
      $("#q0end").onclick = async () => { if (!confirm("إنهاء الاختبار الآن؟ لن يستطيع من لم يسلّم أن يسلّم بعد ذلك.")) return; const now = new Date().toISOString(); await db().from("assignments").update({ due_at: now, minutes: Math.max(1, Math.ceil((Date.now() - new Date(a.opens_at).getTime()) / 60000)) }).eq("id", aid); a.due_at = now; toast("انتهى الاختبار ✓"); draw() };
      const draw = async () => {
        if (!$("#q0b")) return stopPoll();
        const r = await db().from("assignment_subs").select("code,started_at,submitted_at,score,answers").eq("assignment_id", aid); const S0 = r.data || [];
        const by = {}; S0.forEach(s => by[s.code] = s); const done = S0.filter(s => s.submitted_at), avg = done.length ? Math.round(done.reduce((t, s) => t + (s.score || 0), 0) / done.length) : 0;
        const qst = Q.map((q, i) => { let ok = 0, tot = 0; done.forEach(s => { const v = s.answers && s.answers[q]; if (v == null) { tot++; return } tot++; if (IT[q].o[v] && IT[q].o[v].ok) ok++ }); return { q, i, ok, tot, p: tot ? Math.round(100 * ok / tot) : null } });
        const worst = qst.filter(x => x.tot).sort((x, y) => x.p - y.p)[0];
        $("#q0k").innerHTML = `<div class="q0kp"><b>${done.length}/${mem.length}</b><small>سلّموا</small></div><div class="q0kp"><b>${S0.length - done.length}</b><small>يحلّون الآن</small></div><div class="q0kp"><b>${done.length ? avg + "%" : "—"}</b><small>المتوسط</small></div>`;
        const top = done.slice().sort((x, y) => (y.score || 0) - (x.score || 0) || String(x.submitted_at).localeCompare(String(y.submitted_at))).slice(0, 3);
        $("#q0b").innerHTML = `<h3 class="sec">📊 نسبة الإجابة الصحيحة لكل سؤال</h3><div class="q0qs">${qst.map(x => `<button class="q0q ${x.p == null ? "" : x.p < 50 ? "bad" : x.p < 75 ? "mid" : "good"}" data-i="${x.i}"><span>س${x.i + 1}</span><b>${x.p == null ? "—" : x.p + "%"}</b><i style="width:${x.p || 0}%"></i></button>`).join("")}</div>
          ${worst && worst.p < 100 ? `<div class="card q0w"><b>❗ أكثر سؤال أخطأ فيه الطلاب: س${worst.i + 1} (${worst.p}% صحيح)</b><div class="qtext">${IT[worst.q].q}</div><div class="q0o">${IT[worst.q].o.map(o => `<span class="${o.ok ? "ok" : ""}">\\(${o.t}\\)</span>`).join("")}</div></div>` : ""}
          ${top.length ? `<details class="card q0top"><summary>🏆 الأوائل (اضغط لإظهار الأسماء)</summary>${top.map((s, k) => `<div>${["🥇", "🥈", "🥉"][k]} ${esc(sname(s.code))} — ${s.score}%</div>`).join("")}</details>` : ""}
          <h3 class="sec">👥 الطلاب</h3><div class="q0st">${mem.map(st => { const s = by[st.code]; return `<div class="q0s1 ${s ? s.submitted_at ? "dn" : "go" : ""}">${avC(st.code)}<b>${esc(st.name)}</b><small>${s ? s.submitted_at ? s.score + "%" : "يحلّ…" : "لم يبدأ"}</small></div>` }).join("")}</div>`;
        $("#q0b").querySelectorAll(".q0q").forEach(b => b.onclick = () => { const it = IT[Q[+b.dataset.i]]; const d = document.createElement("div"); d.className = "q0dlg"; d.innerHTML = `<div class="card"><b>س${+b.dataset.i + 1}</b><div class="qtext">${it.q}</div><div class="q0o">${it.o.map(o => `<span class="${o.ok ? "ok" : ""}">\\(${o.t}\\)</span>`).join("")}</div><button class="btn">إغلاق</button></div>`; d.onclick = e => { if (e.target === d || e.target.tagName === "BUTTON") d.remove() }; document.body.appendChild(d); math(d) });
        math($("#q0b"));
      };
      await draw(); clk(); stopPoll(); S.pollT = setInterval(() => { if (!clk()) return stopPoll(); if (!document.hidden) draw() }, 4000); clearInterval(S._q0c); S._q0c = setInterval(() => { if (!clk()) clearInterval(S._q0c) }, 1000);
    }
    function route() {
      stopPoll(); if (S.ink && S.dirty) saveBoard(); if (FB.dirty) fbSave();
      const h = location.hash.replace(/^#\/?/, "").split("/");
      const was = S.inSess; S.inSess = h[0] === "s" ? h[1] : null;
      if (was && was !== S.inSess && !sessionStorage.getItem("cl_fb_auto")) { const e = document.getElementById("enddlg"); if (e) e.remove(); setTimeout(() => askEnd(was), 50) }
      document.body.classList.toggle("board-mode", h[0] === "s" || (h[0] === "fb" && !!h[1]));
      if (h[0] === "fbl") return fbList();
      if (h[0] === "fb") return h[1] ? fbOpen(h[1], h[2]) : fbDirect();
      if (h[0] === "hw") return hwPage(h[1], h[2]);
      if (h[0] === "q0") return q0Page(h[1]);
      if (h[0] === "q0r") return q0Res(h[1], h[2]);
      if (h[0] === "m") return manage();
      if (h[0] === "rv") return pendPage();
      if (h[0] === "c" && h[1]) { if (h[2]) { S.cpanel = h[2]; S.cpcls = h[1] } return classPage(h[1]) }
      if (h[0] === "s" && h[1]) return session(h[1], h[2], +h[3] || 0);
      if (h[0] === "v" && h[1]) return boardView(h[1], h[2], +h[3] || 0);
      home();
    }
    /* ===================== v270: واجب الملزمة للفصل ===================== */
    const HW = { n: null, pages: new Set(), cls: new Set() };
    const mzPagesOf = L => { const M = {}; Object.values((L && L.mz && L.mz.q) || {}).forEach(q => { const p = +q.pg; if (p && !q.hid) M[p] = (M[p] || 0) + 1 }); return Object.keys(M).map(Number).sort((a, b) => a - b).map(p => [p, M[p]]) };
    async function hwPage(n, cid) {
      const ML = []; for (const cu of UNITS_C) { let U = null; try { U = await loadUnit(cu.u) } catch (e) {} cu.lessons.forEach(([k, t]) => { const L = U && U.lessons[k]; if (L && L.mz && mzPagesOf(L).length) ML.push([k, t]) }) }
      if (!n || !ML.some(x => x[0] === n)) n = (ML[0] || [])[0];
      if (HW.n !== n) { HW.n = n; HW.pages = new Set() }
      if (cid) HW.cls = new Set([cid]); else if (!HW.cls.size && classes.length === 1) HW.cls = new Set([classes[0].id]);
      bar("📌 واجب الملزمة", cid ? "#/c/" + cid : () => { if (history.length > 1) history.back(); else location.hash = "#/" });
      const L = n ? await lesson(n) : null, PG = mzPagesOf(L); HW.L = L;
      view().innerHTML = `<div class="hero sm"><h1>📌 واجب واختبار الملزمة</h1><p>اختر الدرس والصفحات: أرسلها واجباً يظهر داخل بطاقة الملزمة، أو اختباراً سريعاً من أسئلتها.</p></div>
        <div class="card hwf">
          <label class="hwl">الدرس</label><select id="hwn" onchange="location.hash='#/hw/'+this.value">${ML.map(([k, t]) => `<option value="${k}" ${k === n ? "selected" : ""}>${k} — ${esc(t)}</option>`).join("")}</select>
          <label class="hwl">الصفحات <small>(اختر صفحة أو أكثر)</small></label>
          <div class="hwpg">${PG.map(([p, c]) => `<button class="hwp ${HW.pages.has(p) ? "on" : ""}" onclick="CL.hwPg(${p})"><b>ص ${p}</b><small>${c} ${c > 10 ? "سؤالاً" : c > 2 ? "أسئلة" : "سؤال"}</small></button>`).join("")}</div>
          <label class="hwl">الفصل</label>
          <div class="hwcl">${classes.map(c => `<label class="fbcl"><input type="checkbox" ${HW.cls.has(c.id) ? "checked" : ""} onchange="CL.hwCls('${c.id}',this.checked)"> ${esc(c.name)} <small>(${memOf(c.id).length})</small></label>`).join("") || `<p class="small">لا توجد فصول.</p>`}</div>
          <label class="hwl">ملاحظة للطلاب <small>(اختياري)</small></label><input id="hwnote" maxlength="300" placeholder="مثل: حلّوا في الملزمة ثم تحقّقوا هنا قبل حصة الأحد">
          <button class="btn primary big" style="margin-top:12px;width:100%" onclick="CL.hwSave()">📌 أرسل الواجب</button>
          <div class="hwqz"><b>⚡ اختبار سريع على الصفحات نفسها</b><small>يتكوّن من أسئلة الاختيار من متعدد لأسئلة الصفحات المختارة، ويصل للطلاب في «اختباراتي»، ونتيجته في صفحة الاختبارات.</small>
            <div class="hwqr"><label>المدة <input id="hwqm" type="number" min="5" max="60" value="10"> دقيقة</label><label>متاح لمدة <input id="hwqd" type="number" min="1" max="14" value="2"> يوم</label><button class="btn big" onclick="CL.hwQuiz()">⚡ أرسل الاختبار السريع</button></div></div></div>
        <h3 class="sec">📋 الواجبات المرسلة</h3><div id="hwlist" class="small">جارٍ التحميل…</div>`;
      hwList();
    }
    async function hwList() {
      const r = await db().from("class_homework").select("*").order("created_at", { ascending: false }).limit(40); const el = $("#hwlist"); if (!el) return;
      if (r.error) { el.innerHTML = `<div class="card"><p>لتفعيل واجب الملزمة نفّذ ملف <b>supabase_v270.sql</b> في Supabase أولاً.</p></div>`; return }
      const R = r.data || []; if (!R.length) { el.innerHTML = `<p class="small">لم ترسل واجبات بعد.</p>`; return }
      el.innerHTML = R.map(x => { const c = classes.find(k => k.id === x.class_id);
        return `<div class="card hwrow" id="hwr${x.id}"><div class="hwrh"><span><b>${esc(c ? c.name : "فصل")} · الدرس ${esc(x.lesson)}</b><span>📌 ${(x.pages || []).length > 1 ? "الصفحات" : "صفحة"} ${(x.pages || []).join("، ")}</span><small>${fmtT(x.created_at)}${x.note ? " · " + esc(x.note) : ""}</small></span>
          <span class="hwra"><button class="btn sm" onclick="CL.hwStat(${x.id})">📊 من أنجز؟</button><button class="btn sm danger" onclick="CL.hwDel(${x.id})">حذف</button></span></div><div class="hwst" id="hws${x.id}"></div></div>` }).join("");
      HW.rows = R;
    }
    async function hwStat(id) {
      const x = (HW.rows || []).find(k => k.id === id), el = $("#hws" + id); if (!x || !el) return; if (el.innerHTML) { el.innerHTML = ""; return }
      el.innerHTML = `<p class="small">جارٍ الحساب…</p>`;
      const L = await lesson(x.lesson), pages = (x.pages || []).map(Number), ids = Object.keys((L && L.mz && L.mz.q) || {}).filter(k => pages.includes(+L.mz.q[k].pg) && !L.mz.q[k].hid);
      const M = memOf(x.class_id); if (!M.length) { el.innerHTML = `<p class="small">لا يوجد طلاب في هذا الفصل.</p>`; return }
      const r = await db().from("student_progress").select("code,json").in("code", M.map(s => s.code)); const PJ = {}; (r.data || []).forEach(k => { let j = k.json; if (typeof j === "string") try { j = JSON.parse(j) } catch (e) { j = null } PJ[k.code] = j });
      const rows = M.map(s => { const a = (PJ[s.code] && PJ[s.code].att) || {}; let ok = 0, wr = 0; ids.forEach(q => { const t = a[x.lesson + "|m|" + q]; if (t && t.r === 1) ok++; else if (t && t.r === 0) wr++ }); return { s, ok, wr } }).sort((a, b) => b.ok - a.ok);
      const done = rows.filter(k => k.ok >= ids.length).length;
      el.innerHTML = `<p class="hwsum">✅ أنجزه كاملاً <b>${done}</b> من ${rows.length} · عدد أسئلة الواجب ${ids.length}</p><div class="hwtb">${rows.map(k => `<div class="hwst1 ${k.ok >= ids.length ? "ok" : k.ok ? "mid" : "no"}"><b>${esc(k.s.name)}</b><span>${k.ok}/${ids.length}${k.wr ? ` · <i>${k.wr} خطأ</i>` : ""}</span></div>`).join("")}</div>`;
    }
    /* ===================== «سبوراتي»: سبورة حرة للمعلم (v269) ===================== */
    const FBG = [["grid", "▦ مربعات"], ["lines", "☰ أسطر"], ["plain", "▢ فارغة"], ["axes", "📈 مستوى إحداثي"], ["numline", "↔ خط الأعداد"], ["unit", "◯ دائرة الوحدة"]];
    const FB = { id: null, row: null, page: 0, cid: null, bc: false, dirty: false, ink: null, inCls: [] };
    const fbDate = d => { try { return new Date(d).toLocaleDateString("ar-QA", { day: "numeric", month: "short" }) + " · " + new Date(d).toLocaleTimeString("ar-QA", { hour: "numeric", minute: "2-digit" }) } catch (e) { return "" } };
    let PREVH = null; addEventListener("hashchange", e => { try { PREVH = new URL(e.oldURL).hash || "#/" } catch (x) {} });
    const fbOrig = () => sessionStorage.getItem("cl_fb_orig") || "#/";
    async function fbDirect() {
      sessionStorage.setItem("cl_fb_orig", PREVH && !/^#\/fb/.test(PREVH) ? PREVH : (/teacher\.html/.test(document.referrer) ? "teacher.html" : "#/")); /* «سبوراتي»: افتح آخر سبورة مباشرة، أو أنشئ أول سبورة */
      bar("🧑‍🏫 سبوراتي", "#/"); view().innerHTML = `<p class="empty">جارٍ فتح السبورة…</p>`;
      const r = await db().from("teacher_boards").select("id").order("updated_at", { ascending: false }).limit(1);
      if (r.error) return fbList();
      if (r.data && r.data[0]) { location.replace("#/fb/" + r.data[0].id); return }
      const nid = await fbCreate(null); if (nid) location.replace("#/fb/" + nid); else fbList();
    }
    async function fbList() {
      bar("🧑‍🏫 سبوراتي", fbOrig()); view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
      const r = await db().from("teacher_boards").select("id,title,updated_at,pages").order("updated_at", { ascending: false });
      if (r.error) { view().innerHTML = `<div class="card center"><h2>تعذّر فتح «سبوراتي»</h2><p>نفّذ ملف SQL الخاص بالتحديث v269 في Supabase أولاً.</p><p class="small" dir="ltr">${esc(r.error.message)}</p></div>`; return }
      const L = r.data || [];
      view().innerHTML = `<div class="hero"><h1>🧑‍🏫 سبوراتي</h1><p>سبورة فارغة تشرح فيها ما تريد: للتحضير، أو للتسجيل، ثم تُظهرها لطلاب فصل في «شاهد الشرح».</p></div>
        <div class="fbtop"><button class="btn primary big" onclick="CL.fbNew()">＋ سبورة جديدة</button></div>
        ${L.length ? `<div class="fbgrid">${L.map(b => `<div class="card fbcard"><a href="#/fb/${b.id}"><b>${esc(b.title)}</b><small>${(b.pages || []).length} ${(b.pages || []).length === 1 ? "صفحة" : "صفحات"} · ${fbDate(b.updated_at)}</small></a>
          <button class="btn sm ghost" onclick="CL.fbDel(${b.id})" title="حذف السبورة">🗑</button></div>`).join("")}</div>` : `<div class="card center"><p>لا توجد سبورات بعد. اضغط «＋ سبورة جديدة».</p></div>`}`;
    }
    async function fbCreate(cid) {
      const t = "سبورة " + fbDate(new Date());
      const r = await db().from("teacher_boards").insert({ title: t, pages: [{ h: 1300, s: [], bg: "grid" }] }).select("id").single();
      if (r.error) { toast("تعذّر إنشاء السبورة — نفّذ ملف SQL الخاص بالتحديث v269"); return null }
      return r.data.id;
    }
    async function fbOpen(id, cid) {
      if (id === "new") { const nid = await fbCreate(cid); if (!nid) { location.hash = "#/fbl"; return } location.replace("#/fb/" + nid + (cid ? "/" + cid : "")); return }
      const r = await db().from("teacher_boards").select("*").eq("id", +id).single();
      if (r.error || !r.data) { toast("لم أجد هذه السبورة"); location.hash = "#/fbl"; return }
      Object.assign(FB, { id: +id, row: r.data, page: 0, cid: cid || null, dirty: false, inCls: [] });
      if (!FB.row.pages || !FB.row.pages.length) FB.row.pages = [{ h: 1300, s: [], bg: "grid" }];
      const c = cid && classes.find(x => x.id === cid);
      FB.bc = false; /* أُلغي البث المباشر */
      const q = await db().from("class_boards").select("class_id").eq("lesson", "free").eq("g", FB.id); FB.inCls = (q.data || []).map(x => x.class_id);
      if (cid && sessionStorage.getItem("cl_fb_auto") === String(FB.id)) { sessionStorage.removeItem("cl_fb_auto"); await fbBroadcast(true, true) }
      fbDraw();
    }
    function fbDraw() {
      const pgs = FB.row.pages, c = FB.cid && classes.find(x => x.id === FB.cid), back = sessionStorage.getItem("cl_fb_back");
      bar("🧑‍🏫 " + FB.row.title, FB.cid && back ? back : fbOrig(), `<span class="savest" id="savest"></span>`);
      view().innerHTML = `<div class="sess fbsess"><section class="smain">
        <div class="stop" id="stop">
          <div class="stop1"><input id="fbt" class="fbt" value="${esc(FB.row.title)}" aria-label="اسم السبورة" onchange="CL.fbTitle(this.value)"><span class="ssp"></span>
            ${c ? `<button class="btn sm ${FB.inCls.includes(c.id) ? "on" : ""}" id="fbbc" onclick="CL.fbBc()">${FB.inCls.includes(c.id) ? "✓ ظاهرة لطلاب " + esc(c.name) : "📤 أظهرها لطلاب " + esc(c.name)}</button>` : ""}
            <button class="btn sm" onclick="CL.fbPdf()" title="تصدير PDF">📄<span class="lbl"> PDF</span></button>
            <button class="btn sm" onclick="CL.fs()" title="ملء الشاشة للكتابة" aria-label="ملء الشاشة">⛶</button><button class="btn sm" onclick="CL.fbMore()" title="المزيد" aria-label="المزيد">⋯</button></div>
          <div class="stop2"><div id="tb"></div><select id="fbbg" class="fbbg" onchange="CL.fbBg(this.value)" aria-label="خلفية الصفحة">${FBG.map(([k, t]) => `<option value="${k}" ${(pgs[FB.page].bg || "grid") === k ? "selected" : ""}>${t}</option>`).join("")}</select>
            <div class="pgnav">${pgs.map((_, i) => `<button class="pg ${i === FB.page ? "on" : ""}" onclick="CL.fbPage(${i})">${i + 1}</button>`).join("")}<button class="pg del" onclick="CL.fbPdel()" title="حذف الصفحة المفتوحة">🗑</button></div><span class="tnav"><button class="tnb" onclick="window.scrollTo({top:0,behavior:'smooth'})" title="ارجع لأعلى السبورة" aria-label="لأعلى">⤒</button><button class="tnb" onclick="CL.bot(1)" title="انزل إلى آخر ما كتبته" aria-label="لآخر الكتابة">⤓</button></span></div>
          <div class="mmenu" id="mmenu" hidden><div class="mobx"><label>اسم السبورة<input class="fbt" value="${esc(FB.row.title)}" onchange="CL.fbTitle(this.value)"></label><label>خلفية الصفحة<select class="fbbg" onchange="CL.fbBg(this.value)">${FBG.map(([k, t]) => `<option value="${k}" ${(pgs[FB.page].bg || "grid") === k ? "selected" : ""}>${t}</option>`).join("")}</select></label><div class="crow"><button class="btn sm" onclick="CL.fbPdel()">🗑 حذف الصفحة ${FB.page + 1}</button><button class="btn sm" onclick="CL.fbPdf()">📄 تصدير PDF</button></div></div><div class="crow" style="margin-bottom:8px"><button class="btn sm" onclick="CL.fbNew()">＋ سبورة جديدة</button><a class="btn sm" href="#/fbl">📂 كل سبوراتي</a></div><div class="qmh">أظهر هذه السبورة للطلاب في «شاهد الشرح»:</div>${classes.map(x => `<label class="fbcl"><input type="checkbox" ${FB.inCls.includes(x.id) ? "checked" : ""} onchange="CL.fbShare('${x.id}',this.checked)"> ${esc(x.name)}</label>`).join("") || `<p class="small">لا توجد فصول.</p>`}
            ${back && FB.cid ? `<button class="btn" onclick="location.hash=sessionStorage.getItem('cl_fb_back')">⬅ رجوع للدرس</button>` : ""}</div>
        </div>
        <div id="board" class="board"></div>
      </section></div>`;
      document.body.classList.add("sess-on", "board-mode"); fixBarH();
      const pg = pgs[FB.page];
      FB.ink = new Ink($("#board"), { h: pg.h, bg: pg.bg || "grid", color: "#1d4ed8", onchange: I => { FB.row.pages[FB.page] = Object.assign(I.data(), { bg: I.bg }); fbDirty() } });
      FB.ink.load(pg.s, pg.h);
      Ink.toolbar(FB.ink, $("#tb"), { bg: false, pro: true });
    }
    function fbDirty() { FB.dirty = true; const el = $("#savest"); if (el) el.textContent = "…"; clearTimeout(FB._sv); FB._sv = setTimeout(fbSave, FB.bc ? 1200 : 2500) }
    async function fbSave() {
      if (!FB.row || !FB.dirty) return; FB.dirty = false; const now = new Date().toISOString();
      const r = await db().from("teacher_boards").update({ title: FB.row.title, pages: FB.row.pages, updated_at: now }).eq("id", FB.id);
      const cl = new Set(FB.inCls.concat(FB.bc && FB.cid ? [FB.cid] : []));
      for (const cid of cl) await db().from("class_boards").upsert({ class_id: cid, lesson: "free", g: FB.id, qid: FB.row.title, pages: FB.row.pages, cur: FB.page, updated_at: now }, { onConflict: "class_id,lesson,g" });
      const el = $("#savest"); if (el) el.textContent = r.error ? "⚠ لم يُحفظ" : "✓ محفوظ";
      if (r.error) { FB.dirty = true; clearTimeout(FB._sv); FB._sv = setTimeout(fbSave, 8000) }
    }
    async function fbBroadcast(on, quiet) {
      const c = FB.cid && classes.find(x => x.id === FB.cid); if (!c) return;
      S.cls = FB.cid;
      if (on) { if (!FB.inCls.includes(FB.cid)) FB.inCls.push(FB.cid); FB.dirty = true; await fbSave(); if (!quiet) toast("✓ تظهر لطلاب " + c.name + " في «شاهد الشرح»") }
      else { FB.inCls = FB.inCls.filter(x => x !== FB.cid); await db().from("class_boards").delete().eq("class_id", FB.cid).eq("lesson", "free").eq("g", FB.id); toast("أخفيتها عن طلاب " + c.name + " — السبورة محفوظة عندك") }
    }
    function home() {
      bar("الحصة التفاعلية — المعلم", "", `<a class="bbtn" href="index.html?teacher=1" onclick="CL.go(this.href);return false" title="المنصة">📚 المنصة</a>`);
      view().innerHTML = `<a class="card fbhome" href="#/fb"><b>🧑‍🏫 سبوراتي</b><small>سبورة فارغة تشرح فيها ما تريد</small></a><div class="hero"><h1>✍️ الحصة التفاعلية</h1><p>اختر الفصل لتبدأ الحصة: اشرح بالقلم، وأرسل التدريب، وتابع حلول الطلاب وصحّحها.</p></div>
        <div class="cards">${classes.map(c => { const n = memOf(c.id).length, live = c.live_mode !== "idle" && c.live_lesson;
          return `<a class="ccard ccol" style="--cc:${ccol(c)}" href="#/c/${c.id}"><b>${esc(c.name)}</b><small>${n} طالباً</small>${live ? `<span class="live">● حصة جارية — ${c.live_lesson === "free" ? "سبورة حرة" : "الدرس " + esc(c.live_lesson)}</span>` : c.live_lesson ? `<span class="small">آخر حصة: الدرس ${esc(c.live_lesson)}</span>` : ""}</a>` }).join("")}
          <a class="ccard add rvt" href="#/rv"><b>✍️ ينتظر تصحيحك <span class="nb" id="pendn"></span></b><small>كل حلول الطلاب المقالية التي لم تُصحَّح بعد</small></a>
          <a class="ccard add" href="#/m"><b>⚙️ إدارة الفصول والطلاب</b><small>إنشاء الفصول وتوزيع الطلاب</small></a></div>
        ${!classes.length ? `<p class="empty">لا توجد فصول بعد. ابدأ من «إدارة الفصول والطلاب».</p>` : ""}`;
      pendLoad().then(L => { const e = $("#pendn"); if (e && L.length) e.textContent = L.length });
    }
    /* ---------- ينتظر تصحيحك: كل الحلول المقالية غير المصحَّحة من كل الفصول والدروس ---------- */
    async function pendLoad() {
      const r = await db().from("class_subs").select("id,class_id,code,lesson,g,qid,kind,self_ok,created_at,reviewed_at").eq("kind", "e").is("reviewed_at", null).order("created_at", { ascending: true });
      if (r.error) return []; const ok = new Set(members.map(m => m.code));
      return (r.data || []).filter(x => ok.has(x.code) && (!HU || isReg(students.find(st => st.code === x.code) || {})));
    }
    async function pendPage() {
      bar("✍️ ينتظر تصحيحك", "#/"); view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
      const L = await pendLoad(); S.rvq = L.map(x => x.id); S.subs = [];
      if (!L.length) { view().innerHTML = `<div class="card center"><p>🎉 لا توجد حلول تنتظر التصحيح.</p></div>`; return }
      const by = {}; L.forEach(x => (by[x.class_id] = by[x.class_id] || []).push(x));
      view().innerHTML = `<div class="card"><div class="trow"><h2 style="margin:0">✍️ ${L.length} ${L.length === 1 ? "حل ينتظر" : L.length < 11 ? "حلول تنتظر" : "حلاً ينتظر"} تصحيحك</h2><span class="tsp"></span><button class="btn primary" onclick="CL.rvq(0)">ابدأ التصحيح من الأقدم ←</button></div>
        <p class="small">الأقدم أولاً. بعد حفظ كل تصحيح ينتقل «التالي» إلى الحل الذي بعده.</p></div>` +
        `<div id="dlg" class="dlg" hidden></div>` + Object.entries(by).map(([cid, A]) => `<div class="card"><h3 style="margin:0 0 8px;color:${ccol(classes.find(c => c.id === cid))}">${esc(cname(cid) || "فصل")} <small>(${A.length})</small></h3><div class="qlist">${A.map(x => `<button class="qi" onclick="CL.rvq(${S.rvq.indexOf(x.id)})"><b>${avC(x.code)}${esc(sname(x.code))}</b><span>الدرس ${esc(x.lesson)} · ${fmtT(x.created_at)}</span><small>${x.self_ok === true ? "قيّم حله: صحيح" : x.self_ok === false ? "قيّم حله: خطأ" : ""}</small></button>`).join("")}</div></div>`).join("");
    }
    /* ---------- إدارة الفصول والطلاب ---------- */
    let mf = "all", mq = "", openCls = null;
    const kIc = st => st.kind === "gift" ? '<img class="emi" src="icons/e/gift.webp" alt=""> ' : st.kind === "guest" || /^guest-/.test(st.phone || "") ? '<img class="emi" src="icons/e/guest.webp" alt=""> ' : "🎓 ";
    async function setCls(codes, cid) {
      const t = db(); let bad = 0;
      for (const code of codes) { const r = cid ? await t.from("class_members").upsert({ code, class_id: cid }, { onConflict: "code" }) : await t.from("class_members").delete().eq("code", code);
        if (r.error) { bad++; continue } members = members.filter(m => m.code !== code); if (cid) members.push({ code, class_id: cid }) }
      if (bad) toast("تعذّر حفظ " + bad + " طالب"); return !bad;
    }
    function pickDlg(cid) {
      const d = document.createElement("div"); d.className = "dlg"; d.id = "pdlg";
      const rows = students.filter(st => (members.find(m => m.code === st.code) || {}).class_id !== cid).sort((a, b) => { const fa = members.some(m => m.code === a.code), fb = members.some(m => m.code === b.code); return fa - fb || a.name.localeCompare(b.name, "ar") });
      d.innerHTML = `<div class="dbox"><h3>＋ أضف طلاباً إلى «${esc(cname(cid))}»</h3><input id="pq" class="pq" placeholder="ابحث بالاسم">
        <div class="plist">${rows.map(st => { const m = members.find(x => x.code === st.code); return `<label class="pi" data-n="${esc(st.name)}"><input type="checkbox" value="${st.code}"><span>${kIc(st)}${esc(st.name)}</span><small>${m ? "في: " + esc(cname(m.class_id)) : "بلا فصل"}</small></label>` }).join("") || `<p class="empty">كل الطلاب في هذا الفصل.</p>`}</div>
        <div class="dact"><button class="btn primary big" id="pgo">أضف المحددين</button><button class="btn" id="px">إلغاء</button></div></div>`;
      document.body.appendChild(d);
      d.querySelector("#px").onclick = () => d.remove();
      d.querySelector("#pq").oninput = e => { const q = e.target.value.trim(); d.querySelectorAll(".pi").forEach(x => x.hidden = q && !x.dataset.n.includes(q)) };
      d.querySelector("#pgo").onclick = async () => { const C2 = [...d.querySelectorAll(".pi input:checked")].map(x => x.value); if (!C2.length) return toast("حدد طالباً واحداً على الأقل");
        d.querySelector("#pgo").disabled = true; await setCls(C2, cid); d.remove(); openCls = cid; manage(); toast("أُضيف " + C2.length + " إلى " + cname(cid)) };
    }
    function manage() {
      bar("إدارة الفصول والطلاب", "#/");
      const noCls = students.filter(s => !members.find(m => m.code === s.code));
      const list = students.filter(s => (mf === "all" || (mf === "none" ? !members.find(m => m.code === s.code) : (members.find(m => m.code === s.code) || {}).class_id === mf)) && (!mq || s.name.includes(mq) || String(s.phone).includes(mq)));
      view().innerHTML = `<div class="card"><h2>الفصول</h2>
        <div class="clist">${classes.map(c => { const M = memOf(c.id, true).sort((a, b) => a.name.localeCompare(b.name, "ar")), op = openCls === c.id;
          return `<div class="ccls ${op ? "op" : ""}" style="--cc:${ccol(c)}"><div class="crow"><input value="${esc(c.name)}" data-id="${c.id}" class="cin" aria-label="اسم الفصل">
            <button class="btn sm" onclick="CL.crename('${c.id}')">حفظ الاسم</button><button class="btn sm danger" onclick="CL.cdel('${c.id}')">حذف الفصل</button></div>
            <div class="crow"><button class="btn sm ${op ? "primary" : ""}" onclick="CL.copen('${c.id}')">👥 طلاب الفصل (${M.length}) ${op ? "▲" : "▼"}</button><button class="btn sm primary" onclick="CL.cpick('${c.id}')">＋ أضف طلاباً</button></div>
            ${op ? `<div class="cmem">${M.length ? M.map(st => `<div class="cm"><span>${avI(st) || kIc(st)}${esc(st.name)}</span>${isReg(st) ? "" : `<button class="btn sm primary" onclick="CL.tostu('${st.code}')">🎓 حوّله لطالب</button>`}<button class="btn sm" title="إخراج من الفصل" onclick="CL.cout('${st.code}')">✕ إخراج</button></div>`).join("") : `<p class="small">لا يوجد طلاب في هذا الفصل بعد. اضغط «＋ أضف طلاباً».</p>`}</div>` : ""}</div>` }).join("") || `<p class="empty">لا توجد فصول. اكتب اسم الفصل في الأسفل واضغط «＋ أنشئ فصلاً».</p>`}</div>
        <div class="crow add"><input id="ncn" placeholder="اسم الفصل أو المجموعة، مثال: 12 علمي 1"><button class="btn primary" onclick="CL.cadd()">＋ أنشئ فصلاً</button></div></div>
        <div class="card"><h2>الطلاب <small>(${students.length})</small></h2>
        <div class="filt"><select id="mf">${[["all", "كل الطلاب"], ["none", `بلا فصل (${noCls.length})`]].concat(classes.map(c => [c.id, c.name])).map(([v, t]) => `<option value="${v}" ${mf === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>
          <input id="mq" placeholder="ابحث بالاسم أو الرقم" value="${esc(mq)}"></div>
        <div class="stbl">${list.map(s => { const m = members.find(x => x.code === s.code);
          return `<div class="srow"><div class="sn"><b>${kIc(s)}${esc(s.name)}</b><small class="ltr">${/^guest-/.test(s.phone || "") ? "ضيف" : esc(s.phone)}</small></div>
            <select data-code="${s.code}" class="ssel"><option value="">— بلا فصل —</option>${classes.map(c => `<option value="${c.id}" ${m && m.class_id === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
            ${isReg(s) ? "" : `<button class="btn sm primary" title="يبقى تدريبه ونتائجه" onclick="CL.tostu('${s.code}')">🎓 حوّله لطالب</button>`}<button class="btn sm danger" title="حذف الطالب نهائياً من المنصة" onclick="CL.sdel('${s.code}')">🗑</button></div>` }).join("") || `<p class="empty">لا يوجد طلاب.</p>`}</div>
        <p class="small">• تغيير القائمة بجانب الطالب ينقله إلى الفصل فوراً. «بلا فصل» تُخرجه من الفصل ويبقى حسابه.<br>• 🗑 يحذف الطالب نهائياً من المنصة كلها (حسابه وتقدمه في الحصة التفاعلية).<br>• قبول الطلاب الجدد يتم من صفحة المعلم في منصة التدريب كالعادة.</p></div>`;
      $("#mf").onchange = e => { mf = e.target.value; manage() };
      $("#mq").oninput = e => { mq = e.target.value.trim(); clearTimeout(manage._q); manage._q = setTimeout(() => { manage(); const i = $("#mq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length) }, 350) };
      view().querySelectorAll(".ssel").forEach(sel => sel.onchange = async () => {
        const code = sel.dataset.code, cid = sel.value, t = db();
        const r = cid ? await t.from("class_members").upsert({ code, class_id: cid }, { onConflict: "code" }) : await t.from("class_members").delete().eq("code", code);
        if (r.error) return toast("تعذّر الحفظ: " + r.error.message);
        members = members.filter(m => m.code !== code); if (cid) members.push({ code, class_id: cid });
        toast(cid ? "نُقل إلى " + cname(cid) : "أُخرج من الفصل"); manage();
      });
    }
    /* اختبارات وواجبات هذا الفصل — بطاقات متجاورة، والضغط يفتح التفاصيل كاملة في لوحة المعلم */
    async function casg(cid, mem) {
      const el = $("#casg"); if (!el) return;
      const r = await db().from("assignments").select("id,title,kind,lessons,opens_at,due_at,class_id,created_at").order("created_at", { ascending: false });
      if (r.error) { el.innerHTML = ""; return }
      const A = (r.data || []).filter(a => a.class_id === cid); /* اختبارات هذا الفصل فقط */
      if (!A.length) { el.innerHTML = `<p class="empty">لا توجد اختبارات أو واجبات لهذا الفصل بعد.</p>`; cstu([], [], mem); return }
      const ids = A.map(a => a.id), codes = new Set(mem.map(m => m.code));
      const sq = await db().from("assignment_subs").select("assignment_id,code,submitted_at,pending,score,attempt").in("assignment_id", ids);
      const SB = (sq.data || []).filter(x => codes.has(x.code)), now = Date.now();
      const stt = a => { const o = new Date(a.opens_at || a.created_at).getTime(), d = new Date(a.due_at).getTime(); return now < o ? ["wait", "قادم"] : now <= d ? ["open", "مفتوح الآن"] : ["end", "انتهى"] };
      const left = a => { const h = (new Date(a.due_at).getTime() - now) / 36e5; return h < 1 ? "أقل من ساعة" : h < 24 ? Math.round(h) + " ساعة" : Math.round(h / 24) + " يوم" };
      const fmt = t => { try { return new Date(t).toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long" }) } catch (e) { return "" } };
      el.innerHTML = `<div class="agrid2">${A.map(a => { const [k, lb] = stt(a), sub = SB.filter(x => x.assignment_id === a.id && x.submitted_at), done = new Set(sub.map(x => x.code)).size, pend = sub.filter(x => x.pending).length, pc = mem.length ? Math.round(100 * done / mem.length) : 0;
        return `<a class="ca ${k}" href="teacher.html#w/a/${a.id}"><span class="cak">${a.kind === "test" ? "<img class='emi' src='icons/u/fin.webp' alt=''> اختبار" : "<img class='emi' src='icons/e/explain.webp' alt=''> واجب"}</span><span class="cas ${k}">${lb}${k === "open" ? " · يتبقى " + left(a) : ""}</span>
          <b>${esc(a.title || "")}</b><small>ينتهي ${fmt(a.due_at)}</small>
          <span class="cabar"><i style="width:${pc}%"></i></span><small>سلّم <b>${done}</b> من ${mem.length}${pend ? ` · <span class="capd"><img class='emi' src='icons/e/solve.webp' alt=''> ${pend} ينتظر تصحيحك</span>` : ""}</small><span class="cact">${pend ? `<span class="btn sm primary cagr" data-g="${a.id}"><img class='emi' src='icons/e/solve.webp' alt=''> صحّح (${pend})</span>` : ""}<span class="cago">افتح التفاصيل ‹</span></span></a>` }).join("")}</div>`;
      el.querySelectorAll(".cagr").forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); location.href = "teacher.html#g/" + b.dataset.g });
      const tp = SB.filter(x => x.pending && x.submitted_at).length, ic = document.querySelector('#cico [data-ct="mem"]'); if (ic && tp && !ic.querySelector(".cbdg")) ic.insertAdjacentHTML("beforeend", `<i class="cbdg">${tp}</i>`);
      { const e = $("#cspend"); if (e && tp) { e.hidden = false; e.textContent = tp } }
      cstu(A, SB, mem);
    }
    /* جدول طلاب الفصل: آخر الاختبارات والمتوسط */
    function cstu(A, SB, mem) {
      const el = $("#cstu"); if (!el || !mem.length) return; const now = Date.now();
      const AA = A.filter(a => new Date(a.opens_at || a.created_at).getTime() <= now).slice(0, 6).reverse();
      const cl = v => v >= 80 ? "g" : v >= 55 ? "y" : "r";
      el.innerHTML = `<div style="overflow-x:auto"><table class="cstbl"><thead><tr><th>الطالب</th><th>آخر الاختبارات والواجبات</th><th>المتوسط</th></tr></thead><tbody>${mem.slice().sort((a, b) => a.name.localeCompare(b.name, "ar")).map(st => {
          const cells = AA.map(a => { const x = SB.filter(y => y.assignment_id === a.id && y.code === st.code && y.submitted_at).sort((p, q) => (q.attempt || 0) - (p.attempt || 0))[0], over = new Date(a.due_at).getTime() < now;
            const t = esc(a.title); return x ? (x.pending ? `<i class="sq p" title="${t}: ينتظر تصحيحك">✍</i>` : `<i class="sq ${cl(x.score)}" title="${t}: ${x.score}%">${x.score}</i>`) : over ? `<i class="sq x" title="${t}: لم يسلّم">✗</i>` : `<i class="sq o" title="${t}: مفتوح"></i>` });
          const sc = AA.map(a => SB.filter(y => y.assignment_id === a.id && y.code === st.code && y.submitted_at && !y.pending && y.score != null)[0]).filter(Boolean).map(x => x.score), avg = sc.length ? Math.round(sc.reduce((t, v) => t + v, 0) / sc.length) : null;
          return `<tr><td>${avI(st) || kIc(st)}<b>${esc(st.name)}</b></td><td><span class="sqs">${cells.join("") || `<span class="small">لا يوجد</span>`}</span></td><td>${avg != null ? `<b class="sq2 ${cl(avg)}">${avg}%</b>` : "—"}</td></tr>` }).join("")}</tbody></table></div>`;
    }
    /* ---------- صفحة الفصل ---------- */
    async function classPage(cid) {
      const c = classes.find(x => x.id === cid); if (!c) { location.hash = "#/"; return }
      bar(c.name, "#/");
      const mem = memOf(cid);
      const bq = await db().from("class_boards").select("class_id,lesson,g,qid,video,updated_at").eq("class_id", cid).order("updated_at", { ascending: false });
      const BR = bq.data || [], DONE = new Set(BR.map(r => r.lesson)), cur = c.live_lesson && LESSONS.includes(c.live_lesson) ? c.live_lesson : null;
      const IP = { go: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>', brd: '<path d="M3 5.5c2.8-1.2 5.8-1.2 9 1 3.2-2.2 6.2-2.2 9-1V19c-2.8-1.2-5.8-1.2-9 1-3.2-2.2-6.2-2.2-9-1z"/><path d="M12 6.5V20"/>',
        mem: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2"/><circle cx="17" cy="9" r="2.5"/><path d="M15.8 14.3c2.6.1 4.6 1.7 5.2 4.7"/>',
        asg: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.8h6V4"/><path d="M8.5 12.5l2.2 2.2 4.8-5"/>', msg: '<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9.5a3.5 3.5 0 0 1 0 5"/><path d="M19 7a7 7 0 0 1 0 10"/>' };
      const IC = { go: ["#3b82f6", "#1d4ed8"], brd: ["#a855f7", "#6d28d9"], mem: ["#f59e0b", "#c2410c"], asg: ["#22c55e", "#15803d"], msg: ["#14b8a6", "#0f766e"] };
      const gi = k => `<span class="gic" style="--a:${IC[k][0]};--b:${IC[k][1]}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IP[k]}</svg></span>`;
      const T5 = [["brd", "الشروحات", BR.length ? BR.length + " محفوظ" : "لا يوجد بعد"], ["mem", "طلابي", mem.length + " طالباً · اختبارات · رسائل"]];
      const lcard = ([n, t]) => { const isC = n === cur, isD = DONE.has(n);
        return `<a class="ccard ls ${isC ? "lcur" : isD ? "ldone" : ""}" href="#/s/${cid}/${n}/${isC && c.live_g != null ? c.live_g : 0}"><span class="ln">${n}</span><b>${esc(t)}</b><small>${isC ? "▶ نكمل من هنا" + (c.live_g != null ? " — الفكرة " + (c.live_g + 1) : "") : isD ? "✓ تم شرحه" : "ابدأ الشرح"}</small></a>` };
      view().innerHTML = `<div class="hero sm" style="background:linear-gradient(135deg,${ccol(c)},#0b2f33)"><h1>${esc(c.name)}</h1><p>${mem.length} طالباً${cur ? ` · آخر حصة: الدرس ${esc(cur)}` : ""}</p></div>
${c.live_mode !== "idle" ? `<div class="card livebar"><b>🔴 الحصة جارية الآن على جوالات الطلاب${c.live_mode === "practice" ? " (التدريب مفتوح)" : ""}.</b><button class="btn no" onclick="CL.endLive('${cid}')">🏁 إنهاء الحصة</button></div>` : ""}
        <div class="cico" id="cico">${T5.map(([k, t, d]) => `<button data-ct="${k}">${k === "mem" ? `<span class="gicimg"><img src="icons/students.webp" alt=""></span>` : k === "go" ? `<span class="gicimg"><img src="icons/e/start.webp" alt=""></span>` : k === "brd" ? `<span class="gicimg"><img src="icons/e/explain.webp" alt=""></span>` : gi(k)}<b>${t}</b><small>${d}</small></button>`).join("")}</div>
        <div class="ctp" data-ct="go"><a class="q0btn" href="#/q0/${cid}"><img src="icons/u/fin.webp" alt=""><b>⚡ اختبار بداية الحصة</b><small>أسئلة سريعة على الدرس السابق ونتائج مباشرة</small></a><div class="cleg small"><span class="lg cur">▶ نكمل من هنا</span><span class="lg done">✓ تم شرحه</span><span class="lg">لم يُشرح بعد</span></div>
          ${UNITS_C.map(cu => `<details class="cu" style="--uc:${ucol(cu.u + ".")}" ${cu.lessons.some(l => l[0] === cur) ? "open" : ""}><summary><b>${esc(cu.name)}</b><small>${esc(cu.title)}</small>${cu.lessons.some(l => DONE.has(l[0])) ? `<em>${cu.lessons.filter(l => DONE.has(l[0])).length}/${cu.lessons.length} ✓</em>` : ""}</summary>
            <div class="cards">${cu.lessons.map(lcard).join("")}</div></details>`).join("")}</div>
        <div class="ctp" data-ct="mem" hidden>
          <div class="cqa"><a class="btn primary" href="teacher.html#w/new/test/${cid}">📝 أرسل اختباراً</a><a class="btn" href="teacher.html#w/new/hw/${cid}">📚 أرسل واجباً</a><a class="btn" href="#/hw//${cid}">📌 واجب الملزمة</a><button class="btn" id="cqmsg">📢 رسالة</button></div>
          <div class="csub"><button data-cs="stu">👥 الطلاب (${mem.length})</button><button data-cs="asg">📝 الاختبارات والواجبات <i class="cbdg2" id="cspend" hidden></i></button><button data-cs="msg">📢 الرسائل</button></div>
          <div class="csp" data-cs="stu"><div class="crow small">${(() => { const nU = memAll(cid).filter(x => !isReg(x)).length; return nU ? `<button class="btn sm chide ${HU ? "on" : ""}" onclick="CL.chide('${cid}')">${HU ? '<img class="emi" src="icons/e/eye.webp" alt=""> أظهر غير المسجلين (' + nU + ")" : '<img class="emi" src="icons/e/eyeoff.webp" alt=""> إخفاء غير المسجلين (' + nU + ")"}</button> · ` : "" })()}<a href="#/m">✏️ تعديل الطلاب</a> · <a href="teacher.html#s/f/${cid}">📈 التقدّم وتقارير أولياء الأمور</a></div>
            <div id="cstu">${mem.length ? `<p class="small">جارٍ التحميل…</p>` : `<p class="small">لا يوجد طلاب. أضفهم من <a href="#/m">إدارة الفصول والطلاب</a>.</p>`}</div></div>
          <div class="csp" data-cs="asg" hidden><div id="casg" class="small">جارٍ التحميل…</div></div>
          <div class="csp" data-cs="msg" hidden><div class="card"><textarea id="pbody" class="ptxt" rows="3" maxlength="2000" placeholder="اكتب رسالة لطلاب «${esc(c.name)}»، مثل: الحصة القادمة الأحد 5:30، أو: حلّوا واجب الدرس 4.3"></textarea>
            <div class="crow"><button class="btn primary" id="psend">📢 أرسل للفصل</button><span class="small">تصل لطلاب هذا الفصل فقط.</span></div><div id="plist"></div></div></div>
        </div><div class="ctp" data-ct="brd" hidden><h3 class="sec">📘 شروحات هذا الفصل</h3><div id="cboards" class="small">جارٍ التحميل…</div></div>`;
      const showP = (k, scroll) => { view().querySelectorAll("#cico [data-ct]").forEach(x => x.classList.toggle("on", x.dataset.ct === k)); view().querySelectorAll(".ctp").forEach(p => p.hidden = p.dataset.ct !== k); S.cpanel = k;
        if (scroll) { const r = $("#cico").getBoundingClientRect(), top = scrollY + r.top - (document.querySelector(".bar") ? document.querySelector(".bar").offsetHeight + 8 : 8); window.scrollTo({ top, behavior: "smooth" }) } };
      const showS = k => { view().querySelectorAll(".csub [data-cs]").forEach(x => x.classList.toggle("on", x.dataset.cs === k)); view().querySelectorAll(".csp").forEach(p => p.hidden = p.dataset.cs !== k); S.csub = k };
      view().querySelectorAll(".csub [data-cs]").forEach(b => b.onclick = () => showS(b.dataset.cs));
      $("#cqmsg").onclick = () => { showS("msg"); const t = $("#pbody"); t.focus(); t.scrollIntoView({ block: "center", behavior: "smooth" }) };
      window.CL_go = () => showP("go", true);
      view().querySelectorAll("#cico [data-ct]").forEach(b => b.onclick = () => showP(S.cpanel === b.dataset.ct ? "go" : b.dataset.ct, true));
      view().querySelectorAll(".ctp[data-ct=mem],.ctp[data-ct=brd]").forEach(p => p.insertAdjacentHTML("afterbegin", `<button class="btn sm cback" onclick="window.CL_go&&CL_go()">⬅ الدروس</button>`));
      { let p0 = S.cpanel && S.cpcls === cid ? S.cpanel : "go"; if (p0 === "asg" || p0 === "msg") { S.csub = p0; p0 = "mem" } /* الروابط القديمة: #/c/الفصل/asg */
        showP(p0, false); showS(S.csub && S.cpcls === cid ? S.csub : "stu") } S.cpcls = cid;
      casg(cid, mem);
      const cnt = (id, n) => { const e = $(id); if (e) { e.hidden = !n; e.textContent = n } };
      const drawPosts = async () => { const r = await db().from("class_posts").select("*").order("created_at", { ascending: false }); const el2 = $("#plist"); if (!el2) return;
        if (r.error) { el2.innerHTML = `<p class="small">لتفعيل الرسائل نفّذ ملف supabase_class_posts.sql في Supabase.</p>`; return }
        const L = (r.data || []).filter(p => !p.class_id || p.class_id === cid).slice(0, 15); { const e = $("#ctmsg"); if (e) e.textContent = L.length ? L.length + " مُرسلة" : "للطلاب" }
        el2.innerHTML = L.length ? `<div class="pgrid">` + L.map(p => `<div class="post"><small>${p.class_id ? "لهذا الفصل" : "لكل الطلاب"} · ${fmtT(p.created_at)}</small><p>${esc(p.body).replace(/\n/g, "<br>")}</p><button class="btn sm danger" data-pd="${p.id}">حذف</button></div>`).join("") + `</div>` : `<p class="small">لا توجد رسائل بعد.</p>`;
        el2.querySelectorAll("[data-pd]").forEach(b => b.onclick = async () => { if (!confirm("حذف هذه الرسالة؟")) return; await db().from("class_posts").delete().eq("id", b.dataset.pd); drawPosts() }) };
      $("#psend").onclick = async () => { const t = $("#pbody").value.trim(); if (!t) return toast("اكتب الرسالة"); const b = $("#psend"); b.disabled = true;
        const r = await db().from("class_posts").insert({ body: t, class_id: cid }); b.disabled = false;
        if (r.error) return toast(/class_posts/.test(r.error.message) ? "نفّذ ملف supabase_class_posts.sql في Supabase أولاً" : "تعذّر الإرسال"); $("#pbody").value = ""; toast("وصلت الرسالة للطلاب ✓"); drawPosts() };
      drawPosts();
      const el = $("#cboards"); if (!el) return;
      const rows = BR;
      if (!rows.length) { el.innerHTML = `<p class="empty">لم تشرح لهذا الفصل بعد.</p>`; return }
      const Ls = {}; for (const r of rows) Ls[r.lesson] = Ls[r.lesson] || await lesson(r.lesson).catch(() => null);
      const R2 = rows.slice().sort((a, b) => (a.lesson === b.lesson ? a.g - b.g : String(a.lesson).localeCompare(String(b.lesson), "en", { numeric: true })));
      const byL = {}; R2.forEach(r => (byL[r.lesson] = byL[r.lesson] || []).push(r));
      el.innerHTML = `<div class="bdelall"><button class="btn sm danger" onclick="CL.bdelAll('${cid}')">🗑 حذف كل شروحات هذا الفصل</button></div>` + Object.keys(byL).map(n => `<div class="bgl" style="--uc:${ucol(n)}"><b class="bgln">الدرس ${esc(n)} — ${esc(lessonTitle(n))}</b><span class="small">${byL[n].length} ${byL[n].length === 1 ? "شرح" : "شروحات"}</span><button class="btn sm danger bdl" onclick="CL.bdelL('${cid}','${n}')">🗑 حذف شروحات الدرس</button></div>
        <div class="bgrid tgrid lv2" style="--uc:${ucol(n)}">${byL[n].map(r => { const G = Ls[r.lesson] && groups(Ls[r.lesson])[r.g];
          return `<a class="btile tbt" href="#/v/${cid}/${r.lesson}/${r.g}"><span class="qn">الفكرة ${r.g + 1}</span><span class="bqt"><b>${esc(G ? G.t : "")}</b></span><small>🕒 ${fmtT(r.updated_at)}${r.video ? " · 🎬 فيديو" : ""}</small><button class="bx1" title="حذف هذا الشرح" onclick="event.preventDefault();event.stopPropagation();CL.bdel1('${cid}','${r.lesson}',${r.g})">✕</button></a>` }).join("")}</div>`).join("");
    }
    /* ---------- عرض شرح محفوظ ---------- */
    async function boardView(cid, n, g) {
      const L = await lesson(n), G = groups(L)[g];
      bar("شرح " + cname(cid) + " — " + (G ? G.t : ""), "#/c/" + cid);
      const { data } = await db().from("class_boards").select("*").eq("class_id", cid).eq("lesson", n).eq("g", g);
      const b = data && data[0]; if (!b) { view().innerHTML = `<p class="empty">لا يوجد شرح.</p>`; return }
      const q = G && G.qs.find(x => x.id === b.qid);
      view().innerHTML = `${q ? `<div class="card qhead">${q.q}</div>` : ""}<div id="pgs"></div>
        <div class="card"><label>رابط فيديو الشرح (يوتيوب) لهذا الفصل<input id="vurl" dir="ltr" value="${esc(b.video || "")}" placeholder="https://youtu.be/..."></label>
        <button class="btn primary" id="vsv">حفظ الرابط</button> <a class="btn" href="#/s/${cid}/${n}/${g}">✍️ أكمل الشرح</a> <button class="btn danger" id="bdel">حذف هذا الشرح</button></div>`;
      math(view());
      const host = $("#pgs"); (b.pages || []).forEach((p, i) => { const d = document.createElement("div"); d.className = "pgv"; host.appendChild(d); Ink.view(d, p, { bg: "grid", bhtml: x => qBlk(L, x.id), bmath: math }) });
      $("#vsv").onclick = async () => { const r = await db().from("class_boards").update({ video: $("#vurl").value.trim() || null }).eq("class_id", cid).eq("lesson", n).eq("g", g); toast(r.error ? "تعذّر الحفظ" : "تم حفظ الرابط ✓") };
      $("#bdel").onclick = async () => { if (!confirm("حذف شرح هذه الفكرة لهذا الفصل نهائياً؟")) return; await db().from("class_boards").delete().eq("class_id", cid).eq("lesson", n).eq("g", g); location.hash = "#/c/" + cid };
    }
    /* ---------- الحصة: الشرح بالقلم ---------- */
    async function setLive(patch) {
      const c = classes.find(x => x.id === S.cls); Object.assign(c, patch, { live_at: new Date().toISOString() });
      const r = await db().from("classes").update(Object.assign({}, patch, { live_at: c.live_at })).eq("id", S.cls);
      if (r.error) toast("تعذّر تحديث الحصة: " + r.error.message);
    }
    async function session(cid, n, g) {
      const c = classes.find(x => x.id === cid); if (!c) { location.hash = "#/"; return }
      if (!LESSONS.includes(n)) { location.hash = "#/c/" + cid; return }
      const L = await lesson(n), G = groups(L);
      if (!G[g]) { location.hash = "#/s/" + cid + "/" + n + "/0"; return }
      Object.assign(S, { cls: cid, n, L, G, g, page: 0, dirty: false, mon: false });
      document.body.classList.remove("gside-open"); /* اختيار فكرة يغلق قائمة الأفكار على الجوال */
      bar(c.name + " · الدرس " + n, "#/c/" + cid, `<span class="savest" id="savest"></span>`);
      // تحميل شرح هذا الفصل لهذه الفكرة (إن وُجد) وإلا صفحة جديدة فارغة
      const { data } = await db().from("class_boards").select("*").eq("class_id", cid).eq("lesson", n).eq("g", g);
      S.board = (data && data[0]) || { class_id: cid, lesson: n, g, qid: G[g].qs[0] ? G[g].qs[0].id : null, pages: [{ h: 1300, s: [] }], video: null };
      if (!S.board.pages || !S.board.pages.length) S.board.pages = [{ h: 1300, s: [] }];
      const LV = c.live_lesson === n && c.live_g === g && c.live_mode === "practice";
      if (!LV) await setLive({ live_lesson: n, live_g: g, live_mode: "idle" }); /* بلا بث مباشر: نحفظ الدرس الحالي فقط */
      /* الرجوع لفكرة شُرحت سابقاً: اختر — أكمل على الشرح السابق أو صفحة جديدة */
      const used = S.board.pages.map((p, i) => ({ i, k: (p.s || []).length + (p.q || []).length })).filter(x => x.k);
      if (used.length) { S.page = used[used.length - 1].i; drawSession(); const d = $("#dlg"); d.hidden = false;
        d.innerHTML = `<div class="dbox"><h3>📘 لهذه الفكرة شرح سابق</h3><p class="small">${S.board.pages.length === 1 ? "صفحة واحدة" : S.board.pages.length + " صفحات"} محفوظة، ويراها الطلاب في «شرح الأستاذ».</p>
          <div class="dact" style="flex-direction:column;align-items:stretch"><button class="btn primary big" onclick="CL.dlgx();CL.page(-1)">📄 ابدأ صفحة جديدة</button>
          <button class="btn big" onclick="CL.dlgx()">📖 أكمل على الشرح السابق (صفحة ${S.page + 1})</button></div></div>`; return }
      drawSession(); fbPick();
    }
    function fbPick() { const k = sessionStorage.getItem("cl_pickq"); if (!k) return; sessionStorage.removeItem("cl_pickq"); if (S.G[S.g].qs.some(q => q.id === k) && S.board.qid !== k) Teacher.pickQ(k) }
    function fixBarH() { const b = document.getElementById("bar"); if (b) document.documentElement.style.setProperty("--barH", (document.body.classList.contains("fsb") ? 0 : (b.offsetHeight || 54)) + "px") }
    window.addEventListener("resize", () => { if (document.body.classList.contains("sess-on")) fixBarH() });
    function curQ() { return S.G[S.g].qs.find(q => q.id === S.board.qid) }
    function drawSession() {
      const c = classes.find(x => x.id === S.cls), Gx = S.G[S.g], q = curQ(), practicing = c.live_mode === "practice" && c.live_g === S.g && c.live_lesson === S.n;
      const onB = new Set(); (S.board.pages || []).forEach(pg => (pg.q || []).forEach(b => onB.add(b.id)));
      const sent = new Set(practicing ? ((c.live_set || {}).list || []) : []);
      view().innerHTML = `<div class="sess">
        <aside class="gside" id="gside"><div class="gst">📒 صفحات الملزمة — الدرس ${esc(S.n)}</div>${mzPgs(S.L).map(P0 => `<div class="gpg ${P0.qs.some(x => x.gi === S.g) ? "on" : ""}"><b>ص ${P0.pg}</b><div class="gpq">${P0.qs.map(x => `<button class="${x.id === S.board.qid ? "cur" : ""} ${onB.has(x.id) ? "done" : ""}" onclick="CL.goQ(${x.gi},'${esc(x.id)}')" title="${esc((S.G[x.gi] || {}).t || "")}">س${esc(x.l || "")}</button>`).join("")}</div></div>`).join("")}<a class="gi gfb" href="#" onclick="CL.fbFromSess();return false"><span>✎</span>سبورة حرة</a></aside>
        <section class="smain">
          <div class="stop" id="stop">
            <div class="stop1"><button class="btn sm" onclick="CL.side()" title="صفحات الملزمة">☰</button><b class="gt" title="${esc(Gx.t)}">${q && q.pg ? "ص " + q.pg : gPages(Gx)} · ${esc(Gx.t)}</b>
              <div class="qnav"><button class="qa" onclick="CL.qstep(-1)" title="السؤال السابق" aria-label="السؤال السابق">›</button><button class="qcur" onclick="CL.qmenu()" aria-expanded="false">${q ? "س" + esc(q.l || "") : "✎ بدون سؤال"} <small>${q ? (Gx.qs.indexOf(q) + 1) + "/" + Gx.qs.length : ""}</small> ▾</button><button class="qa" onclick="CL.qstep(1)" title="السؤال التالي" aria-label="السؤال التالي">‹</button></div>
              <span class="ssp"></span>
              ${practicing ? `<button class="btn sm primary" onclick="CL.mon(1)">👀<span class="lbl"> المتابعة</span> <span id="mcount"></span></button><button class="btn sm warn" onclick="CL.stopPr()" title="أوقف التدريب">⏸</button>`
                : `<button class="btn sm primary" onclick="CL.sendDlg()">📤 أرسل<span class="lbl"> التدريب</span></button>`}
              <button class="btn sm" onclick="CL.more()" title="المزيد" aria-label="المزيد">⋯</button></div>
            <div class="stop2"><div id="tb"></div><div class="pgnav">${S.board.pages.map((_, i) => `<button class="pg ${i === S.page ? "on" : ""}" onclick="CL.page(${i})">${i + 1}</button>`).join("")}<button class="pg del" onclick="CL.pdel()" title="حذف الصفحة المفتوحة">🗑</button></div><span class="tnav"><button class="tnb" onclick="CL.top()" title="ارجع لأعلى السبورة" aria-label="لأعلى">⤒</button><button class="tnb" onclick="CL.bot()" title="انزل إلى آخر ما كتبته" aria-label="لآخر الكتابة">⤓</button></span></div>
            <div class="qmenu" id="qmenu" hidden><div class="qmh">${esc(Gx.t)} (${gPages(Gx)}) — ✓ على السبورة · 📤 أُرسل للطلاب</div><div class="qmg">${Gx.qs.map(x => `<button class="qc ${S.board.qid === x.id ? "on" : ""} ${onB.has(x.id) ? "done" : ""}" onclick="CL.pickQ('${x.id}')">س${esc(x.l || "")}${x.pg ? ` <small>ص${x.pg}</small>` : ""}${onB.has(x.id) ? " ✓" : ""}${sent.has(x.id) ? " 📤" : ""}</button>`).join("")}<button class="qc ${!S.board.qid ? "on" : ""}" onclick="CL.pickQ('')">✎ بدون سؤال</button></div></div>
            <div class="mmenu" id="mmenu" hidden><button class="btn ok" onclick="CL.done()">✅ انتهيت — احفظ للطلاب</button><button class="btn mobx1" onclick="CL.fs()">⛶ ملء الشاشة للكتابة</button><button class="btn mobx1" onclick="CL.pdel()">🗑 حذف الصفحة المفتوحة</button>
              <button class="btn" onclick="CL.endLive()">🏁 إنهاء الحصة</button></div>
          </div>
          ${q ? `<div class="qhead ${S.qfold ? "fold" : ""}"><button class="qfold" onclick="CL.qfold()" title="${S.qfold ? "أظهر نص السؤال" : "اطوِ نص السؤال"}">${S.qfold ? "▾" : "▴"}</button><div class="qhb">${Gx.d && !q.q.includes(Gx.d) ? `<small>${Gx.d}</small> ` : ""}${q.q}</div></div>` : ""}
          <div id="board" class="board"></div>
        </section>
        </div><div id="mon" class="mon" hidden></div><div id="dlg" class="dlg" hidden></div>`;
      document.body.classList.add("sess-on"); fixBarH();
      math(view());
      const pg = S.board.pages[S.page];
      if (S.ink) S.ink.destroy();
      S.ink = new Ink($("#board"), { h: pg.h, bg: pg.bg || "grid", color: "#1d4ed8", onchange: I => { S.board.pages[S.page] = Object.assign(I.data(), { bg: I.bg }); markDirty() } });
      S.ink.load(pg.s, pg.h);
      S.ink.setBlocks((pg.q || []).map(b => Object.assign({}, b)), b => qBlk(S.L, b.id, true), math);
      $("#board").onclick = e => { const sp = e.target.closest(".qsp");
        if (sp) { const Bs = (S.ink.blocks || []).slice().sort((a, b) => a.y - b.y), me = Bs.find(b => b.id === sp.dataset.sp), nx = me && Bs.find(b => b.y > me.y);
          if (nx) S.ink.insertSpace(nx.y - 15, 300); else S.ink.more(300); toast("أُضيفت مساحة لحلّ هذا السؤال ✓"); return }
        const z = e.target.closest(".qsz"); if (z) { const B = (S.ink.blocks || []).map(b => Object.assign({}, b)), me = B.find(b => b.id === z.dataset.z); if (!me) return;
          const v = Math.max(1, Math.min(3, (me.sz || 2) + +z.dataset.d)); if (v === (me.sz || 2)) { toast(v === 1 ? "هذا أصغر حجم" : "هذا أكبر حجم"); return }
          const oh = me.hh || 0; me.sz = v; S.ink.setBlocks(B); const nb = (S.ink.blocks || []).find(b => b.id === me.id), nh = nb ? nb.hh : oh;
          if (nh > oh) S.ink.insertSpace(me.y + oh, Math.round(nh - oh) + 10); /* تكبير السؤال يُنزل ما تحته حتى لا يتداخل */
          S.board.pages[S.page] = Object.assign(S.ink.data(), { bg: S.ink.bg }); markDirty(); toast(["", "حجم صغير", "حجم متوسط", "حجم كبير"][v]); return }
        const x = e.target.closest(".qx"); if (!x) return; S.ink.setBlocks(S.ink.blocks.filter(b => b.id !== x.dataset.x)); S.board.pages[S.page] = Object.assign(S.ink.data(), { bg: S.ink.bg }); markDirty() };
      if (q && S.board.pages.length === 1 && !(pg.s || []).length && !(pg.q || []).length) insertQ(q.id, true); /* سبورة جديدة تماماً: السؤال الأول يُدرج تلقائياً */
      Ink.toolbar(S.ink, $("#tb"), { pro: true });
      if (practicing) startPoll();
    }
    /* إدراج السؤال داخل صفحة الشرح تحت آخر ما كُتب — والمعلم يكتب حلّه تحته */
    function qBlk(L, id, teacher) { const q = L && L.mz && L.mz.q[id]; if (!q) return ""; return `${teacher ? `<button class="qx" data-x="${esc(id)}" title="احذف السؤال من الصفحة">✕</button>` : ""}<b class="qn">س${esc(q.l || "")}</b> ${q.q}` }
    function insertQ(id, quiet) {
      if (!S.ink || !id) return; const B0 = S.ink.blocks || [], had = B0.find(b => b.id === id);
      if (!had) { const y = S.ink.strokes.length || B0.length ? Math.round(S.ink.bottom() + 40) : 20; S.ink.setBlocks(B0.concat([{ id, y }])); S.board.pages[S.page] = Object.assign(S.ink.data(), { bg: S.ink.bg }); if (!quiet) markDirty(); else S.dirty = true }
      const b = (S.ink.blocks || []).find(x => x.id === id); if (b && !quiet) { const r = $("#board").getBoundingClientRect(); const st = $("#stop"), off = (st ? st.offsetHeight : 0) + (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--barH")) || 54) + 14; window.scrollTo({ top: Math.max(0, scrollY + r.top + b.y * S.ink.k - off), behavior: "smooth" }) }
    }
    function markDirty() { S.dirty = true; const el = $("#savest"); if (el) el.textContent = "…"; clearTimeout(S._sv); const c = classes.find(x => x.id === S.cls); S._sv = setTimeout(saveBoard, c && c.live_mode !== "idle" && c.live_lesson === S.n && c.live_g === S.g ? 1200 : 2500) }
    async function saveBoard() {
      if (!S.board || !S.dirty) return; S.dirty = false;
      const row = { class_id: S.cls, lesson: S.n, g: S.g, qid: S.board.qid || null, pages: S.board.pages, cur: S.page || 0, video: S.board.video || null, updated_at: new Date().toISOString() };
      LS.set("cl_board_bak", row);
      let r = await db().from("class_boards").upsert(row, { onConflict: "class_id,lesson,g" });
      if (r.error && /cur/.test(r.error.message || "")) { delete row.cur; r = await db().from("class_boards").upsert(row, { onConflict: "class_id,lesson,g" }); if (!S._curWarn) { S._curWarn = 1; toast("⚠ البث المباشر يعرض الصفحة الأولى فقط: شغّل ملف SQL الخاص بالتحديث v241", 7000) } }
      const el = $("#savest"); if (el) el.textContent = r.error ? "⚠ لم يُحفظ" : "✓ محفوظ";
      if (r.error) { S.dirty = true; toast("تعذّر حفظ الشرح — سيُعاد المحاولة"); clearTimeout(S._sv); S._sv = setTimeout(saveBoard, 8000) }
    }
    /* ---------- إرسال التدريب والمتابعة ---------- */
    function sendDlg() {
      const G = S.G[S.g], d = $("#dlg"), st = LS.get("cl_send2", { mode: "e" });
      const onBoard = new Set(); (S.board.pages || []).forEach(pg => (pg.q || []).forEach(b => onBoard.add(b.id)));
      d.hidden = false;
      d.innerHTML = `<div class="dbox"><h3>📤 تدريب: ${esc(G.t)}</h3>
        <p class="small">يحل الطالب أسئلة الملزمة المختارة <b>بترتيبها في الملزمة</b>. بعد أن ينهيها يمكنه — إن أراد — أن يزيد بتدريبات من المنصة، ويُكتب عليها أنها ليست من الملزمة.</p>
        <div class="sdq">${G.qs.map(q => `<label class="sdi"><input type="checkbox" value="${esc(q.id)}" ${onBoard.has(q.id) ? "" : "checked"}><b>س${esc(q.l || "")}</b><span>${noOpts(q.q)}</span>${onBoard.has(q.id) ? `<em>شُرح على السبورة</em>` : ""}</label>`).join("")}</div>
        <div class="sdm"><b>طريقة الحل:</b><label><input type="radio" name="sdm" value="e" ${st.mode !== "m" ? "checked" : ""}> ✍️ كتابةً أو بصورة الدفتر</label><label><input type="radio" name="sdm" value="m" ${st.mode === "m" ? "checked" : ""}> ☑️ اختيار من متعدد</label></div>
        <p class="small">أسئلة «اختيار من متعدد» في الملزمة تُرسل اختياراً من متعدد دائماً.</p>
        <div class="dact"><button class="btn primary big" id="dgo">أرسل الآن</button><button class="btn" onclick="CL.dlgx()">إلغاء</button></div></div>`;
      math(d);
      $("#dgo").onclick = async () => {
        const list = [...d.querySelectorAll(".sdi input:checked")].map(x => x.value), mode = (d.querySelector('[name="sdm"]:checked') || {}).value || "e";
        if (!list.length) return toast("اختر سؤالاً واحداً على الأقل");
        LS.set("cl_send2", { mode }); await saveBoard();
        const c = classes.find(x => x.id === S.cls);
        await setLive({ live_lesson: S.n, live_g: S.g, live_mode: "practice", live_seq: (c.live_seq || 0) + 1, live_set: { list, mode } });
        d.hidden = true; S.subs = []; drawSession(); toast("وصل التدريب إلى طلاب " + c.name + " ✓"); mon(true);
      };
    }
    function startPoll() { stopPoll(); poll(); S.pollT = setInterval(poll, POLL_T) }
    function stopPoll() { if (S.pollT) clearInterval(S.pollT); S.pollT = null }
    async function poll() {
      const c = classes.find(x => x.id === S.cls); if (!c || document.hidden) return;
      const r = await db().from("class_subs").select("id,code,qid,kind,lvl,choice,correct,self_ok,hints,created_at,reviewed_at,review").eq("class_id", S.cls).eq("lesson", S.n).eq("g", S.g).eq("seq", c.live_seq).order("created_at", { ascending: true });
      if (r.error) return;
      { const ok = new Set(memOf(S.cls).map(x => x.code)); S.subs = (r.data || []).filter(x => !HU || ok.has(x.code)) }
      const pend = S.subs.filter(s => s.kind === "e" && !s.reviewed_at).length, el = $("#mcount");
      if (el) el.textContent = pend ? `(${pend} ✍️)` : "";
      if (S.mon) drawMon();
    }
    function stats() {
      const mem = memOf(S.cls), core = livePool().p.core.length;
      return mem.map(s => {
        const L = S.subs.filter(x => x.code === s.code), okOf = x => x.review && x.review.m ? x.review.m !== "wrong" : x.kind === "m" ? x.correct : x.self_ok;
        const n = L.length, good = L.filter(x => okOf(x) === true).length, last2 = L.slice(-2);
        const help = last2.length === 2 && last2.every(x => okOf(x) === false), ch = L.some(x => !/^mz:/.test(x.qid || ""));
        const pend = L.filter(x => x.kind === "e" && !x.reviewed_at).length;
        const mastered = n >= core && core > 0 && good / n >= .66;
        const tr = trace(s.code, L);
        return { s, n, good, help, ch, pend, mastered, last: L[L.length - 1], tr };
      });
    }
    /* ما أمام الطالب الآن: نعيد تشغيل محرّك التدريب بإجاباته نفسها */
    function livePool() { const c = classes.find(x => x.id === S.cls) || {}, set = c.live_set || {}; if (!S._lp || S._lpk !== S.g + "|" + c.live_seq) { S._lp = pool(S.L, S.g, set); S._lpk = S.g + "|" + c.live_seq } return { p: S._lp, set, seq: c.live_seq } }
    function trace(code, L) {
      const { p, set, seq } = livePool(), done = [], hist = [];
      for (const x of L) {
        if (x.kind === "m") { done.push({ id: x.qid, ok: !!x.correct }); hist.push(x) }
        else if (x.self_ok === true || x.self_ok === false) { done.push({ id: x.qid, ok: x.self_ok }); hist.push(x) }
      }
      const W = walk(p, set, code + "|" + S.n + "|" + S.g + "|" + seq, done), last = L[L.length - 1];
      const checking = last && last.kind === "e" && last.self_ok == null && last.qid === W.cur;
      return { W, cur: W.cur, checking, hist, seed: code + "|" + S.n + "|" + S.g + "|" + seq };
    }
    const itemOf = id => { const { p } = livePool(); return p.M.concat(p.E).find(x => x.id === id) || pool(S.L, S.g, null).M.concat(pool(S.L, S.g, null).E).find(x => x.id === id) };
    const qLabel = it => it ? (it.kind === "m" ? "☑️ اختياري" : "✍️ مقالي") + (it.src ? " · الملزمة س" + (it.l || "") : " · من تدريبات المنصة") : "";
    function qBlock(it, seed, opt) {
      if (!it) return "";
      opt = opt || {};
      let h = `<div class="qv"><div class="qvh">${qLabel(it)}${opt.tag || ""}</div><div class="qq">${it.q}</div>`;
      if (it.kind === "m") { const O = mcqView(it, seed); h += `<div class="qvo">${O.map((o, i) => `<div class="qvi ${o.ok ? "good" : ""} ${opt.choice != null && it.o[opt.choice] === o && !o.ok ? "bad" : ""}"><b>${AR[i]}</b><span>\\(${o.t}\\)</span>${o.ok ? " ✔" : ""}${opt.choice != null && it.o[opt.choice] === o ? " ← اختياره" : ""}</div>`).join("")}</div>` }
      return h + `<details class="rvs" ${opt.open ? "open" : ""}><summary>نموذج الحل</summary>${steps(it.s)}</details></div>`;
    }
    function stu(code) {
      const ST = stats().find(x => x.s.code === code); if (!ST) return;
      const tr = ST.tr, it = itemOf(tr.cur), d = $("#dlg"); d.hidden = false; d.classList.add("full");
      d.innerHTML = `<div class="dbox"><div class="rvh"><b class="rvn">${esc(ST.s.name)}</b><span class="small">✔ ${ST.good} من ${ST.n}</span><button class="btn sm" onclick="CL.dlgx()">✕</button></div>
        <h4 class="sub">🟡 السؤال الذي أمامه الآن ${tr.checking ? "<small>(أرسل حله ويقارنه بنموذج الحل)</small>" : ""}</h4>
        ${it ? qBlock(it, tr.seed, { open: true }) : `<p class="empty">${ST.n ? "أنهى كل أسئلة هذه الفكرة 🎉" : "لم يفتح التدريب بعد."}</p>`}
        <h4 class="sub">السابقة (${tr.hist.length})</h4>
        ${tr.hist.length ? tr.hist.slice().reverse().map(x => { const q = itemOf(x.qid), ok = x.kind === "m" ? x.correct : x.self_ok;
          return `<details class="hi"><summary><span class="${ok ? "okc" : "noc"}">${ok ? "✔" : "✖"}</span> ${qLabel(q)}${x.hints ? ` · 💡${x.hints}` : ""}${x.kind === "e" ? ` <button class="btn sm" onclick="event.preventDefault();CL.rev('${x.id}')">افتح حله</button>` : ""}</summary>${qBlock(q, tr.seed, { choice: x.choice })}</details>` }).join("") : `<p class="small">لا توجد إجابات بعد.</p>`}</div>`;
      math(d);
    }
    function mon(open) { S.mon = !!open; const el = $("#mon"); if (!el) return; el.hidden = !open; if (open) { drawMon(); if (!S.pollT) startPoll() } }
    let mtab = "st";
    function drawMon() {
      const el = $("#mon"); if (!el || el.hidden) return;
      const ST = stats(), mem = ST.length, act = ST.filter(x => x.n).length, mas = ST.filter(x => x.mastered).length;
      const Q = S.subs.filter(s => s.kind === "e" && !s.reviewed_at), R = S.subs.filter(s => s.kind === "e" && s.reviewed_at);
      const p = pool(S.L, S.g, null), byId = {}; p.M.concat(p.E).forEach(x => byId[x.id] = x);
      let body = "";
      if (mtab === "st") body = `<div class="sgrid">${ST.sort((a, b) => (b.help - a.help) || (a.n - b.n)).map(x => `<button class="sc ${x.help ? "help" : x.mastered ? "mas" : x.n ? "act" : "wait"}" onclick="CL.stu('${x.s.code}')">
          <b>${esc(x.s.name)}</b><span class="now">${x.tr.cur ? "الآن: " + qLabel(itemOf(x.tr.cur)) + (x.tr.checking ? " · يقارن الحل" : "") : x.n ? "أنهى الأسئلة 🎉" : ""}</span><span class="sn2">${x.n ? `✔ ${x.good} من ${x.n}` : "⏳ لم يبدأ"}</span>
          <span class="tags">${x.help ? `<i class="t-help">يحتاج مساعدة</i>` : ""}${x.ch ? `<i class="t-ch">➕ يزيد من المنصة</i>` : ""}${x.mastered && !x.ch ? `<i class="t-ok">أتقن</i>` : ""}${x.pend ? `<i class="t-pe">✍️ ${x.pend}</i>` : ""}</span></button>`).join("") || `<p class="empty">لا يوجد طلاب في هذا الفصل. أضفهم من «إدارة الفصول والطلاب».</p>`}</div>`;
      else if (mtab === "q") body = Q.length || R.length ? `<div class="qlist">${Q.map(s => `<button class="qi" onclick="CL.rev('${s.id}')"><b>${avC(s.code)}${esc(sname(s.code))}</b><span>${fmtT(s.created_at).split("،").pop()}</span><small>${byId[s.qid] && byId[s.qid].lvl === 3 ? "⭐ تحدٍّ · " : ""}${s.self_ok === true ? "قيّم حله: صحيح" : s.self_ok === false ? "قيّم حله: خطأ" : ""}</small></button>`).join("")}</div>
          ${R.length ? `<h4>تم تصحيحها (${R.length})</h4><div class="qlist done">${R.map(s => `<button class="qi" onclick="CL.rev('${s.id}')"><b>${avC(s.code)}${esc(sname(s.code))}</b><span>${{ ok: "✔", minor: "⚠", wrong: "✖" }[s.review && s.review.m] || ""}</span></button>`).join("")}</div>` : ""}` : `<p class="empty">لم تصل حلول مقالية بعد.</p>`;
      else if (mtab === "all") { const rows = {}, ord = [];
        const add = (id, code, st) => { if (!rows[id]) { rows[id] = { now: [], ok: [], no: [] }; ord.push(id) } rows[id][st].push(code) };
        ST.forEach(x => { x.tr.hist.forEach(h => add(h.qid, x.s.code, (h.kind === "m" ? h.correct : h.self_ok) ? "ok" : "no")); if (x.tr.cur) add(x.tr.cur, x.s.code, "now") });
        const nm = A => A.map(c => esc(sname(c))).join("، ");
        body = ord.length ? `<p class="small">كل الأسئلة التي وصلت للطلاب في هذا التدريب، ومن أمامه كل سؤال الآن. اضغط السؤال لترى اختياراته ونموذج حله.</p><div class="mlist">${ord.map(id => { const it = itemOf(id), r = rows[id];
          return `<details class="mi"><summary><div class="mq">${it ? qLabel(it) + "<br>" + it.q : esc(id)}</div>
            <div class="who">${r.now.length ? `<span class="w-now">🟡 أمامه الآن: ${nm(r.now)}</span>` : ""}${r.ok.length ? `<span class="w-ok">✔ ${nm(r.ok)}</span>` : ""}${r.no.length ? `<span class="w-no">✖ ${nm(r.no)}</span>` : ""}</div></summary>${qBlock(it, "", {})}</details>` }).join("")}</div>`
          : `<p class="empty">لم يبدأ أحد بعد.</p>`; }
      else { const by = {}; S.subs.filter(s => s.kind === "m").forEach(s => { (by[s.qid] = by[s.qid] || []).push(s) });
        body = Object.keys(by).length ? `<div class="mlist">${Object.entries(by).sort((a, b) => b[1].filter(s => !s.correct).length - a[1].filter(s => !s.correct).length).map(([qid, A]) => { const it = byId[qid], w = A.filter(s => !s.correct).length;
          return `<div class="mi"><div class="mq">${it ? it.q : esc(qid)}</div><div class="mbar"><i style="width:${Math.round(100 * (A.length - w) / A.length)}%"></i></div><small>${A.length - w} صحيح · ${w} خطأ${w ? " — " + A.filter(s => !s.correct).map(s => esc(sname(s.code))).join("، ") : ""}</small></div>` }).join("")}</div>` : `<p class="empty">لم تصل إجابات اختيارية بعد.</p>`; }
      el.innerHTML = `<div class="mbox"><div class="mhd"><b>👀 متابعة الطلاب — الفكرة ${S.g + 1}</b><button class="btn sm" onclick="CL.mon(0)">✕ عودة للسبورة</button></div>
        <div class="mstat"><span>بدأ <b>${act}/${mem}</b></span><span>أتقن <b>${mas}/${mem}</b></span><span class="mpct"><i style="width:${mem ? Math.round(100 * mas / mem) : 0}%"></i></span><span>${mem ? Math.round(100 * mas / mem) : 0}%</span></div>
        <div class="mtabs"><button class="${mtab === "st" ? "on" : ""}" onclick="CL.mtab('st')">الطلاب</button><button class="${mtab === "q" ? "on" : ""}" onclick="CL.mtab('q')">الحلول المقالية ${Q.length ? `<i>${Q.length}</i>` : ""}</button><button class="${mtab === "all" ? "on" : ""}" onclick="CL.mtab('all')">الأسئلة المرسلة</button><button class="${mtab === "m" ? "on" : ""}" onclick="CL.mtab('m')">الاختياري</button></div>
        <div class="mbody">${body}</div></div>`;
      if (mtab === "m" || mtab === "all") math(el);
    }
    /* ---------- تصحيح حل الطالب ---------- */
    async function rev(id, q) {
      const r = await db().from("class_subs").select("*").eq("id", id); const s = r.data && r.data[0]; if (!s) return toast("تعذّر فتح الحل");
      let LL = S.L, gg = S.g; if (q) { try { LL = await lesson(s.lesson) } catch (e) { LL = null } gg = s.g }
      const p = LL ? pool(LL, gg, null) : { M: [], E: [] }, it = p.M.concat(p.E).find(x => x.id === s.qid);
      const d = $("#dlg"); d.hidden = false; d.classList.add("full");
      const rv = s.review || {};
      d.innerHTML = `<div class="dbox rv"><div class="rvh"><b class="rvn">${avC(s.code)}${esc(sname(s.code))}</b><span class="small">${fmtT(s.created_at)}</span>
          <button class="btn sm" id="anon">📺 اعرض دون اسم</button><button class="btn sm" onclick="CL.dlgx()">✕</button></div>
        ${q ? `<div class="small">${esc(cname(s.class_id))} · الدرس ${esc(s.lesson)} · ${(S.rvq || []).indexOf(s.id) + 1} من ${(S.rvq || []).length}</div>` : ""}<div class="rvq">${it ? it.q : ""}</div>
        <div class="rvcols"><div class="rvans"><div class="rvlab">✍️ حل الطالب</div><div id="rtb"></div><div id="rink" class="board"></div><button class="btn sm rvmore" id="rmore">＋ زيادة مساحة الحل</button></div>
          <div class="rvsol"><div class="rvlab">📘 الحل النموذجي</div>${it ? steps(it.s) : ""}</div></div>
        <div class="rvm"><button class="mk ${rv.m === "ok" ? "on" : ""}" data-m="ok">✔ صحيح</button><button class="mk ${rv.m === "minor" ? "on" : ""}" data-m="minor">⚠ خطأ بسيط</button><button class="mk ${rv.m === "wrong" ? "on" : ""}" data-m="wrong">✖ خطأ</button>
          <span class="scg">الدرجة: ${[0, 1, 2, 3].map(k => `<button class="scb ${rv.sc === k ? "on" : ""}" data-s="${k}">${k}</button>`).join("")} / 3</span></div>
        <input class="rvnote" id="rnote" maxlength="200" placeholder="💬 ملاحظة قصيرة للطالب (اختياري) — مثال: انتبه لإشارة السالب" value="${esc(rv.note || "")}">
        <div class="dact"><button class="btn primary big" id="rsave">حفظ وإرسال للطالب</button><button class="btn" id="rnext">التالي ⬅</button></div></div>`;
      math(d);
      const fh = fitH([(s.ink && s.ink.s) || [], (rv.ink && rv.ink.s) || []]);
      const I = new Ink($("#rink"), { h: fh, bg: s.photo ? "plain" : "grid", color: "#c81e1e", w: 3.5 });
      if (s.ink) I.setBase(s.ink.s || []);
      if (s.photo) I.setImage(s.photo);
      if (rv.ink) I.load(rv.ink.s || [], fh);
      I.h = Math.max(fh, I.h); I.resize();
      $("#rmore").onclick = () => { I.more(250); $("#rink").scrollIntoView({ block: "end", behavior: "smooth" }) };
      Ink.toolbar(I, $("#rtb"), { colors: [["#c81e1e", "أحمر"], ["#15803d", "أخضر"], ["#1d4ed8", "أزرق"]], tools: ["pen", "line", "hl", "erase"], bg: false, clear: false });
      let m = rv.m || null, sc = rv.sc == null ? null : rv.sc;
      d.querySelectorAll(".mk").forEach(b => b.onclick = () => { m = b.dataset.m; d.querySelectorAll(".mk").forEach(x => x.classList.toggle("on", x === b)) });
      d.querySelectorAll(".scb").forEach(b => b.onclick = () => { sc = +b.dataset.s; d.querySelectorAll(".scb").forEach(x => x.classList.toggle("on", x === b)) });
      $("#anon").onclick = () => d.classList.toggle("anon");
      const save = async () => {
        if (!m) { toast("اختر: صحيح أو خطأ بسيط أو خطأ"); return false }
        const note = ($("#rnote").value || "").trim(), review = { m, sc, ink: I.empty() ? null : I.data() }; if (note) review.note = note;
        const u = await db().from("class_subs").update({ review, reviewed_at: new Date().toISOString() }).eq("id", s.id);
        if (u.error) { toast("تعذّر الحفظ"); return false }
        const x = S.subs.find(y => y.id === s.id); if (x) { x.review = review; x.reviewed_at = new Date().toISOString() }
        toast("وصل التصحيح إلى الطالب ✓"); return true;
      };
      if (q) {
        const nxt = () => { const i = S.rvq.indexOf(s.id); return S.rvq[i + 1] };
        $("#rsave").onclick = async () => { if (await save()) { dlgx(); pendPage() } };
        $("#rnext").onclick = async () => { if (m && !(await save())) return; const n = nxt(); if (n) rev(n, 1); else { dlgx(); toast("انتهت الحلول المنتظرة ✓"); pendPage() } };
        return;
      }
      $("#rsave").onclick = async () => { if (await save()) { dlgx(); drawMon() } };
      $("#rnext").onclick = async () => {
        if (m && !(await save())) return;
        const nx = S.subs.find(y => y.kind === "e" && !y.reviewed_at && y.id !== s.id);
        if (nx) rev(nx.id); else { dlgx(); toast("لا توجد حلول أخرى بانتظار التصحيح"); drawMon() }
      };
    }
    function dlgx() { const d = $("#dlg"); if (d) { d.hidden = true; d.className = "dlg"; d.innerHTML = "" } }
    const flushSafe = async () => { stopPoll(); if (S.dirty) { clearTimeout(S._sv); await saveBoard() } };
    const api = {
      start,
      rvq: i => { const id = (S.rvq || [])[i]; if (id) rev(id, 1) },
      flush: async () => { stopPoll(); if (S.dirty) { clearTimeout(S._sv); await saveBoard() } if (FB.dirty) { clearTimeout(FB._sv); await fbSave() } if (S.inSess) { const cid = S.inSess; await new Promise(r => askEnd(cid, r)) } },
      tout: async () => { if (!confirm("تسجيل خروج المعلم من الحصة التفاعلية والمنصة ولوحة المعلم؟")) return; try { await flushSafe() } catch (e) {} try { await db().auth.signOut() } catch (e) {} try { localStorage.removeItem("imz-teacher-auth"); sessionStorage.removeItem("imz_tmode") } catch (e) {} location.href = "index.html" },
      enable: async v => { const r = await db().from("class_settings").update({ enabled: v }).eq("id", 1); if (r.error) return toast("تعذّر الحفظ"); settings.enabled = v; home(); toast(v ? "تم تفعيل الحصة التفاعلية للطلاب" : "تم إيقاف الحصة التفاعلية") },
      cadd: async () => { const n = $("#ncn").value.trim(); if (!n) return toast("اكتب اسم الفصل"); const r = await db().from("classes").insert({ name: n, sort: classes.reduce((m, c) => Math.max(m, (c.sort || 0) + 1), 0) }).select(); if (r.error) return toast("تعذّر الإنشاء: " + r.error.message); classes.push(r.data[0]); manage(); toast("تم إنشاء " + n) },
      crename: async id => { const v = view().querySelector(`.cin[data-id="${id}"]`).value.trim(); if (!v) return; const r = await db().from("classes").update({ name: v }).eq("id", id); if (r.error) return toast("تعذّر الحفظ"); classes.find(c => c.id === id).name = v; toast("تم الحفظ ✓") },
      cdel: async id => { if (!confirm(`حذف «${cname(id)}»؟\nسيُحذف شرح هذا الفصل وحلول طلابه في الحصص. حسابات الطلاب تبقى (يصبحون بلا فصل).`)) return; const r = await db().from("classes").delete().eq("id", id); if (r.error) return toast("تعذّر الحذف"); classes = classes.filter(c => c.id !== id); members = members.filter(m => m.class_id !== id); manage() },
      chide: cid => { HU = !HU; try { localStorage.setItem("imz_chide", HU ? "1" : "0") } catch (e) {} S.cpanel = "mem"; S.csub = "stu"; S.cpcls = cid; classPage(cid); toast(HU ? "أُخفي الضيوف والهدايا من هذا الفصل" : "ظهر الضيوف والهدايا") },
      tostu: async code => { /* تحويل الضيف أو الهدية إلى طالب مسجّل: نفس الحساب، فيبقى تدريبه ونتائجه */
        const s = students.find(x => x.code === code); if (!s) return;
        const norm = p => { let d = String(p || "").replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[^\d]/g, "").replace(/^00/, "").replace(/^0+/, ""); const cc = String(C.phoneCC || "974"); if (d && d.length <= 9 && !d.startsWith(cc)) d = cc + d; return d };
        const ph = prompt("🎓 تحويل «" + s.name + "» إلى طالب مسجّل\n\nرقم جوال الطالب (سيدخل به المنصة):", /^guest-/.test(s.phone || "") ? "" : (s.phone || "")); if (ph == null) return;
        const phone = norm(ph); if (phone.length < 8) return alert("رقم الجوال غير صحيح.");
        const pp = prompt("رقم جوال ولي الأمر (للتقارير — اتركه فارغاً إن لم يتوفر):", ""); if (pp == null) return;
        const parent = norm(pp) || null; if (parent && parent === phone) return alert("رقم ولي الأمر يجب أن يختلف عن رقم الطالب.");
        const pin = String(Math.floor(1000 + Math.random() * 9000)), t = db();
        const r1 = await t.from("students").update({ phone, parent_phone: parent, kind: "student" }).eq("code", code);
        if (r1.error) return alert(/duplicate|unique/i.test(r1.error.message) ? "هذا الرقم مسجّل لطالب آخر في المنصة." : "تعذّر التحويل: " + r1.error.message);
        const r2 = await t.rpc("teacher_set_pin", { p_code: code, p_pin: pin });
        try { await t.from("students_info").upsert({ code, name: s.name, parent_phone: parent, updated_at: new Date().toISOString() }, { onConflict: "code" }) } catch (e) {}
        Object.assign(s, { phone, parent_phone: parent, kind: "student" }); manage();
        const url = location.href.replace(/class\.html.*$/, ""), msg = "أهلاً " + s.name + " 🌟\nأصبحت طالباً مسجّلاً في منصة " + (C.appName || "الامتياز في الرياضيات") + "، وبقي كل تدريبك ونتائجك.\nرابط المنصة: " + url + "\nرقم جوالك: " + phone + (r2.error ? "" : "\nرمزك السري: " + pin) + "\n\nمع تحيات " + (C.teacher || "الأستاذ");
        const d = document.createElement("div"); d.className = "dlg"; d.innerHTML = `<div class="dbox"><h3>🎓 أصبح «${esc(s.name)}» طالباً مسجّلاً</h3><p>بقي كل تدريبه ونتائجه.</p><p>رقمه: <b class="ltr">${esc(phone)}</b>${r2.error ? `<br><span class="small">تعذّر إنشاء الرمز السري (${esc(r2.error.message)}) — أنشئه من صفحة الطلاب «🔑 رمز جديد».</span>` : ` · رمزه السري: <b>${pin}</b>`}</p>
          <div class="dact"><a class="btn primary big" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(msg)}">🟢 أرسل له الرقم والرمز على واتساب</a><button class="btn" id="tx">إغلاق</button></div></div>`;
        document.body.appendChild(d); d.querySelector("#tx").onclick = () => d.remove() },
      sdel: async code => { const s = students.find(x => x.code === code); if (!confirm(`حذف الطالب «${s.name}» نهائياً من المنصة؟\nلا يمكن التراجع، وسيحتاج للتسجيل من جديد.`)) return; const r = await db().from("students").delete().eq("code", code); if (r.error) return toast("تعذّر الحذف: " + r.error.message); students = students.filter(x => x.code !== code); members = members.filter(m => m.code !== code); manage(); toast("تم حذف الطالب") },
      copen: id => { openCls = openCls === id ? null : id; manage() },
      cpick: id => pickDlg(id),
      cout: async code => { await setCls([code], null); manage(); toast("أُخرج من الفصل") },
      side: () => document.body.classList.toggle(innerWidth > 700 ? "gside-closed" : "gside-open"),
      done: async () => { /* «انتهيت»: حفظ فوري عند الطلاب، ثم: أكمل على نفس الصفحة أو صفحة جديدة */
        S.dirty = true; await saveBoard(); const ok = $("#savest") && /✓/.test($("#savest").textContent), d = $("#dlg"), c = classes.find(x => x.id === S.cls) || {};
        d.hidden = false;
        d.innerHTML = `<div class="dbox"><h3>${ok ? "✅ حُفظ الشرح عند طلاب " + esc(c.name || "") : "⚠️ لم يُحفظ بعد — تأكد من الإنترنت"}</h3>
          <p class="small">${ok ? "يرى الطلاب الشرح الآن في «الحصة التفاعلية» تحت هذا الدرس." : "سيُعاد الحفظ تلقائياً عند عودة الاتصال."}</p>
          <div class="dact" style="flex-direction:column;align-items:stretch">
            <button class="btn big" onclick="CL.dlgx()">✍️ أكمل على نفس الصفحة</button>
            <button class="btn primary big" onclick="CL.dlgx();CL.page(-1)">📄 ابدأ صفحة جديدة</button>
            <button class="btn" onclick="CL.dlgx();location.hash='#/c/${S.cls}'">🚪 خروج من السبورة</button></div></div>`;
      },
      fbNew: () => { location.hash = "#/fb/new" },
      hwPg: p => { HW.pages.has(p) ? HW.pages.delete(p) : HW.pages.add(p); document.querySelectorAll(".hwp").forEach(b => { const q = +b.querySelector("b").textContent.replace(/\D/g, ""); b.classList.toggle("on", HW.pages.has(q)) }) },
      hwCls: (c, on) => { on ? HW.cls.add(c) : HW.cls.delete(c) },
      hwSave: async () => { if (!HW.pages.size) return toast("اختر صفحة واحدة على الأقل"); if (!HW.cls.size) return toast("اختر الفصل"); const note = ($("#hwnote").value || "").trim() || null, pages = [...HW.pages].sort((a, b) => a - b);
        const r = await db().from("class_homework").insert([...HW.cls].map(c => ({ class_id: c, lesson: HW.n, pages, note }))); if (r.error) return toast(/class_homework/.test(r.error.message || "") ? "نفّذ ملف supabase_v270.sql في Supabase أولاً" : "تعذّر الإرسال");
        toast("وصل الواجب لطلاب الفصل ✓"); HW.pages = new Set(); $("#hwnote").value = ""; document.querySelectorAll(".hwp.on").forEach(b => b.classList.remove("on")); hwList() },
      hwQuiz: async () => { if (!HW.pages.size) return toast("اختر صفحة واحدة على الأقل"); if (!HW.cls.size) return toast("اختر الفصل"); const L = HW.L, pages = [...HW.pages].sort((a, b) => a - b);
        const ids = ((L && L.mz && L.mz.g) || []).flatMap(G => G.ids).filter(id => { const q = L.mz.q[id]; return q && pages.includes(+q.pg) && q.ck && q.ck.o && q.ck.o.length });
        if (!ids.length) return toast("لا توجد أسئلة اختيار من متعدد في هذه الصفحات");
        const mins = Math.max(5, Math.min(60, +$("#hwqm").value || 10)), days = Math.max(1, Math.min(14, +$("#hwqd").value || 2)), now = new Date();
        const row = { kind: "test", title: "اختبار سريع — الدرس " + HW.n + " · " + (pages.length > 1 ? "الصفحات " : "صفحة ") + pages.join("، "), lessons: [HW.n], qids: ids.map(id => HW.n + "|M|mz:" + id), nq: ids.length, minutes: mins, opens_at: now.toISOString(), due_at: new Date(now.getTime() + days * 864e5).toISOString() };
        if (!confirm(`سيُرسل اختبار من ${ids.length} ${ids.length > 10 ? "سؤالاً" : ids.length > 2 ? "أسئلة" : "سؤال"} مدته ${mins} دقيقة، متاح ${days} ${days > 2 ? "أيام" : days === 2 ? "يومين" : "يوم"}. متابعة؟`)) return;
        const r = await db().from("assignments").insert([...HW.cls].map(c => Object.assign({}, row, { class_id: c }))); if (r.error) return toast("تعذّر إرسال الاختبار");
        toast("وصل الاختبار السريع للطلاب ✓ — تابع النتائج من «الاختبارات والواجبات»") },
      hwDel: async id => { if (!confirm("حذف هذا الواجب؟ سيختفي من عند الطلاب.")) return; await db().from("class_homework").delete().eq("id", id); hwList() },
      hwStat: id => hwStat(id),
      fbFromSess: async () => { await saveBoard(); sessionStorage.setItem("cl_fb_back", location.hash); const nid = await fbCreate(S.cls); if (!nid) return; sessionStorage.setItem("cl_fb_auto", String(nid)); location.hash = "#/fb/" + nid + "/" + S.cls },
      bdel1: async (cid, n, g) => { if (!confirm("حذف هذا الشرح نهائياً؟ لن يراه طلاب الفصل بعد ذلك.")) return; const r = await db().from("class_boards").delete().eq("class_id", cid).eq("lesson", n).eq("g", g); toast(r.error ? "تعذّر الحذف" : "حُذف الشرح ✓"); route() },
      bdelL: async (cid, n) => { if (!confirm("حذف كل شروحات الدرس " + n + " لهذا الفصل نهائياً؟")) return; const r = await db().from("class_boards").delete().eq("class_id", cid).eq("lesson", n); toast(r.error ? "تعذّر الحذف" : "حُذفت شروحات الدرس ✓"); route() },
      bdelAll: async cid => { if (!confirm("حذف كل شروحات هذا الفصل في كل الدروس نهائياً؟")) return; if (!confirm("تأكيد أخير: لا يمكن التراجع عن هذا الحذف. متابعة؟")) return; const r = await db().from("class_boards").delete().eq("class_id", cid).neq("lesson", "free"); toast(r.error ? "تعذّر الحذف" : "حُذفت كل الشروحات ✓"); route() },
      fbDel: async id => { if (!confirm("حذف هذه السبورة نهائياً؟ ستُحذف أيضاً من الفصول التي أظهرتها لها.")) return; await db().from("class_boards").delete().eq("lesson", "free").eq("g", id); const r = await db().from("teacher_boards").delete().eq("id", id); toast(r.error ? "تعذّر الحذف" : "حُذفت السبورة"); fbList() },
      fbTitle: v => { FB.row.title = String(v || "").trim() || "سبورة"; bar("🧑‍🏫 " + FB.row.title, FB.cid && sessionStorage.getItem("cl_fb_back") ? sessionStorage.getItem("cl_fb_back") : fbOrig(), `<span class="savest" id="savest"></span>`); fbDirty() },
      fbBg: v => { FB.ink.setBg(v); FB.row.pages[FB.page] = Object.assign(FB.ink.data(), { bg: v }); fbDirty() },
      fbPdup: async () => { if (FB.dirty) await fbSave(); const c0 = JSON.parse(JSON.stringify(FB.row.pages[FB.page] || { h: 1300, s: [] })); FB.row.pages.splice(FB.page + 1, 0, c0); FB.page++; FB.dirty = true; fbDraw(); fbSave(); toast("نُسخت الصفحة ✓ — أنت الآن على النسخة") },
      fbPage: async i => { if (FB.dirty) await fbSave(); if (i < 0) { FB.row.pages.push({ h: 1300, s: [], bg: (FB.row.pages[FB.page] || {}).bg || "grid" }); i = FB.row.pages.length - 1 } FB.page = i; FB.dirty = true; fbDraw(); fbSave() },
      fbPdel: () => { const P0 = FB.row.pages; if (!confirm(P0.length > 1 ? "حذف الصفحة " + (FB.page + 1) + "؟" : "مسح كل ما في الصفحة؟")) return; if (P0.length > 1) { P0.splice(FB.page, 1); FB.page = Math.max(0, FB.page - 1) } else P0[0] = { h: 1300, s: [], bg: P0[0].bg || "grid" }; FB.dirty = true; fbDraw(); fbSave() },
      fbBc: async () => { await fbBroadcast(!FB.inCls.includes(FB.cid)); fbDraw() },
      fbMore: () => { const m = $("#mmenu"); if (m) m.hidden = !m.hidden },
      fs: () => { const on = document.body.classList.toggle("fsb"); const m = $("#mmenu"); if (m) m.hidden = true; fixBarH(); toast(on ? "⛶ ملء الشاشة — اضغط ⛶ مرة أخرى للرجوع" : "رجعت للشكل العادي") },
      fbShare: async (cid, on) => { if (on) { if (!FB.inCls.includes(cid)) FB.inCls.push(cid); FB.dirty = true; await fbSave(); toast("تظهر الآن للطلاب في «شاهد الشرح» ✓") }
        else { FB.inCls = FB.inCls.filter(x => x !== cid); if (FB.bc && FB.cid === cid) await fbBroadcast(false); await db().from("class_boards").delete().eq("class_id", cid).eq("lesson", "free").eq("g", FB.id); toast("أُخفيت من هذا الفصل") } },
      fbPdf: async () => { if (FB.dirty) await fbSave(); const imgs = []; const tmp = document.createElement("div"); tmp.style.cssText = "position:fixed;left:-3000px;top:0;width:1000px"; document.body.appendChild(tmp);
        for (const pg of FB.row.pages) { tmp.innerHTML = ""; try { Ink.view(tmp, pg, { bg: pg.bg || "grid" }); const cv = tmp.querySelector("canvas"); if (cv) imgs.push(cv.toDataURL("image/jpeg", .9)) } catch (e) {} }
        tmp.remove(); const w = window.open("", "_blank"); if (!w) { toast("اسمح بالنوافذ المنبثقة لتصدير PDF"); return }
        w.document.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>${esc(FB.row.title)}</title><style>body{margin:0;font-family:sans-serif}h1{font-size:18px;text-align:center;margin:8px}img{display:block;width:100%;page-break-after:always}@page{margin:8mm}</style></head><body><h1>${esc(FB.row.title)}</h1>${imgs.map(u => `<img src="${u}">`).join("")}<script>window.onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`); w.document.close() },
      qstep: d => { const Gx = S.G[S.g], ix = Gx.qs.findIndex(x => x.id === S.board.qid), n = ix < 0 ? (d > 0 ? 0 : Gx.qs.length - 1) : ix + d;
        if (n < 0 || n >= Gx.qs.length) { toast(d > 0 ? "هذا آخر سؤال في الفكرة" : "هذا أول سؤال في الفكرة"); return } Teacher.pickQ(Gx.qs[n].id) },
      qmenu: () => { const m = $("#qmenu"), x = $("#mmenu"); if (x) x.hidden = true; if (m) { m.hidden = !m.hidden; const b = document.querySelector(".qcur"); if (b) b.setAttribute("aria-expanded", !m.hidden) } },
      more: () => { const m = $("#mmenu"), x = $("#qmenu"); if (x) x.hidden = true; if (m) m.hidden = !m.hidden },
      qfold: () => { S.qfold = !S.qfold; const h = document.querySelector(".qhead"); if (!h) return; h.classList.toggle("fold", S.qfold); const b = h.querySelector(".qfold"); b.textContent = S.qfold ? "▾" : "▴"; b.title = S.qfold ? "أظهر نص السؤال" : "اطوِ نص السؤال" },
      top: () => { const b = $("#board"); if (!b) return; const st = $("#stop"), y = scrollY + b.getBoundingClientRect().top - (st ? st.offsetHeight : 0) - (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--barH")) || 54) - 8; window.scrollTo({ top: Math.max(0, y), behavior: "smooth" }) },
      goQ: (gi, id) => { document.body.classList.remove("gside-open"); if (gi === S.g) return Teacher.pickQ(id); sessionStorage.setItem("cl_pickq", id); location.hash = "#/s/" + S.cls + "/" + S.n + "/" + gi },
      pickQ: async id => { S.board.qid = id || null; S.dirty = true; await saveBoard(); drawSession(); if (id) insertQ(id) },
      pdel: async () => { /* حذف الصفحة المفتوحة فقط، وإعادة ترقيم الباقي — والوحيدة تُفرَّغ */
        const P = S.board.pages, one = P.length <= 1;
        if (!confirm(one ? "هذه الصفحة الوحيدة في شرح الفكرة — سيُمسح كل ما فيها. متابعة؟" : `حذف «صفحة ${S.page + 1}» نهائياً؟\nتُحذف عند الطلاب أيضاً، وتُعاد أرقام الصفحات الباقية.`)) return;
        if (S.ink) S.ink.onchange = null;
        if (one) P[0] = { h: 1300, s: [], bg: (P[0] && P[0].bg) || "grid" }; else { P.splice(S.page, 1); S.page = Math.min(S.page, P.length - 1) }
        S.dirty = true; drawSession(); await saveBoard(); toast(one ? "مُسحت الصفحة ✓" : "حُذفت الصفحة ✓");
      },
      bot: fb => { const I = fb ? FB.ink : S.ink, el = document.getElementById("board"); if (!I || !el) return; const y = I.bottom(); if (!y) { toast("الصفحة فارغة"); return }
        const r = el.getBoundingClientRect(); window.scrollTo({ top: Math.max(0, scrollY + r.top + y * I.k - innerHeight * .55), behavior: "smooth" }) },
      pdup: async () => { await saveBoard(); const c0 = JSON.parse(JSON.stringify(S.board.pages[S.page] || { h: 1300, s: [] })); S.board.pages.splice(S.page + 1, 0, c0); S.page++; S.dirty = true; drawSession(); await saveBoard(); toast("نُسخت الصفحة ✓ — أنت الآن على النسخة") },
      page: async i => { await saveBoard(); if (i < 0) { S.board.pages.push({ h: 1300, s: [] }); i = S.board.pages.length - 1; S.dirty = true } S.page = i; S.dirty = true; drawSession(); saveBoard() },
      sendDlg, dlgx, mon, rev, stu,
      mtab: t => { mtab = t; drawMon() },
      stopPr: async () => { await setLive({ live_mode: "idle" }); stopPoll(); drawSession(); toast("أُوقف التدريب عند الطلاب") },
      next: async () => { await saveBoard(); location.hash = "#/s/" + S.cls + "/" + S.n + "/" + (S.g + 1) },
      endLive: async cid => { if (cid) S.cls = cid; S.inSess = null; await saveBoard(); await setLive({ live_mode: "idle" }); toast("انتهت الحصة ✓ — شرحك محفوظ للطلاب"); location.hash = "#/c/" + S.cls },
    };
    return api;
  })();

  /* =================================================================
     الطالب
     ================================================================= */
  const Student = (() => {
    const S = { me: null, live: null, seq: null, st: null, pollT: null, page: "home", it: null, t0: 0, ink: null, photo: null, hints: 0 };
    /* سهم الرجوع في صفحات الطالب الفرعية: إلى صفحة المنصة التي جاء منها، وإلا إلى رئيسية الفصل */
    const SBACK = () => { let r = ""; try { r = new URL(document.referrer).pathname } catch (e) {} if (S.fromApp && /\/(index\.html)?$/.test(r) && history.length > 1) history.back(); else CL.shome() };
    const rpc = (n, a) => B.sb.rpc(n, a);
    const code = () => B.student.code;
    async function start() {
      bar("الحصة التفاعلية", "", `<a class="bbtn" href="index.html"><img class="" src="icons/e/home.webp" alt="">المنصة</a>`);
      view().innerHTML = `<p class="empty">جارٍ الاتصال بالفصل…</p>`;
      await tick(true); S.pollT = setInterval(tick, POLL_S);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) tick() });
      const hh = location.hash; if ((hh === "#mine" || hh === "#sh" || hh === "#pr") && S.page === "home") { S.fromApp = 1; history.replaceState(null, "", location.pathname); hh === "#mine" ? mine() : hh === "#pr" ? sself() : slist() }
      else if (/^#sb=[\d.]+$/.test(hh) && S.page === "home") { S.fromApp = 1; history.replaceState(null, "", location.pathname); boards(hh.slice(4)) }
      else if (/^#sq=[\d.]+\|[\w-]+$/.test(hh) && S.page === "home") { S.fromApp = 1; history.replaceState(null, "", location.pathname); const [n0, q0] = hh.slice(4).split("|"); boards(n0, null, q0) }
    }
    async function tick(first) {
      if (document.hidden && !first) return;
      let r; try { r = await rpc("class_me", { p_code: code(), p_since: LS.get("cl_rev_seen_" + code(), null) }) } catch (e) { r = { error: e } }
      if (r.error) { if (first) view().innerHTML = `<div class="card"><h2>تعذّر الاتصال</h2><p>تأكد من الإنترنت، وستتم إعادة المحاولة تلقائياً.</p></div>`; return }
      const d = r.data || {};
      if (!d.ok) { await B.logout(); location.reload(); return }
      S.me = d;
      if (d.reviews && d.reviews.length) { LS.set("cl_rev_seen_" + code(), d.reviews[0].at); if (!first) toast("✍️ وصل تصحيح الأستاذ لحلك — افتح «ردّ الأستاذ»", 4500); S.newRev = (S.newRev || 0) + d.reviews.length }
      /* زر الإيقاف أُزيل: الحصة التفاعلية يعمل دائماً للطلاب */
      if (!d.class) { try { localStorage.setItem("imz_incls_" + code(), "0") } catch (e) {} if (!S._outT) S._outT = setTimeout(() => { location.href = "index.html" }, 2500); return msg("لستَ ضمن فصل حالياً", "ستعود إلى الصفحة الأولى للمنصة…") }
      q0Chk();
      const lv = d.live || {}, key = [lv.lesson, lv.g, lv.mode, lv.seq].join("|");
      const changed = key !== S.lkey; S.lkey = key; S.live = lv;
      if (lv.mode === "practice") { if (changed || first) await practice(); else if (S.page !== "pr" && S.page !== "sub") badge() }
      else if (changed || first) { if ((S.page === "pr" && !S.self) || first || S.page === "home" ) home(); else badge() }
      else { if (S.page === "home") badge() }
    }
    /* ⚡ اختبار بداية الحصة: شريط ثابت يدعو الطالب لبدء الاختبار المفتوح */
    async function q0Chk() {
      if (S._q0at && Date.now() - S._q0at < 12000) return; S._q0at = Date.now();
      let r; try { r = await rpc("my_assignments", { p_code: code() }) } catch (e) { return } if (r.error) return;
      const now = Date.now(), a = (r.data || []).find(x => /^⚡/.test(x.title || "") && new Date(x.opens_at).getTime() <= now && new Date(x.due_at).getTime() > now && !(x.subs || []).some(s => s.submitted_at));
      let el = $("#q0bn"); if (!a) { if (el) el.remove(); return }
      if (!el) { el = document.createElement("a"); el.id = "q0bn"; el.className = "q0bn"; document.body.appendChild(el) }
      el.href = "index.html#/as/" + a.id; el.innerHTML = `<b>⚡ اختبار بداية الحصة بدأ!</b><span>${a.nq} أسئلة · ${a.minutes} دقيقة — اضغط لتبدأ</span>`;
    }
    function msg(t, s) { S.lkey = null; if (S.page === "msg" && view().dataset.m === t) return; S.page = "msg"; bar("الحصة التفاعلية", "", `<a class="bbtn" href="index.html"><img class="" src="icons/e/home.webp" alt="">المنصة</a>`); view().dataset.m = t; view().innerHTML = `<div class="card center"><h2>${t}</h2><p>${s}</p></div>` }
    function badge() { const b = $("#revb"); if (b) b.textContent = S.newRev ? S.newRev : "" }
    /* البث المباشر: صفحة سبّورة الأستاذ الحالية، تتحدّث كل بضع ثوانٍ */
    async function liveBoard() {
      const el = $("#lvb"); if (!el || S._lvBusy) return; S._lvBusy = 1;
      try {
        const r = await rpc("class_live_board", { p_code: code(), p_since: S.lvAt }); const d = r.data;
        if (r.error || !d) { if (r.error && !S.lvAt) el.innerHTML = `<p class="empty">تابع شرح الأستاذ على السبّورة.</p>`; return }
        if (!d.page) return; S.lvAt = d.at; const L = d.lesson === "free" ? null : await lesson(d.lesson); if (!$("#lvb")) return;
        el.innerHTML = ""; Ink.view(el, d.page, { bg: d.page.bg || "grid", bhtml: y => qBlkS(L, y.id), bmath: math });
        const n = $("#lvn"); if (n) n.textContent = d.n > 1 ? `صفحة ${d.cur + 1} من ${d.n}` : "";
      } catch (e) {} finally { S._lvBusy = 0 }
    }
    async function home() {
      S.page = "home"; view().dataset.m = "";
      const lv = S.live || {}, cls = S.me.class;
      bar("الحصة التفاعلية — " + cls.name, "", `<a class="bbtn" href="index.html"><img class="" src="icons/e/home.webp" alt="">المنصة</a>`);
      let G = null; if (lv.lesson === "free") G = { t: "سبورة الأستاذ" }; else if (lv.lesson) { try { const L = await lesson(lv.lesson); G = groups(L)[lv.g] } catch (e) {} }
      if (S.page !== "home") return; /* انتقل الطالب لصفحة أخرى أثناء التحميل */
      const col = CPAL2[(cls.sort || 0) % CPAL2.length];
      view().innerHTML = `<div class="hero" style="background:linear-gradient(135deg,${col},#0b2f33)"><p style="margin:0;opacity:.85"><img class="emi" src="icons/smart.webp" alt=""> فصلك</p><h1>${esc(cls.name)}</h1><p>مرحباً ${esc((B.student.name || "").split(/\s+/)[0])} 👋</p></div><div id="sposts"></div>
        ${lv.mode === "practice" && G ? `<div class="card livec"><span class="live">● تدريب الحصة الآن</span><h2>${esc(G.t)}</h2><button class="btn primary big" onclick="CL.spr()">✍️ عُد إلى التدريب</button></div>`
          : false ? `<div class="card livec lvwrap"><span class="live">● بث مباشر</span><h2>الأستاذ يشرح: ${esc(G.t)}</h2><div id="lvb" class="lvb"><p class="empty">ستظهر هنا سبّورة الأستاذ…</p></div><small class="lvn" id="lvn"></small></div>`
          : `<div class="card center"><p>لا يوجد تدريب الآن. عندما يرسل الأستاذ تدريب الحصة سيظهر هنا تلقائياً.</p></div>`}
        <div class="s3t">
          <a class="s3" href="#" onclick="CL.slist();return false" style="--c:#1e4fb8"><img src="icons/e/explain.webp" alt=""><b>شاهد الشرح</b><small>شرح الأستاذ بخطه</small></a>
          <a class="s3" href="#" onclick="CL.sself();return false" style="--c:#0f766e"><img src="icons/m/finals.webp" alt=""><b>حلّ بنفسك</b><small>تدرّب على ما شُرح</small></a>
          <a class="s3" href="#" onclick="CL.smine();return false" style="--c:#c2410c"><img src="icons/e/solve.webp" alt=""><b>ردّ الأستاذ</b><small>تصحيح حلولك</small><span class="nb" id="revb">${S.newRev || ""}</span></a>
        </div>`;
      S.lvAt = null;
      rpc("my_class", { p_code: code() }).then(r => { const P0 = (r.data && r.data.posts) || [], el = $("#sposts"); if (!el || !P0.length) return;
        el.innerHTML = `<div class="card"><h3 style="margin:0 0 6px">📢 رسائل الأستاذ</h3>${P0.slice(0, 5).map(p => `<div class="post"><small>${p.all ? "لكل الطلاب" : "لفصلك"} · ${fmtT(p.at)}</small><p>${esc(p.body).replace(/\n/g, "<br>")}</p></div>`).join("")}</div>` }, () => {});
    }
    /* ---------- التدريب أثناء الحصة ---------- */
    async function practice() {
      const lv = S.live; const L = await lesson(lv.lesson); const set = lv.set || {};
      const p = pool(L, lv.g, set), k = "cl_pr_" + code(), seed = code() + "|" + lv.lesson + "|" + lv.g + "|" + lv.seq;
      let st = LS.get(k, null);
      if (!st || st.seed !== seed || !Array.isArray(st.done)) { st = { seed, done: [] }; LS.set(k, st) }
      S.st = st; S.p = p; S.L = L; S.G = groups(L)[lv.g]; S.set = set; S.self = null;
      showItem();
    }
    /* ---------- التدريب الذاتي: في أي وقت على الأفكار التي شُرحت (تصحيح ذاتي، لا يُرسل للأستاذ) ---------- */
    const selfKey = (n, g) => "cl_self_" + code() + "_" + n + "_" + g;
    async function selfPractice(n, g) {
      if (S.live && S.live.mode === "practice") { toast("تدريب الحصة مفتوح الآن — ابدأ به أولاً"); return practice() }
      const L = await lesson(n), p = pool(L, g, {}), seed = code() + "|self|" + n + "|" + g;
      let st = LS.get(selfKey(n, g), null); if (!st || !Array.isArray(st.done)) { st = { seed, done: [] }; LS.set(selfKey(n, g), st) }
      S.st = st; S.p = p; S.L = L; S.G = groups(L)[g]; S.set = {}; S.self = { n, g };
      showItem();
    }
    function selfEnd() {
      const st = S.st, W = S.W || { core: 0 }, good = st.done.filter(x => x.ok).length;
      let d = $("#sedlg"); if (!d) { d = document.createElement("div"); d.id = "sedlg"; d.className = "dlg"; document.body.appendChild(d) } d.hidden = false;
      d.innerHTML = `<div class="dbox center"><div style="font-size:2.4rem">🏁</div><h2>انتهى التدريب</h2><p>حللت <b>${st.done.length}</b> سؤالاً، منها <b>${good}</b> صحيحاً${W.core ? ` · أسئلة الملزمة: ${Math.min(st.done.length, W.core)} من ${W.core}` : ""}.</p><p class="small">تقدّمك محفوظ، وتكمل من حيث توقفت متى شئت.</p>
        <div class="dact" style="flex-direction:column"><button class="btn primary big" id="se1">🎯 الأفكار</button><button class="btn" id="se2">🏠 الرئيسية</button><button class="btn" id="se3">↩ أكمل التدريب</button></div></div>`;
      const x = () => { d.hidden = true; d.innerHTML = "" };
      $("#se1").onclick = () => { x(); sself() }; $("#se2").onclick = () => { x(); home() }; $("#se3").onclick = x;
    }
    async function sself() {
      S.page = "self"; S.self = null; bar("حلّ بنفسك", SBACK);
      view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
      const R0 = await Promise.all(LESSONS.map(n => rpc("class_boards_for", { p_code: code(), p_lesson: n }).then(r => ({ n, g: (r.data || []).map(b => b.g) }), () => ({ n, g: [] }))));
      const has = R0.filter(x => x.g.length); if (S.page !== "self") return;
      if (!has.length) { view().innerHTML = `<div class="card center"><p>لم يشرح الأستاذ أي فكرة لفصلك بعد. بعد الشرح تظهر هنا للتدريب.</p></div>`; return }
      const Ls = {}; for (const x of has) Ls[x.n] = await lesson(x.n);
      const lv = S.live || {}, curOk = lv.lesson && has.some(x => x.n === lv.lesson && x.g.includes(lv.g));
      const last = curOk ? { n: lv.lesson, g: lv.g } : { n: has[has.length - 1].n, g: Math.max(...has[has.length - 1].g) };
      const info = (n, g) => { const p = pool(Ls[n], g, {}), st = LS.get(selfKey(n, g), null), d = st && st.done ? st.done.length : 0, core = p.core.length;
        return { d, core, pc: core ? Math.min(100, Math.round(100 * Math.min(d, core) / core)) : 0, stt: !d ? "لم يبدأ" : d >= core ? "✓ أتمّها" : "جارٍ" } };
      const LG = groups(Ls[last.n])[last.g], li = info(last.n, last.g);
      view().innerHTML = `<button class="card scont" style="--uc:${ucol(last.n)}" onclick="CL.sself2('${last.n}', ${last.g})"><span class="sci">▶</span><span><small>${curOk ? "تابع من حيث وصلنا في الحصة" : "آخر فكرة شُرحت"}</small><b>الدرس ${esc(last.n)} · الفكرة ${last.g + 1}: ${esc(LG ? LG.t : "")}</b><em>${li.d ? `حللت ${li.d} سؤالاً` : "ابدأ التدريب"}</em></span></button>
        ${has.map(x => { const G = groups(Ls[x.n]), ex = new Set(x.g);
          return `<div class="bgl" style="--uc:${ucol(x.n)}"><b class="bgln">الدرس ${esc(x.n)} — ${esc(lessonTitle(x.n))}</b><span class="small">${ex.size} من ${G.length} ${G.length > 2 ? "أفكار" : "فكرة"} شُرحت</span></div>
          <div class="bgrid lv2 sgrid" style="--uc:${ucol(x.n)}">${G.map(Gx => { const g = Gx.gi;
            if (!ex.has(g)) return `<div class="btile slock"><span class="qn">الفكرة ${g + 1}</span><span class="bqt"><b>${esc(Gx.t)}</b></span><small>🔒 تُفتح بعد شرحها في الحصة</small></div>`;
            const I = info(x.n, g);
            return `<div class="btile sopen"><span class="qn">الفكرة ${g + 1}</span><span class="sst ${I.stt === "✓ أتمّها" ? "ok" : I.d ? "on" : ""}">${I.stt}</span><span class="bqt"><b>${esc(Gx.t)}</b></span>
              <span class="sbar"><i style="width:${I.pc}%"></i></span><small>${Math.min(I.d, I.core)} من ${I.core} من أسئلة الملزمة</small>
              <span class="sbtn"><button class="btn primary sm" onclick="CL.sself2('${x.n}', ${g})">🎯 تدرّب</button><button class="btn sm" onclick="CL.sboards('${x.n}', ${g})">📖 الشرح</button></span></div>` }).join("")}</div>` }).join("")}`;
    }
    const save = () => LS.set(S.self ? selfKey(S.self.n, S.self.g) : "cl_pr_" + code(), S.st);
    const byId = id => S.p.M.concat(S.p.E).find(x => x.id === id);
    function showItem() {
      const st = S.st, G = S.G, W = walk(S.p, S.set, st.seed, st.done, st.more), id = W.cur; S.W = W;
      S.page = "pr"; S.photo = null; S.hints = 0; S.t0 = Date.now();
      if (S.self) bar("تدريب ذاتي — " + (G ? G.t : ""), () => CL.sself());
      else bar("تدريب الحصة — " + (G ? G.t : ""), () => CL.shome());
      const good = st.done.filter(x => x.ok).length;
      const prog = (S.self ? `<div class="tend"><button class="tendb" onclick="CL.sself()">‹ رجوع</button><button class="tendb end" onclick="CL.sselfEnd()">🏁 إنهاء التدريب</button><button class="tendb" onclick="CL.shome()">🏠 الرئيسية</button></div>` : "") + `<div class="prg"><span>${st.done.length < W.core ? `أسئلة الملزمة: ${st.done.length + 1} من ${W.core}` : W.phase === "done" ? "✅ أنهيت أسئلة الملزمة" : "➕ تدريب إضافي من المنصة"}</span><span>✔ ${good} / ${st.done.length}</span></div>`;
      if (!id) {
        view().innerHTML = prog + (W.phase === "done" ? `<div class="card center"><h2>🎉 أحسنت!</h2><p>أنهيت أسئلة الملزمة المطلوبة.</p>
            ${S.p.extra.length ? `<p class="small">تريد تدريباً أكثر؟ هذه أسئلة إضافية من <b>تدريبات المنصة</b> (ليست من الملزمة).</p><button class="btn primary big" id="more">➕ أريد تدريبات إضافية</button>` : ""}<p class="small">${S.self ? `أو <a href="#" onclick="CL.sself();return false">ارجع إلى الأفكار</a>.` : "أو انتظر الفكرة التالية من الأستاذ."}</p></div>`
          : `<div class="card center"><h2>🎉 أحسنت!</h2><p>أنهيت كل الأسئلة المتاحة لهذه الفكرة. ${S.self ? `<a href="#" onclick="CL.sself();return false">ارجع إلى الأفكار</a>` : "انتظر الفكرة التالية من الأستاذ."}</p></div>`);
        const mb = $("#more"); if (mb) mb.onclick = () => { S.st.more = true; save(); showItem() };
        return;
      }
      const it = byId(id); S.it = it;
      const tag = it.plat ? `<span class="lv plat">➕ من تدريبات المنصة — ليس من الملزمة</span>` : `<span class="lv mz">📘 الملزمة — س${esc(it.l || "")}</span>`;
      if (it.kind === "m") {
        const O = mcqView(it, st.seed);
        view().innerHTML = prog + `<div class="card qcard">${tag}<div class="qq">${it.q}</div>
          <div class="opts">${O.map((o, i) => `<button class="opt" data-i="${i}"><b>${AR[i]}</b><span>\\(${o.t}\\)</span></button>`).join("")}</div>
          <div id="fb"></div></div>`;
        math(view());
        view().querySelectorAll(".opt").forEach(b => b.onclick = () => answerM(O, +b.dataset.i));
      } else {
        view().innerHTML = prog + `<div class="card qcard">${tag}<div class="qq">${it.q}</div>
          <div class="hintb"><button class="btn sm" id="hint">💡 تلميح</button><div id="hintx"></div></div></div>
          <div class="card wcard"><div class="wh"><b>✍️ اكتب حلك هنا</b><label class="btn sm"><input type="file" accept="image/*" capture="environment" id="ph" hidden>📷 صوّر حلك من الدفتر</label></div>
          <div id="wtb"></div><div id="wink" class="board sm wfit"></div><button class="btn sm rvmore" id="wmore">＋ زيادة مساحة الحل</button><div id="phv" hidden></div>
          <div class="dact"><button class="btn primary big" id="wsend">${S.self ? "✔ قارن حلي بالحل النموذجي" : "📤 أرسل الحل"}</button></div></div>`;
        math(view());
        const ww = Math.max(260, $("#wink").clientWidth || 600), u = px => Math.round(px * 1000 / ww), h0 = Math.max(330, u(270)); /* مساحة صغيرة بالبكسل على أي شاشة */
        S.ink = new Ink($("#wink"), { h: h0, bg: "grid", color: "#111827", w: 4, growBy: u(120), growAt: u(70), moreBy: u(140) });
        if (S.redo && S.redo.id === it.id && S.redo.ink) { S.ink.load(S.redo.ink.s || [], Math.max(h0, S.redo.ink.h || 0)) } S.redo = null;
        Ink.toolbar(S.ink, $("#wtb"), { colors: [["#111827", "أسود"], ["#1d4ed8", "أزرق"], ["#c81e1e", "أحمر"], ["#15803d", "أخضر"]], tools: ["pen", "erase"], bg: false, compact: true, more: true });
        $("#wmore").onclick = () => S.ink.more(u(140));
        $("#hint").onclick = () => { S.hints++; const s = it.s || []; $("#hintx").innerHTML = steps(s.slice(0, Math.min(S.hints, Math.max(1, s.length - 1)))); math($("#hintx")) };
        $("#ph").onchange = async e => { const f = e.target.files && e.target.files[0]; if (!f) return; try { S.photo = await photoData(f) } catch (er) { return toast("تعذّر قراءة الصورة") }
          $("#phv").hidden = false; $("#phv").innerHTML = `<img src="${S.photo}" alt="صورة الحل"><button class="btn sm" id="phx">✕ إزالة الصورة والكتابة على الشاشة</button>`; $("#wink").hidden = true; $("#wtb").hidden = true; $("#wmore").hidden = true;
          $("#phx").onclick = () => { S.photo = null; $("#phv").hidden = true; $("#wink").hidden = false; $("#wtb").hidden = false; $("#wmore").hidden = false } };
        $("#wsend").onclick = sendE;
      }
    }
    async function submit(row) {
      if (S.self) return "self"; /* التدريب الذاتي: تصحيح ذاتي فقط، لا يُرسل للأستاذ */
      const lv = S.live;
      const full = Object.assign({ lesson: lv.lesson, g: lv.g, seq: lv.seq, qid: S.it.id, kind: S.it.kind, lvl: S.it.lvl, hints: S.hints, secs: Math.round((Date.now() - S.t0) / 1000) }, row);
      for (let a = 0; a < 3; a++) {
        try { const r = await rpc("class_submit", { p_code: code(), p_row: full }); if (!r.error && r.data && r.data.ok) return r.data.id; if (r.data && r.data.err === "big") { toast("الحل كبير جداً، قلّل الصفحات أو استخدم صورة"); return null } } catch (e) {}
        await new Promise(r => setTimeout(r, 1200));
      }
      toast("تعذّر الإرسال — تأكد من الإنترنت ثم حاول مرة أخرى"); return null;
    }
    function advance(ok, m) { S.st.done.push(Object.assign({ id: S.it.id, ok: !!ok }, m && m !== "ok" ? { m } : {})); save() }
    async function answerM(O, i) {
      const it = S.it, o = O[i], ok = !!o.ok, ci = O.findIndex(x => x.ok);
      view().querySelectorAll(".opt").forEach((b, j) => { b.disabled = true; b.classList.toggle("good", j === ci); b.classList.toggle("bad", j === i && !ok) });
      const id = await submit({ choice: it.o.indexOf(o), correct: ok }); if (!id) { view().querySelectorAll(".opt").forEach(b => b.disabled = false); return }
      advance(ok);
      $("#fb").innerHTML = `<div class="fb ${ok ? "ok" : "no"}"><b>${ok ? "✔ إجابة صحيحة" : "✖ إجابة غير صحيحة"}</b>${!ok && o.why ? `<p>${o.why}</p>` : ""}
        <details ${ok ? "" : "open"}><summary>الحل</summary>${steps(it.s)}</details><button class="btn primary big" onclick="CL.snext()">التالي ⬅</button></div>`;
      math($("#fb"));
    }
    async function sendE() {
      const ink = S.ink && !S.ink.empty() ? S.ink.data() : null;
      if (!ink && !S.photo) return toast("اكتب حلك أو صوّره أولاً");
      const b = $("#wsend"); b.disabled = true; b.textContent = S.self ? "…" : "جارٍ الإرسال…";
      const id = await submit({ ink, photo: S.photo || null });
      if (!id) { b.disabled = false; b.textContent = "📤 أرسل الحل"; return }
      S.page = "sub";
      const it = S.it, wc = view().querySelector(".wcard"), photo = S.photo;
      const SS = (it.s || []).map(x => String(x).replace(/^%R:/, "")).filter(x => { x = String(x); return !(x.charAt(0) === "%" && !x.startsWith("%GRAPH")) }); let k = Math.min(1, SS.length);
      wc.classList.add("cmpw");
      wc.innerHTML = `<div class="cmp"><div class="cmpa"><div class="rvlab">✍️ حلك</div><div class="pgv" id="myv"></div></div>
          <div class="cmps"><div class="rvlab">📘 الحل النموذجي</div><div class="model" id="stp"></div>
            <div class="cmpb"><button class="btn sm" id="rv1"><img class="emi" src="icons/e/eye.webp" alt=""> اكشف الخطوة التالية</button><button class="btn sm" id="rvall">اعرض الحل كاملاً</button></div></div></div>
        <p class="cmpq"><b>${S.self ? "قارن حلك بالحل النموذجي خطوة خطوة" : "✅ وصل حلك إلى الأستاذ — قارنه بالحل النموذجي"}</b>، ثم قيّم نفسك:</p>
        <div class="selfq s3"><button class="btn ok big" data-v="ok">✔ حلي صحيح</button><button class="btn warn big" data-v="minor">⚠ خطأ بسيط</button><button class="btn no big" data-v="wrong">✖ أخطأت</button></div>
        ${S.self ? `<div class="cmpe"><button class="btn sm" id="redit">✍️ عدّل حلي</button></div>` : ""}`;
      const drawSt = () => { $("#stp").innerHTML = steps(SS.slice(0, k)) + (k < SS.length ? `<p class="small cmpn">بقي ${SS.length - k} ${SS.length - k === 1 ? "خطوة" : "خطوات"}</p>` : ""); math($("#stp")); $("#rv1").hidden = $("#rvall").hidden = k >= SS.length };
      drawSt(); $("#rv1").onclick = () => { k++; drawSt() }; $("#rvall").onclick = () => { k = SS.length; drawSt() };
      if (photo) $("#myv").innerHTML = `<img src="${photo}" alt="حلك" style="display:block;max-width:100%">`;
      else { const F = fit([], (ink && ink.s) || []); if (F) { const I = new Ink($("#myv"), { edit: false, h: F.h, bg: "lines" }); I.load(F.rv, F.h); I.h = F.h; I.resize() } }
      if ($("#redit")) $("#redit").onclick = () => { S.redo = { id: it.id, ink }; S.page = "pr"; showItem() };
      wc.querySelectorAll(".selfq button").forEach(x => x.onclick = () => {
        const m = x.dataset.v, v = m === "ok"; wc.querySelectorAll(".selfq button").forEach(y => y.disabled = true);
        if (!S.self) rpc("class_self", { p_code: code(), p_id: id, p_ok: v }).then(() => {}, () => {});
        if (v) { advance(true, m); cont(); return }
        const box = document.createElement("div"); box.className = "cmpr";
        box.innerHTML = `<p><b>${m === "minor" ? "⚠ خطأ بسيط" : "✖ لا بأس"}</b> — راجع الخطوة التي اختلفت فيها عن الحل النموذجي.</p><div class="dact"><button class="btn primary big" id="rtry">🔁 أعد المحاولة</button><button class="btn big" id="rnxt">السؤال التالي ⬅</button></div>`;
        wc.appendChild(box); box.scrollIntoView({ block: "center", behavior: "smooth" });
        $("#rtry").onclick = () => { S.redo = null; S.page = "pr"; showItem() };
        $("#rnxt").onclick = () => { advance(false, m); cont() };
      });
    }
    function cont() { if (S.self || (S.live && S.live.mode === "practice" && S.st)) showItem(); else home() }
    /* ---------- شرح الأستاذ لفصلي ---------- */
    /* شرح الأستاذ للطالب: الأفكار أولاً، وداخل كل فكرة الأسئلة التي شُرحت — الحل يظهر عند الطلب، مع «شاهد الحل يُكتب» */
    function segs(b, L) { /* تقسيم صفحات السبورة إلى مقاطع: لكل سؤال مُدرج جزؤه من الصفحة (من السؤال إلى الذي بعده) */
      const out = [], seen = {};
      (b.pages || []).forEach(p => {
        const IM = (p.q || []).filter(x => x.src), imIn = (t, e, off) => IM.filter(x => x.y >= t - 5 && x.y < e - 5).map(x => Object.assign({}, x, { y: x.y - off }));
        const S0 = p.s || [], Q = (p.q || []).filter(x => !x.src).slice().sort((x, y) => x.y - y.y), minY = st => { let m = 1e9; for (let i = 1; i < st.p.length; i += 2) m = Math.min(m, st.p[i]); return m };
        if (!S0.length && !Q.length && !IM.length) return;
        if (!Q.length) { out.push({ id: null, t: "شرح", page: p }); return }
        const head = S0.filter(st => minY(st) < Q[0].y - 5);
        const hIm = imIn(-1e9, Q[0].y, 0); if (head.length || hIm.length) out.push({ id: null, t: "شرح", page: { h: Q[0].y, s: head, bg: p.bg, q: hIm } });
        Q.forEach((q, i) => {
          const top = q.y, end = i + 1 < Q.length ? Q[i + 1].y : (p.h || top + 800);
          const ss = S0.filter(st => { const m = minY(st); return m >= top - 5 && m < end - 5 }).map(st => Object.assign({}, st, { p: st.p.map((v, j) => j % 2 ? v - top : v) }));
          const qq = (L && L.mz && L.mz.q[q.id]) || {}, again = seen[q.id]; seen[q.id] = 1;
          out.push({ id: q.id, l: qq.l, t: "س" + (qq.l || "") + (again ? " — تكملة" : ""), q: qq.q || "", n: ss.length, page: { h: end - top, s: ss, bg: p.bg, q: [{ id: q.id, y: 0, hh: q.hh }].concat(imIn(top, end, top)) } });
        });
      });
      return out;
    }
    /* قائمة الدروس التي شرحها الأستاذ لفصل الطالب */
    async function slist() {
      S.page = "slist"; bar("شاهد الشرح", SBACK);
      view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
      const R0 = await Promise.all(LESSONS.map(n => rpc("class_boards_for", { p_code: code(), p_lesson: n }).then(r => ({ n, k: (r.data || []).length }), () => ({ n, k: 0 }))));
      const has = R0.filter(x => x.k); const FR = await rpc("class_boards_for", { p_code: code(), p_lesson: "free" }).then(r => r.data || [], () => []); S._fr = FR;
      const frH = FR.length ? `<h2 class="pt2">🧑‍🏫 سبورات الأستاذ</h2><div class="bgrid igrid lv1">${FR.map((b, k) => `<button class="card bidea" style="--uc:#6d28d9" onclick="CL.sfree(${k})"><b>${esc(b.qid || "سبورة")}</b><small>${(b.pages || []).length} ${(b.pages || []).length === 1 ? "صفحة" : "صفحات"}</small></button>`).join("")}</div>` : "";
      if (FR.length && !has.length) { view().innerHTML = frH; return }
      view().innerHTML = frH + (has.length ? `<h2 class="pt2">📒 اختر الدرس</h2><div class="bgrid igrid lv1">` + has.map(x => `<button class="card bidea" style="--uc:${ucol(x.n)}" onclick="CL.sboards('${x.n}')"><b>الدرس ${x.n}: ${esc(lessonTitle(x.n))}</b><small>${"🎬 شاهد شرح الأستاذ"}</small><span class="go">‹</span></button>`).join("") + `</div>`
        : `<div class="card center"><p>لم يحفظ الأستاذ شرحاً لفصلك بعد.</p></div>`);
    }
    async function spdf(title, items) { /* «📄 حمّل PDF»: تُرسم صفحات الشرح ثم نافذة الطباعة ← حفظ كـ PDF */
      let d = $("#pdfp"); if (d) d.remove(); d = document.createElement("div"); d.id = "pdfp"; document.body.appendChild(d);
      d.innerHTML = `<h1 class="pdft">${esc(title)}</h1>` + items.map((x, i) => `<section class="pdfs">${x.label ? `<h3>${esc(x.label)}</h3>` : ""}<div class="pdfv" data-i="${i}"></div></section>`).join("");
      d.querySelectorAll(".pdfv").forEach(el => { const x = items[+el.dataset.i]; try { Ink.view(el, x.page, Object.assign({ bg: x.page.bg || "grid" }, x.opt || {})) } catch (e) {} });
      try { math(d) } catch (e) {}
      document.body.classList.add("pdfing"); toast("اختر «حفظ كـ PDF» من نافذة الطباعة");
      const done = () => { document.body.classList.remove("pdfing"); const e = $("#pdfp"); if (e) e.remove(); removeEventListener("afterprint", done) };
      addEventListener("afterprint", done); setTimeout(() => { print(); setTimeout(() => { if (!matchMedia("print").matches) done() }, 1500) }, 400);
    }
    function sfree(k) { const b = (S._fr || [])[k]; if (!b) return slist(); S.page = "boards"; bar("🧑‍🏫 " + (b.qid || "سبورة الأستاذ"), () => CL.slist());
      view().innerHTML = `<div class="crow"><button class="btn sm" id="spdf">📄 حمّل PDF</button></div><div class="fbview">${(b.pages || []).map((p, i) => `<div class="card"><p class="small">صفحة ${i + 1}</p><div class="fbv" data-i="${i}"></div></div>`).join("")}</div>`;
      view().querySelectorAll(".fbv").forEach(el => { const p = b.pages[+el.dataset.i]; try { Ink.view(el, p, { bg: p.bg || "grid" }) } catch (e) {} });
      $("#spdf").onclick = () => spdf(b.qid || "سبورة الأستاذ", (b.pages || []).map((p, i) => ({ label: (b.pages.length > 1 ? "صفحة " + (i + 1) : ""), page: p }))) }
    async function boards(n, g, focus) {
      S.page = "boards"; bar("شاهد الشرح — الدرس " + n, g == null ? () => CL.slist() : () => CL.sboards(n));
      view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
      if (!S._bd || S._bd.n !== n || g == null) { const [r, L] = await Promise.all([rpc("class_boards_for", { p_code: code(), p_lesson: n }), lesson(n)]); S._bd = { n, rows: r.data || [], L } }
      const { rows, L } = S._bd, G = groups(L);
      if (!rows.length) { view().innerHTML = `<div class="card center"><p>لم يُحفظ شرح لفصلك في هذا الدرس بعد.</p></div>`; return }
      let sg, head, secs = null;
      if (g == null || g === "all") { /* كل ما شرحه الأستاذ في الدرس — مرتّباً بترتيب أسئلة الملزمة مهما كانت الحصة التي شُرح فيها */
        const ord = {}; G.forEach((Gx, gi) => Gx.qs.forEach((q, k) => ord[q.id] = gi * 1000 + k));
        const RS0 = rows.slice().sort((x, y) => String(x.at || "").localeCompare(String(y.at || "")));
        const qs = [], loose = [];
        RS0.forEach((b, ri) => { let pre = []; segs(b, L).forEach((x, k) => { const y = Object.assign({ _g: b.g, _k: ri * 1000 + k }, x); if (!y.id) pre.push(y); else { y._pre = pre; pre = []; qs.push(y) } }); loose.push(...pre) });
        qs.sort((a, b) => ((ord[a.id] ?? 9e6) - (ord[b.id] ?? 9e6)) || (a._k - b._k));
        sg = []; secs = []; let cur = null;
        qs.forEach(x => { const gi = ord[x.id] != null ? Math.floor(ord[x.id] / 1000) : -1, t = gi >= 0 && G[gi] ? G[gi].t : "أسئلة أخرى";
          if (!cur || cur.t !== t) { cur = { t, ix: [] }; secs.push(cur) } x._pre.forEach(y => { cur.ix.push(sg.length); sg.push(y) }); cur.ix.push(sg.length); sg.push(x) });
        if (loose.length) { cur = { t: "📖 شرح عام", ix: [] }; secs.push(cur); loose.forEach(y => { cur.ix.push(sg.length); sg.push(y) }) }
        const vids = rows.filter(r => r.video);
        head = `<div class="card bcard lv1" style="--uc:${ucol(n)}"><small class="bcl">الدرس ${esc(n)} · ${esc(lessonTitle(n))}</small><h3>🎬 شرح الأستاذ لهذا الدرس</h3><p class="small">${qs.length ? new Set(qs.map(x => x.id)).size + " سؤالاً مشروحاً، مرتّبة بترتيب الملزمة" : "شرح الأستاذ"}</p>${vids.map(r => `<a class="btn" target="_blank" rel="noopener" href="${esc(r.video)}">🎬 فيديو الشرح</a>`).join(" ")}</div>`;
        g = "all";
      } else {
        const b = rows.find(x => x.g === g); if (!b) return boards(n);
        const Gx = G[b.g], RS = rows.slice().sort((x, y) => x.g - y.g); sg = segs(b, L);
        head = `<div class="card bcard lv1" style="--uc:${ucol(n)}"><small class="bcl">الدرس ${esc(n)} · ${esc(lessonTitle(n))}</small><h3>الفكرة ${b.g + 1}: ${esc(Gx ? Gx.t : "")}</h3>${b.video ? `<a class="btn" target="_blank" rel="noopener" href="${esc(b.video)}">🎬 فيديو الشرح</a>` : ""}
          ${RS.length > 1 ? `<div class="bchips">${RS.map(r => `<button class="bchip ${r.g === g ? "on" : ""}" onclick="CL.sboards('${n}', ${r.g})">${esc(G[r.g] ? G[r.g].t : "الفكرة " + (r.g + 1))}</button>`).join("")}</div>` : ""}</div>`;
      }
      if (!sg.length) { view().innerHTML = `<div class="card center"><p>لم يُحفظ شرح لفصلك في هذا الدرس بعد.</p></div>`; return }
      const sk = i => "cl_seen_" + code() + "_" + n + "_" + (sg[i]._g ?? g) + "_" + (sg[i].id || "h" + i), seen = i => !!LS.get(sk(i), null);
      const tile = (x, i) => `<button class="btile ${x.id ? "" : "wide"} ${seen(i) ? "seen" : ""}" data-i="${i}"><span class="qn">${esc(x.id ? x.t : "📖 شرح")}</span>${seen(i) ? `<i class="bok">✓</i>` : ""}
          ${x.q ? `<span class="bqt">${noOpts(x.q)}</span>` : `<span class="bqt bmut">شرح الأستاذ</span>`}<span class="bgo"><img class="emi" src="icons/e/eye.webp" alt=""> الحل</span></button>`;
      head = head.replace(/<\/div>$/, `<button class="btn sm" id="spdf">📄 حمّل PDF</button></div>`);
      view().innerHTML = head + (secs ? secs.map(sc => `<h3 class="pt2 bsec">${esc(sc.t)}</h3><div class="bgrid lv2" style="--uc:${ucol(n)}">${sc.ix.map(i => tile(sg[i], i)).join("")}</div>`).join("")
        : `<div class="bgrid lv2" style="--uc:${ucol(n)}">${sg.map(tile).join("")}</div>`);
      math(view());
      const open = i => {
        const x = sg[i]; let d = $("#bov"); if (!d) { d = document.createElement("div"); d.id = "bov"; d.className = "bov"; document.body.appendChild(d) }
        LS.set(sk(i), 1); const t = view().querySelector(`.btile[data-i="${i}"]`); if (t && !t.classList.contains("seen")) { t.classList.add("seen"); t.querySelector(".qn").insertAdjacentHTML("afterend", `<i class="bok">✓</i>`) }
        d.innerHTML = `<div class="bovh"><b>${esc(x.id ? x.t : "شرح")}</b><span class="bovc">${i + 1} / ${sg.length}</span>
            <button class="btn sm" data-rp>▶ شاهد الحل يُكتب</button>
            <span class="bovn"><button class="btn sm" data-p ${i ? "" : "disabled"}>➡ السابق</button><button class="btn sm" data-n ${i < sg.length - 1 ? "" : "disabled"}>التالي ⬅</button></span>
            <button class="btn sm bovx" data-x>✕</button></div><div class="bovb"><div class="pgv"></div></div>`;
        d.hidden = false; document.body.style.overflow = "hidden";
        const I = Ink.view(d.querySelector(".pgv"), x.page, { bg: x.page.bg || "grid", crop: true, bhtml: y => qBlkS(L, y.id), bmath: math });
        d.querySelector("[data-rp]").onclick = e => { e.target.disabled = true; I.replay(() => e.target.disabled = false) };
        d.querySelector("[data-p]").onclick = () => i && open(i - 1); d.querySelector("[data-n]").onclick = () => i < sg.length - 1 && open(i + 1);
        d.querySelector("[data-x]").onclick = close; S._bk = e => { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft" && i < sg.length - 1) open(i + 1); else if (e.key === "ArrowRight" && i) open(i - 1) };
      };
      const close = () => { const d = $("#bov"); if (d) { d.hidden = true; d.innerHTML = "" } document.body.style.overflow = ""; S._bk = null };
      if (!S._bkOn) { S._bkOn = 1; document.addEventListener("keydown", e => S._bk && S._bk(e)) }
      view().querySelectorAll(".btile").forEach(t => t.onclick = () => open(+t.dataset.i));
      if ($("#spdf")) $("#spdf").onclick = () => spdf("شرح الأستاذ — الدرس " + n + " · " + lessonTitle(n), sg.map(x => ({ label: x.id ? x.t : "شرح", page: x.page, opt: { crop: true, bhtml: y => qBlkS(L, y.id), bmath: math } })));
      if (focus) { const i = sg.findIndex(x => x.id === focus); if (i >= 0) open(i) }
    }
    /* ---------- تصحيحاتي ---------- */
    /* قصّ الإجابة على حدود الكتابة (كتابة الطالب + قلم الأستاذ) وتكبيرها لتملأ العرض */
    function fit(base, rvs) {
      const all = base.concat(rvs); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const st of all) for (let i = 0; i + 1 < st.p.length; i += 2) { x0 = Math.min(x0, st.p[i]); x1 = Math.max(x1, st.p[i]); y0 = Math.min(y0, st.p[i + 1]); y1 = Math.max(y1, st.p[i + 1]) }
      if (x0 > x1) return null;
      const pad = 40, bw = x1 - x0 + 2 * pad, bh = y1 - y0 + 2 * pad, f = Math.max(1, Math.min(1000 / bw, 1.6)), ox = (1000 - bw * f) / 2;
      const tr = st => Object.assign({}, st, { p: st.p.map((v, i) => i % 2 ? (v - y0 + pad) * f : (v - x0 + pad) * f + ox), w: (st.w || 3) * Math.min(f, 1.6) });
      return { base: base.map(tr), rv: rvs.map(tr), h: Math.max(200, Math.round(bh * f)) };
    }
    function ideaOf(L, s) {
      const q = String(s.qid || ""), m = q.match(/^ex:(\d+):/); if (m) return +m[1];
      const z = q.match(/^mz:([^:]+)/); if (z && L.mz && L.mz.q[z[1]] && L.mz.q[z[1]].idea) return L.mz.q[z[1]].idea;
      const G = groups(L)[s.g]; return G ? ideasOf(G)[0] || 1 : 1;
    }
    const MST = { ok: ["✔", "صحيح"], minor: ["⚠", "خطأ بسيط"], wrong: ["✖", "خطأ"], wait: ["⏳", "لم يُصحَّح بعد"] };
    async function mine() {
      S.page = "mine"; S.newRev = 0; bar("ردّ الأستاذ", SBACK);
      view().innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
      const all = [];
      const RR = await Promise.all(LESSONS.map(n => rpc("class_my_subs", { p_code: code(), p_lesson: n }).then(r => ({ n, d: r.data || [] }), () => ({ n, d: [] }))));
      for (const x of RR) if (x.d.length) { const L = await lesson(x.n); x.d.forEach(s => { s.at = s.at || s.created_at; all.push({ s, L, n: x.n }) }) }
      if (!all.length) { view().innerHTML = `<div class="card center"><p>لا توجد حلول مقالية بعد.</p></div>`; return }
      all.sort((a, b) => String(b.s.at || "").localeCompare(String(a.s.at || "")));
      all.forEach(x => x.st = x.s.review && x.s.review.m ? x.s.review.m : "wait");
      const done = all.filter(x => x.st !== "wait"), got = done.reduce((t, x) => t + (x.s.review.sc != null ? +x.s.review.sc : x.st === "ok" ? 3 : 0), 0), cnt = k => all.filter(x => x.st === k).length;
      const dt = t => { if (!t) return ""; try { return new Date(t).toLocaleDateString("ar-QA-u-nu-latn", { weekday: "long", day: "numeric", month: "long" }) } catch (e) { return "" } };
      S.mf = S.mf || "all";
      view().innerHTML = `<div class="card msum"><div class="msh"><div><h2>✍️ حلولك المقالية وتصحيح الأستاذ</h2><small>من حصص الحصة التفاعلية · آخر حل: ${dt(all[0].s.at)}</small></div>
          ${done.length ? `<div class="mtot"><b>${got}</b><span>/ ${done.length * 3}</span><small>مجموع درجاتك فيما صُحِّح</small></div>` : ""}</div>
          <div class="mfil">${[["all", "📋", "الكل", all.length], ["ok", "✔", "صحيح", cnt("ok")], ["minor", "⚠", "خطأ بسيط", cnt("minor")], ["wrong", "✖", "خطأ", cnt("wrong")], ["wait", "⏳", "لم يُصحَّح", cnt("wait")]].filter(f => f[0] === "all" || f[3])
            .map(f => `<button class="mf ${f[0]} ${S.mf === f[0] ? "on" : ""}" data-f="${f[0]}">${f[1]} ${f[2]} <b>${f[3]}</b></button>`).join("")}</div></div>
        <nav class="mnum" id="mnum"></nav><div id="mlist"></div>`;
      const draw = () => {
        const L2 = all.map((x, i) => Object.assign(x, { i })).filter(x => S.mf === "all" || x.st === S.mf);
        $("#mnum").innerHTML = L2.map(x => `<button class="mn ${x.st}" data-i="${x.i}" title="${MST[x.st][1]}">${x.i + 1}</button>`).join("");
        $("#mlist").innerHTML = L2.map(({ s, L, n, st, i }) => { const it = pool(L, s.g, null).E.find(x => x.id === s.qid), rv = s.review || {}, k = ideaOf(L, s), open = st === "minor" || st === "wrong";
          return `<div class="card mcard st-${st}" id="mq${i}"><div class="mh"><span class="mno">س${i + 1}</span><div class="mht"><b>الدرس ${n} · ${esc((groups(L)[s.g] || {}).t || "")}</b><small>${dt(s.at)}</small></div>
              <span class="rvt ${st}">${MST[st][0]} ${MST[st][1]}${rv.sc != null ? ` · <b>${rv.sc}/3</b>` : ""}</span></div>
            ${it ? `<div class="qq">${it.q}</div>` : ""}
            <div class="mgrid ${open ? "two" : ""}"><div class="mans"><div class="mlab">إجابتك${rv.ink ? ` <span class="small">· وتصحيح الأستاذ بالأحمر</span>` : ""}</div><div class="pgv mv" id="mv${i}"></div>
                ${rv.note ? `<div class="mnote">💬 <b>ملاحظة الأستاذ:</b> ${esc(rv.note)}</div>` : ""}
                <div class="mact"><button class="btn sm" data-full="${i}">⛶ الصفحة كاملة</button><a class="btn sm" href="index.html#/t/${n}/${k}/1">🔁 تدرّب على نفس الفكرة</a></div></div>
              ${it ? (open ? `<div class="msol"><div class="mlab">📘 حل الأستاذ النموذجي</div>${steps(it.s)}</div>` : `<details class="msol"><summary>📘 حل الأستاذ النموذجي</summary>${steps(it.s)}</details>`) : ""}</div></div>` }).join("") || `<p class="empty">لا توجد أسئلة في هذا التصنيف.</p>`;
        math($("#mlist"));
        L2.forEach(({ s, i }) => paint(s, $("#mv" + i), false));
        $("#mnum").querySelectorAll(".mn").forEach(b => b.onclick = () => { const el = $("#mq" + b.dataset.i); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 120, behavior: "smooth" }) });
        $("#mlist").querySelectorAll("[data-full]").forEach(b => b.onclick = () => { const x = all[+b.dataset.full], host = $("#mv" + x.i), full = !host.classList.contains("full");
          host.classList.toggle("full", full); b.textContent = full ? "🔍 اعرض الكتابة فقط" : "⛶ الصفحة كاملة"; paint(x.s, host, full) });
      };
      function paint(s, host, full) {
        const rv = s.review || {}, rs = (rv.ink && rv.ink.s) || [], bs = (s.ink && s.ink.s) || [];
        const F = !full && !s.photo ? fit(bs, rs) : null;
        if (F) { const I = new Ink(host, { edit: false, h: F.h, bg: "lines" }); I.setBase(F.base, F.h); I.load(F.rv, F.h); I.h = F.h; I.resize(); return }
        const I = new Ink(host, { edit: false, h: (s.ink && s.ink.h) || 500, bg: s.photo ? "plain" : "lines" });
        if (s.ink) I.setBase(bs, s.ink.h); if (s.photo) I.setImage(s.photo); if (rv.ink) I.load(rs, Math.max(I.h, rv.ink.h || 0));
      }
      view().querySelectorAll(".mf").forEach(b => b.onclick = () => { S.mf = b.dataset.f; view().querySelectorAll(".mf").forEach(x => x.classList.toggle("on", x === b)); draw() });
      draw();
    }
    return {
      start,
      next: () => cont(),
      home: () => { if (S.live && S.live.mode === "practice") showItem(); else home() },
      goHome: home, boards, slist, sfree, mine, sself, selfPractice, selfEnd,
      out: async () => { if (!confirm("تسجيل الخروج من الحصة التفاعلية؟")) return; clearInterval(S.pollT); await B.logout(); location.href = "index.html" }
    };
  })();

  window.CL = Object.assign({}, {
    tout: () => Teacher.tout(), enable: v => Teacher.enable(v), cadd: () => Teacher.cadd(), crename: i => Teacher.crename(i), copen: i => Teacher.copen(i), cpick: i => Teacher.cpick(i), cout: c => Teacher.cout(c), cdel: i => Teacher.cdel(i), sdel: c => Teacher.sdel(c),
    side: () => Teacher.side(), done: () => Teacher.done(), scr: d => window.scrollBy({ top: d * Math.round(innerHeight * .6), behavior: "smooth" }), pickQ: i => Teacher.pickQ(i), goQ: (g, i) => Teacher.goQ(g, i), qstep: d => Teacher.qstep(d), fbNew: () => Teacher.fbNew(), hwPg: p => Teacher.hwPg(p), hwCls: (c, o) => Teacher.hwCls(c, o), hwSave: () => Teacher.hwSave(), hwDel: i => Teacher.hwDel(i), hwQuiz: () => Teacher.hwQuiz(), hwStat: i => Teacher.hwStat(i), fbFromSess: () => Teacher.fbFromSess(), fbDel: i => Teacher.fbDel(i), bot: f => Teacher.bot(f), pdup: () => Teacher.pdup(), fbPdup: () => Teacher.fbPdup(), bdel1: (c, n, g) => Teacher.bdel1(c, n, g), bdelL: (c, n) => Teacher.bdelL(c, n), bdelAll: c => Teacher.bdelAll(c), fbTitle: v => Teacher.fbTitle(v), fbBg: v => Teacher.fbBg(v), fbPage: i => Teacher.fbPage(i), fbPdel: () => Teacher.fbPdel(), fbBc: () => Teacher.fbBc(), fbMore: () => Teacher.fbMore(), fs: () => Teacher.fs(), fbShare: (c, o) => Teacher.fbShare(c, o), fbPdf: () => Teacher.fbPdf(), qmenu: () => Teacher.qmenu(), more: () => Teacher.more(), qfold: () => Teacher.qfold(), top: () => Teacher.top(), page: i => Teacher.page(i), pdel: () => Teacher.pdel(), sendDlg: () => Teacher.sendDlg(), dlgx: () => Teacher.dlgx(), mon: v => Teacher.mon(v), rev: i => Teacher.rev(i), stu: c => Teacher.stu(c),
    chide: c => Teacher.chide(c), tostu: c => Teacher.tostu(c), rvq: i => Teacher.rvq(i),
    mtab: t => Teacher.mtab(t), stopPr: () => Teacher.stopPr(), next: () => Teacher.next(), endLive: c => Teacher.endLive(c),
    go: async url => { try { await Teacher.flush() } catch (e) {} location.href = url },
    snext: () => Student.next(), spr: () => Student.next(), shome: () => Student.goHome(), sboards: (n, g) => Student.boards(n, g), slist: () => Student.slist(), sfree: k => Student.sfree(k), smine: () => Student.mine(), sself: () => Student.sself(), sself2: (n, g) => Student.selfPractice(n, g), sselfEnd: () => Student.selfEnd(), sout: () => Student.out()
  });
  /* التحديث التلقائي: عند وجود نسخة جديدة تُفعَّل فوراً وتُعاد الصفحة (إلا أثناء الكتابة على السبورة) */
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").then(reg => {
      const go = w => w && w.postMessage("skip");
      if (reg.waiting) go(reg.waiting);
      reg.addEventListener("updatefound", () => { const w = reg.installing; w && w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) go(w) }) });
      setInterval(() => reg.update().catch(() => {}), 30 * 60000);
    }).catch(() => {});
    let rl = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (rl) return; rl = true;
      if (/^#\/s\//.test(location.hash)) { const t = document.getElementById("toast"); if (t) { t.textContent = "وصل تحديث جديد — سيُطبَّق عند خروجك من السبورة"; t.hidden = false } window.addEventListener("hashchange", () => location.reload(), { once: true }) }
      else location.reload() });
  }
  boot();
})();
