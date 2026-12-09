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
    const S = R.calc(data.rows || []), AS = data.assign || null;
    /* الاختبارات التي أرسلها المعلم (أول محاولة هي الدرجة، والإعادة تظهر بجانبها) */
    const T = AS ? AS.filter(x => x.kind === "test" && x.subs && x.subs.length && x.subs[0].score != null).map(x => ({ t: x.t, title: x.title, score: x.subs[0].score, c: x.subs[0].c, n: x.subs[0].n, re: x.subs[1] ? x.subs[1].score : null }))
      : (data.tests || []).slice().sort((a, b) => new Date(a.t) - new Date(b.t));
    const MISS = AS ? AS.filter(x => x.kind === "test" && !(x.subs && x.subs.length)) : [], PEND = AS ? AS.filter(x => x.kind === "test" && x.subs && x.subs.length && x.subs[0].score == null) : [], HW = AS ? AS.filter(x => x.kind === "hw") : [];
    const avg = T.length ? Math.round(T.reduce((a, x) => a + (+x.score || 0), 0) / T.length) : null;
    const [lvT, lvC] = avg != null ? (avg >= 85 ? ["ممتاز", "g"] : avg >= 70 ? ["جيد جداً", "g"] : avg >= 55 ? ["جيد", "y"] : ["يحتاج متابعة", "r"]) : R.level(S.pct, S.n);
    const from = days > 0 ? new Date(new Date(data.now).getTime() - days * 864e5) : null;
    document.title = "تقرير " + data.name + " — الامتياز في الرياضيات";
    /* الحالة: لون + أيقونة + كلمة، فلا يعتمد المعنى على اللون وحده */
    const st = p => p >= 80 ? { c: "#0aac23", i: "✅", w: "ممتاز" } : p >= 55 ? { c: "#fbb315", i: "⚠️", w: "متوسط" } : { c: "#dc3c3d", i: "❗", w: "يحتاج تدريباً" };
    const gauge = p => { const r = 52, L = 2 * Math.PI * r, k = st(p);
      return `<svg class="rg" viewBox="0 0 130 130" role="img" aria-label="المتوسط ${p}%"><circle cx="65" cy="65" r="${r}" fill="none" stroke="#ececec" stroke-width="14"/>
        <circle cx="65" cy="65" r="${r}" fill="none" stroke="${k.c}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(L * p / 100).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 65 65)"/>
        <text x="65" y="66" text-anchor="middle" class="rgv">${p}%</text><text x="65" y="88" text-anchor="middle" class="rgl">${k.i} ${k.w}</text></svg>` };
    const bars = (items, lab) => `<div class="rbars">${items.map(x => { const p = Math.max(0, Math.min(100, Math.round(x.p))), k = st(p);
        return `<div class="rb" title="${esc(x.tip || x.name)} — ${p}% (${k.w})"><div class="rbl"><b>${esc(x.name)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</div>
          <div class="rbt"><i style="width:${Math.max(p, 2)}%;background:${k.c}"></i></div><div class="rbv">${p}% <span aria-hidden="true">${k.i}</span></div></div>` }).join("")}
        <div class="rbx"><span></span><span class="rbax"><em>0%</em><em>50%</em><em>100%</em></span><span></span></div></div>`;
    const trend = pts => { if (pts.length < 3) return ""; const W = 320, H = 150, pl = 34, pr = 12, pt = 12, pb = 26, X = k => pl + (W - pl - pr) * k / (pts.length - 1), Y = v => pt + (H - pt - pb) * (1 - v / 100);
      const line = pts.map((x, k) => (k ? "L" : "M") + X(k).toFixed(1) + " " + Y(x.score).toFixed(1)).join(" "), h = Math.floor(pts.length / 2), mean = A => Math.round(A.reduce((t, x) => t + x.score, 0) / A.length), first = mean(pts.slice(0, h)), last = mean(pts.slice(pts.length - h)), d = last - first;
      return `<div class="card"><h3>📈 تطوّر الدرجات</h3><p class="rtr ${d >= 5 ? "up" : d <= -5 ? "dn" : ""}">${d >= 5 ? "⬆️ في تحسّن: متوسط اختباراته الأخيرة " + last + "% بعد " + first + "%" : d <= -5 ? "⬇️ في تراجع: متوسط اختباراته الأخيرة " + last + "% بعد " + first + "%" : "↔️ مستواه ثابت تقريباً (حوالي " + last + "%)"}</p>
        <svg class="rln" viewBox="0 0 ${W} ${H}" role="img" aria-label="تطور درجات الاختبارات">${[0, 50, 100].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" class="ax">${v}%</text>`).join("")}
          <path d="${line}" class="ln"/>${pts.map((x, k) => `<g><circle cx="${X(k)}" cy="${Y(x.score)}" r="14" fill="transparent"><title>${esc(x.title)} — ${fmt(x.t)}: ${x.score}%</title></circle><circle cx="${X(k)}" cy="${Y(x.score)}" r="5" class="pt" style="fill:${st(x.score).c}"/></g>`).join("")}
          <text x="${X(0)}" y="${H - 6}" text-anchor="start" class="ax">${fmt(pts[0].t)}</text><text x="${X(pts.length - 1)}" y="${H - 6}" text-anchor="end" class="ax">${fmt(pts[pts.length - 1].t)}</text></svg></div>` };
    const ideas = S.strong.concat(S.weak).sort((a, b) => b.p - a.p);
    view.innerHTML = `<div class="rhead"><div><small>الامتياز في الرياضيات — ${esc(C.grade || "")}</small><h1>نتائج الطالب</h1><h2>${esc(data.name)}</h2>
        <p>${R.period(days)}${from ? " (" + fmt(from) + " — " + fmt(data.now) + ")" : " — حتى " + fmt(data.now)}</p></div><span class="rlv ${lvC}">${lvT}</span></div>
      ${avg != null ? `<div class="card rsum">${gauge(avg)}<div><h3>متوسط درجات الاختبارات</h3><p>حلّ <b>${T.length}</b> ${T.length === 1 ? "اختباراً" : "اختبارات"} في هذه الفترة.</p>
        <p class="rkey"><span>✅ ممتاز 80% فأكثر</span><span>⚠️ متوسط 55–79%</span><span>❗ يحتاج تدريباً أقل من 55%</span></p></div></div>` : ""}
      ${data.note ? `<div class="card rnote"><b>💬 ملاحظة الأستاذ</b><p>${esc(data.note)}</p></div>` : ""}
      <div class="card"><h3>📝 درجات الاختبارات</h3>
        ${T.length ? bars(T.map(x => ({ name: x.title, sub: fmt(x.t) + (x.n != null && x.c != null ? " · " + x.c + " من " + x.n : "") + (x.re != null ? " · بعد الإعادة: " + x.re + "%" : ""), p: +x.score || 0, tip: x.title + " — " + fmt(x.t) }))) + `<p class="sub" style="font-size:.82rem">من الأقدم إلى الأحدث · الدرجة من أول محاولة في كل اختبار.</p>` : `<p class="sub">لا توجد اختبارات في هذه الفترة.</p>`}
        ${PEND.length ? `<div class="rmiss" style="background:#fef9c3;color:#854d0e">⏳ قيد التصحيح: ${PEND.map(x => esc(x.title)).join("، ")}</div>` : ""}
        ${MISS.length ? `<div class="rmiss">❌ لم يختبر: ${MISS.map(x => esc(x.title) + " <small>(" + fmt(x.t) + ")</small>").join("، ")}</div>` : ""}</div>
      ${HW.length ? (() => { const done = HW.filter(x => x.subs && x.subs.length).length, p = Math.round(100 * done / HW.length);
        return `<div class="card"><h3>📚 الواجبات</h3><div class="rsum">${gauge(p).replace(/>[^<]*<\/text><\/svg>$/, ">سلّم " + done + " من " + HW.length + "</text></svg>")}<div><ul class="rhw">${HW.map(x => { const u = x.subs && x.subs[0];
          return `<li><span>${u ? (u.late ? "⏰" : "✅") : "❌"}</span><b>${esc(x.title)}</b><small>${fmt(x.t)} · ${u ? (u.late ? "سلّم متأخراً" : "سلّم في الموعد") + " · " + (u.score == null ? "قيد التصحيح" : u.score + "%") : "لم يسلّم"}</small></li>` }).join("")}</ul></div></div></div>` })() : ""}
      ${trend(T)}
      ${ideas.length ? `<div class="card"><h3>🎯 إتقان الأفكار</h3>${bars(ideas.map(x => ({ name: x.name, sub: "الدرس " + x.l, p: 100 * x.p })))}</div>` : ""}
      <div class="rbtns"><button class="btn" onclick="print()">🖨️ طباعة / حفظ PDF</button></div>`;
  });
})();
