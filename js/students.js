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
  const kseg = (s, K) => `<span class="kseg" title="غيّر الصفة">${["student", "gift"].concat(K === "guest" ? ["guest"] : []).map(k => `<button class="${k === K ? "on k-" + k : ""}" data-a="k:${k}" data-c="${s.code}" ${k === K ? "disabled" : ""}>${KNH[k]}</button>`).join("")}</span>`;
  const avI = st => st && /^p[1-9]$/.test(st.avatar || "") ? `<img class="stav" src="icons/av/${st.avatar.slice(1)}.webp" alt="">` : "";
  /* v272: وصول كامل مؤقت (شهر قابل للتجديد) لطالب خارج الفصول */
  const fuOn = s => s.full_until && new Date(s.full_until).getTime() > Date.now();
  const fuBtn = s => s.kind === "gift" ? "" : fuOn(s) ? `<span class="fuon">🔓 وصول كامل حتى ${fmt(s.full_until)}</span><button class="btn" data-a="fu" data-c="${s.code}" title="يمدّ شهراً من تاريخ الانتهاء">🔄 تجديد شهر</button><button class="btn" data-a="nofu" data-c="${s.code}">إلغاء الوصول</button>`
    : `<button class="btn fub" data-a="fu" data-c="${s.code}" title="المنصة كاملة لمدة شهر دون الانضمام لفصل — يُقفل تلقائياً بعده">🔓 وصول كامل شهر</button>`;
  function row(s) {
    const [t, c] = ST[s.status] || [s.status, "na"];
    const K = kindOf(s);
    if (K === "guest") { const ga = s.status === "pending" ? `<button class="btn primary" data-a="ok" data-c="${s.code}">✅ قبول الضيف</button><button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button>`
        : s.status === "approved" ? `${kseg(s, "guest")}<button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button>` : `<button class="btn" data-a="ok" data-c="${s.code}">✅ تفعيل</button><button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button>`;
      return `<tr><td>${KIC.guest}<b>${esc(s.name)}</b><div class="small ltr">${esc(s.code)}</div></td><td class="small">—</td><td class="small">—</td>
        <td class="small">${fmt(s.status === "approved" && s.approved_at ? s.approved_at : s.created_at)}</td><td><span class="sc ${c}">${t}</span></td><td><div class="acts">${ga}</div></td></tr>` }
    const acts = s.status === "pending" ? `<span class="kacc"><button class="btn primary" data-a="ok" data-c="${s.code}" title="المنصة كاملة + تقارير ولي الأمر">🎓 طالب مسجّل</button><button class="btn gift" data-a="gift" data-c="${s.code}" title="المنصة كاملة بدون تواصل مع ولي الأمر"><img class="emi" src="icons/e/gift.webp" alt=""> هدية</button><button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button></span>`
      : s.status === "approved" ? `${kseg(s, K)}<a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(s.phone, welcome(s)))}">🟢 إبلاغ الطالب</a>${fuBtn(s)}<a class="btn vasb" target="_blank" rel="noopener" href="index.html?as=${encodeURIComponent(s.code)}" title="افتح المنصة كما يراها هذا الطالب — للعرض فقط">👁 كأنك هو</a><button class="btn" data-a="pin" data-c="${s.code}">🔑 رمز جديد</button><button class="btn" data-a="ed" data-c="${s.code}">✏️ تعديل</button><button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button>`
      : `<button class="btn" data-a="ok" data-c="${s.code}">✅ تفعيل</button><button class="btn" data-a="del" data-c="${s.code}">🗑 حذف</button>`;
    return `<tr><td>${avI(s)}${KIC[K]}<b>${esc(s.name)}</b><div class="small ltr">${esc(s.code)}</div></td>
      <td class="ltr"><a href="https://wa.me/${esc(s.phone)}" target="_blank" rel="noopener">${esc(s.phone)}</a></td>
      <td class="ltr">${K === "gift" ? `<span class="small">— لا تواصل (هدية)</span>` : `<a href="https://wa.me/${esc(s.parent_phone || "")}" target="_blank" rel="noopener">${esc(s.parent_phone || "—")}</a>`}</td>
      <td class="small">${fmt(s.status === "approved" && s.approved_at ? s.approved_at : s.created_at)}</td><td><span class="sc ${c}">${t}</span></td><td><div class="acts">${acts}</div></td></tr>`;
  }
  /* نسخة احتياطية: كل البيانات في ملف Excel (القراءة فقط — لا تغيّر شيئاً في القاعدة) */
  async function backup() {
    const btn = el.querySelector("#bkx"), msg = el.querySelector("#bkm"), say = t => { msg.hidden = false; msg.textContent = t };
    btn.disabled = true; say("⏳ جارٍ تجهيز الملف…");
    try {
      if (!window.XLSX) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "vendor/xlsx.mini.min.js"; s.onload = ok; s.onerror = () => no(new Error("تعذّر تحميل مكتبة Excel")); document.head.appendChild(s) });
      const all = async (t, cols) => { const out = []; for (let f = 0; f < 200000; f += 1000) { const { data, error } = await sb.from(t).select(cols).range(f, f + 999); if (error) throw error; out.push(...(data || [])); if (!data || data.length < 1000) break } return out };
      const opt = async (t, cols) => { try { return await all(t, cols) } catch (e) { return [] } };
      const [ST, INF, AS, SU, CL, CM, AT] = await Promise.all([all("students", "*"), opt("students_info", "*"), opt("assignments", "id,kind,title,class_id,opens_at,due_at,nq"), opt("assignment_subs", "assignment_id,code,attempt,started_at,submitted_at,correct,total,score,late,pending"), opt("classes", "id,name"), opt("class_members", "code,class_id"), opt("attempts", "code,correct,created_at")]);
      const nm = {}, inf = {}, cn = {}, an = {}; ST.forEach(s => nm[s.code] = s.name); INF.forEach(r => { inf[r.code] = r; if (!nm[r.code]) nm[r.code] = r.name }); CL.forEach(c => cn[c.id] = c.name); AS.forEach(a => an[a.id] = a);
      const mc = {}; CM.forEach(m => (mc[m.code] = mc[m.code] || []).push(cn[m.class_id] || ""));
      const d = v => v ? new Date(v).toLocaleString("en-GB", { hour12: false }).replace(",", "") : "";
      const KN = { student: "طالب", gift: "هدية", guest: "ضيف" }, SN = { approved: "مقبول", pending: "ينتظر", rejected: "مرفوض" };
      const s1 = ST.map(s => ({ "الرمز": s.code, "الاسم": s.name, "جوال الطالب": s.phone || "", "جوال ولي الأمر": s.parent_phone || (inf[s.code] || {}).parent_phone || "", "الحالة": SN[s.status] || s.status || "", "النوع": KN[s.kind] || s.kind || "", "الفصول": (mc[s.code] || []).join("، "), "ملاحظة المعلم": (inf[s.code] || {}).note || "", "تاريخ التسجيل": d(s.created_at) }));
      const s2 = SU.filter(u => an[u.assignment_id]).map(u => { const a = an[u.assignment_id]; return { "الطالب": nm[u.code] || u.code, "الرمز": u.code, "النوع": a.kind === "test" ? "اختبار" : "واجب", "العنوان": a.title, "الفصل": cn[a.class_id] || "", "المحاولة": u.attempt, "الحالة": !u.submitted_at ? "لم يسلّم" : u.pending ? "ينتظر التصحيح" : "مصحّح", "الصحيح": u.correct ?? "", "من": u.total ?? "", "الدرجة %": u.score ?? "", "متأخر": u.late ? "نعم" : "", "وقت التسليم": d(u.submitted_at), "آخر موعد": d(a.due_at) } });
      const P = {}; AT.forEach(r => { const o = P[r.code] = P[r.code] || { n: 0, c: 0, last: "" }; o.n++; if (r.correct) o.c++; if (r.created_at > o.last) o.last = r.created_at });
      const s3 = Object.keys(P).map(c => ({ "الطالب": nm[c] || c, "الرمز": c, "عدد أسئلة التدريب": P[c].n, "الصحيح": P[c].c, "النسبة %": P[c].n ? Math.round(100 * P[c].c / P[c].n) : "", "آخر نشاط": d(P[c].last) })).sort((x, y) => y["عدد أسئلة التدريب"] - x["عدد أسئلة التدريب"]);
      const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
      [["الطلاب", s1], ["الاختبارات والواجبات", s2], ["التدريب", s3]].forEach(([n, rows]) => { const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ "—": "لا توجد بيانات" }]); const k = Object.keys(rows[0] || { "—": 1 }); ws["!cols"] = k.map(h => ({ wch: Math.min(40, Math.max(h.length + 2, ...rows.slice(0, 300).map(r => String(r[h] ?? "").length + 2))) })); XLSX.utils.book_append_sheet(wb, ws, n) });
      XLSX.writeFile(wb, "Imtiyaz-backup-" + new Date().toISOString().slice(0, 10) + ".xlsx");
      say(`✅ تم التحميل: ${s1.length} طالباً · ${s2.length} نتيجة اختبار وواجب · ${AT.length} إجابة تدريب.`);
    } catch (e) { say("تعذّر تجهيز الملف: " + (e.message || e)) }
    btn.disabled = false;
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
      <p class="small">الطالب يسجّل باسمه ورقم جواله ورقم ولي أمره ورمز سري يختاره، ويدخل فوراً كطالب خارج الفصول. هنا تظهر فقط الطلبات القديمة التي كانت بانتظار الموافقة.</p>
      ${pend.length ? `<div style="overflow-x:auto"><table class="tbl">${head}<tbody>${pend.map(row).join("")}</tbody></table></div>` : `<p class="empty">لا توجد طلبات جديدة.</p>`}
      <p class="small">رابط التسجيل الذي ترسله للطلاب: <a class="ltr" href="${esc(site())}" target="_blank">${esc(site())}</a> ← «سجّل الآن»</p></div>
    <div class="card"><div class="trow"><h2 class="pt" style="margin:0;font-size:1.1rem">✅ المقبولون (${L.filter(s => s.status === "approved").length})</h2><span class="kcount">${["student", "gift", "guest"].map(k => `${KIC[k]} ${L.filter(s => s.status === "approved" && kindOf(s) === k).length}`).join(" · ")}</span><span class="tsp"></span>
      <input class="inp" id="sq" placeholder="🔎 بحث بالاسم أو الرقم" value="${esc(q)}" style="width:auto;min-width:200px"></div>
      ${app.length ? `<div style="overflow-x:auto"><table class="tbl">${head}<tbody>${app.map(row).join("")}</tbody></table></div>` : `<p class="empty">لا يوجد طلاب مقبولون${q ? " بهذا البحث" : " بعد"}.</p>`}</div>
    ${other.length ? `<details class="card"><summary><b>🗑 حسابات قديمة موقوفة أو مرفوضة (${other.length}) — احذفها</b></summary><div style="overflow-x:auto"><table class="tbl">${head}<tbody>${other.map(row).join("")}</tbody></table></div></details>` : ""}`;
    $("#srf").onclick = () => { note = ""; load() };
    $("#sq").oninput = e => { q = e.target.value.trim().toLowerCase(); const p = e.target.selectionStart; draw(); const i = $("#sq"); i.focus(); i.setSelectionRange(p, p) };
    if ($("#okall")) $("#okall").onclick = async () => { if (!confirm("قبول كل الطلبات (" + pend.length + ")؟")) return; for (const s of pend) await approve(s, true); note = "✅ تم قبول " + pend.length + " طلاب. أبلغهم من زر «🟢 إبلاغ الطالب»."; load() };
    el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => act(b.dataset.a, L.find(s => s.code === b.dataset.c), b));
    el.insertAdjacentHTML("beforeend", `<div class="card bkc"><div class="trow"><div><h2 class="pt" style="margin:0;font-size:1.05rem">💾 نسخة احتياطية</h2><p class="small" style="margin:4px 0 0">ملف Excel فيه كل الطلاب، ونتائج الاختبارات والواجبات، وملخص التدريب. احفظه في مكان آمن كل أسبوع.</p></div><span class="tsp"></span><button class="btn primary" id="bkx">⬇️ تحميل ملف Excel</button></div><p class="small" id="bkm" hidden></p></div>`);
    el.querySelector("#bkx").onclick = backup;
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
    if (a === "fu" || a === "nofu") { const base = a === "fu" && fuOn(s) ? new Date(s.full_until).getTime() : Date.now(), until = a === "fu" ? new Date(base + 30 * 864e5).toISOString() : null;
      const { error } = await sb.from("students").update({ full_until: until }).eq("code", s.code);
      if (error) { alert(/full_until/.test(error.message) ? "نفّذ ملف supabase_v272.sql في Supabase أولاً." : error.message); btn.disabled = false; return }
      note = a === "fu" ? `🔓 <b>${esc(s.name)}</b> لديه وصول كامل للمنصة حتى ${fmt(until)}.` : `أُلغي الوصول الكامل لـ <b>${esc(s.name)}</b>.`; return load() }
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
      if (!confirm("🗑 حذف «" + s.name + "» نهائياً؟\n\nسيُحذف هو وكل نتائجه: التدريب، الاختبارات والواجبات، حلول الحصة التفاعلية، وتقارير ولي الأمر.\nلا يمكن استرجاعها بعد الحذف.")) { btn.disabled = false; return }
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
