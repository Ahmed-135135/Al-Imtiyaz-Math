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

  let app = null, auth = null, db = null;
  if (hasFB) {
    app = FB.initializeApp(C.firebase);
    auth = FB.getAuth(app);
    try { db = FB.initializeFirestore(app, { localCache: FB.persistentLocalCache() }) }
    catch (e) { db = FB.initializeFirestore(app, {}) }
  }

  const B = {
    mode: hasFB ? "firebase" : "demo",
    student: null, // {uid, name, code}
    LS, norm, codeEmail, codePass,

    /* استعادة جلسة سابقة عند فتح التطبيق */
    restore() {
      if (!hasFB) {
        const s = LS.get("imz_session", null);
        if (s) B.student = s;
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

    async login(code) {
      code = norm(code);
      if (!code) throw new Error("empty");
      if (!hasFB) {
        const s = (C.demoStudents || []).find(x => norm(x.code) === code);
        if (!s) throw new Error("badcode");
        B.student = { uid: "demo-" + code, name: s.name, code };
        LS.set("imz_session", B.student);
        return B.student;
      }
      try { await FB.signInWithEmailAndPassword(auth, codeEmail(code), codePass(code)) }
      catch (e) {
        if (/network/i.test(e.code || e.message)) throw new Error("network");
        throw new Error("badcode");
      }
      try { return await B._loadProfile(auth.currentUser.uid) }
      catch (e) { await FB.signOut(auth); throw e }
    },

    async logout() {
      LS.del("imz_session");
      B.student = null;
      if (hasFB) { try { await FB.signOut(auth) } catch (e) {} }
    },

    /* التقدم: يُحفظ محلياً دائماً ويُزامَن مع السحابة */
    localKey() { return "imz_progress_" + (B.student ? B.student.uid : "x") },
    loadLocal() { return LS.get(B.localKey(), null) },
    saveLocal(P) { LS.set(B.localKey(), P) },
    async loadRemote() {
      if (!hasFB || !B.student) return null;
      try { const s = await FB.getDoc(FB.doc(db, "progress", B.student.uid)); return s.exists() ? JSON.parse(s.data().json || "null") : null }
      catch (e) { return null }
    },
    async saveRemote(P, summary) {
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
  window.IMTIYAZ_BACKEND = B;
})();
