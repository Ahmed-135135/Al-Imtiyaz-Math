/* تقرير ولي الأمر: صفحة للقراءة فقط تُفتح من رابط واتساب (?t=الرمز&d=عدد الأيام) */
(function () {
  "use strict";
  const C = window.IMTIYAZ_CONFIG || {}, SBC = C.supabase || {}, $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const view = $("#view"), qs = new URLSearchParams(location.search), tok = qs.get("t"), days = Math.max(0, parseInt(qs.get("d") || "7", 10) || 0);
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
    period(d) { return d > 0 ? (d === 7 ? "آخر أسبوع" : d === 14 ? "آخر أسبوعين" : d === 30 ? "آخر شهر" : "آخر " + d + " يوماً") : "منذ البداية" }
  };
  if (!view || !document.body.classList.contains("rpage")) return; /* مُحمَّل داخل لوحة المعلم للحسابات فقط */
  if (!tok || !SBC.url || !window.supabase) { view.innerHTML = `<div class="card"><h1 class="pt">الرابط غير صحيح</h1><p>اطلب من المعلم إرسال رابط التقرير مرة أخرى.</p></div>`; return }
  const sb = window.supabase.createClient(SBC.url, SBC.key, { auth: { persistSession: false, autoRefreshToken: false } });
  sb.rpc("parent_report", { tok, days }).then(({ data, error }) => {
    if (error || !data) { view.innerHTML = `<div class="card"><h1 class="pt">تعذّر فتح التقرير</h1><p>${error ? "تحقق من الاتصال بالإنترنت ثم أعد فتح الرابط." : "هذا الرابط لم يعد صالحاً — اطلب من المعلم رابطاً جديداً."}</p></div>`; return }
    const S = R.calc(data.rows || []), [lvT, lvC] = R.level(S.pct, S.n);
    const from = days > 0 ? new Date(new Date(data.now).getTime() - days * 864e5) : null;
    document.title = "تقرير " + data.name + " — الامتياز في الرياضيات";
    const bar = p => `<span class="rbar"><i class="${p >= 80 ? "g" : p >= 55 ? "y" : "r"}" style="width:${p}%"></i></span>`;
    view.innerHTML = `<div class="rhead"><div><small>الامتياز في الرياضيات — ${esc(C.grade || "")}</small><h1>تقرير أداء الطالب</h1><h2>${esc(data.name)}</h2>
        <p>${R.period(days)}${from ? " (" + fmt(from) + " — " + fmt(data.now) + ")" : " — حتى " + fmt(data.now)}</p></div><span class="rlv ${lvC}">${lvT}</span></div>
      <div class="rk"><div><b>${data.active_days}</b><span>أيام تدريب</span></div><div><b>${data.minutes}</b><span>دقيقة تدريب تقريباً</span></div>
        <div><b>${S.n}</b><span>سؤالاً مصحّحاً آلياً</span></div><div><b>${S.pct == null ? "—" : S.pct + "%"}</b><span>نسبة الإجابات الصحيحة</span></div></div>
      ${data.note ? `<div class="card rnote"><b>📝 ملاحظة المعلم</b><p>${esc(data.note)}</p></div>` : ""}
      ${S.strong.length || S.weak.length ? `<div class="rsw">${S.strong.length ? `<div class="card"><h3>✅ نقاط القوة</h3><ul>${S.strong.map(x => `<li>${esc(x.name)} <small>(الدرس ${esc(x.l)} · ${Math.round(100 * x.p)}%)</small></li>`).join("")}</ul></div>` : ""}
        ${S.weak.length ? `<div class="card"><h3>⚠️ يحتاج تدريباً</h3><ul>${S.weak.map(x => `<li>${esc(x.name)} <small>(الدرس ${esc(x.l)} · ${Math.round(100 * x.p)}%)</small></li>`).join("")}</ul></div>` : ""}</div>` : ""}
      <div class="card"><h3>الأداء في كل درس</h3>${S.lessons.length ? `<table class="rt"><thead><tr><th>الدرس</th><th>أسئلة</th><th>الصحيح</th></tr></thead><tbody>${S.lessons.map(L => { const p = Math.round(100 * L.ok / L.n); return `<tr><td><b>${esc(L.l)}</b> ${esc(L.t)}</td><td>${L.n}</td><td>${bar(p)} ${p}%</td></tr>` }).join("")}</tbody></table>`
        : `<p class="sub">لا توجد أسئلة مصحّحة آلياً في هذه الفترة${data.practiced ? " (تدرّب الطالب " + data.practiced + " مرة على أسئلة كتابية يقيّمها بنفسه)" : ""}.</p>`}</div>
      ${S.ex.n ? `<div class="card"><h3>🎓 أسئلة الاختبارات السابقة</h3><p>أجاب عن ${S.ex.n} سؤالاً — الصحيح ${Math.round(100 * S.ex.ok / S.ex.n)}%</p></div>` : ""}
      <p class="rfoot">النسب محسوبة من الأسئلة التي تصحّحها المنصة آلياً فقط (اختبارات الدروس، «تحقّق من فهمك»، أسئلة الاختيار)، ولا تُحتسب الإجابة إذا شاهد الطالب الحل قبلها.<br>مع تحيات ${esc(C.teacher || "المعلم")}</p>
      <div class="rbtns"><button class="btn" onclick="print()">🖨️ طباعة / حفظ PDF</button></div>`;
  });
})();
