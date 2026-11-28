/* لوحة المعلم (المرحلة الأولى): إضافة الطلاب وإنشاء رموزهم وإيقافهم */
(function () {
"use strict";
const C = window.IMTIYAZ_CONFIG, $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const view = $("#view");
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
  view.insertAdjacentHTML("beforeend", `<div id="tprint"></div>`);
  if (window.IMTIYAZ_PRINT) IMTIYAZ_PRINT.loadUnits().then(() => IMTIYAZ_PRINT.mount($("#tprint"), { teacher: true }));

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
})();
