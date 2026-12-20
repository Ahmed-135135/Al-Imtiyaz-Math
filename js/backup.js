/* النسخ الاحتياطي للمعلم: تنزيل كل الجداول في ملف واحد على الجهاز، واسترجاعها عند الحاجة */
(function () {
  "use strict";
  /* بترتيب يحترم الارتباطات: الطلاب والفصول أولاً ثم ما يعتمد عليها */
  const TABLES = ["teachers", "students", "students_info", "classes", "class_members", "class_settings", "lesson_videos", "site_stats",
    "student_progress", "attempts", "teacher_boards", "class_boards", "class_homework", "class_posts", "class_subs", "assignments", "assignment_subs", "question_reports"];
  const KEY = "imz_bk_at", DAYS = 7;
  const lastAt = () => { try { return +localStorage.getItem(KEY) || 0 } catch (e) { return 0 } };
  const due = () => Date.now() - lastAt() > DAYS * 864e5;
  const fmt = t => t ? new Date(t).toLocaleString("ar-QA", { dateStyle: "medium", timeStyle: "short" }) : "لم تُؤخذ نسخة على هذا الجهاز بعد";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  async function dumpTable(sb, t, log) {
    const out = []; let from = 0, total = null;
    for (;;) {
      const r = await sb.from(t).select("*", from === 0 ? { count: "exact" } : undefined).range(from, from + 999);
      if (r.error) return { error: r.error.message || "خطأ" };
      if (from === 0 && r.count != null) total = r.count;
      const d = r.data || []; out.push(...d); log(t, out.length, total);
      if (d.length < 1000) break; from += 1000;
    }
    return { rows: out, total };
  }

  async function backup(sb, el) {
    const st = el.querySelector("#bkst"), go = el.querySelector("#bkgo"); go.disabled = true;
    const data = { app: "imtiyaz", v: 1, at: new Date().toISOString(), tables: {} }, rep = [];
    for (const t of TABLES) {
      st.textContent = "جارٍ تنزيل: " + t + " …";
      const r = await dumpTable(sb, t, (tt, n, tot) => { st.textContent = `جارٍ تنزيل: ${tt} (${n}${tot != null ? " من " + tot : ""})` });
      if (r.error) { if (!/does not exist|relation|schema cache/i.test(r.error)) rep.push({ t, err: r.error }); continue }
      data.tables[t] = r.rows; rep.push({ t, n: r.rows.length, warn: r.total != null && r.total !== r.rows.length });
    }
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" }), a = document.createElement("a"), d = new Date();
    a.href = URL.createObjectURL(blob); a.download = "imtiyaz-backup-" + d.toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 4000);
    try { localStorage.setItem(KEY, String(Date.now())) } catch (e) {}
    const bad = rep.filter(x => x.err || x.warn), sz = (blob.size / 1048576).toFixed(1);
    st.innerHTML = `<b class="bkok">✓ نزلت النسخة (${sz} ميغابايت)</b> — احفظ الملف في مكان آمن خارج الجهاز (Google Drive أو فلاشة).
      <details><summary>تفاصيل الجداول</summary>${rep.map(x => `<div>${esc(x.t)}: ${x.err ? "⚠ تعذّر: " + esc(x.err) : x.n + " صفاً" + (x.warn ? " ⚠ عدد غير مطابق" : "")}</div>`).join("")}</details>
      ${bad.length ? `<p class="bkwarn">⚠ بعض الجداول لم تُنسخ كاملة — أرسل لي صورة من التفاصيل.</p>` : ""}`;
    go.disabled = false; el.querySelector("#bklast").textContent = fmt(lastAt()); const bt = document.querySelector('.tat[data-k="b"]'); if (bt) { bt.remove(); const ok = document.getElementById("tok"); if (ok && !document.querySelector(".tat")) ok.hidden = false } const b = document.getElementById("bkban"); if (b) b.hidden = true;
  }

  async function restore(sb, el, file) {
    const st = el.querySelector("#bkst");
    let data; try { data = JSON.parse(await file.text()) } catch (e) { st.textContent = "⚠ الملف غير صالح."; return }
    if (!data || data.app !== "imtiyaz" || !data.tables) { st.textContent = "⚠ هذا ليس ملف نسخة احتياطية للمنصة."; return }
    const n = Object.values(data.tables).reduce((s, a) => s + a.length, 0);
    if (!confirm(`استرجاع نسخة بتاريخ ${fmt(Date.parse(data.at))} (${n} صفاً)؟\nستُعاد البيانات الموجودة في النسخة إلى ما كانت عليه، ولن يُحذف ما أُضيف بعدها.`)) return;
    if (!confirm("تأكيد أخير: الاسترجاع يكتب فوق البيانات الحالية للصفوف نفسها. متابعة؟")) return;
    const rep = [];
    for (const t of TABLES) {
      const rows = data.tables[t]; if (!rows || !rows.length) continue;
      let ok = 0, err = null;
      for (let i = 0; i < rows.length; i += 200) {
        st.textContent = `جارٍ الاسترجاع: ${t} (${Math.min(i + 200, rows.length)} من ${rows.length})`;
        const r = await sb.from(t).upsert(rows.slice(i, i + 200)); if (r.error) { err = r.error.message; break } ok += Math.min(200, rows.length - i);
      }
      rep.push({ t, ok, all: rows.length, err });
    }
    const bad = rep.filter(x => x.err);
    st.innerHTML = `<b class="${bad.length ? "bkwarn" : "bkok"}">${bad.length ? "⚠ اكتمل الاسترجاع مع أخطاء" : "✓ اكتمل الاسترجاع"}</b>
      <details ${bad.length ? "open" : ""}><summary>تفاصيل الجداول</summary>${rep.map(x => `<div>${esc(x.t)}: ${x.ok} من ${x.all}${x.err ? " ⚠ " + esc(x.err) : ""}</div>`).join("")}</details>`;
  }

  function open(sb) {
    const m = document.createElement("div"); m.className = "bkm";
    m.innerHTML = `<div class="bkc"><div class="bkh"><b>📦 النسخ الاحتياطي</b><button class="bkx" aria-label="إغلاق">✕</button></div>
      <p>ينزّل كل بيانات المنصة (الطلاب، الفصول، الشروحات، الاختبارات، النتائج، التقدّم) في ملف واحد على جهازك.</p>
      <p class="small">آخر نسخة من هذا الجهاز: <b id="bklast">${fmt(lastAt())}</b></p>
      <button class="btn primary bkgo" id="bkgo">⬇ نزّل نسخة احتياطية الآن</button>
      <div id="bkst" class="bkst"></div>
      <details class="bkr"><summary>↩ استرجاع من نسخة سابقة</summary><p class="small">استعمله فقط إذا ضاعت بيانات. اختر ملف النسخة (imtiyaz-backup-….json):</p><input type="file" id="bkf" accept=".json,application/json"></details></div>`;
    document.body.appendChild(m);
    m.onclick = e => { if (e.target === m || e.target.closest(".bkx")) m.remove() };
    m.querySelector("#bkgo").onclick = () => backup(sb, m).catch(e => { m.querySelector("#bkst").textContent = "⚠ تعذّر: " + (e.message || e); m.querySelector("#bkgo").disabled = false });
    m.querySelector("#bkf").onchange = e => { const f = e.target.files[0]; if (f) restore(sb, m, f).catch(x => { m.querySelector("#bkst").textContent = "⚠ تعذّر: " + (x.message || x) }) };
  }
  window.IMZ_BACKUP = { open, due, lastAt, fmt, TABLES };
})();
