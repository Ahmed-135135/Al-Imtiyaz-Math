/* لوحة المعلم — متابعة الطلاب: نشاط كل طالب، خريطة المستوى، أكثر الأسئلة خطأً، وتقرير ولي الأمر عبر واتساب */
(function () {
  "use strict";
  const C = window.IMTIYAZ_CONFIG || {}, $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DAY = 864e5, INACTIVE = 4;
  const fmtD = d => { try { return new Date(d).toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "short" }) } catch (e) { return "" } };
  const pc = (a, b) => b ? Math.round(100 * a / b) : null;
  const cls = p => p == null ? "na" : p >= 80 ? "hi" : p >= 55 ? "mid" : "lo";
  const S = { days: +(localStorage.getItem("imz_fdays") || 7), rows: [], info: {}, lesson: "", grading: "auto", err: "", cls: "", A: [], U: [], M: {}, CL: [] };
  let sb = null, el = null;

  async function fetchAll() {
    const since = S.days > 0 ? new Date(Date.now() - S.days * DAY).toISOString() : null, out = [];
    for (let from = 0; from < 40000; from += 1000) {
      let q = sb.from("attempts").select("created_at,code,name,lesson,idea,lvl,qid,kind,grading,correct,hints,saw_first,secs,meta").order("created_at", { ascending: false }).range(from, from + 999);
      if (since) q = q.gte("created_at", since);
      const { data, error } = await q; if (error) throw error;
      out.push(...(data || [])); if (!data || data.length < 1000) break;
    }
    S.rows = out;
    const { data: inf, error: e2 } = await sb.from("students_info").select("*"); if (e2) throw e2;
    S.info = {}; (inf || []).forEach(r => S.info[r.code] = r);
    /* الطلاب المسجّلون برقم الجوال والمقبولون */
    try { let r = await sb.from("students").select("code,name,parent_phone,status,kind,phone,avatar").eq("status", "approved"); if (r.error) r = await sb.from("students").select("code,name,parent_phone,status,kind,phone").eq("status", "approved"); if (r.error) r = await sb.from("students").select("code,name,parent_phone,status").eq("status", "approved"); S.reg = r.data || [] } catch (e) { S.reg = [] }
    S.noParent = {}; S.reg.forEach(r => { if (r.kind === "gift" || r.kind === "guest" || /^guest-/.test(r.phone || "")) { S.noParent[r.code] = r.kind === "gift" ? "🎁" : "👤"; r.parent_phone = null } });
    S.reg.forEach(r => { if (!S.info[r.code]) S.info[r.code] = { code: r.code, name: r.name, parent_phone: r.parent_phone }; else if (!S.info[r.code].parent_phone) S.info[r.code].parent_phone = r.parent_phone });
    /* آخر نشاط لكل طالب حتى خارج الفترة */
    /* الاختبارات والواجبات والفصول — ليظهر لكل طالب ما يهم ولي الأمر */
    try { const [a, u, m, c] = await Promise.all([sb.from("assignments").select("id,kind,title,class_id,opens_at,due_at").order("due_at", { ascending: true }), sb.from("assignment_subs").select("assignment_id,code,attempt,submitted_at,score,pending,late"), sb.from("class_members").select("code,class_id"), sb.from("classes").select("id,name,sort")]);
      S.A = a.data || []; S.U = u.data || []; S.M = {}; (m.data || []).forEach(x => S.M[x.code] = x.class_id); S.CL = c.data || [] } catch (e) { S.A = []; S.U = []; S.M = {}; S.CL = [] }
    const { data: last } = await sb.from("attempts").select("code,created_at").order("created_at", { ascending: false }).limit(1000);
    S.lastSeen = {}; (last || []).forEach(r => { if (!S.lastSeen[r.code]) S.lastSeen[r.code] = r.created_at });
  }
  const isAuto = r => r.grading === "auto" && !r.saw_first;
  function students() {
    const by = {};
    const add = (code, name) => by[code] || (by[code] = { code, name: name || code, rows: [], days: new Set(), secs: 0 });
    (C.students || []).forEach(s => add(String(s.code).toUpperCase(), s.name));
    (S.reg || []).forEach(s => { const o = add(s.code, s.name); if (s.avatar) o.avatar = s.avatar });
    S.rows.forEach(r => { const o = add(r.code, r.name); if (r.name) o.name = r.name; o.rows.push(r); o.days.add(new Date(r.created_at).toLocaleDateString("en-CA")); o.secs += Math.min(r.secs || 0, 900) });
    Object.values(S.info).forEach(i => { const o = add(i.code, i.name); if (!o.name || o.name === o.code) o.name = i.name || o.code });
    /* فقط الطلاب المقبولون حالياً — المحذوف أو الموقوف أو المرفوض لا يظهر في المتابعة */
    const okC = new Set((S.reg || []).map(s => s.code).concat((C.students || []).map(s => String(s.code).toUpperCase())));
    return Object.values(by).filter(o => !(S.reg || []).length || okC.has(o.code)).map(o => {
      const A = o.rows.filter(isAuto), Sf = o.rows.filter(r => r.grading === "self");
      const last = (S.lastSeen || {})[o.code] || (o.rows[0] && o.rows[0].created_at) || null;
      return Object.assign(o, { auto: A.length, autoP: pc(A.filter(r => r.correct).length, A.length), self: Sf.length, selfP: pc(Sf.filter(r => r.correct).length, Sf.length),
        last, idle: last ? Math.floor((Date.now() - new Date(last).getTime()) / DAY) : null, hintsR: pc(o.rows.filter(r => r.hints > 0).length, o.rows.length) });
    }).sort((a, b) => (a.name || "").localeCompare(b.name || "", "ar"));
  }
  const CPAL = ["#0f766e", "#1d4ed8", "#c2410c", "#7c3aed", "#15803d", "#be185d", "#b45309", "#4338ca"];
  const clsOf = code => S.CL.find(c => c.id === S.M[code]) || null, ccol = c => c ? CPAL[(c.sort || 0) % CPAL.length] : "#64748b";
  function asgOf(code) { /* اختبارات وواجبات الطالب التي فُتحت له: النتيجة أو «لم يسلّم» */
    const cid = S.M[code], now = Date.now();
    return (S.A || []).filter(a => (!a.class_id || a.class_id === cid) && new Date(a.opens_at) <= now).map(a => {
      const sub = S.U.filter(u => u.assignment_id === a.id && u.code === code && u.submitted_at).sort((x, y) => y.attempt - x.attempt)[0] || null, over = new Date(a.due_at) < now;
      return { a, sub, st: sub ? (sub.pending ? "p" : sub.score >= 80 ? "g" : sub.score >= 55 ? "y" : "r") : over ? "x" : "o" } });
  }
  function needs(s) { /* أسباب المتابعة */
    const R = [], L = asgOf(s.code), miss = L.filter(x => x.st === "x").length, sc = L.filter(x => x.sub && x.sub.score != null).map(x => x.sub.score), avg = sc.length ? Math.round(sc.reduce((t, v) => t + v, 0) / sc.length) : null;
    if (s.idle == null) R.push("لم يبدأ التدريب"); else if (s.idle >= 5) R.push("لم يدخل منذ " + s.idle + " أيام");
    if (miss) R.push(miss === 1 ? "لم يسلّم اختباراً/واجباً" : "لم يسلّم " + miss); if (avg != null && avg < 55) R.push("متوسطه " + avg + "%");
    return { R, L, avg, miss };
  }
  /* الطلاب المسجّلون أولاً، ثم الهدايا 🎁، ثم الضيوف 👤 في النهاية */
  const kOrd = s => S.noParent[s.code] === "👤" ? 2 : S.noParent[s.code] === "🎁" ? 1 : 0;
  /* الطلاب المخفيون من المتابعة (على هذا الجهاز) */
  const HID = () => { try { return JSON.parse(localStorage.getItem("imz_fhide") || "[]") } catch (e) { return [] } };
  const setHID = L => localStorage.setItem("imz_fhide", JSON.stringify(L));
  function draw() {
    if (!S.cls || !(S.CL.some(c => c.id === S.cls) || S.cls === "_none")) S.cls = S.CL.length ? S.CL[0].id : "_none";
    const hid = new Set(HID()), ST0 = students().filter(s => !S.noParent[s.code]); /* الضيوف والهدايا لا يظهرون: لا تقارير لأولياء أمورهم */
    const inCls = s => S.cls === "_none" ? !S.M[s.code] : S.M[s.code] === S.cls;
    const ALL = ST0.filter(inCls).map(s => Object.assign(s, { nd: needs(s) })).sort((a, b) => (a.name || "").localeCompare(b.name || "", "ar"));
    const HIDDEN = ALL.filter(s => hid.has(s.code)), VIS = ALL.filter(s => !hid.has(s.code)), NEED = VIS.filter(s => s.nd.R.length);
    const ST = S.onlyNeed ? NEED : VIS; S.sel = S.sel || {};
    const solved = VIS.filter(s => s.nd.L.some(x => x.sub)).length, noCls = ST0.some(s => !S.M[s.code]);
    const sq = x => `<i class="aq ${x.st}" title="${esc(x.a.title)}: ${x.st === "x" ? "لم يسلّم" : x.st === "o" ? "مفتوح — لم يسلّم بعد" : x.st === "p" ? "ينتظر تصحيح المقالي" : x.sub.score + "%"}">${x.st === "x" ? "✗" : x.st === "o" ? "" : x.st === "p" ? "✍" : x.sub.score}</i>`;
    const nSel = () => ST.filter(s => S.sel[s.code]).length;
    el.innerHTML = `<div class="fhead"><h1 class="pt" style="margin:0">📈 التقدّم وتقارير أولياء الأمور</h1><div class="trow" style="flex-wrap:wrap;gap:6px">
        <select class="inp sm" id="fdays">${[[7, "آخر أسبوع"], [14, "آخر أسبوعين"], [30, "آخر شهر"], [0, "منذ البداية"]].map(([v, t]) => `<option value="${v}" ${S.days === v ? "selected" : ""}>${t}</option>`).join("")}</select>
        <button class="btn sm" id="frf">↻ تحديث</button></div></div>
      <div class="ftabs">${S.CL.map(c => `<button class="ftab ${S.cls === c.id ? "on" : ""}" data-fc="${c.id}" style="--cc:${ccol(c)}">${esc(c.name)}</button>`).join("")}${noCls ? `<button class="ftab ${S.cls === "_none" ? "on" : ""}" data-fc="_none" style="--cc:#64748b">بلا فصل</button>` : ""}</div>
      <div class="kpis"><div><b>${VIS.length}</b><span>طالباً في الفصل</span></div><div><b>${solved}</b><span>حلّوا اختبارات الفترة</span></div><div class="${NEED.length ? "kneed" : ""}"><b>${NEED.length}</b><span>يحتاجون متابعة</span></div></div>
      <div class="card ftbl"><div class="ftop"><label class="fchk"><input type="checkbox" id="fsall" ${ST.length && nSel() === ST.length ? "checked" : ""}> تحديد الكل</label>
          ${NEED.length ? `<button class="fneedb ${S.onlyNeed ? "on" : ""}" id="fneed">⚠️ يحتاجون متابعة (${NEED.length})</button>` : ""}<span class="tsp"></span>
          <button class="btn wa" id="fsend" ${nSel() ? "" : "disabled"}>📲 أرسل للمحددين (${nSel()})</button></div>
        ${ST.length ? `<div style="overflow-x:auto"><table class="tbl frow"><thead><tr><th></th><th>الطالب</th><th>الاختبارات والواجبات</th><th>المتوسط</th><th></th></tr></thead><tbody>
          ${ST.map(s => `<tr class="${s.nd.R.length ? "need" : ""}"><td><input type="checkbox" class="fsel" data-c="${esc(s.code)}" ${S.sel[s.code] ? "checked" : ""}></td>
            <td><a href="#" data-st="${esc(s.code)}">${/^p[1-9]$/.test(s.avatar || "") ? `<img class="stav" src="icons/av/${s.avatar.slice(1)}.webp" alt="">` : ""}<b>${esc(s.name)}</b></a>${s.nd.R.length ? `<div class="fwhy2">⚠️ ${s.nd.R.map(esc).join(" · ")}</div>` : ""}</td>
            <td><div class="fas2">${s.nd.L.length ? s.nd.L.slice(-6).map(sq).join("") : `<span class="small">لا يوجد</span>`}</div></td>
            <td>${s.nd.avg != null ? `<b class="sc ${cls(s.nd.avg)}">${s.nd.avg}%</b>` : "—"}</td>
            <td class="fact2"><button class="btn wa sm" data-wa="${esc(s.code)}" title="تقرير ولي الأمر">📲</button><button class="btn sm" data-hide="${esc(s.code)}" title="إخفاء من المتابعة"><img class="emi" src="icons/e/eyeoff.webp" alt=""></button></td></tr>`).join("")}</tbody></table></div>`
          : `<p class="empty">${S.onlyNeed ? "لا يوجد من يحتاج متابعة." : "لا يوجد طلاب في هذا الفصل."}</p>`}
        <div class="fleg small"><span><i class="aq g">80</i> ممتاز</span><span><i class="aq y">60</i> متوسط</span><span><i class="aq r">40</i> ضعيف</span><span><i class="aq p">✍</i> ينتظر تصحيحك</span><span><i class="aq x">✗</i> لم يسلّم</span></div>
        ${HIDDEN.length ? `<details class="fhid"><summary><img class="emi" src="icons/e/eyeoff.webp" alt=""> مخفيون من المتابعة (${HIDDEN.length})</summary>${HIDDEN.map(s => `<span class="fhc">${esc(s.name)} <button class="lnk" data-show="${esc(s.code)}">إظهار</button></span>`).join("")}</details>` : ""}</div>
      <div class="card" id="sdet" hidden></div>`;
    $("#fdays").onchange = e => { S.days = +e.target.value; localStorage.setItem("imz_fdays", S.days); load() };
    $("#frf").onclick = load;
    el.querySelectorAll("[data-fc]").forEach(b => b.onclick = () => { S.cls = b.dataset.fc; S.sel = {}; S.onlyNeed = false; draw() });
    const fn = $("#fneed"); if (fn) fn.onclick = () => { S.onlyNeed = !S.onlyNeed; draw() };
    const upd = () => { const n = nSel(), b = $("#fsend"); b.disabled = !n; b.textContent = "📲 أرسل للمحددين (" + n + ")"; $("#fsall").checked = ST.length > 0 && n === ST.length };
    el.querySelectorAll(".fsel").forEach(c => c.onchange = () => { S.sel[c.dataset.c] = c.checked; upd() });
    $("#fsall").onchange = e => { ST.forEach(s => S.sel[s.code] = e.target.checked); el.querySelectorAll(".fsel").forEach(c => c.checked = e.target.checked); upd() };
    $("#fsend").onclick = () => bulk(ST.filter(s => S.sel[s.code]));
    el.querySelectorAll("[data-hide]").forEach(b => b.onclick = () => { const L = HID(); if (!L.includes(b.dataset.hide)) L.push(b.dataset.hide); setHID(L); delete S.sel[b.dataset.hide]; draw() });
    el.querySelectorAll("[data-show]").forEach(b => b.onclick = () => { setHID(HID().filter(c => c !== b.dataset.show)); draw() });
    el.querySelectorAll("[data-wa]").forEach(b => b.onclick = () => waModal(ST.find(s => s.code === b.dataset.wa)));
    el.querySelectorAll("[data-st]").forEach(a => a.onclick = e => { e.preventDefault(); detail(ST.find(s => s.code === a.dataset.st)) });
  }
  /* محتوى التقرير — يختاره المعلم في كل مرة (لا يُحفظ اختيار افتراضي) */
  const SECS = [["g", "📝 الدرجات"], ["w", "❌ الأسئلة الخاطئة"], ["p", "💻 التدريب في المنصة"], ["n", "💬 ملاحظتك"]];
  const secBox = (id, pre) => `<div class="secs" id="${id}"><b class="small">ما الذي يصل لولي الأمر؟ (اختر)</b><div>${SECS.map(([k, t]) => `<label class="secx"><input type="checkbox" value="${k}" ${pre && pre[k] ? "checked" : ""}> ${t}</label>`).join("")}</div></div>`;
  const secRead = box => { const o = {}; box.querySelectorAll("input:checked").forEach(i => o[i.value] = 1); return o };
  function bulk(L) { /* المرور على أولياء الأمور واحداً واحداً */
    const done = S.sent = S.sent || {}, m = document.createElement("div"); m.className = "vmodal"; let SEC = {};
    const paint = () => { m.innerHTML = `<div class="ibox wabox"><div class="vhead"><b>📲 تقارير أولياء الأمور (${L.length})</b><button data-x>✕</button></div>${secBox("bsec", SEC)}
      <p class="small">اضغط «فتح» أمام كل طالب: تُفتح رسالته جاهزة، ثم أرسلها من الواتساب وارجع للتالي. (الواتساب لا يسمح بالإرسال التلقائي.)</p>
      <div class="blk">${L.map(s => { const ph = (S.info[s.code] || {}).parent_phone; return `<div class="blr ${done[s.code] ? "ok" : ""}"><b>${done[s.code] ? "✓ " : ""}${esc(s.name)}</b><span class="small">${ph ? esc(ph) : "لا يوجد رقم"}</span><button class="btn sm ${done[s.code] ? "" : "primary"}" data-o="${esc(s.code)}">${done[s.code] ? "أعد الفتح" : "فتح"}</button></div>` }).join("")}</div></div>`;
      m.querySelector("[data-x]").onclick = () => m.remove();
      m.querySelector("#bsec").onchange = () => SEC = secRead(m.querySelector("#bsec"));
      m.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { SEC = secRead(m.querySelector("#bsec")); if (!Object.keys(SEC).length) { alert("اختر أولاً ما الذي يصل لولي الأمر."); return } done[b.dataset.o] = 1; const s = L.find(x => x.code === b.dataset.o); m.remove(); waModal(s, () => { document.body.appendChild(m); paint() }, SEC) }) };
    document.body.appendChild(m); paint(); m.onclick = e => { if (e.target === m) m.remove() };
  }
  const pick = rows => S.grading === "auto" ? rows.filter(isAuto) : rows.filter(r => !r.saw_first);
  function heat(ST, lessons) {
    if (!ST.length) return `<p class="empty">لا توجد بيانات.</p>`;
    let cols;
    if (S.lesson) { const m = {}; S.rows.filter(r => r.lesson === S.lesson && r.idea).forEach(r => m[r.idea] = (r.meta && r.meta.in) || ("الفكرة " + r.idea)); cols = Object.keys(m).map(Number).sort((a, b) => a - b).map(i => ({ k: i, t: i, title: m[i] })) }
    else cols = lessons.map(l => ({ k: l, t: l, title: "الدرس " + l }));
    if (!cols.length) return `<p class="empty">لا توجد إجابات في هذا الدرس.</p>`;
    const cell = (s, c) => { const R = pick(s.rows.filter(r => S.lesson ? r.lesson === S.lesson && r.idea === c.k : r.lesson === c.k)); if (!R.length) return `<td class="hc na">·</td>`;
      const p = pc(R.filter(r => r.correct).length, R.length); return `<td class="hc ${cls(p)}" title="${esc(s.name)} — ${esc(c.title)}: ${p}% من ${R.length}">${p}<small>${R.length}</small></td>` };
    return `<div style="overflow-x:auto"><table class="heat"><thead><tr><th>الطالب</th>${cols.map(c => `<th title="${esc(c.title)}">${S.lesson ? "" : `<a href="#" data-hl="${esc(c.k)}" onclick="return false">`}${esc(c.t)}${S.lesson ? "" : "</a>"}</th>`).join("")}</tr></thead>
      <tbody>${ST.map(s => `<tr><th>${esc(s.name)}</th>${cols.map(c => cell(s, c)).join("")}</tr>`).join("")}</tbody></table></div>
      ${S.lesson ? `<div class="small" style="margin-top:6px">${cols.map(c => `<b>${c.k}</b>: ${esc(c.title)}`).join(" · ")}</div>` : ""}`;
  }
  function topWrong() {
    const m = {};
    S.rows.filter(r => !r.saw_first && (!S.lesson || r.lesson === S.lesson) && (S.grading === "all" || r.grading === "auto")).forEach(r => {
      const k = r.lesson + "|" + r.kind + "|" + r.qid, o = m[k] || (m[k] = { r, n: 0, w: 0, who: new Set() }); o.n++; if (r.correct === false) { o.w++; o.who.add(r.name || r.code) } });
    const T = Object.values(m).filter(o => o.w > 0).sort((a, b) => b.who.size - a.who.size || b.w - a.w).slice(0, 15);
    if (!T.length) return `<p class="empty">لا توجد أخطاء مسجّلة في هذه الفترة.</p>`;
    const kindN = k => k === "exam" ? "اختبار سابق" : k && k.startsWith("quiz") ? "اختبار قصير" : k === "mz" ? "الملزمة" : k === "book" ? "الكتاب" : "تدريب";
    return `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الدرس</th><th>السؤال</th><th>أخطأ فيه</th><th>نسبة الخطأ</th></tr></thead><tbody>${T.map(o => { const r = o.r, mt = r.meta || {};
      return `<tr><td><b>${esc(r.lesson)}</b></td><td>${esc(mt.lb || (mt.in ? "الفكرة " + r.idea + ": " + mt.in : r.qid))}<div class="small">${kindN(r.kind)}${r.lvl ? " · مستوى " + r.lvl : ""} · <span class="ltr">${esc(r.qid)}</span></div></td>
        <td>${o.who.size} ${o.who.size > 2 ? "طلاب" : "طالب"}<div class="small">${esc([...o.who].slice(0, 4).join("، "))}</div></td><td><span class="sc ${cls(100 - pc(o.w, o.n))}">${pc(o.w, o.n)}%</span></td></tr>` }).join("")}</tbody></table></div>`;
  }
  function detail(s) {
    const d = $("#sdet"); d.hidden = false;
    const R = window.IMZ_REPORT.calc(s.rows.filter(isAuto).map(r => ({ l: r.lesson, i: r.idea, k: r.kind, c: r.correct, m: r.meta })));
    const recent = s.rows.slice(0, 40);
    d.innerHTML = `<div class="trow"><h2 class="pt" style="font-size:1.1rem;margin:0">👤 ${esc(s.name)}</h2><span class="tsp"></span><a class="btn vasb" target="_blank" rel="noopener" href="index.html?as=${encodeURIComponent(s.code)}" title="افتح المنصة كما يراها هذا الطالب — للعرض فقط">👁 ادخل كأنك هو</a>${S.noParent[s.code] ? `<span class="small">${S.noParent[s.code]} بدون تواصل مع ولي الأمر</span>` : `<button class="btn wa" id="dwa">🟢 تقرير واتساب</button>`}<button class="btn" id="dx">✕</button></div>
      <div class="kpis k4"><div><b>${s.days.size}</b><span>أيام</span></div><div><b>${Math.round(s.secs / 60)}</b><span>دقيقة</span></div><div><b>${s.autoP == null ? "—" : s.autoP + "%"}</b><span>آلي (${s.auto})</span></div><div><b>${s.hintsR == null ? "—" : s.hintsR + "%"}</b><span>استخدم التلميح</span></div></div>
      <div class="rsw2"><div><b>✅ قوي في</b><ul>${R.strong.map(x => `<li>${esc(x.name)} <small>(${x.l} · ${Math.round(100 * x.p)}%)</small></li>`).join("") || "<li class='small'>—</li>"}</ul></div>
        <div><b>⚠️ يحتاج تدريباً</b><ul>${R.weak.map(x => `<li>${esc(x.name)} <small>(${x.l} · ${Math.round(100 * x.p)}%)</small></li>`).join("") || "<li class='small'>—</li>"}</ul></div></div>
      <h3 style="margin:12px 0 6px;font-size:1rem">📝 الاختبارات والواجبات</h3>${(() => { const L = asgOf(s.code); return L.length ? `<div style="overflow-x:auto"><table class="tbl"><tbody>${L.slice().reverse().map(x => `<tr class="arow" data-aid="${x.a.id}" title="اعرض إجاباته في هذا الاختبار"><td>${x.a.kind === "test" ? "📝" : "📚"} ${esc(x.a.title)} <span class="small agoa">إجاباته ‹</span></td><td class="small">${fmtD(x.a.due_at)}</td><td>${x.st === "x" ? '<span class="sc lo">لم يسلّم</span>' : x.st === "o" ? '<span class="small">مفتوح</span>' : x.st === "p" ? '<span class="small">✍️ ينتظر تصحيحك</span>' : `<span class="sc ${cls(x.sub.score)}">${x.sub.score}%</span>${x.sub.late ? ' <span class="small">⏰ متأخر</span>' : ""}`}</td></tr>`).join("")}</tbody></table></div>` : `<p class="small">لا يوجد بعد.</p>` })()}
      <h3 style="margin:12px 0 6px;font-size:1rem">آخر إجابات التدريب</h3><div style="overflow-x:auto"><table class="tbl"><tbody>${recent.map(r => `<tr><td class="small">${fmtD(r.created_at)}</td><td>${esc(r.lesson)}${r.idea ? " · ف" + r.idea : ""}</td><td class="small">${esc((r.meta && (r.meta.lb || r.meta.in)) || r.qid)}</td>
        <td>${r.correct ? "✅" : "❌"}</td><td class="small">${r.grading === "auto" ? "آلي" : "ذاتي"}${r.saw_first ? " · بعد الحل" : ""}${r.hints ? " · تلميح " + r.hints : ""}</td></tr>`).join("")}</tbody></table></div>`;
    $("#dx").onclick = () => d.hidden = true; if ($("#dwa")) $("#dwa").onclick = () => waModal(s);
    /* سطر الاختبار يفتح إجابات الطالب في هذا الاختبار */
    d.querySelectorAll("tr.arow").forEach(tr => tr.onclick = () => { const aid = tr.dataset.aid; if (window.IMZ_TOPEN) window.IMZ_TOPEN(aid, s.code); else location.href = "teacher.html#w/a/" + aid + "/" + s.code });
    d.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  /* ---------- واتساب ---------- */
  function normPhone(p) {
    let d = String(p || "").replace(/[^\d+]/g, "").replace(/^\+/, "").replace(/^00/, "");
    const cc = (localStorage.getItem("imz_cc") || C.phoneCC || "974").replace(/\D/g, "");
    if (d.startsWith("0")) d = d.replace(/^0+/, "");
    if (d && d.length <= 9 && !d.startsWith(cc)) d = cc + d;
    return d;
  }
  /* صفوف الطالب لفترة التقرير (تُجلب من القاعدة إذا كانت أطول من فترة اللوحة) */
  const RCACHE = {};
  async function rowsFor(s, days) {
    const inLoaded = S.days > 0 && days > 0 && days <= S.days;
    if (inLoaded) return s.rows.filter(r => Date.now() - new Date(r.created_at) <= days * DAY);
    const k = s.code + "|" + days; if (RCACHE[k]) return RCACHE[k];
    const out = [];
    for (let from = 0; from < 20000; from += 1000) {
      let q = sb.from("attempts").select("created_at,code,name,lesson,idea,lvl,qid,kind,grading,correct,hints,saw_first,secs,meta").eq("code", s.code).order("created_at", { ascending: false }).range(from, from + 999);
      if (days > 0) q = q.gte("created_at", new Date(Date.now() - days * DAY).toISOString());
      const { data, error } = await q; if (error) throw error; out.push(...(data || [])); if (!data || data.length < 1000) break;
    }
    return RCACHE[k] = out;
  }
  /* الاختبارات والواجبات التي أرسلها المعلم للطالب وانتهى موعدها في الفترة */
  async function assignFor(s, days) {
    const [m, a, u] = await Promise.all([sb.from("class_members").select("class_id").eq("code", s.code), sb.from("assignments").select("*"), sb.from("assignment_subs").select("*").eq("code", s.code)]);
    if (a.error) throw a.error;
    const cid = m.data && m.data[0] && m.data[0].class_id, now = Date.now(), from = days > 0 ? now - days * DAY : 0;
    return (a.data || []).filter(x => (!x.class_id || x.class_id === cid) && new Date(x.due_at) <= now && new Date(x.due_at) >= from).sort((x, y) => new Date(x.due_at) - new Date(y.due_at))
      .map(x => ({ kind: x.kind, title: x.title, t: x.due_at, subs: (u.data || []).filter(y => y.assignment_id === x.id && y.submitted_at).sort((p, q) => p.attempt - q.attempt) }));
  }
  const mark = p => p >= 85 ? "🌟" : p >= 65 ? "✅" : p >= 50 ? "⚠️" : "❗";
  function message(s, token, days, all, AS, SEC) {
    SEC = Object.assign({}, SEC || { g: 1, w: 1, p: 1, n: 1 }); delete SEC.l; /* مستوى الدروس لا يصل لولي الأمر */
    const R = window.IMZ_REPORT, rows = all.filter(isAuto).map(r => ({ l: r.lesson, i: r.idea, k: r.kind, c: r.correct, m: r.meta }));
    const X = R.calc(rows), url = new URL("report.html?t=" + token + "&d=" + days + "&s=" + Object.keys(SEC).join(""), location.href).href, note = SEC.n ? (S.info[s.code] || {}).note : null;
    const T = (AS || []).filter(x => x.kind === "test"), H = (AS || []).filter(x => x.kind === "hw"), took = T.filter(x => x.subs.length && x.subs[0].score != null);
    const avg = took.length ? Math.round(took.reduce((a, x) => a + (x.subs[0].score || 0), 0) / took.length) : null;
    const tl = T.slice(-8).map(x => { const u = x.subs[0]; return "• " + x.title + ": " + (u && u.score == null ? "⏳ سلّم — قيد التصحيح" : u ? u.correct + " من " + u.total + " (" + u.score + "%) " + mark(u.score) + (x.subs[1] ? " ← بعد الإعادة " + x.subs[1].score + "%" : "") : "❌ لم يختبر") });
    const hd = H.filter(x => x.subs.length).length;
    /* مستوى الدروس من أسئلة الاختبارات والواجبات (يحتاج بيانات الدروس المحمّلة) */
    let LV = []; try { const U = window.IMTIYAZ_PRINT && window.IMTIYAZ_PRINT.units; if (U) LV = R.lessons([].concat(...(AS || []).map(x => { const u = x.subs[0]; if (!u || u.pending) return [];
      const rv = {}; Object.keys(u.review || {}).forEach(q => rv[q] = u.review[q] && u.review[q].sc); return R.qres({ qids: u.qids || [], ans: u.answers || {}, rv, pend: u.pending }, U) }))) } catch (e) {}
    const weakL = LV.filter(l => l.pct < 55), allAvg = (() => { const G = (AS || []).map(x => x.subs[0]).filter(u => u && u.score != null && !u.pending); return G.length ? Math.round(G.reduce((t, u) => t + u.score, 0) / G.length) : null })();
    const hl = H.slice(-8).map(x => { const u = x.subs[0]; return "• " + x.title + ": " + (u ? (u.late ? "⏰ سلّم متأخراً" : "✅ سلّم") + (u.score == null ? " (قيد التصحيح)" : " (" + u.score + "%)") : "❌ لم يسلّم") });
    /* أخطاء كل اختبار (رقم السؤال ودرسه) */
    const wrongL = []; if (SEC.w) { try { const U = window.IMTIYAZ_PRINT && window.IMTIYAZ_PRINT.units; if (U) (AS || []).forEach(x => { const u = x.subs[0]; if (!u || u.pending) return;
      const rv = {}; Object.keys(u.review || {}).forEach(q => rv[q] = u.review[q] && u.review[q].sc); const W = R.qres({ qids: u.qids || [], ans: u.answers || {}, rv }, U).filter(r => r.p != null && !r.ok);
      if (W.length) wrongL.push("• " + x.title + ": أخطأ في " + W.map(r => "س" + (r.k + 1) + " (الدرس " + r.n + ")").join("، ")) }) } catch (e) {} }
    const prac = X.n ? "💻 *التدريب في المنصة:* " + X.n + " سؤالاً" + (X.pct != null ? " · صحيح " + X.pct + "%" : "") : "💻 *التدريب في المنصة:* لم يتدرّب في هذه الفترة.";
    return ["السلام عليكم ورحمة الله وبركاته،", "ولي أمر الطالب/ـة: *" + s.name + "*", "نتائج مادة الرياضيات — " + R.period(days), "",
      ...((SEC.g || SEC.l) && (allAvg != null || weakL.length) ? ["📌 *الخلاصة:* " + [SEC.g && allAvg != null ? "المتوسط " + allAvg + "% " + mark(allAvg) : "", SEC.l ? (weakL.length ? "يحتاج متابعة في " + weakL.map(l => "الدرس " + l.n).join(" و") : LV.length ? "مستواه جيد في كل الدروس" : "") : ""].filter(Boolean).join(" · "), ""] : []),
      ...(SEC.g ? ["📝 *الاختبارات*" + (avg != null ? " — المتوسط " + avg + "%" : ""), ...(tl.length ? tl : ["• لا توجد اختبارات في هذه الفترة."]), "", ...(H.length ? ["📚 *الواجبات* — سلّم " + hd + " من " + H.length, ...hl, ""] : [])] : []),
      ...(SEC.w ? ["❌ *الأسئلة الخاطئة:*", ...(wrongL.length ? wrongL : ["• لا توجد أخطاء في هذه الفترة."]), ""] : []),
      ...(SEC.l && LV.length ? ["📚 *مستوى الدروس:*", ...LV.map(l => "• الدرس " + l.n + ": " + l.pct + "% " + mark(l.pct)), ""] : []),
      ...(SEC.p ? [prac, ""] : []),
      note ? "💬 *ملاحظة الأستاذ:* " + note : "", "", "التقرير الكامل: " + url, "", "مع تحيات " + (C.teacher || "المعلم")]
      .filter((x, k, a) => x !== "" || (k > 0 && a[k - 1] !== "")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  function waModal(s, after, PRE) {
    if (S.noParent[s.code]) return; /* طلاب الهدية والضيوف: لا تواصل مع ولي الأمر */
    const inf = S.info[s.code] || {}, m = document.createElement("div"); m.className = "vmodal"; m.id = "wam";
    m.innerHTML = `<div class="ibox wabox"><div class="vhead"><b>🟢 تقرير ولي أمر: ${esc(s.name)}</b><button data-x>✕</button></div>
      <label class="small">رقم واتساب ولي الأمر</label><div class="trow"><input class="inp ltr" id="wph" inputmode="tel" placeholder="مثال: 55123456" value="${esc(inf.parent_phone || "")}" style="flex:1">
        <span class="small">رمز الدولة</span><input class="inp ltr" id="wcc" style="width:70px" value="${esc(localStorage.getItem("imz_cc") || C.phoneCC || "974")}"></div>
      <label class="small" style="margin-top:8px;display:block">فترة التقرير</label><select class="inp" id="wdays">${[[7, "آخر أسبوع"], [14, "آخر أسبوعين"], [30, "آخر شهر"], [0, "منذ البداية"]].map(([v, t]) => `<option value="${v}" ${(S.days || 0) === v ? "selected" : ""}>${t}</option>`).join("")}</select>
      <label class="small" style="margin-top:8px;display:block">ملاحظة المعلم (تظهر في الرسالة والتقرير)</label><textarea class="inp" id="wnote" rows="2" placeholder="اختياري">${esc(inf.note || "")}</textarea>
      ${secBox("wsec", PRE)}
      <label class="small" style="margin-top:10px;display:block"><b>📱 هذا بالضبط ما سيصل لولي الأمر:</b></label><textarea class="inp wapreview" id="wmsg" rows="12" readonly></textarea>
      <div class="err" id="werr"></div>
      <div class="trow" style="margin-top:8px"><button class="btn primary" id="wgo">🟢 فتح واتساب وإرسال</button><button class="btn" id="wcp">📋 نسخ</button><button class="btn" id="wopen"><img class="emi" src="icons/e/eye.webp" alt=""> معاينة التقرير</button></div></div>`;
    document.body.appendChild(m);
    let token = inf.token || null;
    const close = () => { m.remove(); if (after) after() }; m.querySelector("[data-x]").onclick = close; m.onclick = e => { if (e.target === m) close() };
    const save = async () => {
      const row = { code: s.code, name: s.name, parent_phone: $("#wph").value.trim() || null, note: $("#wnote").value.trim() || null, updated_at: new Date().toISOString() };
      const { data, error } = await sb.from("students_info").upsert(row, { onConflict: "code" }).select().single();
      if (error) throw error; S.info[s.code] = data; token = data.token; return data;
    };
    const SECv = () => secRead($("#wsec"));
    const upd = async () => { if (!token) return; const d = +$("#wdays").value; if (!Object.keys(SECv()).length) { $("#wmsg").value = "⬆️ اختر أولاً ما الذي يصل لولي الأمر."; return } $("#wmsg").value = "…"; try { try { if (window.IMTIYAZ_PRINT) await window.IMTIYAZ_PRINT.loadUnits() } catch (e) {} const [rw, ts] = await Promise.all([rowsFor(s, d), assignFor(s, d).catch(() => [])]); $("#wmsg").value = message(s, token, d, rw, ts, SECv()) } catch (e) { $("#werr").textContent = e.message || e } };
    (async () => { try { if (!token) await save(); await upd() } catch (e) { $("#werr").textContent = "تعذّر الحفظ: " + (e.message || e) + " — هل نفّذت ملف SQL الجديد؟" } })();
    $("#wdays").onchange = upd; $("#wsec").onchange = upd; $("#wnote").onchange = async () => { try { await save(); await upd() } catch (e) { $("#werr").textContent = e.message } };
    $("#wcc").onchange = e => localStorage.setItem("imz_cc", e.target.value.replace(/\D/g, ""));
    const need = () => { if (Object.keys(SECv()).length) return true; $("#werr").textContent = "اختر أولاً ما الذي يصل لولي الأمر."; return false };
    $("#wcp").onclick = async () => { if (!need()) return; try { await save(); await upd(); await navigator.clipboard.writeText($("#wmsg").value); $("#wcp").textContent = "✓ نُسخت" } catch (e) { $("#werr").textContent = e.message } };
    $("#wopen").onclick = async () => { if (!need()) return; try { await save(); window.open($("#wmsg").value.match(/https?:\/\/\S+/)[0], "_blank") } catch (e) { $("#werr").textContent = e.message } };
    $("#wgo").onclick = async () => {
      localStorage.setItem("imz_cc", $("#wcc").value.replace(/\D/g, ""));
      if (!need()) return; const ph = normPhone($("#wph").value); if (!ph) { $("#werr").textContent = "أدخل رقم ولي الأمر أولاً."; return }
      try { await save(); await upd(); window.open("https://wa.me/" + ph + "?text=" + encodeURIComponent($("#wmsg").value), "_blank"); if (after) close(); else draw() } catch (e) { $("#werr").textContent = e.message }
    };
  }
  async function load() {
    el.innerHTML = `<p class="empty">جارٍ تحميل بيانات المتابعة…</p>`;
    try { await fetchAll(); draw() }
    catch (e) {
      el.innerHTML = `<div class="card"><h1 class="pt">تعذّر تحميل بيانات المتابعة</h1><p class="ltr small">${esc(e.message || e)}</p>
        <p>إذا كانت هذه أول مرة: نفّذ ملف <b>supabase_followup.sql</b> في Supabase ← SQL Editor (بعد وضع بريدك فيه)، ثم اضغط إعادة المحاولة.</p><button class="btn primary" id="frl">↻ إعادة المحاولة</button></div>`;
      $("#frl").onclick = load;
    }
  }
  window.IMZ_FOLLOW = { mount(container, client, cls) { el = container; sb = client; if (cls) S.cls = cls; load() } };
})();
