/* =========================================================
   منصة المرشد الأكاديمي (SVU) - منطق واجهة الطلاب (app.js)
   متوافق مع ستايل «الأصيل المبسط» والوضع الليلي
   ========================================================= */

let _svuCountdownInterval = null;
let _profEmailOtpState = null;
let _profEmailResendTimer = null;
const SVU_ORDER_DRAFT_KEY = "svu_order_draft_v1";
const SVU_CLIENT_APP_VERSION = "1.0"; // رقم الإصدار الحالي المدمج في هذه النسخة
const SVU_DISMISSED_UPDATE_KEY = "svu_dismissed_update_ver_v1";
const SVU_LOGIN_GUARD_KEY = "svu_login_guard_v1";
const SVU_OTP_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwNNDd_ewnc9P-pokM9Swi0EUbOHrH5qFpBMHoJrIX-PL8EpsZAWPbKI8UmwTaflmIP/exec";

document.addEventListener("DOMContentLoaded", async function () {
  // 1. تفعيل الوضع الليلي فوراً + عرض هياكل التحميل الأولية أو الكاش الفوري
  initDarkMode();
  renderInitialSkeletonsIfNeeded();
  renderDynamicSiteBranding();
  if (localStorage.getItem(SVU_CATALOG_CACHE_KEY)) {
    renderHomeServicesAndOffer();
    renderHomeFaqs();
  }

  // انتظار جاهزية قاعدة البيانات السحابية
  if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready) {
    await SVU_CLOUD.ready;
  }

  // 2. تحديث الهوية، الترحيب حسب الوقت، الخدمات، الأسئلة الشائعة، وتنبيه التحديث
  renderDynamicSiteBranding();
  renderHomeTimeGreeting();
  renderHomeServicesAndOffer();
  renderHomeFaqs();
  checkAndRenderAppUpdateBanner();

  // 3. تحديث الهيدر، نقطة تنبيه الطلبات النشطة، الوضع الليلي، وزر المشاركة
  renderNavbarAuth();
  updateActiveOrdersNavBadge();
  initDarkMode();
  initShareButton();
  initGlobalHapticFeedback();

  // 4. تشغيل الصفحة الحالية حسب العناصر الموجودة فيها
  if (document.getElementById("studentLoginForm")) {
    initAuthPage();
  }
  if (document.getElementById("orderRequestForm")) {
    initOrderRequestPage();
  }
  if (document.getElementById("dashboardMainContent")) {
    initStudentDashboardPage();
  }

  // 5. التحديث اللحظي العام لكل الصفحات (الكتالوج + الطلبات + إشعارات تغيير الحالة)
  window.addEventListener("svu:catalog-updated", function () {
    renderDynamicSiteBranding();
    renderHomeServicesAndOffer();
    renderHomeFaqs();
    checkAndRenderAppUpdateBanner();
  });

  window.addEventListener("svu:orders-updated", function (e) {
    updateActiveOrdersNavBadge();
    handleGlobalStudentOrderNotifications(e.detail);
  });

  window.addEventListener("svu:students-updated", function () {
    renderNavbarAuth();
    updateActiveOrdersNavBadge();
    renderHomeTimeGreeting();
    initDarkMode();
    initShareButton();
  });
});

/* ---------------------------------------------------------
   شريط تنبيه توفر تحديث جديد للتطبيق (مربوط برقم الإصدار في لوحة التحكم)
   --------------------------------------------------------- */
function compareAppVersions(v1, v2) {
  const parse = function (v) {
    return String(v || "0")
      .trim()
      .replace(/^v/i, "")
      .split(".")
      .map(function (n) {
        const num = parseInt(n, 10);
        return isNaN(num) ? 0 : num;
      });
  };
  const a = parse(v1);
  const b = parse(v2);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

function checkAndRenderAppUpdateBanner() {
  if (typeof SVU_CONFIG === "undefined") return;

  const remoteVer = String(SVU_CONFIG.appVersion || "1.0").trim();
  const existingBanner = document.getElementById("svuAppUpdateBanner");

  if (compareAppVersions(remoteVer, SVU_CLIENT_APP_VERSION) <= 0) {
    if (existingBanner) existingBanner.remove();
    return;
  }

  try {
    if (localStorage.getItem(SVU_DISMISSED_UPDATE_KEY) === remoteVer) {
      if (existingBanner) existingBanner.remove();
      return;
    }
  } catch (e) {}

  const displayVer = remoteVer.toLowerCase().startsWith("v")
    ? remoteVer
    : "v" + remoteVer;
  const noticeText = SVU_CONFIG.appUpdateNotice
    ? escapeHtml(SVU_CONFIG.appUpdateNotice)
    : "يتوفر إصدار أحدث من التطبيق بميزات وتحسينات جديدة.";

  let banner = existingBanner;
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "svuAppUpdateBanner";
    banner.style.cssText =
      "background:linear-gradient(135deg,#0f2942 0%,#163a5f 100%);color:#ffffff;border-bottom:2px solid #f59e0b;padding:10px 14px;position:relative;z-index:1020;";

    const mainEl = document.querySelector("main");
    if (mainEl && mainEl.parentElement) {
      mainEl.parentElement.insertBefore(banner, mainEl);
    } else {
      document.body.prepend(banner);
    }
  }

  banner.innerHTML =
    '<div class="container d-flex flex-wrap align-items-center justify-content-between gap-2">' +
    '<div class="d-flex align-items-center gap-2" style="min-width:0;">' +
    '<span class="badge bg-warning text-dark fw-bold rounded-pill flex-shrink-0">' +
    '<i class="bi bi-stars me-1"></i>تحديث ' +
    escapeHtml(displayVer) +
    "</span>" +
    '<span class="small fw-semibold text-light">' +
    noticeText +
    "</span></div>" +
    '<div class="d-flex align-items-center gap-2 flex-shrink-0">' +
    '<a href="download.html" class="btn btn-warning btn-sm fw-bold text-dark rounded-3 px-3">' +
    '<i class="bi bi-cloud-arrow-down-fill me-1"></i> تحميل التحديث</a>' +
    '<button type="button" id="svuDismissUpdateBtn" class="btn btn-sm btn-outline-light border-0 px-2" title="إخفاء">' +
    '<i class="bi bi-x-lg"></i></button>' +
    "</div></div>";

  const dismissBtn = document.getElementById("svuDismissUpdateBtn");
  if (dismissBtn) {
    dismissBtn.addEventListener("click", function () {
      try {
        localStorage.setItem(SVU_DISMISSED_UPDATE_KEY, remoteVer);
      } catch (e) {}
      banner.remove();
    });
  }
}

/* ---------------------------------------------------------
0. التحميل الهيكلي (Skeleton) + الترحيب بالوقت + الهوية + الخدمات + الأسئلة
   --------------------------------------------------------- */
function renderInitialSkeletonsIfNeeded() {
  const hasCache = Boolean(localStorage.getItem(SVU_CATALOG_CACHE_KEY));

  // تحميل هيكلي للخدمات في الرئيسية (صفوف للموبايل + بطاقات للديسكتوب)
  const homeGrid = document.getElementById("homeServicesGrid");
  if (homeGrid && !hasCache && homeGrid.children.length === 0) {
    let mobileRows =
      '<div class="col-12 d-lg-none"><div class="svu-service-list">';
    for (let m = 0; m < 4; m++) {
      mobileRows +=
        '<div class="svu-service-row">' +
        '<div class="svu-skeleton" style="width:42px;height:42px;border-radius:12px;flex-shrink:0;"></div>' +
        '<div class="flex-grow-1">' +
        '<div class="svu-skeleton svu-skeleton-line" style="width:65%;height:15px;"></div>' +
        '<div class="svu-skeleton svu-skeleton-line mb-0" style="width:88%;height:11px;"></div>' +
        "</div></div>";
    }
    mobileRows += "</div></div>";

    let desktopCards = "";
    for (let i = 0; i < 4; i++) {
      desktopCards +=
        '<div class="col-md-6 col-lg-3 d-none d-lg-block">' +
        '<div class="card border-0 shadow-sm rounded-4 p-4 h-100 bg-white">' +
        '<div class="svu-skeleton svu-skeleton-circle"></div>' +
        '<div class="svu-skeleton svu-skeleton-title"></div>' +
        '<div class="svu-skeleton svu-skeleton-line" style="width:45%;"></div>' +
        '<div class="svu-skeleton svu-skeleton-line"></div>' +
        '<div class="svu-skeleton svu-skeleton-line" style="width:80%;"></div>' +
        '<div class="svu-skeleton mt-auto" style="height:38px;border-radius:10px;"></div>' +
        "</div></div>";
    }
    homeGrid.innerHTML = mobileRows + desktopCards;
  }

  // تحميل هيكلي للأسئلة الشائعة عند أول فتح بدون كاش
  const faqAcc =
    document.getElementById("homeFaqAccordion") ||
    document.getElementById("faqAccordion");
  if (faqAcc && !hasCache && faqAcc.children.length === 0) {
    let items = "";
    for (let j = 0; j < 4; j++) {
      items +=
        '<div class="card border-0 shadow-sm rounded-3 p-3 mb-2 bg-white">' +
        '<div class="svu-skeleton svu-skeleton-line mb-0" style="width:' +
        (65 + j * 7) +
        '%;height:18px;"></div></div>';
    }
    faqAcc.innerHTML = items;
  }

  // تحميل هيكلي لبطاقات طلبات الطالب في لوحة المتابعة
  const dashOrders = document.getElementById("studentOrdersContainer");
  if (dashOrders && dashOrders.children.length === 0) {
    let orderCards = "";
    for (let k = 0; k < 2; k++) {
      orderCards +=
        '<div class="col-12"><div class="svu-order-card p-3 p-md-4">' +
        '<div class="d-flex justify-content-between align-items-center mb-3">' +
        '<div class="svu-skeleton" style="width:190px;height:22px;"></div>' +
        '<div class="svu-skeleton" style="width:100px;height:26px;border-radius:999px;"></div></div>' +
        '<div class="svu-skeleton svu-skeleton-line" style="width:100%;height:15px;"></div>' +
        '<div class="svu-skeleton svu-skeleton-line" style="width:72%;"></div>' +
        '<div class="svu-skeleton" style="width:100%;height:62px;border-radius:12px;"></div>' +
        "</div></div>";
    }
    dashOrders.innerHTML = orderCards;
  }
}

function renderHomeTimeGreeting() {
  const student = SVU_AUTH.getCurrentStudent();
  const firstName = student
    ? student.fullName.split(" ")[0] || student.fullName
    : "";
  const greeting = getTimeGreeting(firstName);

  // 1. تحديث الترحيب في بطاقة الموبايل (الأصيل المبسط)
  const mobilePill = document.getElementById("mobileHomeGreetingPill");
  if (mobilePill) {
    mobilePill.innerHTML =
      '<i class="bi ' +
      greeting.icon +
      ' text-warning"></i><span>' +
      escapeHtml(greeting.fullText) +
      "</span>";
  }

  // 2. تحديث الترحيب في بانر الديسكتوب
  const heroHeader = document.querySelector(".hero-section .col-lg-7");
  if (!heroHeader) return;

  let greetEl = document.getElementById("homeTimeGreetingBadge");
  if (!greetEl) {
    greetEl = document.createElement("div");
    greetEl.id = "homeTimeGreetingBadge";
    greetEl.className = "mb-3";
    heroHeader.prepend(greetEl);
  }

  greetEl.innerHTML =
    '<span class="svu-greeting-pill">' +
    '<i class="bi ' +
    greeting.icon +
    ' text-warning"></i>' +
    "<span>" +
    escapeHtml(greeting.fullText) +
    "</span></span>";
}

function renderDynamicSiteBranding() {
  document.querySelectorAll(".svu-brand-name").forEach(function (el) {
    el.textContent = SVU_CONFIG.brandName || "المرشد الأكاديمي A+";
  });

  const cleanWa = String(SVU_CONFIG.whatsappNumber || "").replace(/[^\d]/g, "");
  document.querySelectorAll(".svu-wa-link").forEach(function (a) {
    const msg = a.getAttribute("data-wa-text");
    a.href = msg
      ? "https://wa.me/" + cleanWa + "?text=" + encodeURIComponent(msg)
      : "https://wa.me/" + cleanWa;
  });

  document.querySelectorAll(".svu-wa-phone-text").forEach(function (el) {
    el.textContent = cleanWa;
  });

  if (SVU_CONFIG.whatsappChannel) {
    document.querySelectorAll(".svu-channel-link").forEach(function (a) {
      a.href = SVU_CONFIG.whatsappChannel;
    });
  }
}

function renderHomeServicesAndOffer() {
  const grid = document.getElementById("homeServicesGrid");
  if (grid) {
    const servicesSection =
      grid.closest("section") || document.getElementById("services");
    if (servicesSection) {
      const titleEl =
        document.getElementById("homeServicesTitle") ||
        servicesSection.querySelector("h2");
      if (titleEl && SVU_CONFIG.servicesSectionTitle) {
        titleEl.textContent = SVU_CONFIG.servicesSectionTitle;
      }

      const mobTitleEl = document.getElementById("homeServicesTitleMobile");
      if (mobTitleEl && SVU_CONFIG.servicesSectionTitle) {
        const mobSpan = mobTitleEl.querySelector("span");
        if (mobSpan) mobSpan.textContent = SVU_CONFIG.servicesSectionTitle;
      }

      const subtitleEl =
        document.getElementById("homeServicesSubtitle") ||
        (titleEl && titleEl.parentElement
          ? titleEl.parentElement.querySelector("p")
          : null);
      if (
        subtitleEl &&
        typeof SVU_CONFIG.servicesSectionSubtitle === "string"
      ) {
        subtitleEl.textContent = SVU_CONFIG.servicesSectionSubtitle;
        subtitleEl.classList.toggle(
          "d-none",
          !SVU_CONFIG.servicesSectionSubtitle.trim(),
        );
      }
    }

    const activeServices = SVU_CATALOG.getActiveServices();
    if (activeServices.length === 0) {
      grid.innerHTML =
        '<div class="col-12 text-center text-muted py-4">لا توجد خدمات متاحة حالياً.</div>';
    } else {
      // 1. قائمة صفوف أفقية مضغوطة للموبايل والتابلت (الأصيل المبسط)
      const mobileListHtml =
        '<div class="col-12 d-lg-none"><div class="svu-service-list">' +
        activeServices
          .map(function (entry) {
            const key = entry[0];
            const srv = entry[1];
            const icon = srv.icon || "bi-patch-check-fill";
            const desc =
              srv.description || "خدمة أكاديمية متكاملة بإشراف مختصين.";
            return (
              '<a href="order-request.html?service=' +
              encodeURIComponent(key) +
              '" class="svu-service-row svu-haptic-btn">' +
              '<span class="svu-service-row-icon"><i class="bi ' +
              escapeHtml(icon) +
              '"></i></span>' +
              '<div class="svu-service-row-body">' +
              '<div class="svu-service-row-title">' +
              escapeHtml(srv.name) +
              "</div>" +
              '<p class="svu-service-row-desc">' +
              escapeHtml(desc) +
              "</p>" +
              "</div>" +
              '<div class="svu-service-row-meta">' +
              '<span class="svu-price-chip">' +
              formatPrice(srv.basePrice) +
              "</span>" +
              '<i class="bi bi-chevron-left text-muted"></i>' +
              "</div></a>"
            );
          })
          .join("") +
        "</div></div>";

      // 2. شبكة بطاقات منظمة للديسكتوب واللابتوب
      const desktopCardsHtml = activeServices
        .map(function (entry) {
          const key = entry[0];
          const srv = entry[1];
          const icon = srv.icon || "bi-patch-check-fill";
          return (
            '<div class="col-md-6 col-lg-3 d-none d-lg-block">' +
            '<div class="card service-card p-4 h-100 d-flex flex-column">' +
            '<div class="icon-box"><i class="bi ' +
            escapeHtml(icon) +
            '"></i></div>' +
            '<h5 class="fw-bold mb-2 fs-6">' +
            escapeHtml(srv.name) +
            "</h5>" +
            '<div class="mb-2"><span class="svu-price-chip">' +
            formatPrice(srv.basePrice) +
            "</span></div>" +
            '<p class="text-muted small mb-4 flex-grow-1">' +
            escapeHtml(
              srv.description || "خدمة أكاديمية متكاملة بإشراف مختصين.",
            ) +
            "</p>" +
            '<a href="order-request.html?service=' +
            encodeURIComponent(key) +
            '" class="btn btn-outline-primary btn-sm py-2 mt-auto w-100 fw-bold rounded-3 svu-haptic-btn">اطلب الخدمة</a>' +
            "</div></div>"
          );
        })
        .join("");

      grid.innerHTML = mobileListHtml + desktopCardsHtml;
    }
  }

  const offerSection = document.getElementById("offers");
  if (offerSection) {
    if (SVU_CONFIG.showOfferBanner) {
      offerSection.classList.remove("d-none");
      const badgeEl = document.getElementById("homeOfferBadge");
      const titleEl = document.getElementById("homeOfferTitle");
      const descEl = document.getElementById("homeOfferDesc");
      if (badgeEl) badgeEl.textContent = SVU_CONFIG.offerBannerBadge || "";
      if (titleEl) titleEl.textContent = SVU_CONFIG.offerBannerTitle || "";
      if (descEl) descEl.textContent = SVU_CONFIG.offerBannerDesc || "";
    } else {
      offerSection.classList.add("d-none");
    }
  }
}

function renderHomeFaqs() {
  const faqAccordion =
    document.getElementById("homeFaqAccordion") ||
    document.getElementById("faqAccordion") ||
    document.querySelector("#faq .accordion") ||
    (document.getElementById("homeServicesGrid")
      ? document.querySelector(".accordion")
      : null);

  if (!faqAccordion || typeof SVU_FAQS === "undefined") return;

  const faqSection = faqAccordion.closest("section");
  if (SVU_FAQS.length === 0) {
    if (faqSection) faqSection.classList.add("d-none");
    faqAccordion.innerHTML = "";
    return;
  }

  if (faqSection) faqSection.classList.remove("d-none");
  if (!faqAccordion.id) {
    faqAccordion.id = "svuFaqAccordion";
  }
  const parentId = faqAccordion.id;

  faqAccordion.innerHTML = SVU_FAQS.map(function (item, idx) {
    const collapseId = "svuFaqCollapse_" + idx;
    const headingId = "svuFaqHeading_" + idx;
    return (
      '<div class="accordion-item">' +
      '<h2 class="accordion-header" id="' +
      headingId +
      '">' +
      '<button class="accordion-button fw-bold collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#' +
      collapseId +
      '" aria-expanded="false" aria-controls="' +
      collapseId +
      '">' +
      escapeHtml(item.question) +
      "</button></h2>" +
      '<div id="' +
      collapseId +
      '" class="accordion-collapse collapse" aria-labelledby="' +
      headingId +
      '" data-bs-parent="#' +
      escapeHtml(parentId) +
      '">' +
      '<div class="accordion-body text-muted small">' +
      escapeHtml(item.answer).replace(/\n/g, "<br />") +
      "</div></div></div>"
    );
  }).join("");
}

/* ---------------------------------------------------------
   نقطة تنبيه الطلبات غير المكتملة (الهيدر + الشريط السفلي للموبايل)
   --------------------------------------------------------- */
function updateActiveOrdersNavBadge() {
  const student = SVU_AUTH.getCurrentStudent();
  const activeCount = student ? SVU_DB.getActiveStudentOrdersCount(student) : 0;

  // 1. شارة الهيدر والقائمة المنسدلة (ديسكتوب)
  document
    .querySelectorAll('a[href*="student-dashboard.html"]')
    .forEach(function (link) {
      if (!link.closest(".navbar") && !link.closest(".dropdown-menu")) return;

      let dot = link.querySelector(".svu-nav-dot-count");
      if (activeCount > 0) {
        if (!dot) {
          dot = document.createElement("span");
          dot.className = "svu-nav-dot-count";
          link.appendChild(dot);
        }
        dot.textContent = activeCount > 9 ? "9+" : String(activeCount);
        dot.title = "لديك " + activeCount + " طلب نشط قيد المتابعة";
      } else if (dot) {
        dot.remove();
      }
    });

  // 2. شارة الشريط السفلي الثابت (موبايل)
  const bottomBadge = document.getElementById("bottomNavOrdersBadge");
  if (bottomBadge) {
    if (activeCount > 0) {
      bottomBadge.textContent = activeCount > 9 ? "9+" : String(activeCount);
      bottomBadge.classList.remove("d-none");
    } else {
      bottomBadge.classList.add("d-none");
    }
  }
}

/* ---------------------------------------------------------
   إشعارات الطالب اللحظية عند تغيّر حالة طلبه من أي صفحة
   --------------------------------------------------------- */
function handleGlobalStudentOrderNotifications(detail) {
  if (!detail || detail.isLocal) return;
  const student = SVU_AUTH.getCurrentStudent();
  if (!student) return;

  const changes = Array.isArray(detail.statusChanges)
    ? detail.statusChanges
    : [];
  const myChanges = changes.filter(function (ch) {
    const o = ch.order;
    return (
      o &&
      (o.studentAccountId === student.id ||
        String(o.studentId || "")
          .trim()
          .toLowerCase() ===
          String(student.studentId || "")
            .trim()
            .toLowerCase())
    );
  });

  if (myChanges.length === 0) return;

  myChanges.forEach(function (ch) {
    const o = ch.order;
    const st = SVU_STATUSES[ch.newStatus] || SVU_STATUSES.pending;
    showStatusPopupNotification(ch.newStatus, o.id, st.studentMsg);

    SVU_PUSH.sendSystemNotification(
      "تحديث طلبك " + o.id + " (" + st.label + ")",
      st.studentMsg,
      "./student-dashboard.html",
      false,
    );
  });
}

function initGlobalHapticFeedback() {
  document.addEventListener("click", function (e) {
    const target = e.target.closest(
      '.svu-haptic-btn, a[href*="order-request.html"]',
    );
    if (target) {
      svuVibrate(25);
    }
  });
}

/* ---------------------------------------------------------
1. تحديث شريط التنقل (زر تسجيل الدخول / قائمة اسم الطالب + الشريط السفلي)
   --------------------------------------------------------- */
function renderNavbarAuth() {
  const navArea = document.getElementById("navAuthArea");
  const student = SVU_AUTH.getCurrentStudent();

  if (navArea) {
    if (!student) {
      navArea.innerHTML =
        '<a href="auth.html" class="btn btn-outline-light px-3">' +
        '<i class="bi bi-person-circle me-1"></i> دخول / حساب جديد</a>' +
        '<a href="order-request.html" class="btn btn-accent px-4 svu-haptic-btn">' +
        '<i class="bi bi-send-check me-1"></i> اطلب خدمتك الآن</a>';
    } else {
      const firstName = student.fullName.split(" ")[0] || student.fullName;
      navArea.innerHTML =
        '<div class="dropdown">' +
        '<button class="btn btn-outline-light dropdown-toggle d-flex align-items-center gap-2 px-3" type="button" data-bs-toggle="dropdown">' +
        '<i class="bi bi-person-check-fill text-warning"></i>' +
        "<span>" +
        escapeHtml(firstName) +
        "</span></button>" +
        '<ul class="dropdown-menu dropdown-menu-end shadow border-0 rounded-3 mt-2">' +
        '<li class="px-3 py-2 border-bottom">' +
        '<div class="fw-bold small text-dark">' +
        escapeHtml(student.fullName) +
        "</div>" +
        '<div class="text-muted" style="font-size: 0.78rem;">الرقم الجامعي: ' +
        escapeHtml(student.studentId) +
        "</div></li>" +
        '<li><a class="dropdown-item py-2 small" href="profile.html">' +
        '<i class="bi bi-person-circle text-info me-1"></i> حسابي وبياناتي</a></li>' +
        '<li><a class="dropdown-item py-2 small" href="student-dashboard.html">' +
        '<i class="bi bi-list-check text-primary me-1"></i> متابعة طلباتي</a></li>' +
        '<li><a class="dropdown-item py-2 small" href="order-request.html">' +
        '<i class="bi bi-plus-circle text-success me-1"></i> تقديم طلب جديد</a></li>' +
        '<li><button type="button" id="navEditProfileBtn" class="dropdown-item py-2 small">' +
        '<i class="bi bi-person-gear text-warning me-1"></i> تعديل بياناتي</button></li>' +
        '<li><hr class="dropdown-divider my-1" /></li>' +
        '<li><button type="button" id="navLogoutBtn" class="dropdown-item py-2 small text-danger fw-semibold">' +
        '<i class="bi bi-box-arrow-right me-1"></i> تسجيل الخروج</button></li>' +
        "</ul></div>" +
        '<a href="order-request.html" class="btn btn-accent px-4 svu-haptic-btn">' +
        '<i class="bi bi-send-check me-1"></i> اطلب خدمتك الآن</a>';

      const editProfileNavBtn = document.getElementById("navEditProfileBtn");
      if (editProfileNavBtn) {
        editProfileNavBtn.addEventListener("click", openStudentProfileModal);
      }

      const logoutBtn = document.getElementById("navLogoutBtn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", async function () {
          const ok = await svuConfirm({
            title: "تسجيل الخروج",
            message: "هل تريد تسجيل الخروج من حسابك الحالي؟",
            confirmText: "نعم، خروج",
            cancelText: "إلغاء",
            variant: "warning",
            icon: "bi-box-arrow-right",
          });
          if (!ok) return;
          SVU_AUTH.logout();
          showToast("تم تسجيل الخروج بنجاح.", "info");
          setTimeout(function () {
            window.location.href = "index.html";
          }, 500);
        });
      }
    }
  }

  // مزامنة تبويب «حسابي / دخول» في الشريط السفلي للموبايل
  const bottomAccLink = document.getElementById("bottomNavAccountLink");
  const bottomAccLabel = document.getElementById("bottomNavAccountLabel");
  if (bottomAccLink && bottomAccLabel) {
    if (student) {
      bottomAccLink.href = "profile.html";
      bottomAccLabel.textContent = "حسابي";
    } else {
      bottomAccLink.href = "auth.html";
      bottomAccLabel.textContent = "دخول";
    }
  }

  updateActiveOrdersNavBadge();
}

/* ---------------------------------------------------------
   إرسال رسائل التحقق واستعادة كلمة المرور عبر Google Apps Script
   --------------------------------------------------------- */
async function sendPlatformOtpRequest(payload) {
  const response = await fetch(SVU_OTP_SCRIPT_URL, {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("فشل الاتصال بخدمة إرسال البريد الإلكتروني.");
  }

  const result = await response.json();
  if (!result || result.status !== "success") {
    throw new Error(
      (result && result.message) ||
        "تعذر إرسال رمز التحقق إلى البريد الإلكتروني.",
    );
  }
  return true;
}

async function sendVerificationEmailOtp(email, code, fullName) {
  return sendPlatformOtpRequest({
    type: "otp",
    email: email,
    code: code,
    name: fullName,
  });
}

async function sendResetPasswordEmailOtp(email, code, fullName) {
  return sendPlatformOtpRequest({
    type: "reset",
    email: email,
    code: code,
    name: fullName,
  });
}

/* ---------------------------------------------------------
2. منطق صفحة تسجيل الدخول + الحماية المؤقتة + التسجيل والاستعادة (auth.html)
   --------------------------------------------------------- */
function initAuthPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const redirectTarget = urlParams.get("redirect") || "student-dashboard.html";
  const initialTab = urlParams.get("tab");

  if (SVU_AUTH.getCurrentStudent()) {
    window.location.href = redirectTarget;
    return;
  }

  if (urlParams.get("redirect")) {
    const noticeBox = document.getElementById("authRedirectNotice");
    const noticeText = document.getElementById("authRedirectNoticeText");
    if (noticeBox && noticeText) {
      noticeBox.classList.remove("d-none");
      noticeText.textContent = redirectTarget.includes("order-request")
        ? "يرجى تسجيل الدخول أو إنشاء حساب طالب أولاً لإتمام طلب الخدمة."
        : "يرجى تسجيل الدخول لعرض ومتابعة طلباتك الخاصة.";
    }
  }

  if (initialTab === "register") {
    const regTabBtn = document.getElementById("register-tab");
    if (regTabBtn) new bootstrap.Tab(regTabBtn).show();
  }

  const regProgramSelect = document.getElementById("regProgram");
  const fillRegPrograms = function () {
    if (!regProgramSelect) return;
    const prev = regProgramSelect.value;
    regProgramSelect.innerHTML =
      '<option value="" selected disabled>اختر فرعك الدراسي...</option>';
    Object.entries(SVU_PROGRAMS).forEach(function (entry) {
      const opt = document.createElement("option");
      opt.value = entry[0];
      opt.textContent = entry[1].name;
      regProgramSelect.appendChild(opt);
    });
    if (prev && SVU_PROGRAMS[prev]) regProgramSelect.value = prev;
  };
  fillRegPrograms();
  window.addEventListener("svu:catalog-updated", fillRegPrograms);

  document.querySelectorAll(".toggle-pass-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.innerHTML = isHidden
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
    });
  });

  const generateSixDigitOtp = function () {
    return String(Math.floor(100000 + Math.random() * 900000));
  };

  /* ---------------------------------------------------------
     تسجيل الدخول + الحماية المؤقتة من تخمين كلمة المرور (5 محاولات = 30 ثانية)
     --------------------------------------------------------- */
  const loginForm = document.getElementById("studentLoginForm");
  const loginErrorBox = document.getElementById("loginErrorBox");
  const loginSubmitBtn =
    document.getElementById("loginSubmitBtn") ||
    (loginForm ? loginForm.querySelector('button[type="submit"]') : null);
  const loginSubmitOrigHtml = loginSubmitBtn ? loginSubmitBtn.innerHTML : "";
  let loginLockTimer = null;

  const MAX_LOGIN_ATTEMPTS = 5;
  const LOGIN_LOCK_MS = 30 * 1000;

  const getLoginGuardState = function () {
    try {
      const raw = localStorage.getItem(SVU_LOGIN_GUARD_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          attempts: Number(parsed.attempts || 0),
          lockedUntil: Number(parsed.lockedUntil || 0),
        };
      }
    } catch (e) {}
    return { attempts: 0, lockedUntil: 0 };
  };

  const saveLoginGuardState = function (state) {
    try {
      localStorage.setItem(SVU_LOGIN_GUARD_KEY, JSON.stringify(state));
    } catch (e) {}
  };

  const clearLoginGuardState = function () {
    if (loginLockTimer) {
      clearInterval(loginLockTimer);
      loginLockTimer = null;
    }
    try {
      localStorage.removeItem(SVU_LOGIN_GUARD_KEY);
    } catch (e) {}
    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.innerHTML = loginSubmitOrigHtml;
    }
  };

  const runLoginLockCountdown = function () {
    if (loginLockTimer) {
      clearInterval(loginLockTimer);
      loginLockTimer = null;
    }

    const tick = function () {
      const state = getLoginGuardState();
      const remainingMs = state.lockedUntil - Date.now();

      if (remainingMs <= 0) {
        clearLoginGuardState();
        if (loginErrorBox) loginErrorBox.classList.add("d-none");
        return false;
      }

      const secs = Math.ceil(remainingMs / 1000);
      if (loginSubmitBtn) {
        loginSubmitBtn.disabled = true;
        loginSubmitBtn.innerHTML =
          '<i class="bi bi-hourglass-split me-1"></i> يرجى الانتظار ' +
          secs +
          " ثانية...";
      }
      if (loginErrorBox) {
        loginErrorBox.textContent =
          "تم إيقاف تسجيل الدخول مؤقتاً لحماية حسابك بعد عدة محاولات خاطئة. حاول مجدداً بعد " +
          secs +
          " ثانية.";
        loginErrorBox.classList.remove("d-none");
      }
      return true;
    };

    if (tick()) {
      loginLockTimer = setInterval(tick, 1000);
    }
  };

  // التحقق عند فتح الصفحة إن كان هناك قفل مؤقت جارٍ
  if (getLoginGuardState().lockedUntil > Date.now()) {
    runLoginLockCountdown();
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    loginErrorBox.classList.add("d-none");

    const guard = getLoginGuardState();
    if (guard.lockedUntil > Date.now()) {
      runLoginLockCountdown();
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
      return;
    }

    const identifier = document.getElementById("loginIdentifier").value;
    const password = document.getElementById("loginPassword").value;

    const res = SVU_AUTH.login(identifier, password);
    if (!res.ok) {
      const nextAttempts = guard.attempts + 1;
      if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        saveLoginGuardState({
          attempts: 0,
          lockedUntil: Date.now() + LOGIN_LOCK_MS,
        });
        runLoginLockCountdown();
      } else {
        saveLoginGuardState({ attempts: nextAttempts, lockedUntil: 0 });
        const left = MAX_LOGIN_ATTEMPTS - nextAttempts;
        const extraHint =
          left <= 2
            ? " (تبقّى " + left + " محاولات قبل الإيقاف المؤقت لـ 30 ثانية)"
            : "";
        loginErrorBox.textContent = res.error + extraHint;
        loginErrorBox.classList.remove("d-none");
      }
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
      return;
    }

    clearLoginGuardState();
    svuVibrate(35);
    playNotificationSound("success");
    SVU_PUSH.requestPermission();
    showToast("أهلاً بعودتك، " + res.student.fullName + "!", "success");
    setTimeout(function () {
      window.location.href = redirectTarget;
    }, 600);
  });

  /* ---------------------------------------------------------
     استعادة كلمة المرور عبر البريد الإلكتروني (OTP Modal)
     --------------------------------------------------------- */
  const openForgotBtn = document.getElementById("openForgotPassModalBtn");
  const forgotModalEl = document.getElementById("forgotPassModal");
  const forgotModal = forgotModalEl
    ? bootstrap.Modal.getOrCreateInstance(forgotModalEl)
    : null;
  const forgotSubtitle = document.getElementById("forgotModalSubtitle");
  const forgotErrorBox = document.getElementById("forgotErrorBox");
  const forgotSuccessBox = document.getElementById("forgotSuccessBox");
  const forgotNoEmailWaWrap = document.getElementById("forgotNoEmailWaWrap");
  const forgotNoEmailWaBtn = document.getElementById("forgotNoEmailWaBtn");
  const forgotStep1Form = document.getElementById("forgotStep1Form");
  const forgotIdentifierInput = document.getElementById(
    "forgotIdentifierInput",
  );
  const forgotSendCodeBtn = document.getElementById("forgotSendCodeBtn");
  const forgotStep2Form = document.getElementById("forgotStep2Form");
  const forgotMaskedEmailText = document.getElementById(
    "forgotMaskedEmailText",
  );
  const forgotOtpInput = document.getElementById("forgotOtpInput");
  const forgotNewPassword = document.getElementById("forgotNewPassword");
  const forgotConfirmNewPassword = document.getElementById(
    "forgotConfirmNewPassword",
  );
  const forgotConfirmResetBtn = document.getElementById(
    "forgotConfirmResetBtn",
  );
  const forgotResendBtn = document.getElementById("forgotResendBtn");
  const forgotResendText = document.getElementById("forgotResendText");
  const forgotBackToStep1Btn = document.getElementById("forgotBackToStep1Btn");

  let pendingResetState = null;
  let forgotResendTimer = null;

  const stopForgotResendTimer = function () {
    if (forgotResendTimer) {
      clearInterval(forgotResendTimer);
      forgotResendTimer = null;
    }
  };

  const startForgotResendCooldown = function (seconds) {
    stopForgotResendTimer();
    if (!forgotResendBtn || !forgotResendText) return;

    let remaining = seconds || 60;
    forgotResendBtn.disabled = true;
    forgotResendText.textContent = "إعادة الإرسال بعد " + remaining + " ثانية";

    forgotResendTimer = setInterval(function () {
      remaining -= 1;
      if (remaining <= 0) {
        stopForgotResendTimer();
        forgotResendBtn.disabled = false;
        forgotResendText.textContent = "إعادة إرسال الرمز";
      } else {
        forgotResendText.textContent =
          "إعادة الإرسال بعد " + remaining + " ثانية";
      }
    }, 1000);
  };

  const resetForgotModalToStep1 = function () {
    stopForgotResendTimer();
    pendingResetState = null;
    if (forgotErrorBox) forgotErrorBox.classList.add("d-none");
    if (forgotSuccessBox) forgotSuccessBox.classList.add("d-none");
    if (forgotNoEmailWaWrap) forgotNoEmailWaWrap.classList.add("d-none");
    if (forgotStep1Form) forgotStep1Form.classList.remove("d-none");
    if (forgotStep2Form) {
      forgotStep2Form.classList.add("d-none");
      forgotStep2Form.reset();
    }
    if (forgotSubtitle) {
      forgotSubtitle.textContent =
        "أدخل بريدك الإلكتروني أو رقمك الجامعي وسنرسل لك رمزاً لإعادة تعيين كلمة المرور فوراً.";
    }
  };

  if (forgotOtpInput) {
    forgotOtpInput.addEventListener("input", function () {
      const clean = normalizeArabicDigits(forgotOtpInput.value).replace(
        /[^\d]/g,
        "",
      );
      forgotOtpInput.value = clean.slice(0, 6);
    });
  }

  if (openForgotBtn && forgotModal) {
    openForgotBtn.addEventListener("click", function () {
      resetForgotModalToStep1();
      const loginIdVal = document.getElementById("loginIdentifier")
        ? document.getElementById("loginIdentifier").value.trim()
        : "";
      if (forgotIdentifierInput) forgotIdentifierInput.value = loginIdVal;
      forgotModal.show();
      setTimeout(function () {
        if (forgotIdentifierInput) forgotIdentifierInput.focus();
      }, 250);
    });
  }

  if (forgotBackToStep1Btn) {
    forgotBackToStep1Btn.addEventListener("click", function () {
      resetForgotModalToStep1();
      if (forgotIdentifierInput) forgotIdentifierInput.focus();
    });
  }

  if (forgotModalEl) {
    forgotModalEl.addEventListener("hidden.bs.modal", function () {
      stopForgotResendTimer();
    });
  }

  // الخطوة 1: البحث عن الحساب وإرسال رمز الاستعادة للبريد
  if (forgotStep1Form) {
    forgotStep1Form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (forgotErrorBox) forgotErrorBox.classList.add("d-none");
      if (forgotSuccessBox) forgotSuccessBox.classList.add("d-none");
      if (forgotNoEmailWaWrap) forgotNoEmailWaWrap.classList.add("d-none");

      const identifier = forgotIdentifierInput
        ? forgotIdentifierInput.value.trim()
        : "";
      const foundRes = SVU_AUTH.findAccountForReset(identifier);

      if (!foundRes.ok) {
        if (forgotErrorBox) {
          forgotErrorBox.textContent = foundRes.error;
          forgotErrorBox.classList.remove("d-none");
        }
        if (foundRes.noEmail && forgotNoEmailWaWrap && forgotNoEmailWaBtn) {
          const cleanWa = String(SVU_CONFIG.whatsappNumber || "").replace(
            /[^\d]/g,
            "",
          );
          const stu = foundRes.student;
          const waMsg =
            "مرحباً إدارة " +
            SVU_CONFIG.brandName +
            "، نسيت كلمة مرور حسابي القديم (بدون بريد إلكتروني) وأرجو إعادة تعيينها.\n• الاسم: " +
            (stu ? stu.fullName : "") +
            "\n• الرقم الجامعي: " +
            (stu ? stu.studentId : identifier);
          forgotNoEmailWaBtn.href =
            "https://wa.me/" + cleanWa + "?text=" + encodeURIComponent(waMsg);
          forgotNoEmailWaWrap.classList.remove("d-none");
        }
        svuVibrate([40, 30, 40]);
        playNotificationSound("error");
        return;
      }

      const student = foundRes.student;
      const origHtml = forgotSendCodeBtn ? forgotSendCodeBtn.innerHTML : "";
      if (forgotSendCodeBtn) {
        forgotSendCodeBtn.disabled = true;
        forgotSendCodeBtn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-2"></span> جاري إرسال الرمز...';
      }

      try {
        const resetCode = generateSixDigitOtp();
        await sendResetPasswordEmailOtp(
          student.email,
          resetCode,
          student.fullName,
        );

        pendingResetState = {
          code: resetCode,
          expiresAt: Date.now() + 5 * 60 * 1000,
          attempts: 0,
          student: student,
        };

        if (forgotMaskedEmailText) {
          forgotMaskedEmailText.textContent =
            typeof maskEmailAddress === "function"
              ? maskEmailAddress(student.email)
              : student.email;
        }
        if (forgotSubtitle) {
          forgotSubtitle.textContent =
            "أدخل الرمز المرسل إلى بريدك الإلكتروني ثم اختر كلمة مرور جديدة.";
        }
        if (forgotStep1Form) forgotStep1Form.classList.add("d-none");
        if (forgotStep2Form) {
          forgotStep2Form.classList.remove("d-none");
          if (forgotOtpInput) forgotOtpInput.value = "";
          if (forgotNewPassword) forgotNewPassword.value = "";
          if (forgotConfirmNewPassword) forgotConfirmNewPassword.value = "";
        }

        startForgotResendCooldown(60);
        svuVibrate(30);
        playNotificationSound("success");
        showToast("تم إرسال رمز استعادة كلمة المرور إلى بريدك.", "info");
        if (forgotOtpInput) forgotOtpInput.focus();
      } catch (err) {
        console.error("Reset OTP send failed:", err);
        if (forgotErrorBox) {
          forgotErrorBox.textContent =
            "تعذر إرسال رمز الاستعادة حالياً. تحقق من اتصال الإنترنت والمحاولة مجدداً.";
          forgotErrorBox.classList.remove("d-none");
        }
        svuVibrate([40, 30, 40]);
        playNotificationSound("error");
      } finally {
        if (forgotSendCodeBtn) {
          forgotSendCodeBtn.disabled = false;
          forgotSendCodeBtn.innerHTML = origHtml;
        }
      }
    });
  }

  // الخطوة 2: التحقق من رمز الاستعادة وحفظ كلمة المرور الجديدة
  if (forgotStep2Form) {
    forgotStep2Form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (forgotErrorBox) forgotErrorBox.classList.add("d-none");
      if (forgotSuccessBox) forgotSuccessBox.classList.add("d-none");

      if (!pendingResetState) {
        if (forgotErrorBox) {
          forgotErrorBox.textContent =
            "انتهت جلسة الاستعادة، يرجى المحاولة من جديد.";
          forgotErrorBox.classList.remove("d-none");
        }
        return;
      }

      const enteredCode = normalizeArabicDigits(
        forgotOtpInput ? forgotOtpInput.value : "",
      ).replace(/[^\d]/g, "");
      const newPass = forgotNewPassword ? forgotNewPassword.value : "";
      const confirmPass = forgotConfirmNewPassword
        ? forgotConfirmNewPassword.value
        : "";

      if (enteredCode.length !== 6) {
        forgotErrorBox.textContent =
          "يرجى إدخال رمز الاستعادة المكوّن من 6 أرقام.";
        forgotErrorBox.classList.remove("d-none");
        svuVibrate([35, 25, 35]);
        playNotificationSound("error");
        return;
      }

      if (Date.now() > pendingResetState.expiresAt) {
        forgotErrorBox.textContent =
          "انتهت صلاحية هذا الرمز (5 دقائق). اضغط على «إعادة إرسال الرمز» لطلب رمز جديد.";
        forgotErrorBox.classList.remove("d-none");
        svuVibrate([40, 30, 40]);
        playNotificationSound("error");
        return;
      }

      if (enteredCode !== pendingResetState.code) {
        pendingResetState.attempts += 1;
        if (pendingResetState.attempts >= 5) {
          pendingResetState.expiresAt = 0;
          forgotErrorBox.textContent =
            "تجاوزت الحد المسموح للمحاولات الخاطئة. يرجى طلب رمز استعادة جديد.";
        } else {
          forgotErrorBox.textContent =
            "رمز الاستعادة غير صحيح، يرجى التأكد من الرسالة والمحاولة مجدداً.";
        }
        forgotErrorBox.classList.remove("d-none");
        svuVibrate([40, 30, 40]);
        playNotificationSound("error");
        return;
      }

      if (newPass.length < 6) {
        forgotErrorBox.textContent =
          "يجب أن تتكون كلمة المرور الجديدة من 6 أحرف أو أرقام على الأقل.";
        forgotErrorBox.classList.remove("d-none");
        playNotificationSound("error");
        return;
      }

      if (newPass !== confirmPass) {
        forgotErrorBox.textContent =
          "كلمتا المرور الجديدتان غير متطابقتين، يرجى التأكد.";
        forgotErrorBox.classList.remove("d-none");
        playNotificationSound("error");
        return;
      }

      const origBtnHtml = forgotConfirmResetBtn
        ? forgotConfirmResetBtn.innerHTML
        : "";
      if (forgotConfirmResetBtn) {
        forgotConfirmResetBtn.disabled = true;
        forgotConfirmResetBtn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-2"></span> جاري الحفظ...';
      }

      try {
        const res = await SVU_AUTH.resetStudentPassword(
          pendingResetState.student.id,
          newPass,
        );
        if (!res.ok) {
          forgotErrorBox.textContent = res.error;
          forgotErrorBox.classList.remove("d-none");
          playNotificationSound("error");
          return;
        }

        const recoveredEmail = pendingResetState.student.email;
        stopForgotResendTimer();
        pendingResetState = null;
        clearLoginGuardState();

        if (forgotModal) forgotModal.hide();

        const loginIdEl = document.getElementById("loginIdentifier");
        const loginPassEl = document.getElementById("loginPassword");
        if (loginIdEl && recoveredEmail) loginIdEl.value = recoveredEmail;
        if (loginPassEl) {
          loginPassEl.value = "";
          loginPassEl.focus();
        }
        if (loginErrorBox) loginErrorBox.classList.add("d-none");

        svuVibrate([35, 25, 50]);
        playNotificationSound("success");
        showToast(
          "تم تعيين كلمة المرور الجديدة بنجاح! يمكنك تسجيل الدخول الآن.",
          "success",
        );
      } finally {
        if (forgotConfirmResetBtn) {
          forgotConfirmResetBtn.disabled = false;
          forgotConfirmResetBtn.innerHTML = origBtnHtml;
        }
      }
    });
  }

  // إعادة إرسال رمز استعادة كلمة المرور
  if (forgotResendBtn) {
    forgotResendBtn.addEventListener("click", async function () {
      if (!pendingResetState || forgotResendBtn.disabled) return;
      if (forgotErrorBox) forgotErrorBox.classList.add("d-none");
      if (forgotSuccessBox) forgotSuccessBox.classList.add("d-none");

      forgotResendBtn.disabled = true;
      if (forgotResendText) forgotResendText.textContent = "جاري الإرسال...";

      try {
        const newCode = generateSixDigitOtp();
        await sendResetPasswordEmailOtp(
          pendingResetState.student.email,
          newCode,
          pendingResetState.student.fullName,
        );

        pendingResetState.code = newCode;
        pendingResetState.expiresAt = Date.now() + 5 * 60 * 1000;
        pendingResetState.attempts = 0;

        if (forgotOtpInput) {
          forgotOtpInput.value = "";
          forgotOtpInput.focus();
        }
        if (forgotSuccessBox) {
          forgotSuccessBox.textContent =
            "تم إرسال رمز استعادة جديد إلى بريدك الإلكتروني.";
          forgotSuccessBox.classList.remove("d-none");
        }
        svuVibrate(25);
        playNotificationSound("success");
        startForgotResendCooldown(60);
      } catch (err) {
        console.error("Reset OTP resend failed:", err);
        if (forgotErrorBox) {
          forgotErrorBox.textContent =
            "تعذر إعادة إرسال الرمز حالياً، يرجى المحاولة بعد قليل.";
          forgotErrorBox.classList.remove("d-none");
        }
        forgotResendBtn.disabled = false;
        if (forgotResendText)
          forgotResendText.textContent = "إعادة إرسال الرمز";
      }
    });
  }

  /* ---------------------------------------------------------
     التسجيل مع التحقق عبر رمز البريد الإلكتروني (6 أرقام - 5 دقائق)
     --------------------------------------------------------- */
  const registerForm = document.getElementById("studentRegisterForm");
  const registerErrorBox = document.getElementById("registerErrorBox");

  const otpModalEl = document.getElementById("otpVerifyModal");
  const otpModal = otpModalEl
    ? bootstrap.Modal.getOrCreateInstance(otpModalEl)
    : null;
  const otpTargetEmailEl = document.getElementById("otpTargetEmail");
  const otpErrorBox = document.getElementById("otpErrorBox");
  const otpSuccessBox = document.getElementById("otpSuccessBox");
  const otpVerifyForm = document.getElementById("otpVerifyForm");
  const otpCodeInput = document.getElementById("otpCodeInput");
  const otpConfirmBtn = document.getElementById("otpConfirmBtn");
  const otpResendBtn = document.getElementById("otpResendBtn");
  const otpResendText = document.getElementById("otpResendText");

  let pendingOtpState = null;
  let otpResendTimer = null;

  const startOtpResendCooldown = function (seconds) {
    if (otpResendTimer) {
      clearInterval(otpResendTimer);
      otpResendTimer = null;
    }
    if (!otpResendBtn || !otpResendText) return;

    let remaining = seconds || 60;
    otpResendBtn.disabled = true;
    otpResendText.textContent = "إعادة الإرسال بعد " + remaining + " ثانية";

    otpResendTimer = setInterval(function () {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(otpResendTimer);
        otpResendTimer = null;
        otpResendBtn.disabled = false;
        otpResendText.textContent = "إعادة إرسال الرمز";
      } else {
        otpResendText.textContent = "إعادة الإرسال بعد " + remaining + " ثانية";
      }
    }, 1000);
  };

  // قبول الأرقام فقط وتحويل الأرقام العربية تلقائياً
  if (otpCodeInput) {
    otpCodeInput.addEventListener("input", function () {
      const clean = normalizeArabicDigits(otpCodeInput.value).replace(
        /[^\d]/g,
        "",
      );
      otpCodeInput.value = clean.slice(0, 6);
    });
  }

  if (otpModalEl && otpCodeInput) {
    otpModalEl.addEventListener("shown.bs.modal", function () {
      otpCodeInput.focus();
    });
  }

  // 1. عند الضغط على «إنشاء الحساب وإرسال رمز التفعيل»
  registerForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    registerErrorBox.classList.add("d-none");

    const fullName = document.getElementById("regFullName").value.trim();
    const studentId = document.getElementById("regStudentId").value.trim();
    const phone = document.getElementById("regPhone").value.trim();
    const emailEl = document.getElementById("regEmail");
    const email = emailEl ? emailEl.value.trim().toLowerCase() : "";
    const program = document.getElementById("regProgram").value;
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(email)) {
      registerErrorBox.textContent =
        "يرجى إدخال عنوان بريد إلكتروني صحيح لاستلام رمز التفعيل.";
      registerErrorBox.classList.remove("d-none");
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
      return;
    }

    if (password !== confirmPassword) {
      registerErrorBox.textContent = "كلمتا المرور غير متطابقتين، يرجى التأكد.";
      registerErrorBox.classList.remove("d-none");
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
      return;
    }

    const candidateData = {
      fullName: fullName,
      studentId: studentId,
      phone: phone,
      email: email,
      emailVerified: true,
      program: program,
      password: password,
    };

    // فحص مسبق لتكرار الرقم الجامعي أو الواتساب أو البريد (بما فيها حيلة Gmail) قبل إرسال أي إيميل
    if (typeof SVU_AUTH.validateBeforeRegister === "function") {
      const preCheck = SVU_AUTH.validateBeforeRegister(candidateData);
      if (!preCheck.ok) {
        registerErrorBox.textContent = preCheck.error;
        registerErrorBox.classList.remove("d-none");
        svuVibrate([40, 30, 40]);
        playNotificationSound("error");
        return;
      }
    }

    const submitBtn =
      document.getElementById("regSubmitBtn") ||
      registerForm.querySelector('button[type="submit"]');
    const originalHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span> جاري إرسال رمز التفعيل...';
    }

    try {
      const otpCode = generateSixDigitOtp();
      await sendVerificationEmailOtp(email, otpCode, fullName);

      pendingOtpState = {
        code: otpCode,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0,
        data: candidateData,
      };

      if (otpTargetEmailEl) otpTargetEmailEl.textContent = email;
      if (otpCodeInput) otpCodeInput.value = "";
      if (otpErrorBox) otpErrorBox.classList.add("d-none");
      if (otpSuccessBox) otpSuccessBox.classList.add("d-none");

      startOtpResendCooldown(60);
      svuVibrate(30);
      playNotificationSound("success");
      showToast("تم إرسال رمز التفعيل إلى بريدك الإلكتروني.", "info");

      if (otpModal) otpModal.show();
    } catch (err) {
      console.error("OTP send failed:", err);
      registerErrorBox.textContent =
        "تعذر إرسال رمز التفعيل إلى بريدك الإلكتروني. يرجى التأكد من اتصال الإنترنت والمحاولة مجدداً.";
      registerErrorBox.classList.remove("d-none");
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    }
  });

  // 2. عند الضغط على «تأكيد الرمز وإنشاء الحساب» داخل نافذة الكود
  if (otpVerifyForm) {
    otpVerifyForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (otpErrorBox) otpErrorBox.classList.add("d-none");
      if (otpSuccessBox) otpSuccessBox.classList.add("d-none");

      if (!pendingOtpState) {
        if (otpErrorBox) {
          otpErrorBox.textContent =
            "انتهت جلسة التحقق، يرجى إغلاق النافذة وإعادة المحاولة.";
          otpErrorBox.classList.remove("d-none");
        }
        return;
      }

      const enteredCode = normalizeArabicDigits(
        otpCodeInput ? otpCodeInput.value : "",
      ).replace(/[^\d]/g, "");

      if (enteredCode.length !== 6) {
        otpErrorBox.textContent = "يرجى إدخال رمز التفعيل المكوّن من 6 أرقام.";
        otpErrorBox.classList.remove("d-none");
        svuVibrate([35, 25, 35]);
        playNotificationSound("error");
        return;
      }

      if (Date.now() > pendingOtpState.expiresAt) {
        otpErrorBox.textContent =
          "انتهت صلاحية هذا الرمز (5 دقائق). اضغط على «إعادة إرسال الرمز» للحصول على رمز جديد.";
        otpErrorBox.classList.remove("d-none");
        svuVibrate([40, 30, 40]);
        playNotificationSound("error");
        return;
      }

      if (enteredCode !== pendingOtpState.code) {
        pendingOtpState.attempts += 1;
        if (pendingOtpState.attempts >= 5) {
          pendingOtpState.expiresAt = 0;
          otpErrorBox.textContent =
            "تجاوزت الحد المسموح للمحاولات الخاطئة. يرجى الضغط على «إعادة إرسال الرمز» لطلب رمز جديد.";
        } else {
          otpErrorBox.textContent =
            "رمز التفعيل غير صحيح، يرجى التأكد من الرسالة والمحاولة مجدداً.";
        }
        otpErrorBox.classList.remove("d-none");
        svuVibrate([40, 30, 40]);
        playNotificationSound("error");
        return;
      }

      const origConfirmHtml = otpConfirmBtn ? otpConfirmBtn.innerHTML : "";
      if (otpConfirmBtn) {
        otpConfirmBtn.disabled = true;
        otpConfirmBtn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-2"></span> جاري إنشاء الحساب...';
      }

      try {
        const res = await SVU_AUTH.register(pendingOtpState.data);

        if (!res.ok) {
          otpErrorBox.textContent = res.error;
          otpErrorBox.classList.remove("d-none");
          svuVibrate([40, 30, 40]);
          playNotificationSound("error");
          return;
        }

        if (otpResendTimer) {
          clearInterval(otpResendTimer);
          otpResendTimer = null;
        }
        pendingOtpState = null;
        if (otpModal) otpModal.hide();

        svuVibrate([35, 25, 50]);
        playNotificationSound("success");
        SVU_PUSH.requestPermission();
        showToast(
          "تم تفعيل بريدك وإنشاء حسابك بنجاح، أهلاً بك " +
            res.student.fullName +
            "!",
          "success",
        );
        setTimeout(function () {
          window.location.href = redirectTarget;
        }, 700);
      } finally {
        if (otpConfirmBtn) {
          otpConfirmBtn.disabled = false;
          otpConfirmBtn.innerHTML = origConfirmHtml;
        }
      }
    });
  }

  // 3. زر إعادة إرسال الرمز بعد انتهاء العدّاد
  if (otpResendBtn) {
    otpResendBtn.addEventListener("click", async function () {
      if (!pendingOtpState || otpResendBtn.disabled) return;

      if (otpErrorBox) otpErrorBox.classList.add("d-none");
      if (otpSuccessBox) otpSuccessBox.classList.add("d-none");

      otpResendBtn.disabled = true;
      if (otpResendText) otpResendText.textContent = "جاري الإرسال...";

      try {
        const newCode = generateSixDigitOtp();
        await sendVerificationEmailOtp(
          pendingOtpState.data.email,
          newCode,
          pendingOtpState.data.fullName,
        );

        pendingOtpState.code = newCode;
        pendingOtpState.expiresAt = Date.now() + 5 * 60 * 1000;
        pendingOtpState.attempts = 0;

        if (otpCodeInput) {
          otpCodeInput.value = "";
          otpCodeInput.focus();
        }
        if (otpSuccessBox) {
          otpSuccessBox.textContent =
            "تم إرسال رمز تفعيل جديد إلى بريدك الإلكتروني.";
          otpSuccessBox.classList.remove("d-none");
        }
        svuVibrate(25);
        playNotificationSound("success");
        startOtpResendCooldown(60);
      } catch (err) {
        console.error("OTP resend failed:", err);
        if (otpErrorBox) {
          otpErrorBox.textContent =
            "تعذر إعادة إرسال الرمز حالياً، يرجى المحاولة بعد قليل.";
          otpErrorBox.classList.remove("d-none");
        }
        otpResendBtn.disabled = false;
        if (otpResendText) otpResendText.textContent = "إعادة إرسال الرمز";
      }
    });
  }
}

/* ---------------------------------------------------------
3. منطق صفحة تقديم الطلب + الشريط العائم + المسودة التلقائية (order-request.html)
   --------------------------------------------------------- */
function initOrderRequestPage() {
  const authGuard = document.getElementById("orderAuthGuard");
  const mainContent = document.getElementById("orderMainContent");
  const currentStudent = SVU_AUTH.getCurrentStudent();

  if (!currentStudent) {
    authGuard.classList.remove("d-none");
    mainContent.classList.add("d-none");

    const currentPath = encodeURIComponent(
      "order-request.html" + window.location.search,
    );
    const loginLink = document.getElementById("guardLoginLink");
    const registerLink = document.getElementById("guardRegisterLink");
    if (loginLink) loginLink.href = "auth.html?redirect=" + currentPath;
    if (registerLink)
      registerLink.href = "auth.html?tab=register&redirect=" + currentPath;
    return;
  }

  authGuard.classList.add("d-none");
  mainContent.classList.remove("d-none");

  const form = document.getElementById("orderRequestForm");
  const programSelect = document.getElementById("programSelect");
  const serviceSelect = document.getElementById("serviceSelect");
  const paymentMethodSelect = document.getElementById("paymentMethod");
  const deadlineInput = document.getElementById("deadlineInput");
  const deadlineAlert = document.getElementById("deadlineAlert");
  const paymentHintBox = document.getElementById("paymentHintBox");
  const chamCashCard = document.getElementById("chamCashPaymentCard");
  const receiptInput = document.getElementById("receiptImageInput");
  const receiptPreviewWrapper = document.getElementById(
    "receiptPreviewWrapper",
  );
  const receiptPreviewImg = document.getElementById("receiptPreviewImg");
  const courseCodeInput = document.getElementById("courseCode");
  const orderDetailsInput = document.getElementById("orderDetails");
  const paymentRefInput = document.getElementById("paymentRef");

  const calcBasePrice = document.getElementById("calcBasePrice");
  const calcUrgentRow = document.getElementById("calcUrgentRow");
  const calcUrgentFee = document.getElementById("calcUrgentFee");
  const calcDiscountRow = document.getElementById("calcDiscountRow");
  const calcOfferLabel = document.getElementById("calcOfferLabel");
  const calcDiscountAmount = document.getElementById("calcDiscountAmount");
  const calcFinalPrice = document.getElementById("calcFinalPrice");
  const calcOfferBadge = document.getElementById("calcOfferBadge");

  let uploadedReceiptBase64 = "";

  // إنشاء الشريط العائم لملخص الطلب
  let floatingBar = document.getElementById("svuFloatingSummaryBar");
  if (!floatingBar) {
    floatingBar = document.createElement("div");
    floatingBar.id = "svuFloatingSummaryBar";
    floatingBar.className = "svu-floating-summary";
    floatingBar.innerHTML =
      '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
      '<div class="flex-grow-1" style="min-width:170px;">' +
      '<div class="d-flex align-items-center gap-2">' +
      '<i class="bi bi-bag-check-fill text-warning"></i>' +
      '<span id="floatSrvName" class="fw-bold small text-truncate" style="max-width:240px;">اختر الخدمة</span>' +
      "</div>" +
      '<div id="floatOrderMeta" class="text-light opacity-75" style="font-size:0.75rem;">—</div>' +
      "</div>" +
      '<div class="d-flex align-items-center gap-3">' +
      '<div class="text-end">' +
      '<div style="font-size:0.68rem;" class="text-light opacity-75">التكلفة التقديرية</div>' +
      '<div id="floatFinalPrice" class="fw-bold text-warning fs-6">0</div>' +
      "</div>" +
      '<button type="button" id="floatSubmitShortcutBtn" class="btn btn-accent btn-sm fw-bold px-3 py-2 text-nowrap rounded-3">' +
      '<i class="bi bi-send-check me-1"></i> تثبيت الطلب</button>' +
      "</div></div>";
    document.body.appendChild(floatingBar);

    document
      .getElementById("floatSubmitShortcutBtn")
      .addEventListener("click", function () {
        svuVibrate(30);
        if (form.checkValidity()) {
          form.requestSubmit();
        } else {
          form.reportValidity();
        }
      });
  }

  const updateFloatingSummary = function (priceResult) {
    const srv = SVU_SERVICES[serviceSelect.value];
    if (!srv) {
      floatingBar.classList.remove("visible");
      document.body.classList.remove("has-floating-summary");
      return;
    }

    document.getElementById("floatSrvName").textContent = srv.name;
    document.getElementById("floatFinalPrice").textContent = formatPrice(
      priceResult.finalPrice,
    );

    const metaParts = [];
    if (courseCodeInput && courseCodeInput.value.trim()) {
      metaParts.push("المادة: " + courseCodeInput.value.trim());
    }
    if (deadlineInput.value) {
      const days = getDaysRemaining(deadlineInput.value);
      metaParts.push(
        priceResult.isUrgent
          ? "تسليم مستعجل (" + Math.max(0, days) + " يوم)"
          : "التسليم خلال " + Math.max(0, days) + " يوم",
      );
    } else {
      metaParts.push("حدّد موعد التسليم المطلوب");
    }
    if (priceResult.discount > 0) {
      metaParts.push("حسم مفعّل");
    }

    document.getElementById("floatOrderMeta").textContent =
      metaParts.join(" • ");
    floatingBar.classList.add("visible");
    document.body.classList.add("has-floating-summary");
  };

  // حفظ واستعادة مسودة الطلب تلقائياً
  const saveOrderDraft = function () {
    try {
      const draft = {
        studentAccountId: currentStudent.id,
        program: programSelect.value,
        service: serviceSelect.value,
        courseCode: courseCodeInput ? courseCodeInput.value : "",
        deadline: deadlineInput.value,
        details: orderDetailsInput ? orderDetailsInput.value : "",
        paymentMethod: paymentMethodSelect.value,
        paymentRef: paymentRefInput ? paymentRefInput.value : "",
        savedAt: Date.now(),
      };
      localStorage.setItem(SVU_ORDER_DRAFT_KEY, JSON.stringify(draft));
    } catch (e) {}
  };

  const clearOrderDraft = function () {
    try {
      localStorage.removeItem(SVU_ORDER_DRAFT_KEY);
    } catch (e) {}
    const draftNotice = document.getElementById("svuDraftRestoredNotice");
    if (draftNotice) draftNotice.remove();
  };

  const restoreOrderDraftIfAny = function (preselectedService) {
    try {
      const raw = localStorage.getItem(SVU_ORDER_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (!draft || draft.studentAccountId !== currentStudent.id) return;

      const hasContent = Boolean(
        draft.service || draft.courseCode || draft.details || draft.paymentRef,
      );
      if (!hasContent) return;

      if (draft.program && SVU_PROGRAMS[draft.program]) {
        programSelect.value = draft.program;
      }
      if (
        !preselectedService &&
        draft.service &&
        SVU_SERVICES[draft.service] &&
        SVU_SERVICES[draft.service].active !== false
      ) {
        serviceSelect.value = draft.service;
      }
      if (draft.courseCode && courseCodeInput) {
        courseCodeInput.value = draft.courseCode;
      }
      if (draft.deadline && deadlineInput) {
        const minDate = deadlineInput.getAttribute("min");
        if (!minDate || draft.deadline >= minDate) {
          deadlineInput.value = draft.deadline;
        }
      }
      if (draft.details && orderDetailsInput) {
        orderDetailsInput.value = draft.details;
      }
      if (draft.paymentMethod && SVU_PAYMENT_METHODS[draft.paymentMethod]) {
        paymentMethodSelect.value = draft.paymentMethod;
      }
      if (draft.paymentRef && paymentRefInput) {
        paymentRefInput.value = draft.paymentRef;
      }

      if (!document.getElementById("svuDraftRestoredNotice")) {
        const notice = document.createElement("div");
        notice.id = "svuDraftRestoredNotice";
        notice.className =
          "alert alert-info border-0 rounded-3 py-2 px-3 small d-flex justify-content-between align-items-center gap-2 mb-3";
        notice.innerHTML =
          '<span><i class="bi bi-cloud-check-fill me-1"></i> تم استرجاع مسودة طلبك المحفوظة تلقائياً.</span>' +
          '<button type="button" id="clearOrderDraftBtn" class="btn btn-sm btn-outline-secondary py-0 px-2">مسح المسودة</button>';
        form.prepend(notice);
        document
          .getElementById("clearOrderDraftBtn")
          .addEventListener("click", function () {
            clearOrderDraft();
            form.reset();
            fillStudentInfo();
            renderPaymentDetails();
            updateCalculator();
            showToast("تم مسح المسودة.", "info");
          });
      }
    } catch (e) {}
  };

  const populateOrderDropdowns = function () {
    const prevProg = programSelect.value;
    const prevSrv = serviceSelect.value;

    programSelect.innerHTML =
      '<option value="" disabled selected>اختر الفرع الدراسي...</option>';
    Object.entries(SVU_PROGRAMS).forEach(function (entry) {
      const opt = document.createElement("option");
      opt.value = entry[0];
      opt.textContent = entry[1].name;
      programSelect.appendChild(opt);
    });

    serviceSelect.innerHTML =
      '<option value="" disabled selected>اختر نوع الخدمة...</option>';
    SVU_CATALOG.getActiveServices().forEach(function (entry) {
      const opt = document.createElement("option");
      opt.value = entry[0];
      opt.textContent =
        entry[1].name + " (" + formatPrice(entry[1].basePrice) + ")";
      serviceSelect.appendChild(opt);
    });

    if (prevProg && SVU_PROGRAMS[prevProg]) programSelect.value = prevProg;
    if (
      prevSrv &&
      SVU_SERVICES[prevSrv] &&
      SVU_SERVICES[prevSrv].active !== false
    ) {
      serviceSelect.value = prevSrv;
    }
  };

  populateOrderDropdowns();

  Object.entries(SVU_PAYMENT_METHODS).forEach(function (entry) {
    const opt = document.createElement("option");
    opt.value = entry[0];
    opt.textContent = entry[1].name;
    paymentMethodSelect.appendChild(opt);
  });

  const fillStudentInfo = function () {
    const latestStudent = SVU_AUTH.getCurrentStudent() || currentStudent;
    document.getElementById("bannerStudentName").textContent =
      latestStudent.fullName;
    document.getElementById("bannerStudentId").textContent =
      latestStudent.studentId;
    document.getElementById("studentName").value = latestStudent.fullName;
    document.getElementById("studentId").value = latestStudent.studentId;
    document.getElementById("studentPhone").value = latestStudent.phone;
    if (latestStudent.program && SVU_PROGRAMS[latestStudent.program]) {
      programSelect.value = latestStudent.program;
    }
  };
  fillStudentInfo();

  const todayStr = new Date().toISOString().split("T")[0];
  deadlineInput.setAttribute("min", todayStr);

  const urlParams = new URLSearchParams(window.location.search);
  const preselectedService = urlParams.get("service");
  if (
    preselectedService &&
    SVU_SERVICES[preselectedService] &&
    SVU_SERVICES[preselectedService].active !== false
  ) {
    serviceSelect.value = preselectedService;
  }

  const updateCalculator = function () {
    const result = calculateOrderPrice(
      programSelect.value,
      serviceSelect.value,
      deadlineInput.value,
    );

    calcBasePrice.textContent = formatPrice(result.basePrice);
    calcFinalPrice.textContent = formatPrice(result.finalPrice);

    if (result.isUrgent && result.urgentFee > 0) {
      calcUrgentRow.classList.remove("d-none");
      calcUrgentFee.textContent = "+ " + formatPrice(result.urgentFee);
      deadlineAlert.innerHTML =
        '<span class="text-danger fw-semibold"><i class="bi bi-alarm-fill"></i> موعد تسليم مستعجل - تم إضافة أولوية تنفيذ.</span>';
    } else {
      calcUrgentRow.classList.add("d-none");
      if (deadlineInput.value) {
        const days = getDaysRemaining(deadlineInput.value);
        deadlineAlert.innerHTML =
          '<span class="text-success"><i class="bi bi-calendar-check"></i> متبقي ' +
          days +
          " يوم على التسليم.</span>";
      } else {
        deadlineAlert.textContent = "";
      }
    }

    if (result.discount > 0 && result.basePrice > 0) {
      calcDiscountRow.classList.remove("d-none");
      calcOfferLabel.innerHTML = '<i class="bi bi-stars"></i> عرض خاص:';
      calcDiscountAmount.textContent = "- " + formatPrice(result.discount);
      calcOfferBadge.classList.remove("d-none");
      calcOfferBadge.innerHTML =
        '<i class="bi bi-patch-check-fill me-1"></i> ' +
        escapeHtml(result.offerNote);
    } else {
      calcDiscountRow.classList.add("d-none");
      calcOfferBadge.classList.add("d-none");
    }

    updateFloatingSummary(result);
    return result;
  };

  const renderPaymentDetails = function () {
    const selectedMethod = paymentMethodSelect.value;
    const settings = SVU_PAYMENT_SETTINGS.get();

    if (selectedMethod === "chamcash") {
      chamCashCard.classList.remove("d-none");
      paymentHintBox.classList.add("d-none");

      document.getElementById("chamAccountNameDisplay").textContent =
        settings.chamCashAccountName || SVU_CONFIG.brandName;
      document.getElementById("chamCodeDisplay").value =
        settings.chamCashCode || "";
      document.getElementById("chamNoteDisplay").textContent =
        settings.chamCashNote || "";

      const barcodeWrapper = document.getElementById("chamBarcodeWrapper");
      const barcodeImg = document.getElementById("chamBarcodeImg");

      if (settings.chamCashBarcodeImage) {
        barcodeImg.src = settings.chamCashBarcodeImage;
        barcodeWrapper.classList.remove("d-none");
      } else {
        barcodeWrapper.classList.add("d-none");
      }
    } else if (selectedMethod && SVU_PAYMENT_METHODS[selectedMethod]) {
      chamCashCard.classList.add("d-none");
      paymentHintBox.classList.remove("d-none");
      const pm = SVU_PAYMENT_METHODS[selectedMethod];
      paymentHintBox.innerHTML =
        '<i class="bi bi-wallet2 me-1"></i> <strong>' +
        pm.name +
        ":</strong> " +
        pm.details +
        '<div class="mt-1 fw-semibold">' +
        escapeHtml(settings.transferRecipientInfo) +
        "</div>";
    } else {
      chamCashCard.classList.add("d-none");
      paymentHintBox.classList.add("d-none");
    }
  };

  // استعادة المسودة ثم تحديث الحاسبة وتفاصيل الدفع
  restoreOrderDraftIfAny(preselectedService);
  renderPaymentDetails();
  updateCalculator();

  programSelect.addEventListener("change", function () {
    updateCalculator();
    saveOrderDraft();
  });
  serviceSelect.addEventListener("change", function () {
    svuVibrate(20);
    updateCalculator();
    saveOrderDraft();
  });
  deadlineInput.addEventListener("change", function () {
    updateCalculator();
    saveOrderDraft();
  });
  paymentMethodSelect.addEventListener("change", function () {
    renderPaymentDetails();
    saveOrderDraft();
  });
  if (courseCodeInput) {
    courseCodeInput.addEventListener("input", function () {
      updateFloatingSummary(
        calculateOrderPrice(
          programSelect.value,
          serviceSelect.value,
          deadlineInput.value,
        ),
      );
      saveOrderDraft();
    });
  }
  if (orderDetailsInput)
    orderDetailsInput.addEventListener("input", saveOrderDraft);
  if (paymentRefInput)
    paymentRefInput.addEventListener("input", saveOrderDraft);

  window.addEventListener("svu:catalog-updated", function () {
    populateOrderDropdowns();
    updateCalculator();
  });
  window.addEventListener("svu:settings-updated", renderPaymentDetails);

  const copyChamBtn = document.getElementById("copyChamCodeBtn");
  if (copyChamBtn) {
    copyChamBtn.addEventListener("click", function () {
      const codeInput = document.getElementById("chamCodeDisplay");
      if (!codeInput || !codeInput.value) return;
      svuCopyText(codeInput.value, "تم نسخ رمز حساب شام كاش بنجاح!");
    });
  }

  receiptInput.addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) {
      uploadedReceiptBase64 = "";
      receiptPreviewWrapper.classList.add("d-none");
      return;
    }

    compressImageToDataURL(file, 650, 0.72)
      .then(function (dataUrl) {
        uploadedReceiptBase64 = dataUrl;
        receiptPreviewImg.src = dataUrl;
        receiptPreviewWrapper.classList.remove("d-none");
      })
      .catch(function () {
        showToast(
          "تعذر قراءة صورة الإشعار، يرجى اختيار صورة صالحة.",
          "warning",
        );
      });
  });

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const policyCheck = document.getElementById("policyAgreeCheck");
    if (policyCheck && !policyCheck.checked) {
      showToast(
        "يرجى الموافقة على سياسة الدفع والإلغاء قبل تثبيت الطلب.",
        "warning",
      );
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
      policyCheck.focus();
      return;
    }

    svuVibrate(35);

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span> جاري تثبيت الطلب...';
    }

    try {
      const activeStudent = SVU_AUTH.getCurrentStudent() || currentStudent;
      const priceResult = updateCalculator();
      const taskFileEl = document.getElementById("taskFile");
      const taskFileName = taskFileEl.files[0]
        ? taskFileEl.files[0].name
        : "لم يُرفق ملف (سيُرسل عبر واتساب)";

      const orderPayload = {
        studentAccountId: activeStudent.id,
        studentName: activeStudent.fullName,
        studentId: activeStudent.studentId,
        phone: document.getElementById("studentPhone").value.trim(),
        email: activeStudent.email || "",
        program: programSelect.value,
        service: serviceSelect.value,
        courseCode: document.getElementById("courseCode").value.trim(),
        details: document.getElementById("orderDetails").value.trim(),
        deadline: deadlineInput.value,
        paymentMethod: paymentMethodSelect.value,
        paymentRef: document.getElementById("paymentRef").value.trim(),
        receiptImage: uploadedReceiptBase64,
        taskFileName: taskFileName,
        price: priceResult.finalPrice,
        policyAgreed: true,
      };

      const createdOrder = await SVU_DB.createOrder(orderPayload);

      svuVibrate([35, 30, 55]);
      playNotificationSound("success");
      clearOrderDraft();
      updateActiveOrdersNavBadge();
      showStatusPopupNotification(
        "pending",
        createdOrder.id,
        "تم تسجيل طلبك بنجاح وهو الآن قيد المراجعة.",
      );

      const progName = SVU_PROGRAMS[createdOrder.program]
        ? SVU_PROGRAMS[createdOrder.program].name
        : createdOrder.program;
      const srvName = SVU_SERVICES[createdOrder.service]
        ? SVU_SERVICES[createdOrder.service].name
        : createdOrder.service;
      const payName = SVU_PAYMENT_METHODS[createdOrder.paymentMethod]
        ? SVU_PAYMENT_METHODS[createdOrder.paymentMethod].name
        : createdOrder.paymentMethod;

      const waMessage = [
        "مرحباً منصة " + SVU_CONFIG.brandName + "، أرغب بتأكيد طلبي الجديد:",
        "• رقم الطلب: " + createdOrder.id,
        "• اسم الطالب: " +
          createdOrder.studentName +
          " (" +
          createdOrder.studentId +
          ")",
        "• الفرع: " + progName,
        "• الخدمة: " + srvName,
        "• المادة: " + createdOrder.courseCode,
        "• تاريخ التسليم المطلوب: " + createdOrder.deadline,
        "• التكلفة التقديرية: " + formatPrice(createdOrder.price),
        "• طريقة الدفع: " + payName,
        "• رقم الإشعار: " + createdOrder.paymentRef,
      ].join("\n");

      const waLink =
        "https://wa.me/" +
        SVU_CONFIG.whatsappNumber +
        "?text=" +
        encodeURIComponent(waMessage);

      const modalOrderIdEl = document.getElementById("modalOrderId");
      modalOrderIdEl.textContent = createdOrder.id;
      modalOrderIdEl.style.cursor = "pointer";
      modalOrderIdEl.title = "اضغط لنسخ رقم الطلب";
      modalOrderIdEl.onclick = function () {
        svuCopyText(createdOrder.id, "تم نسخ رقم الطلب " + createdOrder.id);
      };

      document.getElementById("modalWhatsappConfirmBtn").href = waLink;
      document.getElementById("modalTrackBtn").href = "student-dashboard.html";

      const trackBtn = document.getElementById("modalTrackBtn");
      if (trackBtn && trackBtn.parentElement) {
        let receiptBtn = document.getElementById("modalDownloadReceiptBtn");
        if (!receiptBtn) {
          receiptBtn = document.createElement("button");
          receiptBtn.type = "button";
          receiptBtn.id = "modalDownloadReceiptBtn";
          receiptBtn.className = "btn btn-outline-primary fw-bold rounded-3";
          receiptBtn.innerHTML =
            '<i class="bi bi-receipt-cutoff me-1"></i> حفظ إيصال الطلب كصورة';
          trackBtn.parentElement.appendChild(receiptBtn);
        }
        receiptBtn.onclick = function () {
          downloadOrderReceiptImage(createdOrder);
        };

        let calBtn = document.getElementById("modalAddCalendarBtn");
        if (!calBtn) {
          calBtn = document.createElement("button");
          calBtn.type = "button";
          calBtn.id = "modalAddCalendarBtn";
          calBtn.className = "btn btn-outline-secondary fw-bold rounded-3";
          calBtn.innerHTML =
            '<i class="bi bi-calendar-plus me-1"></i> أضف موعد التسليم لتقويم الموبايل';
          trackBtn.parentElement.appendChild(calBtn);
        }
        calBtn.onclick = function () {
          downloadOrderCalendarEvent(createdOrder);
        };
      }

      const successModal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("orderSuccessModal"),
      );
      successModal.show();

      form.reset();
      fillStudentInfo();
      uploadedReceiptBase64 = "";
      receiptPreviewWrapper.classList.add("d-none");
      chamCashCard.classList.add("d-none");
      paymentHintBox.classList.add("d-none");
      updateCalculator();
    } catch (err) {
      console.error("Create order failed:", err);
      svuVibrate([50, 30, 50]);
      playNotificationSound("error");
      showToast(
        "تعذر إرسال الطلب إلى قاعدة البيانات، يرجى التحقق من الإنترنت والمحاولة مجدداً.",
        "danger",
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
    }
  });
}

/* ---------------------------------------------------------
4. منطق لوحة متابعة طلبات الطالب + العداد الحي + التقويم (student-dashboard.html)
   --------------------------------------------------------- */
function initStudentDashboardPage() {
  const authGuard = document.getElementById("dashboardAuthGuard");
  const mainContent = document.getElementById("dashboardMainContent");
  const currentStudent = SVU_AUTH.getCurrentStudent();

  if (!currentStudent) {
    authGuard.classList.remove("d-none");
    mainContent.classList.add("d-none");
    return;
  }

  authGuard.classList.add("d-none");
  mainContent.classList.remove("d-none");

  SVU_PUSH.requestPermission();

  const updateStudentHeader = function (stu) {
    const progName = SVU_PROGRAMS[stu.program]
      ? SVU_PROGRAMS[stu.program].name
      : stu.program;
    const greet = getTimeGreeting(stu.fullName);
    const nameEl = document.getElementById("dashStudentName");
    if (nameEl) {
      nameEl.innerHTML =
        '<i class="bi ' +
        greet.icon +
        ' text-warning me-2"></i>' +
        escapeHtml(greet.fullText);
    }
    const metaEl = document.getElementById("dashStudentMeta");
    if (metaEl) {
      metaEl.textContent = "الرقم الجامعي: " + stu.studentId + " • " + progName;
    }
  };
  updateStudentHeader(currentStudent);

  const container = document.getElementById("studentOrdersContainer");
  const filterInput = document.getElementById("dashFilterInput");

  // حقن القائمة المنسدلة لاختيار معيار البحث فقط إذا لم تكن موجودة بالـ HTML
  let searchBySelect = document.getElementById("dashSearchBy");
  if (filterInput && !searchBySelect) {
    searchBySelect = document.createElement("select");
    searchBySelect.id = "dashSearchBy";
    searchBySelect.className = "form-select form-select-sm";
    searchBySelect.style.maxWidth = "135px";
    searchBySelect.style.flex = "0 0 auto";
    searchBySelect.innerHTML =
      '<option value="id">رقم الطلب</option>' +
      '<option value="course">المادة</option>' +
      '<option value="service">نوع الخدمة</option>' +
      '<option value="paymentRef">رقم الإشعار</option>' +
      '<option value="all">الكل</option>';

    if (
      filterInput.parentElement &&
      filterInput.parentElement.classList.contains("input-group")
    ) {
      filterInput.parentElement.insertBefore(searchBySelect, filterInput);
    } else if (filterInput.parentElement) {
      const wrapper = document.createElement("div");
      wrapper.className = "input-group input-group-sm";
      filterInput.parentElement.insertBefore(wrapper, filterInput);
      wrapper.appendChild(searchBySelect);
      wrapper.appendChild(filterInput);
    }
  }

  const updateDashSearchPlaceholder = function () {
    if (!filterInput || !searchBySelect) return;
    const placeholders = {
      id: "أدخل رقم الطلب بدقة (مثال: 2 أو #2)...",
      course: "ابحث برمز أو اسم المادة...",
      service: "ابحث بنوع الخدمة...",
      paymentRef: "ابحث برقم الإشعار أو الحوالة...",
      all: "بحث شامل في طلباتك...",
    };
    filterInput.placeholder =
      placeholders[searchBySelect.value] || "ابحث في طلباتك...";
  };
  updateDashSearchPlaceholder();

  const cancelModalEl = document.getElementById("cancelOrderModal");
  const cancelModal = cancelModalEl
    ? bootstrap.Modal.getOrCreateInstance(cancelModalEl)
    : null;
  const confirmCancelBtn = document.getElementById("confirmCancelOrderBtn");
  let pendingCancelOrderId = null;

  const renderMyOrders = function () {
    const activeStudent = SVU_AUTH.getCurrentStudent() || currentStudent;
    const allMyOrders = SVU_DB.getOrdersByStudent(activeStudent);

    document.getElementById("statMyTotal").textContent = allMyOrders.length;
    document.getElementById("statMyPending").textContent = allMyOrders.filter(
      function (o) {
        return o.status === "pending" || o.status === "paid";
      },
    ).length;
    document.getElementById("statMyProgress").textContent = allMyOrders.filter(
      function (o) {
        return o.status === "progress";
      },
    ).length;
    document.getElementById("statMyDone").textContent = allMyOrders.filter(
      function (o) {
        return o.status === "done";
      },
    ).length;

    const rawQuery = String(filterInput ? filterInput.value : "").trim();
    const searchMode = searchBySelect ? searchBySelect.value : "id";
    const filtered = rawQuery
      ? allMyOrders.filter(function (o) {
          return matchesStudentOrderSearch(o, rawQuery, searchMode);
        })
      : allMyOrders;

    if (filtered.length === 0) {
      if (_svuCountdownInterval) {
        clearInterval(_svuCountdownInterval);
        _svuCountdownInterval = null;
      }
      container.innerHTML =
        '<div class="col-12"><div class="dash-surface-card p-4 p-md-5 text-center">' +
        '<i class="bi bi-inbox display-4 text-primary opacity-50 mb-3 d-block"></i>' +
        '<h5 class="fw-bold mb-2">' +
        (rawQuery
          ? "لا توجد طلبات مطابقة للفلتر"
          : "لا توجد طلبات مسجلة في حسابك بعد") +
        "</h5>" +
        '<p class="text-muted small mb-4">' +
        (rawQuery
          ? "تأكّد من اختيار معيار البحث الصحيح من القائمة أو امسح خانة البحث."
          : "ابدأ الآن بتقديم أول طلب خدمة أكاديمية وسيظهر هنا فوراً لمتابعته.") +
        "</p>" +
        '<div><a href="order-request.html" class="btn btn-accent px-4 rounded-3 svu-haptic-btn"><i class="bi bi-send-check me-1"></i> تقديم طلب جديد</a></div>' +
        "</div></div>";
      return;
    }

    container.innerHTML = filtered
      .map(function (order) {
        return buildStudentOrderCard(order);
      })
      .join("");

    // تشغيل العدادات التنازلية الحية كل ثانية
    startLiveCountdowns();

    // نسخ رقم الطلب بضغطة واحدة
    container.querySelectorAll(".svu-copy-id-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        svuCopyText(
          btn.dataset.orderid,
          "تم نسخ رقم الطلب " + btn.dataset.orderid + " بنجاح!",
        );
      });
    });

    // إضافة موعد التسليم لتقويم الموبايل (.ics)
    container.querySelectorAll(".btn-add-calendar").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const order = SVU_DB.getOrderById(btn.dataset.orderid);
        if (order) downloadOrderCalendarEvent(order);
      });
    });

    container
      .querySelectorAll(".btn-download-solution")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          svuVibrate(30);
          handleSolutionDownload(
            btn.dataset.filename || "Solution.pdf",
            btn.dataset.link || "",
            btn.dataset.orderid,
          );
        });
      });

    container.querySelectorAll(".btn-download-receipt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        svuVibrate(25);
        const order = SVU_DB.getOrderById(btn.dataset.orderid);
        if (order) downloadOrderReceiptImage(order);
      });
    });

    container.querySelectorAll(".btn-cancel-order").forEach(function (btn) {
      btn.addEventListener("click", function () {
        svuVibrate(25);
        pendingCancelOrderId = btn.dataset.orderid;
        document.getElementById("cancelModalOrderId").textContent =
          pendingCancelOrderId;
        document.getElementById("cancelReasonInput").value = "";
        if (cancelModal) cancelModal.show();
      });
    });

    // تفعيل اختيار نجوم التقييم
    container.querySelectorAll(".btn-star-pick").forEach(function (btn) {
      btn.addEventListener("click", function () {
        svuVibrate(15);
        const orderId = btn.dataset.orderid;
        const val = Number(btn.dataset.star);
        const box = container.querySelector(
          '.rating-box[data-orderid="' + orderId + '"]',
        );
        if (!box) return;
        box.dataset.selected = String(val);
        box.querySelectorAll(".btn-star-pick").forEach(function (b) {
          const s = Number(b.dataset.star);
          b.innerHTML =
            s <= val
              ? '<i class="bi bi-star-fill text-warning"></i>'
              : '<i class="bi bi-star text-warning"></i>';
        });
      });
    });

    // إرسال التقييم وحفظه في Firebase
    container.querySelectorAll(".btn-submit-rating").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const activeStu = SVU_AUTH.getCurrentStudent() || currentStudent;
        const orderId = btn.dataset.orderid;
        const box = container.querySelector(
          '.rating-box[data-orderid="' + orderId + '"]',
        );
        if (!box) return;
        const stars = Number(box.dataset.selected || 0);
        if (stars < 1 || stars > 5) {
          showToast("يرجى اختيار عدد النجوم أولاً (من 1 إلى 5).", "warning");
          return;
        }
        const comment = box.querySelector(".rating-comment-input").value.trim();
        SVU_DB.updateOrder(
          orderId,
          {
            rating: stars,
            ratingComment: comment,
            ratedAt: new Date().toISOString(),
          },
          "تقييم الطالب للخدمة (" +
            stars +
            "/5 نجوم)" +
            (comment ? ": " + comment : ""),
          {
            name: activeStu.fullName + " (الطالب)",
            username: activeStu.studentId,
          },
        );
        svuVibrate([25, 20, 40]);
        playNotificationSound("success");
        showToast("شكراً لتقييمك! تم حفظ تقييمك بنجاح.", "success");
        renderMyOrders();
      });
    });
  };

  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener("click", function () {
      if (!pendingCancelOrderId) return;
      const activeStu = SVU_AUTH.getCurrentStudent() || currentStudent;

      const latestOrder = SVU_DB.getOrderById(pendingCancelOrderId);
      if (
        !latestOrder ||
        (latestOrder.status !== "pending" && latestOrder.status !== "paid")
      ) {
        showToast(
          "لا يمكن إلغاء هذا الطلب لأنه دخل مرحلة الإنجاز أو اكتمل.",
          "danger",
        );
        playNotificationSound("error");
        if (cancelModal) cancelModal.hide();
        renderMyOrders();
        return;
      }

      const reason = document.getElementById("cancelReasonInput").value.trim();
      SVU_DB.updateOrder(
        pendingCancelOrderId,
        {
          status: "cancelled",
          cancelReason: reason || "إلغاء بناءً على رغبة الطالب قبل بدء العمل",
          cancelledAt: new Date().toISOString(),
        },
        "قام الطالب بإلغاء الطلب" + (reason ? " (" + reason + ")" : ""),
        {
          name: activeStu.fullName + " (الطالب)",
          username: activeStu.studentId,
        },
      );

      if (cancelModal) cancelModal.hide();
      pendingCancelOrderId = null;
      svuVibrate(35);
      playNotificationSound("status");
      showToast("تم إلغاء الطلب وتسجيله في سجل الإدارة.", "warning");
      renderMyOrders();
    });
  }

  if (filterInput) {
    filterInput.addEventListener("input", renderMyOrders);
  }
  if (searchBySelect) {
    searchBySelect.addEventListener("change", function () {
      updateDashSearchPlaceholder();
      renderMyOrders();
    });
  }
  renderMyOrders();

  window.addEventListener("svu:orders-updated", function () {
    renderMyOrders();
  });

  window.addEventListener("svu:students-updated", function () {
    const active = SVU_AUTH.getCurrentStudent();
    if (!active) {
      showToast("تم إيقاف الجلسة أو تجميد الحساب من قبل الإدارة.", "warning");
      setTimeout(function () {
        window.location.href = "auth.html";
      }, 1000);
      return;
    }
    updateStudentHeader(active);
  });
}

/* ---------------------------------------------------------
   محرك العداد التنازلي الحي لكل طلب نشط (أيام / ساعات / دقائق / ثوانٍ)
   --------------------------------------------------------- */
function getDeadlineEndTimestamp(deadlineStr) {
  if (!deadlineStr) return 0;
  const parts = String(deadlineStr).split("-");
  if (parts.length === 3) {
    return new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2]),
      23,
      59,
      59,
    ).getTime();
  }
  return new Date(deadlineStr).getTime();
}

function renderSingleCountdownElement(el) {
  const targetMs = Number(el.dataset.targetMs || 0);
  if (!targetMs) return;

  const diff = targetMs - Date.now();
  const wrapper = el.closest(".svu-countdown-wrapper");

  if (diff <= 0) {
    if (wrapper) {
      wrapper.classList.remove("is-urgent");
      wrapper.classList.add("is-overdue");
    }
    el.innerHTML =
      '<div class="text-danger fw-bold small d-flex align-items-center gap-1">' +
      '<i class="bi bi-exclamation-octagon-fill"></i> انتهى موعد التسليم المحدد — تواصل مع الدعم إن كنت بحاجة لتعديل الموعد.</div>';
    return;
  }

  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const pad = function (n) {
    return String(n).padStart(2, "0");
  };

  if (wrapper) {
    wrapper.classList.toggle("is-urgent", days <= 2);
  }

  const dEl = el.querySelector("[data-cd='d']");
  if (dEl) {
    dEl.textContent = pad(days);
    el.querySelector("[data-cd='h']").textContent = pad(hours);
    el.querySelector("[data-cd='m']").textContent = pad(mins);
    el.querySelector("[data-cd='s']").textContent = pad(secs);
  } else {
    el.innerHTML =
      '<div class="svu-countdown-grid">' +
      '<div class="svu-cd-unit"><span class="svu-cd-val" data-cd="d">' +
      pad(days) +
      '</span><span class="svu-cd-lbl">يوم</span></div>' +
      '<div class="svu-cd-unit"><span class="svu-cd-val" data-cd="h">' +
      pad(hours) +
      '</span><span class="svu-cd-lbl">ساعة</span></div>' +
      '<div class="svu-cd-unit"><span class="svu-cd-val" data-cd="m">' +
      pad(mins) +
      '</span><span class="svu-cd-lbl">دقيقة</span></div>' +
      '<div class="svu-cd-unit"><span class="svu-cd-val" data-cd="s">' +
      pad(secs) +
      '</span><span class="svu-cd-lbl">ثانية</span></div>' +
      "</div>";
  }
}

function startLiveCountdowns() {
  if (_svuCountdownInterval) {
    clearInterval(_svuCountdownInterval);
    _svuCountdownInterval = null;
  }

  const elements = document.querySelectorAll(".svu-live-countdown");
  if (elements.length === 0) return;

  const tickAll = function () {
    document
      .querySelectorAll(".svu-live-countdown")
      .forEach(renderSingleCountdownElement);
  };

  tickAll();
  _svuCountdownInterval = setInterval(tickAll, 1000);
}

/* ---------------------------------------------------------
   إنشاء وتحميل حدث تقويم الموبايل (.ics) متوافق مع أندرويد وآيفون
   --------------------------------------------------------- */
function downloadOrderCalendarEvent(order) {
  if (!order || !order.deadline) {
    showToast("لا يوجد تاريخ تسليم محدد لهذا الطلب.", "warning");
    return;
  }

  svuVibrate(30);
  const srvName = SVU_SERVICES[order.service]
    ? SVU_SERVICES[order.service].name
    : order.service;

  const dateClean = String(order.deadline).replace(/-/g, "");
  const dtStart = dateClean + "T100000";
  const dtEnd = dateClean + "T110000";
  const nowStamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const summary =
    "موعد تسليم " +
    (order.courseCode || "الخدمة") +
    " (" +
    order.id +
    ") - " +
    (SVU_CONFIG.brandName || "المرشد الأكاديمي");
  const description =
    "رقم الطلب: " +
    order.id +
    "\\nالخدمة: " +
    srvName +
    "\\nالمادة: " +
    (order.courseCode || "-") +
    "\\nمنصة " +
    (SVU_CONFIG.brandName || "المرشد الأكاديمي A+");

  const icsLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SVU Academic Advisor//Order Reminder//AR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:svu-order-" +
      String(order.id).replace(/[^a-zA-Z0-9]/g, "") +
      "@svu-advisor",
    "DTSTAMP:" + nowStamp,
    "DTSTART:" + dtStart,
    "DTEND:" + dtEnd,
    "SUMMARY:" + summary,
    "DESCRIPTION:" + description,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:تذكير: غداً موعد تسليم " + (order.courseCode || order.id),
    "END:VALARM",
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    "DESCRIPTION:تذكير عاجل: موعد تسليم " + (order.courseCode || order.id),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsLines], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download =
    "SVU_Deadline_" + String(order.id).replace(/[^a-zA-Z0-9_-]/g, "") + ".ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  playNotificationSound("success");
  showToast(
    "تم تجهيز ملف التقويم (.ics) — افتحه لإضافة التذكير إلى تقويم موبايلك!",
    "success",
  );
}

/* ---------------------------------------------------------
   بطاقة الطلب للطالب — تصميم الأصيل المبسط (نهاري + ليلي)
   --------------------------------------------------------- */
function buildStudentOrderCard(order) {
  const statusInfo = SVU_STATUSES[order.status] || SVU_STATUSES.pending;
  const currentStep = statusInfo.step;
  const statusKey = order.status || "pending";
  const isCancelled = statusKey === "cancelled";
  const canCancel = statusKey === "pending" || statusKey === "paid";
  const isReady = statusKey === "done";

  const progName = SVU_PROGRAMS[order.program]
    ? SVU_PROGRAMS[order.program].name
    : order.program;
  const srvName = SVU_SERVICES[order.service]
    ? SVU_SERVICES[order.service].name
    : order.service;
  const payName = SVU_PAYMENT_METHODS[order.paymentMethod]
    ? SVU_PAYMENT_METHODS[order.paymentMethod].name
    : order.paymentMethod;
  const daysLeft = getDaysRemaining(order.deadline);

  let deadlineBadge =
    '<span class="badge bg-light text-dark border"><i class="bi bi-calendar3 me-1"></i> ' +
    formatArabicDate(order.deadline) +
    "</span>";
  if (!isReady && !isCancelled) {
    if (daysLeft < 0) {
      deadlineBadge += ' <span class="badge bg-danger">تجاوز الموعد</span>';
    } else if (daysLeft <= 3) {
      deadlineBadge +=
        ' <span class="badge bg-danger bg-opacity-75">عاجل (' +
        daysLeft +
        " يوم)</span>";
    }
  }

  // بلوك العداد التنازلي الحي للطلبات النشطة فقط
  let liveCountdownHtml = "";
  if (!isReady && !isCancelled && order.deadline) {
    const targetMs = getDeadlineEndTimestamp(order.deadline);
    liveCountdownHtml =
      '<div class="svu-countdown-wrapper d-flex flex-wrap align-items-center justify-content-between gap-2">' +
      "<div>" +
      '<div class="fw-bold small text-primary mb-1"><i class="bi bi-stopwatch-fill me-1"></i> المتبقي على موعد التسليم النهائي</div>' +
      '<div class="svu-live-countdown" data-target-ms="' +
      targetMs +
      '"></div>' +
      "</div>" +
      '<button type="button" class="btn btn-sm btn-outline-primary fw-semibold rounded-3 btn-add-calendar" data-orderid="' +
      escapeHtml(order.id) +
      '"><i class="bi bi-calendar-plus me-1"></i> أضف لتقويم الموبايل</button>' +
      "</div>";
  }

  let progressSectionHtml = "";
  if (isCancelled) {
    progressSectionHtml =
      '<div class="alert alert-danger border-0 rounded-3 mb-3 small d-flex align-items-center gap-2">' +
      '<i class="bi bi-x-octagon-fill fs-5"></i>' +
      "<div><strong>تم إلغاء هذا الطلب.</strong>" +
      (order.cancelReason
        ? '<span class="d-block opacity-75">السبب: ' +
          escapeHtml(order.cancelReason) +
          "</span>"
        : "") +
      "</div></div>";
  } else {
    const steps = [
      { key: "pending", label: "مراجعة", step: 1 },
      { key: "paid", label: "تم الدفع", step: 2 },
      { key: "progress", label: "إنجاز", step: 3 },
      { key: "done", label: "جاهز", step: 4 },
    ];
    const progressPercent = ((currentStep - 1) / 3) * 100;

    const stepsHtml = steps
      .map(function (s) {
        const isDone = currentStep >= s.step;
        const isCurrent = currentStep === s.step;
        const circleClass = isDone
          ? "bg-primary text-white border-primary"
          : "bg-light text-muted border";
        const textClass = isCurrent
          ? "fw-bold text-primary"
          : isDone
            ? "fw-semibold"
            : "text-muted";

        return (
          '<div class="text-center" style="z-index: 2; width: 25%;">' +
          '<div class="mx-auto rounded-circle border d-flex align-items-center justify-content-center mb-1 ' +
          circleClass +
          '" style="width: 30px; height: 30px; font-size: 0.8rem;">' +
          (isDone ? '<i class="bi bi-check-lg"></i>' : s.step) +
          "</div>" +
          '<div class="' +
          textClass +
          '" style="font-size: 0.74rem;">' +
          s.label +
          "</div></div>"
        );
      })
      .join("");

    progressSectionHtml =
      '<div class="position-relative mb-3 pt-1 pb-1">' +
      '<div class="progress position-absolute start-0 end-0" style="height: 3px; top: 19px; z-index: 1; margin: 0 12%;">' +
      '<div class="progress-bar bg-primary" role="progressbar" style="width: ' +
      progressPercent +
      '%;"></div></div>' +
      '<div class="d-flex justify-content-between position-relative">' +
      stepsHtml +
      "</div></div>";
  }

  const waFollowText = encodeURIComponent(
    isCancelled
      ? "مرحباً " +
          SVU_CONFIG.brandName +
          "، قمت بإلغاء الطلب رقم " +
          order.id +
          " وأرغب بالمتابعة بخصوص الحوالة."
      : "مرحباً " +
          SVU_CONFIG.brandName +
          "، أستفسر عن حالة طلبي رقم " +
          order.id +
          " لمادة " +
          order.courseCode +
          ".",
  );

  let actionButtonsHtml = "";
  if (isReady) {
    actionButtonsHtml =
      '<button type="button" class="btn btn-success btn-sm fw-bold px-3 py-2 rounded-3 btn-download-solution" ' +
      'data-orderid="' +
      escapeHtml(order.id) +
      '" data-filename="' +
      escapeHtml(order.solutionFileName || order.id + "_Solution.pdf") +
      '" data-link="' +
      escapeHtml(order.solutionLink || "") +
      '">' +
      '<i class="bi bi-cloud-arrow-down-fill me-1"></i> تحميل الحل (' +
      escapeHtml(order.solutionFileName || "ملف الحل") +
      ")</button>";
  } else if (isCancelled) {
    actionButtonsHtml =
      '<span class="text-muted small"><i class="bi bi-slash-circle me-1"></i> الطلب متوقف وملغي.</span>';
  } else if (canCancel) {
    actionButtonsHtml =
      '<div class="d-flex flex-wrap gap-2">' +
      '<button type="button" class="btn btn-light btn-sm text-muted border px-3 py-2 rounded-3" disabled>' +
      '<i class="bi bi-lock-fill me-1"></i> التحميل عند الجهوزية</button>' +
      '<button type="button" class="btn btn-outline-danger btn-sm fw-semibold px-3 py-2 rounded-3 btn-cancel-order" data-orderid="' +
      escapeHtml(order.id) +
      '"><i class="bi bi-x-circle me-1"></i> إلغاء الطلب</button></div>';
  } else {
    actionButtonsHtml =
      '<div class="d-flex flex-wrap align-items-center gap-2">' +
      '<button type="button" class="btn btn-light btn-sm text-muted border px-3 py-2 rounded-3" disabled>' +
      '<i class="bi bi-gear-wide-connected me-1"></i> جاري التنفيذ</button>' +
      '<span class="small text-muted"><i class="bi bi-shield-check text-primary me-1"></i> بدأ العمل الفعلي</span></div>';
  }

  // صندوق التقييم للطلبات الجاهزة
  let ratingBoxHtml = "";
  if (isReady) {
    if (order.rating) {
      let starsDisplay = "";
      for (let i = 1; i <= 5; i++) {
        starsDisplay +=
          '<i class="bi ' +
          (i <= order.rating
            ? "bi-star-fill text-warning"
            : "bi-star text-muted") +
          ' me-1"></i>';
      }
      ratingBoxHtml =
        '<div class="mt-2 pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-2 small">' +
        '<div><span class="fw-bold me-2">تقييمك للخدمة:</span>' +
        starsDisplay +
        '<span class="badge bg-warning text-dark ms-1">' +
        order.rating +
        "/5</span></div>" +
        (order.ratingComment
          ? '<div class="text-muted fst-italic">"' +
            escapeHtml(order.ratingComment) +
            '"</div>'
          : "") +
        "</div>";
    } else {
      let starBtns = "";
      for (let i = 1; i <= 5; i++) {
        starBtns +=
          '<button type="button" class="btn btn-sm p-1 border-0 bg-transparent btn-star-pick" data-orderid="' +
          escapeHtml(order.id) +
          '" data-star="' +
          i +
          '" style="font-size:1.25rem;">' +
          '<i class="bi bi-star text-warning"></i></button>';
      }
      ratingBoxHtml =
        '<div class="mt-2 pt-3 border-top rating-box" data-orderid="' +
        escapeHtml(order.id) +
        '" data-selected="0">' +
        '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">' +
        '<span class="fw-bold small text-primary"><i class="bi bi-stars me-1"></i> قيّم جودة الخدمة لهذا الطلب:</span>' +
        '<div class="d-flex align-items-center">' +
        starBtns +
        "</div></div>" +
        '<div class="input-group input-group-sm">' +
        '<input type="text" class="form-control rating-comment-input" placeholder="أضف تعليقاً اختيارياً عن تجربتك..." maxlength="150" />' +
        '<button type="button" class="btn btn-warning fw-bold btn-submit-rating" data-orderid="' +
        escapeHtml(order.id) +
        '">إرسال التقييم</button>' +
        "</div></div>";
    }
  }

  return (
    '<div class="col-12"><div class="svu-order-card status-' +
    escapeHtml(statusKey) +
    (isCancelled ? " opacity-75" : "") +
    '">' +
    '<div class="svu-order-card-head flex-wrap">' +
    '<div class="d-flex align-items-center gap-2" style="min-width: 0;">' +
    '<button type="button" class="badge border-0 svu-copy-id-btn flex-shrink-0 ' +
    (isCancelled ? "bg-danger" : "bg-dark bg-opacity-75 text-white") +
    ' px-2 py-1" data-orderid="' +
    escapeHtml(order.id) +
    '" title="اضغط لنسخ رقم الطلب">' +
    escapeHtml(order.id) +
    ' <i class="bi bi-copy ms-1" style="font-size:0.7rem;"></i></button>' +
    '<div class="text-truncate fw-bold">' +
    escapeHtml(order.courseCode) +
    "</div></div>" +
    '<span class="d-inline-flex align-items-center gap-1 small fw-bold flex-shrink-0">' +
    '<i class="bi ' +
    statusInfo.icon +
    '"></i> ' +
    statusInfo.label +
    "</span></div>" +
    '<div class="svu-order-card-body p-3 p-md-4">' +
    '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2 pb-2 border-bottom">' +
    '<div class="small"><span class="fw-bold">' +
    escapeHtml(srvName) +
    '</span> <span class="text-muted">• ' +
    escapeHtml(progName) +
    "</span></div>" +
    '<strong class="text-primary">' +
    formatPrice(order.price) +
    "</strong></div>" +
    progressSectionHtml +
    liveCountdownHtml +
    '<div class="row g-2 bg-light rounded-3 p-2 p-md-3 mb-3 small border">' +
    '<div class="col-6 col-md-4"><span class="text-muted d-block" style="font-size:0.74rem;">موعد التسليم</span><div class="mt-1">' +
    deadlineBadge +
    "</div></div>" +
    '<div class="col-6 col-md-4"><span class="text-muted d-block" style="font-size:0.74rem;">الدفع / رقم الإشعار</span><strong class="d-block text-truncate">' +
    escapeHtml(payName) +
    '</strong><span class="text-muted">' +
    escapeHtml(order.paymentRef || "-") +
    "</span></div>" +
    '<div class="col-12 col-md-4"><span class="text-muted d-block" style="font-size:0.74rem;">ملف الوظيفة المرفق</span><strong class="text-truncate d-block">' +
    escapeHtml(order.taskFileName || "-") +
    "</strong></div></div>" +
    '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
    actionButtonsHtml +
    '<div class="d-flex flex-wrap gap-2">' +
    '<button type="button" class="btn btn-outline-primary btn-sm fw-semibold px-3 py-2 rounded-3 btn-download-receipt" data-orderid="' +
    escapeHtml(order.id) +
    '"><i class="bi bi-receipt-cutoff me-1"></i> إيصال</button>' +
    '<a href="https://wa.me/' +
    SVU_CONFIG.whatsappNumber +
    "?text=" +
    waFollowText +
    '" target="_blank" class="btn btn-whatsapp-solid btn-sm px-3 py-2">' +
    '<i class="bi bi-whatsapp me-1"></i> ' +
    (isCancelled ? "متابعة الحوالة" : "تواصل واتساب") +
    "</a></div></div>" +
    ratingBoxHtml +
    "</div></div></div>"
  );
}

function handleSolutionDownload(fileName, fileLink, orderId) {
  if (fileLink && fileLink !== "#") {
    if (fileLink.startsWith("data:")) {
      const a = document.createElement("a");
      a.href = fileLink;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      window.open(fileLink, "_blank");
    }
    showToast("جاري تحميل الحل النهائي للطلب " + orderId + "...", "success");
    return;
  }

  const sampleText =
    "منصة " +
    SVU_CONFIG.brandName +
    " (SVU)\nرقم الطلب: " +
    orderId +
    "\nاسم الملف: " +
    fileName +
    "\n\nهذه نسخة معاينة لملف الحل النهائي.";
  const blob = new Blob([sampleText], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.replace(/\.[^/.]+$/, "") + "_Preview.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("تم تنزيل ملف الحل (" + fileName + ") بنجاح", "success");
}

/* ---------------------------------------------------------
   توليد وتحميل إيصال الطلب كصورة PNG احترافية
   --------------------------------------------------------- */
function downloadOrderReceiptImage(order) {
  const progName = SVU_PROGRAMS[order.program]
    ? SVU_PROGRAMS[order.program].name
    : order.program;
  const srvName = SVU_SERVICES[order.service]
    ? SVU_SERVICES[order.service].name
    : order.service;
  const payName = SVU_PAYMENT_METHODS[order.paymentMethod]
    ? SVU_PAYMENT_METHODS[order.paymentMethod].name
    : order.paymentMethod;
  const statusLabel = SVU_STATUSES[order.status]
    ? SVU_STATUSES[order.status].label
    : order.status;

  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 920;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#0f2942";
  ctx.fillRect(0, 0, canvas.width, 165);

  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(0, 165, canvas.width, 8);

  ctx.direction = "rtl";
  ctx.textAlign = "center";

  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 36px Tahoma, Arial, sans-serif";
  ctx.fillText(SVU_CONFIG.brandName || "المرشد الأكاديمي A+", 360, 72);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "22px Tahoma, Arial, sans-serif";
  ctx.fillText("إيصال تثبيت طلب خدمة أكاديمية (SVU)", 360, 122);

  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(45, 205, 630, 82);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(45, 205, 630, 82);

  ctx.textAlign = "right";
  ctx.fillStyle = "#0f2942";
  ctx.font = "bold 28px Tahoma, Arial, sans-serif";
  ctx.fillText("رقم الطلب: " + order.id, 650, 256);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0d6efd";
  ctx.font = "bold 24px Tahoma, Arial, sans-serif";
  ctx.fillText(statusLabel, 70, 256);

  const rows = [
    ["اسم الطالب", order.studentName || "-"],
    ["الرقم الجامعي", order.studentId || "-"],
    ["الفرع الدراسي", progName || "-"],
    ["نوع الخدمة", srvName || "-"],
    ["المادة / الرمز", order.courseCode || "-"],
    ["تاريخ التسليم المطلوب", formatArabicDate(order.deadline)],
    ["طريقة الدفع", payName || "-"],
    ["رقم الإشعار / الحوالة", order.paymentRef || "-"],
    ["تاريخ الطلب", formatArabicDate(order.createdAt)],
  ];

  let y = 335;
  rows.forEach(function (row) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#64748b";
    ctx.font = "20px Tahoma, Arial, sans-serif";
    ctx.fillText(row[0] + ":", 660, y);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 20px Tahoma, Arial, sans-serif";
    ctx.fillText(String(row[1] || "-").slice(0, 38), 60, y);

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(55, y + 16);
    ctx.lineTo(665, y + 16);
    ctx.stroke();

    y += 48;
  });

  ctx.fillStyle = "#0f2942";
  ctx.fillRect(45, y + 12, 630, 74);

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px Tahoma, Arial, sans-serif";
  ctx.fillText("التكلفة الإجمالية:", 650, y + 58);

  ctx.textAlign = "left";
  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 28px Tahoma, Arial, sans-serif";
  ctx.fillText(formatPrice(order.price), 70, y + 58);

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "18px Tahoma, Arial, sans-serif";
  ctx.fillText(
    "للاستفسار والمتابعة عبر واتساب: " + (SVU_CONFIG.whatsappNumber || ""),
    360,
    892,
  );

  const link = document.createElement("a");
  link.download =
    "SVU_Receipt_" + String(order.id).replace(/[^a-zA-Z0-9_-]/g, "") + ".png";
  link.href = canvas.toDataURL("image/png");
  document.body.appendChild(link);
  link.click();
  link.remove();

  playNotificationSound("success");
  showToast("تم حفظ إيصال الطلب كصورة بنجاح!", "success");
}

/* ---------------------------------------------------------
   نافذة تعديل بيانات الطالب + إضافة وتوثيق البريد الإلكتروني (Profile Modal)
   --------------------------------------------------------- */
function openStudentProfileModal() {
  const student = SVU_AUTH.getCurrentStudent();
  if (!student) return;

  const stopProfEmailResendTimer = function () {
    if (_profEmailResendTimer) {
      clearInterval(_profEmailResendTimer);
      _profEmailResendTimer = null;
    }
  };

  const syncProfileEmailUI = function () {
    const activeStu = SVU_AUTH.getCurrentStudent() || student;
    const emailInput = document.getElementById("profEmail");
    const statusBadge = document.getElementById("profEmailStatusBadge");
    const sendBtn = document.getElementById("profSendEmailOtpBtn");
    const otpBox = document.getElementById("profEmailOtpBox");
    const verifiedHint = document.getElementById("profEmailVerifiedNote");
    if (!emailInput || !statusBadge || !sendBtn) return;

    const currentVal = emailInput.value.trim().toLowerCase();
    const savedEmail = String(activeStu.email || "")
      .trim()
      .toLowerCase();
    const isAlreadySavedVerified = Boolean(
      savedEmail && currentVal === savedEmail && activeStu.emailVerified,
    );
    const isNewlyVerified = Boolean(
      _profEmailOtpState &&
      _profEmailOtpState.verifiedEmail &&
      _profEmailOtpState.verifiedEmail === currentVal,
    );

    if (isAlreadySavedVerified || isNewlyVerified) {
      statusBadge.className =
        "badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill";
      statusBadge.innerHTML =
        '<i class="bi bi-patch-check-fill me-1"></i> موثّق';
      sendBtn.classList.add("d-none");
      if (otpBox) otpBox.classList.add("d-none");
      if (verifiedHint) {
        verifiedHint.classList.toggle("d-none", !isNewlyVerified);
      }
      return;
    }

    if (verifiedHint) verifiedHint.classList.add("d-none");

    if (!currentVal) {
      statusBadge.className =
        "badge bg-secondary bg-opacity-10 text-secondary border rounded-pill";
      statusBadge.textContent = "غير مضاف";
      sendBtn.classList.remove("d-none");
      if (!_profEmailResendTimer) {
        sendBtn.disabled = false;
        sendBtn.innerHTML = '<i class="bi bi-send me-1"></i> إرسال الرمز';
      }
      if (otpBox) otpBox.classList.add("d-none");
      return;
    }

    statusBadge.className =
      "badge bg-warning bg-opacity-25 text-dark border border-warning rounded-pill";
    statusBadge.textContent = "بحاجة لتوثيق";
    sendBtn.classList.remove("d-none");
    if (!_profEmailResendTimer) {
      sendBtn.disabled = false;
      sendBtn.innerHTML = '<i class="bi bi-send me-1"></i> إرسال الرمز';
    }

    if (_profEmailOtpState && _profEmailOtpState.email !== currentVal) {
      _profEmailOtpState = null;
      if (otpBox) otpBox.classList.add("d-none");
    }
  };

  let modalEl = document.getElementById("studentProfileModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "studentProfileModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered">' +
      '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
      '<div class="modal-header border-bottom py-3">' +
      '<h5 class="modal-title fw-bold"><i class="bi bi-person-gear text-warning me-1"></i> تعديل بياناتي</h5>' +
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>' +
      "</div>" +
      '<form id="studentProfileForm">' +
      '<div class="modal-body p-4">' +
      '<div id="profErrorBox" class="alert alert-danger py-2 px-3 small d-none"></div>' +
      '<div class="mb-3">' +
      '<label class="form-label small fw-semibold">الرقم الجامعي</label>' +
      '<input type="text" id="profStudentId" class="form-control" disabled />' +
      '<div class="form-text small">الرقم الجامعي ثابت ومرتبط بطلباتك ولا يمكن تغييره.</div>' +
      "</div>" +
      '<div class="mb-3">' +
      '<label for="profFullName" class="form-label small fw-semibold">الاسم الكامل <span class="text-danger">*</span></label>' +
      '<input type="text" id="profFullName" class="form-control" required />' +
      "</div>" +
      '<div class="mb-3">' +
      '<label for="profPhone" class="form-label small fw-semibold">رقم الواتساب <span class="text-danger">*</span></label>' +
      '<input type="tel" id="profPhone" class="form-control" dir="ltr" required />' +
      "</div>" +
      '<div class="mb-3">' +
      '<div class="d-flex align-items-center justify-content-between mb-1">' +
      '<label for="profEmail" class="form-label small fw-semibold mb-0">البريد الإلكتروني (لاستعادة كلمة المرور والإشعارات)</label>' +
      '<span id="profEmailStatusBadge" class="badge bg-secondary bg-opacity-10 text-secondary border rounded-pill" style="font-size:0.7rem;">غير مضاف</span>' +
      "</div>" +
      '<div class="input-group">' +
      '<input type="email" id="profEmail" class="form-control" dir="ltr" placeholder="example@gmail.com" autocomplete="email" />' +
      '<button type="button" id="profSendEmailOtpBtn" class="btn btn-outline-primary btn-sm fw-semibold text-nowrap"><i class="bi bi-send me-1"></i> إرسال الرمز</button>' +
      "</div>" +
      '<div id="profEmailVerifiedNote" class="text-success small fw-semibold mt-1 d-none"><i class="bi bi-check-circle-fill me-1"></i> تم التحقق من بريدك الإلكتروني! اضغط «حفظ التعديلات» بالأسفل لتثبيته في حسابك.</div>' +
      '<div id="profEmailOtpBox" class="mt-2 p-3 bg-light border rounded-3 d-none">' +
      '<div class="small fw-semibold text-primary mb-2"><i class="bi bi-shield-lock-fill me-1"></i> أدخل رمز التفعيل المكوّن من 6 أرقام المرسل لبريدك:</div>' +
      '<div class="input-group input-group-sm">' +
      '<input type="text" id="profEmailOtpInput" class="form-control text-center fw-bold" dir="ltr" inputmode="numeric" maxlength="6" placeholder="------" style="letter-spacing:0.35rem;" />' +
      '<button type="button" id="profVerifyEmailOtpBtn" class="btn btn-success fw-bold px-3">تأكيد الرمز</button>' +
      "</div>" +
      '<div class="form-text small mb-0 mt-1">الرمز صالح لمدة 5 دقائق (تفقّد مجلد Spam إن لم يصلك خلال ثوانٍ).</div>' +
      "</div>" +
      "</div>" +
      '<div class="mb-3">' +
      '<label for="profProgram" class="form-label small fw-semibold">الفرع الدراسي <span class="text-danger">*</span></label>' +
      '<select id="profProgram" class="form-select" required></select>' +
      "</div>" +
      '<hr class="my-3" />' +
      '<div class="small fw-bold text-primary mb-2"><i class="bi bi-key me-1"></i> تغيير كلمة المرور (اختياري)</div>' +
      '<div class="mb-2">' +
      '<input type="password" id="profCurrentPass" class="form-control form-control-sm" placeholder="كلمة المرور الحالية" />' +
      "</div>" +
      '<div class="row g-2">' +
      '<div class="col-6"><input type="password" id="profNewPass" class="form-control form-control-sm" placeholder="الجديدة (6 أحرف+)" minlength="6" /></div>' +
      '<div class="col-6"><input type="password" id="profConfirmPass" class="form-control form-control-sm" placeholder="تأكيد الجديدة" minlength="6" /></div>' +
      "</div>" +
      '<div class="form-text small mt-1">اترك حقول كلمة المرور فارغة إذا لم ترغب بتغييرها.</div>' +
      "</div>" +
      '<div class="modal-footer border-top py-3">' +
      '<button type="button" class="btn btn-light border" data-bs-dismiss="modal">إلغاء</button>' +
      '<button type="submit" id="saveProfileSubmitBtn" class="btn btn-accent fw-bold px-4">حفظ التعديلات</button>' +
      "</div></form></div></div>";

    document.body.appendChild(modalEl);

    modalEl.addEventListener("hidden.bs.modal", function () {
      stopProfEmailResendTimer();
    });

    const profEmailEl = document.getElementById("profEmail");
    const profSendOtpBtn = document.getElementById("profSendEmailOtpBtn");
    const profOtpBox = document.getElementById("profEmailOtpBox");
    const profOtpInput = document.getElementById("profEmailOtpInput");
    const profVerifyOtpBtn = document.getElementById("profVerifyEmailOtpBtn");

    profEmailEl.addEventListener("input", function () {
      const errBox = document.getElementById("profErrorBox");
      if (errBox) errBox.classList.add("d-none");
      syncProfileEmailUI();
    });

    profOtpInput.addEventListener("input", function () {
      const clean = normalizeArabicDigits(profOtpInput.value).replace(
        /[^\d]/g,
        "",
      );
      profOtpInput.value = clean.slice(0, 6);
    });

    const verifyEnteredProfileOtp = function () {
      const errBox = document.getElementById("profErrorBox");
      if (errBox) errBox.classList.add("d-none");

      if (!_profEmailOtpState) {
        errBox.textContent = "يرجى الضغط على «إرسال الرمز» أولاً.";
        errBox.classList.remove("d-none");
        return false;
      }

      const entered = normalizeArabicDigits(profOtpInput.value).replace(
        /[^\d]/g,
        "",
      );
      if (entered.length !== 6) {
        errBox.textContent = "يرجى إدخال رمز التفعيل المكوّن من 6 أرقام.";
        errBox.classList.remove("d-none");
        playNotificationSound("error");
        return false;
      }

      if (Date.now() > _profEmailOtpState.expiresAt) {
        errBox.textContent =
          "انتهت صلاحية الرمز (5 دقائق). اضغط «إرسال الرمز» لطلب رمز جديد.";
        errBox.classList.remove("d-none");
        playNotificationSound("error");
        return false;
      }

      if (entered !== _profEmailOtpState.code) {
        _profEmailOtpState.attempts += 1;
        if (_profEmailOtpState.attempts >= 5) {
          _profEmailOtpState.expiresAt = 0;
          errBox.textContent =
            "تجاوزت عدد المحاولات الخاطئة. يرجى طلب رمز جديد.";
        } else {
          errBox.textContent =
            "رمز التفعيل غير صحيح، تأكد من الرسالة وحاول مجدداً.";
        }
        errBox.classList.remove("d-none");
        playNotificationSound("error");
        return false;
      }

      _profEmailOtpState.verifiedEmail = _profEmailOtpState.email;
      stopProfEmailResendTimer();
      syncProfileEmailUI();
      svuVibrate(30);
      playNotificationSound("success");
      showToast(
        "تم التحقق من البريد الإلكتروني بنجاح! اضغط «حفظ التعديلات» لتثبيته.",
        "success",
      );
      return true;
    };

    profSendOtpBtn.addEventListener("click", async function () {
      const activeStu = SVU_AUTH.getCurrentStudent();
      if (!activeStu) return;

      const errBox = document.getElementById("profErrorBox");
      errBox.classList.add("d-none");

      const cleanEmail = profEmailEl.value.trim().toLowerCase();
      if (!cleanEmail) {
        errBox.textContent = "يرجى كتابة بريدك الإلكتروني أولاً.";
        errBox.classList.remove("d-none");
        profEmailEl.focus();
        playNotificationSound("error");
        return;
      }

      if (typeof SVU_AUTH.validateEmailForProfile === "function") {
        const check = SVU_AUTH.validateEmailForProfile(
          activeStu.id,
          cleanEmail,
        );
        if (!check.ok) {
          errBox.textContent = check.error;
          errBox.classList.remove("d-none");
          playNotificationSound("error");
          return;
        }
      }

      profSendOtpBtn.disabled = true;
      profSendOtpBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-1"></span> جاري الإرسال...';

      try {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        const nameForMail =
          document.getElementById("profFullName").value.trim() ||
          activeStu.fullName;

        await sendVerificationEmailOtp(cleanEmail, code, nameForMail);

        _profEmailOtpState = {
          email: cleanEmail,
          code: code,
          expiresAt: Date.now() + 5 * 60 * 1000,
          attempts: 0,
          verifiedEmail: "",
        };

        profOtpInput.value = "";
        profOtpBox.classList.remove("d-none");
        profOtpInput.focus();

        stopProfEmailResendTimer();
        let remaining = 60;
        profSendOtpBtn.disabled = true;
        profSendOtpBtn.textContent = "إعادة بعد " + remaining + "ث";
        _profEmailResendTimer = setInterval(function () {
          remaining -= 1;
          if (remaining <= 0) {
            stopProfEmailResendTimer();
            profSendOtpBtn.disabled = false;
            profSendOtpBtn.innerHTML =
              '<i class="bi bi-arrow-clockwise me-1"></i> إعادة الإرسال';
          } else {
            profSendOtpBtn.textContent = "إعادة بعد " + remaining + "ث";
          }
        }, 1000);

        svuVibrate(25);
        playNotificationSound("success");
        showToast("تم إرسال رمز التفعيل إلى بريدك الإلكتروني.", "info");
      } catch (err) {
        console.error("Profile email OTP failed:", err);
        errBox.textContent =
          "تعذر إرسال رمز التفعيل حالياً. تحقق من اتصال الإنترنت وحاول مجدداً.";
        errBox.classList.remove("d-none");
        profSendOtpBtn.disabled = false;
        profSendOtpBtn.innerHTML =
          '<i class="bi bi-send me-1"></i> إرسال الرمز';
        playNotificationSound("error");
      }
    });

    profVerifyOtpBtn.addEventListener("click", verifyEnteredProfileOtp);

    const form = document.getElementById("studentProfileForm");
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const activeStudent = SVU_AUTH.getCurrentStudent();
      if (!activeStudent) return;

      const errBox = document.getElementById("profErrorBox");
      errBox.classList.add("d-none");

      const newPass = document.getElementById("profNewPass").value;
      const confirmPass = document.getElementById("profConfirmPass").value;
      if (newPass && newPass !== confirmPass) {
        errBox.textContent = "كلمتا المرور الجديدتان غير متطابقتين.";
        errBox.classList.remove("d-none");
        playNotificationSound("error");
        return;
      }

      const enteredEmail = profEmailEl.value.trim().toLowerCase();
      const savedEmail = String(activeStudent.email || "")
        .trim()
        .toLowerCase();

      let isEmailVerified = Boolean(
        savedEmail &&
        enteredEmail === savedEmail &&
        activeStudent.emailVerified,
      );

      if (enteredEmail && !isEmailVerified) {
        if (
          _profEmailOtpState &&
          _profEmailOtpState.verifiedEmail === enteredEmail
        ) {
          isEmailVerified = true;
        } else if (
          _profEmailOtpState &&
          _profEmailOtpState.email === enteredEmail &&
          profOtpInput.value.trim().length === 6
        ) {
          if (!verifyEnteredProfileOtp()) return;
          isEmailVerified = true;
        } else {
          errBox.textContent =
            "لإضافة أو تحديث البريد الإلكتروني، اضغط على «إرسال الرمز» بجانب البريد ثم أدخل رمز التفعيل لتوثيقه.";
          errBox.classList.remove("d-none");
          playNotificationSound("error");
          return;
        }
      }

      const btn = document.getElementById("saveProfileSubmitBtn");
      const oldHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-1"></span> جاري الحفظ...';

      try {
        const res = await SVU_AUTH.updateProfile(activeStudent.id, {
          fullName: document.getElementById("profFullName").value,
          phone: document.getElementById("profPhone").value,
          email: enteredEmail,
          emailVerified: isEmailVerified,
          program: document.getElementById("profProgram").value,
          currentPassword: document.getElementById("profCurrentPass").value,
          newPassword: newPass,
        });

        if (!res.ok) {
          errBox.textContent = res.error;
          errBox.classList.remove("d-none");
          playNotificationSound("error");
          return;
        }

        _profEmailOtpState = null;
        stopProfEmailResendTimer();

        renderNavbarAuth();
        initDarkMode();
        initShareButton();

        const updated = res.student;
        const pName = SVU_PROGRAMS[updated.program]
          ? SVU_PROGRAMS[updated.program].name
          : updated.program;

        // تحديث عناصر صفحة «حسابي» (profile.html) فوراً إن كانت مفتوحة
        const profNameEl = document.getElementById("profileFullName");
        const profPhoneEl = document.getElementById("profilePhone");
        const profProgEl = document.getElementById("profileProgram");
        const profEmailViewEl = document.getElementById("profileEmail");
        const profEmailBadgeEl = document.getElementById(
          "profileEmailVerifiedBadge",
        );
        if (profNameEl) profNameEl.textContent = updated.fullName;
        if (profPhoneEl) profPhoneEl.textContent = updated.phone;
        if (profProgEl) profProgEl.textContent = pName;
        if (profEmailViewEl) {
          const hasMail = Boolean(
            updated.email && String(updated.email).trim(),
          );
          profEmailViewEl.textContent = hasMail ? updated.email : "غير مضاف";
          profEmailViewEl.dir = hasMail ? "ltr" : "rtl";
          profEmailViewEl.classList.toggle("text-muted", !hasMail);
          if (profEmailBadgeEl) {
            profEmailBadgeEl.classList.toggle(
              "d-none",
              !(hasMail && updated.emailVerified),
            );
          }
        }

        // تحديث عناصر صفحة «طلباتي» (student-dashboard.html) إن كانت مفتوحة
        const dashName = document.getElementById("dashStudentName");
        const dashMeta = document.getElementById("dashStudentMeta");
        if (dashName) {
          const g = getTimeGreeting(updated.fullName);
          dashName.innerHTML =
            '<i class="bi ' +
            g.icon +
            ' text-warning me-2"></i>' +
            escapeHtml(g.fullText);
        }
        if (dashMeta) {
          dashMeta.textContent =
            "الرقم الجامعي: " + updated.studentId + " • " + pName;
        }

        const bannerName = document.getElementById("bannerStudentName");
        const orderName = document.getElementById("studentName");
        const orderPhone = document.getElementById("studentPhone");
        const orderProg = document.getElementById("programSelect");
        if (bannerName) bannerName.textContent = updated.fullName;
        if (orderName) orderName.value = updated.fullName;
        if (orderPhone) orderPhone.value = updated.phone;
        if (orderProg && SVU_PROGRAMS[updated.program]) {
          orderProg.value = updated.program;
        }

        bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        svuVibrate(30);
        playNotificationSound("success");
        showToast("تم تحديث بيانات حسابك بنجاح!", "success");
      } finally {
        btn.disabled = false;
        btn.innerHTML = oldHtml;
      }
    });
  }

  _profEmailOtpState = null;
  stopProfEmailResendTimer();

  document.getElementById("profErrorBox").classList.add("d-none");
  document.getElementById("profStudentId").value = student.studentId || "";
  document.getElementById("profFullName").value = student.fullName || "";
  document.getElementById("profPhone").value = student.phone || "";
  document.getElementById("profEmail").value = student.email || "";
  document.getElementById("profEmailOtpInput").value = "";
  document.getElementById("profEmailOtpBox").classList.add("d-none");
  document.getElementById("profCurrentPass").value = "";
  document.getElementById("profNewPass").value = "";
  document.getElementById("profConfirmPass").value = "";

  const progSelect = document.getElementById("profProgram");
  progSelect.innerHTML = "";
  Object.entries(SVU_PROGRAMS).forEach(function (entry) {
    const opt = document.createElement("option");
    opt.value = entry[0];
    opt.textContent = entry[1].name;
    progSelect.appendChild(opt);
  });
  if (student.program && SVU_PROGRAMS[student.program]) {
    progSelect.value = student.program;
  }

  syncProfileEmailUI();
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

/* ---------------------------------------------------------
   دالة البحث الدقيق في طلبات الطالب حسب القائمة المنسدلة
   --------------------------------------------------------- */
function normalizeArabicDigits(str) {
  return String(str || "").replace(/[٠-٩]/g, function (d) {
    return String("٠١٢٣٤٥٦٧٨٩".indexOf(d));
  });
}

function matchesStudentOrderSearch(order, rawQuery, searchBy) {
  const q = normalizeArabicDigits(rawQuery).trim().toLowerCase();
  if (!q) return true;

  const mode = searchBy || "id";
  const orderId = normalizeArabicDigits(order.id).trim().toLowerCase();
  const course = normalizeArabicDigits(order.courseCode).toLowerCase();
  const srvName = SVU_SERVICES[order.service]
    ? normalizeArabicDigits(SVU_SERVICES[order.service].name).toLowerCase()
    : "";
  const payRef = normalizeArabicDigits(order.paymentRef).toLowerCase();

  if (mode === "id") {
    const cleanNum = q.replace(/^#/, "");
    return orderId === "#" + cleanNum || orderId === q;
  }
  if (mode === "course") {
    return course.includes(q);
  }
  if (mode === "service") {
    return srvName.includes(q);
  }
  if (mode === "paymentRef") {
    return payRef.includes(q);
  }

  return (
    orderId.includes(q) ||
    course.includes(q) ||
    srvName.includes(q) ||
    payRef.includes(q)
  );
}

/* ---------------------------------------------------------
   أدوات مساعدة عامة
   --------------------------------------------------------- */
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function compressImageToDataURL(file, maxWidth, quality) {
  const mw = maxWidth || 650;
  const q = quality || 0.72;
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = function (event) {
      const img = new Image();
      img.onerror = reject;
      img.onload = function () {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > mw) {
          height = Math.round((height * mw) / width);
          width = mw;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", q));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------------------------------------------------------
   الوضع الليلي الموحّد (Dark Mode)
   --------------------------------------------------------- */
function initDarkMode() {
  const THEME_KEY = "svu_dark_mode";
  const isDark =
    localStorage.getItem(THEME_KEY) === "1" ||
    localStorage.getItem("svu_theme") === "dark";

  if (isDark) {
    document.body.classList.add("dark-mode");
  }

  const syncAllThemeButtons = function () {
    const nowDark = document.body.classList.contains("dark-mode");
    document
      .querySelectorAll(".student-theme-toggle-btn i, #svuThemeToggleBtn i")
      .forEach(function (icon) {
        icon.className = nowDark
          ? "bi bi-sun-fill text-warning"
          : "bi bi-moon-stars-fill";
      });
    document
      .querySelectorAll(".student-theme-toggle-btn, #svuThemeToggleBtn")
      .forEach(function (b) {
        b.title = nowDark ? "التبديل للوضع النهاري" : "التبديل للوضع الليلي";
      });
  };

  window.toggleDarkMode = function () {
    svuVibrate(15);
    const nowDark = document.body.classList.toggle("dark-mode");
    try {
      localStorage.setItem(THEME_KEY, nowDark ? "1" : "0");
      localStorage.setItem("svu_theme", nowDark ? "dark" : "light");
    } catch (e) {}
    syncAllThemeButtons();
  };

  syncAllThemeButtons();

  // إذا كان بالصفحة أزرار الوضع الليلي الجديدة، لا نحقن زراً مكرراً
  if (document.querySelector(".student-theme-toggle-btn")) return;

  const navArea = document.getElementById("navAuthArea");
  if (!navArea || document.getElementById("svuThemeToggleBtn")) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "svuThemeToggleBtn";
  btn.className =
    "btn btn-outline-light px-2 py-1 d-flex align-items-center justify-content-center";
  btn.style.width = "38px";
  btn.style.height = "38px";
  btn.innerHTML = isDark
    ? '<i class="bi bi-sun-fill text-warning"></i>'
    : '<i class="bi bi-moon-stars-fill"></i>';

  btn.addEventListener("click", window.toggleDarkMode);
  navArea.prepend(btn);
  syncAllThemeButtons();
}

/* ---------------------------------------------------------
   زر مشاركة المنصة والتطبيق (Web Share API + نسخ تلقائي)
   --------------------------------------------------------- */
function initShareButton() {
  const navArea = document.getElementById("navAuthArea");
  if (!navArea || document.getElementById("svuShareAppBtn")) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "svuShareAppBtn";
  btn.className =
    "btn btn-outline-light px-2 py-1 d-flex align-items-center justify-content-center";
  btn.style.width = "38px";
  btn.style.height = "38px";
  btn.title = "مشاركة المنصة مع أصدقائك";
  btn.innerHTML = '<i class="bi bi-share-fill"></i>';

  btn.addEventListener("click", function () {
    svuVibrate(20);
    const shareTitle = SVU_CONFIG.brandName || "المرشد الأكاديمي A+";
    const shareUrl =
      window.location.origin +
      window.location.pathname.replace(/[^/]*$/, "index.html");
    const shareText =
      "جرّب منصة " +
      shareTitle +
      " لخدمات طلاب الجامعة الافتراضية السورية (وظائف، مشاريع تخرج، متابعة فورية):";

    if (navigator.share) {
      navigator
        .share({ title: shareTitle, text: shareText, url: shareUrl })
        .catch(function () {});
    } else {
      svuCopyText(
        shareText + "\n" + shareUrl,
        "تم نسخ رابط المنصة لمشاركته مع أصدقائك!",
      );
    }
  });

  navArea.prepend(btn);
}
/* === نهاية ملف app.js === */
