/* لوحة المعلم (المرحلة الأولى): إضافة الطلاب وإنشاء رموزهم وإيقافهم */
(function () {
"use strict";
const C = window.IMTIYAZ_CONFIG, $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const view = $("#view");
/* ================= Supabase: نتائج الطلاب ================= */
const SBC = C.supabase || {};
const hasSB = !!(SBC.url && SBC.key && window.supabase && window.supabase.createClient);
if (hasSB) { sbTeacher(); return }
function sbTeacher() {
  /* نفس الجلسة المحفوظة عند دخول المعلم من صفحة الدخول */
  const sb = window.supabase.createClient(SBC.url, SBC.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "imz-teacher-auth" } });
  const TABLE = SBC.table || "student_responses";
  const fmtD = d => { try { return new Date(d).toLocaleString("ar-QA-u-nu-latn", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) } catch (e) { return d } };
  const typeOf = r => (r.answers && r.answers.type) || "";
  const cls = v => v >= 80 ? "hi" : v >= 50 ? "mid" : "lo";
  let ROWS = [], F = { s: "", t: "", q: "" };
  $("#out").onclick = async () => { if (!confirm("تسجيل خروج المعلم من لوحة المعلم والمنصة والحصة التفاعلية؟")) return; try { await sb.auth.signOut() } catch (e) {} try { localStorage.removeItem("imz-teacher-auth"); sessionStorage.removeItem("imz_tmode") } catch (e) {} location.href = "index.html" };
  const _tt = $("#ttabs"); if (_tt) _tt.hidden = true;
  sb.auth.getSession().then(({ data }) => { if (data && data.session) { $("#out").hidden = false;  start() } else location.replace("index.html?login=t") });
  function loginForm(err) {
    $("#out").hidden = true; 
    view.innerHTML = `<div class="card" style="max-width:420px;margin:30px auto"><h1 class="pt"><img class="emi" src="icons/teacher.webp" alt=""> دخول المعلم</h1>
      <form id="tf"><label class="small">البريد الإلكتروني</label><input class="inp" id="em" type="email" dir="ltr" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
      <label class="small" style="margin-top:8px;display:block">كلمة المرور</label><div class="pwrap"><input class="inp" id="pw" type="password" dir="ltr" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required><button type="button" class="peye" id="peye" aria-label="إظهار كلمة المرور"><img class="eyi" src="icons/e/eye.webp" alt=""></button></div>
      <div class="err" id="er">${esc(err || "")}</div><button class="btn primary block lg" id="tb" style="margin-top:8px">دخول</button></form>
      <p class="small" style="text-align:center;margin-top:10px"><a href="index.html">← دخول الطلاب</a></p></div>`;
    $("#peye").onclick = () => { const i = $("#pw"); i.type = i.type === "password" ? "text" : "password"; $("#peye").innerHTML = i.type === "password" ? '<img class="eyi" src="icons/e/eye.webp" alt="">' : '<img class="eyi" src="icons/e/eyeoff.webp" alt="">' };
    $("#tf").onsubmit = async e => { e.preventDefault(); $("#tb").disabled = true;
      const { error } = await sb.auth.signInWithPassword({ email: $("#em").value.replace(/\s+/g, "").toLowerCase(), password: $("#pw").value.replace(/^\s+|\s+$/g, "") });
      if (error) { loginForm(/invalid|credentials/i.test(error.message) ? "البريد أو كلمة المرور غير صحيحة." : /confirm/i.test(error.message) ? "الحساب غير مؤكَّد — فعّل Auto Confirm أو أكّد البريد في Supabase." : error.message); return }
      $("#out").hidden = false;  start() };
  }
  function start() {
  if (C.teacherPin && sessionStorage.getItem("imz_tpin") !== C.teacherPin) {
    view.innerHTML = `<div class="card" style="max-width:380px;margin:30px auto"><h1 class="pt">دخول المعلم</h1><form id="pf"><input class="inp" id="pin" type="password" dir="ltr" placeholder="الرمز" autofocus><div class="err" id="pe"></div><button class="btn primary block lg" style="margin-top:8px">دخول</button></form></div>`;
    $("#pf").onsubmit = e => { e.preventDefault(); if ($("#pin").value === C.teacherPin) { sessionStorage.setItem("imz_tpin", C.teacherPin); start() } else $("#pe").textContent = "الرمز غير صحيح." };
    return;
  }
  async function load() {
    view.innerHTML = `<p class="empty">جارٍ تحميل النتائج…</p>`;
    const { data, error } = await sb.from(TABLE).select("*").order("created_at", { ascending: false }).limit(5000);
    if (error) {
      view.innerHTML = `<div class="card"><h1 class="pt">تعذّر تحميل النتائج</h1><p class="ltr small">${esc(error.message || error)}</p>
        <p>تحقق من: رابط المشروع والمفتاح في <b>js/config.js</b>، واسم الجدول <b>${esc(TABLE)}</b>، وأن صلاحية القراءة (select) ممنوحة للمستخدمين المسجّلين (authenticated).</p>
        <button class="btn primary" id="rl">↻ إعادة المحاولة</button></div>`; $("#rl").onclick = load; return;
    }
    ROWS = data || []; draw();
  }
  function filtered() {
    const q = F.q.trim();
    return ROWS.filter(r => (!F.s || r.student_name === F.s) && (!F.t || typeOf(r) === F.t) && (!q || (r.worksheet_title || "").includes(q) || (r.student_name || "").includes(q)));
  }
  function draw() {
    const R = filtered(), names = [...new Set(ROWS.map(r => r.student_name))].sort((a, b) => (a || "").localeCompare(b || "", "ar"));
    const avg = R.length ? Math.round(R.reduce((a, r) => a + (+r.score || 0), 0) / R.length) : 0;
    const by = {}; R.forEach(r => { const k = r.student_name || "—"; const o = by[k] || (by[k] = { n: 0, sum: 0, best: 0, last: r.created_at, grade: r.grade }); o.n++; o.sum += +r.score || 0; o.best = Math.max(o.best, +r.score || 0) });
    view.innerHTML = `<div class="card"><div class="trow"><h1 class="pt" style="margin:0">📊 نتائج الطلاب</h1><span class="tsp"></span>
        <button class="btn" id="csv">⬇️ تصدير CSV</button><button class="btn primary" id="rf">↻ تحديث</button></div>
      <div class="tfil"><select class="inp" id="fs"><option value="">كل الطلاب</option>${names.map(n => `<option ${n === F.s ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
        <select class="inp" id="ft"><option value="">كل الأنواع</option><option value="quiz" ${F.t === "quiz" ? "selected" : ""}>اختبارات المنصة القصيرة</option><option value="exam" ${F.t === "exam" ? "selected" : ""}>اختبارات سابقة</option></select>
        <input class="inp" id="fq" placeholder="بحث في العنوان أو الاسم" value="${esc(F.q)}"></div>
      <div class="kpis"><div><b>${R.length}</b><span>نتيجة</span></div><div><b>${Object.keys(by).length}</b><span>طالب</span></div><div><b>${avg}%</b><span>متوسط الدرجات</span></div></div></div>
    <div class="card"><h2 class="pt" style="font-size:1.1rem">ملخص كل طالب</h2><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الطالب</th><th class="hide-m">الشعبة</th><th>عدد المحاولات</th><th>المتوسط</th><th>الأعلى</th><th>آخر نشاط</th></tr></thead><tbody>
      ${Object.entries(by).sort((a, b) => a[0].localeCompare(b[0], "ar")).map(([n, o]) => { const a = Math.round(o.sum / o.n); return `<tr><td><a href="#" data-s="${esc(n)}"><b>${esc(n)}</b></a></td><td class="hide-m small">${esc(o.grade || "—")}</td><td>${o.n}</td><td><span class="sc ${cls(a)}">${a}%</span></td><td>${Math.round(o.best)}%</td><td class="small">${esc(fmtD(o.last))}</td></tr>` }).join("") || `<tr><td colspan="6" class="empty">لا توجد نتائج بعد.</td></tr>`}
    </tbody></table></div></div>
    <div class="card"><h2 class="pt" style="font-size:1.1rem">كل النتائج (الأحدث أولاً)</h2><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>التاريخ</th><th>الطالب</th><th>الاختبار</th><th>الدرجة</th><th></th></tr></thead><tbody>
      ${R.slice(0, 500).map((r, i) => { const a = r.answers || {}; return `<tr><td class="small">${esc(fmtD(r.created_at))}</td><td><b>${esc(r.student_name)}</b></td><td>${esc(r.worksheet_title)}</td>
        <td><span class="sc ${cls(+r.score || 0)}">${Math.round(+r.score || 0)}%</span>${a.total != null ? `<div class="small">${a.correct != null ? a.correct : a.right} من ${a.total}</div>` : ""}</td>
        <td><button class="btn" data-d="${i}">التفاصيل</button></td></tr><tr class="det" id="d${i}" hidden><td colspan="5">${detail(r)}</td></tr>` }).join("") || `<tr><td colspan="5" class="empty">لا توجد نتائج مطابقة.</td></tr>`}
    </tbody></table></div>${R.length > 500 ? `<p class="small">يُعرض أحدث 500 نتيجة — استخدم التصفية أو التصدير لرؤية الباقي.</p>` : ""}</div>`;
    $("#rf").onclick = load; $("#csv").onclick = () => csv(R);
    $("#fs").onchange = e => { F.s = e.target.value; draw() }; $("#ft").onchange = e => { F.t = e.target.value; draw() };
    $("#fq").oninput = e => { F.q = e.target.value; clearTimeout(draw._t); draw._t = setTimeout(() => { draw(); const q = $("#fq"); q.focus(); q.setSelectionRange(q.value.length, q.value.length) }, 350) };
    view.querySelectorAll("[data-s]").forEach(a => a.onclick = e => { e.preventDefault(); F.s = a.dataset.s; draw(); window.scrollTo(0, 0) });
    view.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { const d = $("#d" + b.dataset.d); d.hidden = !d.hidden; b.textContent = d.hidden ? "التفاصيل" : "إخفاء" });
  }
  function detail(r) {
    const a = r.answers || {}, it = a.items || [];
    const info = [a.type === "quiz" ? "اختبار قصير في المنصة" : a.type === "exam" ? "أسئلة الاختبارات السابقة" : "", a.lesson ? "الدرس " + a.lesson : a.unit ? "الوحدة " + a.unit : "",
      a.pass != null ? (a.pass ? "✅ ناجح" : "❌ لم ينجح") : "", a.timed ? "⏱️ بمؤقت" : "", a.tried != null ? "حلّ " + a.tried + " من " + a.total : "", a.code ? "الرمز: " + a.code : "", r.grade ? "الشعبة: " + r.grade : ""].filter(Boolean);
    const chips = it.map((x, k) => { const ok = x.ok === true || x.state === "right", bad = x.ok === false || x.state === "wrong";
      return `<span class="qc ${ok ? "ok" : bad ? "no" : ""}" title="${esc(x.id || "")}">${k + 1}${x.idea ? "·ف" + x.idea : ""} ${ok ? "✓" : bad ? (x.pick == null && x.ok === false ? "—" : "✗") : x.state === "done" ? '<img class="emi" src="icons/e/eye.webp" alt="">' : "·"}</span>` }).join("");
    return `<div class="small">${info.map(esc).join(" · ")}</div>${chips ? `<div class="qchips">${chips}</div>` : ""}`;
  }
  function csv(R) {
    const cols = ["created_at", "student_name", "grade", "worksheet_title", "score", "correct", "total"];
    const line = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const body = R.map(r => { const a = r.answers || {}; return [r.created_at, r.student_name, r.grade, r.worksheet_title, Math.round(+r.score || 0), a.correct != null ? a.correct : a.right, a.total].map(line).join(",") }).join("\r\n");
    const blob = new Blob(["\ufeff" + cols.join(",") + "\r\n" + body], { type: "text/csv;charset=utf-8" });
    const l = document.createElement("a"); l.href = URL.createObjectURL(blob); l.download = "imtiyaz-results-" + new Date().toISOString().slice(0, 10) + ".csv"; l.click();
  }
  /* تبويبان: متابعة الطلاب (جديد) + نتائج الاختبارات */
  /* الصفحة الرئيسية للمعلم: أيقونات فقط، وكل أيقونة تفتح صفحتها مباشرة */
  let TAB = "h", TOPT = null; /* لوحة المعلم تفتح دائماً على الأيقونات الأربع */
  /* رابط مباشر من الحصة التفاعلية: teacher.html#w/new/test/<الفصل> */
  { const m = location.hash.match(/^#w(?:\/new\/(test|hw)(?:\/([\w-]+))?)?$/); if (m) { TAB = "w"; TOPT = m[1] ? { new: m[1], cls: m[2] || null } : null; history.replaceState(null, "", location.pathname) } }
  { const m = location.hash.match(/^#g(?:\/([\w-]+))?$/); if (m) { TAB = "w"; TOPT = { grade: true, aid: m[1] || null }; history.replaceState(null, "", location.pathname) } }
  let FCLS = null; { const m = location.hash.match(/^#s\/f\/([\w-]+)$/); if (m) { TAB = "s"; FCLS = m[1]; history.replaceState(null, "", location.pathname) } }
  { const m = location.hash.match(/^#w\/a\/([\w-]+)(?:\/([\w-]+))?$/); if (m) { TAB = "w"; TOPT = { open: m[1], stu: m[2] || null }; history.replaceState(null, "", location.pathname) } }
  const tabs = $("#ttabs");
  /* أيقونات «زجاجي لامع»: خطوط بيضاء على مربع ملوّن بلمعة — أيقونات أصلية */
  const IP = { pl: '<path d="M3 5.5c2.8-1.2 5.8-1.2 9 1 3.2-2.2 6.2-2.2 9-1V19c-2.8-1.2-5.8-1.2-9 1-3.2-2.2-6.2-2.2-9-1z"/><path d="M12 6.5V20"/>',
    cls: '<rect x="2.5" y="3.5" width="19" height="12.5" rx="2"/><path d="M8 20.5l4-4.5 4 4.5"/><path d="M6.5 12.5l3-3 2 2 4-4.5"/>',
    w: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.8h6V4"/><path d="M8.5 12.5l2.2 2.2 4.8-5"/>',
    s: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2"/><circle cx="17" cy="9" r="2.5"/><path d="M15.8 14.3c2.6.1 4.6 1.7 5.2 4.7"/>',
    h: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>' };
  const ICC = { pl: ["#be185d", "#9d174d"], cls: ["#14b8a6", "#0f766e"], w: ["#22c55e", "#15803d"], s: ["#f59e0b", "#c2410c"], h: ["#3b82f6", "#1d4ed8"], r: ["#a855f7", "#6d28d9"] };
  const svgI = (k, c, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w || 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k] || IP.h}</svg>`;
  const IMGIC = { cls: "icons/smart.webp", s: "icons/students.webp", w: "icons/u/fin.webp" };
  const gic = k => IMGIC[k] ? `<span class="gic pimg"><img src="${IMGIC[k]}" alt=""></span>` : `<span class="gic" style="--a:${ICC[k][0]};--b:${ICC[k][1]}">${svgI(k, "#fff")}</span>`;
  /* الرئيسية: أربع أيقونات — المنصة، الحصة التفاعلية، الاختبارات والواجبات، الطلاب (الحسابات + التقدّم والتقارير) */
  const TI = [["s", "👥", "الطلاب", "طلبات التسجيل والحسابات وتقارير أولياء الأمور"], ["w", "📝", "نتائج الاختبارات", "كل الاختبارات والواجبات، ودرجات الطلاب وإجاباتهم"]]; /* التصحيح: الشريط الأصفر أعلى اللوحة، والنتائج داخل كل فصل */
  let SUB = sessionStorage.getItem("imz_tsub") || "";
  const bdg = k => k === "s" ? ` <span class="badge" id="pcnt" hidden></span>` : k === "w" ? ` <span class="badge" id="ecnt" hidden></span>` : "";
  function studentsPage(sub) {
    if (FCLS) sub = "prog";
    const host = view; host.innerHTML = `<div class="ssub"><button data-ss="acc">📥 الطلبات والحسابات <span class="badge" id="pcnt2" hidden></span></button><button data-ss="prog"><img class="emi" src="icons/e/follow.webp" alt=""> التقدّم وتقارير أولياء الأمور</button></div><div id="ssv"></div>`;
    const go = k => { SUB = k; sessionStorage.setItem("imz_tsub", k); host.querySelectorAll("[data-ss]").forEach(b => b.classList.toggle("on", b.dataset.ss === k));
      const v = host.querySelector("#ssv"); if (k === "acc" && window.IMZ_STUDENTS) IMZ_STUDENTS.mount(v, sb); else if (window.IMZ_FOLLOW) { IMZ_FOLLOW.mount(v, sb, FCLS); FCLS = null } };
    host.querySelectorAll("[data-ss]").forEach(b => b.onclick = () => go(b.dataset.ss));
    if (sub) return go(sub);
    if (window.IMZ_STUDENTS) IMZ_STUDENTS.pendingCount(sb).then(n => { const e = host.querySelector("#pcnt2"); if (e && n) { e.hidden = false; e.textContent = n } go(n ? "acc" : SUB || "prog") }).catch(() => go(SUB || "prog")); else go(SUB || "prog");
  }
  async function essayCount() { try { const r = await sb.from("assignment_subs").select("id").eq("pending", true).not("submitted_at", "is", null); return r.error ? 0 : (r.data || []).length } catch (e) { return 0 } }
  /* من صفحة المتابعة: افتح الاختبار وإجابات الطالب */
  window.IMZ_TOPEN = (aid, code) => { TOPT = { open: aid, stu: code || null }; showTab("w") };
  /* بلاغات الطلاب عن أخطاء الأسئلة */
  async function qrepLoad() { try { const { data, error } = await sb.from("question_reports").select("*").eq("done", false).order("created_at", { ascending: false }); return error ? null : data || [] } catch (e) { return null } }
  async function qrepCount() { const L = await qrepLoad(), b = $("#qrban"); if (!b || !L || !L.length) return; b.hidden = false; $("#qrbt").textContent = `عندك ${L.length} ${L.length === 1 ? "بلاغ" : "بلاغات"} عن أخطاء في الأسئلة` }
  async function qrepList() {
    const L = await qrepLoad() || [], m = document.createElement("div"); m.className = "qrm";
    const where = r => { const [a, b, c] = String(r.qid).split("|"); return b === "x" ? "اختبار سابق · الوحدة " + a + " · س" + c : /^i\d+$/.test(b) ? "الدرس " + a + " · الفكرة " + b.slice(1) + " · تدريب " + c : b === "m" ? "الدرس " + a + " · الملزمة س" + c : b === "b" ? "الدرس " + a + " · الكتاب س" + c : "الدرس " + a + (b ? " · الفكرة " + b : "") + (c ? " · سؤال " + c : "") };
    const paint = () => { m.innerHTML = `<div class="qrbox"><div class="qrh"><b>🚩 بلاغات الأسئلة (${L.length})</b><button class="btn sm" data-x>✕</button></div>${L.length ? L.map((r, i) => `<div class="qri"><div><b>${esc(r.name || r.code)}</b> <small>${new Date(r.created_at).toLocaleString("ar-QA", { dateStyle: "medium", timeStyle: "short" })}</small></div>
        <div class="small">📍 ${esc(where(r))}</div>${r.note ? `<p class="qrnote">«${esc(r.note)}»</p>` : ""}
        <div class="qra">${r.place ? `<a class="btn sm" href="index.html?teacher=1${esc(r.place)}" target="_blank">افتح السؤال ↗</a>` : ""}<button class="btn sm primary" data-d="${i}">✓ تم الإصلاح</button></div></div>`).join("") : `<p class="small">لا توجد بلاغات مفتوحة. 🎉</p>`}</div>`;
      m.querySelector("[data-x]").onclick = () => { m.remove(); showTab("h") };
      m.querySelectorAll("[data-d]").forEach(b => b.onclick = async () => { const r = L[+b.dataset.d]; b.disabled = true; const w = await sb.from("question_reports").update({ done: true }).eq("id", r.id); if (!w.error) { L.splice(+b.dataset.d, 1); paint() } else b.disabled = false }) };
    m.onclick = e => { if (e.target === m) { m.remove(); showTab("h") } };
    paint(); document.body.appendChild(m);
  }
  function showTab(t) {
    if (t === "f" || t === "a") { t = "s"; SUB = "prog" }
    TAB = t; sessionStorage.setItem("imz_ttab", t);
    if (t === "h") {
      tabs.hidden = true; $("#tnav").hidden = true; $("#btitle").textContent = "لوحة المعلم — الامتياز";
      const TL = (href, ic, n, id) => `<${href ? `a href="${href}"` : `button${id ? ` id="${id}"` : ""}`} class="ttl"><img src="${ic}" alt=""><span><b>${n}</b>${id === "bktile" ? `<small id="bksub"></small>` : ""}</span></${href ? "a" : "button"}>`;
      const D = new Date().toLocaleDateString("ar-QA-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });
      view.innerHTML = `<div class="th2"><div class="thello"><img src="icons/teacher.webp" alt=""><div><b>أهلاً أ. أحمد حمدان</b><small>${D}</small></div></div>
        <section class="tsec"><h2><img src="icons/e/start.webp" alt="">ابدأ حصتك</h2><div class="tcls" id="tcls"><span class="small">جارٍ تحميل الفصول…</span></div></section>
        <section class="tsec"><h2><img src="icons/m/hello.webp" alt="">يحتاج انتباهك</h2><div id="tatt"><div class="tok" id="tok">✓ لا شيء ينتظرك الآن</div></div></section>
        <div class="tgrid"><section class="tsec"><h3>التدريس</h3>
          ${TL("index.html?teacher=1", "icons/icon-192.png?v=3", "المنصة")}${TL("class.html#/fb", "icons/m/smart.webp", "سبوراتي")}${TL("", "icons/e/follow.webp", "اختبار بداية الحصة", "tq0")}<div class="tq0c" id="tq0c" hidden></div></section>
          <section class="tsec"><h3>الإدارة</h3>
          ${TL("", "icons/m/student.webp", "الطلاب وأولياء الأمور", "tstu")}${TL("class.html#/m", "icons/students.webp", "إدارة الفصول")}${TL("", "icons/m/report.webp", "النتائج والدرجات", "tres")}${TL("", "icons/e/lock.webp", "النسخ الاحتياطي", "bktile")}</section></div></div>`;
      $("#tstu").onclick = () => showTab("s"); $("#tres").onclick = () => { TOPT = { archive: true }; showTab("w") };
      /* الفصول: زر لكل فصل يفتح الحصة مباشرة */
      let CL = [];
      Promise.all([sb.from("classes").select("id,name,sort").order("sort"), sb.from("class_members").select("class_id")]).then(([c, m]) => {
        CL = c && !c.error ? c.data || [] : []; const cnt = {}; (m && !m.error ? m.data || [] : []).forEach(r => cnt[r.class_id] = (cnt[r.class_id] || 0) + 1);
        const nm = n => n === 1 ? "طالب واحد" : n === 2 ? "طالبان" : n >= 3 && n <= 10 ? n + " طلاب" : n + " طالباً";
        $("#tcls").innerHTML = CL.length ? CL.map(k => `<a class="tcl" href="class.html#/c/${esc(k.id)}"><b>${esc(k.name)}</b><small>${nm(cnt[k.id] || 0)}</small></a>`).join("") : `<a class="tcl" href="class.html#/m"><b>أنشئ أول فصل ←</b><small>من إدارة الفصول</small></a>`;
      }, () => {});
      $("#tq0").onclick = () => { const b = $("#tq0c"); if (CL.length === 1) { location.href = "class.html#/q0/" + CL[0].id; return } b.hidden = !b.hidden; b.innerHTML = `<small>اختر الفصل:</small>` + CL.map(k => `<a href="class.html#/q0/${esc(k.id)}">${esc(k.name)}</a>`).join("") };
      /* يحتاج انتباهك: صف لكل أمر عدده أكبر من صفر */
      const ATT = [];
      const att = (key, txt, n, cls, fn) => { if (!n) return; ATT.push(key); $("#tok").hidden = true; const r = document.createElement("button"); r.className = "tat"; r.dataset.k = key; r.style.order = "cepqb".indexOf(key); r.innerHTML = `<span>${txt}</span><b class="tn2 ${cls}">${n}</b>`; r.onclick = fn; $("#tatt").appendChild(r) };
      sb.from("class_subs").select("id").eq("kind", "e").is("reviewed_at", null).then(r => { const n = r && !r.error ? (r.data || []).length : 0; att("c", "حلول الحصة تنتظر التصحيح", n, "r", () => location.href = "class.html#/rv") }, () => {});
      essayCount().then(n => att("e", "حلول الاختبارات والواجبات تنتظر التصحيح", n, "r", () => { TOPT = { grade: true, home: true }; showTab("w") }));
      if (window.IMZ_STUDENTS) IMZ_STUDENTS.pendingCount(sb).then(n => att("p", "طلبات تسجيل جديدة", n, "y", () => { SUB = "acc"; sessionStorage.setItem("imz_tsub", "acc"); showTab("s") })).catch(() => {});
      qrepLoad().then(L => att("q", "بلاغات الطلاب عن أخطاء في الأسئلة", L ? L.length : 0, "y", qrepList));
      if (window.IMZ_BACKUP) { $("#bktile").onclick = () => IMZ_BACKUP.open(sb); $("#bksub").textContent = "آخر نسخة: " + IMZ_BACKUP.fmt(IMZ_BACKUP.lastAt());
        if (IMZ_BACKUP.due()) att("b", IMZ_BACKUP.lastAt() ? "مرّ أكثر من أسبوع على آخر نسخة احتياطية" : "لم تأخذ نسخة احتياطية بعد", "خذها ←", "g", () => IMZ_BACKUP.open(sb)) }
    } else {
      /* التنقل صار في الشريط العلوي: 🏠 + أيقونات صغيرة، بدل صف الأيقونات الكبيرة */
      tabs.hidden = true;
      const TT = { w: "الاختبارات والتصحيح", s: "الطلاب", r: "نتائج التدريب القديمة" };
      $("#btitle").textContent = TT[t] || "لوحة المعلم";
      const nv = $("#tnav"); nv.hidden = false;
      nv.innerHTML = `<button class="tn thm" data-t="h" title="لوحة المعلم"><img class="emi" src="icons/e/home.webp" alt=""><span>الرئيسية</span></button>`; /* أيقونة واحدة فقط — بقية التنقل من الرئيسية */
      nv.querySelectorAll("[data-t]").forEach(b => b.onclick = () => showTab(b.dataset.t));
      if (t === "w" && window.IMZ_ASSIGN) { IMZ_ASSIGN.mount(view, sb, TOPT); TOPT = null } else if (t === "s") studentsPage(null); else load();
    }
    if (window.IMZ_STUDENTS) IMZ_STUDENTS.pendingCount(sb).then(n => { const e = $("#pcnt"); if (e && n) { e.hidden = false; e.textContent = n } });
    essayCount().then(n => { const e = $("#ecnt"); if (e && n) { e.hidden = false; e.textContent = n; e.title = n + " حلاً مقالياً بانتظار تصحيحك" } });
    window.scrollTo(0, 0);
  }
  showTab(TAB);
  }
}
/* ================= Firebase (إدارة الطلاب — اختياري) ================= */
if (!(C.firebase && C.firebase.apiKey && C.firebase.projectId)) {
  view.innerHTML = `<div class="card"><h1 class="pt">لم يتم ربط Firebase بعد</h1><p>لوحة المعلم تحتاج إعداد Firebase أولاً. اتبع الخطوات في «دليل التشغيل»، ثم الصق إعدادات مشروعك في الملف <b class="ltr">js/config.js</b>.</p><p class="small">حتى ذلك الحين يمكن للطلاب تجربة المنصة بالرموز التجريبية.</p></div>`;
  return;
}
const app = FB.initializeApp(C.firebase), auth = FB.getAuth(app), db = FB.initializeFirestore(app, {});
const DOMAIN = "students.imtiyaz.app";
const ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // بدون الحروف المتشابهة O/0 و I/1/L
const genCode = () => { const a = new Uint32Array(6); crypto.getRandomValues(a); return Array.from(a, x => ALPH[x % ALPH.length]).join("") };

function loginView(err) {
  $("#out").hidden = true; 
  view.innerHTML = `<div class="card" style="max-width:420px;margin:30px auto"><h1 class="pt">دخول المعلم</h1>
    <form id="tf"><label>البريد الإلكتروني</label><input class="inp" id="em" type="email" dir="ltr" required>
    <label style="margin-top:8px;display:block">كلمة المرور</label><input class="inp" id="pw" type="password" dir="ltr" required>
    <div class="err" id="er">${esc(err || "")}</div><button class="btn primary block lg">دخول</button></form></div>`;
  $("#tf").onsubmit = async e => { e.preventDefault();
    try { await FB.signInWithEmailAndPassword(auth, $("#em").value.trim(), $("#pw").value) }
    catch (x) { $("#er").textContent = "البريد أو كلمة المرور غير صحيحة." } };
}

async function mainView(lastNew) {
  $("#out").hidden = false; 
  let rows = [], prog = {};
  try {
    const s = await FB.getDocs(FB.collection(db, "students")); s.forEach(d => rows.push(Object.assign({ uid: d.id }, d.data())));
    const p = await FB.getDocs(FB.collection(db, "progress")); p.forEach(d => prog[d.id] = d.data());
  } catch (e) {
    view.innerHTML = `<div class="card"><h1 class="pt">لا توجد صلاحية</h1><p>هذا الحساب ليس حساب المعلم المحدد في قواعد الأمان (راجع الخطوة 5 في دليل التشغيل).</p></div>`; return;
  }
  rows.sort((a, b) => (a.name || "").localeCompare(b.name || "", "ar"));
  view.innerHTML = `<div class="card"><h1 class="pt">إضافة طالب</h1>
    <form id="af" class="frm"><div><label class="small">اسم الطالب</label><input class="inp" id="nm" required></div>
    <div><label class="small">رقم جوال ولي الأمر (مع رمز الدولة)</label><input class="inp" id="ph" dir="ltr" placeholder="9745XXXXXXX"></div>
    <button class="btn primary lg" id="ab">إضافة وإنشاء رمز</button></form>
    ${lastNew ? `<div class="newcode">تمت إضافة ${esc(lastNew.name)} — رمز الدخول: <b>${esc(lastNew.code)}</b><br><span class="small">أعطِ الرمز للطالب. يمكنك رؤيته دائماً في الجدول أدناه.</span></div>` : ""}
    <div class="err" id="ae"></div></div>
  <div class="card"><h1 class="pt">الطلاب (${rows.length})</h1>
  <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الاسم</th><th>الرمز</th><th class="hide-m">ولي الأمر</th><th>آخر نشاط</th><th>دقائق التدريب</th><th></th></tr></thead><tbody>
  ${rows.map(r => { const s = (prog[r.uid] || {}).summary || {}; return `<tr class="${r.active === false ? "off" : ""}"><td><b>${esc(r.name)}</b></td><td class="code">${esc(r.code)}</td>
    <td class="hide-m ltr">${esc(r.parentPhone || "—")}</td><td>${esc(s.lastActive || "—")}</td><td>${s.totalMinutes || 0}</td>
    <td><button class="btn" data-uid="${r.uid}" data-on="${r.active === false ? 1 : 0}">${r.active === false ? "تفعيل" : "إيقاف"}</button></td></tr>` }).join("") || `<tr><td colspan="6" class="empty">لا يوجد طلاب بعد.</td></tr>`}
  </tbody></table></div>
  <p class="small">التقارير التفصيلية وتحليل مستوى كل طالب وإرسالها لأولياء الأمور تأتي في المرحلة الثانية — البيانات تُجمع من الآن.</p></div>`;

  $("#af").onsubmit = async e => {
    e.preventDefault(); const b = $("#ab"); b.disabled = true; $("#ae").textContent = "";
    const name = $("#nm").value.trim(), phone = $("#ph").value.replace(/[^\d]/g, "");
    try {
      let code, uid;
      // تطبيق ثانوي حتى لا يُسجَّل خروج المعلم عند إنشاء حساب الطالب
      const sec = FB.initializeApp(C.firebase, "sec" + Date.now()), sa = FB.getAuth(sec);
      for (let t = 0; t < 5 && !uid; t++) {
        code = genCode();
        try { const cr = await FB.createUserWithEmailAndPassword(sa, code.toLowerCase() + "@" + DOMAIN, code + "#imtiyaz"); uid = cr.user.uid }
        catch (x) { if (!/already/.test(x.code || "")) throw x }
      }
      await FB.signOut(sa); await FB.deleteApp(sec);
      await FB.setDoc(FB.doc(db, "students", uid), { name, code, parentPhone: phone, active: true, createdAt: FB.serverTimestamp() });
      mainView({ name, code });
    } catch (x) { $("#ae").textContent = "تعذّرت الإضافة: " + (x.code || x.message); b.disabled = false }
  };
  view.querySelectorAll("[data-uid]").forEach(b => b.onclick = async () => {
    b.disabled = true; await FB.updateDoc(FB.doc(db, "students", b.dataset.uid), { active: b.dataset.on === "1" }); mainView();
  });
}
$("#out").onclick = () => FB.signOut(auth);
FB.onAuthStateChanged(auth, u => u ? mainView() : loginView());
  /* التحديث التلقائي: عند وجود نسخة جديدة تُفعَّل فوراً وتُعاد الصفحة  */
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
})();
