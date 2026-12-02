const CACHE_NAME = "svu-advisor-pwa-v4";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./auth.html",
  "./order-request.html",
  "./student-dashboard.html",
  "./admin.html",
  "./manifest.json",
  "./assets/css/style.css",
  "./assets/js/data.js",
  "./assets/js/app.js",
  "./assets/js/admin.js",
  "./assets/icon/icon-192.png",
  "./assets/icon/icon-512.png",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(STATIC_ASSETS);
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) {
            return k !== CACHE_NAME;
          })
          .map(function (k) {
            return caches.delete(k);
          }),
      );
    }),
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  const url = event.request.url;

  // لا تتدخل نهائياً في طلبات Firebase أو غير الـ GET
  if (
    event.request.method !== "GET" ||
    url.includes("firestore.googleapis.com") ||
    url.includes("firebase") ||
    url.includes("gstatic.com")
  ) {
    return;
  }

  // استراتيجية Network-First: يجلب الأحدث من الإنترنت، وإذا انقطع يعرض النسخة المحفوظة
  event.respondWith(
    fetch(event.request)
      .then(function (networkRes) {
        if (networkRes && networkRes.status === 200) {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return networkRes;
      })
      .catch(function () {
        return caches.match(event.request);
      }),
  );
});
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(clients.openWindow("./student-dashboard.html"));
});
