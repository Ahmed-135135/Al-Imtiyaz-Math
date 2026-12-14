/* عامل الخدمة: يجعل المنصة تعمل بدون إنترنت.
   عند كل تحديث للكود يتغيّر رقم الإصدار فيصل التحديث للطلاب تلقائياً. */
const VERSION = "imtiyaz-v237";
const CORE = ["./", "css/app.css", "css/classic.css", "css/imz.css", "privacy.html", "js/emoji.js", "icons/m/pause.webp", "icons/m/edit.webp", "icons/m/key.webp", "icons/m/student.webp", "icons/m/requests.webp", "icons/m/hello.webp", "icons/m/send.webp", "icons/m/smart.webp", "icons/m/whatsapp.webp", "icons/m/accepted.webp", "icons/m/ideal.webp", "icons/m/finals.webp", "icons/m/print.webp", "icons/m/report.webp", "icons/m/palette.webp", "css/pastel.css", "icons/p/u4.webp", "icons/p/u5.webp", "icons/p/u6.webp", "icons/p/u7.webp", "icons/p/u8.webp", "icons/p/fin.webp", "icons/u/u4.webp", "icons/u/u5.webp", "icons/u/u6.webp", "icons/u/u7.webp", "icons/u/u8.webp", "icons/u/fin.webp", "icons/u/cap.webp", "data/unit4.js", "data/unit5.js", "data/unit6.js", "data/unit7.js", "data/unit8.js", "data/finals.js", "data/sem1.js", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/smart.webp", "icons/teacher.webp", "icons/students.webp", "icons/e/home.webp", "icons/e/logout.webp", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "js/app.js", "js/backend.js", "js/config.js", "js/graph.js", "js/ibp.js", "js/vecgrid.js", "js/printtest.js", "js/videos.js", "manifest.webmanifest", "vendor/firebase.bundle.js", "vendor/supabase.js", "vendor/fonts/aref-ruqaa-arabic-400-normal.woff2", "vendor/fonts/aref-ruqaa-arabic-700-normal.woff2", "vendor/fonts/cairo-arabic-400-normal.woff2", "vendor/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2", "vendor/fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2", "vendor/fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2", "vendor/fonts/noto-naskh-arabic-arabic-400-normal.woff2", "vendor/fonts/noto-naskh-arabic-arabic-700-normal.woff2", "vendor/fonts/noto-naskh-arabic-latin-400-normal.woff2", "vendor/fonts/noto-naskh-arabic-latin-700-normal.woff2", "vendor/fonts/cairo-arabic-700-normal.woff2", "vendor/fonts/cairo-arabic-800-normal.woff2", "vendor/fonts/cairo-arabic-900-normal.woff2", "vendor/fonts/cairo-latin-400-normal.woff2", "vendor/fonts/cairo-latin-700-normal.woff2", "vendor/fonts/cairo-latin-800-normal.woff2", "vendor/fonts/cairo-latin-900-normal.woff2", "vendor/fonts/kalam-latin-400-normal.woff2", "vendor/fonts/kalam-latin-700-normal.woff2", "vendor/katex/auto-render.min.js", "vendor/katex/fonts/KaTeX_AMS-Regular.woff2", "vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2", "vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2", "vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2", "vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2", "vendor/katex/fonts/KaTeX_Main-Bold.woff2", "vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2", "vendor/katex/fonts/KaTeX_Main-Italic.woff2", "vendor/katex/fonts/KaTeX_Main-Regular.woff2", "vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2", "vendor/katex/fonts/KaTeX_Math-Italic.woff2", "vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2", "vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2", "vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2", "vendor/katex/fonts/KaTeX_Script-Regular.woff2", "vendor/katex/fonts/KaTeX_Size1-Regular.woff2", "vendor/katex/fonts/KaTeX_Size2-Regular.woff2", "vendor/katex/fonts/KaTeX_Size3-Regular.woff2", "vendor/katex/fonts/KaTeX_Size4-Regular.woff2", "vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2", "vendor/katex/katex.min.css", "vendor/katex/katex.min.js"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting() });
/* نفس الموقع: من الذاكرة فوراً مع تحديث في الخلفية (ملفات الفيديو والإعدادات تتحدّث عند الفتح التالي).
   المواقع الخارجية (Firebase ويوتيوب) تمرّ مباشرة. */
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()); return res }).catch(() => hit);
    return hit || net;
  }));
});
