/* وحدات مخفية من المنهج — تبقى ملفاتها محفوظة، ولإعادتها احذف رقمها من القائمة */
(function () {
  var HIDE = [8];
  var C = window.IMTIYAZ_CONFIG; if (C && C.units) C.units = C.units.filter(function (u) { return HIDE.indexOf(+u.u) < 0 });
  /* أسئلة الوحدات المخفية داخل الاختبارات السابقة لا تظهر (يبقى ترقيم الاختبار الأصلي) */
  window.IMZ_HIDE = HIDE;
  window.IMZ_CLEAN = function (U) {
    if (!U || HIDE.indexOf(+U.u) >= 0) return null;
    if (U.exams && U.exams.q) U.exams.q = U.exams.q.filter(function (q) { var m = /^(\d+)\./.exec(String(q.l || "")); return !m || HIDE.indexOf(+m[1]) < 0 });
    return U;
  };
})();
