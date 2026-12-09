/* ============================================================
   لوحة المعلم — الاختبارات والواجبات
   إنشاء اختبار أو واجب لفصل أو للجميع، ومتابعة من سلّم ودرجته،
   والسماح بإعادة الاختبار لطالب، ورسالة جاهزة لمجموعة واتساب.
   ============================================================ */
(function () {
  "use strict";
  const C = window.IMTIYAZ_CONFIG || {};
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = d => { try { return new Date(d).toLocaleString("ar-QA-u-nu-latn", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) } catch (e) { return "" } };
  const fmtS = d => { try { return new Date(d).toLocaleString("ar-QA-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) } catch (e) { return "" } };
  const local = d => { const x = new Date(d), p = n => String(n).padStart(2, "0"); return x.getFullYear() + "-" + p(x.getMonth() + 1) + "-" + p(x.getDate()) + "T" + p(x.getHours()) + ":" + p(x.getMinutes()) };
  const lessonName = n => { for (const u of C.units || []) for (const l of u.lessons || []) if (l[0] === n) return l[1]; return "" };
  const kindOf = s => s.kind === "guest" || /^guest-/.test(s.phone || "") ? "guest" : s.kind === "gift" ? "gift" : "student";
  let sb = null, el = null, D = { A: [], S: [], cls: [], mem: [], st: [] }, view = "list";

  async function load() {
    const [a, s, c, m, st] = await Promise.all([
      sb.from("assignments").select("*").order("created_at", { ascending: false }),
      sb.from("assignment_subs").select("id,assignment_id,code,attempt,started_at,submitted_at,correct,total,score,late"),
      sb.from("classes").select("id,name").order("sort", { ascending: true }),
      sb.from("class_members").select("code,class_id"),
      sb.from("students").select("*").eq("status", "approved")]);
    if (a.error) throw a.error;
    D = { A: a.data || [], S: s.data || [], cls: c.data || [], mem: m.data || [], st: (st.data || []).filter(x => kindOf(x) !== "guest") };
  }
  const cname = id => id ? ((D.cls.find(c => c.id === id) || {}).name || "فصل") : "كل الطلاب";
  const targets = a => a.class_id ? D.mem.filter(m => m.class_id === a.class_id).map(m => D.st.find(s => s.code === m.code)).filter(Boolean) : D.st;
  const subsOf = (a, code) => D.S.filter(s => s.assignment_id === a.id && s.code === code).sort((x, y) => x.attempt - y.attempt);
  function stats(a) {
    const T = targets(a), done = T.filter(s => subsOf(a, s.code).some(x => x.submitted_at)), sc = done.map(s => subsOf(a, s.code).find(x => x.submitted_at).score || 0);
    return { n: T.length, done: done.length, avg: sc.length ? Math.round(sc.reduce((t, x) => t + x, 0) / sc.length) : null };
  }
  const status = a => { const now = Date.now(); return now < new Date(a.opens_at) ? ["لم يبدأ", "wait"] : now <= new Date(a.due_at) ? ["مفتوح الآن", "open"] : ["انتهى", "done"] };
  function groupMsg(a) {
    const L = a.lessons.map(n => "الدرس " + n + (lessonName(n) ? " (" + lessonName(n) + ")" : "")).join("، ");
    return [(a.kind === "test" ? "📝 *اختبار:* " : "📚 *واجب:* ") + a.title, "📖 " + L, "🕒 متاح من " + fmt(a.opens_at), "⏳ آخر موعد " + fmt(a.due_at),
      a.minutes ? "⏱️ المدة " + a.minutes + " دقيقة من لحظة البدء — محاولة واحدة." : "✍️ " + a.nq + " أسئلة — محاولة واحدة.",
      "تجده في المنصة ← «📝 اختباراتي وواجباتي»:", new URL("./", location.href).href, "", "النتيجة والحل تظهر للجميع بعد انتهاء الموعد. بالتوفيق 🌟"].join("\n");
  }
  function copy(t, btn) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { if (btn) btn.textContent = "✓ نُسخت" }, () => { prompt("انسخ الرسالة:", t) }) }

  function drawList() {
    view = "list";
    el.innerHTML = `<div class="card"><div class="trow" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h1 class="pt" style="margin:0">📝 الاختبارات والواجبات</h1>
        <div class="trow"><button class="btn primary" data-new="test">＋ اختبار جديد</button><button class="btn" data-new="hw">＋ واجب جديد</button></div></div>
        <p class="small">ما ترسله هنا هو ما يُقيَّم به الطالب ويصل لولي الأمر. أسئلته من أسئلة محجوزة لا تظهر للطلاب في التدريب واختبارات الدروس. لكل طالب محاولة واحدة، والنتيجة تظهر له بعد الموعد.</p></div>
      ${D.A.length ? D.A.map(a => { const s = stats(a), [stT, stC] = status(a);
        return `<div class="card asgrow"><div class="trow" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
            <div><span class="chip">${a.kind === "test" ? "📝 اختبار" : "📚 واجب"}</span> <b>${esc(a.title)}</b> <span class="ast ${stC}">${stT}</span>
              <div class="small">${esc(cname(a.class_id))} · الدروس ${esc(a.lessons.join("، "))} · ${a.nq} أسئلة${a.minutes ? " · " + a.minutes + " دقيقة" : ""} · حتى ${fmtS(a.due_at)}</div></div>
            <button class="btn" data-open="${a.id}">التفاصيل</button></div>
          <div class="asbar"><i style="width:${s.n ? Math.round(100 * s.done / s.n) : 0}%"></i></div>
          <div class="small">سلّم <b>${s.done}</b> من ${s.n}${s.avg != null ? ` · متوسط الدرجات <b>${s.avg}%</b>` : ""}</div></div>` }).join("")
        : `<div class="card"><p class="empty">لم ترسل اختباراً أو واجباً بعد.</p></div>`}`;
    el.querySelectorAll("[data-new]").forEach(b => b.onclick = () => drawNew(b.dataset.new, null));
    el.querySelectorAll("[data-open]").forEach(b => b.onclick = async () => { b.disabled = true; try { await load() } catch (e) {} drawOne(b.dataset.open) });
  }
  /* ---------- بنك الأسئلة: يُحمَّل من ملفات الوحدات ---------- */
  const PR = () => window.IMTIYAZ_PRINT;
  const lessonOf = n => { const R = PR() && PR().units, U = R && R[+String(n).split(".")[0]]; return U && U.lessons && U.lessons[n] || null };
  const itemOf = qid => { const [n, k, id] = String(qid).split("|"), L = lessonOf(n); return L && L.mcq && (L.mcq[k] || []).find(x => String(x.id) === id) || null };
  const ideaName = qid => { const [n, k] = String(qid).split("|"), L = lessonOf(n); return L && L.ideas && L.ideas[k - 1] ? L.ideas[k - 1].n : "" };
  function bank(lessons, withPrac) {
    const out = [];
    for (const n of lessons) { const L = lessonOf(n); if (!L || !L.mcq) continue;
      for (const k in L.mcq) (L.mcq[k] || []).forEach((x, j) => { const res = j % 4 === 2; if (res || withPrac) out.push({ qid: n + "|" + k + "|" + x.id, n, k: +k, res }) }) }
    return out;
  }
  function autoPick(B0, nq) { /* توزيع متوازن على الأفكار، والمحجوزة أولاً */
    const by = {}; B0.slice().sort((a, b) => b.res - a.res).forEach(x => (by[x.n + "|" + x.k] = by[x.n + "|" + x.k] || []).push(x));
    const keys = Object.keys(by), out = []; let r = 0;
    while (out.length < Math.min(nq, B0.length) && r < 999) { const a = by[keys[r % keys.length]]; if (a.length) out.push(a.splice(Math.floor(Math.random() * Math.min(a.length, a.filter(x => x.res).length || a.length)), 1)[0].qid); r++ }
    return out;
  }
  const stepHtml = s => (s || []).map(x => String(x).charAt(0) === "@" ? `<p>${String(x).slice(1)}</p>` : `<div>\\[${x}\\]</div>`).join("");
  function qCard(qid, k, tools) {
    const it = itemOf(qid); if (!it) return "";
    return `<div class="qpv" data-q="${esc(qid)}"><div class="qph"><b>${k + 1}</b><span class="small">الدرس ${esc(qid.split("|")[0])} · ${esc(ideaName(qid))}</span>${tools || ""}</div>
      <div class="qpq">${it.q}</div><div class="qpo">${it.o.map((o, i) => `<span class="${o.ok ? "ok" : ""}">${"ABCD"[i]}) \\(${o.t}\\)${o.ok ? " ✓" : ""}</span>`).join("")}</div>
      <details><summary>الحل</summary>${stepHtml(it.s)}</details></div>`;
  }
  async function drawNew(kind, cls) {
    view = "new";
    el.innerHTML = `<p class="empty">جارٍ تحميل بنك الأسئلة…</p>`;
    try { if (PR()) await PR().loadUnits() } catch (e) {}
    const now = new Date(), due = new Date(now.getTime() + (kind === "test" ? 1 : 3) * 864e5); due.setHours(21, 0, 0, 0);
    const units = (C.units || []).filter(u => u.lessons && u.lessons.length);
    const st = { sel: [], prac: false };
    el.innerHTML = `<div class="card asnew"><h1 class="pt">${kind === "test" ? "📝 اختبار جديد" : "📚 واجب جديد"}</h1>
      <label class="small">لمن؟</label><select class="inp" id="acl"><option value="">كل الطلاب</option>${D.cls.map(c => `<option value="${c.id}" ${cls === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
      <label class="small">الدروس (اختر درساً أو أكثر)</label>
      <div class="asles">${units.map(u => `<details ${u.u === 4 ? "open" : ""}><summary>${esc(u.name)} — ${esc(u.title)}</summary>${u.lessons.map(([n, t]) => `<label class="aschk"><input type="checkbox" value="${n}"> ${n} ${esc(t)}</label>`).join("")}</details>`).join("")}</div>
      <label class="small">العنوان</label><input class="inp" id="atl" placeholder="${kind === "test" ? "مثال: اختبار الدرس 4.3" : "مثال: واجب الدرس 4.3"}">
      <div class="asgrid"><label class="small">عدد الأسئلة<input class="inp" type="number" id="anq" min="1" max="30" value="${kind === "test" ? 10 : 8}"></label>
        ${kind === "test" ? `<label class="small">المدة بالدقائق<input class="inp" type="number" id="amin" min="5" max="180" value="20"></label>` : ""}
        <label class="small">يبدأ<input class="inp" type="datetime-local" id="aop" value="${local(now)}"></label>
        <label class="small">آخر موعد<input class="inp" type="datetime-local" id="adu" value="${local(due)}"></label></div>
      </div>
      <div class="card"><div class="trow" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><h3 style="margin:0">👁 معاينة الأسئلة <span id="qcnt" class="small"></span></h3>
        <div class="trow"><button class="btn sm" id="qnew">🎲 اختيار جديد</button><label class="small"><input type="checkbox" id="qprac"> ضمّ أسئلة التدريب أيضاً</label></div></div>
        <p class="small">كل الطلاب يحلون <b>نفس هذه الأسئلة</b>، بترتيب مختلف للأسئلة والاختيارات. يمكنك استبدال أي سؤال أو حذفه أو إضافة غيره.</p>
        <div id="qsel"><p class="empty">اختر الدروس أولاً.</p></div>
        <details id="qmore"><summary>＋ أسئلة أخرى متاحة من نفس الدروس</summary><div id="qrest"></div></details></div>
      <div class="card"><div class="err" id="aer"></div><div class="trow"><button class="btn primary lg" id="ago">إرسال ${kind === "test" ? "الاختبار" : "الواجب"}</button><button class="btn" id="aback">إلغاء</button></div></div>`;
    const tl = el.querySelector("#atl"), lessons = () => [...el.querySelectorAll(".aschk input:checked")].map(x => x.value);
    const drawQ = () => {
      const L = lessons(), B0 = bank(L, st.prac), selSet = new Set(st.sel);
      el.querySelector("#qcnt").textContent = st.sel.length ? `(${st.sel.length} سؤالاً)` : "";
      el.querySelector("#qsel").innerHTML = st.sel.length ? st.sel.map((q, k) => qCard(q, k, `<span class="qpt"><button class="btn sm" data-sw="${esc(q)}">🔄 استبدل</button><button class="btn sm" data-rm="${esc(q)}">✕ احذف</button></span>`)).join("") : `<p class="empty">${L.length ? "لا توجد أسئلة كافية في هذه الدروس — فعّل «ضمّ أسئلة التدريب أيضاً»." : "اختر الدروس أولاً."}</p>`;
      const rest = B0.filter(x => !selSet.has(x.qid));
      el.querySelector("#qrest").innerHTML = rest.length ? rest.map((x, k) => qCard(x.qid, k, `<span class="qpt">${x.res ? "" : '<span class="small">من التدريب</span>'}<button class="btn sm primary" data-ad="${esc(x.qid)}">＋ أضف</button></span>`)).join("") : `<p class="small">لا توجد أسئلة أخرى.</p>`;
      if (PR()) PR().math(el);
      el.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { st.sel = st.sel.filter(q => q !== b.dataset.rm); el.querySelector("#anq").value = st.sel.length; drawQ() });
      el.querySelectorAll("[data-ad]").forEach(b => b.onclick = () => { st.sel.push(b.dataset.ad); el.querySelector("#anq").value = st.sel.length; drawQ() });
      el.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => { const q = b.dataset.sw, [n, k] = q.split("|"), cand = B0.filter(x => !st.sel.includes(x.qid));
        const same = cand.filter(x => x.n === n && String(x.k) === k), pick = (same.length ? same : cand)[Math.floor(Math.random() * (same.length || cand.length))];
        if (!pick) return alert("لا يوجد سؤال بديل في هذه الدروس."); st.sel[st.sel.indexOf(q)] = pick.qid; drawQ() });
    };
    const regen = () => { st.sel = autoPick(bank(lessons(), st.prac), +el.querySelector("#anq").value || 10); drawQ() };
    el.querySelectorAll(".aschk input").forEach(c => c.onchange = () => { const L = lessons(); if (!tl.dataset.touched) tl.value = L.length ? (kind === "test" ? "اختبار " : "واجب ") + (L.length === 1 ? "الدرس " + L[0] : "الدروس " + L.join(" و")) : ""; regen() });
    tl.oninput = () => tl.dataset.touched = 1;
    el.querySelector("#anq").onchange = () => { const n = Math.max(1, Math.min(30, +el.querySelector("#anq").value || 1));
      if (n === st.sel.length) return;
      if (n < st.sel.length) st.sel = st.sel.slice(0, n); else if (n > st.sel.length) { const B0 = bank(lessons(), st.prac).filter(x => !st.sel.includes(x.qid)); st.sel = st.sel.concat(autoPick(B0, n - st.sel.length)) } drawQ() };
    el.querySelector("#qnew").onclick = regen;
    el.querySelector("#qprac").onchange = e => { st.prac = e.target.checked; regen() };
    el.querySelector("#aback").onclick = drawList;
    el.querySelector("#ago").onclick = async () => {
      const L = lessons(), er = el.querySelector("#aer");
      const row = { kind, title: tl.value.trim(), lessons: L, qids: st.sel.slice(), nq: st.sel.length, minutes: kind === "test" ? Math.max(5, +el.querySelector("#amin").value || 20) : null,
        class_id: el.querySelector("#acl").value || null, opens_at: new Date(el.querySelector("#aop").value).toISOString(), due_at: new Date(el.querySelector("#adu").value).toISOString() };
      if (!L.length) return er.textContent = "اختر درساً واحداً على الأقل.";
      if (!row.qids.length) return er.textContent = "لا توجد أسئلة مختارة.";
      if (!row.title) return er.textContent = "اكتب العنوان.";
      if (new Date(row.due_at) <= new Date(row.opens_at)) return er.textContent = "آخر موعد يجب أن يكون بعد وقت البدء.";
      const b = el.querySelector("#ago"); b.disabled = true;
      let { data, error } = await sb.from("assignments").insert(row).select();
      if (error && /qids/.test(error.message)) { b.disabled = false; er.textContent = "نفّذ ملف supabase_assign_preview.sql في Supabase أولاً."; return }
      if (error) { b.disabled = false; er.textContent = /assignments/.test(error.message) ? "نفّذ ملف supabase_assign.sql في Supabase أولاً." : error.message; return }
      D.A.unshift(data[0]); drawOne(data[0].id, true);
    };
  }
  function drawOne(id, fresh) {
    view = "one";
    const a = D.A.find(x => x.id === id); if (!a) return drawList();
    const s = stats(a), T = targets(a).slice().sort((x, y) => x.name.localeCompare(y.name, "ar"));
    const rows = T.map(st => { const S = subsOf(a, st.code), done = S.filter(x => x.submitted_at), open = S.find(x => !x.submitted_at), retake = (a.retake_codes || []).includes(st.code);
      const res = done.length ? done.map(x => `<span class="rsc ${x.score >= 80 ? "g" : x.score >= 55 ? "y" : "r"}">${x.correct} من ${x.total} · ${x.score}%</span>${x.late ? ' <span class="small">⏰ متأخر</span>' : ""}`).join(" ثم ") : open ? `<span class="small">⏳ بدأ ${fmtS(open.started_at)} ولم يسلّم</span>` : `<span class="small">❌ لم يبدأ</span>`;
      return `<tr><td><b>${esc(st.name)}</b></td><td>${res}</td><td class="small">${done.length ? fmtS(done[done.length - 1].submitted_at) : ""}</td>
        <td>${a.kind === "test" && done.length === 1 ? `<button class="btn sm" data-rt="${st.code}">${retake ? "إلغاء الإعادة" : "🔁 اسمح بإعادته"}</button>` : ""}</td></tr>` }).join("");
    el.innerHTML = `<div class="card"><button class="btn sm" id="abk">‹ كل الاختبارات والواجبات</button> <button class="btn sm" id="arf">↻ تحديث</button>
        <h1 class="pt" style="margin-top:8px">${a.kind === "test" ? "📝" : "📚"} ${esc(a.title)}</h1>
        <div class="small">${esc(cname(a.class_id))} · الدروس ${esc(a.lessons.join("، "))} · ${a.nq} أسئلة${a.minutes ? " · " + a.minutes + " دقيقة" : ""}<br>من ${fmt(a.opens_at)} حتى ${fmt(a.due_at)}</div>
        <div class="kpis"><div><b>${s.done}/${s.n}</b><span>سلّم</span></div><div><b>${s.avg != null ? s.avg + "%" : "—"}</b><span>متوسط الدرجات</span></div></div>
        ${fresh ? `<p class="okmsg">✅ تم الإرسال. انسخ الرسالة وأرسلها في مجموعة الواتساب:</p>` : `<h3 style="margin:12px 0 4px">📋 رسالة مجموعة الواتساب</h3>`}
        <textarea class="inp wapreview" rows="8" readonly id="agm">${esc(groupMsg(a))}</textarea>
        <div class="trow" style="margin-top:6px"><button class="btn primary" id="acp">📋 نسخ الرسالة</button><button class="btn" id="aext">تمديد الموعد يوماً</button><button class="btn" id="adel" style="color:#b91c1c">حذف</button></div></div>
      <div class="card"><details id="aqs"><summary><b>👁 أسئلة ${a.kind === "test" ? "الاختبار" : "الواجب"} (${a.qids ? a.qids.length : a.nq})</b></summary><div id="aqv">${a.qids ? "" : `<p class="small">هذا أُرسل قبل ميزة المعاينة: كل طالب أخذ أسئلة مختلفة من الدروس المختارة.</p>`}</div></details></div>
      <div class="card"><h3 style="margin:0 0 8px">الطلاب</h3><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الطالب</th><th>النتيجة</th><th>وقت التسليم</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="4" class="empty">لا يوجد طلاب في هذا الفصل.</td></tr>`}</tbody></table></div>
        ${a.kind === "test" ? `<p class="small">🔁 «اسمح بإعادته» تفتح للطالب محاولة ثانية (مثلاً بعد حصة المراجعة). تظهر الدرجتان في تقرير ولي الأمر.</p>` : ""}</div>`;
    if (a.qids) el.querySelector("#aqs").ontoggle = async e => { if (!e.target.open || e.target.dataset.done) return; e.target.dataset.done = 1; try { if (PR()) await PR().loadUnits() } catch (x) {}
      el.querySelector("#aqv").innerHTML = a.qids.map((q, k) => qCard(q, k, "")).join(""); if (PR()) PR().math(el.querySelector("#aqv")) };
    el.querySelector("#abk").onclick = async () => { try { await load() } catch (e) {} drawList() };
    el.querySelector("#arf").onclick = async () => { try { await load() } catch (e) {} drawOne(a.id) };
    el.querySelector("#acp").onclick = e => copy(groupMsg(a), e.target);
    el.querySelector("#aext").onclick = async () => { const nd = new Date(new Date(a.due_at).getTime() + 864e5).toISOString(); const r = await sb.from("assignments").update({ due_at: nd }).eq("id", a.id); if (!r.error) { a.due_at = nd; drawOne(a.id) } };
    el.querySelector("#adel").onclick = async () => { if (!confirm("حذف «" + a.title + "» وكل حلول الطلاب فيه؟")) return; const r = await sb.from("assignments").delete().eq("id", a.id); if (!r.error) { D.A = D.A.filter(x => x.id !== a.id); drawList() } };
    el.querySelectorAll("[data-rt]").forEach(b => b.onclick = async () => {
      const c = b.dataset.rt, L = new Set(a.retake_codes || []); L.has(c) ? L.delete(c) : L.add(c);
      const r = await sb.from("assignments").update({ retake_codes: [...L] }).eq("id", a.id); if (!r.error) { a.retake_codes = [...L]; drawOne(a.id) } });
  }
  async function mount(box, client, opt) {
    el = box; sb = client; el.innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
    try { await load(); if (opt && opt.new) drawNew(opt.new, opt.cls || null); else drawList() }
    catch (e) { el.innerHTML = `<div class="card"><h1 class="pt">تعذّر التحميل</h1><p class="small ltr">${esc(e.message || e)}</p><p>إذا كانت أول مرة: نفّذ ملف <b>supabase_assign.sql</b> في Supabase ← SQL Editor.</p></div>` }
  }
  window.IMZ_ASSIGN = { mount };
})();
