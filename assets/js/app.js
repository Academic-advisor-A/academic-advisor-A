/* =========================================================
   منصة المرشد الأكاديمي (SVU) - منطق واجهة الطلاب (app.js)
   الإصدار v2.4.7 المحصّن (Firebase Auth + استعادة الجلسة الدائمة +
   بطاقة عجلة الحظ + التتبع الحي للطلبات + السحب الأفقي + تحسينات صفحة الطلب)
   (الجزء 1 من 3)
   ========================================================= */

let _svuCountdownInterval = null;
let _profEmailOtpState = null;
let _profEmailResendTimer = null;
let _profAvatarDraft = { type: "initials", value: "" };
let _activeAppliedCouponCode = "";
let _secondPaymentTargetOrderId = null;
let _secondPaymentReceiptBase64 = "";
let _activeStudentChatOrderId = null;
let _activeEditOrderId = null;

const SVU_ORDER_DRAFT_KEY = "svu_order_draft_v1";
const SVU_CLIENT_APP_VERSION = "2.0";
const SVU_DISMISSED_UPDATE_KEY = "svu_dismissed_update_ver_v1";
const SVU_LOGIN_GUARD_KEY = "svu_login_guard_v1";
const SVU_WHEEL_LAST_SPIN_KEY = "svu_wheel_last_spin_v2_";
const SVU_OTP_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwNNDd_ewnc9P-pokM9Swi0EUbOHrH5qFpBMHoJrIX-PL8EpsZAWPbKI8UmwTaflmIP/exec";

function isAppFeatureOn(key) {
  if (typeof SVU_FEATURES !== "undefined" && SVU_FEATURES.isEnabled) {
    return SVU_FEATURES.isEnabled(key);
  }
  return true;
}

document.addEventListener("DOMContentLoaded", async function () {
  initDarkMode();
  renderInitialSkeletonsIfNeeded();
  renderDynamicSiteBranding();
  if (localStorage.getItem(SVU_CATALOG_CACHE_KEY)) {
    renderHomeServicesAndOffer();
    renderHomeFaqs();
  }

  if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready) {
    await SVU_CLOUD.ready;
  }

  renderDynamicSiteBranding();
  renderHomeTimeGreeting();
  renderHomeServicesAndOffer();
  renderHomeLuckyWheelBanner();
  renderHomeFaqs();
  checkAndRenderAppUpdateBanner();

  renderNavbarAuth();
  initStudentNotificationsBell();
  initDualSupportWhatsAppPicker();
  updateActiveOrdersNavBadge();
  syncProfilePageAvatarAndExtras();
  initDarkMode();
  initShareButton();
  initGlobalHapticFeedback();
  initMobileSwipeTabNavigation();

  if (document.getElementById("studentLoginForm")) {
    initAuthPage();
  }
  if (document.getElementById("orderRequestForm")) {
    initOrderRequestPage();
  }
  if (document.getElementById("dashboardMainContent")) {
    initStudentDashboardPage();
  }

  window.addEventListener("svu:catalog-updated", function () {
    renderDynamicSiteBranding();
    renderHomeServicesAndOffer();
    renderHomeLuckyWheelBanner();
    renderHomeFaqs();
    checkAndRenderAppUpdateBanner();
    syncProfilePageAvatarAndExtras();
  });

  window.addEventListener("svu:orders-updated", function (e) {
    updateActiveOrdersNavBadge();
    handleGlobalStudentOrderNotifications(e.detail);
    const chatModalEl = document.getElementById("svuStudentOrderChatModal");
    if (
      _activeStudentChatOrderId &&
      chatModalEl &&
      chatModalEl.classList.contains("show")
    ) {
      renderStudentOrderChatStream(_activeStudentChatOrderId);
    }
  });

  window.addEventListener("svu:students-updated", function () {
    renderNavbarAuth();
    initStudentNotificationsBell();
    updateActiveOrdersNavBadge();
    renderHomeTimeGreeting();
    renderHomeLuckyWheelBanner();
    syncProfilePageAvatarAndExtras();
    initDarkMode();
    initShareButton();
  });

  window.addEventListener("svu:auth-state-ready", function () {
    renderNavbarAuth();
    initStudentNotificationsBell();
    renderHomeTimeGreeting();
    renderHomeLuckyWheelBanner();
    updateActiveOrdersNavBadge();
    syncProfilePageAvatarAndExtras();
    initDarkMode();
    initShareButton();

    const activeStu = SVU_AUTH.getCurrentStudent();
    if (activeStu) {
      const dashGuard = document.getElementById("dashboardAuthGuard");
      if (dashGuard && !dashGuard.classList.contains("d-none")) {
        initStudentDashboardPage();
      }
      const orderGuard = document.getElementById("orderAuthGuard");
      if (orderGuard && !orderGuard.classList.contains("d-none")) {
        initOrderRequestPage();
      }
    }
  });

  window.addEventListener("svu:student-notifications-updated", function (e) {
    updateStudentBellBadges();
    handleIncomingStudentBroadcastNotifications(e.detail);
    const modalEl = document.getElementById("svuStudentNotifsModal");
    if (modalEl && modalEl.classList.contains("show")) {
      renderStudentNotificationsList();
    }
  });
});

/* ---------------------------------------------------------
1. اختيار رقم الدعم الفني (واتساب برقمين من لوحة التحكم)
   --------------------------------------------------------- */
function initDualSupportWhatsAppPicker() {
  if (window._svuDualWaBound) return;
  window._svuDualWaBound = true;

  document.addEventListener("click", function (e) {
    const link = e.target.closest("a.svu-wa-link, #modalWhatsappConfirmBtn");
    if (!link) return;

    const nums =
      typeof getSupportWhatsAppNumbers === "function"
        ? getSupportWhatsAppNumbers()
        : [];
    if (nums.length <= 1) return;

    e.preventDefault();
    let msgText = link.getAttribute("data-wa-text") || "";
    if (!msgText && link.href && link.href.includes("text=")) {
      try {
        const u = new URL(link.href);
        msgText = u.searchParams.get("text") || "";
      } catch (err) {}
    }
    openSupportWhatsAppPickerModal(nums, msgText);
  });
}

function openSupportWhatsAppPickerModal(numbersList, msgText) {
  let modalEl = document.getElementById("svuSupportPickerModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "svuSupportPickerModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered modal-sm" style="max-width:400px;">' +
      '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
      '<div class="modal-header bg-success text-white border-0 py-3">' +
      '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-whatsapp me-1"></i> اختر رقم الدعم للتواصل</h6>' +
      '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
      "</div>" +
      '<div class="modal-body p-3">' +
      '<p class="text-muted small mb-3">اختر الرقم المناسب وسيتم فتح محادثة واتساب مباشرة:</p>' +
      '<div id="svuSupportPickerList" class="d-grid gap-2"></div>' +
      "</div></div></div>";
    document.body.appendChild(modalEl);
  }

  const listEl = document.getElementById("svuSupportPickerList");
  listEl.innerHTML = numbersList
    .map(function (item, idx) {
      const href =
        "https://wa.me/" +
        item.number +
        (msgText ? "?text=" + encodeURIComponent(msgText) : "");
      return (
        '<a href="' +
        href +
        '" target="_blank" class="btn ' +
        (idx === 0 ? "btn-success" : "btn-outline-success") +
        ' text-start p-3 rounded-3 d-flex align-items-center justify-content-between gap-2 fw-bold">' +
        '<div><div><i class="bi bi-whatsapp me-1"></i> ' +
        escapeHtml(item.label) +
        '</div><div class="small opacity-75 fw-normal" dir="ltr">+' +
        escapeHtml(item.number) +
        "</div></div>" +
        '<i class="bi bi-arrow-left-circle fs-5"></i></a>'
      );
    })
    .join("");

  listEl.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () {
      svuVibrate(20);
      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
    });
  });

  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

/* ---------------------------------------------------------
2. جرس ومركز إشعارات الطالب (🔔) في كل الصفحات
   --------------------------------------------------------- */
function initStudentNotificationsBell() {
  const student = SVU_AUTH.getCurrentStudent();

  if (!student) {
    document.querySelectorAll(".svu-stu-bell-btn").forEach(function (b) {
      b.remove();
    });
    return;
  }

  const mobileActions = document.querySelector(
    ".svu-app-header .svu-header-actions",
  );
  if (mobileActions && !mobileActions.querySelector(".svu-stu-bell-btn")) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "svu-icon-btn svu-stu-bell-btn position-relative";
    btn.title = "الإشعارات";
    btn.innerHTML =
      '<i class="bi bi-bell-fill"></i>' +
      '<span class="badge bg-danger rounded-pill svu-stu-bell-badge d-none" style="position:absolute;top:-4px;left:-4px;font-size:0.62rem;min-width:17px;height:17px;display:inline-flex;align-items:center;justify-content:center;padding:0 4px;">0</span>';
    btn.addEventListener("click", openStudentNotificationsModal);
    mobileActions.prepend(btn);
  }

  const navArea = document.getElementById("navAuthArea");
  if (navArea && !navArea.querySelector(".svu-stu-bell-btn")) {
    const dBtn = document.createElement("button");
    dBtn.type = "button";
    dBtn.className =
      "btn btn-outline-light px-2 py-1 d-flex align-items-center justify-content-center position-relative svu-stu-bell-btn";
    dBtn.style.cssText = "width:38px;height:38px;";
    dBtn.title = "إشعاراتي";
    dBtn.innerHTML =
      '<i class="bi bi-bell-fill"></i>' +
      '<span class="badge bg-danger rounded-pill svu-stu-bell-badge d-none" style="position:absolute;top:-5px;left:-5px;font-size:0.62rem;min-width:17px;height:17px;display:inline-flex;align-items:center;justify-content:center;padding:0 4px;">0</span>';
    dBtn.addEventListener("click", openStudentNotificationsModal);
    navArea.prepend(dBtn);
  }

  updateStudentBellBadges();
}

function updateStudentBellBadges() {
  const student = SVU_AUTH.getCurrentStudent();
  const count =
    student && typeof SVU_NOTIFICATIONS !== "undefined"
      ? SVU_NOTIFICATIONS.getStudentUnreadCount(student)
      : 0;
  document.querySelectorAll(".svu-stu-bell-badge").forEach(function (b) {
    b.textContent = count > 9 ? "9+" : String(count);
    b.classList.toggle("d-none", count === 0);
  });
  const animOn = isAppFeatureOn("animatedIcons");
  document.querySelectorAll(".svu-stu-bell-btn i").forEach(function (ic) {
    ic.classList.toggle("svu-bell-ringing", count > 0 && animOn);
  });
}

function handleIncomingStudentBroadcastNotifications(detail) {
  if (!detail || !Array.isArray(detail.added) || detail.added.length === 0) {
    return;
  }
  const student = SVU_AUTH.getCurrentStudent();
  if (!student) return;

  detail.added.forEach(function (n) {
    if (!n) return;
    const isForMe =
      n.targetType === "all" ||
      (n.targetType === "program" && n.targetValue === student.program) ||
      (n.targetType === "student" &&
        (n.targetValue === student.id ||
          String(n.targetValue || "").toLowerCase() ===
            String(student.studentId || "").toLowerCase()));

    if (!isForMe) return;

    svuVibrate([35, 25, 45]);
    playNotificationSound("status");
    showToast(n.message || "", "info", n.title || "إشعار جديد من المنصة");
    SVU_PUSH.sendSystemNotification(
      n.title || SVU_CONFIG.brandName,
      n.message || "",
      n.url ? "./" + n.url : "./index.html",
      false,
    );
  });
}

function openStudentNotificationsModal() {
  svuVibrate(15);
  let modalEl = document.getElementById("svuStudentNotifsModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "svuStudentNotifsModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">' +
      '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
      '<div class="modal-header bg-primary text-white border-0 py-3">' +
      '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-bell-fill text-warning me-2"></i> إشعاراتي وتنبيهات المنصة</h6>' +
      '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
      "</div>" +
      '<div class="modal-body p-3">' +
      '<div class="d-flex justify-content-between align-items-center mb-2">' +
      '<span id="stuNotifsCountText" class="small text-muted fw-semibold"></span>' +
      '<button type="button" id="stuMarkAllReadBtn" class="btn btn-link btn-sm text-decoration-none fw-bold p-0">' +
      '<i class="bi bi-check2-all me-1"></i> تحديد الكل كمقروء</button>' +
      "</div>" +
      '<div id="stuNotifsListContainer" class="d-flex flex-column gap-2"></div>' +
      "</div></div></div>";
    document.body.appendChild(modalEl);

    document
      .getElementById("stuMarkAllReadBtn")
      .addEventListener("click", function () {
        const stu = SVU_AUTH.getCurrentStudent();
        if (!stu) return;
        SVU_NOTIFICATIONS.markAllStudentRead(stu);
        renderStudentNotificationsList();
      });
  }

  renderStudentNotificationsList();
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function renderStudentNotificationsList() {
  const student = SVU_AUTH.getCurrentStudent();
  const container = document.getElementById("stuNotifsListContainer");
  const countEl = document.getElementById("stuNotifsCountText");
  if (!container || !student) return;

  const list = SVU_NOTIFICATIONS.getNotificationsForStudent(student);
  const unread = list.filter(function (n) {
    return !n.read;
  }).length;
  if (countEl) {
    countEl.textContent =
      unread > 0
        ? "لديك " + unread + " إشعار غير مقروء"
        : "جميع الإشعارات مقروءة";
  }

  if (list.length === 0) {
    container.innerHTML =
      '<div class="text-center text-muted py-5 small">' +
      '<i class="bi bi-bell-slash display-5 opacity-25 d-block mb-2"></i>' +
      "لا توجد إشعارات حالياً. ستصلك هنا تحديثات طلباتك والعروض والخدمات الجديدة." +
      "</div>";
    return;
  }

  const catIcons = {
    order_status: { icon: "bi-clipboard2-check-fill", cls: "text-primary" },
    order_chat: { icon: "bi-chat-dots-fill", cls: "text-primary" },
    payment: { icon: "bi-cash-coin", cls: "text-success" },
    wallet: { icon: "bi-wallet-fill", cls: "text-success" },
    referral: { icon: "bi-gift-fill", cls: "text-warning" },
    partner: { icon: "bi-people-fill", cls: "text-info" },
    group_order: { icon: "bi-people-fill", cls: "text-warning" },
    consultation: { icon: "bi-headset", cls: "text-success" },
    offer: { icon: "bi-stars", cls: "text-warning" },
    service: { icon: "bi-briefcase-fill", cls: "text-info" },
    update: { icon: "bi-phone-flip", cls: "text-success" },
    announcement: { icon: "bi-megaphone-fill", cls: "text-danger" },
  };

  container.innerHTML = list
    .map(function (n) {
      const ci = catIcons[n.category] || catIcons.announcement;
      return (
        '<div class="p-3 rounded-3 border ' +
        (n.read
          ? "bg-light bg-opacity-50"
          : "border-warning bg-warning bg-opacity-10") +
        '">' +
        '<div class="d-flex align-items-start justify-content-between gap-2">' +
        '<div class="d-flex align-items-start gap-2 flex-grow-1" style="min-width:0;">' +
        '<i class="bi ' +
        ci.icon +
        " " +
        ci.cls +
        ' fs-5 mt-1 flex-shrink-0"></i>' +
        '<div class="flex-grow-1" style="min-width:0;">' +
        '<div class="fw-bold small">' +
        escapeHtml(n.title) +
        (!n.read
          ? ' <span class="badge bg-danger rounded-pill ms-1" style="font-size:0.6rem;">جديد</span>'
          : "") +
        "</div>" +
        '<div class="small text-muted mt-1" style="white-space:pre-line;">' +
        escapeHtml(n.message) +
        "</div>" +
        '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">' +
        '<span class="text-muted" style="font-size:0.7rem;">' +
        formatArabicDateTime(n.createdAt) +
        "</span>" +
        '<div class="d-flex gap-2">' +
        (n.url
          ? '<a href="' +
            escapeHtml(n.url) +
            '" class="btn btn-sm btn-outline-primary py-0 px-2 stu-notif-go-btn" data-id="' +
            escapeHtml(n.id) +
            '" style="font-size:0.74rem;">فتح</a>'
          : "") +
        (!n.read
          ? '<button type="button" class="btn btn-sm btn-outline-success py-0 px-2 stu-notif-read-btn" data-id="' +
            escapeHtml(n.id) +
            '" style="font-size:0.74rem;">تمت القراءة</button>'
          : "") +
        "</div></div></div></div>" +
        '<button type="button" class="btn btn-sm btn-link text-muted p-0 stu-notif-dismiss-btn" data-id="' +
        escapeHtml(n.id) +
        '" title="إخفاء"><i class="bi bi-x-lg"></i></button>' +
        "</div></div>"
      );
    })
    .join("");

  container.querySelectorAll(".stu-notif-read-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      SVU_NOTIFICATIONS.markStudentRead(student, btn.dataset.id);
      renderStudentNotificationsList();
    });
  });

  container.querySelectorAll(".stu-notif-go-btn").forEach(function (a) {
    a.addEventListener("click", function () {
      SVU_NOTIFICATIONS.markStudentRead(student, a.dataset.id);
    });
  });

  container.querySelectorAll(".stu-notif-dismiss-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      SVU_NOTIFICATIONS.dismissForStudent(student, btn.dataset.id);
      renderStudentNotificationsList();
    });
  });
}

/* ---------------------------------------------------------
   تحديث الأفاتار + رتبة الولاء + المحفظة + كود الدعوة في profile.html
   --------------------------------------------------------- */
function findProfilePageAvatarBox() {
  const direct =
    document.getElementById("profileAvatarCircle") ||
    document.getElementById("profileAvatar") ||
    document.getElementById("profileAvatarBox") ||
    document.querySelector(
      ".profile-avatar, .profile-avatar-box, .svu-profile-avatar",
    );
  if (direct) return direct;

  const nameEl = document.getElementById("profileFullName");
  if (!nameEl) return null;

  let cur = nameEl;
  for (let depth = 0; depth < 3 && cur && cur.parentElement; depth++) {
    const parent = cur.parentElement;
    const siblings = Array.from(parent.children).filter(function (ch) {
      return ch !== cur && !ch.contains(nameEl);
    });
    for (let i = 0; i < siblings.length; i++) {
      const sib = siblings[i];
      if (
        sib.dataset.svuAvatarHost === "1" ||
        sib.querySelector("i[class*='bi-person'], img")
      ) {
        return sib;
      }
    }
    cur = parent;
  }
  return null;
}

function syncProfilePageAvatarAndExtras(isRetry) {
  const student = SVU_AUTH.getCurrentStudent();
  if (!student) return;

  const avatarEl = findProfilePageAvatarBox();
  if (avatarEl && typeof getStudentAvatarHtml === "function") {
    avatarEl.dataset.svuAvatarHost = "1";
    const rectW = Math.round(avatarEl.getBoundingClientRect().width || 0);
    const size = rectW >= 44 && rectW <= 96 ? rectW : 64;
    avatarEl.innerHTML = getStudentAvatarHtml(student, size);
    avatarEl.style.background = "transparent";
    avatarEl.style.border = "none";
    avatarEl.style.padding = "0";
    avatarEl.style.boxShadow = "none";
    avatarEl.style.cursor = "pointer";
    avatarEl.title = "اضغط لتغيير الصورة الشخصية أو الأفاتار";
    if (!avatarEl.dataset.svuClickBound) {
      avatarEl.dataset.svuClickBound = "1";
      avatarEl.addEventListener("click", openStudentProfileModal);
    }
  } else if (!isRetry && document.getElementById("profileFullName")) {
    setTimeout(function () {
      syncProfilePageAvatarAndExtras(true);
    }, 350);
  }

  const profileNameEl = document.getElementById("profileFullName");
  if (profileNameEl && profileNameEl.parentElement) {
    let badgeWrap = document.getElementById("profileStudentPrivilegesBadges");
    if (!badgeWrap) {
      badgeWrap = document.createElement("div");
      badgeWrap.id = "profileStudentPrivilegesBadges";
      badgeWrap.className = "d-flex flex-wrap gap-1 mt-2";
      profileNameEl.parentElement.appendChild(badgeWrap);
    }
    const badges = [];

    if (
      isAppFeatureOn("loyaltyRanks") &&
      typeof getStudentLoyaltyBadgeHtml === "function"
    ) {
      const lHtml = getStudentLoyaltyBadgeHtml(student, false);
      if (lHtml) badges.push(lHtml);
    }

    const walletBal = Math.max(0, Number(student.walletBalance || 0));
    if (isAppFeatureOn("studentWallet")) {
      badges.push(
        '<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-2 py-1"><i class="bi bi-wallet2 me-1"></i>المحفظة: ' +
          formatPrice(walletBal) +
          "</span>",
      );
    }

    if (
      isAppFeatureOn("referralProgram") &&
      typeof SVU_AUTH.getStudentReferralCode === "function"
    ) {
      const refCode = SVU_AUTH.getStudentReferralCode(student);
      const refLink =
        window.location.origin +
        window.location.pathname.replace(/[^/]*$/, "auth.html") +
        "?tab=register&ref=" +
        encodeURIComponent(refCode);
      badges.push(
        '<button type="button" class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-2 py-1" style="cursor:pointer;" onclick="svuCopyText(\'' +
          escapeHtml(refLink) +
          "', 'تم نسخ رابط دعوتك! كودك: " +
          escapeHtml(refCode) +
          '\')"><i class="bi bi-gift-fill me-1"></i>كود الدعوة: <span dir="ltr">' +
          escapeHtml(refCode) +
          '</span> <i class="bi bi-copy ms-1"></i></button>',
      );
    }

    if (SVU_CONFIG.depositSystemEnabled && student.allowDeposit) {
      badges.push(
        '<span class="badge bg-warning text-dark rounded-pill px-2 py-1"><i class="bi bi-pie-chart-fill me-1"></i>الدفع بالعربون مفعّل (' +
          (student.depositPercent || 50) +
          "%)</span>",
      );
    }
    if (Number(student.personalDiscountValue || 0) > 0) {
      const txt =
        student.personalDiscountType === "percent"
          ? student.personalDiscountValue + "%"
          : formatPrice(student.personalDiscountValue);
      badges.push(
        '<span class="badge bg-success rounded-pill px-2 py-1"><i class="bi bi-stars me-1"></i>حسم خاص لحسابك (' +
          escapeHtml(txt) +
          ")</span>",
      );
    }
    badgeWrap.innerHTML = badges.join("");
  }
}

/* ---------------------------------------------------------
   شريط تنبيه توفر تحديث جديد للتطبيق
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
    if ((a[i] || 0) > (b[i] || 0)) return 1;
    if ((a[i] || 0) < (b[i] || 0)) return -1;
  }
  return 0;
}

function checkAndRenderAppUpdateBanner() {
  if (typeof SVU_CONFIG === "undefined") return;
  const remoteVer = String(SVU_CONFIG.appVersion || "2.0").trim();
  const existing = document.getElementById("svuAppUpdateBanner");

  if (compareAppVersions(remoteVer, SVU_CLIENT_APP_VERSION) <= 0) {
    if (existing) existing.remove();
    return;
  }
  try {
    if (localStorage.getItem(SVU_DISMISSED_UPDATE_KEY) === remoteVer) {
      if (existing) existing.remove();
      return;
    }
  } catch (e) {}

  const displayVer = remoteVer.toLowerCase().startsWith("v")
    ? remoteVer
    : "v" + remoteVer;
  const noticeText = SVU_CONFIG.appUpdateNotice
    ? escapeHtml(SVU_CONFIG.appUpdateNotice)
    : "يتوفر إصدار أحدث من التطبيق بميزات وتحسينات جديدة.";

  let banner = existing;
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
    '<span class="badge bg-warning text-dark fw-bold rounded-pill flex-shrink-0"><i class="bi bi-stars me-1"></i>تحديث ' +
    escapeHtml(displayVer) +
    "</span>" +
    '<span class="small fw-semibold text-light">' +
    noticeText +
    "</span></div>" +
    '<div class="d-flex align-items-center gap-2 flex-shrink-0">' +
    '<a href="download.html" class="btn btn-warning btn-sm fw-bold text-dark rounded-3 px-3"><i class="bi bi-cloud-arrow-down-fill me-1"></i> تحميل التحديث</a>' +
    '<button type="button" id="svuDismissUpdateBtn" class="btn btn-sm btn-outline-light border-0 px-2" title="إخفاء"><i class="bi bi-x-lg"></i></button>' +
    "</div></div>";

  document
    .getElementById("svuDismissUpdateBtn")
    ?.addEventListener("click", function () {
      try {
        localStorage.setItem(SVU_DISMISSED_UPDATE_KEY, remoteVer);
      } catch (e) {}
      banner.remove();
    });
}

/* ---------------------------------------------------------
   التحميل الهيكلي + الترحيب + الهوية وكروب فيسبوك + الخدمات + عجلة الحظ + الأسئلة
   --------------------------------------------------------- */
function renderInitialSkeletonsIfNeeded() {
  const hasCache = Boolean(localStorage.getItem(SVU_CATALOG_CACHE_KEY));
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
        '<div class="svu-skeleton mt-auto" style="height:38px;border-radius:10px;"></div>' +
        "</div></div>";
    }
    homeGrid.innerHTML = mobileRows + desktopCards;
  }

  const dashOrders = document.getElementById("studentOrdersContainer");
  if (dashOrders && dashOrders.children.length === 0) {
    let cards = "";
    for (let k = 0; k < 2; k++) {
      cards +=
        '<div class="col-12"><div class="svu-order-card p-3 p-md-4">' +
        '<div class="svu-skeleton" style="width:190px;height:22px;margin-bottom:12px;"></div>' +
        '<div class="svu-skeleton svu-skeleton-line" style="width:100%;"></div>' +
        '<div class="svu-skeleton" style="width:100%;height:62px;border-radius:12px;"></div>' +
        "</div></div>";
    }
    dashOrders.innerHTML = cards;
  }
}

function syncHomeScreenAccountAvatars(student) {
  if (!student || typeof getStudentAvatarHtml !== "function") {
    document.querySelectorAll(".svu-home-avatar-slot").forEach(function (el) {
      el.remove();
    });
    return;
  }

  const fullName = String(student.fullName || "").trim();
  const firstName = fullName.split(" ")[0] || fullName;
  const hasStudentName = function (txt) {
    const t = String(txt || "");
    return (
      (fullName && t.includes(fullName)) ||
      (firstName.length >= 2 && t.includes(firstName))
    );
  };

  const attachOrUpdateSlot = function (el, size) {
    if (!el || el.id === "dashStudentName") return;
    let slot = el.querySelector(":scope > .svu-home-avatar-slot");
    if (!slot) {
      slot = document.createElement("span");
      slot.className =
        "svu-home-avatar-slot d-inline-flex align-items-center flex-shrink-0";
      el.prepend(slot);
    }
    slot.innerHTML = getStudentAvatarHtml(student, size);
    const isPill =
      el.tagName === "SPAN" ||
      el.id === "mobileHomeGreetingPill" ||
      el.classList.contains("svu-greeting-pill");
    el.style.display = isPill ? "inline-flex" : "flex";
    el.style.alignItems = "center";
    el.style.gap = size >= 24 ? "8px" : "6px";
  };

  const headerBrand = document.querySelector(".svu-app-header .svu-app-brand");
  if (headerBrand) {
    headerBrand.querySelectorAll("div, span, small").forEach(function (el) {
      if (
        el.classList.contains("svu-app-brand-badge") ||
        el.classList.contains("svu-home-avatar-slot") ||
        el.closest(".svu-home-avatar-slot")
      ) {
        return;
      }
      const hasChildDiv = Array.from(el.children).some(function (ch) {
        return (
          !ch.classList.contains("svu-home-avatar-slot") && ch.tagName === "DIV"
        );
      });
      if (!hasChildDiv && hasStudentName(el.textContent)) {
        attachOrUpdateSlot(el, 22);
      }
    });
  }

  document
    .querySelectorAll(
      "#mobileHomeGreetingPill, #homeTimeGreetingBadge .svu-greeting-pill, [id*='Greeting'], [id*='greeting'], .svu-greeting-pill",
    )
    .forEach(function (el) {
      if (
        el.id === "homeTimeGreetingBadge" ||
        el.closest("#adminDashboardApp") ||
        !hasStudentName(el.textContent)
      ) {
        return;
      }
      attachOrUpdateSlot(el, 26);
    });
}

function renderHomeTimeGreeting(isRetry) {
  const student = SVU_AUTH.getCurrentStudent();
  const displayName = student ? student.fullName : "";
  const greeting = getTimeGreeting(displayName);
  const avatarHtml =
    student && typeof getStudentAvatarHtml === "function"
      ? '<span class="svu-home-avatar-slot d-inline-flex align-items-center flex-shrink-0">' +
        getStudentAvatarHtml(student, 26) +
        "</span>"
      : "";

  const mobilePill = document.getElementById("mobileHomeGreetingPill");
  if (mobilePill) {
    mobilePill.style.display = "inline-flex";
    mobilePill.style.alignItems = "center";
    mobilePill.style.gap = "8px";
    mobilePill.innerHTML =
      avatarHtml +
      '<i class="bi ' +
      greeting.icon +
      ' text-warning"></i><span>' +
      escapeHtml(greeting.fullText) +
      "</span>";
  }

  const heroHeader = document.querySelector(".hero-section .col-lg-7");
  if (heroHeader) {
    let greetEl = document.getElementById("homeTimeGreetingBadge");
    if (!greetEl) {
      greetEl = document.createElement("div");
      greetEl.id = "homeTimeGreetingBadge";
      greetEl.className = "mb-3";
      heroHeader.prepend(greetEl);
    }
    greetEl.innerHTML =
      '<span class="svu-greeting-pill d-inline-flex align-items-center gap-2">' +
      avatarHtml +
      '<i class="bi ' +
      greeting.icon +
      ' text-warning"></i><span>' +
      escapeHtml(greeting.fullText) +
      "</span></span>";
  }

  syncHomeScreenAccountAvatars(student);

  if (!isRetry && student) {
    setTimeout(function () {
      syncHomeScreenAccountAvatars(SVU_AUTH.getCurrentStudent());
    }, 350);
  }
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

  const nums =
    typeof getSupportWhatsAppNumbers === "function"
      ? getSupportWhatsAppNumbers()
      : [];
  const phoneDisplayText =
    nums.length > 1
      ? nums
          .map(function (x) {
            return x.number;
          })
          .join(" / ")
      : cleanWa;
  document.querySelectorAll(".svu-wa-phone-text").forEach(function (el) {
    el.textContent = phoneDisplayText;
  });

  if (SVU_CONFIG.whatsappChannel) {
    document.querySelectorAll(".svu-channel-link").forEach(function (a) {
      a.href = SVU_CONFIG.whatsappChannel;
    });
  }

  const fbUrl = String(SVU_CONFIG.facebookGroup || "").trim();
  document.querySelectorAll(".svu-facebook-link").forEach(function (a) {
    if (fbUrl) {
      a.href = fbUrl;
      a.classList.remove("d-none");
    } else {
      a.classList.add("d-none");
    }
  });

  const tgUrl = String(SVU_CONFIG.telegramChannel || "").trim();
  document.querySelectorAll(".svu-telegram-link").forEach(function (a) {
    if (tgUrl) {
      a.href = tgUrl;
      a.classList.remove("d-none");
    } else {
      a.classList.add("d-none");
    }
  });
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
      const mobSpan = document.querySelector("#homeServicesTitleMobile span");
      if (mobSpan && SVU_CONFIG.servicesSectionTitle) {
        mobSpan.textContent = SVU_CONFIG.servicesSectionTitle;
      }
      const subtitleEl =
        document.getElementById("homeServicesSubtitle") ||
        (titleEl?.parentElement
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
      const mobileListHtml =
        '<div class="col-12 d-lg-none"><div class="svu-service-list">' +
        activeServices
          .map(function (entry) {
            const key = entry[0];
            const srv = entry[1];
            const usdChip =
              SVU_CONFIG.exchangeRateEnabled &&
              Number(SVU_CONFIG.usdToSypRate) > 0 &&
              Number(srv.basePrice) > 0
                ? '<div class="text-success fw-bold" style="font-size:0.68rem;" dir="ltr">≈ ' +
                  formatUsdPrice(convertSypToUsd(srv.basePrice)) +
                  "</div>"
                : "";
            return (
              '<a href="order-request.html?service=' +
              encodeURIComponent(key) +
              '" class="svu-service-row svu-haptic-btn">' +
              '<span class="svu-service-row-icon"><i class="bi ' +
              escapeHtml(srv.icon || "bi-patch-check-fill") +
              '"></i></span>' +
              '<div class="svu-service-row-body"><div class="svu-service-row-title">' +
              escapeHtml(srv.name) +
              "</div>" +
              '<p class="svu-service-row-desc">' +
              escapeHtml(
                srv.description || "خدمة أكاديمية متكاملة بإشراف مختصين.",
              ) +
              "</p></div>" +
              '<div class="svu-service-row-meta text-end"><span class="svu-price-chip">' +
              formatPrice(srv.basePrice) +
              "</span>" +
              usdChip +
              "</div>" +
              '<i class="bi bi-chevron-left text-muted"></i></a>'
            );
          })
          .join("") +
        "</div></div>";

      const desktopCardsHtml = activeServices
        .map(function (entry) {
          const key = entry[0];
          const srv = entry[1];
          return (
            '<div class="col-md-6 col-lg-3 d-none d-lg-block">' +
            '<div class="card service-card svu-spotlight-card svu-snow-edge p-4 h-100 d-flex flex-column">' +
            '<div class="icon-box"><i class="bi ' +
            escapeHtml(srv.icon || "bi-patch-check-fill") +
            '"></i></div>' +
            '<h5 class="fw-bold mb-2 fs-6">' +
            escapeHtml(srv.name) +
            "</h5>" +
            '<div class="mb-2">' +
            formatDualPriceHtml(srv.basePrice) +
            "</div>" +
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
    offerSection.classList.toggle("d-none", !SVU_CONFIG.showOfferBanner);
    if (SVU_CONFIG.showOfferBanner) {
      const b = document.getElementById("homeOfferBadge");
      const t = document.getElementById("homeOfferTitle");
      const d = document.getElementById("homeOfferDesc");
      if (b) b.textContent = SVU_CONFIG.offerBannerBadge || "";
      if (t) t.textContent = SVU_CONFIG.offerBannerTitle || "";
      if (d) d.textContent = SVU_CONFIG.offerBannerDesc || "";
    }
  }
}

function renderHomeLuckyWheelBanner() {
  const servicesGrid = document.getElementById("homeServicesGrid");
  if (!servicesGrid) return;

  const existing = document.getElementById("homeLuckyWheelBanner");
  const mode = SVU_CONFIG.wheelTriggerMode || "both";
  const wheelAllowedByMode = mode === "seasonal" || mode === "both";
  const isWheelOn = isAppFeatureOn("luckyWheel") && wheelAllowedByMode;

  if (!isWheelOn) {
    if (existing) existing.remove();
    return;
  }

  const student = SVU_AUTH.getCurrentStudent();
  if (student && !canStudentSpinWheel(student)) {
    if (existing) existing.remove();
    return;
  }

  let banner = existing;
  if (!banner) {
    banner = document.createElement("section");
    banner.id = "homeLuckyWheelBanner";
    banner.className = "container my-4";
    const servicesSec = servicesGrid.closest("section") || servicesGrid;
    servicesSec.parentElement.insertBefore(banner, servicesSec);
  }

  const btnHtml = student
    ? '<button type="button" id="homeOpenWheelBtn" class="btn btn-warning text-dark fw-bold px-4 py-2 rounded-3 shadow-sm"><i class="bi bi-arrow-repeat me-1"></i> لفّ العجلة الآن!</button>'
    : '<a href="auth.html?redirect=index.html" class="btn btn-warning text-dark fw-bold px-4 py-2 rounded-3 shadow-sm"><i class="bi bi-box-arrow-in-left me-1"></i> سجّل دخولك للفّ العجلة</a>';

  banner.innerHTML =
    '<div class="rounded-4 p-4 text-white shadow-sm d-flex flex-wrap align-items-center justify-content-between gap-3" style="background:linear-gradient(135deg,#0f2942 0%,#163a5f 60%,#b45309 100%);border:2px solid rgba(245,158,11,0.5);">' +
    '<div class="d-flex align-items-center gap-3">' +
    '<span class="d-inline-flex align-items-center justify-content-center rounded-4 bg-warning text-dark flex-shrink-0" style="width:54px;height:54px;font-size:1.6rem;"><i class="bi bi-stars"></i></span>' +
    '<div><h5 class="fw-bold mb-1 text-warning">' +
    escapeHtml(SVU_CONFIG.wheelTitle || "عجلة الحظ — اربح هديتك!") +
    '</h5><p class="small mb-0 opacity-75">' +
    escapeHtml(
      SVU_CONFIG.wheelSubtitle ||
        "جرّب حظك الآن واربح حسماً فورياً أو رصيداً لمحفظتك!",
    ) +
    "</p></div></div>" +
    btnHtml +
    "</div>";

  document
    .getElementById("homeOpenWheelBtn")
    ?.addEventListener("click", function () {
      openLuckyWheelModal();
    });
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
  if (!faqAccordion.id) faqAccordion.id = "svuFaqAccordion";
  const parentId = faqAccordion.id;

  faqAccordion.innerHTML = SVU_FAQS.map(function (item, idx) {
    return (
      '<div class="accordion-item"><h2 class="accordion-header" id="svuFaqH_' +
      idx +
      '">' +
      '<button class="accordion-button fw-bold collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#svuFaqC_' +
      idx +
      '">' +
      escapeHtml(item.question) +
      "</button></h2>" +
      '<div id="svuFaqC_' +
      idx +
      '" class="accordion-collapse collapse" data-bs-parent="#' +
      escapeHtml(parentId) +
      '">' +
      '<div class="accordion-body text-muted small">' +
      escapeHtml(item.answer).replace(/\n/g, "<br />") +
      "</div></div></div>"
    );
  }).join("");
}

function updateActiveOrdersNavBadge() {
  const student = SVU_AUTH.getCurrentStudent();
  const activeCount = student ? SVU_DB.getActiveStudentOrdersCount(student) : 0;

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
      } else if (dot) {
        dot.remove();
      }
    });

  const bottomBadge = document.getElementById("bottomNavOrdersBadge");
  if (bottomBadge) {
    bottomBadge.textContent = activeCount > 9 ? "9+" : String(activeCount);
    bottomBadge.classList.toggle("d-none", activeCount === 0);
  }
}

function handleGlobalStudentOrderNotifications(detail) {
  if (!detail || detail.isLocal) return;
  const student = SVU_AUTH.getCurrentStudent();
  if (!student) return;

  const changes = Array.isArray(detail.statusChanges)
    ? detail.statusChanges
    : [];
  changes.forEach(function (ch) {
    const o = ch.order;
    if (
      !o ||
      (o.studentAccountId !== student.id &&
        String(o.studentId || "")
          .trim()
          .toLowerCase() !==
          String(student.studentId || "")
            .trim()
            .toLowerCase())
    ) {
      return;
    }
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
    if (e.target.closest('.svu-haptic-btn, a[href*="order-request.html"]')) {
      svuVibrate(25);
    }
  });
}

/* ---------------------------------------------------------
3. الهيدر وقائمة الطالب مع الأفاتار والشريط السفلي
   --------------------------------------------------------- */
function renderNavbarAuth() {
  const navArea = document.getElementById("navAuthArea");
  const student = SVU_AUTH.getCurrentStudent();

  if (navArea) {
    if (!student) {
      navArea.innerHTML =
        '<a href="auth.html" class="btn btn-outline-light px-3"><i class="bi bi-person-circle me-1"></i> دخول / حساب جديد</a>' +
        '<a href="order-request.html" class="btn btn-accent px-4 svu-haptic-btn"><i class="bi bi-send-check me-1"></i> اطلب خدمتك الآن</a>';
    } else {
      const firstName = student.fullName.split(" ")[0] || student.fullName;
      const walletBal = Math.max(0, Number(student.walletBalance || 0));
      navArea.innerHTML =
        '<div class="dropdown">' +
        '<button class="btn btn-outline-light dropdown-toggle d-flex align-items-center gap-2 px-2 py-1" type="button" data-bs-toggle="dropdown">' +
        getStudentAvatarHtml(student, 28) +
        "<span>" +
        escapeHtml(firstName) +
        "</span></button>" +
        '<ul class="dropdown-menu dropdown-menu-end shadow border-0 rounded-3 mt-2">' +
        '<li class="px-3 py-2 border-bottom d-flex align-items-center gap-2">' +
        getStudentAvatarHtml(student, 36) +
        '<div><div class="fw-bold small text-dark">' +
        escapeHtml(student.fullName) +
        "</div>" +
        '<div class="text-muted" style="font-size:0.76rem;">' +
        escapeHtml(student.studentId) +
        (isAppFeatureOn("studentWallet") && walletBal > 0
          ? ' • <strong class="text-success">' +
            formatPrice(walletBal) +
            "</strong>"
          : "") +
        "</div></div></li>" +
        '<li><a class="dropdown-item py-2 small" href="profile.html"><i class="bi bi-person-circle text-info me-1"></i> حسابي وبياناتي</a></li>' +
        '<li><a class="dropdown-item py-2 small" href="student-dashboard.html"><i class="bi bi-list-check text-primary me-1"></i> متابعة طلباتي</a></li>' +
        '<li><a class="dropdown-item py-2 small" href="order-request.html"><i class="bi bi-plus-circle text-success me-1"></i> تقديم طلب جديد</a></li>' +
        '<li><button type="button" id="navOpenNotifsBtn" class="dropdown-item py-2 small"><i class="bi bi-bell-fill text-warning me-1"></i> إشعاراتي</button></li>' +
        '<li><button type="button" id="navEditProfileBtn" class="dropdown-item py-2 small"><i class="bi bi-person-gear text-primary me-1"></i> تعديل بياناتي وصورتي</button></li>' +
        '<li><hr class="dropdown-divider my-1" /></li>' +
        '<li><button type="button" id="navLogoutBtn" class="dropdown-item py-2 small text-danger fw-semibold"><i class="bi bi-box-arrow-right me-1"></i> تسجيل الخروج</button></li>' +
        "</ul></div>" +
        '<a href="order-request.html" class="btn btn-accent px-4 svu-haptic-btn"><i class="bi bi-send-check me-1"></i> اطلب خدمتك الآن</a>';

      document
        .getElementById("navOpenNotifsBtn")
        ?.addEventListener("click", openStudentNotificationsModal);
      document
        .getElementById("navEditProfileBtn")
        ?.addEventListener("click", openStudentProfileModal);
      document
        .getElementById("navLogoutBtn")
        ?.addEventListener("click", async function () {
          const ok = await svuConfirm({
            title: "تسجيل الخروج",
            message: "هل تريد تسجيل الخروج من حسابك الحالي؟",
            confirmText: "نعم، خروج",
            cancelText: "إلغاء",
            variant: "warning",
            icon: "bi-box-arrow-right",
          });
          if (!ok) return;
          await SVU_AUTH.logout();
          showToast("تم تسجيل الخروج بنجاح.", "info");
          setTimeout(function () {
            window.location.href = "index.html";
          }, 500);
        });
    }
  }

  const bottomAccLink = document.getElementById("bottomNavAccountLink");
  const bottomAccLabel = document.getElementById("bottomNavAccountLabel");
  if (bottomAccLink && bottomAccLabel) {
    bottomAccLink.href = student ? "profile.html" : "auth.html";
    bottomAccLabel.textContent = student ? "حسابي" : "دخول";
  }

  initStudentNotificationsBell();
  updateActiveOrdersNavBadge();
}

/* === نهاية الجزء 1 من 3 لملف assets/js/app.js === */
/* =========================================================
   الجزء 2 من 3: إرسال OTP + صفحة الدخول والتسجيل (Firebase Auth + كود الدعوة)
   + صفحة تقديم الطلب (الضغط العالي + المواصفات الذكية + الولاء + المحفظة + الباقات + التفريغ الذكي)
   ========================================================= */

/* ---------------------------------------------------------
   إرسال رسائل OTP عبر Google Apps Script (مع تشخيص دقيق ومهلة آمنة)
   --------------------------------------------------------- */
async function sendPlatformOtpRequest(payload) {
  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(function () {
        controller.abort();
      }, 20000)
    : null;

  try {
    const response = await fetch(SVU_OTP_SCRIPT_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined,
    });

    if (timeoutId) clearTimeout(timeoutId);

    const rawText = await response.text();
    let result = null;
    try {
      result = JSON.parse(rawText);
    } catch (parseErr) {
      console.error("OTP Script non-JSON response:", rawText.slice(0, 300));
      throw new Error(
        "خدمة إرسال البريد لم تُرجع استجابة صالحة. تأكد من صلاحية نشر Google Apps Script (Anyone).",
      );
    }

    if (!response.ok || !result || result.status !== "success") {
      throw new Error(
        (result && result.message) || "تعذر إرسال رمز التحقق من خادم البريد.",
      );
    }
    return true;
  } catch (err) {
    if (timeoutId) clearTimeout(timeoutId);
    if (err && err.name === "AbortError") {
      throw new Error(
        "انتهت مهلة الاتصال بخادم البريد. تحقق من الإنترنت وحاول مجدداً.",
      );
    }
    throw err;
  }
}

async function sendVerificationEmailOtp(email, code, fullName) {
  return sendPlatformOtpRequest({
    type: "otp",
    email: email,
    code: code,
    name: fullName,
  });
}

/* ---------------------------------------------------------
4. صفحة الدخول (Firebase Auth) + التوهج والزر المتحوّل + التسجيل وكود الدعوة + استعادة المرور
   --------------------------------------------------------- */
function initAuthPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const redirectTarget = urlParams.get("redirect") || "student-dashboard.html";
  const initialTab = urlParams.get("tab");
  const refFromUrl = (urlParams.get("ref") || "").trim().toUpperCase();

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

  if (initialTab === "register" || refFromUrl) {
    const regTabBtn = document.getElementById("register-tab");
    if (regTabBtn) new bootstrap.Tab(regTabBtn).show();
  }

  // حقن خانة كود دعوة الصديق اختيارياً داخل نموذج التسجيل (عند تفعيل نظام الدعوة)
  const registerForm = document.getElementById("studentRegisterForm");
  if (
    registerForm &&
    isAppFeatureOn("referralProgram") &&
    !document.getElementById("regReferralCode")
  ) {
    const refWrap = document.createElement("div");
    refWrap.className = "mb-3";
    refWrap.innerHTML =
      '<label for="regReferralCode" class="form-label fw-semibold small">' +
      '<i class="bi bi-gift-fill text-warning me-1"></i> كود دعوة صديق (اختياري)</label>' +
      '<div class="input-group svu-glow-group">' +
      '<span class="input-group-text"><i class="bi bi-ticket-perforated text-primary"></i></span>' +
      '<input type="text" id="regReferralCode" class="form-control text-uppercase" dir="ltr" placeholder="مثال: REF-A1B2C3" />' +
      "</div>";
    const submitAnchor =
      document.getElementById("regSubmitBtn")?.closest(".svu-morph-wrap") ||
      registerForm.querySelector('button[type="submit"]')?.parentElement;
    if (submitAnchor && submitAnchor.parentElement === registerForm) {
      registerForm.insertBefore(refWrap, submitAnchor);
    } else {
      registerForm.appendChild(refWrap);
    }
  }

  const regRefInput = document.getElementById("regReferralCode");
  if (regRefInput && refFromUrl) {
    regRefInput.value = refFromUrl;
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

  const setFieldGlowState = function (inputEl, state) {
    if (!inputEl) return;
    const host = inputEl.closest(".svu-glow-group") || inputEl;
    host.classList.remove("is-valid-glow", "is-error-glow");
    if (state === "valid") host.classList.add("is-valid-glow");
    else if (state === "error") host.classList.add("is-error-glow");
  };

  const triggerAuthShake = function (focusEl) {
    const shell = document.getElementById("authBeamCardShell");
    if (shell) {
      shell.classList.remove("is-shake");
      void shell.offsetWidth;
      shell.classList.add("is-shake");
      setTimeout(function () {
        shell.classList.remove("is-shake");
      }, 450);
    }
    if (focusEl) setFieldGlowState(focusEl, "error");
  };

  const bindLiveGlow = function (id, validatorFn) {
    const el = document.getElementById(id);
    if (!el) return;
    const handler = function () {
      const val = String(el.value || "").trim();
      if (!val) {
        setFieldGlowState(el, "none");
        return;
      }
      setFieldGlowState(el, validatorFn(val) ? "valid" : "none");
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
  };

  bindLiveGlow("loginIdentifier", function (v) {
    return v.length >= 4;
  });
  bindLiveGlow("loginPassword", function (v) {
    return v.length >= 4;
  });
  bindLiveGlow("regFullName", function (v) {
    return v.length >= 3;
  });
  bindLiveGlow("regStudentId", function (v) {
    return v.length >= 4;
  });
  bindLiveGlow("regPhone", function (v) {
    return v.replace(/[^\d]/g, "").length >= 9;
  });
  bindLiveGlow("regEmail", function (v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  });
  bindLiveGlow("regProgram", function (v) {
    return v.length > 0;
  });

  const regPassEl = document.getElementById("regPassword");
  const regConfEl = document.getElementById("regConfirmPassword");
  const syncRegPassGlow = function () {
    if (regPassEl) {
      setFieldGlowState(
        regPassEl,
        regPassEl.value.length >= 6 ? "valid" : "none",
      );
    }
    if (regConfEl) {
      const c = regConfEl.value;
      if (!c) {
        setFieldGlowState(regConfEl, "none");
      } else if (c.length >= 6 && regPassEl && c === regPassEl.value) {
        setFieldGlowState(regConfEl, "valid");
      } else {
        setFieldGlowState(regConfEl, "error");
      }
    }
  };
  regPassEl?.addEventListener("input", syncRegPassGlow);
  regConfEl?.addEventListener("input", syncRegPassGlow);

  // تسجيل الدخول عبر Firebase Auth + الحماية المؤقتة (5 محاولات = قفل 30 ثانية)
  const loginForm = document.getElementById("studentLoginForm");
  const loginErrorBox = document.getElementById("loginErrorBox");
  const loginSubmitBtn =
    document.getElementById("loginSubmitBtn") ||
    (loginForm ? loginForm.querySelector('button[type="submit"]') : null);
  const loginSubmitOrigHtml = loginSubmitBtn ? loginSubmitBtn.innerHTML : "";
  let loginLockTimer = null;

  const getGuard = function () {
    try {
      const p = JSON.parse(localStorage.getItem(SVU_LOGIN_GUARD_KEY) || "{}");
      return {
        attempts: Number(p.attempts || 0),
        lockedUntil: Number(p.lockedUntil || 0),
      };
    } catch (e) {
      return { attempts: 0, lockedUntil: 0 };
    }
  };
  const saveGuard = function (st) {
    try {
      localStorage.setItem(SVU_LOGIN_GUARD_KEY, JSON.stringify(st));
    } catch (e) {}
  };
  const clearGuard = function () {
    if (loginLockTimer) {
      clearInterval(loginLockTimer);
      loginLockTimer = null;
    }
    try {
      localStorage.removeItem(SVU_LOGIN_GUARD_KEY);
    } catch (e) {}
    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.classList.remove("is-loading", "is-success", "is-error");
      loginSubmitBtn.innerHTML = loginSubmitOrigHtml;
    }
  };
  const runLockCountdown = function () {
    if (loginLockTimer) clearInterval(loginLockTimer);
    const tick = function () {
      const rem = getGuard().lockedUntil - Date.now();
      if (rem <= 0) {
        clearGuard();
        if (loginErrorBox) loginErrorBox.classList.add("d-none");
        return false;
      }
      const secs = Math.ceil(rem / 1000);
      if (loginSubmitBtn) {
        loginSubmitBtn.disabled = true;
        loginSubmitBtn.classList.remove("is-loading", "is-success", "is-error");
        loginSubmitBtn.innerHTML =
          '<i class="bi bi-hourglass-split me-1"></i> يرجى الانتظار ' +
          secs +
          " ثانية...";
      }
      if (loginErrorBox) {
        loginErrorBox.textContent =
          "تم إيقاف تسجيل الدخول مؤقتاً بعد عدة محاولات خاطئة. حاول بعد " +
          secs +
          " ثانية.";
        loginErrorBox.classList.remove("d-none");
      }
      return true;
    };
    if (tick()) loginLockTimer = setInterval(tick, 1000);
  };
  if (getGuard().lockedUntil > Date.now()) runLockCountdown();

  loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (loginSubmitBtn?.disabled) return;
    loginErrorBox.classList.add("d-none");
    const guard = getGuard();
    if (guard.lockedUntil > Date.now()) {
      runLockCountdown();
      triggerAuthShake();
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
      return;
    }

    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = true;
      loginSubmitBtn.classList.remove("is-error", "is-success");
      loginSubmitBtn.classList.add("is-loading");
    }

    const res = await SVU_AUTH.login(
      document.getElementById("loginIdentifier").value,
      document.getElementById("loginPassword").value,
    );

    if (!res.ok) {
      if (loginSubmitBtn) {
        loginSubmitBtn.disabled = false;
        loginSubmitBtn.classList.remove("is-loading", "is-success");
      }
      const next = guard.attempts + 1;
      if (next >= 5) {
        saveGuard({ attempts: 0, lockedUntil: Date.now() + 30000 });
        runLockCountdown();
      } else {
        saveGuard({ attempts: next, lockedUntil: 0 });
        const left = 5 - next;
        loginErrorBox.textContent =
          res.error + (left <= 2 ? " (تبقّى " + left + " محاولات)" : "");
        loginErrorBox.classList.remove("d-none");
      }
      triggerAuthShake(document.getElementById("loginPassword"));
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
      return;
    }

    clearGuard();
    svuVibrate(35);
    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = true;
      loginSubmitBtn.classList.remove("is-loading");
      loginSubmitBtn.classList.add("is-success");
    }
    playNotificationSound("success");
    SVU_PUSH.requestPermission();
    showToast("أهلاً بعودتك، " + res.student.fullName + "!", "success");
    setTimeout(function () {
      window.location.href = redirectTarget;
    }, 520);
  });

  // استعادة كلمة المرور عبر رابط Firebase Authentication الرسمي والمشفّر
  const openForgotBtn = document.getElementById("openForgotPassModalBtn");
  const forgotModalEl = document.getElementById("forgotPassModal");
  const forgotModal = forgotModalEl
    ? bootstrap.Modal.getOrCreateInstance(forgotModalEl)
    : null;
  const forgotErrorBox = document.getElementById("forgotErrorBox");
  const forgotSuccessBox = document.getElementById("forgotSuccessBox");
  const forgotNoEmailWaWrap = document.getElementById("forgotNoEmailWaWrap");
  const forgotNoEmailWaBtn = document.getElementById("forgotNoEmailWaBtn");
  const forgotStep1Form = document.getElementById("forgotStep1Form");
  const forgotStep2Form = document.getElementById("forgotStep2Form");
  const forgotIdentifierInput = document.getElementById(
    "forgotIdentifierInput",
  );
  const forgotSendCodeBtn = document.getElementById("forgotSendCodeBtn");
  const forgotSubtitle = document.getElementById("forgotModalSubtitle");

  const resetForgotModalUI = function () {
    forgotErrorBox?.classList.add("d-none");
    forgotSuccessBox?.classList.add("d-none");
    forgotNoEmailWaWrap?.classList.add("d-none");
    forgotStep1Form?.classList.remove("d-none");
    forgotStep2Form?.classList.add("d-none");
    if (forgotSubtitle) {
      forgotSubtitle.textContent =
        "أدخل بريدك الإلكتروني أو رقمك الجامعي وسنرسل لك رابطاً رسمياً وآمناً من Google لإعادة تعيين كلمة المرور فوراً.";
    }
  };

  openForgotBtn?.addEventListener("click", function () {
    resetForgotModalUI();
    if (forgotIdentifierInput) {
      forgotIdentifierInput.value =
        document.getElementById("loginIdentifier")?.value.trim() || "";
    }
    forgotModal?.show();
  });

  forgotStep1Form?.addEventListener("submit", async function (e) {
    e.preventDefault();
    forgotErrorBox?.classList.add("d-none");
    forgotSuccessBox?.classList.add("d-none");
    forgotNoEmailWaWrap?.classList.add("d-none");

    const identifier = forgotIdentifierInput
      ? forgotIdentifierInput.value.trim()
      : "";
    if (!identifier) {
      if (forgotErrorBox) {
        forgotErrorBox.textContent =
          "يرجى إدخال البريد الإلكتروني أو الرقم الجامعي أو رقم الواتساب.";
        forgotErrorBox.classList.remove("d-none");
      }
      return playNotificationSound("error");
    }

    const origHtml = forgotSendCodeBtn ? forgotSendCodeBtn.innerHTML : "";
    if (forgotSendCodeBtn) {
      forgotSendCodeBtn.disabled = true;
      forgotSendCodeBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span> جاري الإرسال...';
    }

    try {
      const res = await SVU_AUTH.sendPasswordResetLink(identifier);
      if (!res.ok) {
        if (forgotErrorBox) {
          forgotErrorBox.textContent = res.error;
          forgotErrorBox.classList.remove("d-none");
        }
        if (res.noEmail && forgotNoEmailWaWrap && forgotNoEmailWaBtn) {
          const cleanWa = String(SVU_CONFIG.whatsappNumber || "").replace(
            /[^\d]/g,
            "",
          );
          const waMsg =
            "مرحباً إدارة " +
            SVU_CONFIG.brandName +
            "، نسيت كلمة مرور حسابي.\n• المعرّف: " +
            identifier;
          forgotNoEmailWaBtn.href =
            "https://wa.me/" + cleanWa + "?text=" + encodeURIComponent(waMsg);
          forgotNoEmailWaBtn.classList.add("svu-wa-link");
          forgotNoEmailWaBtn.setAttribute("data-wa-text", waMsg);
          forgotNoEmailWaWrap.classList.remove("d-none");
        }
        return playNotificationSound("error");
      }

      if (forgotSuccessBox) {
        forgotSuccessBox.textContent =
          "تم إرسال رابط استعادة كلمة المرور الرسمي إلى بريدك (" +
          maskEmailAddress(res.email) +
          "). افتح الرابط من البريد الوارد أو مجلد الرسائل غير المرغوب فيها (Spam) لتعيين كلمة مرور جديدة فوراً.";
        forgotSuccessBox.classList.remove("d-none");
      }
      playNotificationSound("success");
      showToast(
        "تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني!",
        "success",
      );
    } finally {
      if (forgotSendCodeBtn) {
        forgotSendCodeBtn.disabled = false;
        forgotSendCodeBtn.innerHTML = origHtml;
      }
    }
  });

  // التسجيل بكود البريد الإلكتروني (OTP) + كود الدعوة + إنشاء الحساب في Firebase Auth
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

  const startOtpCooldown = function (sec) {
    if (otpResendTimer) clearInterval(otpResendTimer);
    if (!otpResendBtn || !otpResendText) return;
    let rem = sec || 60;
    otpResendBtn.disabled = true;
    otpResendText.textContent = "إعادة الإرسال بعد " + rem + " ثانية";
    otpResendTimer = setInterval(function () {
      rem -= 1;
      if (rem <= 0) {
        clearInterval(otpResendTimer);
        otpResendTimer = null;
        otpResendBtn.disabled = false;
        otpResendText.textContent = "إعادة إرسال الرمز";
      } else {
        otpResendText.textContent = "إعادة الإرسال بعد " + rem + " ثانية";
      }
    }, 1000);
  };

  otpCodeInput?.addEventListener("input", function () {
    otpCodeInput.value = normalizeArabicDigits(otpCodeInput.value)
      .replace(/[^\d]/g, "")
      .slice(0, 6);
  });
  otpModalEl?.addEventListener("shown.bs.modal", function () {
    otpCodeInput?.focus();
  });

  registerForm?.addEventListener("submit", async function (e) {
    e.preventDefault();
    registerErrorBox.classList.add("d-none");

    const fullName = document.getElementById("regFullName").value.trim();
    const studentId = document.getElementById("regStudentId").value.trim();
    const phone = document.getElementById("regPhone").value.trim();
    const email = (document.getElementById("regEmail")?.value || "")
      .trim()
      .toLowerCase();
    const program = document.getElementById("regProgram").value;
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;
    const referredByCode = (
      document.getElementById("regReferralCode")?.value || ""
    )
      .trim()
      .toUpperCase();

    if (password !== confirmPassword) {
      registerErrorBox.textContent = "كلمتا المرور غير متطابقتين.";
      registerErrorBox.classList.remove("d-none");
      triggerAuthShake(document.getElementById("regConfirmPassword"));
      return playNotificationSound("error");
    }

    const candidateData = {
      fullName: fullName,
      studentId: studentId,
      phone: phone,
      email: email,
      emailVerified: true,
      program: program,
      password: password,
      referredByCode: referredByCode,
    };

    const submitBtn =
      document.getElementById("regSubmitBtn") ||
      registerForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.remove("is-success", "is-error");
      submitBtn.classList.add("is-loading");
    }

    try {
      const preCheck = await SVU_AUTH.validateBeforeRegister(candidateData);
      if (!preCheck.ok) {
        registerErrorBox.textContent = preCheck.error;
        registerErrorBox.classList.remove("d-none");
        triggerAuthShake();
        playNotificationSound("error");
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove("is-loading", "is-success");
        }
        return;
      }

      const code = generateSixDigitOtp();
      await sendVerificationEmailOtp(email, code, fullName);
      pendingOtpState = {
        code: code,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0,
        data: candidateData,
      };
      if (otpTargetEmailEl) otpTargetEmailEl.textContent = email;
      if (otpCodeInput) otpCodeInput.value = "";
      otpErrorBox?.classList.add("d-none");
      otpSuccessBox?.classList.add("d-none");
      startOtpCooldown(60);

      if (submitBtn) {
        submitBtn.classList.remove("is-loading");
        submitBtn.classList.add("is-success");
      }
      playNotificationSound("success");
      showToast(
        "تم إرسال رمز التفعيل إلى بريدك الإلكتروني (تفقّد الوارد أو Spam).",
        "info",
      );
      setTimeout(function () {
        otpModal?.show();
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove("is-success");
        }
      }, 420);
    } catch (err) {
      registerErrorBox.textContent =
        (err && err.message) || "تعذر إرسال رمز التفعيل إلى بريدك الإلكتروني.";
      registerErrorBox.classList.remove("d-none");
      triggerAuthShake();
      playNotificationSound("error");
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading", "is-success");
      }
    }
  });

  otpVerifyForm?.addEventListener("submit", async function (e) {
    e.preventDefault();
    otpErrorBox?.classList.add("d-none");
    if (!pendingOtpState) return;
    const entered = normalizeArabicDigits(otpCodeInput?.value || "").replace(
      /[^\d]/g,
      "",
    );
    if (entered.length !== 6) {
      otpErrorBox.textContent = "أدخل الرمز المكوّن من 6 أرقام.";
      otpErrorBox.classList.remove("d-none");
      return;
    }
    if (Date.now() > pendingOtpState.expiresAt) {
      otpErrorBox.textContent = "انتهت صلاحية الرمز (5 دقائق).";
      otpErrorBox.classList.remove("d-none");
      return;
    }
    if (entered !== pendingOtpState.code) {
      pendingOtpState.attempts += 1;
      if (pendingOtpState.attempts >= 5) pendingOtpState.expiresAt = 0;
      otpErrorBox.textContent = "رمز التفعيل غير صحيح.";
      otpErrorBox.classList.remove("d-none");
      return playNotificationSound("error");
    }

    const orig = otpConfirmBtn ? otpConfirmBtn.innerHTML : "";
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
        return;
      }
      if (otpResendTimer) clearInterval(otpResendTimer);
      pendingOtpState = null;
      otpModal?.hide();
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
        otpConfirmBtn.innerHTML = orig;
      }
    }
  });

  otpResendBtn?.addEventListener("click", async function () {
    if (!pendingOtpState || otpResendBtn.disabled) return;
    otpResendBtn.disabled = true;
    try {
      const code = generateSixDigitOtp();
      await sendVerificationEmailOtp(
        pendingOtpState.data.email,
        code,
        pendingOtpState.data.fullName,
      );
      pendingOtpState.code = code;
      pendingOtpState.expiresAt = Date.now() + 5 * 60 * 1000;
      pendingOtpState.attempts = 0;
      if (otpSuccessBox) {
        otpSuccessBox.textContent = "تم إرسال رمز تفعيل جديد إلى بريدك.";
        otpSuccessBox.classList.remove("d-none");
      }
      startOtpCooldown(60);
    } catch (err) {
      showToast((err && err.message) || "تعذر إعادة الإرسال.", "danger");
      otpResendBtn.disabled = false;
    }
  });
}

/* ---------------------------------------------------------
5. صفحة تقديم الطلب + الضغط العالي + المواصفات الذكية + الولاء + المحفظة + الباقات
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
    if (registerLink) {
      registerLink.href = "auth.html?tab=register&redirect=" + currentPath;
    }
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

  const couponWrap = document.getElementById("couponSectionWrapper");
  const couponInput = document.getElementById("couponCodeInput");
  const applyCouponBtn = document.getElementById("applyCouponBtn");
  const removeCouponBtn = document.getElementById("removeCouponBtn");
  const couponFeedback = document.getElementById("couponFeedbackMsg");

  const depositSection = document.getElementById("depositPlanSection");
  const payPlanFullRadio = document.getElementById("payPlanFull");
  const payPlanDepositRadio = document.getElementById("payPlanDeposit");
  const convSypInput = document.getElementById("convSypInput");
  const convUsdInput = document.getElementById("convUsdInput");

  let uploadedReceiptBase64 = "";
  _activeAppliedCouponCode = "";

  // 1. حقن بانر الضغط العالي (Busy Mode) إن كان مفعّلاً من لوحة التحكم
  const syncOrderBusyBanner = function () {
    let busyEl = document.getElementById("orderPageBusyBanner");
    if (!SVU_CONFIG.busyModeEnabled) {
      if (busyEl) busyEl.remove();
      return;
    }
    if (!busyEl) {
      busyEl = document.createElement("div");
      busyEl.id = "orderPageBusyBanner";
      busyEl.className =
        "alert alert-danger border-0 rounded-4 shadow-sm mb-3 small";
      mainContent.prepend(busyEl);
    }
    busyEl.innerHTML =
      '<div class="d-flex align-items-start gap-2">' +
      '<i class="bi bi-exclamation-octagon-fill fs-5 text-danger flex-shrink-0"></i>' +
      "<div><strong>" +
      escapeHtml(SVU_CONFIG.busyModeTitle || "ضغط طلبات مرتفع حالياً") +
      "</strong><div>" +
      escapeHtml(SVU_CONFIG.busyModeMessage || "") +
      "</div>" +
      (SVU_CONFIG.busyModeBlockUrgent
        ? '<div class="fw-bold mt-1">ملاحظة: الطلبات المستعجلة موقوفة مؤقتاً — يرجى اختيار موعد تسليم بعد أكثر من ' +
          Number(SVU_CONFIG.urgentDays || 3) +
          " أيام.</div>"
        : "") +
      "</div></div>";
  };

  // 2. حقن صندوق «مُنشئ مواصفات الطلب الذكي» ديناميكياً حسب الخدمة
  let smartBriefBox = document.getElementById("svuSmartBriefBox");
  if (!smartBriefBox && orderDetailsInput) {
    smartBriefBox = document.createElement("div");
    smartBriefBox.id = "svuSmartBriefBox";
    smartBriefBox.className = "p-3 bg-light border rounded-4 mb-3 d-none";
    const anchor =
      orderDetailsInput.closest(".mb-3, .col-12") || orderDetailsInput;
    anchor.insertAdjacentElement("beforebegin", smartBriefBox);
  }

  const renderSmartBriefBuilder = function () {
    if (!smartBriefBox) return;
    if (
      !isAppFeatureOn("smartBriefBuilder") ||
      typeof SVU_V2_MANAGER === "undefined"
    ) {
      smartBriefBox.classList.add("d-none");
      smartBriefBox.innerHTML = "";
      return;
    }
    const srvKey = serviceSelect.value;
    const presets = SVU_V2_MANAGER.getContent().briefPresets?.[srvKey];
    if (!Array.isArray(presets) || presets.length === 0) {
      smartBriefBox.classList.add("d-none");
      smartBriefBox.innerHTML = "";
      return;
    }
    smartBriefBox.classList.remove("d-none");
    smartBriefBox.innerHTML =
      '<div class="fw-bold small text-primary mb-2"><i class="bi bi-ui-checks-grid text-warning me-1"></i> مواصفات سريعة لتنفيذ طلبك بدقة (اختياري):</div>' +
      '<div class="row g-2">' +
      presets
        .map(function (f, idx) {
          return (
            '<div class="col-md-6">' +
            '<label class="form-label small fw-semibold mb-1">' +
            escapeHtml(f.label) +
            "</label>" +
            '<select class="form-select form-select-sm svu-brief-select" data-label="' +
            escapeHtml(f.label) +
            '" id="svuBriefFld_' +
            idx +
            '">' +
            '<option value="">— اختر —</option>' +
            (f.options || [])
              .map(function (opt) {
                return (
                  '<option value="' +
                  escapeHtml(opt) +
                  '">' +
                  escapeHtml(opt) +
                  "</option>"
                );
              })
              .join("") +
            "</select></div>"
          );
        })
        .join("") +
      "</div>";
  };

  const collectSmartBriefDetails = function () {
    const out = [];
    document.querySelectorAll(".svu-brief-select").forEach(function (sel) {
      if (sel.value) {
        out.push({
          label: sel.getAttribute("data-label") || "مواصفة",
          value: sel.value,
        });
      }
    });
    return out;
  };

  // 3. حقن خيار الدفع من محفظة الطالب الداخلية (إن كان لديه رصيد)
  let walletPayBox = document.getElementById("svuWalletUseBox");
  if (!walletPayBox && paymentMethodSelect) {
    walletPayBox = document.createElement("div");
    walletPayBox.id = "svuWalletUseBox";
    walletPayBox.className =
      "p-3 bg-success bg-opacity-10 border border-success border-opacity-25 rounded-4 mb-3 d-none";
    walletPayBox.innerHTML =
      '<div class="form-check form-switch mb-0">' +
      '<input class="form-check-input" type="checkbox" id="useStudentWalletCheck" />' +
      '<label class="form-check-label small fw-bold text-success" for="useStudentWalletCheck">' +
      '<i class="bi bi-wallet-fill me-1"></i> خصم من رصيد محفظتي المتاح (<span id="orderWalletAvailText">0</span>)' +
      "</label></div>" +
      '<div id="orderWalletAppliedHint" class="text-muted mt-1 d-none" style="font-size:0.75rem;"></div>';
    const payAnchor =
      paymentMethodSelect.closest(".mb-3, .col-md-6, .col-12") ||
      paymentMethodSelect;
    payAnchor.insertAdjacentElement("beforebegin", walletPayBox);
  }
  const useWalletChk = document.getElementById("useStudentWalletCheck");

  // 4. قراءة باقة مواد جاهزة (?bundle=...) إن وجدت بالرابط
  const urlQuery = new URLSearchParams(window.location.search);
  const preBundleId = urlQuery.get("bundle") || "";
  const activeBundle =
    preBundleId && typeof SVU_V2_MANAGER !== "undefined"
      ? (SVU_V2_MANAGER.getContent().bundles || []).find(
          (b) => b.id === preBundleId && b.active !== false,
        )
      : null;

  if (activeBundle) {
    let bBanner = document.getElementById("orderActiveBundleBanner");
    if (!bBanner) {
      bBanner = document.createElement("div");
      bBanner.id = "orderActiveBundleBanner";
      bBanner.className =
        "alert alert-success border-0 rounded-4 shadow-sm mb-3 small";
      bBanner.innerHTML =
        '<i class="bi bi-boxes me-1"></i> <strong>باقة مفعّلة:</strong> ' +
        escapeHtml(activeBundle.title) +
        " — السعر التوفيري: <strong>" +
        formatPrice(activeBundle.bundlePrice) +
        "</strong> (خصم " +
        Number(activeBundle.discountPercent || 0) +
        "%)";
      mainContent.prepend(bBanner);
    }
    if (orderDetailsInput && !orderDetailsInput.value.trim()) {
      orderDetailsInput.value =
        "طلب ضمن الباقة التوفيرية: " +
        activeBundle.title +
        (activeBundle.desc ? " (" + activeBundle.desc + ")" : "");
    }
  }

  const getSelectedPaymentPlan = function () {
    const activeStu = SVU_AUTH.getCurrentStudent() || currentStudent;
    const canDeposit = Boolean(
      SVU_CONFIG.depositSystemEnabled && activeStu && activeStu.allowDeposit,
    );
    if (!canDeposit) return { plan: "full", percent: 100 };
    if (payPlanDepositRadio && payPlanDepositRadio.checked) {
      return {
        plan: "deposit",
        percent: Math.min(
          90,
          Math.max(10, Number(activeStu.depositPercent || 50)),
        ),
      };
    }
    return { plan: "full", percent: 100 };
  };

  let floatingBar = document.getElementById("svuFloatingSummaryBar");
  if (!floatingBar) {
    floatingBar = document.createElement("div");
    floatingBar.id = "svuFloatingSummaryBar";
    floatingBar.className = "svu-floating-summary";
    floatingBar.innerHTML =
      '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
      '<div class="flex-grow-1" style="min-width:170px;">' +
      '<div class="d-flex align-items-center gap-2"><i class="bi bi-bag-check-fill text-warning"></i><span id="floatSrvName" class="fw-bold small text-truncate" style="max-width:240px;">اختر الخدمة</span></div>' +
      '<div id="floatOrderMeta" class="text-light opacity-75" style="font-size:0.75rem;">—</div></div>' +
      '<div class="d-flex align-items-center gap-3">' +
      '<div class="text-end"><div id="floatPriceLabel" style="font-size:0.68rem;" class="text-light opacity-75">التكلفة التقديرية</div><div id="floatFinalPrice" class="fw-bold text-warning fs-6">0</div></div>' +
      '<button type="button" id="floatSubmitShortcutBtn" class="btn btn-accent btn-sm fw-bold px-3 py-2 text-nowrap rounded-3"><i class="bi bi-send-check me-1"></i> تثبيت الطلب</button>' +
      "</div></div>";
    document.body.appendChild(floatingBar);
    document
      .getElementById("floatSubmitShortcutBtn")
      .addEventListener("click", function () {
        svuVibrate(30);
        if (form.checkValidity()) form.requestSubmit();
        else form.reportValidity();
      });
  }

  const syncCouponAndDepositVisibility = function () {
    const activeStu = SVU_AUTH.getCurrentStudent() || currentStudent;
    if (couponWrap) {
      couponWrap.classList.toggle("d-none", !SVU_CONFIG.couponsEnabled);
      if (!SVU_CONFIG.couponsEnabled) _activeAppliedCouponCode = "";
    }
    const canDeposit = Boolean(
      SVU_CONFIG.depositSystemEnabled && activeStu && activeStu.allowDeposit,
    );
    if (depositSection) {
      depositSection.classList.toggle("d-none", !canDeposit);
      if (!canDeposit && payPlanFullRadio) payPlanFullRadio.checked = true;
      const pctEl = document.getElementById("depositPercentLabel");
      if (pctEl) {
        pctEl.textContent = String(Number(activeStu.depositPercent || 50));
      }
    }

    const walletBal = Math.max(0, Number(activeStu?.walletBalance || 0));
    const showWallet = isAppFeatureOn("studentWallet") && walletBal > 0;
    if (walletPayBox) {
      walletPayBox.classList.toggle("d-none", !showWallet);
      if (!showWallet && useWalletChk) useWalletChk.checked = false;
      const availEl = document.getElementById("orderWalletAvailText");
      if (availEl) availEl.textContent = formatPrice(walletBal);
    }
  };

  const syncShamCashAmountAndConverter = function (dueNowSyp, isDeposit) {
    const dueBox = document.getElementById("chamAmountDueNowBox");
    const dueLbl = document.getElementById("chamAmountDueLabel");
    const dueSypEl = document.getElementById("chamAmountDueSyp");
    const dueUsdEl = document.getElementById("chamAmountDueUsd");
    const convBox = document.getElementById("chamUsdConverterBox");

    if (dueBox && dueSypEl && dueUsdEl) {
      if (dueNowSyp > 0) {
        dueBox.classList.remove("d-none");
        if (dueLbl) {
          dueLbl.textContent = isDeposit
            ? "مبلغ العربون المطلوب تحويله الآن:"
            : "المبلغ المطلوب تحويله الآن:";
        }
        dueSypEl.textContent = formatPrice(dueNowSyp);
        const usd = SVU_CONFIG.exchangeRateEnabled
          ? convertSypToUsd(dueNowSyp)
          : 0;
        dueUsdEl.textContent = usd > 0 ? "≈ " + formatUsdPrice(usd) : "";
        dueUsdEl.classList.toggle("d-none", usd <= 0);
      } else {
        dueBox.classList.add("d-none");
      }
    }

    if (convBox) {
      const showConv = Boolean(
        SVU_CONFIG.exchangeRateEnabled &&
        Number(SVU_CONFIG.usdToSypRate || 0) > 0,
      );
      convBox.classList.toggle("d-none", !showConv);
      if (showConv) {
        const rateEl = document.getElementById("chamExRateDisplay");
        const noteEl = document.getElementById("chamExRateNote");
        if (rateEl) {
          rateEl.textContent =
            "1$ = " +
            Number(SVU_CONFIG.usdToSypRate).toLocaleString("en-US") +
            " " +
            SVU_CONFIG.currency;
        }
        if (noteEl) noteEl.textContent = SVU_CONFIG.exchangeRateNote || "";
        if (
          convSypInput &&
          convUsdInput &&
          document.activeElement !== convSypInput &&
          document.activeElement !== convUsdInput
        ) {
          convSypInput.value = dueNowSyp > 0 ? String(dueNowSyp) : "";
          convUsdInput.value =
            dueNowSyp > 0 ? String(convertSypToUsd(dueNowSyp)) : "";
        }
      }
    }
  };

  convSypInput?.addEventListener("input", function () {
    const syp = Number(convSypInput.value || 0);
    if (convUsdInput) {
      convUsdInput.value = syp > 0 ? String(convertSypToUsd(syp)) : "";
    }
  });
  convUsdInput?.addEventListener("input", function () {
    const usd = Number(convUsdInput.value || 0);
    if (convSypInput) {
      convSypInput.value = usd > 0 ? String(convertUsdToSyp(usd)) : "";
    }
  });

  const updateCalculator = function () {
    const activeStu = SVU_AUTH.getCurrentStudent() || currentStudent;
    syncOrderBusyBanner();
    syncCouponAndDepositVisibility();

    const lockedProgVal =
      (activeStu && activeStu.program && SVU_PROGRAMS[activeStu.program]
        ? activeStu.program
        : programSelect.value) || "";
    if (lockedProgVal && programSelect.value !== lockedProgVal) {
      programSelect.value = lockedProgVal;
    }
    const result = calculateOrderPrice(
      lockedProgVal,
      serviceSelect.value,
      deadlineInput.value,
      {
        student: activeStu,
        couponCode: _activeAppliedCouponCode,
      },
    );

    let totalAfterDiscounts = result.finalPrice;
    if (activeBundle && Number(activeBundle.bundlePrice || 0) > 0) {
      totalAfterDiscounts = Math.max(
        0,
        Number(activeBundle.bundlePrice) +
          (result.isUrgent ? result.urgentFee : 0) -
          result.couponDiscount,
      );
    }

    const walletAvail = Math.max(0, Number(activeStu?.walletBalance || 0));
    const planInfo = getSelectedPaymentPlan();
    const isDeposit = planInfo.plan === "deposit";
    const baseDueNow = isDeposit
      ? Math.round((totalAfterDiscounts * planInfo.percent) / 100)
      : totalAfterDiscounts;

    let walletUsed = 0;
    if (useWalletChk && useWalletChk.checked && walletAvail > 0) {
      walletUsed = Math.min(walletAvail, baseDueNow);
    }
    const netDueNow = Math.max(0, baseDueNow - walletUsed);

    const walletHint = document.getElementById("orderWalletAppliedHint");
    if (walletHint) {
      if (walletUsed > 0) {
        walletHint.innerHTML =
          'سيتم خصم <strong class="text-success">' +
          formatPrice(walletUsed) +
          "</strong> من محفظتك — المطلوب تحويله الآن: <strong>" +
          formatPrice(netDueNow) +
          "</strong>" +
          (netDueNow === 0 ? " (مغطّى بالكامل من المحفظة ✓)" : "");
        walletHint.classList.remove("d-none");
      } else {
        walletHint.classList.add("d-none");
      }
    }

    if (paymentRefInput) {
      paymentRefInput.required = netDueNow > 0;
    }

    const calcBasePrice = document.getElementById("calcBasePrice");
    const calcUrgentRow = document.getElementById("calcUrgentRow");
    const calcUrgentFee = document.getElementById("calcUrgentFee");
    const calcDiscountRow = document.getElementById("calcDiscountRow");
    const calcOfferLabel = document.getElementById("calcOfferLabel");
    const calcDiscountAmount = document.getElementById("calcDiscountAmount");
    const calcCouponRow = document.getElementById("calcCouponRow");
    const calcCouponLabel = document.getElementById("calcCouponLabel");
    const calcCouponAmount = document.getElementById("calcCouponAmount");
    const calcFinalPrice = document.getElementById("calcFinalPrice");
    const calcUsdWrap = document.getElementById("calcUsdWrap");
    const calcUsdPrice = document.getElementById("calcUsdPrice");
    const calcOfferBadge = document.getElementById("calcOfferBadge");

    if (calcBasePrice) {
      calcBasePrice.textContent = formatPrice(
        activeBundle ? activeBundle.bundlePrice : result.basePrice,
      );
    }
    if (calcFinalPrice) {
      calcFinalPrice.textContent = formatPrice(totalAfterDiscounts);
    }

    if (result.isUrgent && result.urgentFee > 0) {
      calcUrgentRow?.classList.remove("d-none");
      if (calcUrgentFee) {
        calcUrgentFee.textContent = "+ " + formatPrice(result.urgentFee);
      }
      deadlineAlert.innerHTML =
        SVU_CONFIG.busyModeEnabled && SVU_CONFIG.busyModeBlockUrgent
          ? '<span class="text-danger fw-bold"><i class="bi bi-x-octagon-fill"></i> التسليم المستعجل موقوف مؤقتاً بسبب ضغط الطلبات — اختر تاريخاً أبعد.</span>'
          : '<span class="text-danger fw-semibold"><i class="bi bi-alarm-fill"></i> موعد تسليم مستعجل - تم إضافة أولوية تنفيذ.</span>';
    } else {
      calcUrgentRow?.classList.add("d-none");
      deadlineAlert.innerHTML = deadlineInput.value
        ? '<span class="text-success"><i class="bi bi-calendar-check"></i> متبقي ' +
          getDaysRemaining(deadlineInput.value) +
          " يوم على التسليم.</span>"
        : "";
    }

    const loyaltyDisc = Number(result.loyaltyDiscount || 0);
    const nonCouponDiscount =
      result.programDiscount +
      result.globalDiscount +
      result.personalDiscount +
      loyaltyDisc;
    if (nonCouponDiscount > 0 && result.basePrice > 0 && !activeBundle) {
      calcDiscountRow?.classList.remove("d-none");
      if (calcOfferLabel) {
        calcOfferLabel.innerHTML =
          loyaltyDisc > 0
            ? '<i class="bi bi-trophy-fill text-warning"></i> حسم الولاء والعروض:'
            : result.personalDiscount > 0
              ? '<i class="bi bi-stars"></i> حسم وعرض خاص:'
              : '<i class="bi bi-stars"></i> عرض خاص:';
      }
      if (calcDiscountAmount) {
        calcDiscountAmount.textContent = "- " + formatPrice(nonCouponDiscount);
      }
    } else {
      calcDiscountRow?.classList.add("d-none");
    }

    if (result.couponDiscount > 0 && result.couponCode) {
      calcCouponRow?.classList.remove("d-none");
      if (calcCouponLabel) {
        calcCouponLabel.innerHTML =
          '<i class="bi bi-ticket-perforated-fill"></i> ' +
          escapeHtml(result.couponLabel);
      }
      if (calcCouponAmount) {
        calcCouponAmount.textContent =
          "- " + formatPrice(result.couponDiscount);
      }
    } else {
      calcCouponRow?.classList.add("d-none");
    }

    if (result.discount > 0 && result.basePrice > 0 && !activeBundle) {
      calcOfferBadge?.classList.remove("d-none");
      if (calcOfferBadge) {
        calcOfferBadge.innerHTML =
          '<i class="bi bi-patch-check-fill me-1"></i> ' +
          escapeHtml(result.offerNote);
      }
    } else {
      calcOfferBadge?.classList.add("d-none");
    }

    if (calcUsdWrap && calcUsdPrice) {
      const usdVal = SVU_CONFIG.exchangeRateEnabled
        ? convertSypToUsd(totalAfterDiscounts)
        : 0;
      const showUsd = Boolean(SVU_CONFIG.exchangeRateEnabled && usdVal > 0);
      calcUsdWrap.classList.toggle("d-none", !showUsd);
      if (showUsd) {
        calcUsdPrice.textContent = "≈ " + formatUsdPrice(usdVal);
      }
    }

    const depLater = Math.max(0, totalAfterDiscounts - baseDueNow);

    const depNowPrev = document.getElementById("depositNowPreview");
    const depLaterPrev = document.getElementById("depositLaterPreview");
    if (depNowPrev && depLaterPrev && activeStu && activeStu.allowDeposit) {
      const pct = Math.min(
        90,
        Math.max(10, Number(activeStu.depositPercent || 50)),
      );
      const sampleNow = Math.round((totalAfterDiscounts * pct) / 100);
      depNowPrev.textContent = formatPrice(sampleNow);
      depLaterPrev.textContent = formatPrice(
        Math.max(0, totalAfterDiscounts - sampleNow),
      );
    }

    const calcDepBox = document.getElementById("calcDepositBox");
    if (calcDepBox) {
      calcDepBox.classList.toggle(
        "d-none",
        !(isDeposit && totalAfterDiscounts > 0),
      );
      if (isDeposit && totalAfterDiscounts > 0) {
        document.getElementById("calcDepositNowSyp").textContent =
          formatPrice(netDueNow);
        document.getElementById("calcDepositLaterSyp").textContent =
          formatPrice(depLater);
        const nowUsd = SVU_CONFIG.exchangeRateEnabled
          ? convertSypToUsd(netDueNow)
          : 0;
        const latUsd = SVU_CONFIG.exchangeRateEnabled
          ? convertSypToUsd(depLater)
          : 0;
        document.getElementById("calcDepositNowUsd").textContent =
          nowUsd > 0 ? "≈ " + formatUsdPrice(nowUsd) : "";
        document.getElementById("calcDepositLaterUsd").textContent =
          latUsd > 0 ? "≈ " + formatUsdPrice(latUsd) : "";
      }
    }

    syncShamCashAmountAndConverter(netDueNow, isDeposit);

    const srv = SVU_SERVICES[serviceSelect.value];
    if (!srv) {
      floatingBar.classList.remove("visible");
      document.body.classList.remove("has-floating-summary");
    } else {
      document.getElementById("floatSrvName").textContent = activeBundle
        ? activeBundle.title
        : srv.name;
      const usdDue = SVU_CONFIG.exchangeRateEnabled
        ? convertSypToUsd(netDueNow)
        : 0;
      document.getElementById("floatPriceLabel").textContent =
        walletUsed > 0 && netDueNow === 0
          ? "مغطّى من المحفظة"
          : isDeposit
            ? "العربون المطلوب الآن"
            : "المطلوب الآن";
      document.getElementById("floatFinalPrice").textContent =
        formatPrice(netDueNow) +
        (usdDue > 0 ? " (" + formatUsdPrice(usdDue) + ")" : "");
      const meta = [];
      if (courseCodeInput?.value.trim()) {
        meta.push("المادة: " + courseCodeInput.value.trim());
      }
      if (walletUsed > 0) meta.push("محفظة: -" + formatPrice(walletUsed));
      if (isDeposit) meta.push("عربون " + planInfo.percent + "%");
      if (result.couponCode) meta.push("كود: " + result.couponCode);
      if (deadlineInput.value) {
        meta.push(
          "التسليم خلال " +
            Math.max(0, getDaysRemaining(deadlineInput.value)) +
            " يوم",
        );
      }
      document.getElementById("floatOrderMeta").textContent =
        meta.join(" • ") || "حدّد موعد التسليم";
      floatingBar.classList.add("visible");
      document.body.classList.add("has-floating-summary");
    }

    return Object.assign({}, result, {
      finalPrice: totalAfterDiscounts,
      paymentPlan: planInfo.plan,
      depositPercent: planInfo.percent,
      depositExpected: baseDueNow,
      walletUsed: walletUsed,
      netDueNow: netDueNow,
    });
  };
  useWalletChk?.addEventListener("change", updateCalculator);

  applyCouponBtn?.addEventListener("click", function () {
    const activeStu = SVU_AUTH.getCurrentStudent() || currentStudent;
    const rawCode = couponInput ? couponInput.value.trim().toUpperCase() : "";
    const lockedProgVal =
      (activeStu && activeStu.program && SVU_PROGRAMS[activeStu.program]
        ? activeStu.program
        : programSelect.value) || "";
    const pre = calculateOrderPrice(
      lockedProgVal,
      serviceSelect.value,
      deadlineInput.value,
      { student: activeStu },
    );
    if (pre.basePrice <= 0) {
      if (couponFeedback) {
        couponFeedback.className = "small mt-1 text-warning fw-semibold";
        couponFeedback.textContent = "اختر نوع الخدمة أولاً ثم طبّق كود الحسم.";
        couponFeedback.classList.remove("d-none");
      }
      return;
    }

    const subtotal = Math.max(
      0,
      pre.basePrice +
        pre.urgentFee -
        pre.programDiscount -
        pre.globalDiscount -
        pre.personalDiscount -
        Number(pre.loyaltyDiscount || 0),
    );
    const res = SVU_COUPONS_MANAGER.validate(rawCode, activeStu, subtotal);
    if (!res.ok) {
      _activeAppliedCouponCode = "";
      if (couponFeedback) {
        couponFeedback.className = "small mt-1 text-danger fw-semibold";
        couponFeedback.textContent = res.error;
        couponFeedback.classList.remove("d-none");
      }
      playNotificationSound("error");
      updateCalculator();
      return;
    }

    _activeAppliedCouponCode = res.coupon.code;
    if (couponInput) {
      couponInput.value = res.coupon.code;
      couponInput.readOnly = true;
    }
    applyCouponBtn.classList.add("d-none");
    removeCouponBtn?.classList.remove("d-none");
    if (couponFeedback) {
      couponFeedback.className = "small mt-1 text-success fw-bold";
      couponFeedback.innerHTML =
        '<i class="bi bi-check-circle-fill me-1"></i> تم تطبيق الكود ' +
        escapeHtml(res.coupon.code) +
        " بنجاح! وفّرت " +
        formatPrice(res.discountAmount);
      couponFeedback.classList.remove("d-none");
    }
    svuVibrate(25);
    playNotificationSound("success");
    updateCalculator();
  });

  removeCouponBtn?.addEventListener("click", function () {
    _activeAppliedCouponCode = "";
    if (couponInput) {
      couponInput.value = "";
      couponInput.readOnly = false;
    }
    applyCouponBtn?.classList.remove("d-none");
    removeCouponBtn.classList.add("d-none");
    couponFeedback?.classList.add("d-none");
    updateCalculator();
  });

  payPlanFullRadio?.addEventListener("change", updateCalculator);
  payPlanDepositRadio?.addEventListener("change", updateCalculator);

  const saveOrderDraft = function () {
    try {
      const stuNow = SVU_AUTH.getCurrentStudent() || currentStudent;
      const lockedProg =
        stuNow && stuNow.program && SVU_PROGRAMS[stuNow.program]
          ? stuNow.program
          : programSelect.value;
      localStorage.setItem(
        SVU_ORDER_DRAFT_KEY,
        JSON.stringify({
          studentAccountId: currentStudent.id,
          program: lockedProg,
          service: serviceSelect.value,
          courseCode: courseCodeInput?.value || "",
          deadline: deadlineInput.value,
          details: orderDetailsInput?.value || "",
          paymentMethod: paymentMethodSelect.value,
          paymentRef: paymentRefInput?.value || "",
        }),
      );
    } catch (e) {}
  };

  const clearOrderDraft = function () {
    try {
      localStorage.removeItem(SVU_ORDER_DRAFT_KEY);
    } catch (e) {}
    document.getElementById("svuDraftRestoredNotice")?.remove();
  };

  const populateOrderDropdowns = function () {
    const stuNow = SVU_AUTH.getCurrentStudent() || currentStudent;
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

    // إتاحة إلغاء تحديد الخدمة مباشرة من القائمة (بدون disabled)
    serviceSelect.innerHTML =
      '<option value="" selected>-- اختر نوع الخدمة --</option>';
    SVU_CATALOG.getActiveServices().forEach(function (entry) {
      const opt = document.createElement("option");
      opt.value = entry[0];
      opt.textContent =
        entry[1].name + " (" + formatPrice(entry[1].basePrice) + ")";
      serviceSelect.appendChild(opt);
    });
    if (stuNow && stuNow.program && SVU_PROGRAMS[stuNow.program]) {
      programSelect.value = stuNow.program;
      programSelect.disabled = true;
    } else if (prevProg && SVU_PROGRAMS[prevProg]) {
      programSelect.value = prevProg;
    }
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
    const stu = SVU_AUTH.getCurrentStudent() || currentStudent;
    const avEl = document.getElementById("bannerStudentAvatar");
    if (avEl) avEl.innerHTML = getStudentAvatarHtml(stu, 34);
    document.getElementById("bannerStudentName").textContent = stu.fullName;
    document.getElementById("bannerStudentId").textContent = stu.studentId;

    const nameEl = document.getElementById("studentName");
    const idEl = document.getElementById("studentId");
    const phoneEl = document.getElementById("studentPhone");

    if (nameEl) {
      nameEl.value = stu.fullName || "";
      nameEl.readOnly = true;
      nameEl.classList.add("bg-light");
    }
    if (idEl) {
      idEl.value = stu.studentId || "";
      idEl.readOnly = true;
      idEl.classList.add("bg-light");
    }
    if (phoneEl) {
      phoneEl.value = stu.phone || "";
      phoneEl.readOnly = true;
      phoneEl.classList.add("bg-light");
    }
    if (stu.program && SVU_PROGRAMS[stu.program]) {
      programSelect.value = stu.program;
      programSelect.disabled = true;
      programSelect.classList.add("bg-light");
      programSelect.title = "الفرع الدراسي مثبّت حسب ملفك الشخصي";
    } else {
      programSelect.disabled = false;
      programSelect.classList.remove("bg-light");
    }
  };
  fillStudentInfo();

  deadlineInput.setAttribute("min", new Date().toISOString().split("T")[0]);
  const hasLockedStudentProgram = Boolean(
    currentStudent.program && SVU_PROGRAMS[currentStudent.program],
  );
  const preselectedService = urlQuery.get("service");
  const preselectedProgram = urlQuery.get("program");
  const preselectedCourse = (urlQuery.get("course") || "").trim();

  if (
    !hasLockedStudentProgram &&
    preselectedProgram &&
    SVU_PROGRAMS[preselectedProgram]
  ) {
    programSelect.value = preselectedProgram;
  }
  if (
    preselectedService &&
    SVU_SERVICES[preselectedService] &&
    SVU_SERVICES[preselectedService].active !== false
  ) {
    serviceSelect.value = preselectedService;
  }
  if (preselectedCourse && courseCodeInput) {
    courseCodeInput.value = preselectedCourse;
  }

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
      const bw = document.getElementById("chamBarcodeWrapper");
      const bi = document.getElementById("chamBarcodeImg");
      if (settings.chamCashBarcodeImage) {
        bi.src = settings.chamCashBarcodeImage;
        bw.classList.remove("d-none");
      } else {
        bw.classList.add("d-none");
      }
      updateCalculator();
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

  try {
    const draft = JSON.parse(
      localStorage.getItem(SVU_ORDER_DRAFT_KEY) || "null",
    );
    if (
      draft &&
      draft.studentAccountId === currentStudent.id &&
      (draft.service || draft.courseCode || draft.details || draft.paymentRef)
    ) {
      if (
        !hasLockedStudentProgram &&
        !preselectedProgram &&
        draft.program &&
        SVU_PROGRAMS[draft.program]
      ) {
        programSelect.value = draft.program;
      }
      if (
        !preselectedService &&
        draft.service &&
        SVU_SERVICES[draft.service]?.active !== false
      ) {
        serviceSelect.value = draft.service;
      }
      if (!preselectedCourse && draft.courseCode && courseCodeInput) {
        courseCodeInput.value = draft.courseCode;
      }
      if (
        draft.deadline &&
        draft.deadline >= deadlineInput.getAttribute("min")
      ) {
        deadlineInput.value = draft.deadline;
      }
      if (draft.details && orderDetailsInput && !activeBundle) {
        orderDetailsInput.value = draft.details;
      }
      if (draft.paymentMethod && SVU_PAYMENT_METHODS[draft.paymentMethod]) {
        paymentMethodSelect.value = draft.paymentMethod;
      }
      if (draft.paymentRef && paymentRefInput) {
        paymentRefInput.value = draft.paymentRef;
      }
    }
  } catch (e) {}

  renderPaymentDetails();
  renderSmartBriefBuilder();
  updateCalculator();

  programSelect.addEventListener("change", function () {
    updateCalculator();
    saveOrderDraft();
  });
  serviceSelect.addEventListener("change", function () {
    svuVibrate(20);
    renderSmartBriefBuilder();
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
  courseCodeInput?.addEventListener("input", function () {
    updateCalculator();
    saveOrderDraft();
  });
  orderDetailsInput?.addEventListener("input", saveOrderDraft);
  paymentRefInput?.addEventListener("input", saveOrderDraft);

  // ربط زر «تفريغ الحقول» لمسح المسودة وصورة الإشعار من الذاكرة وتصفير المحفظة
  document
    .getElementById("resetOrderFormBtn")
    ?.addEventListener("click", function () {
      uploadedReceiptBase64 = "";
      _activeAppliedCouponCode = "";
      clearOrderDraft();
      if (useWalletChk) useWalletChk.checked = false;
      renderSmartBriefBuilder();
      updateCalculator();
    });

  window.addEventListener("svu:catalog-updated", function () {
    populateOrderDropdowns();
    fillStudentInfo();
    renderSmartBriefBuilder();
    updateCalculator();
  });
  window.addEventListener("svu:v2-content-updated", renderSmartBriefBuilder);
  window.addEventListener("svu:settings-updated", renderPaymentDetails);
  window.addEventListener("svu:students-updated", function () {
    fillStudentInfo();
    updateCalculator();
  });

  document
    .getElementById("copyChamCodeBtn")
    ?.addEventListener("click", function () {
      const code = document.getElementById("chamCodeDisplay")?.value;
      if (code) svuCopyText(code, "تم نسخ رمز حساب شام كاش بنجاح!");
    });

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
        showToast("تعذر قراءة صورة الإشعار.", "warning");
      });
  });

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const policyCheck = document.getElementById("policyAgreeCheck");
    if (policyCheck && !policyCheck.checked) {
      showToast("يرجى الموافقة على سياسة الدفع والإلغاء أولاً.", "warning");
      return playNotificationSound("error");
    }

    const priceResult = updateCalculator();

    if (
      SVU_CONFIG.busyModeEnabled &&
      SVU_CONFIG.busyModeBlockUrgent &&
      priceResult.isUrgent
    ) {
      showToast(
        "الطلبات المستعجلة موقوفة مؤقتاً بسبب ضغط العمل — يرجى اختيار تاريخ تسليم أبعد.",
        "danger",
      );
      return playNotificationSound("error");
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
      const authUid =
        (typeof firebase !== "undefined" &&
          firebase.auth &&
          firebase.auth().currentUser &&
          firebase.auth().currentUser.uid) ||
        activeStudent.authUid ||
        "";
      const taskFileEl = document.getElementById("taskFile");
      const taskFileName = taskFileEl.files[0]
        ? taskFileEl.files[0].name
        : "لم يُرفق ملف (سيُرسل عبر واتساب)";
      const lockedProgram =
        activeStudent.program && SVU_PROGRAMS[activeStudent.program]
          ? activeStudent.program
          : programSelect.value;

      const orderPayload = {
        studentAccountId: activeStudent.id,
        studentAuthUid: authUid,
        studentName: activeStudent.fullName,
        studentId: activeStudent.studentId,
        phone:
          activeStudent.phone ||
          document.getElementById("studentPhone").value.trim(),
        email: activeStudent.email || "",
        program: lockedProgram,
        service: serviceSelect.value,
        courseCode: courseCodeInput.value.trim(),
        details: orderDetailsInput.value.trim(),
        briefDetails: collectSmartBriefDetails(),
        bundleId: activeBundle ? activeBundle.id : "",
        deadline: deadlineInput.value,
        paymentMethod: paymentMethodSelect.value,
        paymentRef:
          paymentRefInput.value.trim() ||
          (priceResult.walletUsed > 0 && priceResult.netDueNow === 0
            ? "دفع كامل من المحفظة"
            : ""),
        receiptImage: uploadedReceiptBase64,
        taskFileName: taskFileName,
        price: priceResult.finalPrice,
        paidAmount: 0,
        walletUsed: priceResult.walletUsed || 0,
        paymentPlan: priceResult.paymentPlan,
        depositPercent: priceResult.depositPercent,
        depositExpected: priceResult.depositExpected,
        couponCode: priceResult.couponCode || "",
        couponDiscount: priceResult.couponDiscount || 0,
        personalDiscountApplied: priceResult.personalDiscount || 0,
        loyaltyDiscountApplied: Number(priceResult.loyaltyDiscount || 0),
        policyAgreed: true,
      };

      const createdOrder = await SVU_DB.createOrder(orderPayload);

      // خصم الرصيد المستخدم من محفظة الطالب (مسموح بالخفض فقط ضمن قواعد الأمان)
      if (
        priceResult.walletUsed > 0 &&
        typeof SVU_AUTH.adjustStudentWallet === "function"
      ) {
        try {
          await SVU_AUTH.adjustStudentWallet(
            activeStudent.id,
            -priceResult.walletUsed,
            "استخدام رصيد المحفظة في الطلب " + createdOrder.id,
            { type: "order_payment", orderId: createdOrder.id },
          );
        } catch (wErr) {
          console.warn("Wallet deduction notice:", wErr);
        }
      }

      if (priceResult.couponCode) {
        SVU_COUPONS_MANAGER.recordUsage(priceResult.couponCode, activeStudent);
      }

      if (window.SVU_EFFECTS?.launchConfetti) {
        window.SVU_EFFECTS.launchConfetti({ count: 70 });
      }

      svuVibrate([35, 30, 55]);
      playNotificationSound("success");
      clearOrderDraft();
      _activeAppliedCouponCode = "";
      if (couponInput) {
        couponInput.value = "";
        couponInput.readOnly = false;
      }
      if (useWalletChk) useWalletChk.checked = false;
      applyCouponBtn?.classList.remove("d-none");
      removeCouponBtn?.classList.add("d-none");
      couponFeedback?.classList.add("d-none");
      updateActiveOrdersNavBadge();
      showStatusPopupNotification(
        "pending",
        createdOrder.id,
        "وصل طلبك لفريقنا بنجاح! نراجعه الآن وسنؤكّده لك خلال أقرب وقت.",
      );

      const progName =
        SVU_PROGRAMS[createdOrder.program]?.name || createdOrder.program;
      const srvName =
        SVU_SERVICES[createdOrder.service]?.name || createdOrder.service;
      const payName =
        SVU_PAYMENT_METHODS[createdOrder.paymentMethod]?.name ||
        createdOrder.paymentMethod;
      const waLines = [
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
        "• التكلفة الإجمالية: " + formatPrice(createdOrder.price),
      ];
      if (createdOrder.walletUsed > 0) {
        waLines.push(
          "• مسدّد من المحفظة: " + formatPrice(createdOrder.walletUsed),
        );
      }
      if (createdOrder.paymentPlan === "deposit") {
        waLines.push(
          "• نظام الدفع: عربون (" +
            createdOrder.depositPercent +
            "%) — المطلوب الآن: " +
            formatPrice(priceResult.netDueNow),
        );
      }
      if (createdOrder.couponCode) {
        waLines.push(
          "• كود الحسم: " +
            createdOrder.couponCode +
            " (-" +
            formatPrice(createdOrder.couponDiscount) +
            ")",
        );
      }
      waLines.push("• طريقة الدفع: " + payName);
      waLines.push("• رقم الإشعار: " + createdOrder.paymentRef);

      const waMsgStr = waLines.join("\n");
      const waLink =
        "https://wa.me/" +
        SVU_CONFIG.whatsappNumber +
        "?text=" +
        encodeURIComponent(waMsgStr);

      const modalOrderIdEl = document.getElementById("modalOrderId");
      modalOrderIdEl.textContent = createdOrder.id;
      modalOrderIdEl.style.cursor = "pointer";
      modalOrderIdEl.onclick = function () {
        svuCopyText(createdOrder.id, "تم نسخ رقم الطلب " + createdOrder.id);
      };

      const waConfirmBtn = document.getElementById("modalWhatsappConfirmBtn");
      waConfirmBtn.href = waLink;
      waConfirmBtn.setAttribute("data-wa-text", waMsgStr);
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

      bootstrap.Modal.getOrCreateInstance(
        document.getElementById("orderSuccessModal"),
      ).show();
      form.reset();
      fillStudentInfo();
      uploadedReceiptBase64 = "";
      receiptPreviewWrapper.classList.add("d-none");
      chamCashCard.classList.add("d-none");
      paymentHintBox.classList.add("d-none");
      renderSmartBriefBuilder();
      updateCalculator();
    } catch (err) {
      console.error("Create order failed:", err);
      playNotificationSound("error");
      showToast(
        "تعذر إرسال الطلب إلى قاعدة البيانات، تحقق من الإنترنت وحاول مجدداً.",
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

/* === نهاية الجزء 2 من 3 لملف assets/js/app.js === */
/* =========================================================
   الجزء 3 من 3: لوحة متابعة طلبات الطالب + التتبع الحي المتحرك +
   الشات الداخلي + تعديل الطلب + عجلة الحظ + تعديل الملف الشخصي +
   إيماءة السحب الأفقي للتنقل بين التبويبات بالموبايل
   ========================================================= */

/* ---------------------------------------------------------
6. لوحة متابعة طلبات الطالب + ميزات v2.4 التفاعلية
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
    const progName = SVU_PROGRAMS[stu.program]?.name || stu.program;
    const greet = getTimeGreeting(stu.fullName);
    const nameEl = document.getElementById("dashStudentName");
    if (nameEl) {
      const loyaltyBadge =
        isAppFeatureOn("loyaltyRanks") &&
        typeof getStudentLoyaltyBadgeHtml === "function"
          ? " " + getStudentLoyaltyBadgeHtml(stu, true)
          : "";
      nameEl.innerHTML =
        '<span class="d-inline-flex align-items-center flex-wrap gap-2">' +
        getStudentAvatarHtml(stu, 36) +
        '<span><i class="bi ' +
        greet.icon +
        ' text-warning me-1"></i>' +
        escapeHtml(greet.fullText) +
        "</span>" +
        loyaltyBadge +
        "</span>";
    }
    const metaEl = document.getElementById("dashStudentMeta");
    if (metaEl) {
      const walletBal = Math.max(0, Number(stu.walletBalance || 0));
      const walletPart =
        isAppFeatureOn("studentWallet") && walletBal > 0
          ? " • رصيد المحفظة: " + formatPrice(walletBal)
          : "";
      metaEl.textContent =
        "الرقم الجامعي: " + stu.studentId + " • " + progName + walletPart;
    }

    // زر عجلة الحظ الموسمي (إن كانت مفعّلة بنمط seasonal أو both ومتاحة الآن)
    if (metaEl && metaEl.parentElement) {
      let wheelBtn = document.getElementById("dashSeasonalWheelBtn");
      const mode = SVU_CONFIG.wheelTriggerMode || "both";
      const canShowSeasonal =
        isAppFeatureOn("luckyWheel") &&
        (mode === "seasonal" || mode === "both") &&
        canStudentSpinWheel(stu);
      if (canShowSeasonal) {
        if (!wheelBtn) {
          wheelBtn = document.createElement("button");
          wheelBtn.type = "button";
          wheelBtn.id = "dashSeasonalWheelBtn";
          wheelBtn.className =
            "btn btn-warning text-dark btn-sm fw-bold rounded-pill mt-2 px-3 shadow-sm";
          wheelBtn.innerHTML =
            '<i class="bi bi-stars me-1"></i> لفّ عجلة الحظ واربح هديتك!';
          wheelBtn.addEventListener("click", function () {
            openLuckyWheelModal("seasonal");
          });
          metaEl.parentElement.appendChild(wheelBtn);
        }
      } else if (wheelBtn) {
        wheelBtn.remove();
      }
    }
  };
  updateStudentHeader(currentStudent);

  const container = document.getElementById("studentOrdersContainer");
  const filterInput = document.getElementById("dashFilterInput");
  let searchBySelect = document.getElementById("dashSearchBy");
  if (filterInput && !searchBySelect) {
    searchBySelect = document.createElement("select");
    searchBySelect.id = "dashSearchBy";
    searchBySelect.className = "form-select form-select-sm";
    searchBySelect.style.cssText = "max-width:135px;flex:0 0 auto;";
    searchBySelect.innerHTML =
      '<option value="id">رقم الطلب</option><option value="course">المادة</option><option value="service">نوع الخدمة</option><option value="paymentRef">رقم الإشعار</option><option value="all">الكل</option>';
    if (filterInput.parentElement?.classList.contains("input-group")) {
      filterInput.parentElement.insertBefore(searchBySelect, filterInput);
    }
  }

  const cancelModalEl = document.getElementById("cancelOrderModal");
  const cancelModal = cancelModalEl
    ? bootstrap.Modal.getOrCreateInstance(cancelModalEl)
    : null;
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
        '<div><a href="order-request.html" class="btn btn-accent px-4 rounded-3 mt-2 svu-haptic-btn"><i class="bi bi-send-check me-1"></i> تقديم طلب جديد</a></div>' +
        "</div></div>";
      return;
    }

    container.innerHTML = filtered.map(buildStudentOrderCard).join("");
    startLiveCountdowns();

    container.querySelectorAll(".svu-copy-id-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        svuCopyText(
          btn.dataset.orderid,
          "تم نسخ رقم الطلب " + btn.dataset.orderid,
        );
      });
    });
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
          const order = SVU_DB.getOrderById(btn.dataset.orderid);
          if (order && getOrderFinancials(order).isDownloadLocked) {
            showToast("زر التحميل مقفول حتى سداد المبلغ المتبقي.", "warning");
            return openSecondPaymentModal(order.id);
          }
          svuVibrate(30);
          handleSolutionDownload(
            btn.dataset.filename || "Solution.pdf",
            btn.dataset.link || "",
            btn.dataset.orderid,
          );
        });
      });
    container
      .querySelectorAll(".btn-submit-second-payment")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          openSecondPaymentModal(btn.dataset.orderid);
        });
      });
    container.querySelectorAll(".btn-view-teaser").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const order = SVU_DB.getOrderById(btn.dataset.orderid);
        if (order && order.teaserImage) {
          openStudentTeaserZoomModal(
            order.teaserImage,
            order.teaserNote ||
              "معاينة مموّهة للحل — يُفتح التحميل الكامل فور سداد المتبقي.",
          );
        }
      });
    });
    container.querySelectorAll(".btn-open-order-chat").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openStudentOrderChatModal(btn.dataset.orderid);
      });
    });
    container.querySelectorAll(".btn-edit-order").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openEditOrderModal(btn.dataset.orderid);
      });
    });
    container.querySelectorAll(".btn-download-receipt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const order = SVU_DB.getOrderById(btn.dataset.orderid);
        if (order) downloadOrderReceiptImage(order);
      });
    });
    container.querySelectorAll(".btn-cancel-order").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pendingCancelOrderId = btn.dataset.orderid;
        document.getElementById("cancelModalOrderId").textContent =
          pendingCancelOrderId;
        document.getElementById("cancelReasonInput").value = "";
        cancelModal?.show();
      });
    });
    container.querySelectorAll(".btn-star-pick").forEach(function (btn) {
      btn.addEventListener("click", function () {
        svuVibrate(15);
        const box = container.querySelector(
          '.rating-box[data-orderid="' + btn.dataset.orderid + '"]',
        );
        if (!box) return;
        const val = Number(btn.dataset.star);
        box.dataset.selected = String(val);
        box.querySelectorAll(".btn-star-pick").forEach(function (b) {
          b.innerHTML =
            Number(b.dataset.star) <= val
              ? '<i class="bi bi-star-fill text-warning"></i>'
              : '<i class="bi bi-star text-warning"></i>';
        });
      });
    });
    container.querySelectorAll(".btn-submit-rating").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const activeStu = SVU_AUTH.getCurrentStudent() || currentStudent;
        const orderId = btn.dataset.orderid;
        const box = container.querySelector(
          '.rating-box[data-orderid="' + orderId + '"]',
        );
        const stars = Number(box?.dataset.selected || 0);
        if (stars < 1 || stars > 5) {
          return showToast("اختر عدد النجوم أولاً (من 1 إلى 5).", "warning");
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
        showToast("شكراً لتقييمك! تم حفظه بنجاح.", "success");
        renderMyOrders();

        // فتح عجلة الحظ تلقائياً بعد التقييم إن كانت مفعّلة ومتاحة للطالب
        const wMode = SVU_CONFIG.wheelTriggerMode || "both";
        if (
          isAppFeatureOn("luckyWheel") &&
          (wMode === "after_rating" || wMode === "both") &&
          canStudentSpinWheel(activeStu)
        ) {
          setTimeout(function () {
            openLuckyWheelModal("after_rating");
          }, 650);
        }
      });
    });
  };

  document
    .getElementById("confirmCancelOrderBtn")
    ?.addEventListener("click", function () {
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
        cancelModal?.hide();
        return renderMyOrders();
      }
      const reason = document.getElementById("cancelReasonInput").value.trim();
      SVU_DB.updateOrder(
        pendingCancelOrderId,
        {
          status: "cancelled",
          cancelReason: reason || "إلغاء قبل بدء العمل",
          cancelledAt: new Date().toISOString(),
        },
        "قام الطالب بإلغاء الطلب" + (reason ? " (" + reason + ")" : ""),
        {
          name: activeStu.fullName + " (الطالب)",
          username: activeStu.studentId,
        },
      );
      cancelModal?.hide();
      pendingCancelOrderId = null;
      playNotificationSound("status");
      showToast("تم إلغاء الطلب وتسجيله في سجل الإدارة.", "warning");
      renderMyOrders();
    });

  filterInput?.addEventListener("input", renderMyOrders);
  searchBySelect?.addEventListener("change", renderMyOrders);
  renderMyOrders();

  window.addEventListener("svu:orders-updated", renderMyOrders);
  window.addEventListener("svu:students-updated", function () {
    const active = SVU_AUTH.getCurrentStudent();
    if (!active) {
      showToast("تم إيقاف الجلسة أو تجميد الحساب.", "warning");
      setTimeout(function () {
        window.location.href = "auth.html";
      }, 1000);
      return;
    }
    updateStudentHeader(active);
  });
}

/* ---------------------------------------------------------
   المحادثة الداخلية للطلب + تعديل الطلب + معاينة العربون + عجلة الحظ المحصّنة
   --------------------------------------------------------- */
function renderStudentOrderChatStream(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  const stream = document.getElementById("stuOrderChatStream");
  const input = document.getElementById("stuOrderChatInput");
  const sendBtn = document.getElementById("stuOrderChatSendBtn");
  const statusEl = document.getElementById("stuOrderChatLockNote");
  if (!order || !stream) return;

  const isClosed =
    order.status === "done" ||
    order.status === "cancelled" ||
    order.chatEnabled === false;

  if (input) input.disabled = isClosed;
  if (sendBtn) sendBtn.disabled = isClosed;
  if (statusEl) {
    statusEl.classList.toggle("d-none", !isClosed);
    if (isClosed) {
      statusEl.textContent =
        order.status === "done"
          ? "تم إغلاق المحادثة تلقائياً بعد تسليم الطلب بنجاح."
          : "المحادثة مغلقة حالياً لهذا الطلب.";
    }
  }

  const msgs = Array.isArray(order.chatMessages) ? order.chatMessages : [];
  if (msgs.length === 0) {
    stream.innerHTML =
      '<div class="text-center text-muted small py-4">ابدأ المحادثة مع المشرف حول تفاصيل هذا الطلب هنا.</div>';
    return;
  }

  stream.innerHTML = msgs
    .map(function (m) {
      const isStu = m.senderType === "student";
      return (
        '<div class="p-2 px-3 rounded-3 small ' +
        (isStu
          ? "ms-auto bg-primary text-white"
          : "me-auto bg-light border text-dark") +
        '" style="max-width:85%;">' +
        '<div class="fw-bold mb-1" style="font-size:0.7rem;opacity:0.85;">' +
        escapeHtml(m.senderName || (isStu ? "أنت" : "المشرف")) +
        "</div>" +
        '<div style="white-space:pre-line;">' +
        escapeHtml(m.text) +
        "</div>" +
        '<div class="mt-1" style="font-size:0.65rem;opacity:0.72;">' +
        formatArabicDateTime(m.at) +
        "</div></div>"
      );
    })
    .join("");
  stream.scrollTop = stream.scrollHeight;
}

function openStudentOrderChatModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;
  _activeStudentChatOrderId = order.id;

  let modalEl = document.getElementById("svuStudentOrderChatModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "svuStudentOrderChatModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered">' +
      '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
      '<div class="modal-header bg-primary text-white border-0 py-3">' +
      '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-chat-dots-fill text-warning me-2"></i>محادثة الطلب <span id="stuChatOrderIdBadge" class="badge bg-warning text-dark ms-1"></span></h6>' +
      '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>' +
      '<div class="modal-body p-3">' +
      '<div id="stuOrderChatStream" class="d-flex flex-column gap-2 p-2 bg-white border rounded-3 mb-2" style="height:280px;overflow-y:auto;"></div>' +
      '<div id="stuOrderChatLockNote" class="alert alert-secondary py-2 px-3 small mb-2 d-none"></div>' +
      '<div class="input-group input-group-sm">' +
      '<input type="text" id="stuOrderChatInput" class="form-control" placeholder="اكتب رسالتك أو استفسارك للمشرف..." />' +
      '<button type="button" id="stuOrderChatSendBtn" class="btn btn-primary fw-bold px-3"><i class="bi bi-send-fill me-1"></i> إرسال</button>' +
      "</div></div></div></div>";
    document.body.appendChild(modalEl);

    const doSend = function () {
      if (!_activeStudentChatOrderId) return;
      const inp = document.getElementById("stuOrderChatInput");
      const txt = inp ? inp.value.trim() : "";
      if (!txt) return;
      const res = SVU_DB.addOrderChatMessage(
        _activeStudentChatOrderId,
        txt,
        "student",
      );
      if (res && !res.ok) {
        return showToast(res.error || "تعذر إرسال الرسالة.", "warning");
      }
      if (inp) inp.value = "";
      renderStudentOrderChatStream(_activeStudentChatOrderId);
    };

    document
      .getElementById("stuOrderChatSendBtn")
      ?.addEventListener("click", doSend);
    document
      .getElementById("stuOrderChatInput")
      ?.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          doSend();
        }
      });
  }

  document.getElementById("stuChatOrderIdBadge").textContent = order.id;
  renderStudentOrderChatStream(order.id);
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function openEditOrderModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  const stu = SVU_AUTH.getCurrentStudent();
  if (!order || !stu) return;
  if (order.status !== "pending") {
    return showToast(
      "لا يمكن تعديل الطلب بعد تأكيد الدفع أو بدء التنفيذ — تواصل عبر المحادثة الداخلية.",
      "warning",
    );
  }
  _activeEditOrderId = order.id;

  let modalEl = document.getElementById("svuEditOrderModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "svuEditOrderModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered">' +
      '<form id="svuEditOrderForm" class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
      '<div class="modal-header bg-primary text-white border-0 py-3">' +
      '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-pencil-square text-warning me-2"></i>تعديل بيانات الطلب <span id="editOrdIdBadge" class="badge bg-warning text-dark ms-1"></span></h6>' +
      '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>' +
      '<div class="modal-body p-4">' +
      '<div class="mb-3"><label class="form-label small fw-bold">رمز / اسم المادة</label><input type="text" id="editOrdCourse" class="form-control" required /></div>' +
      '<div class="mb-3"><label class="form-label small fw-bold">موعد التسليم المطلوب</label><input type="date" id="editOrdDeadline" class="form-control" required /></div>' +
      '<div class="mb-2"><label class="form-label small fw-bold">ملاحظات وتفاصيل إضافية</label><textarea id="editOrdDetails" class="form-control" rows="4"></textarea></div>' +
      "</div>" +
      '<div class="modal-footer border-top py-3"><button type="button" class="btn btn-light border btn-sm" data-bs-dismiss="modal">إلغاء</button><button type="submit" class="btn btn-accent fw-bold px-4 btn-sm">حفظ التعديلات</button></div>' +
      "</form></div>";
    document.body.appendChild(modalEl);

    document
      .getElementById("svuEditOrderForm")
      ?.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!_activeEditOrderId) return;
        const activeStu = SVU_AUTH.getCurrentStudent();
        const latest = SVU_DB.getOrderById(_activeEditOrderId);
        if (!latest || latest.status !== "pending") {
          bootstrap.Modal.getOrCreateInstance(modalEl).hide();
          return showToast(
            "لا يمكن التعديل الآن، تم تأكيد الدفع أو بدأ التنفيذ.",
            "warning",
          );
        }
        const nextCourse = document
          .getElementById("editOrdCourse")
          .value.trim();
        const nextDeadline = document.getElementById("editOrdDeadline").value;
        const nextDetails = document
          .getElementById("editOrdDetails")
          .value.trim();
        SVU_DB.updateOrder(
          _activeEditOrderId,
          {
            courseCode: nextCourse,
            deadline: nextDeadline,
            details: nextDetails,
          },
          "قام الطالب بتعديل تفاصيل الطلب قبل بدء العمل",
          activeStu
            ? {
                name: activeStu.fullName + " (الطالب)",
                username: activeStu.studentId,
              }
            : null,
        );
        if (typeof SVU_NOTIFICATIONS !== "undefined") {
          SVU_NOTIFICATIONS.addAdminLog({
            category: "order_edited",
            title: "تعديل طلب قبل بدء العمل (" + _activeEditOrderId + ")",
            message:
              "عدّل الطالب " +
              (activeStu ? activeStu.fullName : latest.studentName) +
              " تفاصيل طلبه لمادة " +
              nextCourse,
            orderId: _activeEditOrderId,
            studentAccountId: activeStu ? activeStu.id : "",
          });
        }
        bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        playNotificationSound("success");
        showToast("تم حفظ تعديلات الطلب وإبلاغ الإدارة!", "success");
      });
  }

  document.getElementById("editOrdIdBadge").textContent = order.id;
  document.getElementById("editOrdCourse").value = order.courseCode || "";
  const dlIn = document.getElementById("editOrdDeadline");
  dlIn.min = new Date().toISOString().split("T")[0];
  dlIn.value = order.deadline || "";
  document.getElementById("editOrdDetails").value = order.details || "";
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function openStudentTeaserZoomModal(imgSrc, caption) {
  let modalEl = document.getElementById("svuTeaserZoomModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "svuTeaserZoomModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered modal-lg">' +
      '<div class="modal-content bg-dark border-0 rounded-4 overflow-hidden">' +
      '<div class="modal-header border-0 py-2"><span id="svuTeaserZoomCap" class="text-warning small fw-bold"></span><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>' +
      '<div class="modal-body text-center p-2"><img id="svuTeaserZoomImg" src="" alt="معاينة مموّهة" class="img-fluid rounded-3" style="max-height:76vh;" /></div>' +
      "</div></div>";
    document.body.appendChild(modalEl);
  }
  document.getElementById("svuTeaserZoomImg").src = imgSrc;
  document.getElementById("svuTeaserZoomCap").textContent =
    caption || "معاينة مموّهة للحل";
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

/* ---------------------------------------------------------
   عجلة الحظ التفاعلية المحصّنة (Lucky Wheel)
   --------------------------------------------------------- */
function canStudentSpinWheel(student) {
  if (!student || !isAppFeatureOn("luckyWheel")) return false;
  const segs = Array.isArray(SVU_CONFIG.wheelSegments)
    ? SVU_CONFIG.wheelSegments
    : [];
  if (segs.length < 2) return false;
  const cooldownDays = Math.max(1, Number(SVU_CONFIG.wheelCooldownDays || 7));
  try {
    const lastTs = Number(
      localStorage.getItem(SVU_WHEEL_LAST_SPIN_KEY + student.id) || 0,
    );
    if (lastTs && Date.now() - lastTs < cooldownDays * 24 * 60 * 60 * 1000) {
      return false;
    }
  } catch (e) {}
  return true;
}

function openLuckyWheelModal() {
  const student = SVU_AUTH.getCurrentStudent();
  if (!student || !canStudentSpinWheel(student)) return;

  const segments = (
    Array.isArray(SVU_CONFIG.wheelSegments) &&
    SVU_CONFIG.wheelSegments.length >= 2
      ? SVU_CONFIG.wheelSegments
      : DEFAULT_SVU_CONFIG.wheelSegments
  ).slice();

  let modalEl = document.getElementById("svuLuckyWheelModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "svuLuckyWheelModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered">' +
      '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
      '<div class="modal-header bg-primary text-white border-0 py-3">' +
      '<h6 id="svuWheelModalTitle" class="modal-title fw-bold mb-0"><i class="bi bi-stars text-warning me-2"></i>عجلة الحظ — اربح هديتك!</h6>' +
      '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>' +
      '<div class="modal-body p-4 text-center">' +
      '<div class="position-relative d-inline-block mb-3">' +
      '<div style="position:absolute;top:-10px;left:50%;transform:translateX(-50%);z-index:4;font-size:1.8rem;color:#ef4444;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));"><i class="bi bi-caret-down-fill"></i></div>' +
      '<canvas id="svuWheelCanvas" width="290" height="290" style="max-width:100%;"></canvas>' +
      "</div>" +
      '<div id="svuWheelResultBox" class="d-none mb-3"></div>' +
      '<div class="d-grid"><button type="button" id="svuWheelSpinBtn" class="btn btn-accent btn-lg fw-bold rounded-3"><i class="bi bi-arrow-repeat me-1"></i> لفّ العجلة الآن!</button></div>' +
      "</div></div></div>";
    document.body.appendChild(modalEl);
  }

  document.getElementById("svuWheelModalTitle").innerHTML =
    '<i class="bi bi-stars text-warning me-2"></i>' +
    escapeHtml(SVU_CONFIG.wheelTitle || "عجلة الحظ — اربح هديتك!");
  const resBox = document.getElementById("svuWheelResultBox");
  const spinBtn = document.getElementById("svuWheelSpinBtn");
  const canvas = document.getElementById("svuWheelCanvas");
  resBox.classList.add("d-none");
  resBox.innerHTML = "";
  spinBtn.disabled = false;
  spinBtn.classList.remove("d-none");

  const ctx = canvas.getContext("2d");
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const r = cx - 8;
  const sliceArc = (Math.PI * 2) / segments.length;
  let currentAngle = 0;

  const drawWheel = function (angle) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    segments.forEach(function (seg, i) {
      const start = angle + i * sliceArc;
      const end = start + sliceArc;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = seg.color || (i % 2 === 0 ? "#0f2942" : "#f59e0b");
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + sliceArc / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      const label = String(seg.label || "").trim();
      const maxTextW = r - 38;
      ctx.font =
        (label.length > 14 ? "bold 10.5px" : "bold 12px") +
        " Tahoma, Arial, sans-serif";
      ctx.fillText(label, r - 12, 0, maxTextW);
      ctx.restore();
    });

    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  drawWheel(currentAngle);

  const pickWeightedIndex = function () {
    const totalW = segments.reduce(function (acc, s) {
      return acc + Math.max(1, Number(s.weight || 10));
    }, 0);
    let rand = Math.random() * totalW;
    for (let i = 0; i < segments.length; i++) {
      rand -= Math.max(1, Number(segments[i].weight || 10));
      if (rand <= 0) return i;
    }
    return 0;
  };

  spinBtn.onclick = function () {
    if (spinBtn.disabled) return;
    spinBtn.disabled = true;

    const winIdx = pickWeightedIndex();
    const winner = segments[winIdx];
    const targetSliceMid = winIdx * sliceArc + sliceArc / 2;
    const desiredMod = (-Math.PI / 2 - targetSliceMid) % (Math.PI * 2);
    const totalSpin =
      Math.PI * 2 * 5 +
      ((desiredMod - (currentAngle % (Math.PI * 2)) + Math.PI * 2) %
        (Math.PI * 2));

    const startAngle = currentAngle;
    const duration = 3400;
    const startTime = performance.now();

    const animate = function (now) {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      currentAngle = startAngle + totalSpin * ease;
      drawWheel(currentAngle);

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        try {
          localStorage.setItem(
            SVU_WHEEL_LAST_SPIN_KEY + student.id,
            String(Date.now()),
          );
        } catch (e) {}

        spinBtn.classList.add("d-none");
        document.getElementById("dashSeasonalWheelBtn")?.remove();
        document.getElementById("homeLuckyWheelBanner")?.remove();

        const applyPrize = async function () {
          let detailMsg = "";
          const notifyAdminForPrize = function (prizeDesc) {
            if (typeof SVU_NOTIFICATIONS !== "undefined") {
              SVU_NOTIFICATIONS.addAdminLog({
                category: "referral_reward",
                title: "جائزة عجلة الحظ للطالب " + student.fullName,
                message:
                  "ربح الطالب " +
                  student.fullName +
                  " (" +
                  student.studentId +
                  ") جائزة من عجلة الحظ: " +
                  prizeDesc +
                  " — يرجى اعتمادها من ملف الطالب.",
                studentAccountId: student.id,
              });
            }
          };

          if (winner.type === "wallet" && Number(winner.value || 0) > 0) {
            notifyAdminForPrize(
              "رصيد محفظة " +
                formatPrice(winner.value) +
                " (" +
                winner.label +
                ")",
            );
            detailMsg =
              "تم تسجيل جائزتك (<strong>" +
              formatPrice(winner.value) +
              "</strong>) وإرسالها للإدارة لاعتمادها في محفظتك فوراً!";
          } else if (
            winner.type === "percent_coupon" &&
            Number(winner.value || 0) > 0
          ) {
            notifyAdminForPrize(
              "حسم شخصي " + Number(winner.value) + "% (" + winner.label + ")",
            );
            detailMsg =
              "تم تسجيل جائزة حسم <strong>" +
              Number(winner.value) +
              "%</strong> وإرسالها للإدارة لتفعيلها على حسابك في طلبك القادم!";
          } else if (winner.type === "free_urgent") {
            notifyAdminForPrize("أولوية تسليم مستعجل مجاناً");
            detailMsg =
              "مبروك! حصلت على أولوية تسليم مستعجل مجاناً — تم إشعار الإدارة ويمكنك أيضاً إرسال لقطة شاشة عبر واتساب مع طلبك القادم.";
          } else {
            detailMsg = "حظاً أوفر بالمرة القادمة — شكراً لمشاركتك معنا!";
          }

          const won = winner.type !== "none";
          resBox.innerHTML =
            '<div class="alert ' +
            (won ? "alert-success" : "alert-secondary") +
            ' border-0 rounded-4 mb-0">' +
            '<div class="fw-bold fs-6 mb-1">' +
            (won ? "🎉 مبروك! ربحت: " : "") +
            escapeHtml(winner.label) +
            "</div>" +
            '<div class="small">' +
            detailMsg +
            "</div></div>";
          resBox.classList.remove("d-none");

          if (won) {
            if (window.SVU_EFFECTS?.launchConfetti) {
              window.SVU_EFFECTS.launchConfetti({ count: 85 });
            }
            playNotificationSound("success");
          }
        };
        applyPrize();
      }
    };
    requestAnimationFrame(animate);
  };

  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

/* ---------------------------------------------------------
   نافذة رفع إشعار الدفعة الثانية المتبقية لفتح تحميل الحل
   --------------------------------------------------------- */
function openSecondPaymentModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  const student = SVU_AUTH.getCurrentStudent();
  if (!order || !student) return;

  const fin = getOrderFinancials(order);
  const settings = SVU_PAYMENT_SETTINGS.get();
  _secondPaymentTargetOrderId = order.id;
  _secondPaymentReceiptBase64 = "";

  let modalEl = document.getElementById("svuSecondPaymentModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "svuSecondPaymentModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">' +
      '<form id="svuSecondPaymentForm" class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
      '<div class="modal-header bg-warning text-dark border-0 py-3">' +
      '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-unlock-fill me-1"></i> سداد المتبقي وفتح تحميل الحل <span id="secPayModalOrderId" class="badge bg-dark ms-1"></span></h6>' +
      '<button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>' +
      '<div class="modal-body p-4">' +
      '<div id="secPaySummaryBox" class="p-3 bg-light border rounded-3 small mb-3"></div>' +
      '<div id="secPayChamInfoBox" class="p-3 bg-primary bg-opacity-10 border border-primary border-opacity-25 rounded-3 small mb-3"></div>' +
      '<div class="mb-3"><label for="secPayMethodSelect" class="form-label small fw-semibold">طريقة الدفع</label><select id="secPayMethodSelect" class="form-select form-select-sm"></select></div>' +
      '<div class="mb-3"><label for="secPayRefInput" class="form-label small fw-semibold">رقم إشعار / حوالة الدفعة الثانية <span class="text-danger">*</span></label><input type="text" id="secPayRefInput" class="form-control" required placeholder="أدخل رقم العملية أو الوصل" /></div>' +
      '<div class="mb-2"><label for="secPayImgInput" class="form-label small fw-semibold">صورة إشعار الدفعة الثانية (موصى به)</label><input type="file" id="secPayImgInput" class="form-control form-control-sm" accept="image/*" /></div>' +
      '<img id="secPayImgPreview" src="" class="img-thumbnail rounded-3 mt-2 d-none" style="max-height:140px;" />' +
      "</div>" +
      '<div class="modal-footer border-top py-3"><button type="button" class="btn btn-light border btn-sm" data-bs-dismiss="modal">إلغاء</button><button type="submit" class="btn btn-success fw-bold px-4 btn-sm"><i class="bi bi-send-check me-1"></i> إرسال إشعار المتبقي</button></div>' +
      "</form></div>";
    document.body.appendChild(modalEl);

    const mSel = document.getElementById("secPayMethodSelect");
    Object.entries(SVU_PAYMENT_METHODS).forEach(function (en) {
      const opt = document.createElement("option");
      opt.value = en[0];
      opt.textContent = en[1].name;
      mSel.appendChild(opt);
    });

    document
      .getElementById("secPayImgInput")
      .addEventListener("change", function (e) {
        const file = e.target.files[0];
        const prev = document.getElementById("secPayImgPreview");
        if (!file) {
          _secondPaymentReceiptBase64 = "";
          prev.classList.add("d-none");
          return;
        }
        compressImageToDataURL(file, 650, 0.72).then(function (url) {
          _secondPaymentReceiptBase64 = url;
          prev.src = url;
          prev.classList.remove("d-none");
        });
      });

    document
      .getElementById("svuSecondPaymentForm")
      .addEventListener("submit", function (e) {
        e.preventDefault();
        if (!_secondPaymentTargetOrderId) return;
        const refVal = document.getElementById("secPayRefInput").value.trim();
        if (!refVal) return;
        SVU_DB.submitSecondPayment(
          _secondPaymentTargetOrderId,
          {
            paymentMethod: document.getElementById("secPayMethodSelect").value,
            paymentRef: refVal,
            receiptImage: _secondPaymentReceiptBase64,
          },
          SVU_AUTH.getCurrentStudent(),
        );
        bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        svuVibrate([30, 20, 40]);
        playNotificationSound("success");
        showToast(
          "تم إرسال إشعار الدفعة الثانية بنجاح! سيُفتح التحميل فور تأكيده من الإدارة.",
          "success",
        );
      });
  }

  document.getElementById("secPayModalOrderId").textContent = order.id;
  document.getElementById("secPayRefInput").value = "";
  document.getElementById("secPayImgInput").value = "";
  document.getElementById("secPayImgPreview").classList.add("d-none");

  const remUsd = SVU_CONFIG.exchangeRateEnabled
    ? convertSypToUsd(fin.remainingAmount, order.exchangeRateAtOrder)
    : 0;
  document.getElementById("secPaySummaryBox").innerHTML =
    '<div class="d-flex justify-content-between mb-1"><span>إجمالي الطلب:</span><strong>' +
    formatPrice(fin.totalPrice) +
    "</strong></div>" +
    '<div class="d-flex justify-content-between mb-1 text-primary"><span>المدفوع مسبقاً (عربون):</span><strong>' +
    formatPrice(fin.paidAmount) +
    "</strong></div>" +
    '<div class="d-flex justify-content-between fw-bold text-danger border-top pt-1"><span>المتبقي المطلوب الآن:</span><span>' +
    formatPrice(fin.remainingAmount) +
    (remUsd > 0 ? " (≈ " + formatUsdPrice(remUsd) + ")" : "") +
    "</span></div>";

  document.getElementById("secPayChamInfoBox").innerHTML =
    '<div class="fw-bold text-primary mb-1"><i class="bi bi-qr-code-scan me-1"></i>حساب شام كاش: ' +
    escapeHtml(settings.chamCashAccountName || SVU_CONFIG.brandName) +
    "</div>" +
    '<div class="d-flex align-items-center justify-content-between gap-2"><span>الرمز: <strong dir="ltr">' +
    escapeHtml(settings.chamCashCode || "") +
    "</strong></span>" +
    '<button type="button" class="btn btn-sm btn-primary py-0 px-2" onclick="svuCopyText(\'' +
    escapeHtml(settings.chamCashCode || "") +
    "', 'تم نسخ رمز شام كاش!')\">نسخ</button></div>";

  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

/* ---------------------------------------------------------
   العداد التنازلي + حدث التقويم + بطاقة الطلب بالتتبع الحي المتحرك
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
    wrapper?.classList.remove("is-urgent");
    wrapper?.classList.add("is-overdue");
    el.innerHTML =
      '<div class="text-danger fw-bold small"><i class="bi bi-exclamation-octagon-fill me-1"></i> انتهى موعد التسليم المحدد.</div>';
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
  wrapper?.classList.toggle("is-urgent", days <= 2);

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
      '</span><span class="svu-cd-lbl">ثانية</span></div></div>';
  }
}

function startLiveCountdowns() {
  if (_svuCountdownInterval) {
    clearInterval(_svuCountdownInterval);
    _svuCountdownInterval = null;
  }
  if (document.querySelectorAll(".svu-live-countdown").length === 0) return;
  const tickAll = function () {
    document
      .querySelectorAll(".svu-live-countdown")
      .forEach(renderSingleCountdownElement);
  };
  tickAll();
  _svuCountdownInterval = setInterval(tickAll, 1000);
}

function downloadOrderCalendarEvent(order) {
  if (!order?.deadline) {
    return showToast("لا يوجد تاريخ تسليم محدد.", "warning");
  }
  svuVibrate(30);
  const dateClean = String(order.deadline).replace(/-/g, "");
  const nowStamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SVU Academic Advisor//AR",
    "BEGIN:VEVENT",
    "UID:svu-order-" +
      String(order.id).replace(/[^a-zA-Z0-9]/g, "") +
      "@svu-advisor",
    "DTSTAMP:" + nowStamp,
    "DTSTART:" + dateClean + "T100000",
    "DTEND:" + dateClean + "T110000",
    "SUMMARY:موعد تسليم " +
      (order.courseCode || "الخدمة") +
      " (" +
      order.id +
      ")",
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:تذكير موعد التسليم غداً",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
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
  showToast("تم تجهيز ملف التقويم (.ics) بنجاح!", "success");
}

function buildStudentOrderCard(order) {
  const statusInfo = SVU_STATUSES[order.status] || SVU_STATUSES.pending;
  const currentStep = Number(statusInfo.step || 1);
  const statusKey = order.status || "pending";
  const isCancelled = statusKey === "cancelled";
  const canCancel = statusKey === "pending" || statusKey === "paid";
  const isReady = statusKey === "done";
  const fin = getOrderFinancials(order);
  const detailPct = Number(order.progressPercent || 0);

  const progName = SVU_PROGRAMS[order.program]?.name || order.program;
  const srvName = SVU_SERVICES[order.service]?.name || order.service;
  const payName =
    SVU_PAYMENT_METHODS[order.paymentMethod]?.name || order.paymentMethod;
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

  let liveCountdownHtml = "";
  if (!isReady && !isCancelled && order.deadline) {
    liveCountdownHtml =
      '<div class="svu-countdown-wrapper d-flex flex-wrap align-items-center justify-content-between gap-2">' +
      '<div><div class="fw-bold small text-primary mb-1"><i class="bi bi-stopwatch-fill me-1"></i> المتبقي على موعد التسليم</div>' +
      '<div class="svu-live-countdown" data-target-ms="' +
      getDeadlineEndTimestamp(order.deadline) +
      '"></div></div>' +
      '<button type="button" class="btn btn-sm btn-outline-primary fw-semibold rounded-3 btn-add-calendar" data-orderid="' +
      escapeHtml(order.id) +
      '"><i class="bi bi-calendar-plus me-1"></i> أضف للتقويم</button></div>';
  }

  // شريط التتبع الحي المتحرك بنمط المراحل المضيئة ونسبة الإنجاز
  let progressSectionHtml = "";
  if (isCancelled) {
    progressSectionHtml =
      '<div class="svu-order-tracker is-cancelled">' +
      '<div class="d-flex align-items-center gap-2 text-danger fw-bold small">' +
      '<i class="bi bi-x-octagon-fill fs-5"></i>' +
      "<span>تم إلغاء هذا الطلب</span>" +
      "</div>" +
      (order.cancelReason
        ? '<div class="small text-muted mt-1">السبب: ' +
          escapeHtml(order.cancelReason) +
          "</div>"
        : "") +
      "</div>";
  } else {
    const trackerSteps = [
      {
        step: 1,
        label: SVU_STATUSES.pending?.shortLabel || "استلمنا الطلب",
        icon: "bi-inbox-fill",
      },
      {
        step: 2,
        label: SVU_STATUSES.paid?.shortLabel || "توثيق الدفع",
        icon: "bi-patch-check-fill",
      },
      {
        step: 3,
        label: SVU_STATUSES.progress?.shortLabel || "قيد الإنجاز",
        icon: "bi-rocket-takeoff-fill",
      },
      {
        step: 4,
        label: SVU_STATUSES.done?.shortLabel || "جاهز للاستلام",
        icon: "bi-stars",
      },
    ];

    let livePct = 25;
    if (currentStep === 2) livePct = 50;
    else if (currentStep === 3) {
      livePct =
        detailPct > 0
          ? Math.max(55, Math.min(95, Math.round(50 + detailPct * 0.45)))
          : 75;
    } else if (currentStep >= 4) {
      livePct = 100;
    }

    const railFillWidth = Math.min(
      76,
      Math.max(0, ((currentStep - 1) / 3) * 76),
    ).toFixed(1);
    const stageDescText =
      order.progressNote || statusInfo.stageDesc || statusInfo.studentMsg || "";

    progressSectionHtml =
      '<div class="svu-order-tracker">' +
      '<div class="svu-tracker-head">' +
      '<span class="d-inline-flex align-items-center gap-2 fw-bold">' +
      (!isReady ? '<span class="svu-live-dot"></span>' : "") +
      "<span>" +
      escapeHtml(statusInfo.label) +
      "</span></span>" +
      '<span class="svu-tracker-pct">' +
      livePct +
      "%</span>" +
      "</div>" +
      '<div class="svu-tracker-rail">' +
      '<div class="svu-tracker-progress-fill" style="width:' +
      railFillWidth +
      '%;"></div>' +
      trackerSteps
        .map(function (s) {
          const isDoneStep = currentStep > s.step || (isReady && s.step === 4);
          const isActiveStep = !isReady && currentStep === s.step;
          const stepCls = isDoneStep
            ? "is-done"
            : isActiveStep
              ? "is-active"
              : "";
          return (
            '<div class="svu-tracker-step ' +
            stepCls +
            '">' +
            '<div class="svu-tracker-dot"><i class="bi ' +
            (isDoneStep ? "bi-check-lg" : s.icon) +
            '"></i></div>' +
            '<div class="svu-tracker-label">' +
            escapeHtml(s.label) +
            "</div></div>"
          );
        })
        .join("") +
      "</div>" +
      (stageDescText
        ? '<div class="text-muted mt-2 pt-2 border-top d-flex align-items-center gap-1" style="font-size:0.73rem;">' +
          '<i class="bi bi-info-circle text-primary flex-shrink-0"></i><span>' +
          escapeHtml(stageDescText) +
          "</span></div>"
        : "") +
      "</div>";
  }

  let detailedProgressHtml = "";
  if (
    !isCancelled &&
    isAppFeatureOn("liveOrderTracker") &&
    (detailPct > 0 || order.assignedAdminName)
  ) {
    detailedProgressHtml =
      '<div class="p-2 px-3 rounded-3 border bg-primary bg-opacity-10 border-primary border-opacity-25 small mb-3">' +
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">' +
      (order.assignedAdminName
        ? '<span class="fw-semibold text-primary"><i class="bi bi-person-badge-fill me-1"></i>المشرف المتابع: <strong>' +
          escapeHtml(order.assignedAdminName) +
          "</strong></span>"
        : '<span class="fw-semibold text-primary"><i class="bi bi-activity me-1"></i>تقدّم التنفيذ التفصيلي</span>') +
      (detailPct > 0
        ? '<span class="badge bg-primary rounded-pill">' +
          detailPct +
          "%</span>"
        : "") +
      "</div>" +
      (detailPct > 0
        ? '<div class="progress rounded-pill mb-1" style="height:7px;"><div class="progress-bar bg-primary progress-bar-striped ' +
          (detailPct < 100 ? "progress-bar-animated" : "") +
          '" style="width:' +
          detailPct +
          '%;"></div></div>'
        : "") +
      "</div>";
  }

  let teaserHtml = "";
  if (
    !isCancelled &&
    isAppFeatureOn("depositTeaser") &&
    order.teaserImage &&
    fin.remainingAmount > 0
  ) {
    teaserHtml =
      '<div class="p-2 px-3 rounded-3 border border-info bg-info bg-opacity-10 d-flex flex-wrap align-items-center justify-content-between gap-2 small mb-3">' +
      '<div><strong class="text-info-emphasis"><i class="bi bi-eye-fill me-1"></i>تم رفع معاينة مموّهة لحلّك!</strong>' +
      '<div class="text-muted" style="font-size:0.74rem;">' +
      escapeHtml(
        order.teaserNote ||
          "تأكّد من جهوزية العمل ثم سدّد المتبقي لفتح التحميل.",
      ) +
      "</div></div>" +
      '<button type="button" class="btn btn-sm btn-info text-white fw-bold rounded-3 btn-view-teaser" data-orderid="' +
      escapeHtml(order.id) +
      '"><i class="bi bi-zoom-in me-1"></i> شاهد المعاينة</button></div>';
  }

  let depositNoticeHtml = "";
  if (!isCancelled && (fin.isDepositPlan || fin.remainingAmount > 0)) {
    const remUsd = SVU_CONFIG.exchangeRateEnabled
      ? convertSypToUsd(fin.remainingAmount, order.exchangeRateAtOrder)
      : 0;
    depositNoticeHtml =
      '<div class="p-2 px-3 rounded-3 border ' +
      (fin.remainingAmount > 0
        ? "border-warning bg-warning bg-opacity-10"
        : "border-success bg-success bg-opacity-10") +
      ' small mb-3">' +
      '<div class="d-flex flex-wrap justify-content-between gap-2">' +
      '<span><i class="bi bi-pie-chart-fill text-warning me-1"></i>المدفوع: <strong class="text-success">' +
      formatPrice(fin.paidAmount) +
      "</strong></span>" +
      '<span>المتبقي: <strong class="' +
      (fin.remainingAmount > 0 ? "text-danger" : "text-success") +
      '">' +
      formatPrice(fin.remainingAmount) +
      (remUsd > 0 && fin.remainingAmount > 0
        ? " (≈ " + formatUsdPrice(remUsd) + ")"
        : "") +
      "</strong></span></div>" +
      (fin.hasPendingSecondPayment
        ? '<div class="text-primary fw-semibold mt-1"><i class="bi bi-hourglass-split me-1"></i>تم إرسال إشعار الدفعة الثانية — بانتظار تأكيد الإدارة لفتح التحميل.</div>'
        : order.secondPaymentStatus === "rejected"
          ? '<div class="text-danger fw-semibold mt-1"><i class="bi bi-exclamation-circle me-1"></i>ملاحظة الإدارة: ' +
            escapeHtml(
              order.secondPaymentRejectReason ||
                "يرجى إعادة رفع إشعار الدفعة الثانية",
            ) +
            "</div>"
          : "") +
      "</div>";
  }

  const waFollowRaw = isCancelled
    ? "مرحباً " +
      SVU_CONFIG.brandName +
      "، قمت بإلغاء الطلب رقم " +
      order.id +
      " وأرغب بالمتابعة."
    : "مرحباً " +
      SVU_CONFIG.brandName +
      "، أستفسر عن حالة طلبي رقم " +
      order.id +
      " لمادة " +
      order.courseCode +
      ".";

  const chatCount = Array.isArray(order.chatMessages)
    ? order.chatMessages.length
    : 0;
  const chatBtnHtml =
    !isCancelled && isAppFeatureOn("orderChat")
      ? '<button type="button" class="btn btn-outline-primary btn-sm fw-semibold px-3 py-2 rounded-3 btn-open-order-chat" data-orderid="' +
        escapeHtml(order.id) +
        '"><i class="bi bi-chat-dots-fill me-1"></i> محادثة' +
        (chatCount > 0
          ? ' <span class="badge bg-primary rounded-pill ms-1">' +
            chatCount +
            "</span>"
          : "") +
        "</button>"
      : "";

  const editBtnHtml =
    statusKey === "pending" && isAppFeatureOn("orderEditAndInquiry")
      ? '<button type="button" class="btn btn-outline-secondary btn-sm fw-semibold px-3 py-2 rounded-3 btn-edit-order" data-orderid="' +
        escapeHtml(order.id) +
        '"><i class="bi bi-pencil-square me-1"></i> تعديل</button>'
      : "";

  let actionButtonsHtml = "";
  if (isReady) {
    if (fin.isDownloadLocked) {
      actionButtonsHtml =
        '<div class="d-flex flex-wrap gap-2">' +
        '<button type="button" class="btn btn-secondary btn-sm fw-bold px-3 py-2 rounded-3" disabled><i class="bi bi-lock-fill me-1"></i> التحميل مقفول (بانتظار المتبقي)</button>' +
        (!fin.hasPendingSecondPayment
          ? '<button type="button" class="btn btn-warning text-dark btn-sm fw-bold px-3 py-2 rounded-3 btn-submit-second-payment" data-orderid="' +
            escapeHtml(order.id) +
            '"><i class="bi bi-unlock-fill me-1"></i> رفع إشعار الدفعة الثانية</button>'
          : "") +
        "</div>";
    } else {
      actionButtonsHtml =
        '<button type="button" class="btn btn-success btn-sm fw-bold px-3 py-2 rounded-3 btn-download-solution" data-orderid="' +
        escapeHtml(order.id) +
        '" data-filename="' +
        escapeHtml(order.solutionFileName || order.id + "_Solution.pdf") +
        '" data-link="' +
        escapeHtml(order.solutionLink || "") +
        '"><i class="bi bi-cloud-arrow-down-fill me-1"></i> تحميل الحل (' +
        escapeHtml(order.solutionFileName || "ملف الحل") +
        ")</button>";
    }
  } else if (isCancelled) {
    actionButtonsHtml =
      '<span class="text-muted small"><i class="bi bi-slash-circle me-1"></i> الطلب متوقف وملغي.</span>';
  } else if (canCancel) {
    actionButtonsHtml =
      '<div class="d-flex flex-wrap gap-2">' +
      '<button type="button" class="btn btn-light btn-sm text-muted border px-3 py-2 rounded-3" disabled><i class="bi bi-lock-fill me-1"></i> التحميل عند الجهوزية</button>' +
      (fin.remainingAmount > 0 &&
      !fin.hasPendingSecondPayment &&
      statusKey === "paid"
        ? '<button type="button" class="btn btn-outline-warning text-dark btn-sm fw-bold px-3 py-2 rounded-3 btn-submit-second-payment" data-orderid="' +
          escapeHtml(order.id) +
          '"><i class="bi bi-cash-coin me-1"></i> سداد المتبقي</button>'
        : "") +
      editBtnHtml +
      '<button type="button" class="btn btn-outline-danger btn-sm fw-semibold px-3 py-2 rounded-3 btn-cancel-order" data-orderid="' +
      escapeHtml(order.id) +
      '"><i class="bi bi-x-circle me-1"></i> إلغاء</button></div>';
  } else {
    actionButtonsHtml =
      '<div class="d-flex flex-wrap align-items-center gap-2">' +
      '<button type="button" class="btn btn-light btn-sm text-muted border px-3 py-2 rounded-3" disabled><i class="bi bi-rocket-takeoff-fill text-primary me-1"></i> جاري الإنجاز مع المختص</button>' +
      (fin.remainingAmount > 0 && !fin.hasPendingSecondPayment
        ? '<button type="button" class="btn btn-outline-warning text-dark btn-sm fw-bold px-3 py-2 rounded-3 btn-submit-second-payment" data-orderid="' +
          escapeHtml(order.id) +
          '"><i class="bi bi-cash-coin me-1"></i> سداد المتبقي الآن</button>'
        : '<span class="small text-muted"><i class="bi bi-shield-check text-primary me-1"></i> بدأ العمل الفعلي</span>') +
      "</div>";
  }

  let ratingBoxHtml = "";
  if (isReady && !fin.isDownloadLocked) {
    if (order.rating) {
      let stars = "";
      for (let i = 1; i <= 5; i++) {
        stars +=
          '<i class="bi ' +
          (i <= order.rating
            ? "bi-star-fill text-warning"
            : "bi-star text-muted") +
          ' me-1"></i>';
      }
      ratingBoxHtml =
        '<div class="mt-2 pt-3 border-top d-flex flex-wrap justify-content-between gap-2 small"><div><span class="fw-bold me-2">تقييمك:</span>' +
        stars +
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
      let btns = "";
      for (let i = 1; i <= 5; i++) {
        btns +=
          '<button type="button" class="btn btn-sm p-1 border-0 bg-transparent btn-star-pick" data-orderid="' +
          escapeHtml(order.id) +
          '" data-star="' +
          i +
          '" style="font-size:1.25rem;"><i class="bi bi-star text-warning"></i></button>';
      }
      ratingBoxHtml =
        '<div class="mt-2 pt-3 border-top rating-box" data-orderid="' +
        escapeHtml(order.id) +
        '" data-selected="0"><div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"><span class="fw-bold small text-primary"><i class="bi bi-stars me-1"></i> قيّم جودة الخدمة:</span><div>' +
        btns +
        '</div></div><div class="input-group input-group-sm"><input type="text" class="form-control rating-comment-input" placeholder="أضف تعليقاً اختيارياً..." maxlength="150" /><button type="button" class="btn btn-warning fw-bold btn-submit-rating" data-orderid="' +
        escapeHtml(order.id) +
        '">إرسال التقييم</button></div></div>';
    }
  }

  return (
    '<div class="col-12"><div class="svu-order-card status-' +
    escapeHtml(statusKey) +
    (isCancelled ? " opacity-75" : "") +
    '">' +
    '<div class="svu-order-card-head flex-wrap"><div class="d-flex align-items-center gap-2" style="min-width:0;">' +
    '<button type="button" class="badge border-0 svu-copy-id-btn flex-shrink-0 ' +
    (isCancelled ? "bg-danger" : "bg-dark bg-opacity-75 text-white") +
    ' px-2 py-1" data-orderid="' +
    escapeHtml(order.id) +
    '">' +
    escapeHtml(order.id) +
    ' <i class="bi bi-copy ms-1" style="font-size:0.7rem;"></i></button>' +
    '<div class="text-truncate fw-bold">' +
    escapeHtml(order.courseCode) +
    "</div></div>" +
    '<span class="d-inline-flex align-items-center gap-1 small fw-bold flex-shrink-0"><i class="bi ' +
    statusInfo.icon +
    '"></i> ' +
    escapeHtml(statusInfo.label) +
    "</span></div>" +
    '<div class="svu-order-card-body p-3 p-md-4">' +
    '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2 pb-2 border-bottom">' +
    '<div class="small"><span class="fw-bold">' +
    escapeHtml(srvName) +
    '</span> <span class="text-muted">• ' +
    escapeHtml(progName) +
    "</span>" +
    (order.couponCode
      ? ' <span class="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 ms-1">' +
        escapeHtml(order.couponCode) +
        "</span>"
      : "") +
    (Number(order.walletUsed || 0) > 0
      ? ' <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 ms-1">محفظة: ' +
        formatPrice(order.walletUsed) +
        "</span>"
      : "") +
    '</div><strong class="text-primary">' +
    formatDualPriceHtml(order.price, order.exchangeRateAtOrder) +
    "</strong></div>" +
    progressSectionHtml +
    detailedProgressHtml +
    teaserHtml +
    depositNoticeHtml +
    liveCountdownHtml +
    '<div class="row g-2 bg-light rounded-3 p-2 p-md-3 mb-3 small border">' +
    '<div class="col-6 col-md-4"><span class="text-muted d-block" style="font-size:0.74rem;">موعد التسليم</span><div class="mt-1">' +
    deadlineBadge +
    "</div></div>" +
    '<div class="col-6 col-md-4"><span class="text-muted d-block" style="font-size:0.74rem;">الدفع / الإشعار</span><strong class="d-block text-truncate">' +
    escapeHtml(payName) +
    '</strong><span class="text-muted">' +
    escapeHtml(order.paymentRef || "-") +
    "</span></div>" +
    '<div class="col-12 col-md-4"><span class="text-muted d-block" style="font-size:0.74rem;">ملف الوظيفة</span><strong class="text-truncate d-block">' +
    escapeHtml(order.taskFileName || "-") +
    "</strong></div></div>" +
    '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
    actionButtonsHtml +
    '<div class="d-flex flex-wrap gap-2">' +
    chatBtnHtml +
    '<button type="button" class="btn btn-outline-primary btn-sm fw-semibold px-3 py-2 rounded-3 btn-download-receipt" data-orderid="' +
    escapeHtml(order.id) +
    '"><i class="bi bi-receipt-cutoff me-1"></i> إيصال</button>' +
    '<a href="https://wa.me/' +
    SVU_CONFIG.whatsappNumber +
    "?text=" +
    encodeURIComponent(waFollowRaw) +
    '" data-wa-text="' +
    escapeHtml(waFollowRaw) +
    '" target="_blank" class="btn btn-whatsapp-solid btn-sm px-3 py-2 svu-wa-link"><i class="bi bi-whatsapp me-1"></i> ' +
    (isCancelled ? "متابعة الحوالة" : "تواصل واتساب") +
    "</a>" +
    "</div></div>" +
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
  const blob = new Blob(
    [
      "منصة " +
        SVU_CONFIG.brandName +
        "\nرقم الطلب: " +
        orderId +
        "\nالملف: " +
        fileName,
    ],
    { type: "text/plain;charset=utf-8" },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.replace(/\.[^/.]+$/, "") + "_Preview.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("تم تنزيل ملف الحل بنجاح.", "success");
}

function downloadOrderReceiptImage(order) {
  const progName = SVU_PROGRAMS[order.program]?.name || order.program;
  const srvName = SVU_SERVICES[order.service]?.name || order.service;
  const payName =
    SVU_PAYMENT_METHODS[order.paymentMethod]?.name || order.paymentMethod;
  const statusLabel = SVU_STATUSES[order.status]?.label || order.status;
  const fin = getOrderFinancials(order);

  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 960;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 720, 960);
  ctx.fillStyle = "#0f2942";
  ctx.fillRect(0, 0, 720, 165);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(0, 165, 720, 8);

  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 36px Tahoma, Arial, sans-serif";
  ctx.fillText(SVU_CONFIG.brandName || "المرشد الأكاديمي A+", 360, 72);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "22px Tahoma, Arial, sans-serif";
  ctx.fillText("إيصال تثبيت طلب خدمة أكاديمية (SVU)", 360, 122);

  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(45, 200, 630, 78);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(45, 200, 630, 78);
  ctx.textAlign = "right";
  ctx.fillStyle = "#0f2942";
  ctx.font = "bold 28px Tahoma, Arial, sans-serif";
  ctx.fillText("رقم الطلب: " + order.id, 650, 248);
  ctx.textAlign = "left";
  ctx.fillStyle = "#0d6efd";
  ctx.font = "bold 22px Tahoma, Arial, sans-serif";
  ctx.fillText(statusLabel, 70, 248);

  const rows = [
    ["اسم الطالب", order.studentName || "-"],
    ["الرقم الجامعي", order.studentId || "-"],
    ["الفرع الدراسي", progName || "-"],
    ["نوع الخدمة", srvName || "-"],
    ["المادة / الرمز", order.courseCode || "-"],
    ["تاريخ التسليم المطلوب", formatArabicDate(order.deadline)],
    ["طريقة الدفع", payName || "-"],
    ["رقم الإشعار / الحوالة", order.paymentRef || "-"],
    [
      "المدفوع / المتبقي",
      formatPrice(fin.paidAmount) + " / " + formatPrice(fin.remainingAmount),
    ],
    ["تاريخ الطلب", formatArabicDate(order.createdAt)],
  ];

  let y = 325;
  rows.forEach(function (row) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#64748b";
    ctx.font = "19px Tahoma, Arial, sans-serif";
    ctx.fillText(row[0] + ":", 660, y);
    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 19px Tahoma, Arial, sans-serif";
    ctx.fillText(String(row[1] || "-").slice(0, 38), 60, y);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(55, y + 14);
    ctx.lineTo(665, y + 14);
    ctx.stroke();
    y += 46;
  });

  ctx.fillStyle = "#0f2942";
  ctx.fillRect(45, y + 10, 630, 72);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px Tahoma, Arial, sans-serif";
  ctx.fillText("التكلفة الإجمالية:", 650, y + 54);
  ctx.textAlign = "left";
  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 28px Tahoma, Arial, sans-serif";
  ctx.fillText(formatPrice(order.price), 70, y + 54);

  const nums =
    typeof getSupportWhatsAppNumbers === "function"
      ? getSupportWhatsAppNumbers()
          .map(function (x) {
            return x.number;
          })
          .join(" | ")
      : SVU_CONFIG.whatsappNumber;
  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "17px Tahoma, Arial, sans-serif";
  ctx.fillText("واتساب الدعم: " + nums, 360, 932);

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
7. نافذة تعديل بيانات الطالب والصورة وتوثيق البريد الإلكتروني (Firebase Auth)
   --------------------------------------------------------- */
function openStudentProfileModal() {
  const student = SVU_AUTH.getCurrentStudent();
  if (!student) return;

  const stopProfTimer = function () {
    if (_profEmailResendTimer) {
      clearInterval(_profEmailResendTimer);
      _profEmailResendTimer = null;
    }
  };

  const setEmailStatusMsg = function (text, isError) {
    const el = document.getElementById("profEmailInlineMsg");
    if (!el) return;
    if (!text) {
      el.classList.add("d-none");
      el.textContent = "";
      return;
    }
    el.className =
      "small fw-semibold mt-1 " + (isError ? "text-danger" : "text-success");
    el.textContent = text;
    el.classList.remove("d-none");
  };

  const renderAvatarPreview = function () {
    const prevEl = document.getElementById("profAvatarPreviewBox");
    if (!prevEl) return;
    prevEl.innerHTML = getStudentAvatarHtml(
      {
        fullName:
          document.getElementById("profFullName")?.value || student.fullName,
        avatarType: _profAvatarDraft.type,
        avatarValue: _profAvatarDraft.value,
      },
      64,
    );
    document.querySelectorAll(".prof-preset-av-btn").forEach(function (btn) {
      const selected =
        _profAvatarDraft.type === "preset" &&
        _profAvatarDraft.value === btn.dataset.preset;
      btn.style.outline = selected ? "3px solid #f59e0b" : "none";
      btn.style.transform = selected ? "scale(1.06)" : "none";
    });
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
    const isAlreadyVerified = Boolean(
      savedEmail && currentVal === savedEmail && activeStu.emailVerified,
    );
    const isNewlyVerified = Boolean(
      _profEmailOtpState?.verifiedEmail &&
      _profEmailOtpState.verifiedEmail === currentVal,
    );

    if (isAlreadyVerified || isNewlyVerified) {
      statusBadge.className =
        "badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill";
      statusBadge.innerHTML =
        '<i class="bi bi-patch-check-fill me-1"></i> موثّق';
      sendBtn.classList.add("d-none");
      otpBox?.classList.add("d-none");
      verifiedHint?.classList.toggle("d-none", !isNewlyVerified);
      return;
    }
    verifiedHint?.classList.add("d-none");
    if (!currentVal) {
      statusBadge.className =
        "badge bg-secondary bg-opacity-10 text-secondary border rounded-pill";
      statusBadge.textContent = "غير مضاف";
      sendBtn.classList.remove("d-none");
      if (!_profEmailResendTimer) {
        sendBtn.disabled = false;
        sendBtn.innerHTML = '<i class="bi bi-send me-1"></i> إرسال الرمز';
      }
      otpBox?.classList.add("d-none");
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
      otpBox?.classList.add("d-none");
    }
  };

  let modalEl = document.getElementById("studentProfileModal");
  if (!modalEl) {
    const presetsHtml = SVU_AVATAR_PRESETS.map(function (p) {
      return (
        '<button type="button" class="btn p-0 border-0 rounded-3 prof-preset-av-btn" data-preset="' +
        escapeHtml(p.id) +
        '" title="' +
        escapeHtml(p.label) +
        '" style="transition:transform 0.15s;">' +
        getStudentAvatarHtml({ avatarType: "preset", avatarValue: p.id }, 38) +
        "</button>"
      );
    }).join("");

    modalEl = document.createElement("div");
    modalEl.id = "studentProfileModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML =
      '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">' +
      '<form id="studentProfileForm" class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
      '<div class="modal-header border-bottom py-3">' +
      '<h5 class="modal-title fw-bold"><i class="bi bi-person-gear text-warning me-1"></i> تعديل بياناتي والصورة الشخصية</h5>' +
      '<button type="button" class="btn-close" data-bs-dismiss="modal"></button>' +
      "</div>" +
      '<div class="modal-body p-4" id="profModalScrollBody">' +
      '<div id="profErrorBox" class="alert alert-danger py-2 px-3 small d-none"></div>' +
      '<div class="p-3 bg-light border rounded-4 mb-3">' +
      '<div class="d-flex align-items-center gap-3 mb-2">' +
      '<div id="profAvatarPreviewBox"></div>' +
      '<div class="flex-grow-1"><div class="fw-bold small mb-1">الصورة الشخصية أو الأفاتار</div>' +
      '<div class="d-flex flex-wrap gap-1">' +
      '<label for="profAvatarPhotoInput" class="btn btn-outline-primary btn-sm fw-semibold mb-0" style="cursor:pointer;"><i class="bi bi-camera-fill me-1"></i>رفع صورة</label>' +
      '<input type="file" id="profAvatarPhotoInput" accept="image/*" class="d-none" />' +
      '<button type="button" id="profAvatarResetBtn" class="btn btn-outline-secondary btn-sm">حرف الاسم</button>' +
      "</div></div></div>" +
      '<div class="small text-muted mb-1">أو اختر أفاتار جاهز:</div>' +
      '<div class="d-flex flex-wrap gap-2">' +
      presetsHtml +
      "</div></div>" +
      '<div class="mb-3"><label class="form-label small fw-semibold">الرقم الجامعي</label><input type="text" id="profStudentId" class="form-control" disabled /></div>' +
      '<div class="mb-3"><label for="profFullName" class="form-label small fw-semibold">الاسم الكامل *</label><input type="text" id="profFullName" class="form-control" required /></div>' +
      '<div class="mb-3"><label for="profPhone" class="form-label small fw-semibold">رقم الواتساب *</label><input type="tel" id="profPhone" class="form-control" dir="ltr" required /></div>' +
      '<div class="mb-3"><div class="d-flex align-items-center justify-content-between mb-1"><label for="profEmail" class="form-label small fw-semibold mb-0">البريد الإلكتروني</label><span id="profEmailStatusBadge" class="badge bg-secondary bg-opacity-10 text-secondary border rounded-pill" style="font-size:0.7rem;">غير مضاف</span></div>' +
      '<div class="input-group"><input type="email" id="profEmail" class="form-control" dir="ltr" placeholder="example@gmail.com" /><button type="button" id="profSendEmailOtpBtn" class="btn btn-outline-primary btn-sm fw-semibold text-nowrap"><i class="bi bi-send me-1"></i> إرسال الرمز</button></div>' +
      '<div id="profEmailInlineMsg" class="small mt-1 d-none"></div>' +
      '<div id="profEmailVerifiedNote" class="text-success small fw-semibold mt-1 d-none"><i class="bi bi-check-circle-fill me-1"></i> تم التحقق! اضغط «حفظ التعديلات» بالأسفل لتثبيته.</div>' +
      '<div id="profEmailOtpBox" class="mt-2 p-3 bg-light border rounded-3 d-none">' +
      '<div class="small fw-semibold text-primary mb-2"><i class="bi bi-shield-lock-fill me-1"></i> أدخل رمز التفعيل المكوّن من 6 أرقام (تفقّد الوارد وSpam):</div>' +
      '<div class="input-group input-group-sm"><input type="text" id="profEmailOtpInput" class="form-control text-center fw-bold" dir="ltr" inputmode="numeric" maxlength="6" placeholder="------" style="letter-spacing:0.35rem;" /><button type="button" id="profVerifyEmailOtpBtn" class="btn btn-success fw-bold px-3">تأكيد الرمز</button></div></div></div>' +
      '<div class="mb-3"><label for="profProgram" class="form-label small fw-semibold">الفرع الدراسي *</label><select id="profProgram" class="form-select" required></select></div>' +
      '<hr class="my-3" /><div class="small fw-bold text-primary mb-2"><i class="bi bi-key me-1"></i> تغيير كلمة المرور (اختياري)</div>' +
      '<div class="mb-2"><input type="password" id="profCurrentPass" class="form-control form-control-sm" placeholder="كلمة المرور الحالية" /></div>' +
      '<div class="row g-2"><div class="col-6"><input type="password" id="profNewPass" class="form-control form-control-sm" placeholder="الجديدة (6 أحرف+)" minlength="6" /></div><div class="col-6"><input type="password" id="profConfirmPass" class="form-control form-control-sm" placeholder="تأكيد الجديدة" minlength="6" /></div></div>' +
      '<div class="form-text small mt-1">اترك حقول كلمة المرور فارغة إذا لم ترغب بتغييرها.</div>' +
      "</div>" +
      '<div class="modal-footer border-top py-3">' +
      '<button type="button" class="btn btn-light border" data-bs-dismiss="modal">إلغاء</button>' +
      '<button type="submit" id="saveProfileSubmitBtn" class="btn btn-accent fw-bold px-4"><i class="bi bi-check2-circle me-1"></i> حفظ التعديلات</button>' +
      "</div></form></div>";

    document.body.appendChild(modalEl);
    modalEl.addEventListener("hidden.bs.modal", stopProfTimer);

    modalEl.querySelectorAll(".prof-preset-av-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        svuVibrate(15);
        _profAvatarDraft = { type: "preset", value: btn.dataset.preset };
        renderAvatarPreview();
      });
    });

    document
      .getElementById("profAvatarResetBtn")
      .addEventListener("click", function () {
        _profAvatarDraft = { type: "initials", value: "" };
        renderAvatarPreview();
      });

    document
      .getElementById("profAvatarPhotoInput")
      .addEventListener("change", function (e) {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        compressImageToDataURL(file, 220, 0.78)
          .then(function (dataUrl) {
            _profAvatarDraft = { type: "photo", value: dataUrl };
            renderAvatarPreview();
            showToast(
              "تم تجهيز الصورة — اضغط «حفظ التعديلات» بالأسفل لتثبيتها.",
              "info",
            );
          })
          .catch(function () {
            showToast("تعذر قراءة الصورة المختارة.", "warning");
          });
      });

    const profEmailEl = document.getElementById("profEmail");
    const profSendOtpBtn = document.getElementById("profSendEmailOtpBtn");
    const profOtpBox = document.getElementById("profEmailOtpBox");
    const profOtpInput = document.getElementById("profEmailOtpInput");

    profEmailEl.addEventListener("input", function () {
      document.getElementById("profErrorBox")?.classList.add("d-none");
      setEmailStatusMsg("", false);
      syncProfileEmailUI();
    });
    profOtpInput.addEventListener("input", function () {
      profOtpInput.value = normalizeArabicDigits(profOtpInput.value)
        .replace(/[^\d]/g, "")
        .slice(0, 6);
    });

    const verifyProfOtp = function () {
      const errBox = document.getElementById("profErrorBox");
      errBox.classList.add("d-none");
      setEmailStatusMsg("", false);
      if (!_profEmailOtpState) {
        setEmailStatusMsg("اضغط «إرسال الرمز» أولاً.", true);
        return false;
      }
      const entered = normalizeArabicDigits(profOtpInput.value).replace(
        /[^\d]/g,
        "",
      );
      if (entered.length !== 6) {
        setEmailStatusMsg("أدخل رمز التفعيل المكوّن من 6 أرقام.", true);
        return false;
      }
      if (Date.now() > _profEmailOtpState.expiresAt) {
        setEmailStatusMsg(
          "انتهت صلاحية الرمز (5 دقائق). أعد إرسال رمز جديد.",
          true,
        );
        return false;
      }
      if (entered !== _profEmailOtpState.code) {
        _profEmailOtpState.attempts += 1;
        if (_profEmailOtpState.attempts >= 5) _profEmailOtpState.expiresAt = 0;
        setEmailStatusMsg("رمز التفعيل غير صحيح، تأكد من الأرقام.", true);
        playNotificationSound("error");
        return false;
      }
      _profEmailOtpState.verifiedEmail = _profEmailOtpState.email;
      stopProfTimer();
      syncProfileEmailUI();
      playNotificationSound("success");
      showToast(
        "تم التحقق من البريد! اضغط «حفظ التعديلات» بالأسفل لتثبيته.",
        "success",
      );
      return true;
    };

    profSendOtpBtn.addEventListener("click", async function () {
      const activeStu = SVU_AUTH.getCurrentStudent();
      if (!activeStu) return;
      const errBox = document.getElementById("profErrorBox");
      errBox.classList.add("d-none");
      setEmailStatusMsg("", false);

      const cleanEmail = profEmailEl.value.trim().toLowerCase();
      if (!cleanEmail) {
        setEmailStatusMsg("اكتب بريدك الإلكتروني أولاً داخل الحقل.", true);
        showToast("اكتب بريدك الإلكتروني أولاً.", "warning");
        profEmailEl.focus();
        return;
      }

      profSendOtpBtn.disabled = true;
      profSendOtpBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-1"></span> تحقق...';
      try {
        const check = await SVU_AUTH.validateEmailForProfile(
          activeStu.id,
          cleanEmail,
        );
        if (!check.ok) {
          setEmailStatusMsg(check.error, true);
          showToast(check.error, "danger");
          playNotificationSound("error");
          profSendOtpBtn.disabled = false;
          profSendOtpBtn.innerHTML =
            '<i class="bi bi-send me-1"></i> إرسال الرمز';
          return;
        }

        const code = String(Math.floor(100000 + Math.random() * 900000));
        await sendVerificationEmailOtp(
          cleanEmail,
          code,
          document.getElementById("profFullName").value.trim() ||
            activeStu.fullName,
        );
        _profEmailOtpState = {
          email: cleanEmail,
          code: code,
          expiresAt: Date.now() + 5 * 60 * 1000,
          attempts: 0,
          verifiedEmail: "",
        };
        profOtpInput.value = "";
        profOtpBox.classList.remove("d-none");
        setEmailStatusMsg(
          "تم إرسال الرمز إلى " +
            cleanEmail +
            " — تفقّد البريد الوارد أو مجلد Spam.",
          false,
        );
        setTimeout(function () {
          profOtpBox.scrollIntoView({ behavior: "smooth", block: "center" });
          profOtpInput.focus();
        }, 120);
        stopProfTimer();
        let rem = 60;
        profSendOtpBtn.textContent = "إعادة بعد " + rem + "ث";
        _profEmailResendTimer = setInterval(function () {
          rem -= 1;
          if (rem <= 0) {
            stopProfTimer();
            profSendOtpBtn.disabled = false;
            profSendOtpBtn.innerHTML =
              '<i class="bi bi-arrow-clockwise me-1"></i> إعادة الإرسال';
          } else {
            profSendOtpBtn.textContent = "إعادة بعد " + rem + "ث";
          }
        }, 1000);
        svuVibrate(25);
        playNotificationSound("success");
        showToast(
          "تم إرسال رمز التفعيل بنجاح! تفقّد الوارد أو Spam.",
          "success",
        );
      } catch (err) {
        const msg =
          (err && err.message) ||
          "تعذر إرسال رمز التفعيل حالياً. تحقق من الإنترنت وحاول مجدداً.";
        setEmailStatusMsg(msg, true);
        showToast(msg, "danger");
        playNotificationSound("error");
        profSendOtpBtn.disabled = false;
        profSendOtpBtn.innerHTML =
          '<i class="bi bi-send me-1"></i> إرسال الرمز';
      }
    });

    document
      .getElementById("profVerifyEmailOtpBtn")
      .addEventListener("click", verifyProfOtp);

    document
      .getElementById("studentProfileForm")
      .addEventListener("submit", async function (e) {
        e.preventDefault();
        const activeStudent = SVU_AUTH.getCurrentStudent();
        if (!activeStudent) return;
        const errBox = document.getElementById("profErrorBox");
        const scrollBody = document.getElementById("profModalScrollBody");
        const showTopErr = function (msg) {
          errBox.textContent = msg;
          errBox.classList.remove("d-none");
          if (scrollBody) scrollBody.scrollTop = 0;
          showToast(msg, "danger");
          playNotificationSound("error");
        };

        errBox.classList.add("d-none");
        const newPass = document.getElementById("profNewPass").value;
        const confirmPass = document.getElementById("profConfirmPass").value;
        if (newPass && newPass !== confirmPass) {
          return showTopErr("كلمتا المرور الجديدتان غير متطابقتين.");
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
          if (_profEmailOtpState?.verifiedEmail === enteredEmail) {
            isEmailVerified = true;
          } else if (
            _profEmailOtpState?.email === enteredEmail &&
            profOtpInput.value.trim().length === 6
          ) {
            if (!verifyProfOtp()) return;
            isEmailVerified = true;
          } else {
            return showTopErr(
              "لتثبيت البريد الإلكتروني اضغط «إرسال الرمز» وأدخل كود التفعيل أولاً.",
            );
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
            avatarType: _profAvatarDraft.type,
            avatarValue: _profAvatarDraft.value,
            currentPassword: document.getElementById("profCurrentPass").value,
            newPassword: newPass,
          });
          if (!res.ok) return showTopErr(res.error);

          _profEmailOtpState = null;
          stopProfTimer();
          renderNavbarAuth();
          syncProfilePageAvatarAndExtras();

          const updated = res.student;
          const pName = SVU_PROGRAMS[updated.program]?.name || updated.program;
          const setEl = function (id, val) {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
          };
          setEl("profileFullName", updated.fullName);
          setEl("profilePhone", updated.phone);
          setEl("profileProgram", pName);
          const profEmailViewEl = document.getElementById("profileEmail");
          if (profEmailViewEl) {
            const hasMail = Boolean(
              updated.email && String(updated.email).trim(),
            );
            profEmailViewEl.textContent = hasMail ? updated.email : "غير مضاف";
            profEmailViewEl.dir = hasMail ? "ltr" : "rtl";
            document
              .getElementById("profileEmailVerifiedBadge")
              ?.classList.toggle("d-none", !(hasMail && updated.emailVerified));
          }

          bootstrap.Modal.getOrCreateInstance(modalEl).hide();
          svuVibrate(30);
          playNotificationSound("success");
          showToast("تم تحديث بياناتك وصورتك الشخصية بنجاح!", "success");
        } finally {
          btn.disabled = false;
          btn.innerHTML = oldHtml;
        }
      });
  }

  _profEmailOtpState = null;
  stopProfTimer();
  _profAvatarDraft = {
    type: student.avatarType || "initials",
    value: student.avatarValue || "",
  };

  document.getElementById("profErrorBox").classList.add("d-none");
  setEmailStatusMsg("", false);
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

  renderAvatarPreview();
  syncProfileEmailUI();
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

/* ---------------------------------------------------------
8. إيماءة السحب الأفقي (يمين / يسار) للتنقل بين تبويبات الموبايل
   --------------------------------------------------------- */
function initMobileSwipeTabNavigation() {
  if (window._svuSwipeTabsBound) return;
  if (!isAppFeatureOn("swipeGestures")) return;

  const bottomNav = document.querySelector(".svu-bottom-nav");
  if (!bottomNav) return;
  if (document.body?.getAttribute("data-svu-page") === "admin") return;

  window._svuSwipeTabsBound = true;

  let hintEl = null;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let tracking = false;
  let lockedHorizontal = false;
  let candidateTarget = null;

  const getTabLinks = function () {
    return Array.from(
      bottomNav.querySelectorAll("a.svu-bottom-item[href]"),
    ).filter(function (a) {
      const h = (a.getAttribute("href") || "").trim();
      return h && h !== "#" && !h.startsWith("javascript:");
    });
  };

  const getCurrentTabIndex = function (tabs) {
    const activeIdx = tabs.findIndex(function (a) {
      return a.classList.contains("active");
    });
    if (activeIdx !== -1) return activeIdx;

    const curFile = (
      window.location.pathname.split("/").pop() || "index.html"
    ).toLowerCase();
    return tabs.findIndex(function (a) {
      const targetFile = (a.getAttribute("href") || "")
        .split("?")[0]
        .split("#")[0]
        .split("/")
        .pop()
        .toLowerCase();
      return targetFile === curFile;
    });
  };

  const hasHorizontalScrollParent = function (node) {
    let el = node;
    while (el && el !== document.body && el !== document.documentElement) {
      if (
        el.classList &&
        (el.classList.contains("table-responsive") ||
          el.classList.contains("svu-marquee-wrap") ||
          el.classList.contains("svu-id-card-3d") ||
          el.classList.contains("kanban-board"))
      ) {
        return true;
      }
      const style = window.getComputedStyle(el);
      if (
        (style.overflowX === "auto" || style.overflowX === "scroll") &&
        el.scrollWidth > el.clientWidth + 6
      ) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  };

  const ensureHintEl = function () {
    if (hintEl && document.body.contains(hintEl)) return hintEl;
    hintEl = document.createElement("div");
    hintEl.id = "svuSwipeNavHint";
    hintEl.className = "svu-swipe-nav-hint";
    document.body.appendChild(hintEl);
    return hintEl;
  };

  const hideHint = function () {
    if (!hintEl) return;
    hintEl.classList.remove("is-visible", "from-left", "from-right");
  };

  window.addEventListener(
    "touchstart",
    function (e) {
      if (window.innerWidth >= 992) return;
      if (!e.touches || e.touches.length !== 1) return;
      if (
        document.querySelector(
          ".modal.show, .offcanvas.show, #svuSmartBotPanel:not(.d-none)",
        )
      ) {
        return;
      }

      const target = e.target;
      if (
        target.closest("input, textarea, select, [contenteditable='true']") ||
        hasHorizontalScrollParent(target)
      ) {
        return;
      }

      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTime = Date.now();
      tracking = true;
      lockedHorizontal = false;
      candidateTarget = null;
    },
    { passive: true },
  );

  window.addEventListener(
    "touchmove",
    function (e) {
      if (!tracking || !e.touches || e.touches.length !== 1) return;

      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (!lockedHorizontal) {
        if (Math.abs(dy) > 16 && Math.abs(dy) >= Math.abs(dx)) {
          tracking = false;
          hideHint();
          return;
        }
        if (Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          lockedHorizontal = true;
        } else {
          return;
        }
      }

      const tabs = getTabLinks();
      const curIdx = getCurrentTabIndex(tabs);
      if (curIdx === -1 || tabs.length < 2) {
        tracking = false;
        hideHint();
        return;
      }

      // في واجهة RTL: التبويبات مرتبة من اليمين (0) إلى اليسار (N)
      // السحب لليمين (dx > 0) ينقلك للتبويب التالي يساراً، والسحب لليسار (dx < 0) يعيدك للتبويب السابق يميناً
      const nextIdx = dx > 0 ? curIdx + 1 : curIdx - 1;
      if (nextIdx < 0 || nextIdx >= tabs.length) {
        candidateTarget = null;
        hideHint();
        return;
      }

      const nextTab = tabs[nextIdx];
      candidateTarget = nextTab;
      const tabLabel = (
        nextTab.querySelector("span:not(.svu-bottom-badge)")?.textContent ||
        nextTab.textContent ||
        ""
      ).trim();

      const el = ensureHintEl();
      const sideCls = dx > 0 ? "from-left" : "from-right";
      const arrowIc =
        dx > 0 ? "bi-arrow-left-circle-fill" : "bi-arrow-right-circle-fill";
      const ready = Math.abs(dx) >= 82;

      el.className = "svu-swipe-nav-hint is-visible " + sideCls;
      el.innerHTML =
        '<i class="bi ' +
        arrowIc +
        (ready ? " text-warning" : "") +
        '"></i>' +
        "<span>" +
        escapeHtml(tabLabel) +
        "</span>";
    },
    { passive: true },
  );

  window.addEventListener(
    "touchend",
    function (e) {
      if (!tracking) return;
      tracking = false;

      const endX = e.changedTouches?.[0]?.clientX ?? startX;
      const dx = endX - startX;
      const dt = Date.now() - startTime;
      const target = candidateTarget;

      candidateTarget = null;
      hideHint();

      if (!lockedHorizontal || !target) return;

      const passedDistance = Math.abs(dx) >= 82;
      const passedFlick = Math.abs(dx) >= 54 && dt < 260;

      if (passedDistance || passedFlick) {
        if (typeof svuVibrate === "function") svuVibrate(16);
        const dest = target.getAttribute("href");
        if (dest) {
          window.location.href = dest;
        }
      }
    },
    { passive: true },
  );

  window.addEventListener(
    "touchcancel",
    function () {
      tracking = false;
      lockedHorizontal = false;
      candidateTarget = null;
      hideHint();
    },
    { passive: true },
  );
}

/* ---------------------------------------------------------
   أدوات البحث والتنسيق والوضع الليلي والمشاركة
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
  if (mode === "course") return course.includes(q);
  if (mode === "service") return srvName.includes(q);
  if (mode === "paymentRef") return payRef.includes(q);
  return (
    orderId.includes(q) ||
    course.includes(q) ||
    srvName.includes(q) ||
    payRef.includes(q)
  );
}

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
        let width = img.width;
        let height = img.height;
        if (width > mw) {
          height = Math.round((height * mw) / width);
          width = mw;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", q));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function initDarkMode() {
  const THEME_KEY = "svu_dark_mode";
  const isDark =
    localStorage.getItem(THEME_KEY) === "1" ||
    localStorage.getItem("svu_theme") === "dark";
  if (isDark) document.body.classList.add("dark-mode");

  const syncAllThemeButtons = function () {
    const nowDark = document.body.classList.contains("dark-mode");
    document
      .querySelectorAll(".student-theme-toggle-btn i, #svuThemeToggleBtn i")
      .forEach(function (icon) {
        icon.className = nowDark
          ? "bi bi-sun-fill text-warning"
          : "bi bi-moon-stars-fill";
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

  if (document.querySelector(".student-theme-toggle-btn")) return;
  const navArea = document.getElementById("navAuthArea");
  if (!navArea || document.getElementById("svuThemeToggleBtn")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "svuThemeToggleBtn";
  btn.className =
    "btn btn-outline-light px-2 py-1 d-flex align-items-center justify-content-center";
  btn.style.cssText = "width:38px;height:38px;";
  btn.innerHTML = isDark
    ? '<i class="bi bi-sun-fill text-warning"></i>'
    : '<i class="bi bi-moon-stars-fill"></i>';
  btn.addEventListener("click", window.toggleDarkMode);
  navArea.prepend(btn);
}

function initShareButton() {
  const navArea = document.getElementById("navAuthArea");
  if (!navArea || document.getElementById("svuShareAppBtn")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "svuShareAppBtn";
  btn.className =
    "btn btn-outline-light px-2 py-1 d-flex align-items-center justify-content-center";
  btn.style.cssText = "width:38px;height:38px;";
  btn.title = "مشاركة المنصة مع أصدقائك";
  btn.innerHTML = '<i class="bi bi-share-fill"></i>';
  btn.addEventListener("click", function () {
    svuVibrate(20);
    const shareTitle = SVU_CONFIG.brandName || "المرشد الأكاديمي A+";
    const shareUrl =
      window.location.origin +
      window.location.pathname.replace(/[^/]*$/, "index.html");
    const shareText =
      "جرّب منصة " + shareTitle + " لخدمات طلاب الجامعة الافتراضية السورية:";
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

document.addEventListener("hide.bs.modal", function (e) {
  if (document.activeElement && e.target.contains(document.activeElement)) {
    document.activeElement.blur();
  }
});
/* === نهاية ملف assets/js/app.js (الإصدار v2.4.7 المحصّن الكامل) === */
