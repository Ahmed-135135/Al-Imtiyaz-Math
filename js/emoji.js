/* أيقونات المنصة بدل الإيموجي القديمة — تعمل تلقائياً على كل ما يُعرض في الصفحة (حتى ما يُضاف لاحقاً).
   لا تمسّ: رسائل الواتساب، والنسخ، ونوافذ التأكيد، وحقول الكتابة، والمعادلات. */
(function () {
  "use strict";
  const M = "icons/m/", E = "icons/e/", U = "icons/u/";
  /* إيموجي ← صورة (أو دالة تختار الصورة حسب الكلام الذي بعدها) */
  const after = (txt, re) => re.test(txt.slice(0, 40));
  const MAP = {
    "🔒": E + "lock.webp", "🔐": E + "lock.webp", "🔓": E + "unlock.webp", /* v274: القفلان الجديدان */
    "⏸": M + "pause.webp",
    "✏": M + "edit.webp", "✎": M + "edit.webp",
    "🔑": M + "key.webp",
    "🎓": t => after(t, /نهائي|نهاية|اختبار|الاختبارات|سنوات|السنوات|الأعوام/) ? M + "finals.webp" : M + "student.webp",
    "📋": M + "requests.webp",
    "📥": M + "requests.webp",
    "📲": t => after(t, /أرسل|ارسل|واتس|تقرير|إبلاغ/) ? M + "whatsapp.webp" : null,
    "👋": M + "hello.webp",
    "📤": M + "send.webp",
    "✍": M + "smart.webp",
    "🟢": t => after(t, /واتس|إبلاغ|ابلاغ|تقرير|أرسل|ارسل|ولي|رسالة|النتيجة/) ? M + "whatsapp.webp" : null,
    "✅": M + "accepted.webp",
    "📝": t => after(t, /اختبار|الاختبارات|اختباراتي/) ? U + "fin.webp" : M + "ideal.webp",
    "🖨": M + "print.webp",
    "📊": M + "report.webp",
    "🎨": M + "palette.webp",
    /* أيقونات المنصة السابقة */
    "🏠": E + "home.webp", "📖": E + "explain.webp", "📚": E + "explain.webp",
    "👁": E + "eye.webp", "👀": E + "eye.webp", "🙈": E + "eyeoff.webp",
    "🚪": E + "logout.webp", "🎁": E + "gift.webp", "📈": E + "ideas.webp",
    "🏫": "icons/smart.webp", "👥": "icons/students.webp"
  };
  const KEYS = Object.keys(MAP);
  const RE = new RegExp("(" + KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\uFE0F?", "g");
  const TEST = new RegExp(RE.source);
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|TITLE|NOSCRIPT|CODE|PRE|MATH-FIELD|svg|text|tspan)$/i;
  function skipEl(el) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (SKIP.test(e.tagName) || e.isContentEditable || (e.classList && (e.classList.contains("katex") || e.classList.contains("noemo")))) return true;
    }
    return false;
  }
  function fix(node) {
    const t = node.nodeValue; if (!t || !TEST.test(t) || skipEl(node.parentElement)) return;
    const frag = document.createDocumentFragment(); let last = 0, changed = false; RE.lastIndex = 0; let m;
    while ((m = RE.exec(t))) {
      const v = MAP[m[1]]; let rest = t.slice(m.index + m[0].length).replace(/^\s+/, "");
      if (typeof v === "function" && rest.length < 3) { const pe = node.parentElement, gp = pe && pe.parentElement; rest = ((gp || pe || {}).textContent || "").replace(/^[^\u0600-\u06FF]+/, "") }
      const src = typeof v === "function" ? v(rest) : v;
      if (!src) continue;
      if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
      const im = document.createElement("img"); im.className = "emo"; im.src = src; im.alt = m[1]; im.setAttribute("aria-hidden", "true"); im.draggable = false;
      frag.appendChild(im); last = m.index + m[0].length; changed = true;
    }
    if (!changed) return;
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) return fix(root);
    if (root.nodeType !== 1 || skipEl(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => TEST.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(fix);
  }
  let Q = new Set(), sched = false;
  const flush = () => { sched = false; const L = [...Q]; Q.clear(); L.forEach(n => { if (n.isConnected) scan(n) }) };
  const obs = new MutationObserver(ms => { ms.forEach(m => { if (m.type === "characterData") Q.add(m.target); else m.addedNodes.forEach(n => Q.add(n)) }); if (!sched) { sched = true; requestAnimationFrame(flush) } });
  const start = () => { scan(document.body); obs.observe(document.body, { childList: true, subtree: true, characterData: true }) };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  window.IMZ_EMOJI = { scan };
})();
