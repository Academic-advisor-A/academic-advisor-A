/* =========================================================
   منصة المرشد الأكاديمي (SVU) - Service Worker ذكي (Network-First)
   ========================================================= */

const CACHE_NAME = "svu-advisor-smart-v3";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./auth.html",
  "./profile.html",
  "./download.html",
  "./order-request.html",
  "./student-dashboard.html",
  "./admin.html",
  "./manifest.json",
  "./admin-manifest.json",
  "./assets/css/style.css",
  "./assets/js/data.js",
  "./assets/js/app.js",
  "./assets/js/admin.js",
];

// 1. التثبيت: تخزين نسخة احتياطية آمنة بدون فشل إذا لم يُنشأ ملف بعد
self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.allSettled(
        PRECACHE_URLS.map(function (url) {
          return fetch(url, { cache: "no-cache" })
            .then(function (response) {
              if (response && response.ok) {
                return cache.put(url, response.clone());
              }
            })
            .catch(function () {});
        }),
      );
    }),
  );
});

// 2. التفعيل: مسح أي كاش قديم والسيطرة الفورية على كل الصفحات
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (key) {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
          }),
        );
      })
      .then(function () {
        return self.clients.claim();
      }),
  );
});

// 3. استراتيجية Network-First مع تجاوز كاش GitHub Pages دائماً
self.addEventListener("fetch", function (event) {
  const req = event.request;

  // السماح لطلبات POST/PUT والروابط الخارجية (Firebase / OneSignal / CDNs) بالمرور مباشرة
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // عدم التدخل بملفات OneSignal أو ملفات التطبيق القابلة للتحميل (.apk)
  if (
    url.pathname.includes("OneSignalSDK") ||
    url.pathname.toLowerCase().endsWith(".apk")
  ) {
    return;
  }

  event.respondWith(
    fetch(req.url, { cache: "no-cache" })
      .then(function (networkResponse) {
        if (
          networkResponse &&
          networkResponse.ok &&
          networkResponse.type === "basic"
        ) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return networkResponse;
      })
      .catch(function () {
        return caches
          .match(req)
          .then(function (cached) {
            return cached || caches.match(req, { ignoreSearch: true });
          })
          .then(function (fallback) {
            if (fallback) return fallback;
            if (req.mode === "navigate") {
              const targetPage = url.pathname.includes("admin")
                ? "./admin.html"
                : "./index.html";
              return caches.match(targetPage);
            }
            return new Response("لا يتوفر اتصال بالإنترنت حالياً.", {
              status: 503,
              statusText: "Offline",
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            });
          });
      }),
  );
});

// 4. عند الضغط على أي إشعار في شريط الموبايل -> فتح الصفحة المناسبة مباشرة
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) ||
    "./student-dashboard.html";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(function (clientList) {
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if ("focus" in client) {
            client.focus();
            if (
              "navigate" in client &&
              !client.url.includes(targetUrl.replace("./", ""))
            ) {
              return client.navigate(targetUrl);
            }
            return client;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      }),
  );
});
/* === نهاية ملف sw.js === */
