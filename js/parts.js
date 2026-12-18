/* ============================================================
   فقرات السؤال (a. b. c. …): يفصل نص السؤال وحلّه إلى فقرات
   لكي يكون لكل فقرة مساحة حل وحل خاص بها.
   IMZ_PARTS.of(q) → { stem, pre, parts:[{L, h, s}], short } أو null
   ============================================================ */
(function () {
  "use strict";
  const FIG = /<span class="gq"[^>]*><\/span>|<svg[\s\S]*?<\/svg>|<div class="xfig">[\s\S]*?<\/svg>\s*<\/div>|<span class="vgrid"[^>]*><\/span>/g;
  /* نُخفي ما داخل المعادلات والوسوم حتى لا تُقرأ حروفها كفقرات */
  function mask(s) {
    return s.replace(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g, m => "\u0001".repeat(m.length))
      .replace(/<(?!br)[^>]*>/g, m => "\u0002".repeat(m.length));
  }
  const CACHE = new WeakMap();
  function cleanPart(h) {
    return h.replace(/^(\s|&nbsp;|<br\s*\/?>)+/, "").replace(/(\s|&nbsp;|<br\s*\/?>)+$/, "").trim();
  }
  function of(q) {
    if (!q || !q.q || !q.s || !q.s.length) return null;
    if (CACHE.has(q)) return CACHE.get(q);
    CACHE.set(q, null);
    const src = q.q, M = mask(src), cut = [];
    let from = 0;
    for (const L of "abcdef") {
      const re = new RegExp("(^|\\s|&nbsp;|<br>|<br/>|>|\u0002)" + L + "\\.(?=\\s|&nbsp;|\u0001|\u0002|<)", "g");
      re.lastIndex = from; const m = re.exec(M);
      if (!m) break;
      const at = m.index + m[1].length; cut.push([L, at]); from = at + 2;
    }
    if (cut.length < 2) return null;
    /* الحل: خطوات تبدأ بـ @a. @b. … بنفس العدد والترتيب */
    const idx = [];
    q.s.forEach((t, i) => { const m = /^@([a-f])\.(.*)$/.exec(t); if (m) idx.push([m[1], i, m[2].trim()]) });
    if (idx.length !== cut.length || idx.some((x, k) => x[0] !== cut[k][0])) return null;
    let stem = src.slice(0, cut[0][1]);
    const parts = cut.map(([L, at], k) => {
      let h = src.slice(at + 2, k + 1 < cut.length ? cut[k + 1][1] : src.length);
      /* شكل في آخر السؤال يخصّ السؤال كله (يُنقل للنص المشترك)، أما شكل هو نفسه الفقرة فيبقى معها */
      if (k === cut.length - 1 && cut.length > 1) { const tail = h.match(new RegExp("((?:\\s|&nbsp;|<br\\s*/?>)*(?:" + FIG.source + "))+\\s*$"));
        if (tail && cleanPart(h.slice(0, tail.index)).replace(/<[^>]+>/g, "").trim()) { stem += tail[0].replace(/^(\s|&nbsp;|<br\s*\/?>)+/, ""); h = h.slice(0, tail.index) } }
      const [, i0, rest] = idx[k], i1 = k + 1 < idx.length ? idx[k + 1][1] : q.s.length;
      const s = (rest ? ["@" + rest] : []).concat(q.s.slice(i0 + 1, i1));
      return { L, h: cleanPart(h), s };
    });
    const pre = q.s.slice(0, idx[0][1]);
    const short = parts.every(p => p.s.filter(t => !/^%HR/.test(t)).length <= 4 && mask(p.h).length <= 140);
    const r = { stem: cleanPart(stem), pre, parts, short };
    CACHE.set(q, r); return r;
  }
  window.IMZ_PARTS = { of };
})();
