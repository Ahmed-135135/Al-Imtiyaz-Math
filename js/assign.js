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
      sb.from("assignment_subs").select("id,assignment_id,code,attempt,started_at,submitted_at,correct,total,score,late,pending,auto_c,answers,qids,review"),
      sb.from("classes").select("id,name,sort").order("sort", { ascending: true }),
      sb.from("class_members").select("code,class_id"),
      sb.from("students").select("*").eq("status", "approved")]);
    if (a.error) throw a.error;
    let S0 = s, essayOK = !s.error; if (s.error) S0 = await sb.from("assignment_subs").select("id,assignment_id,code,attempt,started_at,submitted_at,correct,total,score,late,answers,qids");
    D = { essayOK,  A: a.data || [], S: S0.data || [], cls: c.data || [], mem: m.data || [], st: (st.data || []).filter(x => kindOf(x) !== "guest") };
  }
  const gtoast = m => { let t = document.getElementById("gtst"); if (!t) { t = document.createElement("div"); t.id = "gtst"; t.className = "gtst"; document.body.appendChild(t) } t.textContent = m; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 3200) };
  const cname = id => id ? ((D.cls.find(c => c.id === id) || {}).name || "فصل") : "كل الطلاب";
  const CPAL = ["#0f766e", "#1d4ed8", "#c2410c", "#7c3aed", "#15803d", "#be185d", "#b45309", "#4338ca"];
  const ccolA = id => { const c = id && D.cls.find(x => x.id === id); return c ? CPAL[(c.sort || 0) % CPAL.length] : "#64748b" };
  const left = a => { const ms = new Date(a.due_at) - Date.now(); if (ms <= 0) return ""; const h = Math.round(ms / 36e5), d = Math.floor(h / 24);
    return d >= 2 ? (d === 2 ? "يومان" : d <= 10 ? d + " أيام" : d + " يوماً") : d === 1 ? "يوم واحد" : h >= 1 ? (h === 1 ? "ساعة" : h === 2 ? "ساعتان" : h + " ساعات") : "أقل من ساعة" };
  let LF = { st: null, c: "", k: "" };
  const targets = a => a.class_id ? D.mem.filter(m => m.class_id === a.class_id).map(m => D.st.find(s => s.code === m.code)).filter(Boolean) : D.st;
  const subsOf = (a, code) => D.S.filter(s => s.assignment_id === a.id && s.code === code).sort((x, y) => x.attempt - y.attempt);
  function stats(a) {
    const T = targets(a), done = T.filter(s => subsOf(a, s.code).some(x => x.submitted_at)), sc = done.map(s => subsOf(a, s.code).find(x => x.submitted_at).score).filter(x => x != null), pend = done.filter(s => subsOf(a, s.code).some(x => x.submitted_at && x.pending)).length;
    return { n: T.length, done: done.length, pend, avg: sc.length ? Math.round(sc.reduce((t, x) => t + x, 0) / sc.length) : null };
  }
  const status = a => { const now = Date.now(); return now < new Date(a.opens_at) ? ["لم يبدأ", "wait"] : now <= new Date(a.due_at) ? ["مفتوح الآن", "open"] : ["انتهى", "done"] };
  function groupMsg(a) {
    const L = a.lessons.map(n => "الدرس " + n + (lessonName(n) ? " (" + lessonName(n) + ")" : "")).join("، ");
    return [(a.kind === "test" ? "📝 *اختبار:* " : "📚 *واجب:* ") + a.title, "📖 " + L, "🕒 متاح من " + fmt(a.opens_at), "⏳ آخر موعد " + fmt(a.due_at),
      a.minutes ? "⏱️ المدة " + a.minutes + " دقيقة من لحظة البدء — محاولة واحدة." : "✍️ " + a.nq + " أسئلة — محاولة واحدة.",
      "تجده في المنصة ← «📝 اختباراتي وواجباتي»:", new URL("./", location.href).href, "", "النتيجة والحل تظهر للجميع بعد انتهاء الموعد. بالتوفيق 🌟"].join("\n");
  }
  function copy(t, btn) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { if (btn) btn.textContent = "✓ نُسخت" }, () => { prompt("انسخ الرسالة:", t) }) }

  /* الاختبارات والواجبات: كل العمل داخل الفصول — بطاقة لكل فصل، والأرشيف للقديم */
  function drawList() {
    view = "cls";
    const per = D.cls.map(c => { const A = D.A.filter(a => a.class_id === c.id), S = A.map(a => ({ a, s: stats(a), st: status(a)[1] }));
      return { c, n: D.mem.filter(m => m.class_id === c.id).length, open: S.filter(x => x.st === "open").length, pend: S.reduce((t, x) => t + x.s.pend, 0), all: A.length } });
    const old = D.A.filter(a => !a.class_id).length;
    const PL = pendList(null);
    el.innerHTML = `<div class="card"><h1 class="pt" style="margin:0 0 4px">✍️ التصحيح والنتائج</h1><p class="small">صحّح ما ينتظرك بضغطة واحدة، وادخل أي فصل لترى نتائج اختباراته. إرسال الاختبارات من داخل الفصل.</p></div>
      ${PL.length ? `<div class="card gpend"><div class="gph"><h2>✍️ ينتظر تصحيحك (${PL.length})</h2><button class="btn primary lg" id="gall">ابدأ التصحيح ←</button></div>
        <div class="gpl">${PL.slice(0, 12).map(x => { const a = D.A.find(z => z.id === x.assignment_id), st = D.st.find(y => y.code === x.code);
          return `<button class="gpi" data-sid="${x.id}"><b>${esc(st ? st.name : x.code)}</b><small>${esc(a.title)} · ${esc(cname(a.class_id))}</small></button>` }).join("")}</div></div>` : `<div class="card gok">✅ لا يوجد ما ينتظر التصحيح.</div>`}
      <div class="clsg">${per.map(x => `<a class="clsc" style="--cc:${ccolA(x.c.id)}" href="class.html#/c/${x.c.id}/asg"><b>${esc(x.c.name)}</b><small>${x.n} طالباً · ${x.all} اختبار وواجب</small>
          <span class="clsb">${x.open ? `<i class="o">⏳ ${x.open} مفتوح</i>` : ""}${x.pend ? `<i class="p">✍️ ${x.pend} ينتظر تصحيحك</i>` : ""}${!x.open && !x.pend ? `<i>لا شيء مفتوح</i>` : ""}</span><span class="clsgo">ادخل الفصل ‹</span></a>`).join("") || `<p class="empty">لا توجد فصول بعد — أنشئ فصلاً من الفصل الذكي.</p>`}</div>
      <div class="card"><button class="btn" id="aarch">🗂️ الأرشيف — كل الاختبارات${old ? ` (منها ${old} قديم أُرسل لكل الطلاب)` : ""}</button></div>`;
    el.querySelector("#aarch").onclick = drawAll;
    const ga = el.querySelector("#gall"); if (ga) ga.onclick = () => startQueue(null, drawList);
    el.querySelectorAll(".gpi").forEach(b => b.onclick = () => { const L = pendList(null).map(x => x.id); Q = { L, i: Math.max(0, L.indexOf(b.dataset.sid)), aid: null, back: drawList }; nextQ() });
  }
  function drawAll() {
    view = "list";
    const all = D.A.map(a => ({ a, s: stats(a), st: status(a)[1] }));
    const pendT = all.reduce((t, x) => t + x.s.pend, 0), openN = all.filter(x => x.st === "open").length, firstP = all.find(x => x.s.pend);
    if (!LF.st) LF.st = openN || pendT ? "open" : "all";
    const cnt = k => all.filter(x => k === "all" || x.st === k || (k === "open" && x.s.pend && x.st === "done")).length;
    const L = all.filter(x => (LF.st === "all" || x.st === LF.st || (LF.st === "open" && x.s.pend)) && (!LF.c || (LF.c === "_all" ? !x.a.class_id : x.a.class_id === LF.c)) && (!LF.k || x.a.kind === LF.k))
      .sort((x, y) => (y.s.pend > 0) - (x.s.pend > 0) || ({ open: 0, wait: 1, done: 2 }[x.st] - { open: 0, wait: 1, done: 2 }[y.st]) || (x.st === "done" ? new Date(y.a.due_at) - new Date(x.a.due_at) : new Date(x.a.due_at) - new Date(y.a.due_at)));
    const card = ({ a, s, st }) => { const [stT] = status(a), pct = s.n ? Math.round(100 * s.done / s.n) : 0, bc = pct >= 80 ? "g" : pct >= 50 ? "y" : "r";
      return `<div class="acard" data-open="${a.id}" tabindex="0" role="button">
        <div class="ach"><span class="ak">${a.kind === "test" ? "📝" : "📚"}</span><b>${esc(a.title)}</b><span class="ast ${st}">${stT}</span></div>
        <div class="acm"><span class="acl" style="--cc:${ccolA(a.class_id)}">${esc(cname(a.class_id))}</span>${st === "open" ? `<span>⏳ يتبقى ${left(a)}</span>` : st === "wait" ? `<span>يبدأ ${fmtS(a.opens_at)}</span>` : `<span>انتهى ${fmtS(a.due_at)}</span>`}</div>
        <div class="small acx">الدروس ${esc(a.lessons.join("، "))} · ${a.nq} أسئلة${a.qids && a.qids.some(isE) ? " (" + a.qids.filter(isE).length + " مقالي)" : ""}${a.minutes ? " · " + a.minutes + " د" : ""}</div>
        <div class="asbar ${bc}"><i style="width:${pct}%"></i></div>
        <div class="acs"><span>سلّم <b>${s.done}</b> من ${s.n}</span>${s.avg != null ? `<span>المتوسط <b class="sc ${s.avg >= 80 ? "g" : s.avg >= 55 ? "y" : "r"}">${s.avg}%</b></span>` : ""}</div>
        ${s.pend ? `<div class="acp">✍️ ${s.pend} ${s.pend === 1 ? "حل مقالي ينتظر" : "حلول مقالية تنتظر"} تصحيحك</div>` : ""}
        <div class="aca"><button class="btn sm" data-wa="${a.id}" title="نسخ رسالة الواتساب">📋 واتساب</button>${st !== "wait" && s.done < s.n ? `<button class="btn sm" data-rm="${a.id}" title="تذكير من لم يسلّم">🔔 تذكير (${s.n - s.done})</button>` : ""}</div></div>` };
    el.innerHTML = `<div class="ahead"><h1 class="pt">📝 الاختبارات والواجبات</h1><div class="trow"><button class="btn primary" data-new="test">＋ اختبار</button><button class="btn" data-new="hw">＋ واجب</button></div></div>
      <p class="small asub">ما ترسله هنا يُقيَّم به الطالب ويظهر لولي الأمر.</p>
      ${pendT || openN ? `<div class="await">${pendT ? `<button class="aw1" id="gopend">✍️ <b>${pendT}</b> ${pendT === 1 ? "حل مقالي ينتظر" : "حلول مقالية تنتظر"} تصحيحك ‹</button>` : ""}${openN ? `<span class="aw2">🟢 <b>${openN}</b> مفتوح الآن</span>` : ""}</div>` : ""}
      <div class="afilt"><div class="afl">${[["open", "مفتوح الآن"], ["wait", "قادم"], ["done", "انتهى"], ["all", "الكل"]].map(([k, t]) => `<button class="${LF.st === k ? "on" : ""}" data-st="${k}">${t} <i>${cnt(k)}</i></button>`).join("")}</div>
        <select class="inp sm" id="afc"><option value="">كل الفصول</option>${D.cls.map(c => `<option value="${c.id}" ${LF.c === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}<option value="_all" ${LF.c === "_all" ? "selected" : ""}>المرسَل لكل الطلاب</option></select>
        <select class="inp sm" id="afk"><option value="">اختبارات وواجبات</option><option value="test" ${LF.k === "test" ? "selected" : ""}>اختبارات فقط</option><option value="hw" ${LF.k === "hw" ? "selected" : ""}>واجبات فقط</option></select></div>
      ${L.length ? `<div class="asgg">${L.map(card).join("")}</div>` : `<div class="card"><p class="empty">${D.A.length ? "لا يوجد شيء هنا — جرّب «الكل»." : "لم ترسل اختباراً أو واجباً بعد."}</p></div>`}`;
    el.querySelectorAll("[data-new]").forEach(b => b.onclick = () => drawNew(b.dataset.new, null));
    el.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { LF.st = b.dataset.st; drawAll() });
    el.querySelector("#afc").onchange = e => { LF.c = e.target.value; drawAll() };
    el.querySelector("#afk").onchange = e => { LF.k = e.target.value; drawAll() };
    const gp = el.querySelector("#gopend"); if (gp) gp.onclick = () => drawOne(firstP.a.id, false, "pend");
    el.querySelectorAll("[data-wa]").forEach(b => b.onclick = e => { e.stopPropagation(); copy(groupMsg(D.A.find(x => x.id === b.dataset.wa)), b) });
    el.querySelectorAll("[data-rm]").forEach(b => b.onclick = e => { e.stopPropagation(); const a = D.A.find(x => x.id === b.dataset.rm); copy(remindMsg(a, targets(a).filter(t => !subsOf(a, t.code).some(x => x.submitted_at)).map(t => t.name)), b) });
    el.querySelectorAll(".acard").forEach(c => { const go = async () => { try { await load() } catch (e) {} drawOne(c.dataset.open) }; c.onclick = go; c.onkeydown = e => { if (e.key === "Enter") go() } });
  }
  /* ---------- بنك الأسئلة: يُحمَّل من ملفات الوحدات ----------
     الاختياري: "الدرس|الفكرة|الرقم" — المقالي: "الدرس|E|mz:الرقم" (من الملزمة) أو "الدرس|E|ex:الفكرة:الرقم" (من تدريبات الفكرة) */
  const EP = 3; /* درجة كل سؤال مقالي (الاختياري درجة واحدة) */
  const PR = () => window.IMTIYAZ_PRINT;
  const lessonOf = n => { const R = PR() && PR().units, U = R && R[+String(n).split(".")[0]]; return U && U.lessons && U.lessons[n] || null };
  const isE = qid => String(qid).split("|")[1] === "E";
  /* مصادر الأسئلة: المنصة "الدرس|الفكرة|الرقم" · الملزمة "|M|mz:" (اختياري) و"|E|mz:" (مقالي) · الكتاب "|E|bk:" · اختبارات سابقة "|M|px:" و"|E|px:" · تدريبات الفكرة "|E|ex:" */
  const unitOf = n => { const R = PR() && PR().units; return R && R[+String(n).split(".")[0]] };
  const pxOf = (n, id) => { const U = unitOf(n); return U && U.exams && (U.exams.q || []).find(x => String(x.id) === id) };
  const pxSrc = x => "اختبار " + (x.y || "") + (x.k ? " " + x.k : "") + (x.no ? " · س" + x.no : "");
  /* مفتاح الإجابات: يُحفظ مع الاختبار في قاعدة البيانات لتُحسب الدرجة هناك، ولا يصل للطالب */
  function keyOf(a) {
    let Q = (a.qids || []).filter(q => !isE(q));
    if (!(a.qids && a.qids.length)) { Q = []; (a.lessons || []).forEach(n => { const L = lessonOf(n); if (L && L.mcq) for (const k in L.mcq) (L.mcq[k] || []).forEach(x => Q.push(n + "|" + k + "|" + x.id)) }) }
    const K = {}; for (const q of Q) { const it = itemOf(q); if (!it || !it.o) continue; const ix = it.o.map((o, i) => o.ok ? i : -1).filter(i => i >= 0); if (!ix.length) return null; K[q] = ix }
    return Q.length && !Object.keys(K).length ? null : K;
  }
  /* الاختبارات المفتوحة التي أُرسلت قبل التحديث: يُضاف مفتاحها تلقائياً عند فتح الصفحة */
  async function fillKeys() {
    try { const now = Date.now(), L = D.A.filter(a => !a.akey && "akey" in a && new Date(a.due_at).getTime() > now); if (!L.length) return;
      if (PR() && PR().loadUnits) await PR().loadUnits();
      for (const a of L) { const k = keyOf(a); if (!k) continue; const r = await sb.from("assignments").update({ akey: k }).eq("id", a.id); if (!r.error) a.akey = k } } catch (e) {}
  }
  function itemOf(qid) {
    const [n, k, id] = String(qid).split("|"), L = lessonOf(n); if (!L) return null;
    const P = String(id).split(":");
    if (k === "M") {
      if (P[0] === "mz") { const q = L.mz && L.mz.q && L.mz.q[P[1]]; return q && q.ck && q.ck.o ? { q: String(q.q).replace(/<div class="opts[^"]*">(?:<div>[\s\S]*?<\/div>)*<\/div>/, ""), o: q.ck.o, s: q.s, idea: +q.idea || 0, src: "الملزمة س" + (q.l || "") } : null }
      if (P[0] === "px") { const x = pxOf(n, P[1]); return x && x.o ? { q: x.q, o: x.o.map((t, i) => ({ t, ok: i === x.a })), s: x.s, idea: 0, src: pxSrc(x) } : null }
      return null;
    }
    if (k !== "E") { const m = L.mcq && (L.mcq[k] || []).find(x => String(x.id) === id); return m ? Object.assign({ idea: +k, src: "تدريبات المنصة" }, m) : null }
    if (P[0] === "mz") { const q = L.mz && L.mz.q && L.mz.q[P[1]]; return q && q.q ? { essay: true, q: q.q, s: q.s, idea: +q.idea || 0, src: "الملزمة س" + (q.l || "") } : null }
    if (P[0] === "ex") { const I = L.ideas && L.ideas[P[1] - 1], x = I && (I.ex || []).find(y => String(y.id) === P[2]); return x ? { essay: true, q: x.q, s: x.s, idea: +P[1], src: "تدريبات المنصة" } : null }
    if (P[0] === "bk") { const q = L.book && L.book.q && L.book.q[P[1]]; return q && q.q ? { essay: true, q: q.q, s: q.s, idea: +q.idea || 0, src: "الكتاب س" + (q.l || "") } : null }
    if (P[0] === "px") { const x = pxOf(n, P[1]); return x ? { essay: true, q: x.q, s: x.s, idea: 0, src: pxSrc(x) } : null }
    return null;
  }
  const ideaName = qid => { const it = itemOf(qid), L = lessonOf(String(qid).split("|")[0]); return it && L && L.ideas && L.ideas[it.idea - 1] ? L.ideas[it.idea - 1].n : "" };
  /* بنك الاختياري: src = plat | mz | px — res = يُفضَّل في الاختيار التلقائي */
  let FAM = false; /* «أشكال مألوفة فقط»: يستبعد أسئلة التحدي ⭐ (ch) */
  const okF = q => !(FAM && q && q.ch);
  function bank(lessons, withPrac) {
    const out = [];
    for (const n of lessons) { const L = lessonOf(n); if (!L) continue;
      for (const k in (L.mcq || {})) (L.mcq[k] || []).forEach((x, j) => { const res = j % 4 === 2; if ((res || withPrac) && okF(x)) out.push({ qid: n + "|" + k + "|" + x.id, n, k: +k, res, src: "plat" }) });
      ((L.mz && L.mz.g) || []).forEach(G => (G.ids || []).forEach(id => { const q = L.mz.q[id]; if (q && q.ck && q.ck.o && okF(q)) out.push({ qid: n + "|M|mz:" + id, n, k: +q.idea || 0, res: false, src: "mz" }) }));
      const U = unitOf(n); ((U && U.exams && U.exams.q) || []).forEach(x => { if (x.l === n && x.o && x.a != null) out.push({ qid: n + "|M|px:" + x.id, n, k: 0, res: true, src: "px" }) }) }
    const seen = new Set(); return out.filter(x => !seen.has(x.qid) && seen.add(x.qid));
  }
  /* بنك المقالي: src = mz | bk | px | plat */
  function ebank(lessons) {
    const out = [];
    for (const n of lessons) { const L = lessonOf(n); if (!L) continue; const seen = new Set();
      ((L.mz && L.mz.g) || []).forEach(G => (G.ids || []).forEach(id => { const q = L.mz.q[id]; if (q && q.q && !seen.has(id) && okF(q)) { seen.add(id); out.push({ qid: n + "|E|mz:" + id, n, k: +q.idea || 0, res: true, src: "mz" }) } }));
      Object.keys((L.book && L.book.q) || {}).forEach(id => { const q = L.book.q[id]; if (q && q.q && okF(q)) out.push({ qid: n + "|E|bk:" + id, n, k: +q.idea || 0, res: false, src: "bk" }) });
      const U = unitOf(n); ((U && U.exams && U.exams.q) || []).forEach(x => { if (x.l === n && !x.o) out.push({ qid: n + "|E|px:" + x.id, n, k: 0, res: false, src: "px" }) });
      (L.ideas || []).forEach((I, ii) => (I.ex || []).filter(okF).forEach(x => out.push({ qid: n + "|E|ex:" + (ii + 1) + ":" + x.id, n, k: ii + 1, res: false, src: "plat" }))) }
    return out;
  }
  function autoPick(B0, nq) { /* توزيع متوازن على الأفكار، والمحجوزة أولاً */
    const by = {}; B0.slice().sort((a, b) => b.res - a.res).forEach(x => (by[x.n + "|" + x.k] = by[x.n + "|" + x.k] || []).push(x));
    const keys = Object.keys(by), out = []; let r = 0;
    while (out.length < Math.min(nq, B0.length) && r < 2000) { const a = by[keys[r % keys.length]]; if (a.length) out.push(a.splice(Math.floor(Math.random() * Math.min(a.length, a.filter(x => x.res).length || a.length)), 1)[0].qid); r++ }
    return out;
  }
  const stepHtml = s => (s || []).map(x => String(x).charAt(0) === "@" ? `<p>${String(x).slice(1)}</p>` : String(x).startsWith("%GRAPH") && window.IMZ_GRAPH ? IMZ_GRAPH.html(String(x), 0, false) : String(x).charAt(0) === "%" ? "" : `<div>\\[${x}\\]</div>`).join("");
  function qCard(qid, k, tools) {
    const it = itemOf(qid); if (!it) return "";
    return `<div class="qpv ${it.essay ? "es" : ""}" data-q="${esc(qid)}"><div class="qph"><b>${k + 1}</b><span class="qty">${it.essay ? "✍️ مقالي · " + EP + " درجات" : "☑️ اختياري"}</span><span class="small">الدرس ${esc(qid.split("|")[0])} · ${esc(ideaName(qid))}${it.src ? " · من " + it.src : ""}</span>${tools || ""}</div>
      <div class="qpq">${it.q}</div>${it.essay ? "" : `<div class="qpo">${it.o.map((o, i) => `<span class="${o.ok ? "ok" : ""}">${["أ", "ب", "ج", "د"][i] || i + 1}) \\(${o.t}\\)${o.ok ? " ✓" : ""}</span>`).join("")}</div>`}
      <details><summary>${it.essay ? "الحل النموذجي" : "الحل"}</summary>${stepHtml(it.s)}</details></div>`;
  }
  async function drawNew(kind, cls) {
    view = "new";
    el.innerHTML = `<p class="empty">جارٍ تحميل بنك الأسئلة…</p>`;
    try { if (PR()) await PR().loadUnits() } catch (e) {}
    const now = new Date(), due = new Date(now.getTime() + (kind === "test" ? 1 : 2) * 864e5); due.setHours(21, 0, 0, 0);
    const units = (C.units || []).filter(u => u.lessons && u.lessons.length);
    const st = { m: [], e: [], prac: false };
    el.innerHTML = `<div class="card asnew"><h1 class="pt">${kind === "test" ? "📝 اختبار جديد" : "📚 واجب جديد"}</h1>
      <label class="small">لمن؟</label>${cls && D.cls.some(c => c.id === cls) ? `<div class="aclk">🔒 لطلاب «${esc(cname(cls))}» فقط</div><input type="hidden" id="aclfix" value="${cls}">` : `<div class="acls" id="acl">${D.cls.map(c => `<label class="acx" style="--cc:${ccolA(c.id)}"><input type="checkbox" value="${c.id}"> ${esc(c.name)}</label>`).join("") || `<span class="small">لا توجد فصول بعد — أنشئ فصلاً من الفصل الذكي أولاً.</span>`}</div><p class="small">اختر فصلاً أو أكثر — لكل فصل اختبار مستقل بطلابه ونتائجه.</p>`}
      <label class="small">الدروس (اختر درساً أو أكثر)</label>
      <div class="asles">${units.map(u => `<details ${u.u === 4 ? "open" : ""}><summary>${esc(u.name)} — ${esc(u.title)}</summary>${u.lessons.map(([n, t]) => `<label class="aschk"><input type="checkbox" value="${n}"> ${n} ${esc(t)}</label>`).join("")}</details>`).join("")}</div>
      <label class="small">العنوان</label><input class="inp" id="atl" placeholder="${kind === "test" ? "مثال: اختبار الدرس 4.3" : "مثال: واجب الدرس 4.3"}">
      <div class="asgrid"><label class="small">☑️ أسئلة اختيارية<input class="inp" type="number" id="anq" min="0" max="30" value="${kind === "test" ? 8 : 6}"></label>
        <label class="small">✍️ أسئلة مقالية<input class="inp" type="number" id="ane" min="0" max="6" value="${kind === "test" ? 1 : 2}"></label>
        ${kind === "test" ? `<label class="small">المدة بالدقائق<input class="inp" type="number" id="amin" min="5" max="180" value="25"></label>` : ""}
        </div>
      <div class="dur"><span>يبدأ:</span><button type="button" data-op="now" class="on">الآن</button><button type="button" data-op="c">موعد آخر</button><input class="inp sm" type="datetime-local" id="aop" value="${local(now)}" hidden></div>
      <div class="dur"><span>ينتهي بعد:</span>${[[1, "يوم"], [2, "يومين"], [5, "5 أيام"], [7, "أسبوع"]].map(([d, t]) => `<button type="button" data-du="${d}" class="${d === (kind === "test" ? 1 : 2) ? "on" : ""}">${t}</button>`).join("")}<button type="button" data-du="c">موعد آخر</button><input class="inp sm" type="datetime-local" id="adu" value="${local(due)}" hidden></div>
      <p class="small dux" id="adx"></p>
      <p class="small">🔒 يُغلق تلقائياً عندما يسلّم كل الطلاب، دون انتظار نهاية المدة، وتظهر لهم النتائج.</p>
      <p class="small">الاختياري يُصحَّح تلقائياً (درجة لكل سؤال). المقالي يحله الطالب بالكتابة على الشاشة أو بتصوير دفتره، وتصحّحه أنت بالقلم الأحمر (${EP} درجات لكل سؤال).</p>
      </div>
      <div class="card"><div class="trow" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><h3 style="margin:0"><img class="emi" src="icons/e/eye.webp" alt=""> معاينة الأسئلة <span id="qcnt" class="small"></span></h3>
        <div class="trow"><button class="btn sm" id="qnew">🎲 اختيار جديد</button><label class="small"><input type="checkbox" id="qprac"> ضمّ أسئلة التدريب الاختيارية أيضاً</label><label class="small" title="يستبعد أسئلة الأشكال غير المألوفة ⭐ (الجذور واللوغاريتمات والكسرية...)"><input type="checkbox" id="qfam"> أشكال مألوفة فقط</label></div></div>
        <p class="small">كل الطلاب يحلون <b>نفس هذه الأسئلة</b>، بترتيب مختلف للأسئلة والاختيارات. يمكنك استبدال أي سؤال أو حذفه أو إضافة غيره.</p>
        <div id="qsel"><p class="empty">اختر الدروس أولاً.</p></div>
        <details id="qmore" open><summary>＋ أسئلة أخرى من نفس الدروس — اختر المصدر</summary>
          <div class="srcs"><span>المصدر:</span>${[["all", "الكل"], ["mz", "📘 الملزمة"], ["bk", "📗 الكتاب المدرسي"], ["px", "🗂️ اختبارات سابقة"], ["plat", "💻 تدريبات المنصة"]].map(([k, t]) => `<button type="button" data-rs="${k}" class="${k === "all" ? "on" : ""}">${t}</button>`).join("")}</div>
          <div class="srcs"><span>النوع:</span><button type="button" class="on" data-rk="m">☑️ اختيار من متعدد</button><button type="button" data-rk="e">✍️ مقالي</button></div><div id="qrest"></div></details></div>
      <div class="card"><div class="err" id="aer"></div><div class="trow"><button class="btn primary lg" id="ago">إرسال ${kind === "test" ? "الاختبار" : "الواجب"}</button><button class="btn" id="aback">إلغاء</button></div></div>`;
    /* المدة: يبدأ الآن أو موعد آخر — وينتهي بعد يوم/يومين/5 أيام/أسبوع (الساعة 9 مساءً) أو موعد آخر */
    { let du = kind === "test" ? 1 : 2; const op = el.querySelector("#aop"), dd = el.querySelector("#adu"), dx = el.querySelector("#adx");
      const fmtL = v => { try { return new Date(v).toLocaleString("ar-QA-u-nu-latn", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) } catch (e) { return v } };
      const upd = () => { const o = el.querySelector("[data-op].on").dataset.op === "now" ? new Date() : new Date(op.value);
        if (du !== "c") { const d = new Date(o.getTime() + du * 864e5); d.setHours(21, 0, 0, 0); dd.value = local(d) }
        if (el.querySelector("[data-op].on").dataset.op === "now") op.value = local(new Date());
        dx.textContent = "يبدأ " + (el.querySelector("[data-op].on").dataset.op === "now" ? "الآن" : fmtL(op.value)) + " · ينتهي " + fmtL(dd.value) };
      el.querySelectorAll("[data-op]").forEach(b => b.onclick = () => { el.querySelectorAll("[data-op]").forEach(x => x.classList.toggle("on", x === b)); op.hidden = b.dataset.op === "now"; upd() });
      el.querySelectorAll("[data-du]").forEach(b => b.onclick = () => { el.querySelectorAll("[data-du]").forEach(x => x.classList.toggle("on", x === b)); du = b.dataset.du === "c" ? "c" : +b.dataset.du; dd.hidden = du !== "c"; upd() });
      op.onchange = upd; dd.onchange = upd; upd() }
    const tl = el.querySelector("#atl"), lessons = () => [...el.querySelectorAll(".aschk input:checked")].map(x => x.value);
    let rk = "m", rs = "all";
    const listOf = q => isE(q) ? "e" : "m", nIn = k => el.querySelector(k === "e" ? "#ane" : "#anq");
    const drawQ = () => {
      const L = lessons(), BM = bank(L, st.prac), BE = ebank(L), sel = new Set(st.m.concat(st.e));
      const tot = st.m.length + EP * st.e.length;
      el.querySelector("#qcnt").textContent = st.m.length + st.e.length ? `(${st.m.length} اختياري · ${st.e.length} مقالي · الدرجة الكلية ${tot})` : "";
      const tools = q => `<span class="qpt"><button class="btn sm" data-sw="${esc(q)}">🔄 استبدل</button><button class="btn sm" data-rm="${esc(q)}">✕ احذف</button></span>`;
      el.querySelector("#qsel").innerHTML = st.m.length + st.e.length
        ? (st.m.length ? `<h4 class="qsec">☑️ الاختياري (${st.m.length})</h4>` + st.m.map((q, k) => qCard(q, k, tools(q))).join("") : "")
          + (st.e.length ? `<h4 class="qsec">✍️ المقالي (${st.e.length})</h4>` + st.e.map((q, k) => qCard(q, st.m.length + k, tools(q))).join("") : "")
        : `<p class="empty">${L.length ? "لا توجد أسئلة — زد العدد أو فعّل «ضمّ أسئلة التدريب»." : "اختر الدروس أولاً."}</p>`;
      const rest = (rk === "e" ? BE : BM).filter(x => !sel.has(x.qid) && (rs === "all" || x.src === rs));
      el.querySelector("#qrest").innerHTML = rest.length ? rest.map((x, k) => qCard(x.qid, k, `<span class="qpt">${x.res || rk === "e" ? "" : '<span class="small">من التدريب</span>'}<button class="btn sm primary" data-ad="${esc(x.qid)}">＋ أضف</button></span>`)).join("") : `<p class="small">لا توجد أسئلة أخرى.</p>`;
      el.querySelectorAll("[data-rk]").forEach(b => { b.classList.toggle("on", b.dataset.rk === rk); b.onclick = () => { rk = b.dataset.rk; drawQ() } });
      el.querySelectorAll("[data-rs]").forEach(b => { b.classList.toggle("on", b.dataset.rs === rs); const n = (rk === "e" ? BE : BM).filter(x => !sel.has(x.qid) && (b.dataset.rs === "all" || x.src === b.dataset.rs)).length; b.dataset.n = n; b.onclick = () => { rs = b.dataset.rs; drawQ() } });
      if (PR()) PR().math(el);
      el.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { const q = b.dataset.rm, k = listOf(q); st[k] = st[k].filter(x => x !== q); nIn(k).value = st[k].length; drawQ() });
      el.querySelectorAll("[data-ad]").forEach(b => b.onclick = () => { const q = b.dataset.ad, k = listOf(q); st[k].push(q); nIn(k).value = st[k].length; drawQ() });
      el.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => { const q = b.dataset.sw, k = listOf(q), B0 = k === "e" ? BE : BM, me = B0.find(x => x.qid === q) || {}, cand = B0.filter(x => !st[k].includes(x.qid));
        const same = cand.filter(x => x.n === me.n && x.k === me.k && x.src === me.src), ss = cand.filter(x => x.src === me.src), pool = same.length ? same : ss.length ? ss : cand, pick = pool[Math.floor(Math.random() * pool.length)];
        if (!pick) return alert("لا يوجد سؤال بديل في هذه الدروس."); st[k][st[k].indexOf(q)] = pick.qid; drawQ() });
    };
    const regen = () => { const L = lessons(); st.m = autoPick(bank(L, st.prac), Math.max(0, +nIn("m").value || 0)); st.e = autoPick(ebank(L), Math.max(0, +nIn("e").value || 0)); drawQ() };
    el.querySelectorAll(".aschk input").forEach(c => c.onchange = () => { const L = lessons(); if (!tl.dataset.touched) tl.value = L.length ? (kind === "test" ? "اختبار " : "واجب ") + (L.length === 1 ? "الدرس " + L[0] : "الدروس " + L.join(" و")) : ""; regen() });
    tl.oninput = () => tl.dataset.touched = 1;
    ["m", "e"].forEach(k => nIn(k).onchange = () => { const n = Math.max(0, Math.min(k === "e" ? 6 : 30, +nIn(k).value || 0)); nIn(k).value = n;
      if (n === st[k].length) return;
      if (n < st[k].length) st[k] = st[k].slice(0, n); else { const B0 = (k === "e" ? ebank(lessons()) : bank(lessons(), st.prac)).filter(x => !st[k].includes(x.qid)); st[k] = st[k].concat(autoPick(B0, n - st[k].length)) } drawQ() });
    el.querySelector("#qnew").onclick = regen;
    el.querySelector("#qprac").onchange = e => { st.prac = e.target.checked; regen() };
    el.querySelector("#qfam").onchange = e => { FAM = e.target.checked; regen() };
    FAM = false;
    el.querySelector("#aback").onclick = () => { if (cls) location.href = "class.html#/c/" + cls + "/asg"; else drawList() };
    el.querySelector("#ago").onclick = async () => {
      const L = lessons(), er = el.querySelector("#aer"), q = st.m.concat(st.e);
      const row = { kind, title: tl.value.trim(), lessons: L, qids: q, nq: q.length, minutes: kind === "test" ? Math.max(5, +el.querySelector("#amin").value || 25) : null,
        class_id: null, opens_at: el.querySelector("[data-op].on").dataset.op === "now" ? new Date().toISOString() : new Date(el.querySelector("#aop").value).toISOString(), due_at: new Date(el.querySelector("#adu").value).toISOString() };
      const fx = el.querySelector("#aclfix"), CIDS = fx ? [fx.value] : [...el.querySelectorAll("#acl input:checked")].map(x => x.value);
      if (!CIDS.length) return er.textContent = "اختر الفصل.";
      if (!L.length) return er.textContent = "اختر درساً واحداً على الأقل.";
      if (!q.length) return er.textContent = "لا توجد أسئلة مختارة.";
      if (!row.title) return er.textContent = "اكتب العنوان.";
      if (new Date(row.due_at) <= new Date(row.opens_at)) return er.textContent = "آخر موعد يجب أن يكون بعد وقت البدء.";
      if (st.e.length && !D.essayOK) return er.textContent = "لإرسال أسئلة مقالية نفّذ أولاً ملف supabase_assign_essay.sql في Supabase.";
      const b = el.querySelector("#ago"); b.disabled = true;
      try { const k = keyOf(row); if (k) row.akey = k } catch (e) {}
      let { data, error } = await sb.from("assignments").insert(CIDS.map(c => Object.assign({}, row, { class_id: c }))).select();
      if (error && /akey/.test(error.message)) { delete row.akey; ({ data, error } = await sb.from("assignments").insert(CIDS.map(c => Object.assign({}, row, { class_id: c }))).select()) } /* قبل تشغيل ملف SQL */
      if (error && /qids/.test(error.message)) { b.disabled = false; er.textContent = "نفّذ ملف supabase_assign_essay.sql في Supabase أولاً."; return }
      if (error) { b.disabled = false; er.textContent = /assignments/.test(error.message) ? "نفّذ ملف supabase_assign.sql في Supabase أولاً." : error.message; return }
      D.A.unshift(...data); drawOne(data[0].id, true);
    };
  }
  /* ---------- تصحيح الأسئلة المقالية ---------- */
  let inkP = null;
  const needInk = () => window.Ink && window.Ink.toolbar ? Promise.resolve() : inkP || (inkP = new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "js/ink.js"; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc) }));
  /* ===== التصحيح بالتتابع: كل ما ينتظر التصحيح (أو اختبار واحد)، حلاً بعد حل ===== */
  let Q = null;
  const pendList = aid => D.S.filter(x => x.submitted_at && x.pending && (!aid || x.assignment_id === aid) && D.A.some(a => a.id === x.assignment_id))
    .sort((p, q) => String(p.submitted_at).localeCompare(String(q.submitted_at)));
  function startQueue(aid, back) {
    const L = pendList(aid);
    if (!L.length) { el.innerHTML = `<div class="card center gdone"><div style="font-size:2.6rem">🎉</div><h2>لا يوجد ما ينتظر التصحيح</h2><p class="small">كل الحلول المقالية مصحّحة.</p><button class="btn primary" id="gqx">رجوع</button></div>`; el.querySelector("#gqx").onclick = () => back ? back() : drawList(); return }
    Q = { L: L.map(x => x.id), i: 0, aid, back: back || null }; nextQ();
  }
  function nextQ() {
    while (Q && Q.i < Q.L.length) { const x = D.S.find(y => y.id === Q.L[Q.i]); if (x && x.pending) { const a = D.A.find(z => z.id === x.assignment_id); if (a) return drawGrade(a, x.id) } Q.i++ }
    const n = Q ? Q.L.length : 0, back = Q && Q.back; Q = null;
    el.innerHTML = `<div class="card center gdone"><div style="font-size:2.6rem">🎉</div><h2>انتهى التصحيح</h2><p>صحّحت ${n} ${n === 1 ? "حلاً" : "حلول"}، ووصلت الدرجات للطلاب.</p><button class="btn primary" id="gqx">رجوع</button></div>`;
    el.querySelector("#gqx").onclick = () => back ? back() : drawList();
  }
  async function drawGrade(a, subId) {
    view = "grade";
    el.innerHTML = `<p class="empty">جارٍ فتح الحل…</p>`;
    try { await Promise.all([needInk(), PR() ? PR().loadUnits() : 0]) } catch (e) {}
    const r = await sb.from("assignment_subs").select("*").eq("id", subId); const s = r.data && r.data[0];
    if (!s) { el.innerHTML = `<div class="card"><p class="empty">تعذّر فتح الحل.</p><button class="btn" id="gbk">رجوع</button></div>`; el.querySelector("#gbk").onclick = () => drawOne(a.id); return }
    const st = D.st.find(x => x.code === s.code) || { name: s.code }, E = (s.qids || []).filter(isE), rv = s.review || {}, ess = s.essay || {};
    const nM = (s.qids || []).length - E.length, autoC = s.auto_c != null ? s.auto_c : s.correct || 0;
    const marks = {}; E.forEach(q => marks[q] = rv[q] && rv[q].sc != null ? rv[q].sc : (ess[q] ? null : 0));
    el.innerHTML = `<div class="card"><button class="btn sm" id="gbk">${Q ? "‹ إيقاف التصحيح" : "‹ رجوع للطلاب"}</button>${Q ? `<span class="gqc">الحل ${Q.i + 1} من ${Q.L.length}</span>` : ""}
        <h1 class="pt" style="margin-top:8px">✍️ تصحيح: ${esc(st.name)}</h1><div class="small">${esc(cname(a.class_id))}</div><div class="small">${esc(a.title)} · الاختياري: <b>${autoC} من ${nM}</b> (صُحِّح تلقائياً)${s.late ? " · ⏰ متأخر" : ""}</div></div>
      ${E.map((q, k) => { const it = itemOf(q) || { q: "؟" }, h = ess[q];
        return `<div class="card egq" data-q="${esc(q)}"><div class="qph"><b>${k + 1}</b><span class="qty">✍️ مقالي</span><span class="small">${esc(ideaName(q))}</span></div>
          <div class="qpq">${it.q}</div>
          <div class="rvcols"><div class="rvans"><div class="rvlab">✍️ حل الطالب</div>${h ? `<div class="gtb"></div><div class="board gink"></div><button class="btn sm rvmore gmore">＋ زيادة مساحة الحل</button>` : `<p class="gnone">لم يكتب الطالب حلاً لهذا السؤال.</p>`}</div>
            <div class="rvsol"><div class="rvlab">📘 الحل النموذجي</div>${stepHtml(it.s)}</div></div>
          <div class="gsc">الدرجة: ${[0, 1, 2, 3].map(v => `<button class="scb ${marks[q] === v ? "on" : ""}" data-v="${v}">${v}</button>`).join("")} / ${EP}</div></div>` }).join("")}
      <div class="card"><div class="err" id="ger"></div><div class="trow">${Q ? `<button class="btn primary lg" id="gq">💾 احفظ وأرسل الدرجة ← التالي</button>` : `<button class="btn primary lg" id="gsave">حفظ التصحيح وإرسال الدرجة</button><button class="btn" id="gnext" hidden>حفظ والتالي ⬅</button>`}</div></div>`;
    if (PR()) PR().math(el);
    const INK = {};
    el.querySelectorAll(".egq").forEach(card => { const q = card.dataset.q, h = ess[q]; if (!h || !(window.Ink && Ink.toolbar)) return;
      let m = 0; for (const st of [].concat((h.ink && h.ink.s) || [], (rv[q] && rv[q].ink && rv[q].ink.s) || [])) for (let i = 1; i < st.p.length; i += 2) m = Math.max(m, st.p[i]);
      const fh = Math.max(320, Math.round(m + 110)); /* اللوح على قدر الكتابة، والزيادة بالزر */
      const I = new Ink(card.querySelector(".gink"), { h: fh, bg: h.photo ? "plain" : "grid", color: "#c81e1e", w: 3.5 });
      if (h.ink) I.setBase(h.ink.s || []); if (h.photo) I.setImage(h.photo);
      if (rv[q] && rv[q].ink) I.load(rv[q].ink.s || [], fh);
      I.h = Math.max(fh, I.h); I.resize();
      card.querySelector(".gmore").onclick = () => I.more(250);
      Ink.toolbar(I, card.querySelector(".gtb"), { colors: [["#c81e1e", "أحمر"], ["#15803d", "أخضر"], ["#1d4ed8", "أزرق"]], tools: ["pen", "line", "hl", "erase"], bg: false, clear: false });
      INK[q] = I });
    el.querySelectorAll(".egq .scb").forEach(b => b.onclick = () => { const card = b.closest(".egq"); marks[card.dataset.q] = +b.dataset.v; card.querySelectorAll(".scb").forEach(x => x.classList.toggle("on", x === b)) });
    const nextOne = () => { const T = targets(a); for (const t of T) { const x = subsOf(a, t.code).filter(y => y.submitted_at && y.pending && y.id !== s.id)[0]; if (x) return x } return null };
    const nx = Q ? null : nextOne(); if (nx) el.querySelector("#gnext").hidden = false;
    const save = async () => {
      const er = el.querySelector("#ger"), miss = E.filter(q => marks[q] == null);
      if (miss.length) { er.textContent = "ضع درجة لكل سؤال مقالي (" + miss.length + " بدون درجة)."; return false }
      const review = {}; E.forEach(q => review[q] = { sc: marks[q], ink: INK[q] && !INK[q].empty() ? INK[q].data() : null });
      const eS = E.reduce((t, q) => t + marks[q], 0), total = nM + EP * E.length, correct = autoC + eS;
      const u = { review, correct, total, score: total ? Math.round(100 * correct / total) : 0, pending: false };
      const w = await sb.from("assignment_subs").update(u).eq("id", s.id); if (w.error) { er.textContent = "تعذّر الحفظ: " + w.error.message; return false }
      const loc = D.S.find(y => y.id === s.id); if (loc) Object.assign(loc, { correct, total, score: u.score, pending: false });
      gtoast(`✅ أُرسلت الدرجة لـ${st.name}: ${u.score}%`); return true;
    };
    el.querySelector("#gbk").onclick = () => { if (Q) { const b = Q.back; Q = null; b ? b() : drawList() } else drawOne(a.id) };
    if (Q) { el.querySelector("#gq").onclick = async e => { e.target.disabled = true; if (await save()) { Q.i++; nextQ() } else e.target.disabled = false }; window.scrollTo(0, 0); return }
    el.querySelector("#gsave").onclick = async e => { e.target.disabled = true; if (await save()) drawOne(a.id); else e.target.disabled = false };
    el.querySelector("#gnext").onclick = async e => { e.target.disabled = true; if (await save()) { const n = nextOne(); n ? drawGrade(a, n.id) : drawOne(a.id) } else e.target.disabled = false };
    window.scrollTo(0, 0);
  }
  /* ---------- صفحة الاختبار: إحصاء، أكثر الأسئلة خطأً، الطلاب بفرز، إجابات كل طالب ---------- */
  const lastSub = (a, code) => { const d = subsOf(a, code).filter(x => x.submitted_at); return d[d.length - 1] || null };
  function missStats(a) { /* لكل سؤال اختياري: كم طالباً أخطأ فيه (آخر محاولة لكل طالب) */
    const M = {};
    targets(a).forEach(st => { const x = lastSub(a, st.code); if (!x || !x.qids) return;
      x.qids.filter(q => !isE(q)).forEach(q => { const it = itemOf(q); if (!it) return; const m = M[q] = M[q] || { q, n: 0, w: 0, who: [] }; m.n++;
        const v = x.answers ? x.answers[q] : null; if (v == null || !(it.o[v] && it.o[v].ok)) { m.w++; m.who.push(st.name) } }) });
    return Object.values(M).sort((x, y) => y.w / y.n - x.w / x.n || y.w - x.w);
  }
  function ansHtml(a, x) { /* إجابات طالب: كل سؤال وحده — إن تعثّر سؤال تظهر الأسئلة الباقية */
    if (!x || !x.qids) return `<p class="small">لا تتوفر تفاصيل الإجابات لهذا التسليم.</p>`;
    return `<div class="ansl">${x.qids.map((q, k) => { try { const it = itemOf(q); if (!it) return `<div class="ansi"><b>${k + 1}</b><span class="ansq small">سؤال غير متوفر في المنصة الآن</span></div>`;
      if (isE(q)) { const rv = x.review && x.review[q]; return `<div class="ansi"><b>${k + 1}</b><span class="ansq">✍️ مقالي · ${esc(ideaName(q))}<span class="ansqq">${it.q || ""}</span></span><span class="ansv ${x.pending ? "" : rv && rv.sc === EP ? "ok" : rv && rv.sc ? "half" : "no"}">${x.pending ? "⏳ ينتظر تصحيحك" : (rv ? rv.sc : 0) + " من " + EP}</span></div>` }
      const v = x.answers ? x.answers[q] : null, O = it.o || [], ok = v != null && O[v] && O[v].ok, ci = O.findIndex(o => o.ok);
      const ch = v == null ? "لم يُجب" : O[v] ? "اختار: \\(" + O[v].t + "\\)" : "اختار: —", cr = ci >= 0 ? "الصحيح: \\(" + O[ci].t + "\\)" : "";
      return `<div class="ansi"><b>${k + 1}</b><span class="ansq">${it.q}</span><span class="ansv ${ok ? "ok" : "no"}">${ok ? "✓ " + ch : "✗ " + ch + (cr ? ` <i class="ansc">${cr}</i>` : "")}</span></div>` } catch (e) { return `<div class="ansi"><b>${k + 1}</b><span class="ansq small">تعذّر عرض هذا السؤال</span></div>` } }).join("")}</div>`;
  }
  /* نتيجة كل سؤال لطالب: ✓ / ✗ / درجة المقالي */
  function qMarks(a, x) { return (x.qids || a.qids || []).map((q, k) => { let c = "no", t = "✗";
      try { if (isE(q)) { const rv = x.review && x.review[q]; if (x.pending) { c = "pe"; t = "⏳" } else { const v = rv && rv.sc || 0; c = v === EP ? "ok" : v ? "half" : "no"; t = v + "/" + EP } }
        else { const it = itemOf(q), v = x.answers ? x.answers[q] : null; if (it && v != null && it.o[v] && it.o[v].ok) { c = "ok"; t = "✓" } } } catch (e) {}
      return `<span class="qm ${c}" title="س${k + 1}"><small>س${k + 1}</small>${t}</span>` }).join("") }
  function remindMsg(a, names) {
    return ["🔔 *تذكير:* " + (a.kind === "test" ? "الاختبار" : "الواجب") + " «" + a.title + "»", "لم يسلّم بعد: " + names.join("، "), "⏳ آخر موعد " + fmt(a.due_at),
      "تجده في المنصة ← «📝 اختباراتي وواجباتي»:", new URL("./", location.href).href].join("\n");
  }
  /* صفحة الاختبار/الواجب — مختصرة: من حلّ ومن لم يحل، من يحتاج تصحيحاً، والأسئلة عند الطلب */
  async function drawOne(id, fresh, stu) {
    view = "one";
    const a = D.A.find(x => x.id === id); if (!a) return drawList();
    try { if (PR()) await PR().loadUnits() } catch (e) {}
    const T = targets(a).slice().sort((x, y) => x.name.localeCompare(y.name, "ar")), hasE = a.qids && a.qids.some(isE), now = Date.now();
    const info = T.map(st => { const S = subsOf(a, st.code), done = S.filter(x => x.submitted_at), open = S.find(x => !x.submitted_at), last = done[done.length - 1] || null;
      return { st, done, open, last } });
    const DN = info.filter(x => x.last), NO = info.filter(x => !x.last), PE = DN.filter(x => x.last.pending);
    const NEED = PE;
    const sc = DN.filter(x => !x.last.pending && x.last.score != null).map(x => x.last.score), avg = sc.length ? Math.round(sc.reduce((p, v) => p + v, 0) / sc.length) : null;
    const o = new Date(a.opens_at).getTime(), d = new Date(a.due_at).getTime();
    const stt = now < o ? `<span class="ast wait">قادم · يبدأ ${fmtS(a.opens_at)}</span>` : now <= d ? `<span class="ast open">⏳ مفتوح · يتبقى ${left(a)}</span>` : `<span class="ast end">انتهى ${fmtS(a.due_at)}</span>`;
    const col = v => v >= 80 ? "g" : v >= 55 ? "y" : "r";
    /* من أخطأ في كل سؤال (آخر محاولة لكل طالب) */
    const WR = {}; DN.forEach(({ st, last: x }) => (x.qids || a.qids || []).forEach(q => { let w = false;
      if (isE(q)) { const rv = x.review && x.review[q]; w = !x.pending && !(rv && rv.sc === EP) } else { const it = itemOf(q), v = x.answers ? x.answers[q] : null; w = !!it && !(v != null && it.o[v] && it.o[v].ok) }
      if (w) (WR[q] = WR[q] || []).push({ name: st.name, sid: x.id }) }));
    const QS = a.qids || [];
    el.innerHTML = `<div class="card ahd"><div class="ahr"><button class="btn sm" id="abk">‹ رجوع</button><span class="atk">${a.kind === "test" ? "📝 اختبار" : "📚 واجب"} · ${esc(cname(a.class_id))}</span>${stt}
          <details class="amenu"><summary title="خيارات">⋯</summary><div>
            <button class="btn sm" id="acp">📋 نسخ رسالة الواتساب</button><button class="btn sm" id="aext">⏩ تمديد الموعد يوماً</button><button class="btn sm" id="arf">↻ تحديث</button><button class="btn sm" id="adel" style="color:#b91c1c">🗑 حذف</button></div></details></div>
        <h1 class="pt" style="margin:6px 0 2px">${esc(a.title)}</h1><div class="small">الدروس ${esc(a.lessons.join("، "))} · ${a.nq} أسئلة${a.minutes ? " · " + a.minutes + " دقيقة" : ""}</div>
        ${fresh ? `<p class="okmsg">✅ تم الإرسال. افتح «⋯» وانسخ رسالة الواتساب لمجموعة الفصل.</p>` : ""}
        <div class="ak3"><div class="kk kok"><b>${DN.length}</b><span>✅ حلّ</span></div><div class="kk kno"><b>${NO.length}</b><span>❌ لم يحل</span></div><div class="kk kpe ${PE.length ? "on" : ""}"><b>${PE.length}</b><span>✍️ ينتظر تصحيحك</span></div>${avg != null ? `<div class="kk kav"><b>${avg}%</b><span>المتوسط</span></div>` : ""}</div>
</div>
      ${NEED.length ? `<div class="card aneed"><div class="gph"><h3>✍️ ينتظر تصحيحك (${NEED.length})</h3><button class="btn primary" id="aqall">ابدأ التصحيح ←</button></div><div class="a4g">${NEED.map(x =>
          `<div class="a4c pe"><b>${esc(x.st.name)}</b><small>له أسئلة مقالية لم تُصحَّح</small><span class="a4cb"><button class="btn sm primary" data-gr="${x.last.id}">✍️ صحّح</button></span></div>`).join("")}</div></div>` : ""}
      ${QS.length && DN.length ? `<div class="card aqres"><h3>📊 نتيجة كل سؤال</h3><div class="aqrl">${QS.map((q, k) => { const W = WR[q] || [], pc = Math.round(100 * (DN.length - W.length) / DN.length);
          return `<button class="aqr" data-q="${k}"><b>س${k + 1}</b><span class="aqbar"><i class="${pc >= 70 ? "g" : pc >= 40 ? "y" : "r"}" style="width:${pc}%"></i></span><span class="aqt">${W.length ? `✗ أخطأ ${W.length} من ${DN.length}` : "✓ لم يخطئ أحد"}</span></button><div class="aqd" data-qd="${k}" hidden></div>` }).join("")}</div></div>` : ""}
      ${(() => { const RT = QS.filter(q => DN.length && (WR[q] || []).length * 2 >= DN.length); if (!RT.length) return "";
          const ids = [...new Set(RT.map(q => { try { return ideaName(q) } catch (e) { return "" } }).filter(Boolean))];
          return `<div class="card areteach"><h3>📌 يحتاج إعادة شرح</h3><p class="small">أسئلة أخطأ فيها نصف الطلاب أو أكثر: ${RT.map(q => "س" + (QS.indexOf(q) + 1)).join("، ")}</p>
            <div class="rtch">${ids.map(n => `<span class="rti">${esc(n)}</span>`).join("")}</div>${a.class_id ? `<button class="btn" id="artw">🎯 أرسل واجباً عليها للفصل</button>` : ""}</div>` })()}
      <div class="acols2"><div class="card"><h3>✅ حلّوا (${DN.length})</h3>${DN.length ? `<div class="a4g">${DN.map(x => { const L = x.last;
          return `<button class="a4c a4b" data-ex="${L.id}"><b>${esc(x.st.name)}</b>${L.pending ? `<span class="rsc p">✍️ ينتظر التصحيح</span>` : `<span class="rsc ${col(L.score)}">${L.correct} من ${L.total} · ${L.score}%</span>`}<span class="qms">${qMarks(a, L)}</span><small>${fmtS(L.submitted_at)}${L.late ? " · ⏰ متأخر" : ""}${x.done.length > 1 ? " · محاولة " + x.done.length : ""} · <u>إجاباته ▾</u></small></button>` }).join("")}</div>` : `<p class="empty">لم يسلّم أحد بعد.</p>`}</div>
        <div class="card"><h3>❌ لم يحلّوا (${NO.length})</h3>${NO.length ? `<div class="nchips">${NO.map(x => `<span class="nch">${esc(x.st.name)}${x.open ? ` <small>⏳ بدأ ولم يسلّم</small>` : ""}</span>`).join("")}</div>
          <button class="btn" id="arm" style="margin-top:10px">🔔 انسخ رسالة تذكير لهم</button>` : `<p class="okmsg">🎉 سلّم الجميع.</p>`}</div></div>
      <div class="amod" id="amod" hidden></div>`;
    const M = el.querySelector("#amod");
    const closeM = () => { M.hidden = true; M.innerHTML = ""; document.body.style.overflow = "" };
    const openM = html => { M.innerHTML = `<div class="ambox">${html}</div>`; M.hidden = false; document.body.style.overflow = "hidden"; M.onclick = e => { if (e.target === M) closeM() };
      M.querySelectorAll("[data-x]").forEach(b => b.onclick = closeM); if (PR()) PR().math(M) };
    /* إجابات طالب مع التنقل بين الطلاب */
    const openStu = sid => { const i = DN.findIndex(x => x.last.id === sid), x = DN[i]; if (!x) return; const L = x.last, retake = (a.retake_codes || []).includes(x.st.code);
      openM(`<div class="amh"><b>${esc(x.st.name)}</b>${L.pending ? `<span class="rsc p">✍️ ينتظر التصحيح</span>` : `<span class="rsc ${col(L.score)}">${L.correct} من ${L.total} · ${L.score}%</span>`}
          <span class="amn"><button class="btn sm" data-pv ${i ? "" : "disabled"}>➡ السابق</button><button class="btn sm" data-nx ${i < DN.length - 1 ? "" : "disabled"}>التالي ⬅</button></span><button class="btn sm" data-x>✕</button></div>
        <div class="amb">${ansHtml(a, L)}</div>
        <div class="amf">${hasE ? `<button class="btn primary" data-gr="${L.id}">✍️ ${L.pending ? "صحّح المقالي" : "التصحيح"}</button>` : ""}${a.kind === "test" ? `<button class="btn" data-rt="${x.st.code}">${retake ? "إلغاء الإعادة" : "🔁 اسمح له بإعادة الاختبار"}</button>` : ""}</div>`);
      const pv = M.querySelector("[data-pv]"), nx = M.querySelector("[data-nx]");
      pv.onclick = () => i && openStu(DN[i - 1].last.id); nx.onclick = () => i < DN.length - 1 && openStu(DN[i + 1].last.id);
      M.querySelectorAll("[data-gr]").forEach(b => b.onclick = () => { closeM(); drawGrade(a, b.dataset.gr) });
      M.querySelectorAll("[data-rt]").forEach(b => b.onclick = async () => { const c = b.dataset.rt, S2 = new Set(a.retake_codes || []); S2.has(c) ? S2.delete(c) : S2.add(c);
        const r = await sb.from("assignments").update({ retake_codes: [...S2] }).eq("id", a.id); if (!r.error) { a.retake_codes = [...S2]; openStu(sid) } }) };
    const openQs = () => { openM(`<div class="amh"><b>📋 أسئلة ${a.kind === "test" ? "الاختبار" : "الواجب"} (${QS.length})</b><button class="btn sm" data-x>✕</button></div>
        <div class="amb">${QS.map((q, k) => { const W = WR[q] || [];
          return `<div class="aqi">${qCard(q, k, "")}<div class="aqw ${W.length ? "" : "ok"}">${W.length ? `❌ أخطأ ${W.length}: ${W.map(w => `<button class="wn" data-op="${w.sid}">${esc(w.name)}</button>`).join("")}` : DN.length ? "✅ لم يخطئ فيه أحد" : ""}</div></div>` }).join("")}</div>`);
      M.querySelectorAll("[data-op]").forEach(b => b.onclick = () => openStu(b.dataset.op)) };
    el.querySelectorAll("[data-op]").forEach(b => b.onclick = () => openStu(b.dataset.op));
    el.querySelectorAll(".aneed [data-gr]").forEach(b => b.onclick = () => drawGrade(a, b.dataset.gr));
    const qa = el.querySelector("#aqall"); if (qa) qa.onclick = () => startQueue(a.id, () => drawOne(a.id));
    /* الضغط على الطالب: إجاباته تظهر تحت بطاقته مباشرة */
    const expand = sid => { const card = el.querySelector(`.a4b[data-ex="${sid}"]`); if (!card) return; const old = el.querySelector(".a4x"), was = old && old.dataset.for === sid; if (old) old.remove(); el.querySelectorAll(".a4b.on").forEach(c => c.classList.remove("on")); if (was) return;
      const x = DN.find(z => z.last.id === sid); if (!x) return; const L = x.last, retake = (a.retake_codes || []).includes(x.st.code);
      card.classList.add("on");
      card.insertAdjacentHTML("afterend", `<div class="a4x" data-for="${sid}"><div class="a4xh"><b>إجابات ${esc(x.st.name)}</b><button class="btn sm" data-xx>✕</button></div>${ansHtml(a, L)}
        <div class="amf">${hasE ? `<button class="btn primary sm" data-gr="${L.id}">${L.pending ? "✍️ صحّح المقالي" : "✏️ عدّل التصحيح"}</button>` : ""}${a.kind === "test" ? `<button class="btn sm" data-rt="${x.st.code}">${retake ? "إلغاء الإعادة" : "🔁 اسمح له بإعادة الاختبار"}</button>` : ""}</div></div>`);
      const X = el.querySelector(".a4x"); try { if (PR()) PR().math(X) } catch (e) {}
      X.querySelector("[data-xx]").onclick = () => expand(sid);
      X.querySelectorAll("[data-gr]").forEach(b => b.onclick = () => drawGrade(a, b.dataset.gr));
      X.querySelectorAll("[data-rt]").forEach(b => b.onclick = async () => { const c = b.dataset.rt, S2 = new Set(a.retake_codes || []); S2.has(c) ? S2.delete(c) : S2.add(c);
        const r = await sb.from("assignments").update({ retake_codes: [...S2] }).eq("id", a.id); if (!r.error) { a.retake_codes = [...S2]; b.textContent = S2.has(c) ? "إلغاء الإعادة" : "🔁 اسمح له بإعادة الاختبار"; gtoast(S2.has(c) ? "✅ يستطيع إعادة الاختبار" : "أُلغيت الإعادة") } });
      X.scrollIntoView({ block: "nearest", behavior: "smooth" }) };
    el.querySelectorAll(".a4b[data-ex]").forEach(b => b.onclick = () => expand(b.dataset.ex));
    /* فُتح من صفحة المتابعة: افتح إجابات الطالب مباشرة */
    if (stu) { const x = DN.find(z => z.st.code === stu); if (x) setTimeout(() => { expand(x.last.id); const c = el.querySelector(`.a4b[data-ex="${x.last.id}"]`); if (c) c.scrollIntoView({ block: "start", behavior: "smooth" }) }, 60) }
    /* نتيجة كل سؤال: نص السؤال ومن أخطأ فيه */
    el.querySelectorAll(".aqr").forEach(b => b.onclick = () => { const k = +b.dataset.q, d = el.querySelector(`[data-qd="${k}"]`), q = QS[k], W = WR[q] || [];
      if (!d.hidden) { d.hidden = true; b.classList.remove("on"); return } b.classList.add("on");
      let qc = ""; try { qc = qCard(q, k, "") } catch (e) { qc = `<p class="small">تعذّر عرض السؤال.</p>` }
      d.innerHTML = qc + `<div class="aqw ${W.length ? "" : "ok"}">${W.length ? `❌ أخطأ: ${W.map(w => `<button class="wn" data-ws="${w.sid}">${esc(w.name)}</button>`).join("")}` : "✅ لم يخطئ فيه أحد"}</div>`;
      d.hidden = false; try { if (PR()) PR().math(d) } catch (e) {}
      d.querySelectorAll("[data-ws]").forEach(w => w.onclick = () => { expand(w.dataset.ws); const c = el.querySelector(".a4x"); if (c) c.scrollIntoView({ block: "center", behavior: "smooth" }) }) });
    const rtw = el.querySelector("#artw"); if (rtw) rtw.onclick = async () => { const LS = [...new Set(QS.filter(q => (WR[q] || []).length * 2 >= DN.length).map(q => String(q).split("|")[0]))];
      await drawNew("hw", a.class_id); el.querySelectorAll(".aschk input").forEach(c => { if (LS.includes(c.value)) { c.checked = true; c.dispatchEvent(new Event("change")) } }) };
    el.querySelector("#abk").onclick = async () => { if (a.class_id) { location.href = "class.html#/c/" + a.class_id + "/asg"; return } try { await load() } catch (e) {} drawAll() };
    el.querySelector("#arf").onclick = async () => { try { await load() } catch (e) {} drawOne(a.id) };
    el.querySelector("#acp").onclick = e => copy(groupMsg(a), e.target);
    const rm = el.querySelector("#arm"); if (rm) rm.onclick = e => copy(remindMsg(a, NO.map(x => x.st.name)), e.target);
    el.querySelector("#aext").onclick = async () => { const nd = new Date(new Date(a.due_at).getTime() + 864e5).toISOString(); const r = await sb.from("assignments").update({ due_at: nd }).eq("id", a.id); if (!r.error) { a.due_at = nd; drawOne(a.id) } };
    el.querySelector("#adel").onclick = async () => { if (!confirm("حذف «" + a.title + "» وكل حلول الطلاب فيه؟")) return; const r = await sb.from("assignments").delete().eq("id", a.id); if (!r.error) { D.A = D.A.filter(x => x.id !== a.id); drawList() } };
  }
  async function mount(box, client, opt) {
    el = box; sb = client; el.innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
    try { await load(); fillKeys(); if (opt && opt.archive) drawAll(); else if (opt && opt.grade) startQueue(opt.aid || null, opt.home ? () => { location.href = "teacher.html" } : opt.aid ? () => { const a = D.A.find(x => x.id === opt.aid); if (a && a.class_id) location.href = "class.html#/c/" + a.class_id + "/asg"; else drawList() } : null); else if (opt && opt.new) drawNew(opt.new, opt.cls || null); else if (opt && opt.open && D.A.some(x => x.id === opt.open)) drawOne(opt.open, false, opt.stu || null); else drawList() }
    catch (e) { el.innerHTML = `<div class="card"><h1 class="pt">تعذّر التحميل</h1><p class="small ltr">${esc(e.message || e)}</p><p>إذا كانت أول مرة: نفّذ ملف <b>supabase_assign.sql</b> في Supabase ← SQL Editor.</p></div>` }
  }
  window.IMZ_ASSIGN = { mount };
})();
