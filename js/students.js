/* لوحة المعلم — الطلاب: طلبات التسجيل (قبول/رفض) وإدارة الطلاب المقبولين */
(function () {
  "use strict";
  const C = window.IMTIYAZ_CONFIG || {}, $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = d => { try { return new Date(d).toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "short", year: "numeric" }) } catch (e) { return "" } };
  const site = () => new URL("./", location.href).href;
  let sb = null, el = null, L = [], q = "", note = "";
  const ST = { pending: ["⏳ بانتظار الموافقة", "mid"], approved: ["✅ مقبول", "hi"], rejected: ["❌ مرفوض", "lo"], suspended: ["⛔ موقوف", "lo"] };

  async function load() {
    el.innerHTML = `<p class="empty">جارٍ تحميل الطلاب…</p>`;
    const { data, error } = await sb.from("students").select("*").order("created_at", { ascending: false });
    if (error) {
      el.innerHTML = `<div class="card"><h1 class="pt">تعذّر تحميل الطلاب</h1><p class="ltr small">${esc(error.message)}</p>
        <p>إذا كانت أول مرة: نفّذ ملف <b>supabase_registration.sql</b> في Supabase ← SQL Editor، ثم أعد المحاولة.</p><button class="btn primary" id="srl">↻ إعادة المحاولة</button></div>`;
      $("#srl").onclick = load; return;
    }
    L = data || []; draw();
  }
  const waLink = (phone, text) => "https://wa.me/" + String(phone || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(text);
  const welcome = s => `مرحباً ${s.name.split(/\s+/)[0]} 👋\nتم قبولك في منصة «${C.appName || "الامتياز في الرياضيات"}».\nادخل من الرابط برقم جوالك ورمزك السري:\n${site()}\n\nمع تحيات ${C.teacher || "المعلم"}`;
  const kindOf = s => s.kind === "guest" || /^guest-/.test(s.phone || "") ? "guest" : s.kind === "gift" ? "gift" : "student";
  const KIC = { student: `<span class="kic k-st" title="طالب مسجّل">🎓</span>`, gift: `<span class="kic k-gf" title="هدية (لا يراها الطالب)"><img class="emi" src="icons/e/gift.webp" alt=""></span>`, guest: `<span class="kic k-gu" title="ضيف — ثلث المحتوى"><img class="emi" src="icons/e/guest.webp" alt=""></span>` };
  /* تبديل الصفة: 🎓 طالب مسجّل · 🎁 هدية · 👤 ضيف — الحالية مضاءة */
  const KN = { student: "🎓 طالب", gift: "🎁 هدية", guest: "👤 ضيف" };
  const KNH = { student: "🎓 طالب", gift: '<img class="emi" src="icons/e/gift.webp" alt=""> هدية', guest: '<img class="emi" src="icons/e/guest.webp" alt=""> ضيف' };
  const kseg = (s, K) => `<span class="kseg" title="غيّر الصفة">${["student", "gift", "guest"].map(k => `<button class="${k === K ? "on k-" + k : ""}" data-a="k:${k}" data-c="${s.code}" ${k === K ? "disabled" : ""}>${KNH[k]}</button>`).join("")}</span>`;
  const avI = st => st && /^p[1-9]$/.test(st.avatar || "") ? `<img class="stav" src="icons/av/${st.avatar.slice(1)}.webp" alt="">` : "";
  function row(s) {
    const [t, c] = ST[s.status] || [s.status, "na"];
    const K = kindOf(s);
    if (K === "guest") { const ga = s.status === "pending" ? `<button class="btn primary" data-a="ok" data-c="${s.code}">✅ قبول الضيف</button><button class="btn" data-a="no" data-c="${s.code}">❌ رفض</button>`
        : s.status === "approved" ? `${kseg(s, "guest")}<button class="btn" data-a="stop" data-c="${s.code}">⛔ إيقاف</button><button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button>` : `<button class="btn" data-a="ok" data-c="${s.code}">✅ تفعيل</button><button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button>`;
      return `<tr><td>${KIC.guest}<b>${esc(s.name)}</b><div class="small ltr">${esc(s.code)}</div></td><td class="small">—</td><td class="small">—</td>
        <td class="small">${fmt(s.status === "approved" && s.approved_at ? s.approved_at : s.created_at)}</td><td><span class="sc ${c}">${t}</span></td><td><div class="acts">${ga}</div></td></tr>` }
    const acts = s.status === "pending" ? `<span class="kacc"><button class="btn primary" data-a="ok" data-c="${s.code}" title="المنصة كاملة + تقارير ولي الأمر">🎓 طالب مسجّل</button><button class="btn gift" data-a="gift" data-c="${s.code}" title="المنصة كاملة بدون تواصل مع ولي الأمر"><img class="emi" src="icons/e/gift.webp" alt=""> هدية</button><button class="btn kgu" data-a="asguest" data-c="${s.code}" title="ثلث المحتوى واختبار نهائي واحد من كل فصل"><img class="emi" src="icons/e/guest.webp" alt=""> ضيف</button><button class="btn" data-a="no" data-c="${s.code}">❌ رفض</button></span>`
      : s.status === "approved" ? `${kseg(s, K)}<a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(s.phone, welcome(s)))}">🟢 إبلاغ الطالب</a><button class="btn" data-a="pin" data-c="${s.code}">🔑 رمز جديد</button><button class="btn" data-a="ed" data-c="${s.code}">✏️ تعديل</button><button class="btn" data-a="stop" data-c="${s.code}">⛔ إيقاف</button>`
      : `<button class="btn" data-a="ok" data-c="${s.code}">✅ تفعيل</button><button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button>`;
    return `<tr><td>${avI(s)}${KIC[K]}<b>${esc(s.name)}</b><div class="small ltr">${esc(s.code)}</div></td>
      <td class="ltr"><a href="https://wa.me/${esc(s.phone)}" target="_blank" rel="noopener">${esc(s.phone)}</a></td>
      <td class="ltr">${K === "gift" ? `<span class="small">— لا تواصل (هدية)</span>` : `<a href="https://wa.me/${esc(s.parent_phone || "")}" target="_blank" rel="noopener">${esc(s.parent_phone || "—")}</a>`}</td>
      <td class="small">${fmt(s.status === "approved" && s.approved_at ? s.approved_at : s.created_at)}</td><td><span class="sc ${c}">${t}</span></td><td><div class="acts">${acts}</div></td></tr>`;
  }
  function draw() {
    const pend = L.filter(s => s.status === "pending"), match = s => !q || (s.name + " " + s.phone + " " + (s.parent_phone || "") + " " + s.code).toLowerCase().includes(q);
    const KO = { student: 0, gift: 1, guest: 2 }; /* الطلاب المسجّلون أولاً، ثم الهدايا، ثم الضيوف في النهاية */
    const app = L.filter(s => s.status === "approved" && match(s)).sort((a, b) => KO[kindOf(a)] - KO[kindOf(b)]), other = L.filter(s => (s.status === "rejected" || s.status === "suspended") && match(s));
    const head = `<thead><tr><th>الطالب</th><th>جواله</th><th>ولي الأمر</th><th>التاريخ</th><th>الحالة</th><th></th></tr></thead>`;
    const resets = L.filter(s => s.reset_req && s.status !== "rejected");
    el.innerHTML = `${note ? `<div class="card okc">${note}</div>` : ""}
    ${resets.length ? `<div class="card pendc"><h2 class="pt" style="margin:0 0 6px;font-size:1.1rem">🔑 طلبات رمز سري جديد <span class="badge">${resets.length}</span></h2>
      <p class="small">طلاب ضغطوا «نسيت الرمز السري؟». اضغط «🔑 رمز جديد» ثم أرسله له على واتساب.</p>
      <div style="overflow-x:auto"><table class="tbl"><tbody>${resets.map(s => `<tr><td><b>${esc(s.name)}</b></td><td class="ltr">${esc(s.phone)}</td><td class="small">${fmt(s.reset_req)}</td>
        <td><div class="acts"><button class="btn primary" data-a="pin" data-c="${s.code}">🔑 رمز جديد</button><button class="btn" data-a="nor" data-c="${s.code}">تجاهل</button></div></td></tr>`).join("")}</tbody></table></div></div>` : ""}
    <div class="card ${pend.length ? "pendc" : ""}"><div class="trow"><h1 class="pt" style="margin:0">🆕 طلبات التسجيل ${pend.length ? `<span class="badge">${pend.length}</span>` : ""}</h1><span class="tsp"></span>
      ${pend.length > 1 ? `<button class="btn primary" id="okall">✅ قبول الكل (${pend.length})</button>` : ""}<button class="btn" id="srf">↻ تحديث</button></div>
      <p class="small">الطالب يسجّل باسمه ورقم جواله ورقم ولي أمره ورمز سري يختاره، ولا يدخل المنصة حتى تقبله هنا.</p>
      ${pend.length ? `<div style="overflow-x:auto"><table class="tbl">${head}<tbody>${pend.map(row).join("")}</tbody></table></div>` : `<p class="empty">لا توجد طلبات جديدة.</p>`}
      <p class="small">رابط التسجيل الذي ترسله للطلاب: <a class="ltr" href="${esc(site())}" target="_blank">${esc(site())}</a> ← «سجّل الآن»</p></div>
    <div class="card"><div class="trow"><h2 class="pt" style="margin:0;font-size:1.1rem">✅ المقبولون (${L.filter(s => s.status === "approved").length})</h2><span class="kcount">${["student", "gift", "guest"].map(k => `${KIC[k]} ${L.filter(s => s.status === "approved" && kindOf(s) === k).length}`).join(" · ")}</span><span class="tsp"></span>
      <input class="inp" id="sq" placeholder="🔎 بحث بالاسم أو الرقم" value="${esc(q)}" style="width:auto;min-width:200px"></div>
      ${app.length ? `<div style="overflow-x:auto"><table class="tbl">${head}<tbody>${app.map(row).join("")}</tbody></table></div>` : `<p class="empty">لا يوجد طلاب مقبولون${q ? " بهذا البحث" : " بعد"}.</p>`}</div>
    ${other.length ? `<details class="card"><summary><b>⛔ الموقوفون والمرفوضون (${other.length})</b></summary><div style="overflow-x:auto"><table class="tbl">${head}<tbody>${other.map(row).join("")}</tbody></table></div></details>` : ""}`;
    $("#srf").onclick = () => { note = ""; load() };
    $("#sq").oninput = e => { q = e.target.value.trim().toLowerCase(); const p = e.target.selectionStart; draw(); const i = $("#sq"); i.focus(); i.setSelectionRange(p, p) };
    if ($("#okall")) $("#okall").onclick = async () => { if (!confirm("قبول كل الطلبات (" + pend.length + ")؟")) return; for (const s of pend) await approve(s, true); note = "✅ تم قبول " + pend.length + " طلاب. أبلغهم من زر «🟢 إبلاغ الطالب»."; load() };
    el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => act(b.dataset.a, L.find(s => s.code === b.dataset.c), b));
  }
  async function approve(s, quiet, gift, kind) {
    kind = gift ? "gift" : kind || (kindOf(s) === "guest" ? null : "student");
    const up = { status: "approved", approved_at: new Date().toISOString() }; if (kind) up.kind = kind;
    if (kind === "guest") { const { error } = await sb.from("students").update(up).eq("code", s.code); if (error) { alert("تعذّر القبول: " + error.message); return false }
      if (!quiet) note = `👤 قبلت <b>${esc(s.name)}</b> كضيف (ثلث المحتوى). <a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(s.phone, welcome(s)))}">🟢 أبلغه على واتساب</a>`; return true }
    const { error } = await sb.from("students").update(up).eq("code", s.code);
    if (error) { alert(gift && /kind/i.test(error.message) ? "لتفعيل «الإهداء» نفّذ ملف supabase_guest.sql في Supabase مرة واحدة." : "تعذّر القبول: " + error.message); return false }
    if (gift || kindOf(s) === "guest") { if (!quiet) note = (gift ? "🎁 أهديت المنصة إلى" : "👤 قبلت الضيف") + ` <b>${esc(s.name)}</b>.` + (gift ? ` <a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(s.phone, welcome(s)))}">🟢 أبلغه على واتساب</a>` : ""); return true }
    /* رقم ولي الأمر جاهز لتقارير واتساب */
    const { data: ex } = await sb.from("students_info").select("code,parent_phone").eq("code", s.code).maybeSingle();
    const r = { code: s.code, name: s.name, updated_at: new Date().toISOString() }; if (!ex || !ex.parent_phone) r.parent_phone = s.parent_phone;
    await sb.from("students_info").upsert(r, { onConflict: "code" });
    if (!quiet) note = `✅ تم قبول <b>${esc(s.name)}</b>. <a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(s.phone, welcome(s)))}">🟢 أبلغه على واتساب</a>`;
    return true;
  }
  async function act(a, s, btn) {
    if (!s) return; btn.disabled = true;
    const upd = async (o, msg) => { const { error } = await sb.from("students").update(o).eq("code", s.code); if (error) alert(error.message); else note = msg; load() };
    if (a === "nor") return upd({ reset_req: null }, "تم تجاهل طلب " + esc(s.name) + ".");
    if (a === "ok") { if (await approve(s)) load(); else btn.disabled = false; return }
    if (a === "gift") { if (await approve(s, false, true)) load(); else btn.disabled = false; return }
    if (a === "asguest") { if (await approve(s, false, false, "guest")) load(); else btn.disabled = false; return }
    if (a.startsWith("k:")) { const T = a.slice(2), K = kindOf(s); if (T === K) { btn.disabled = false; return }
      if (/^guest-/.test(s.phone || "") && T !== "guest") a = "tostu:" + T; /* ضيف بلا رقم: نطلب رقمه أولاً */
      else { if (!confirm("تغيير صفة «" + s.name + "» من " + KN[K] + " إلى " + KN[T] + "؟\nيبقى تدريبه ونتائجه كما هي، ويرى التغيير عند فتح المنصة.")) { btn.disabled = false; return }
        const { error } = await sb.from("students").update({ kind: T }).eq("code", s.code); if (error) { alert(error.message); btn.disabled = false; return }
        if (T === "gift") await sb.from("students_info").update({ parent_phone: null }).eq("code", s.code);
        if (T === "student" && s.parent_phone) try { await sb.from("students_info").upsert({ code: s.code, name: s.name, parent_phone: s.parent_phone, updated_at: new Date().toISOString() }, { onConflict: "code" }) } catch (e) {}
        note = `${KNH[T].replace(/ [^ <>]+$/, "")} أصبح <b>${esc(s.name)}</b> ${T === "student" ? "طالباً مسجّلاً" : T === "gift" ? "هدية (المنصة كاملة بدون تواصل مع ولي الأمر)" : "ضيفاً (ثلث المحتوى)"}.`; return load() } }
    if (a === "mkgift" || a === "ungift") { const { error } = await sb.from("students").update({ kind: a === "mkgift" ? "gift" : "student" }).eq("code", s.code); if (error) { alert(/kind/i.test(error.message) ? "نفّذ ملف supabase_guest.sql في Supabase مرة واحدة أولاً." : error.message); btn.disabled = false; return }
      if (a === "mkgift") await sb.from("students_info").update({ parent_phone: null }).eq("code", s.code);
      note = a === "mkgift" ? "🎁 أصبح " + esc(s.name) + " هدية (بدون تواصل مع ولي الأمر)." : "🎓 أصبح " + esc(s.name) + " طالباً مسجّلاً."; return load() }
    if (a === "tostu" || a.startsWith("tostu:")) { /* تحويل الضيف إلى طالب مسجّل أو هدية: نفس الحساب، فيبقى تدريبه ونتائجه */
      const TK = a.startsWith("tostu:") ? a.slice(6) : "student";
      const norm = p => { let d = String(p || "").replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[^\d]/g, "").replace(/^00/, "").replace(/^0+/, ""); const cc = String(C.phoneCC || "974"); if (d && d.length <= 9 && !d.startsWith(cc)) d = cc + d; return d };
      const ph = prompt((TK === "gift" ? "🎁 تحويل «" + s.name + "» إلى هدية" : "🎓 تحويل «" + s.name + "» إلى طالب مسجّل") + "\n\nرقم جوال الطالب (سيدخل به المنصة):", ""); if (ph == null) { btn.disabled = false; return }
      const phone = norm(ph); if (phone.length < 8) { alert("رقم الجوال غير صحيح."); btn.disabled = false; return }
      const pp = TK === "gift" ? "" : prompt("رقم جوال ولي الأمر (للتقارير — اتركه فارغاً إن لم يتوفر):", ""); if (pp == null) { btn.disabled = false; return }
      const parent = norm(pp) || null; if (parent && parent === phone) { alert("رقم ولي الأمر يجب أن يختلف عن رقم الطالب."); btn.disabled = false; return }
      const pin = String(Math.floor(1000 + Math.random() * 9000));
      const r1 = await sb.from("students").update({ phone, parent_phone: parent, kind: TK }).eq("code", s.code);
      if (r1.error) { alert(/duplicate|unique/i.test(r1.error.message) ? "هذا الرقم مسجّل لطالب آخر في المنصة." : "تعذّر التحويل: " + r1.error.message); btn.disabled = false; return }
      const r2 = await sb.rpc("teacher_set_pin", { p_code: s.code, p_pin: pin }); if (r2.error) { alert("تم التحويل، لكن تعذّر إنشاء الرمز السري: " + r2.error.message + " — استعمل «🔑 رمز جديد»."); return load() }
      try { await sb.from("students_info").upsert({ code: s.code, name: s.name, parent_phone: parent, updated_at: new Date().toISOString() }, { onConflict: "code" }) } catch (e) {}
      const s2 = Object.assign({}, s, { phone }), msg = welcome(s2).replace("\n\nمع تحيات", "\nرقم جوالك: " + phone + "\nرمزك السري: " + pin + "\n\nمع تحيات");
      note = `${TK === "gift" ? "🎁" : "🎓"} أصبح <b>${esc(s.name)}</b> ${TK === "gift" ? "هدية" : "طالباً مسجّلاً"} — بقي كل تدريبه ونتائجه.<br>رقمه: <b class="ltr">${esc(phone)}</b> · رمزه السري: <b>${pin}</b> <a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(phone, msg))}">🟢 أرسل له الرقم والرمز على واتساب</a>`;
      return load() }
    if (a === "no") { if (!confirm("رفض طلب " + s.name + "؟")) { btn.disabled = false; return } return upd({ status: "rejected" }, "تم رفض طلب " + esc(s.name) + ".") }
    if (a === "stop") { if (!confirm("إيقاف " + s.name + "؟ لن يستطيع الدخول للمنصة.")) { btn.disabled = false; return } return upd({ status: "suspended" }, "⛔ تم إيقاف " + esc(s.name) + ".") }
    if (a === "del") { /* حذف نهائي للطالب وكل نتائجه */
      if (!confirm("🗑 حذف «" + s.name + "» نهائياً؟\n\nسيُحذف هو وكل نتائجه: التدريب، الاختبارات والواجبات، حلول الفصل الذكي، وتقارير ولي الأمر.\nلا يمكن استرجاعها بعد الحذف.")) { btn.disabled = false; return }
      const { error } = await sb.rpc("teacher_delete_student", { p_code: s.code });
      if (error) { alert(/function|teacher_delete_student/i.test(error.message) ? "لتفعيل الحذف مع النتائج نفّذ ملف supabase_delete_student.sql في Supabase مرة واحدة." : "تعذّر الحذف: " + error.message); btn.disabled = false; return }
      note = "🗑 حُذف <b>" + esc(s.name) + "</b> وكل نتائجه نهائياً."; return load() }
    if (a === "ed") {
      const name = prompt("اسم الطالب:", s.name); if (name == null) { btn.disabled = false; return }
      const par = kindOf(s) === "gift" ? "" : prompt("رقم جوال ولي الأمر (بمفتاح الدولة):", s.parent_phone || ""); if (par == null) { btn.disabled = false; return }
      const pd = par.replace(/\D/g, "");
      await sb.from("students_info").upsert({ code: s.code, name: name.trim(), parent_phone: pd || null, updated_at: new Date().toISOString() }, { onConflict: "code" });
      return upd(kindOf(s) === "gift" ? { name: name.trim() || s.name } : { name: name.trim() || s.name, parent_phone: pd || null }, "✏️ تم تعديل بيانات " + esc(name.trim()) + ".");
    }
    if (a === "pin") {
      const pin = prompt("الرمز السري الجديد لـ " + s.name + " (4 أرقام):", String(Math.floor(1000 + Math.random() * 9000))); if (pin == null) { btn.disabled = false; return }
      if (!/^\d{4,8}$/.test(pin.trim())) { alert("الرمز يجب أن يكون 4 أرقام على الأقل."); btn.disabled = false; return }
      const { error } = await sb.rpc("teacher_set_pin", { p_code: s.code, p_pin: pin.trim() }); btn.disabled = false;
      if (error) return alert(error.message);
      note = `🔑 الرمز الجديد لـ <b>${esc(s.name)}</b>: <b class="ltr">${esc(pin.trim())}</b> <a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(s.phone, "مرحباً " + s.name.split(/\s+/)[0] + "، رمزك السري الجديد في منصة الامتياز: " + pin.trim() + "\n" + site()))}">🟢 أرسله له</a>`;
      s.reset_req = null; draw();
    }
  }
  window.IMZ_STUDENTS = {
    mount(container, client) { el = container; sb = client; note = ""; load() },
    async pendingCount(client) { try {
      const a = await client.from("students").select("code", { count: "exact", head: true }).eq("status", "pending");
      const b = await client.from("students").select("code", { count: "exact", head: true }).not("reset_req", "is", null);
      return (a.count || 0) + (b.error ? 0 : b.count || 0) } catch (e) { return 0 } }
  };
})();
