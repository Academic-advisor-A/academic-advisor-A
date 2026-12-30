/* =========================================================
   منصة المرشد الأكاديمي (SVU) - Service Worker فائق السرعة v3.0
   دعم شبكات 3G الضعيفة + التصفح أوفلاين بدون تعطيل الصور والمؤثرات
   ========================================================= */

const CACHE_NAME = "svu-advisor-v3-0-0";
const CDN_CACHE_NAME = "svu-cdn-v3-0-0";
const NAVIGATION_TIMEOUT_MS = 3500;

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./auth.html",
  "./profile.html",
  "./download.html",
  "./order-request.html",
  "./student-dashboard.html",
  "./track.html",
  "./admin.html",
  "./manifest.json",
  "./admin-manifest.json",
  "./assets/icon/icon-192.png",
  "./assets/css/style.css",
  "./assets/css/svu-effects.css",
  "./assets/js/data.js",
  "./assets/js/svu-effects.js",
  "./assets/js/app.js",
  "./assets/js/svu-tools.js",
  "./assets/js/svu-student-pro.js",
  "./assets/js/admin.js",
  "./assets/js/svu-admin-pro.js",
  "./assets/js/svu-admin-v3.js",
];

// المكتبات الثابتة لتسريع الفتح على 3G والعمل أوفلاين بالكامل
const CDN_PRECACHE_URLS = [
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.rtl.min.css",
  "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js",
];

function isCacheableCdn(url) {
  if (
    url.hostname === "cdn.jsdelivr.net" ||
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com"
  ) {
    return true;
  }
  if (
    url.hostname === "www.gstatic.com" &&
    url.pathname.startsWith("/firebasejs/")
  ) {
    return true;
  }
  return false;
}

function fetchWithTimeout(request, timeoutMs, initOptions) {
  return new Promise(function (resolve, reject) {
    let settled = false;
    const timer = setTimeout(function () {
      if (!settled) {
        settled = true;
        reject(new Error("3G_TIMEOUT"));
      }
    }, timeoutMs);

    fetch(request, initOptions)
      .then(function (response) {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(response);
        }
      })
      .catch(function (err) {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(err);
        }
      });
  });
}

// 1. التثبيت: تخزين App Shell ومكتبات الواجهة والخطوط للعمل الفوري على 3G وأوفلاين
self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    Promise.all([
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
      caches.open(CDN_CACHE_NAME).then(function (cache) {
        return Promise.allSettled(
          CDN_PRECACHE_URLS.map(function (url) {
            return fetch(url, { mode: "cors" })
              .then(function (response) {
                if (response && response.ok) {
                  return cache.put(url, response.clone());
                }
              })
              .catch(function () {});
          }),
        );
      }),
    ]),
  );
});

// 2. التفعيل: مسح أي كاش قديم والسيطرة الفورية على كل الصفحات
self.addEventListener("activate", function (event) {
  const validCaches = [CACHE_NAME, CDN_CACHE_NAME];
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (key) {
            if (!validCaches.includes(key)) {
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

// السماح للتطبيق بطلب التفعيل الفوري عند توفر تحديث
self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// 3. استراتيجية ذكية للشبكات الضعيفة (3G) والأوفلاين:
//    - صفحات HTML: Network-First مع مهلة 3.5 ثانية وتحديث بالخلفية
//    - CSS / JS / صور / مكتبات CDN: Stale-While-Revalidate (فتح فوري + تحديث صامت)
self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // استثناء ملفات APK
  if (url.pathname.toLowerCase().endsWith(".apk")) {
    return;
  }

  // أ) مكتبات وخطوط CDN الموثوقة (Cache-First مع تحديث صامت)
  if (url.origin !== self.location.origin) {
    if (!isCacheableCdn(url)) return;

    event.respondWith(
      caches.open(CDN_CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          const networkPromise = fetch(req)
            .then(function (networkRes) {
              if (
                networkRes &&
                (networkRes.ok || networkRes.type === "opaque")
              ) {
                cache.put(req, networkRes.clone());
              }
              return networkRes;
            })
            .catch(function () {
              return cached;
            });

          return cached || networkPromise;
        });
      }),
    );
    return;
  }

  // ب) تنقّل الصفحات (HTML): الشبكة أولاً مع مهلة 3.5 ثانية حتى لا يتجمّد على 3G
  const isNavigation =
    req.mode === "navigate" ||
    (req.headers.get("accept") || "").includes("text/html");

  if (isNavigation) {
    event.respondWith(
      caches.open(CACHE_NAME).then(function (cache) {
        const bgFetch = fetch(req, { cache: "no-cache" })
          .then(function (res) {
            if (res && res.ok && res.type === "basic") {
              cache.put(req, res.clone());
            }
            return res;
          })
          .catch(function () {
            return null;
          });

        return fetchWithTimeout(req, NAVIGATION_TIMEOUT_MS, {
          cache: "no-cache",
        })
          .then(function (networkRes) {
            if (networkRes && networkRes.ok && networkRes.type === "basic") {
              cache.put(req, networkRes.clone());
            }
            return networkRes;
          })
          .catch(function () {
            event.waitUntil(bgFetch);
            return cache
              .match(req)
              .then(function (hit) {
                return hit || cache.match(req, { ignoreSearch: true });
              })
              .then(function (fallback) {
                if (fallback) return fallback;
                const targetPage = url.pathname.includes("admin")
                  ? "./admin.html"
                  : url.pathname.includes("track")
                    ? "./track.html"
                    : "./index.html";
                return cache.match(targetPage);
              })
              .then(function (finalRes) {
                return (
                  finalRes ||
                  new Response("لا يتوفر اتصال بالإنترنت حالياً.", {
                    status: 503,
                    statusText: "Offline",
                    headers: { "Content-Type": "text/plain; charset=utf-8" },
                  })
                );
              });
          });
      }),
    );
    return;
  }

  // ج) ملفات CSS / JS / الصور / الأيقونات: عرض فوري من الكاش + تحديث صامت بالخلفية
  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(req).then(function (cached) {
        const networkUpdate = fetch(req, { cache: "no-cache" })
          .then(function (networkRes) {
            if (networkRes && networkRes.ok && networkRes.type === "basic") {
              cache.put(req, networkRes.clone());
            }
            return networkRes;
          })
          .catch(function () {
            return null;
          });

        if (cached) {
          event.waitUntil(networkUpdate);
          return cached;
        }

        return networkUpdate.then(function (res) {
          if (res) return res;
          return cache.match(req, { ignoreSearch: true }).then(function (alt) {
            return (
              alt ||
              new Response("", {
                status: 503,
                statusText: "Offline",
              })
            );
          });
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