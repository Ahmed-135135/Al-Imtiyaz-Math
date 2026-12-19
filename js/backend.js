/* طبقة الاتصال: Firebase عند توفر الإعدادات، وإلا «وضع التجربة» المحلي */
(function () {
  const C = window.IMTIYAZ_CONFIG;
  const hasFB = !!(C.firebase && C.firebase.apiKey && C.firebase.projectId && window.FB);
  const EMAIL_DOMAIN = "students.imtiyaz.app";
  const norm = c => String(c || "").trim().toUpperCase().replace(/\s+/g, "");
  const codeEmail = c => norm(c).toLowerCase() + "@" + EMAIL_DOMAIN;
  const codePass = c => norm(c) + "#imtiyaz";
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} },
    del(k) { try { localStorage.removeItem(k) } catch (e) {} }
  };

  /* Supabase: حفظ نتائج الطلاب في الجدول student_responses */
  const SBC = C.supabase || {};
  const hasSB = !!(SBC.url && SBC.key && window.supabase && window.supabase.createClient);
  let sb = null;
  if (hasSB) { try { sb = window.supabase.createClient(SBC.url, SBC.key, { auth: { persistSession: false, autoRefreshToken: false } }) } catch (e) { sb = null } }
  const TABLE = SBC.table || "student_responses";
  /* مع Supabase: لا دخول إلا بعد موافقة المعلم — رموز التجربة تعمل فقط إذا أضفت allowDemo: true في config.js */
  const roster = () => (C.students || []).concat(!hasSB || C.allowDemo === true ? (C.demoStudents || []) : []);

  let app = null, auth = null, db = null;
  if (hasFB) {
    app = FB.initializeApp(C.firebase);
    auth = FB.getAuth(app);
    try { db = FB.initializeFirestore(app, { localCache: FB.persistentLocalCache() }) }
    catch (e) { db = FB.initializeFirestore(app, {}) }
  }

  const B = {
    mode: hasFB ? "firebase" : sb ? "supabase" : "demo",
    sb, hasSB: !!sb,
    student: null, // {uid, name, code}
    LS, norm, codeEmail, codePass,

    /* استعادة جلسة سابقة عند فتح التطبيق */
    restore() {
      if (!hasFB) {
        let s = LS.get("imz_session", null);
        if (!s) try { s = JSON.parse(sessionStorage.getItem("imz_session") || "null") } catch (e) { s = null } /* «تذكرني» غير مفعّلة */
        if (s) { B.student = s; setTimeout(() => B.flush(), 1500); if (s.reg) setTimeout(() => B.checkStatus(), 2500) }
        return Promise.resolve(B.student);
      }
      return new Promise(res => {
        const off = FB.onAuthStateChanged(auth, async u => {
          off();
          if (!u) return res(null);
          const cached = LS.get("imz_session", null);
          if (cached && cached.uid === u.uid) { B.student = cached; res(B.student); B._refreshProfile(u.uid); return }
          try { await B._loadProfile(u.uid); res(B.student) } catch (e) { res(null) }
        });
      });
    },

    async _loadProfile(uid) {
      const snap = await FB.getDoc(FB.doc(db, "students", uid));
      if (!snap.exists()) throw new Error("noprofile");
      const d = snap.data();
      if (d.active === false) throw new Error("inactive");
      B.student = { uid, name: d.name || "طالب", code: d.code || "" };
      LS.set("imz_session", B.student);
      return B.student;
    },
    async _refreshProfile(uid) {
      try { await B._loadProfile(uid) } catch (e) {
        if (e.message === "inactive" || e.message === "noprofile") { await B.logout(); location.reload() }
      }
    },

    /* ---------- تسجيل الطالب برقم الجوال + موافقة المعلم ---------- */
    normPhone(p) {
      let d = String(p || "").replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[۰-۹]/g, c => "۰۱۲۳۴۵۶۷۸۹".indexOf(c)).replace(/[^\d]/g, "");
      d = d.replace(/^00/, "").replace(/^0+/, "");
      const cc = String(C.phoneCC || "974");
      if (d && d.length <= 9 && !d.startsWith(cc)) d = cc + d;
      return d;
    },
    async register(name, phone, parent, pin) {
      if (!sb) throw new Error("offline");
      const { data, error } = await sb.rpc("student_register", { p_name: String(name || "").trim(), p_phone: B.normPhone(phone), p_parent: B.normPhone(parent), p_pin: String(pin || "") });
      if (error) throw new Error(/fetch|network/i.test(error.message || "") ? "offline" : "server");
      if (!data || !data.ok) throw new Error((data && data.err) || "server");
      LS.set("imz_reg", { phone: B.normPhone(phone), name: String(name).trim(), t: Date.now() });
      return data;
    },
    async phoneLogin(phone, pin, remember) {
      if (!sb) throw new Error("offline");
      const { data, error } = await sb.rpc("student_login", { p_phone: B.normPhone(phone), p_pin: String(pin || "") });
      if (error) throw new Error(/fetch|network/i.test(error.message || "") ? "offline" : "server");
      const st = data && data.status;
      if (st !== "approved") throw new Error(st || "server");
      B.student = { uid: data.code, code: data.code, name: data.name, reg: 1 }; if (data.kind === "guest") B.student.guest = 1;
      if (remember === false) { try { sessionStorage.setItem("imz_session", JSON.stringify(B.student)) } catch (e) {} LS.del("imz_session") } else LS.set("imz_session", B.student);
      LS.del("imz_reg");
      setTimeout(() => B.flush(), 1500);
      return B.student;
    },
    /* نسيت الرمز السري: يصل طلب للمعلم في تبويب «الطلاب» */
    async forgotPin(phone) {
      if (!sb) throw new Error("offline");
      const { error } = await sb.rpc("student_forgot", { p_phone: B.normPhone(phone) });
      if (error) throw new Error(/fetch|network/i.test(error.message || "") ? "offline" : "server");
      return true;
    },
    /* عدّاد الطلاب والزوار (زيارة واحدة لكل جهاز في اليوم) */
    async publicStats() {
      if (!sb) return null;
      try {
        const d = new Date().toDateString();
        if (LS.get("imz_visit", "") !== d) { LS.set("imz_visit", d); sb.rpc("count_visit").then(() => {}, () => {}) }
        const { data, error } = await sb.rpc("public_stats"); return error ? null : data;
      } catch (e) { return null }
    },
    /* إذا أوقف المعلم الطالب يخرج من المنصة عند الفتح التالي */
    async checkStatus() {
      if (!sb || !B.student || !B.student.reg) return;
      try { const { data, error } = await sb.rpc("student_status", { p_code: B.student.code });
        if (!error && data && data !== "approved") { await B.logout(); LS.set("imz_kicked", data); location.reload(); return } } catch (e) {}
      /* صفة الطالب (طالب/هدية/ضيف) يغيّرها المعلم في أي وقت: نحدّثها عند فتح المنصة */
      try { const { data, error } = await sb.rpc("student_kind", { p_code: B.student.code });
        if (!error && data && data.kind) { const g = data.kind === "guest" ? 1 : 0; if (!!B.student.guest !== !!g) { if (g) B.student.guest = 1; else delete B.student.guest;
          if (LS.get("imz_session", null)) LS.set("imz_session", B.student); else try { sessionStorage.setItem("imz_session", JSON.stringify(B.student)) } catch (e) {}
          location.reload() } } } catch (e) {}
    },

    async login(code) {
      code = norm(code);
      if (!code) throw new Error("empty");
      if (!hasFB) {
        const s = roster().find(x => norm(x.code) === code);
        if (!s) throw new Error("badcode");
        B.student = { uid: "demo-" + code, name: s.name, code, grade: s.grade || "" };
        LS.set("imz_session", B.student);
        setTimeout(() => B.flush(), 1500);
        return B.student;
      }
      try { await FB.signInWithEmailAndPassword(auth, codeEmail(code), codePass(code)) }
      catch (e) {
        if (/network/i.test(e.code || e.message)) throw new Error("network");
        throw new Error("badcode");
      }
      try { const st = await B._loadProfile(auth.currentUser.uid); setTimeout(() => B.flush(), 1500); return st }
      catch (e) { await FB.signOut(auth); throw e }
    },

    /* الضيف: يطلب الدخول باسمه فقط، والجهاز يحتفظ بمفتاح سري، ويدخل بعد موافقة المعلم */
    async guestRequest(name) {
      if (!sb) throw new Error("offline");
      const a = new Uint8Array(18); (window.crypto || window.msCrypto).getRandomValues(a);
      const key = Array.from(a, x => x.toString(16).padStart(2, "0")).join("");
      const { data, error } = await sb.rpc("guest_request", { p_name: String(name || "").trim(), p_key: key });
      if (error) throw new Error(/fetch|network/i.test(error.message || "") ? "offline" : "server");
      if (!data || !data.ok) throw new Error((data && data.err) || "server");
      const g = { code: data.code, key, name: String(name).trim(), t: Date.now() }; LS.set("imz_guest", g); return g;
    },
    async guestLogin() {
      const g = LS.get("imz_guest", null); if (!g) throw new Error("none"); if (!sb) throw new Error("offline");
      const { data, error } = await sb.rpc("guest_login", { p_code: g.code, p_key: g.key });
      if (error) throw new Error(/fetch|network/i.test(error.message || "") ? "offline" : "server");
      const st = data && data.status;
      if (st === "none" || st === "rejected") LS.del("imz_guest");
      if (st !== "approved") throw new Error(st || "server");
      B.student = { uid: data.code, code: data.code, name: data.name, reg: 1, guest: 1 };
      LS.set("imz_session", B.student); setTimeout(() => B.flush(), 1500);
      return B.student;
    },
    async logout() {
      LS.del("imz_session"); try { sessionStorage.removeItem("imz_session") } catch (e) {}
      B.student = null;
      if (hasFB) { try { await FB.signOut(auth) } catch (e) {} }
    },

    /* التقدم: يُحفظ محلياً دائماً ويُزامَن مع السحابة */
    localKey() { return "imz_progress_" + (B.student ? B.student.uid : "x") },
    loadLocal() { return B.student && B.student.viewAs ? null : LS.get(B.localKey(), null) },
    saveLocal(P) { if (B.student && B.student.viewAs) return; LS.set(B.localKey(), P) },
    /* ---------- «ادخل كأنك الطالب»: المعلم يرى المنصة كما يراها طالب معيّن — للعرض فقط ---------- */
    async viewAs(code) {
      if (!await B.teacherMode()) return false;
      const t = B.teacherClient(); if (!t) return false;
      const { data: st } = await t.from("students").select("code,name,kind,status,avatar").eq("code", code).maybeSingle();
      if (!st) return false;
      let prog = null; try { const r = await t.from("student_progress").select("json,updated_at").eq("code", code).maybeSingle(); if (r.data) { prog = r.data.json; B.vasAt = r.data.updated_at } } catch (e) {}
      B.student = { uid: "as:" + code, code, name: st.name || "طالب", reg: 1, guest: st.kind === "guest" ? 1 : 0, viewAs: 1, avatar: st.avatar || null };
      B.vasProg = prog || null; return true;
    },
    /* وضع المعلم: يتصفح كل المحتوى بجلسة المعلم، ولا تُرسل نتائجه ولا يُغيّر جلسة أي طالب على الجهاز */
    async teacherMode() {
      if (!window.supabase || !SBC.url || !SBC.key) return false;
      try {
        const t = window.supabase.createClient(SBC.url, SBC.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "imz-teacher-auth" } });
        const { data } = await t.auth.getSession(); if (!data || !data.session) return false;
        const r = await t.rpc("is_teacher"); if (!r.data) return false;
        B.student = { uid: "teacher", code: "", name: C.teacher || "المعلم", teacher: 1 }; return true;
      } catch (e) { return false }
    },
    async loadRemote() {
      if (B.student && B.student.viewAs) return B.vasProg || null;
      if (B.student && B.student.browse) return null; /* v273: تصفّح بلا حساب — لا شيء على الخادم */
      if (!hasFB && sb && B.student && B.student.code && !B.student.teacher) { try { const { data, error } = await sb.rpc("get_progress", { p_code: B.student.code }); return error ? null : data || null } catch (e) { return null } }
      if (!hasFB || !B.student || B.student.teacher) return null;
      try { const s = await FB.getDoc(FB.doc(db, "progress", B.student.uid)); return s.exists() ? JSON.parse(s.data().json || "null") : null }
      catch (e) { return null }
    },
    async saveRemote(P, summary) {
      if (!B.student || B.student.viewAs || B.student.teacher || B.student.browse) return false;
      if (!hasFB && sb && B.student.code) { try { const { data, error } = await sb.rpc("save_progress", { p_code: B.student.code, p_json: P }); return !error && !!(data && data.ok) } catch (e) { return false } }
      if (!hasFB || !B.student) return false;
      try {
        await FB.setDoc(FB.doc(db, "progress", B.student.uid), {
          json: JSON.stringify(P), summary: summary || {}, name: B.student.name,
          updatedAt: FB.serverTimestamp()
        });
        return true;
      } catch (e) { return false }
    }
  };
  /* ---------- نتائج الطلاب إلى Supabase ----------
     كل نتيجة تُضاف أولاً إلى «صندوق صادر» محلي، ثم تُرسل؛ فإن لم يتوفر الإنترنت تُرسل لاحقاً تلقائياً. */
  const OUT = "imz_outbox";
  let flushing = false;
  B.submit = function (r) {
    if (!B.student || B.student.teacher || B.student.viewAs || B.student.browse) return;
    const row = {
      student_name: B.student.name || "طالب",
      grade: B.student.grade || C.grade || "",
      worksheet_title: String(r.title || "").slice(0, 300),
      score: Math.round(+r.score || 0),
      answers: Object.assign({ code: B.student.code || "", at: new Date().toISOString() }, r.answers || {})
    };
    const q = LS.get(OUT, []); q.push(row); LS.set(OUT, q.slice(-200));
    B.flush();
  };
  B.pending = () => LS.get(OUT, []).length;
  B.flush = async function () {
    if (!sb || flushing || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
    flushing = true;
    try {
      let q = LS.get(OUT, []);
      while (q.length) {
        const { error } = await sb.from(TABLE).insert(q[0]);
        if (error) { console.warn("Supabase insert:", error.message || error); break }
        q = LS.get(OUT, []); q.shift(); LS.set(OUT, q);
      }
    } catch (e) { console.warn("Supabase:", e && e.message) }
    flushing = false;
  };
  /* ---------- سجل المحاولات التفصيلي (لمتابعة المعلم وتقرير ولي الأمر) ----------
     كل إجابة تُسجَّل: الدرس، الفكرة، المستوى، نوع التصحيح (تلقائي/ذاتي)، صحيحة أم لا، التلميحات، الوقت. */
  const TOUT = "imz_tbox", ATT = SBC.attempts || "attempts";
  let tflushing = false;
  B.track = function (ev) {
    if (!B.student || B.student.teacher || B.student.viewAs || B.student.browse) return;
    const row = Object.assign({ code: B.student.code || "", name: B.student.name || "طالب", at: new Date().toISOString() }, ev);
    const q = LS.get(TOUT, []); q.push(row); LS.set(TOUT, q.slice(-3000));
    clearTimeout(B._tt); B._tt = setTimeout(() => B.flushTrack(), 1200);
  };
  B.flushTrack = async function () {
    if (!sb || tflushing || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
    tflushing = true;
    try {
      let q = LS.get(TOUT, []);
      while (q.length) {
        const batch = q.slice(0, 50).map(r => ({ code: r.code, name: r.name, created_at: r.at, lesson: r.lesson || null, idea: r.idea || null, lvl: r.lvl || null, qid: r.qid ? String(r.qid).slice(0, 120) : null,
          kind: r.kind || null, grading: r.grading || null, correct: r.correct == null ? null : !!r.correct, hints: r.hints || 0, saw_first: !!r.saw_first, secs: r.secs || 0, meta: r.meta || null }));
        const { error } = await sb.from(ATT).insert(batch);
        if (error) { console.warn("Supabase attempts:", error.message || error); break }
        q = LS.get(TOUT, []); q.splice(0, batch.length); LS.set(TOUT, q);
      }
    } catch (e) { console.warn("Supabase:", e && e.message) }
    tflushing = false;
  };
  const _flush = B.flush; B.flush = function () { B.flushTrack(); return _flush() };
  /* دخول المعلم عبر Supabase Auth (جلسة محفوظة منفصلة عن الطالب) */
  let tc = null;
  B.teacherClient = function () {
    if (!hasSB) return null;
    if (!tc) tc = window.supabase.createClient(SBC.url, SBC.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "imz-teacher-auth" } });
    return tc;
  };
  B.teacherLogin = async function (email, password) {
    const c = B.teacherClient(); if (!c) throw new Error("nosupabase");
    /* لوحة مفاتيح الجوال قد تضيف حرفاً كبيراً أو مسافة: نوحّد البريد ونحذف المسافات من طرفي كلمة المرور */
    const em = String(email || "").replace(/\s+/g, "").toLowerCase(), pw = String(password || "").replace(/^\s+|\s+$/g, "");
    const { data, error } = await c.auth.signInWithPassword({ email: em, password: pw });
    if (error) throw error; return data;
  };
  /* لوحة المعلم: آخر النتائج أولاً */
  B.fetchResponses = async function (limit) {
    if (!sb) throw new Error("nosupabase");
    const { data, error } = await sb.from(TABLE).select("*").order("created_at", { ascending: false }).limit(limit || 2000);
    if (error) throw error;
    return data || [];
  };
  if (typeof window !== "undefined") window.addEventListener("online", () => B.flush());
  /* في وضع «ادخل كأنك الطالب»: كل ما يكتب في القاعدة باسم الطالب ممنوع */
  if (sb) { const _rpc = sb.rpc.bind(sb), RO = /^(my_assignments|assign_result|my_class|student_status|student_kind|get_progress|public_stats|is_teacher)$/;
    sb.rpc = function (fn, args) { if (B.student && B.student.viewAs && !RO.test(fn)) { try { window.dispatchEvent(new CustomEvent("imz-viewonly")) } catch (e) {} return Promise.resolve({ data: null, error: { message: "viewonly" } }) } return _rpc(fn, args) } }

  window.IMTIYAZ_BACKEND = B;
})();
