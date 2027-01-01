/* تقرير ولي الأمر: صفحة للقراءة فقط تُفتح من رابط واتساب (?t=الرمز&d=عدد الأيام) */
(function () {
  "use strict";
  const C = window.IMTIYAZ_CONFIG || {}, SBC = C.supabase || {}, $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const view = $("#view"), qs = new URLSearchParams(location.search), SECQ = qs.get("s"), SEC = k => k !== "l" && (SECQ == null || SECQ.includes(k)), /* مستوى الدروس لا يظهر لولي الأمر */ tok = qs.get("t"), days = Math.max(0, parseInt(qs.get("d") || "7", 10) || 0);
  const fmt = d => new Date(d).toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
  const R = window.IMZ_REPORT = {
    /* حساب الملخص من صفوف التصحيح الآلي — يُستعمل هنا وفي لوحة المعلم (رسالة واتساب) */
    calc(rows) {
      const ok = rows.filter(r => r.c).length, n = rows.length, pct = n ? Math.round(100 * ok / n) : null;
      const les = {}, ideas = {}, ex = { n: 0, ok: 0 };
      rows.forEach(r => {
        const m = r.m || {};
        if (r.k === "exam") { ex.n++; if (r.c) ex.ok++ }
        const L = les[r.l] || (les[r.l] = { l: r.l, t: m.lt || "", n: 0, ok: 0 }); L.n++; if (r.c) L.ok++;
        if (r.i) { const k = r.l + "|" + r.i, I = ideas[k] || (ideas[k] = { l: r.l, i: r.i, name: m.in || ("الفكرة " + r.i), n: 0, ok: 0 }); I.n++; if (r.c) I.ok++ }
      });
      const I = Object.values(ideas).map(x => Object.assign(x, { p: x.ok / x.n }));
      const strong = I.filter(x => x.n >= 3 && x.p >= .8).sort((a, b) => b.p - a.p || b.n - a.n).slice(0, 4);
      const weak = I.filter(x => x.n >= 2 && x.p < .6).sort((a, b) => a.p - b.p || b.n - a.n).slice(0, 4);
      return { n, ok, pct, lessons: Object.values(les).sort((a, b) => String(a.l).localeCompare(String(b.l), "en", { numeric: true })), strong, weak, ex };
    },
    level(pct, n) {
      if (n < 5 || pct == null) return ["بيانات غير كافية بعد", "na"];
      return pct >= 85 ? ["ممتاز", "g"] : pct >= 70 ? ["جيد جداً", "g"] : pct >= 55 ? ["جيد", "y"] : ["يحتاج متابعة", "r"];
    },
    /* سؤال من بنك المنصة بمعرّفه (نفس صيغة الاختبارات) — U: خريطة الوحدات */
    item(qid, U) {
      const [n, k, id] = String(qid).split("|"), u = U && U[+String(n).split(".")[0]], L = u && u.lessons && u.lessons[n]; if (!L) return null;
      const P = String(id).split(":"), px = i => u.exams && (u.exams.q || []).find(x => String(x.id) === i);
      if (k === "M") { if (P[0] === "mz") { const q = L.mz && L.mz.q && L.mz.q[P[1]]; return q && q.ck && q.ck.o ? { q: String(q.q).replace(/<div class="opts[^"]*">(?:<div>[\s\S]*?<\/div>)*<\/div>/, ""), o: q.ck.o, s: q.s } : null }
        if (P[0] === "px") { const x = px(P[1]); return x && x.o ? { q: x.q, o: x.o.map((t, i) => ({ t, ok: i === x.a })), s: x.s } : null } return null }
      if (k !== "E") return L.mcq && (L.mcq[k] || []).find(x => String(x.id) === id) || null;
      if (P[0] === "mz") { const q = L.mz && L.mz.q && L.mz.q[P[1]]; return q && q.q ? { essay: true, q: q.q, s: q.s } : null }
      if (P[0] === "ex") { const I = L.ideas && L.ideas[P[1] - 1], x = I && (I.ex || []).find(y => String(y.id) === P[2]); return x ? { essay: true, q: x.q, s: x.s } : null }
      if (P[0] === "bk") { const q = L.book && L.book.q && L.book.q[P[1]]; return q && q.q ? { essay: true, q: q.q, s: q.s } : null }
      if (P[0] === "px") { const x = px(P[1]); return x ? { essay: true, q: x.q, s: x.s } : null }
      return null;
    },
    lessonTitle(n, U) { const u = U && U[+String(n).split(".")[0]], L = u && u.lessons && u.lessons[n]; return L ? L.t || "" : "" },
    /* نتيجة كل سؤال في محاولة: صح/خطأ للاختياري، والدرجة من 3 للمقالي */
    qres(sub, U) {
      return (sub.qids || []).map((q, k) => { const n = String(q).split("|")[0], e = String(q).split("|")[1] === "E", it = R.item(q, U);
        if (e) { const sc = sub.rv && sub.rv[q] != null ? +sub.rv[q] : sub.pend ? null : 0; return { k, q, n, e, it, sc, p: sc == null ? null : sc / 3, ok: sc === 3 } }
        const v = sub.ans ? sub.ans[q] : null, ok = !!(it && v != null && it.o && it.o[v] && it.o[v].ok); return { k, q, n, e, it, v, p: it ? (ok ? 1 : 0) : null, ok } });
    },
    /* مستوى كل درس من أسئلة الاختبارات والواجبات */
    lessons(list) { const L = {}; list.forEach(r => { if (r.p == null) return; const x = L[r.n] || (L[r.n] = { n: r.n, s: 0, c: 0 }); x.s += r.p; x.c++ });
      return Object.values(L).map(x => ({ n: x.n, pct: Math.round(100 * x.s / x.c), c: x.c })).sort((a, b) => String(a.n).localeCompare(String(b.n), "en", { numeric: true })) },
    period(d) { return d > 0 ? (d === 7 ? "آخر أسبوع" : d === 14 ? "آخر أسبوعين" : d === 30 ? "آخر شهر" : "آخر " + d + " يوماً") : "منذ البداية" }
  };
  if (!view || !document.body.classList.contains("rpage")) return; /* مُحمَّل داخل لوحة المعلم للحسابات فقط */
  if (!tok || !SBC.url || !window.supabase) { view.innerHTML = `<div class="card"><h1 class="pt">الرابط غير صحيح</h1><p>اطلب من المعلم إرسال رابط التقرير مرة أخرى.</p></div>`; return }
  const sb = window.supabase.createClient(SBC.url, SBC.key, { auth: { persistSession: false, autoRefreshToken: false } });
  /* بيانات الدروس (لنص السؤال والإجابة الصحيحة) */
  const UN = {}; if (!window.IMTIYAZ) window.IMTIYAZ = { registerUnit(u) { if (window.IMZ_CLEAN && !(u = window.IMZ_CLEAN(u))) return; UN[u.u] = u } };
  const loadU = u => UN[u] ? Promise.resolve() : new Promise(res => { const cu = (C.units || []).find(x => x.u == u); if (!cu || !cu.file) return res();
    const sc = document.createElement("script"); sc.src = cu.file; sc.onload = res; sc.onerror = res; document.head.appendChild(sc) });
  const math = el => { try { if (window.renderMathInElement) renderMathInElement(el, { delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false, strict: false }) } catch (e) {} };
  const col = p => p >= 80 ? "g" : p >= 55 ? "y" : "r", ico = p => p >= 80 ? "✅" : p >= 55 ? "⚠️" : "❗";
  sb.rpc("parent_report", { tok, days }).then(async ({ data, error }) => {
    if (error || !data) { view.innerHTML = `<div class="card"><h1 class="pt">تعذّر فتح التقرير</h1><p>${error ? "تحقق من الاتصال بالإنترنت ثم أعد فتح الرابط." : "هذا الرابط لم يعد صالحاً — اطلب من المعلم رابطاً جديداً."}</p></div>`; return }
    const AS = (data.assign || []).slice().sort((a, b) => new Date(b.t) - new Date(a.t));
    const qs0 = new Set(); AS.forEach(x => (x.subs || []).forEach(u => (u.qids || []).forEach(q => qs0.add(+String(q).split(".")[0]))));
    await Promise.all([...qs0].map(loadU));
    const from = days > 0 ? new Date(new Date(data.now).getTime() - days * 864e5) : null;
    document.title = "تقرير " + data.name + " — الامتياز في الرياضيات";
    const IT = AS.map(x => { const u = x.subs && x.subs[0], Q = u ? R.qres(u, UN) : []; return { x, u, Q, sc: u && u.score != null && !u.pend ? +u.score : null } });
    const done = IT.filter(z => z.u), graded = IT.filter(z => z.sc != null), avg = graded.length ? Math.round(graded.reduce((t, z) => t + z.sc, 0) / graded.length) : null;
    const miss = IT.filter(z => !z.u), LV = R.lessons([].concat(...IT.map(z => z.Q))), weak = LV.filter(l => l.pct < 55);
    const verdict = !IT.length ? "لا توجد اختبارات أو واجبات في هذه الفترة." : `حلّ <b>${done.length} من ${IT.length}</b>${SEC("g") && avg != null ? ` · المتوسط <b>${avg}%</b> ${ico(avg)}` : ""}${SEC("l") && weak.length ? ` · يحتاج متابعة في ${weak.map(l => "الدرس " + l.n).join(" و")}` : SEC("g") && avg != null && avg >= 80 ? " · مستواه ممتاز" : ""}`;
    const PR0 = R.calc(data.rows || []);
    const row = (z, i) => { const { x, u, Q, sc } = z, W = Q.filter(r => r.p != null && !r.ok);
      const st = !u ? `<span class="rsc r">❌ لم يسلّم</span>` : u.pend ? `<span class="rsc y">⏳ قيد التصحيح</span>` : !SEC("g") ? `<span class="rsc g">✅ سلّم</span>` : sc != null ? `<span class="rsc ${col(sc)}">${u.c != null ? u.c + " من " + u.n + " · " : ""}${sc}%</span>` : `<span class="rsc y">سلّم</span>`;
      return `<details class="ra"${i === 0 && SEC("w") ? " open" : ""}><summary><span class="rak">${x.kind === "test" ? "📝" : "📚"}</span><span class="rat"><b>${esc(x.title)}</b><small>${x.kind === "test" ? "اختبار" : "واجب"} · ${fmt(u ? u.at || x.t : x.t)}${u && u.late ? " · ⏰ متأخر" : ""}</small></span>${st}</summary>
        ${u && SEC("w") ? `<div class="rqm">${Q.map(r => `<span class="qm ${r.p == null ? "pe" : r.ok ? "ok" : r.e && r.sc ? "half" : "no"}"><small>س${r.k + 1}</small>${r.e ? (r.sc == null ? "⏳" : r.sc + "/3") : r.ok ? "✓" : "✗"}</span>`).join("")}</div>
          ${W.length ? `<p class="rwr">أخطأ في: ${W.map(r => `س${r.k + 1} <small>(الدرس ${esc(r.n)})</small>`).join(" · ")}</p>
            <details class="rshow" data-i="${i}"><summary><img class="emi" src="icons/e/eye.webp" alt=""> اعرض الأسئلة الخاطئة والإجابة الصحيحة</summary><div class="rqs"></div></details>` : Q.length ? `<p class="rok">✅ أجاب عن كل الأسئلة إجابة صحيحة.</p>` : ""}` : u ? "" : `<p class="rwr">لم يسلّم ${x.kind === "test" ? "هذا الاختبار" : "هذا الواجب"}.</p>`}</details>` };
    const steps = s => (Array.isArray(s) ? s : [s]).map(x => { x = String(x || "").replace(/^%R:/, ""); return !x || x.charAt(0) === "%" ? "" : x.charAt(0) === "@" ? `<p class="rstp">${x.slice(1)}</p>` : `<div class="rstp">\\[${x}\\]</div>` }).join("");
    view.innerHTML = `<div class="rhead"><div><small>الامتياز في الرياضيات${data.cls ? " — " + esc(data.cls) : ""}</small><h1>تقرير ولي الأمر</h1><h2>${esc(data.name)}</h2>
        <p>${R.period(days)}${from ? " (" + fmt(from) + " — " + fmt(data.now) + ")" : " — حتى " + fmt(data.now)}</p></div></div>
      <div class="card rverd"><p>${verdict}</p></div>
      ${data.note && SEC("n") ? `<div class="card rnote"><b>💬 ملاحظة الأستاذ</b><p>${esc(data.note)}</p></div>` : ""}
      ${SEC("g") || SEC("w") ? `<div class="card"><h3>📝 الاختبارات والواجبات</h3>${IT.length ? `<div class="ral">${IT.map(row).join("")}</div>${SEC("w") ? `<p class="sub" style="font-size:.8rem">اضغط على أي اختبار لترى نتيجة كل سؤال.</p>` : ""}` : `<p class="sub">لا توجد اختبارات أو واجبات في هذه الفترة.</p>`}</div>` : ""}
      ${SEC("l") && LV.length ? `<div class="card"><h3>📚 مستوى الدروس</h3><div class="rlv2">${LV.map(l => `<div class="rl"><div class="rlh"><b>الدرس ${esc(l.n)}</b><small>${esc(R.lessonTitle(l.n, UN))}</small><span class="rsc ${col(l.pct)}">${l.pct}% ${ico(l.pct)}</span></div>
          <div class="rbt"><i style="width:${Math.max(l.pct, 2)}%;background:${l.pct >= 80 ? "#0aac23" : l.pct >= 55 ? "#fbb315" : "#dc3c3d"}"></i></div>${l.pct < 55 ? `<p class="radv">يحتاج مراجعة هذا الدرس من الملزمة، والتدريب عليه في المنصة.</p>` : ""}</div>`).join("")}</div>
        <p class="sub" style="font-size:.8rem">من أسئلة الاختبارات والواجبات في هذه الفترة · ✅ 80% فأكثر · ⚠️ 55–79% · ❗ أقل من 55%</p></div>` : ""}
      ${SEC("p") ? `<div class="card"><h3>💻 التدريب في المنصة</h3><p style="margin:0">${PR0.n ? `حلّ <b>${PR0.n}</b> سؤالاً في التدريب${PR0.pct != null ? ` · الإجابات الصحيحة <b>${PR0.pct}%</b> ${ico(PR0.pct)}` : ""}` : "لم يتدرّب في المنصة في هذه الفترة."}</p></div>` : ""}
      <div class="rbtns"><button class="btn" onclick="print()">🖨️ طباعة / حفظ PDF</button></div>`;
    /* نص السؤال والإجابة الصحيحة: لا يُعرض إلا إذا فتحه ولي الأمر */
    view.querySelectorAll(".rshow").forEach(d => d.addEventListener("toggle", () => { if (!d.open || d.dataset.done) return; d.dataset.done = 1;
      const z = IT[+d.dataset.i], box = d.querySelector(".rqs");
      box.innerHTML = z.Q.filter(r => r.p != null && !r.ok).map(r => { const it = r.it; if (!it) return `<div class="rq"><b>س${r.k + 1}</b><p class="sub">هذا السؤال غير متوفر الآن.</p></div>`;
        if (r.e) return `<div class="rq"><div class="rqh"><b>س${r.k + 1}</b><small>الدرس ${esc(r.n)} · مقالي — درجته ${r.sc}/3</small></div><div class="rqq">${it.q}</div><div class="rqa"><b>✅ الحل الصحيح:</b>${steps(it.s)}</div></div>`;
        const O = it.o || [], ci = O.findIndex(o => o.ok), v = r.v;
        return `<div class="rq"><div class="rqh"><b>س${r.k + 1}</b><small>الدرس ${esc(r.n)}</small></div><div class="rqq">${it.q}</div>
          <div class="rqx">✗ إجابته: ${v == null ? "لم يُجب" : O[v] ? "\\(" + O[v].t + "\\)" : "—"}</div><div class="rqa">✅ الإجابة الصحيحة: ${ci >= 0 ? "\\(" + O[ci].t + "\\)" : "—"}</div></div>` }).join("");
      math(box) }));
  });
})();
