/* =========================================================
   منصة المرشد الأكاديمي (SVU) - منطق لوحة تحكم الأدمن (admin.js)
   الإصدار الشامل v3.0 المحصّن (Firebase Auth + مركز أدوات v3.0 +
   الطلبات اليدوية ورابط المتابعة + كاشف الإشعارات المكرّرة في الجداول +
   بوابة الجودة + المحفظة + العمولات + الكانبان + الرسوم البيانية)
   ========================================================= */

const SVU_ADMIN_EMAIL_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwNNDd_ewnc9P-pokM9Swi0EUbOHrH5qFpBMHoJrIX-PL8EpsZAWPbKI8UmwTaflmIP/exec";
const SVU_PLATFORM_SENDER_EMAIL_KEY = "svu_platform_sender_email_v1";

let currentDetailOrderId = null;
let currentSolutionOrderId = null;
let currentStudentModalId = null;
let currentEmailContext = null;
let uploadedSolutionDataUrl = "";
let pendingBarcodeDataUrl = null;
let currentActiveSection = "overview";
let lastAddedOrderIds = {};
let _adminLoginInProgress = false;

let revenueFilterFrom = "";
let revenueFilterTo = "";

let orderDetailsModal = null;
let studentProfileAdminModal = null;
let uploadSolutionModal = null;
let imageZoomModal = null;
let adminEmailModal = null;

// دوال مساعدة مشتركة لملفَي svu-admin-pro.js و svu-admin-v3.js
window.getCurrentDetailOrderId = () => currentDetailOrderId;
window.getCurrentStudentModalId = () => currentStudentModalId;
window.getCurrentAdminSection = () => currentActiveSection;

function getOrderServiceDisplayName(order) {
  if (!order) return "خدمة أكاديمية";
  if (order.customServiceTitle && String(order.customServiceTitle).trim()) {
    return String(order.customServiceTitle).trim();
  }
  return SVU_SERVICES[order.service]?.name || order.service || "خدمة أكاديمية";
}

function getOrderDuplicateMatches(order) {
  if (
    !order ||
    order.status === "cancelled" ||
    typeof SVU_V3_MANAGER === "undefined" ||
    typeof SVU_V3_MANAGER.findDuplicateReceipt !== "function"
  ) {
    return [];
  }
  if (
    typeof SVU_FEATURES !== "undefined" &&
    SVU_FEATURES.isEnabled &&
    !SVU_FEATURES.isEnabled("adminFraudGuard")
  ) {
    return [];
  }
  return SVU_V3_MANAGER.findDuplicateReceipt(
    order.paymentRef,
    order.receiptHash,
    order.id,
  );
}

document.addEventListener("DOMContentLoaded", async () => {
  renderAdminInitialSkeletons();

  if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready) {
    await SVU_CLOUD.ready;
  }

  initAdminLockScreen();
  populateProgramFilters();
  initNavigationEvents();
  initNotificationsHandlers();
  initModalsAndHandlers();
  initPaymentSettingsForm();
  initCatalogHandlers();
  initTeamHandlers();
  initLiveSyncListener();
  initAdminNetworkIndicator();
  bindExcelExportButtons();

  if (window.SVU_ADMIN_PRO && typeof window.SVU_ADMIN_PRO.init === "function") {
    window.SVU_ADMIN_PRO.init();
  }

  if (SVU_ADMIN_AUTH.getCurrentAdmin()) {
    unlockAdminDashboard(false);
  }

  // استعادة الجلسة تلقائياً عند بطء الشبكة أو إعادة فتح التبويب
  window.addEventListener("svu:auth-state-ready", () => {
    if (_adminLoginInProgress) return;
    const lockScreen = document.getElementById("adminLockScreen");
    const appEl = document.getElementById("adminDashboardApp");
    if (SVU_ADMIN_AUTH.getCurrentAdmin()) {
      if (lockScreen && !lockScreen.classList.contains("d-none")) {
        unlockAdminDashboard(false);
      }
    } else if (appEl && !appEl.classList.contains("d-none")) {
      appEl.classList.add("d-none");
      lockScreen?.classList.remove("d-none");
    }
  });
});

/* ---------------------------------------------------------
0. التحميل الهيكلي + الترحيب + إحصائيات التحميل الحية
   --------------------------------------------------------- */
function renderAdminInitialSkeletons() {
  const buildRows = (cols, count) =>
    Array.from({ length: count }, (_, r) => {
      const cells = Array.from({ length: cols }, (_, c) => {
        const w = 60 + ((r + c) % 3) * 15;
        return `<td><div class="svu-skeleton svu-skeleton-line mb-0" style="width:${w}%;"></div></td>`;
      }).join("");
      return `<tr>${cells}</tr>`;
    }).join("");

  [
    ["urgentDeadlinesBody", 6, 3],
    ["ordersTableBody", 8, 4],
    ["studentsTableBody", 8, 3],
  ].forEach(([id, cols, count]) => {
    const el = document.getElementById(id);
    if (el && el.children.length === 0) el.innerHTML = buildRows(cols, count);
  });
}

function getPublicPlatformUrl(pageName) {
  const isLocal = ["localhost", "127.0.0.1", ""].includes(
    window.location.hostname,
  );
  if (isLocal) {
    return `https://academic-advisor-a.github.io/academic-advisor-A/${pageName}`;
  }
  return (
    window.location.origin +
    window.location.pathname.replace(/[^/]*$/, pageName)
  );
}

function ensureAdminGreetingAndLiveBar() {
  const overviewSec = document.getElementById("section-overview");
  if (!overviewSec) return;

  let bar = document.getElementById("adminWelcomeLiveBar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "adminWelcomeLiveBar";
    bar.className =
      "d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3";
    bar.innerHTML = `
      <div id="adminTimeGreetingEl" class="svu-greeting-pill svu-greeting-pill-light"></div>
      <div id="adminLiveStatusBadge" class="svu-live-badge">
        <span class="svu-live-dot"></span>
        <span class="svu-live-text">متصل لحظياً بالخادم</span>
      </div>`;
    overviewSec.prepend(bar);
  }

  const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
  const greet = getTimeGreeting(admin ? admin.name : "");
  const greetEl = document.getElementById("adminTimeGreetingEl");
  if (greetEl) {
    greetEl.innerHTML = `<i class="bi ${greet.icon} text-warning"></i><span>${escapeHtml(greet.fullText)}</span>`;
  }

  if (
    window.SVU_EFFECTS &&
    typeof window.SVU_EFFECTS.renderSkyHeader === "function"
  ) {
    window.SVU_EFFECTS.renderSkyHeader("adminSkyHeaderWrap", {
      name: admin ? admin.name : "",
      subtitle: "لوحة إدارة " + (SVU_CONFIG.brandName || "المرشد الأكاديمي A+"),
    });
  }

  updateAdminLiveBadgeUI(navigator.onLine);
  ensureAdminAppStatsStrip();
}

function ensureAdminAppStatsStrip() {
  const welcomeBar = document.getElementById("adminWelcomeLiveBar");
  if (!welcomeBar || document.getElementById("adminAppStatsStrip")) return;

  const strip = document.createElement("div");
  strip.id = "adminAppStatsStrip";
  strip.className = "card border-0 shadow-sm rounded-4 bg-white p-3 mb-3";
  strip.innerHTML = `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
      <div class="d-flex flex-wrap align-items-center gap-3">
        <div class="d-flex align-items-center gap-2">
          <span class="badge bg-primary bg-opacity-10 text-primary p-2 rounded-3"><i class="bi bi-phone-fill fs-5"></i></span>
          <div>
            <div class="fw-bold small">إحصائيات صفحة تحميل التطبيق</div>
            <div
              class="text-muted d-flex flex-wrap align-items-center column-gap-2 row-gap-1"
              style="font-size:0.74rem;"
            >
              <span class="text-nowrap">
                الإصدار المنشور:
                <strong id="adminAppVersionLabel" class="text-primary">v3.0</strong>
              </span>
              <span id="adminTopExchangeBadge" class="d-inline-block text-nowrap"></span>
            </div>
          </div>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <span class="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 px-3 py-2 rounded-pill">
            <i class="bi bi-eye-fill me-1"></i> الزيارات: <strong id="adminAppVisitsStat">0</strong>
          </span>
          <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-3 py-2 rounded-pill">
            <i class="bi bi-cloud-arrow-down-fill me-1"></i> التحميلات: <strong id="adminAppDownloadsStat">0</strong>
          </span>
        </div>
      </div>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <button type="button" id="adminCopyDownloadUrlBtn" class="btn btn-sm btn-outline-primary fw-semibold rounded-3">
          <i class="bi bi-link-45deg me-1"></i> نسخ رابط التحميل
        </button>
        <a href="download.html" target="_blank" class="btn btn-sm btn-outline-secondary fw-semibold rounded-3">
          <i class="bi bi-box-arrow-up-left me-1"></i> فتح الصفحة
        </a>
      </div>
    </div>`;

  welcomeBar.insertAdjacentElement("afterend", strip);
  document
    .getElementById("adminCopyDownloadUrlBtn")
    ?.addEventListener("click", () => {
      svuCopyText(
        getPublicPlatformUrl("download.html"),
        "تم نسخ رابط صفحة تحميل التطبيق بنجاح!",
      );
    });
  renderAdminAppStatsStrip();
}

function renderAdminAppStatsStrip() {
  const stats =
    typeof SVU_APP_STATS !== "undefined"
      ? SVU_APP_STATS.get()
      : { visits: 0, downloads: 0 };
  setText(
    "adminAppVisitsStat",
    Number(stats.visits || 0).toLocaleString("en-US"),
  );
  setText(
    "adminAppDownloadsStat",
    Number(stats.downloads || 0).toLocaleString("en-US"),
  );

  const rawVer = String(SVU_CONFIG.appVersion || "3.0").trim();
  setText(
    "adminAppVersionLabel",
    rawVer.toLowerCase().startsWith("v") ? rawVer : "v" + rawVer,
  );

  const exEl = document.getElementById("adminTopExchangeBadge");
  if (exEl) {
    exEl.innerHTML =
      SVU_CONFIG.exchangeRateEnabled && Number(SVU_CONFIG.usdToSypRate) > 0
        ? `• سعر الصرف: <strong class="text-success" dir="ltr">1$ = ${Number(SVU_CONFIG.usdToSypRate).toLocaleString("en-US")} ${escapeHtml(SVU_CONFIG.currency)}</strong>`
        : "";
  }
}

function updateAdminLiveBadgeUI(isOnline) {
  const badge = document.getElementById("adminLiveStatusBadge");
  if (!badge) return;
  badge.classList.toggle("is-offline", !isOnline);
  const textEl = badge.querySelector(".svu-live-text");
  if (textEl) {
    textEl.textContent = isOnline
      ? "متصل لحظياً بالخادم"
      : "غير متصل بالإنترنت";
  }
}

function initAdminNetworkIndicator() {
  window.addEventListener("svu:network-change", (e) => {
    updateAdminLiveBadgeUI(Boolean(e.detail && e.detail.online));
  });
}

/* ---------------------------------------------------------
1. شاشة القفل والدخول والخروج وتطبيق الصلاحيات والرتب (Firebase Auth)
   --------------------------------------------------------- */
function initAdminLockScreen() {
  const loginForm = document.getElementById("adminLoginForm");
  const errorBox = document.getElementById("adminLoginError");
  const toggleBtn = document.getElementById("toggleAdminPassBtn");
  const userInput = document.getElementById("adminUsername");
  const passInput = document.getElementById("adminPassword");
  const submitBtn =
    document.getElementById("adminLoginSubmitBtn") ||
    loginForm?.querySelector('button[type="submit"]');
  const glassCard = document.getElementById("adminGlassLockCard");

  if (userInput) {
    userInput.placeholder = "البريد الإلكتروني للمالك/المشرف أو اسم المستخدم";
  }

  const setAdminFieldGlow = (inputEl, state) => {
    if (!inputEl) return;
    const host = inputEl.closest(".svu-glow-group") || inputEl;
    host.classList.remove("is-valid-glow", "is-error-glow");
    if (state === "valid") host.classList.add("is-valid-glow");
    else if (state === "error") host.classList.add("is-error-glow");
  };

  const triggerAdminLockShake = () => {
    if (glassCard) {
      glassCard.classList.remove("is-shake");
      void glassCard.offsetWidth;
      glassCard.classList.add("is-shake");
      setTimeout(() => glassCard.classList.remove("is-shake"), 450);
    }
    if (submitBtn) {
      submitBtn.classList.remove("is-error");
      void submitBtn.offsetWidth;
      submitBtn.classList.add("is-error");
      setTimeout(() => submitBtn.classList.remove("is-error"), 450);
    }
  };

  const resetAdminLockUI = () => {
    errorBox?.classList.add("d-none");
    setAdminFieldGlow(userInput, "none");
    setAdminFieldGlow(passInput, "none");
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove("is-loading", "is-success", "is-error");
    }
  };

  const bindAdminGlow = (inputEl, minLen) => {
    if (!inputEl) return;
    inputEl.addEventListener("input", () => {
      errorBox?.classList.add("d-none");
      const val = String(inputEl.value || "").trim();
      if (!val) return setAdminFieldGlow(inputEl, "none");
      setAdminFieldGlow(inputEl, val.length >= minLen ? "valid" : "none");
    });
  };

  bindAdminGlow(userInput, 2);
  bindAdminGlow(passInput, 4);

  toggleBtn?.addEventListener("click", () => {
    if (!passInput) return;
    const isHidden = passInput.type === "password";
    passInput.type = isHidden ? "text" : "password";
    toggleBtn.innerHTML = isHidden
      ? '<i class="bi bi-eye-slash"></i>'
      : '<i class="bi bi-eye"></i>';
  });

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submitBtn?.disabled) return;
    errorBox?.classList.add("d-none");

    const user = (userInput?.value || "").trim();
    const pass = passInput?.value || "";

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.remove("is-error", "is-success");
      submitBtn.classList.add("is-loading");
    }

    _adminLoginInProgress = true;
    const res = await SVU_ADMIN_AUTH.login(user, pass);

    if (!res.ok) {
      _adminLoginInProgress = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading", "is-success");
      }
      if (errorBox) {
        errorBox.textContent = res.error;
        errorBox.classList.remove("d-none");
      }
      setAdminFieldGlow(userInput, "error");
      setAdminFieldGlow(passInput, "error");
      triggerAdminLockShake();
      svuVibrate([40, 30, 40]);
      playNotificationSound("error");
      return;
    }

    setAdminFieldGlow(userInput, "valid");
    setAdminFieldGlow(passInput, "valid");
    svuVibrate(35);

    if (submitBtn) {
      submitBtn.classList.remove("is-loading");
      submitBtn.classList.add("is-success");
    }
    playNotificationSound("success");
    setTimeout(() => {
      unlockAdminDashboard(true);
      resetAdminLockUI();
      _adminLoginInProgress = false;
    }, 450);
  });

  document.querySelectorAll(".admin-logout-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ok = await svuConfirm({
        title: "قفل لوحة التحكم",
        message: "هل تريد قفل لوحة التحكم وتسجيل الخروج الآن؟",
        confirmText: "نعم، قفل اللوحة",
        cancelText: "إلغاء",
        variant: "warning",
        icon: "bi-lock-fill",
      });
      if (!ok) return;
      await SVU_ADMIN_AUTH.logout();
      document.getElementById("adminDashboardApp").classList.add("d-none");
      document.getElementById("adminLockScreen").classList.remove("d-none");
      if (passInput) passInput.value = "";
      resetAdminLockUI();
      showToast("تم قفل لوحة التحكم بنجاح.", "info");
    });
  });
}

function unlockAdminDashboard(showWelcomeToast) {
  const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
  if (!admin) return;
  document.getElementById("adminLockScreen").classList.add("d-none");
  document.getElementById("adminDashboardApp").classList.remove("d-none");

  SVU_PUSH.requestPermission();
  applyAdminIdentityAndPermissions();
  ensureAdminGreetingAndLiveBar();
  switchAdminSection(getFirstAllowedSection());

  if (window.SVU_ADMIN_V3?.hub?.refreshAll) {
    window.SVU_ADMIN_V3.hub.refreshAll();
  }

  if (showWelcomeToast !== false) {
    const greet = getTimeGreeting(admin.name);
    showToast(greet.fullText, "success", "تم فتح لوحة التحكم");
  }
}

function applyAdminIdentityAndPermissions() {
  const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
  if (!admin) return;
  const isOwner = SVU_ADMIN_AUTH.isOwner(admin);
  const isFounder = SVU_ADMIN_AUTH.isFounder(admin);
  const roleInfo = SVU_ADMIN_AUTH.getRoleInfo(admin);

  document
    .querySelectorAll(".current-admin-name-label")
    .forEach((el) => (el.textContent = admin.name));
  setText(
    "currentAdminUsernameLabel",
    "@" + (admin.username || admin.email || "owner"),
  );

  document.querySelectorAll(".current-admin-role-badge").forEach((el) => {
    el.className = `badge rounded-pill current-admin-role-badge ${roleInfo.badgeClass}`;
    el.innerHTML = isFounder
      ? `<i class="bi bi-award-fill me-1"></i>${roleInfo.label}`
      : roleInfo.label;
  });

  toggleEl("topbarOwnerTeamItem", isOwner);
  toggleEl("founderBackupCard", isFounder);
  toggleEl("teamRoleSelectWrap", isFounder);
  toggleEl(
    "overviewRevenueCard",
    SVU_ADMIN_AUTH.hasPermission("viewRevenue", admin),
  );
  toggleEl(
    "overviewPaymentsBtnBox",
    SVU_ADMIN_AUTH.hasPermission("reviewPayments", admin),
  );
  toggleEl(
    "kpiStudentsCard",
    SVU_ADMIN_AUTH.hasPermission("viewStudents", admin),
  );
  toggleEl("topbarBusyModePill", Boolean(SVU_CONFIG.busyModeEnabled));

  toggleEl("adminCmdKBtn", SVU_FEATURES.isEnabled("adminCommandPalette"));
  toggleEl("btnOpenWeeklyReport", SVU_FEATURES.isEnabled("adminWeeklyReport"));
  toggleEl("ordersViewToggleGroup", SVU_FEATURES.isEnabled("adminKanban"));
  toggleEl(
    "adminAnalyticsSection",
    SVU_FEATURES.isEnabled("adminAnalytics") &&
      SVU_ADMIN_AUTH.hasPermission("viewRevenue", admin),
  );
  toggleEl(
    "adminCommissionsCard",
    SVU_FEATURES.isEnabled("adminCommissions") && isOwner,
  );

  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    const perm = btn.dataset.perm;
    btn.classList.toggle(
      "d-none",
      perm ? !SVU_ADMIN_AUTH.hasPermission(perm, admin) : false,
    );
  });

  const canExcel = SVU_ADMIN_AUTH.hasPermission("exportExcel", admin);
  document
    .querySelectorAll(".excel-export-btn")
    .forEach((btn) => btn.classList.toggle("d-none", !canExcel));
  updateAdminNotificationsBadges();
  syncAdminAvatarUI(admin);
}

function updateAdminNotificationsBadges() {
  const unread =
    typeof SVU_NOTIFICATIONS !== "undefined"
      ? SVU_NOTIFICATIONS.getAdminUnreadCount()
      : 0;
  document.querySelectorAll(".admin-notifs-badge").forEach((b) => {
    b.textContent = unread > 99 ? "99+" : String(unread);
    b.classList.toggle("d-none", unread === 0);
  });
  const animated = SVU_FEATURES.isEnabled("animatedIcons");
  document.querySelectorAll(".admin-bell-btn i").forEach((ic) => {
    ic.classList.toggle("svu-bell-ringing", unread > 0 && animated);
  });
}

function getFirstAllowedSection() {
  const order = [
    ["overview", "viewOverview"],
    ["v3-hub", "viewOverview"],
    ["notifications", "viewOverview"],
    ["orders", "viewOrders"],
    ["payments", "reviewPayments"],
    ["students", "viewStudents"],
    ["catalog", "manageCatalog"],
    ["master-control", "manageCatalog"],
    ["v2-content", "manageV2Content"],
    ["settings", "editPaymentSettings"],
    ["team", "manageTeam"],
  ];
  const found = order.find(([, perm]) => SVU_ADMIN_AUTH.hasPermission(perm));
  return found ? found[0] : "overview";
}

function getPermForSection(sectionName) {
  return (
    {
      overview: "viewOverview",
      "v3-hub": "viewOverview",
      notifications: "viewOverview",
      orders: "viewOrders",
      payments: "reviewPayments",
      students: "viewStudents",
      catalog: "manageCatalog",
      "master-control": "manageCatalog",
      "v2-content": "manageV2Content",
      settings: "editPaymentSettings",
      team: "manageTeam",
    }[sectionName] || "viewOverview"
  );
}

/* ---------------------------------------------------------
2. التنقل بين الأقسام + قوائم البحث المستقلة وفلتر رتب الولاء
   --------------------------------------------------------- */
function injectSearchByDropdown(inputEl, selectId, optionsHtml) {
  if (!inputEl) return null;
  let sel = document.getElementById(selectId);
  if (sel) return sel;
  sel = document.createElement("select");
  sel.id = selectId;
  sel.className = "form-select";
  sel.style.cssText = "max-width:155px;flex:0 0 auto;";
  sel.innerHTML = optionsHtml;
  if (inputEl.parentElement?.classList.contains("input-group")) {
    inputEl.parentElement.insertBefore(sel, inputEl);
  } else if (inputEl.parentElement) {
    const wrapper = document.createElement("div");
    wrapper.className = "input-group";
    inputEl.parentElement.insertBefore(wrapper, inputEl);
    wrapper.appendChild(sel);
    wrapper.appendChild(inputEl);
  }
  return sel;
}

function updateOrdersSearchPlaceholder() {
  const input = document.getElementById("ordersSearchInput");
  const sel = document.getElementById("ordersSearchBy");
  if (!input || !sel) return;
  const map = {
    id: "أدخل رقم الطلب بدقة (مثال: 2 أو #2)...",
    studentName: "ابحث باسم الطالب...",
    studentId: "ابحث بالرقم الجامعي...",
    course: "ابحث برمز أو اسم المادة...",
    phone: "ابحث برقم الواتساب...",
    paymentRef: "ابحث برقم الإشعار أو الحوالة...",
    all: "بحث شامل في الطلبات (رقم، طالب، عرض خاص، رمز متابعة)...",
  };
  input.placeholder = map[sel.value] || "ابحث في الطلبات...";
}

function updateStudentsSearchPlaceholder() {
  const input = document.getElementById("studentsSearchInput");
  const sel = document.getElementById("studentsSearchBy");
  if (!input || !sel) return;
  const map = {
    name: "ابحث باسم الطالب...",
    studentId: "ابحث بالرقم الجامعي...",
    phone: "ابحث برقم الواتساب...",
    email: "ابحث بالبريد الإلكتروني...",
    all: "بحث شامل في حسابات الطلاب...",
  };
  input.placeholder = map[sel.value] || "ابحث في حسابات الطلاب...";
}

function initNavigationEvents() {
  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      svuVibrate(15);
      switchAdminSection(btn.dataset.section);
      const offcanvasEl = document.getElementById("adminMobileSidebar");
      if (offcanvasEl) bootstrap.Offcanvas.getInstance(offcanvasEl)?.hide();
    });
  });

  document.getElementById("refreshAdminBtn")?.addEventListener("click", () => {
    svuVibrate(20);
    renderAllAdminViews();
    showToast("تم تحديث جميع البيانات بنجاح.", "info");
  });

  const ordersSearchInput = document.getElementById("ordersSearchInput");
  const ordersSearchBy = injectSearchByDropdown(
    ordersSearchInput,
    "ordersSearchBy",
    `<option value="id">رقم الطلب</option><option value="studentName">اسم الطالب</option><option value="studentId">الرقم الجامعي</option><option value="course">المادة</option><option value="phone">رقم الواتساب</option><option value="paymentRef">رقم الإشعار</option><option value="all">الكل</option>`,
  );
  updateOrdersSearchPlaceholder();

  ordersSearchBy?.addEventListener("change", () => {
    updateOrdersSearchPlaceholder();
    renderOrdersTable();
  });
  ordersSearchInput?.addEventListener("input", renderOrdersTable);
  document
    .getElementById("ordersStatusFilter")
    ?.addEventListener("change", renderOrdersTable);
  document
    .getElementById("ordersProgramFilter")
    ?.addEventListener("change", renderOrdersTable);
  document
    .getElementById("resetOrdersFilterBtn")
    ?.addEventListener("click", () => {
      if (ordersSearchInput) ordersSearchInput.value = "";
      if (ordersSearchBy) {
        ordersSearchBy.value = "id";
        updateOrdersSearchPlaceholder();
      }
      setVal("ordersStatusFilter", "all");
      setVal("ordersProgramFilter", "all");
      renderOrdersTable();
    });

  const studentsSearchInput = document.getElementById("studentsSearchInput");
  const studentsSearchBy = injectSearchByDropdown(
    studentsSearchInput,
    "studentsSearchBy",
    `<option value="name">اسم الطالب</option><option value="studentId">الرقم الجامعي</option><option value="phone">رقم الواتساب</option><option value="email">البريد الإلكتروني</option><option value="all">الكل</option>`,
  );
  updateStudentsSearchPlaceholder();

  studentsSearchBy?.addEventListener("change", () => {
    updateStudentsSearchPlaceholder();
    renderStudentsTable();
  });
  studentsSearchInput?.addEventListener("input", renderStudentsTable);
  document
    .getElementById("studentsProgramFilter")
    ?.addEventListener("change", renderStudentsTable);
  document
    .getElementById("studentsRankFilter")
    ?.addEventListener("change", renderStudentsTable);
}

function switchAdminSection(sectionName) {
  if (!SVU_ADMIN_AUTH.hasPermission(getPermForSection(sectionName))) {
    showToast("ليس لديك صلاحية للوصول إلى هذا القسم.", "warning");
    return;
  }
  currentActiveSection = sectionName;
  document
    .querySelectorAll(".admin-section")
    .forEach((sec) => sec.classList.add("d-none"));
  document.getElementById("section-" + sectionName)?.classList.remove("d-none");
  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionName);
  });

  if (sectionName === "settings") loadPaymentSettingsIntoForm();
  else if (sectionName === "catalog") renderCatalogSection();
  else if (sectionName === "team") renderTeamSection();
  else if (sectionName === "notifications") renderNotificationsSection();
  else if (sectionName === "v3-hub") window.SVU_ADMIN_V3?.hub?.refreshAll();
  else renderAllAdminViews();

  if (
    window.SVU_ADMIN_PRO &&
    typeof window.SVU_ADMIN_PRO.onSectionSwitch === "function"
  ) {
    window.SVU_ADMIN_PRO.onSectionSwitch(sectionName);
  }
}

function populateProgramFilters() {
  ["ordersProgramFilter", "studentsProgramFilter"].forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value || "all";
    sel.innerHTML =
      '<option value="all">جميع الفروع الدراسية</option>' +
      Object.entries(SVU_PROGRAMS)
        .map(
          ([k, p]) =>
            `<option value="${escapeHtml(k)}">${escapeHtml(p.name)}</option>`,
        )
        .join("");
    sel.value = prev;
  });
}

function renderAllAdminViews() {
  if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
  applyAdminIdentityAndPermissions();
  ensureAdminGreetingAndLiveBar();
  populateProgramFilters();
  renderOverviewSection();
  renderOrdersTable();
  renderPaymentsSection();
  renderStudentsTable();
  renderNotificationsSection();
  if (SVU_ADMIN_AUTH.hasPermission("manageCatalog")) renderCatalogSection();
  if (SVU_ADMIN_AUTH.isOwner()) renderTeamSection();

  if (
    window.SVU_ADMIN_PRO &&
    typeof window.SVU_ADMIN_PRO.renderAll === "function"
  ) {
    window.SVU_ADMIN_PRO.renderAll();
  }
  if (window.SVU_ADMIN_V3?.hub?.refreshAll) {
    window.SVU_ADMIN_V3.hub.refreshAll();
  }
}

/* ---------------------------------------------------------
3. النظرة العامة + الإيرادات المحصّلة فعلياً + الأرقام المتدحرجة
   --------------------------------------------------------- */
function getLocalDateIso(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function ensureIndependentRevenueDateFilter() {
  const revCard = document.getElementById("overviewRevenueCard");
  if (!revCard || document.getElementById("svuIndependentRevenueFilter"))
    return;

  const box = document.createElement("div");
  box.id = "svuIndependentRevenueFilter";
  box.className = "svu-revenue-filter-box mt-3";
  box.innerHTML = `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
      <div class="fw-bold small text-success"><i class="bi bi-calendar-range me-1"></i> فلترة الإيرادات المحصّلة حسب الفترة الزمنية</div>
      <div class="btn-group btn-group-sm" role="group">
        <button type="button" id="revPresetTodayBtn" class="btn btn-outline-success">اليوم</button>
        <button type="button" id="revPresetMonthBtn" class="btn btn-outline-success">هذا الشهر</button>
        <button type="button" id="revPresetAllBtn" class="btn btn-outline-secondary">الكل</button>
      </div>
    </div>
    <div class="row g-2 align-items-end">
      <div class="col-sm-4"><label for="revDateFromInput" class="form-label small text-muted mb-1">من تاريخ</label><input type="date" id="revDateFromInput" class="form-control form-control-sm" /></div>
      <div class="col-sm-4"><label for="revDateToInput" class="form-label small text-muted mb-1">إلى تاريخ</label><input type="date" id="revDateToInput" class="form-control form-control-sm" /></div>
      <div class="col-sm-4">
        <div class="bg-white border rounded-3 px-3 py-2 text-center">
          <div id="revFilteredLabel" class="text-muted" style="font-size:0.72rem;">المحصّل فعلياً (كل الفترات)</div>
          <div id="revFilteredAmount" class="fw-bold text-success fs-6">0</div>
          <div id="revFilteredMeta" class="text-muted" style="font-size:0.7rem;">0 طلب محصّل</div>
        </div>
      </div>
    </div>`;

  (revCard.querySelector(".card-body") || revCard).appendChild(box);
  const fromInput = document.getElementById("revDateFromInput");
  const toInput = document.getElementById("revDateToInput");
  const applyRange = (f, t) => {
    revenueFilterFrom = f || "";
    revenueFilterTo = t || "";
    fromInput.value = revenueFilterFrom;
    toInput.value = revenueFilterTo;
    renderFilteredRevenueStats();
  };

  fromInput.addEventListener("change", () =>
    applyRange(fromInput.value, toInput.value),
  );
  toInput.addEventListener("change", () =>
    applyRange(fromInput.value, toInput.value),
  );
  document.getElementById("revPresetTodayBtn").addEventListener("click", () => {
    const today = getLocalDateIso(new Date());
    applyRange(today, today);
  });
  document.getElementById("revPresetMonthBtn").addEventListener("click", () => {
    const now = new Date();
    applyRange(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`,
      getLocalDateIso(now),
    );
  });
  document
    .getElementById("revPresetAllBtn")
    .addEventListener("click", () => applyRange("", ""));
}

function renderFilteredRevenueStats() {
  const amountEl = document.getElementById("revFilteredAmount");
  const metaEl = document.getElementById("revFilteredMeta");
  const labelEl = document.getElementById("revFilteredLabel");
  if (!amountEl || !metaEl || !labelEl) return;

  const inRange = SVU_ADMIN_AUTH.getVisibleOrders().filter((o) => {
    if (o.status === "cancelled") return false;
    const d = getLocalDateIso(o.createdAt);
    if (!d) return false;
    if (revenueFilterFrom && d < revenueFilterFrom) return false;
    if (revenueFilterTo && d > revenueFilterTo) return false;
    return true;
  });

  let collected = 0;
  let remaining = 0;
  let paidCount = 0;
  inRange.forEach((o) => {
    const fin = getOrderFinancials(o);
    if (fin.paidAmount > 0) {
      collected += fin.paidAmount;
      paidCount += 1;
    }
    if (
      ["paid", "progress", "done"].includes(o.status) &&
      fin.remainingAmount > 0
    ) {
      remaining += fin.remainingAmount;
    }
  });

  amountEl.textContent = formatPrice(collected);
  metaEl.textContent =
    remaining > 0
      ? `${paidCount} طلب محصّل • متبقي: ${formatPrice(remaining)}`
      : `${paidCount} طلب محصّل ومؤكد`;

  if (revenueFilterFrom && revenueFilterTo) {
    labelEl.textContent =
      revenueFilterFrom === revenueFilterTo
        ? `المحصّل يوم ${revenueFilterFrom}`
        : `من ${revenueFilterFrom} إلى ${revenueFilterTo}`;
  } else if (revenueFilterFrom) {
    labelEl.textContent = `المحصّل من ${revenueFilterFrom} حتى اليوم`;
  } else if (revenueFilterTo) {
    labelEl.textContent = `المحصّل حتى ${revenueFilterTo}`;
  } else {
    labelEl.textContent = "المحصّل فعلياً (كل الفترات)";
  }
}

function setKpiNumber(elId, val) {
  if (
    window.SVU_EFFECTS &&
    typeof window.SVU_EFFECTS.animateCounter === "function"
  ) {
    window.SVU_EFFECTS.animateCounter(elId, Number(val || 0), {
      duration: 750,
    });
  } else {
    setText(elId, Number(val || 0));
  }
}

function renderOverviewSection() {
  const orders = SVU_ADMIN_AUTH.getVisibleOrders();
  const students = SVU_AUTH.getStudents();
  const todayStr = getLocalDateIso(new Date());
  const isAssignedOnly = SVU_ADMIN_AUTH.getOrdersScope() === "assigned";

  renderAdminAppStatsStrip();
  setText(
    "overviewScopeHint",
    isAssignedOnly
      ? "تعرض هذه الإحصائيات الطلبات المخصّصة لحسابك فقط"
      : "نظرة سريعة على جميع طلبات المنصة والمواعيد العاجلة",
  );

  const pendingFirstCount = orders.filter((o) => o.status === "pending").length;
  const pendingSecondCount = orders.filter(
    (o) => getOrderFinancials(o).hasPendingSecondPayment,
  ).length;
  const groupPendingCount =
    typeof SVU_V2_MANAGER !== "undefined"
      ? (SVU_V2_MANAGER.getCommunity().groupOrders || []).filter(
          (g) => g.status === "collecting",
        ).length
      : 0;
  const totalPendingBadge =
    pendingFirstCount + pendingSecondCount + groupPendingCount;

  let collectedRevenue = 0;
  let remainingDues = 0;
  let partialOrdersCount = 0;
  orders.forEach((o) => {
    if (o.status === "cancelled") return;
    const fin = getOrderFinancials(o);
    collectedRevenue += fin.paidAmount;
    if (
      ["paid", "progress", "done"].includes(o.status) &&
      fin.remainingAmount > 0
    ) {
      remainingDues += fin.remainingAmount;
      partialOrdersCount += 1;
    }
  });

  setKpiNumber(
    "kpiToday",
    orders.filter((o) => getLocalDateIso(o.createdAt) === todayStr).length,
  );
  setKpiNumber("kpiPending", pendingFirstCount);
  setKpiNumber(
    "kpiProgress",
    orders.filter((o) => o.status === "paid" || o.status === "progress").length,
  );
  setKpiNumber("kpiDone", orders.filter((o) => o.status === "done").length);
  setKpiNumber(
    "kpiCancelled",
    orders.filter((o) => o.status === "cancelled").length,
  );
  setKpiNumber("kpiStudents", students.length);

  const zeroBanner = document.getElementById("adminZeroPendingBanner");
  if (zeroBanner) {
    const showZero =
      SVU_FEATURES.isEnabled("adminZeroPendingCelebration") &&
      orders.length > 0 &&
      pendingFirstCount === 0 &&
      pendingSecondCount === 0;
    zeroBanner.classList.toggle("d-none", !showZero);
    zeroBanner.classList.toggle("d-flex", showZero);
  }

  const revEl = document.getElementById("kpiRevenue");
  if (revEl) {
    const usdPart =
      SVU_CONFIG.exchangeRateEnabled && collectedRevenue > 0
        ? ` <span class="fs-5 text-light opacity-75" dir="ltr">(≈ ${formatUsdPrice(convertSypToUsd(collectedRevenue))})</span>`
        : "";
    revEl.innerHTML = `${escapeHtml(formatPrice(collectedRevenue))}${usdPart}`;
  }

  const duesEl = document.getElementById("kpiRemainingDuesLine");
  if (duesEl) {
    duesEl.innerHTML =
      remainingDues > 0
        ? `<i class="bi bi-hourglass-split text-warning me-1"></i> مستحقات متبقية عند الطلاب: <strong class="text-warning">${escapeHtml(formatPrice(remainingDues))}</strong> (${partialOrdersCount} طلب بنظام العربون)`
        : `<i class="bi bi-check-circle-fill text-success me-1"></i> لا توجد مستحقات متبقية معلّقة عند الطلاب حالياً.`;
  }

  if (SVU_ADMIN_AUTH.hasPermission("viewRevenue")) {
    ensureIndependentRevenueDateFilter();
    renderFilteredRevenueStats();
  }

  document.querySelectorAll(".pending-payments-badge").forEach((b) => {
    b.textContent = totalPendingBadge;
    b.classList.toggle("d-none", totalPendingBadge === 0);
  });

  const urgentBody = document.getElementById("urgentDeadlinesBody");
  if (!urgentBody) return;
  const activeOrders = orders
    .filter((o) => o.status !== "done" && o.status !== "cancelled")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 5);

  urgentBody.innerHTML =
    activeOrders.length === 0
      ? '<tr><td colspan="6" class="text-center py-4 text-muted">لا توجد طلبات نشطة حالياً.</td></tr>'
      : activeOrders
          .map((o) => {
            const st = SVU_STATUSES[o.status] || SVU_STATUSES.pending;
            const srvName = getOrderServiceDisplayName(o);
            const dupMatches = getOrderDuplicateMatches(o);
            const manualMini =
              o.isManualOrder || o.guestToken
                ? ' <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill" style="font-size:0.65rem;">يدوي</span>'
                : "";
            const dupMini =
              dupMatches.length > 0
                ? ` <span class="badge bg-danger rounded-pill" style="font-size:0.65rem;cursor:pointer;" title="تطابق إشعار مع الطلب ${escapeHtml(dupMatches[0].order.id)}" onclick="window.SVU_ADMIN_V3 && SVU_ADMIN_V3.fraudGuard.openModal()"><i class="bi bi-shield-exclamation me-1"></i>مكرّر!</span>`
                : "";
            return `
              <tr class="${lastAddedOrderIds[o.id] ? "svu-incoming-glow" : ""}">
                <td>
                  <span class="badge bg-primary svu-copy-id-btn" title="اضغط للنسخ" onclick="svuCopyText('${escapeJs(o.id)}', 'تم نسخ رقم الطلب ${escapeJs(o.id)}')">${escapeHtml(o.id)}</span>${manualMini}${dupMini}
                </td>
                <td><div class="fw-bold">${escapeHtml(o.studentName)}</div><small class="text-muted">${escapeHtml(o.studentId || "خارج التطبيق")}</small></td>
                <td><div class="fw-semibold">${escapeHtml(o.courseCode)}</div><small class="text-muted">${escapeHtml(srvName)}</small></td>
                <td>${buildDeadlineHtml(o.deadline, o.status)}</td>
                <td><span class="badge ${st.badgeClass} rounded-pill px-3 py-2">${st.label}</span></td>
                <td><button type="button" class="btn btn-sm btn-outline-primary" onclick="openOrderDetailsModal('${escapeJs(o.id)}')"><i class="bi bi-eye"></i> فتح</button></td>
              </tr>`;
          })
          .join("");
}

/* === نهاية الجزء 1 من 3 لملف admin.js === */
/* =========================================================
   الجزء 2 من 3 (v3.0): مركز الإشعارات + جدول الطلبات المطور
   (شارات يدوي/عرض خاص/جودة + كاشف تكرار الإشعار + رابط المتابعة) +
   مراجعة الدفع + حسابات الطلاب والمحفظة + مراسلة الإيميل
   ========================================================= */

/* ---------------------------------------------------------
   مركز الإشعارات الدائم + الإرسال الجماعي للطلاب
   --------------------------------------------------------- */
function initNotificationsHandlers() {
  document
    .getElementById("adminNotifsCategoryFilter")
    ?.addEventListener("change", renderNotificationsSection);
  document
    .getElementById("adminMarkAllNotifsReadBtn")
    ?.addEventListener("click", async () => {
      await SVU_NOTIFICATIONS.markAllAdminRead();
      showToast("تم تحديد جميع الإشعارات كمقروءة.", "info");
      renderNotificationsSection();
    });
  document
    .getElementById("adminDeleteReadNotifsBtn")
    ?.addEventListener("click", async () => {
      const cnt = SVU_NOTIFICATIONS.getAdminLogs().filter((n) => n.read).length;
      if (cnt === 0) return showToast("لا توجد إشعارات مقروءة لحذفها.", "info");
      const ok = await svuConfirm({
        title: "حذف الإشعارات المقروءة",
        message: `سيتم حذف ${cnt} إشعار مقروء نهائياً (غير المقروءة تبقى محفوظة). متابعة؟`,
        confirmText: "نعم، احذف المقروءة",
        cancelText: "إلغاء",
        variant: "danger",
      });
      if (!ok) return;
      await SVU_NOTIFICATIONS.deleteReadAdminLogs();
      showToast("تم حذف الإشعارات المقروءة بنجاح.", "warning");
      renderNotificationsSection();
    });

  const bcTargetType = document.getElementById("bcTargetType");
  const syncBcTarget = () => {
    const v = bcTargetType?.value || "all";
    toggleEl("bcTargetProgramWrap", v === "program");
    toggleEl("bcTargetStudentWrap", v === "student");
  };
  bcTargetType?.addEventListener("change", syncBcTarget);
  syncBcTarget();

  document
    .getElementById("adminBroadcastForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const targetType = bcTargetType?.value || "all";
      const targetValue =
        targetType === "program"
          ? document.getElementById("bcTargetProgram")?.value || ""
          : targetType === "student"
            ? document.getElementById("bcTargetStudent")?.value || ""
            : "";
      if (targetType !== "all" && !targetValue) {
        return showToast("يرجى اختيار الفئة أو الطالب المستهدف.", "warning");
      }

      const category =
        document.getElementById("bcCategory")?.value || "announcement";
      const title = document.getElementById("bcTitle")?.value.trim();
      const message = document.getElementById("bcMessage")?.value.trim();
      if (!title || !message) {
        return showToast("يرجى كتابة عنوان ونص الإشعار.", "warning");
      }

      const btn = document.getElementById("bcSubmitBtn");
      const oldHtml = btn ? btn.innerHTML : "";
      if (btn) {
        btn.disabled = true;
        btn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-1"></span> جاري الإرسال...';
      }
      try {
        await SVU_NOTIFICATIONS.sendToStudents({
          targetType,
          targetValue,
          category,
          title,
          message,
          url: category === "update" ? "download.html" : "index.html",
        });
        document.getElementById("adminBroadcastForm").reset();
        syncBcTarget();
        svuVibrate(30);
        playNotificationSound("success");
        showToast("تم إرسال الإشعار الداخلي للطلاب وحفظه بنجاح!", "success");
        renderNotificationsSection();
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = oldHtml;
        }
      }
    });
}

function getNotifCategoryMeta(cat) {
  return (
    {
      student_update: {
        label: "تعديل بيانات طالب",
        icon: "bi-person-gear",
        cls: "bg-warning bg-opacity-25 text-dark",
      },
      student_register: {
        label: "طالب جديد",
        icon: "bi-person-plus-fill",
        cls: "bg-success bg-opacity-10 text-success",
      },
      order_created: {
        label: "طلب جديد",
        icon: "bi-bag-plus-fill",
        cls: "bg-primary bg-opacity-10 text-primary",
      },
      manual_order: {
        label: "طلب يدوي / واتساب",
        icon: "bi-whatsapp",
        cls: "bg-success text-white",
      },
      order_edited: {
        label: "تعديل طلب",
        icon: "bi-pencil-square",
        cls: "bg-info bg-opacity-10 text-info",
      },
      order_chat: {
        label: "رسالة / استفسار",
        icon: "bi-chat-dots-fill",
        cls: "bg-primary text-white",
      },
      group_order: {
        label: "طلب شلّة",
        icon: "bi-people-fill",
        cls: "bg-warning text-dark",
      },
      consultation: {
        label: "حجز استشارة",
        icon: "bi-headset",
        cls: "bg-success bg-opacity-10 text-success",
      },
      referral_reward: {
        label: "مكافأة دعوة",
        icon: "bi-gift-fill",
        cls: "bg-warning bg-opacity-25 text-dark",
      },
      second_payment: {
        label: "دفعة ثانية (متبقي)",
        icon: "bi-cash-coin",
        cls: "bg-success text-white",
      },
      order_cancelled: {
        label: "إلغاء طلب",
        icon: "bi-x-octagon-fill",
        cls: "bg-danger bg-opacity-10 text-danger",
      },
      order_rated: {
        label: "تقييم طالب",
        icon: "bi-star-fill",
        cls: "bg-warning text-dark",
      },
      password_reset: {
        label: "استعادة كلمة مرور",
        icon: "bi-key-fill",
        cls: "bg-info bg-opacity-10 text-info",
      },
    }[cat] || {
      label: "إشعار عام",
      icon: "bi-bell-fill",
      cls: "bg-secondary bg-opacity-10 text-secondary",
    }
  );
}

function renderNotificationsSection() {
  updateAdminNotificationsBadges();
  const logs = SVU_NOTIFICATIONS.getAdminLogs();
  setText("adminNotifsCountBadge", `${logs.length} إشعار محفوظ`);

  const progSel = document.getElementById("bcTargetProgram");
  if (progSel) {
    const prevP = progSel.value;
    progSel.innerHTML = Object.entries(SVU_PROGRAMS)
      .map(
        ([k, p]) =>
          `<option value="${escapeHtml(k)}">${escapeHtml(p.name)}</option>`,
      )
      .join("");
    if (prevP && SVU_PROGRAMS[prevP]) progSel.value = prevP;
  }

  const stuSel = document.getElementById("bcTargetStudent");
  if (stuSel) {
    const prevS = stuSel.value;
    stuSel.innerHTML = SVU_AUTH.getStudents()
      .map(
        (s) =>
          `<option value="${escapeHtml(s.id)}">${escapeHtml(s.fullName)} (${escapeHtml(s.studentId)})</option>`,
      )
      .join("");
    if (prevS) stuSel.value = prevS;
  }

  const listEl = document.getElementById("adminNotifsList");
  if (listEl) {
    const filterCat =
      document.getElementById("adminNotifsCategoryFilter")?.value || "all";
    const filtered =
      filterCat === "all" ? logs : logs.filter((n) => n.category === filterCat);

    listEl.innerHTML =
      filtered.length === 0
        ? `<div class="admin-card p-5 text-center text-muted"><i class="bi bi-bell-slash display-5 opacity-25 d-block mb-2"></i>لا توجد إشعارات محفوظة ضمن هذا التصنيف حالياً.</div>`
        : filtered
            .map((n) => {
              const meta = getNotifCategoryMeta(n.category);
              const changesHtml =
                Array.isArray(n.changes) && n.changes.length > 0
                  ? `<div class="mt-2 p-2 px-3 bg-light rounded-3 border small">${n.changes
                      .map(
                        (c) =>
                          `<div class="d-flex flex-wrap align-items-center gap-1 py-1 border-bottom border-light"><span class="fw-bold text-primary">${escapeHtml(c.field)}:</span><span class="text-muted text-decoration-line-through">${escapeHtml(c.from)}</span><i class="bi bi-arrow-left-short text-warning fs-6"></i><span class="fw-bold text-success">${escapeHtml(c.to)}</span></div>`,
                      )
                      .join("")}</div>`
                  : "";

              return `
                <div class="notif-log-card p-3 ${n.read ? "" : "is-unread"}">
                  <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <div class="flex-grow-1">
                      <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <span class="badge ${meta.cls} rounded-pill px-2 py-1"><i class="bi ${meta.icon} me-1"></i>${meta.label}</span>
                        ${!n.read ? '<span class="badge bg-danger rounded-pill" style="font-size:0.66rem;">جديد</span>' : ""}
                        <span class="text-muted" style="font-size:0.75rem;"><i class="bi bi-clock me-1"></i>${formatArabicDateTime(n.createdAt)}</span>
                      </div>
                      <div class="fw-bold">${escapeHtml(n.title)}</div>
                      <div class="small text-muted">${escapeHtml(n.message)}</div>
                      ${changesHtml}
                    </div>
                    <div class="d-flex flex-wrap gap-1 flex-shrink-0">
                      ${n.orderId ? `<button type="button" class="btn btn-sm btn-outline-primary" onclick="openNotifOrder('${escapeJs(n.id)}', '${escapeJs(n.orderId)}')"><i class="bi bi-eye me-1"></i>الطلب ${escapeHtml(n.orderId)}</button>` : ""}
                      ${n.studentAccountId ? `<button type="button" class="btn btn-sm btn-outline-info" onclick="openNotifStudent('${escapeJs(n.id)}', '${escapeJs(n.studentAccountId)}')"><i class="bi bi-person-vcard me-1"></i>الطالب</button>` : ""}
                      ${!n.read ? `<button type="button" class="btn btn-sm btn-outline-success" title="تحديد كمقروء" onclick="adminMarkNotifRead('${escapeJs(n.id)}')"><i class="bi bi-check2"></i></button>` : ""}
                      <button type="button" class="btn btn-sm btn-outline-danger" title="حذف الإشعار" onclick="adminDeleteNotif('${escapeJs(n.id)}')"><i class="bi bi-trash"></i></button>
                    </div>
                  </div>
                </div>`;
            })
            .join("");
  }

  const bcBody = document.getElementById("adminBroadcastHistoryBody");
  if (bcBody) {
    const sent = SVU_NOTIFICATIONS.getAllStudentNotifications();
    setText("bcSentCountBadge", `${sent.length} إشعار`);
    bcBody.innerHTML =
      sent.length === 0
        ? '<tr><td colspan="4" class="text-center py-4 text-muted">لم يتم إرسال أي إشعارات للطلاب بعد.</td></tr>'
        : sent
            .slice(0, 60)
            .map((s) => {
              let targetLbl = "جميع الطلاب";
              if (s.targetType === "program") {
                targetLbl =
                  "فرع: " +
                  (SVU_PROGRAMS[s.targetValue]?.name || s.targetValue);
              } else if (s.targetType === "student") {
                const stu = SVU_AUTH.getStudents().find(
                  (x) => x.id === s.targetValue,
                );
                targetLbl = stu ? `طالب: ${stu.fullName}` : "طالب محدد";
              }
              return `
                <tr>
                  <td><div class="fw-bold small">${escapeHtml(s.title)}</div><div class="text-muted small">${escapeHtml(s.message)}</div></td>
                  <td><span class="badge bg-light text-dark border">${escapeHtml(targetLbl)}</span></td>
                  <td class="small text-muted text-nowrap">${formatArabicDateTime(s.createdAt)}</td>
                  <td><button type="button" class="btn btn-sm btn-outline-danger" onclick="adminDeleteStudentBroadcast('${escapeJs(s.id)}')"><i class="bi bi-trash"></i></button></td>
                </tr>`;
            })
            .join("");
  }
}

async function openNotifOrder(notifId, orderId) {
  await SVU_NOTIFICATIONS.markAdminRead(notifId);
  openOrderDetailsModal(orderId);
}
async function openNotifStudent(notifId, studentAccountId) {
  await SVU_NOTIFICATIONS.markAdminRead(notifId);
  openStudentProfileAdminModal(studentAccountId);
}
async function adminMarkNotifRead(notifId) {
  await SVU_NOTIFICATIONS.markAdminRead(notifId);
  renderNotificationsSection();
}
async function adminDeleteNotif(notifId) {
  const ok = await svuConfirm({
    title: "حذف الإشعار",
    message: "هل تريد حذف هذا الإشعار نهائياً من السجل؟",
    confirmText: "نعم، حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;
  await SVU_NOTIFICATIONS.deleteAdminLog(notifId);
  renderNotificationsSection();
}
async function adminDeleteStudentBroadcast(notifId) {
  const ok = await svuConfirm({
    title: "حذف إشعار مرسل للطلاب",
    message: "سيتم حذف هذا الإشعار من جرس الطلاب أيضاً. متابعة؟",
    confirmText: "نعم، حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;
  await SVU_NOTIFICATIONS.deleteStudentBroadcast(notifId);
  renderNotificationsSection();
}

/* ---------------------------------------------------------
4. جدول الطلبات الواردة + شارات v3.0 (يدوي / مكرّر / عرض خاص / جودة)
   + رابط المتابعة المباشر + الإسناد + الإيميل + الكانبان
   --------------------------------------------------------- */
function getStudentEmailForOrder(order) {
  if (!order) return "";
  if (order.email && String(order.email).trim()) {
    return String(order.email).trim();
  }
  const matched = SVU_AUTH.getStudents().find(
    (s) =>
      (order.studentAccountId && s.id === order.studentAccountId) ||
      (order.studentId &&
        String(s.studentId || "")
          .trim()
          .toLowerCase() ===
          String(order.studentId || "")
            .trim()
            .toLowerCase()),
  );
  return matched && matched.email ? String(matched.email).trim() : "";
}

function buildReadyReminderWhatsAppUrl(order) {
  const srvName = getOrderServiceDisplayName(order);
  const fin = getOrderFinancials(order);
  const guestUrl =
    order.guestToken && window.SVU_ADMIN_V3?.manualOrder?.getTrackLinkForOrder
      ? window.SVU_ADMIN_V3.manualOrder.getTrackLinkForOrder(order)
      : "";

  const lines = [
    `مرحباً ${order.studentName}،`,
    `نود إعلامك بأن خدمتك في الطلب رقم (${order.id}) لمادة (${order.courseCode} - ${srvName}) قد أصبحت جاهزة للاستلام الآن عبر منصة ${SVU_CONFIG.brandName}.`,
    fin.isDownloadLocked
      ? `يرجى سداد المبلغ المتبقي (${formatPrice(fin.remainingAmount)}) لتسليمك الحل النهائي مباشرة.`
      : guestUrl
        ? `يمكنك متابعة حالة طلبك وتقييم الخدمة مباشرة عبر هذا الرابط:\n${guestUrl}`
        : 'يمكنك الدخول إلى قسم "متابعة طلباتي" داخل التطبيق لتحميل الحل النهائي مباشرة.',
    "مع تمنياتنا لك بالتوفيق والنجاح!",
  ];
  return `https://wa.me/${formatWhatsAppPhone(order.phone)}?text=${encodeURIComponent(lines.join("\n"))}`;
}

function sendReadyServiceReminder(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;
  svuVibrate(25);
  window.open(buildReadyReminderWhatsAppUrl(order), "_blank");
  SVU_DB.updateOrder(
    orderId,
    { lastReminderSentAt: new Date().toISOString() },
    `إرسال رسالة تذكير للطالب بجاهزية الخدمة (${order.id})`,
  );
  showToast(
    `تم فتح رسالة تذكير بجاهزية الطلب ${order.id} عبر واتساب.`,
    "success",
  );
}

async function sendOrderReadyEmailNotice(order, studentEmail, fileName) {
  if (!order || !studentEmail) return;
  const srvName = getOrderServiceDisplayName(order);
  try {
    const response = await fetch(SVU_ADMIN_EMAIL_SCRIPT_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        type: "order_ready",
        email: studentEmail,
        name: order.studentName || "طالبنا العزيز",
        orderId: order.id,
        courseCode: order.courseCode || "",
        serviceName: srvName,
        fileName: fileName || order.solutionFileName || "ملف الحل النهائي",
        dashboardUrl: getPublicPlatformUrl("student-dashboard.html"),
      }),
    });
    if (!response.ok) throw new Error("HTTP error");
    const result = await response.json();
    if (!result || result.status !== "success") {
      throw new Error(result?.message || "Email error");
    }
    SVU_DB.updateOrder(
      order.id,
      { lastEmailSentAt: new Date().toISOString() },
      `إرسال إشعار بريد إلكتروني تلقائي للطالب بجهوزية الحل (${studentEmail})`,
    );
    showToast(
      `تم إرسال إشعار جهوزية الحل إلى بريد الطالب (${studentEmail}) بنجاح!`,
      "info",
    );
  } catch (err) {
    console.error("Order ready auto-email failed:", err);
    showToast(
      "تم حفظ الحل بنجاح، لكن تعذر إرسال إشعار البريد الإلكتروني.",
      "warning",
    );
  }
}

function getFilteredOrdersList() {
  const allOrders = SVU_ADMIN_AUTH.getVisibleOrders();
  const rawQuery = (
    document.getElementById("ordersSearchInput")?.value || ""
  ).trim();
  const searchMode = document.getElementById("ordersSearchBy")?.value || "id";
  const statusFilter =
    document.getElementById("ordersStatusFilter")?.value || "all";
  const programFilter =
    document.getElementById("ordersProgramFilter")?.value || "all";

  return allOrders
    .filter(
      (o) =>
        (statusFilter === "all" || o.status === statusFilter) &&
        (programFilter === "all" || o.program === programFilter) &&
        (!rawQuery || matchesAdminOrderSearch(o, rawQuery, searchMode)),
    )
    .sort((a, b) => {
      const w = (st) => (st === "done" ? 2 : st === "cancelled" ? 3 : 1);
      const diff = w(a.status) - w(b.status);
      return diff !== 0 ? diff : new Date(a.deadline) - new Date(b.deadline);
    });
}
window.getFilteredOrdersList = getFilteredOrdersList;

function renderOrdersTable() {
  const isAssignedOnly = SVU_ADMIN_AUTH.getOrdersScope() === "assigned";
  const canWork = SVU_ADMIN_AUTH.hasPermission("manageOrderWork");
  const canAssign = SVU_ADMIN_AUTH.hasPermission("assignOrders");
  const canDelete = SVU_ADMIN_AUTH.hasPermission("deleteOrders");
  const activeAdmins = SVU_ADMIN_AUTH.getActiveAdmins();

  setText(
    "ordersScopeHint",
    isAssignedOnly
      ? "تظهر هنا الطلبات المخصّصة لحسابك فقط، مرتبة حسب الأقرب موعداً للتسليم"
      : "مرتبة تلقائياً حسب الأقرب موعداً للتسليم (Urgent Deadlines أولاً)",
  );

  const filtered = getFilteredOrdersList();
  setText("ordersCountLabel", `${filtered.length} طلب`);

  if (
    window.SVU_ADMIN_PRO &&
    typeof window.SVU_ADMIN_PRO.renderKanbanBoard === "function"
  ) {
    window.SVU_ADMIN_PRO.renderKanbanBoard(filtered);
  }

  const tbody = document.getElementById("ordersTableBody");
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="8" class="text-center py-5 text-muted">لا توجد طلبات مطابقة للعرض حالياً.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map((o) => {
      const progName = SVU_PROGRAMS[o.program]?.name || o.program;
      const srvName = getOrderServiceDisplayName(o);
      const st = SVU_STATUSES[o.status] || SVU_STATUSES.pending;
      const fin = getOrderFinancials(o);
      const dupMatches = getOrderDuplicateMatches(o);
      const waPhone = formatWhatsAppPhone(o.phone);
      const studentEmail = getStudentEmailForOrder(o);
      const waMsg = encodeURIComponent(
        `مرحباً ${o.studentName}، معك إدارة منصة ${SVU_CONFIG.brandName} بخصوص طلبك رقم ${o.id} (${o.courseCode}).`,
      );

      const assignCellHtml = canAssign
        ? `<select class="form-select form-select-sm" style="min-width:135px" onchange="quickAssignOrder('${escapeJs(o.id)}', this.value)">
            <option value="">— غير مسنَد —</option>
            ${activeAdmins.map((adm) => `<option value="${escapeHtml(adm.id)}" ${o.assignedAdminId === adm.id ? "selected" : ""}>${escapeHtml(adm.name)}</option>`).join("")}
          </select>`
        : o.assignedAdminName
          ? `<span class="badge bg-light text-dark border"><i class="bi bi-person-check me-1"></i>${escapeHtml(o.assignedAdminName)}</span>`
          : '<span class="text-muted small">—</span>';

      const statusCellHtml = canWork
        ? `<select class="form-select form-select-sm fw-semibold" style="min-width:140px" onchange="quickChangeOrderStatus('${escapeJs(o.id)}', this.value)">
            <option value="pending" ${o.status === "pending" ? "selected" : ""}>قيد المراجعة</option>
            <option value="paid" ${o.status === "paid" ? "selected" : ""}>تم تأكيد الدفع</option>
            <option value="progress" ${o.status === "progress" ? "selected" : ""}>قيد الإنجاز</option>
            <option value="done" ${o.status === "done" ? "selected" : ""}>جاهز للاستلام</option>
            <option value="cancelled" ${o.status === "cancelled" ? "selected" : ""}>ملغي من الطالب</option>
          </select>`
        : `<span class="badge ${st.badgeClass} rounded-pill px-3 py-2">${st.label}</span>`;

      // شارات v3.0: الطلب اليدوي + العرض الخاص + تنبيه الإشعار المكرّر + الجودة
      const manualBadge =
        o.isManualOrder || o.guestToken
          ? `<div class="mt-1"><span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill" style="font-size:0.68rem;"><i class="bi bi-whatsapp me-1"></i>يدوي</span></div>`
          : "";
      const quoteBadge = o.quoteId
        ? `<div class="mt-1"><span class="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 rounded-pill" style="font-size:0.66rem;"><i class="bi bi-link-45deg me-1"></i>عرض خاص</span></div>`
        : "";
      const dupBadge =
        dupMatches.length > 0
          ? `<div class="mt-1"><button type="button" class="btn btn-danger btn-sm py-0 px-2 rounded-pill fw-bold" style="font-size:0.66rem;" title="تطابق مع الطلب ${escapeHtml(dupMatches[0].order.id)} (${escapeHtml(dupMatches[0].reasons.join(" + "))}) — اضغط لفتح الفاحص" onclick="window.SVU_ADMIN_V3 && SVU_ADMIN_V3.fraudGuard.openModal()"><i class="bi bi-shield-exclamation me-1"></i>إشعار مكرّر!</button></div>`
          : "";
      const qualityBadge = o.qualityVerifiedAt
        ? `<div class="mt-1"><span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill" style="font-size:0.65rem;" title="تم فحص الجودة بواسطة ${escapeHtml(o.qualityVerifiedBy || "المشرف")}"><i class="bi bi-patch-check-fill me-1"></i>جودة ✓</span></div>`
        : "";

      const ratingHtml = o.rating
        ? `<div class="small mt-1"><span class="badge bg-warning text-dark"><i class="bi bi-star-fill me-1"></i>${o.rating}/5</span></div>`
        : o.status === "done"
          ? '<div class="small text-muted mt-1" style="font-size:0.72rem;">بانتظار التقييم</div>'
          : "";
      const secretCount = Array.isArray(o.internalNotes)
        ? o.internalNotes.length
        : 0;
      const secretBadge =
        secretCount > 0
          ? `<div class="small text-warning-emphasis mt-1" style="font-size:0.72rem;"><i class="bi bi-lock-fill text-warning me-1"></i>${secretCount} ملاحظة سرية</div>`
          : "";
      const chatCount = Array.isArray(o.chatMessages)
        ? o.chatMessages.length
        : 0;
      const chatBadge =
        chatCount > 0
          ? `<div class="small text-primary mt-1" style="font-size:0.72rem;"><i class="bi bi-chat-dots-fill me-1"></i>${chatCount} رسالة</div>`
          : "";
      const groupBadge = o.isGroupOrder
        ? `<div class="mt-1"><span class="badge bg-warning text-dark" style="font-size:0.68rem;"><i class="bi bi-people-fill me-1"></i>شلّة ${escapeHtml(o.groupCode || "")}</span></div>`
        : "";
      const progressBadge =
        o.status === "progress" && Number(o.progressPercent || 0) > 0
          ? `<div class="mt-1"><span class="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25" style="font-size:0.68rem;">إنجاز ${Number(o.progressPercent)}%</span></div>`
          : "";

      // أزرار رابط المتابعة المباشر للطلبات اليدوية (نسخ + إرسال واتساب)
      const guestTrackBtns = o.guestToken
        ? `<button type="button" class="btn btn-sm btn-outline-success" title="نسخ رابط المتابعة والتقييم للطالب" onclick="window.SVU_ADMIN_V3 && SVU_ADMIN_V3.copyOrderGuestTrackUrl('${escapeJs(o.id)}')"><i class="bi bi-link-45deg"></i></button>
           <button type="button" class="btn btn-sm btn-success" title="إرسال رابط المتابعة للطالب عبر واتساب" onclick="window.SVU_ADMIN_V3 && SVU_ADMIN_V3.sendOrderGuestTrackWhatsApp('${escapeJs(o.id)}')"><i class="bi bi-send-check"></i></button>`
        : "";

      let finSubHtml = "";
      if (o.couponCode) {
        finSubHtml += `<div><span class="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25" style="font-size:0.68rem;"><i class="bi bi-ticket-perforated me-1"></i>${escapeHtml(o.couponCode)}</span></div>`;
      }
      if (Number(o.walletUsed || 0) > 0) {
        finSubHtml += `<div class="text-success" style="font-size:0.7rem;"><i class="bi bi-wallet2 me-1"></i>محفظة: ${formatPrice(o.walletUsed)}</div>`;
      }
      if (fin.isPartiallyPaid) {
        finSubHtml += `<div class="mt-1" style="font-size:0.72rem;"><span class="text-success fw-semibold">مدفوع: ${formatPrice(fin.paidAmount)}</span><br><span class="text-danger fw-bold">متبقي: ${formatPrice(fin.remainingAmount)}</span></div>`;
      } else if (fin.isDepositPlan && o.status === "pending") {
        finSubHtml += `<div class="mt-1"><span class="badge bg-warning text-dark" style="font-size:0.68rem;">عربون ${fin.depositPercent}%</span></div>`;
      }
      if (fin.hasPendingSecondPayment) {
        finSubHtml += `<div class="mt-1"><span class="badge bg-success" style="font-size:0.68rem;">وصلت الدفعة الثانية!</span></div>`;
      }
      if (fin.isDownloadLocked) {
        finSubHtml += `<div class="mt-1 text-danger" style="font-size:0.7rem;"><i class="bi bi-lock-fill me-1"></i>التحميل مقفول</div>`;
      }

      const rowClasses = [];
      if (o.status === "cancelled") rowClasses.push("table-light opacity-75");
      else if (dupMatches.length > 0) rowClasses.push("table-danger");
      if (lastAddedOrderIds[o.id]) rowClasses.push("svu-incoming-glow");

      return `
        <tr class="${rowClasses.join(" ")}">
          <td>
            <span class="badge svu-copy-id-btn ${o.status === "cancelled" ? "bg-danger" : "bg-primary"}" title="اضغط لنسخ رقم الطلب" onclick="svuCopyText('${escapeJs(o.id)}', 'تم نسخ رقم الطلب ${escapeJs(o.id)}')">${escapeHtml(o.id)}</span>
            ${manualBadge}${quoteBadge}${dupBadge}
            ${o.solutionFileName ? '<div class="small text-success mt-1"><i class="bi bi-file-earmark-check"></i> مرفق حل</div>' : ""}
            ${qualityBadge}${groupBadge}${progressBadge}${ratingHtml}${chatBadge}${secretBadge}
          </td>
          <td><div class="fw-bold">${escapeHtml(o.studentName)}</div><div class="small text-muted">${escapeHtml(o.studentId || "خارج التطبيق")} • ${escapeHtml(progName)}</div></td>
          <td><div class="fw-semibold">${escapeHtml(o.courseCode)}</div><div class="small text-muted">${escapeHtml(srvName)}</div></td>
          <td>${buildDeadlineHtml(o.deadline, o.status)}</td>
          <td class="text-nowrap"><div class="fw-bold text-primary">${formatPrice(fin.totalPrice)}</div>${finSubHtml}</td>
          <td>${assignCellHtml}</td>
          <td>${statusCellHtml}</td>
          <td>
            <div class="d-flex flex-nowrap gap-1">
              <button type="button" class="btn btn-sm btn-outline-primary" title="التفاصيل والشات والملاحظات" onclick="openOrderDetailsModal('${escapeJs(o.id)}')"><i class="bi bi-eye"></i></button>
              ${guestTrackBtns}
              ${canWork ? `<button type="button" class="btn btn-sm btn-outline-success" title="رفع الحل النهائي" onclick="openUploadSolutionModal('${escapeJs(o.id)}')"><i class="bi bi-cloud-arrow-up"></i></button>` : ""}
              ${o.status !== "cancelled" ? `<button type="button" class="btn btn-sm ${o.status === "done" ? "btn-warning text-dark" : "btn-outline-warning"}" title="تذكير بجاهزية الخدمة" onclick="sendReadyServiceReminder('${escapeJs(o.id)}')"><i class="bi bi-bell-fill"></i></button>` : ""}
              <a href="https://wa.me/${waPhone}?text=${waMsg}" target="_blank" class="btn btn-sm btn-outline-success" title="واتساب"><i class="bi bi-whatsapp"></i></a>
              ${studentEmail ? `<button type="button" class="btn btn-sm btn-outline-info" title="مراسلة بالإيميل" onclick="openAdminEmailForOrder('${escapeJs(o.id)}')"><i class="bi bi-envelope-fill"></i></button>` : ""}
              ${canDelete ? `<button type="button" class="btn btn-sm btn-outline-danger" title="حذف الطلب" onclick="adminDeleteOrder('${escapeJs(o.id)}')"><i class="bi bi-trash"></i></button>` : ""}
            </div>
          </td>
        </tr>`;
    })
    .join("");
}

function quickAssignOrder(orderId, adminId) {
  if (!SVU_ADMIN_AUTH.hasPermission("assignOrders")) {
    return showToast("ليس لديك صلاحية إسناد الطلبات.", "warning");
  }
  const targetAdmin = SVU_ADMIN_AUTH.getAdmins().find((a) => a.id === adminId);
  const assignedName = targetAdmin ? targetAdmin.name : "";
  SVU_DB.updateOrder(
    orderId,
    {
      assignedAdminId: targetAdmin ? targetAdmin.id : "",
      assignedAdminName: assignedName,
    },
    assignedName
      ? `إسناد الطلب إلى المشرف: ${assignedName}`
      : "إلغاء إسناد الطلب عن المشرف",
  );
  svuVibrate(20);
  playNotificationSound("status");
  showToast(
    assignedName
      ? `تم إسناد الطلب ${orderId} إلى ${assignedName}`
      : `تم إلغاء إسناد الطلب ${orderId}`,
    "success",
  );
  renderAllAdminViews();
}

function quickChangeOrderStatus(orderId, newStatus) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) {
    return showToast("ليس لديك صلاحية تغيير حالة الطلب.", "warning");
  }
  const order = SVU_DB.getOrderById(orderId);
  const updates = { status: newStatus };
  if (
    order &&
    order.paymentPlan !== "deposit" &&
    ["paid", "progress", "done"].includes(newStatus) &&
    Number(order.paidAmount || 0) === 0
  ) {
    updates.paidAmount = Number(order.price || 0);
  }
  const label = SVU_STATUSES[newStatus]?.label || newStatus;
  SVU_DB.updateOrder(orderId, updates, `تغيير حالة الطلب إلى "${label}"`);

  // إذا اعترضت بوابة الجودة الإجبارية التحويل إلى "done" نعيد ضبط القائمة ريثما يعتمد المشرف البنود
  const after = SVU_DB.getOrderById(orderId);
  if (after && after.status === newStatus) {
    showStatusPopupNotification(
      newStatus,
      orderId,
      `تم تحديث حالة الطلب إلى "${label}" وإشعار الطالب.`,
    );
  }
  renderAllAdminViews();
}

async function adminDeleteOrder(orderId) {
  if (!SVU_ADMIN_AUTH.hasPermission("deleteOrders")) {
    return showToast("ليس لديك صلاحية حذف الطلبات.", "warning");
  }
  const ok = await svuConfirm({
    title: "حذف الطلب نهائياً",
    message: `هل أنت متأكد من محاولة حذف الطلب ${orderId}؟\n(ملاحظة: قواعد الأمان المشدّدة تمنع الحذف من المتصفح لحماية السجلات المالية).`,
    confirmText: "نعم، متابعة",
    cancelText: "تراجع",
    variant: "danger",
  });
  if (!ok) return;
  const res = await SVU_DB.deleteOrder(orderId);
  if (res && res.ok === false) {
    playNotificationSound("error");
    return showToast(
      res.error ||
        "حذف الطلبات مقفول أمنياً من قواعد قاعدة البيانات لحماية السجلات.",
      "warning",
    );
  }
  playNotificationSound("status");
  showToast(`تم حذف الطلب ${orderId} بنجاح.`, "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
5. مراجعة إشعارات الدفع (الدفعة الأولى + العربون + الدفعة الثانية + الشلّة + كاشف التكرار)
   --------------------------------------------------------- */
function renderPaymentsSection() {
  const allOrders = SVU_ADMIN_AUTH.getVisibleOrders();
  const canEditPrice = SVU_ADMIN_AUTH.hasPermission("editOrderPrice");
  const canDelete = SVU_ADMIN_AUTH.hasPermission("deleteOrders");

  if (
    window.SVU_ADMIN_PRO &&
    typeof window.SVU_ADMIN_PRO.renderGroupOrdersAdmin === "function"
  ) {
    window.SVU_ADMIN_PRO.renderGroupOrdersAdmin();
  }

  const secondOrders = allOrders.filter(
    (o) => getOrderFinancials(o).hasPendingSecondPayment,
  );
  const secSection = document.getElementById("secondPaymentsSection");
  const secContainer = document.getElementById("secondPaymentsContainer");
  if (secSection && secContainer) {
    secSection.classList.toggle("d-none", secondOrders.length === 0);
    secContainer.innerHTML = secondOrders
      .map((o) => {
        const fin = getOrderFinancials(o);
        const payName =
          SVU_PAYMENT_METHODS[o.secondPaymentMethod]?.name ||
          o.secondPaymentMethod ||
          "شام كاش";
        const imgHtml = o.secondPaymentImage
          ? `<img src="${o.secondPaymentImage}" alt="إشعار الدفعة الثانية" class="receipt-thumb border mb-2" onclick="openZoomImage(this.src)" />`
          : `<div class="bg-light rounded-3 p-3 text-center text-muted small mb-2">لم تُرفق صورة إشعار للدفعة الثانية</div>`;
        return `
          <div class="col-md-6 col-xl-4">
            <div class="card border-success border-2 shadow-sm rounded-4 h-100 bg-white overflow-hidden">
              <div class="card-header bg-success text-white border-0 py-3 d-flex justify-content-between align-items-center">
                <span class="badge bg-light text-dark fs-6">${escapeHtml(o.id)}</span>
                <span class="small fw-bold"><i class="bi bi-unlock-fill me-1"></i> دفعة ثانية (${escapeHtml(payName)})</span>
              </div>
              <div class="card-body d-flex flex-column">
                <h6 class="fw-bold mb-1">${escapeHtml(o.studentName)} <small class="text-muted">(${escapeHtml(o.studentId || "يدوي")})</small></h6>
                <div class="small text-muted mb-2">${escapeHtml(o.courseCode)}</div>
                <div class="bg-light rounded-3 p-2 px-3 small mb-2 border">
                  <div>الإجمالي: <strong>${formatPrice(fin.totalPrice)}</strong> • مدفوع سابقاً: <strong class="text-primary">${formatPrice(fin.paidAmount)}</strong></div>
                  <div class="text-success fw-bold mt-1">المتبقي الآن: ${formatDualPriceHtml(fin.remainingAmount, o.exchangeRateAtOrder)}</div>
                  <div class="text-muted mt-1">رقم إشعار الدفعة الثانية: <strong dir="ltr" class="text-dark">${escapeHtml(o.secondPaymentRef || "-")}</strong></div>
                </div>
                ${imgHtml}
                <div class="mt-auto">
                  <label class="form-label small fw-semibold mb-1">المبلغ المستلم فعلياً:</label>
                  <input type="number" id="secPayAmount_${escapeHtml(o.id)}" class="form-control form-control-sm fw-bold text-success mb-3" value="${fin.remainingAmount}" step="5000" min="0" />
                  <div class="d-grid gap-2">
                    <button type="button" class="btn btn-success btn-sm fw-bold" onclick="approveSecondPayment('${escapeJs(o.id)}')"><i class="bi bi-unlock-fill me-1"></i> تأكيد استلام المتبقي وفتح التحميل</button>
                    <button type="button" class="btn btn-outline-danger btn-sm fw-semibold" onclick="rejectSecondPayment('${escapeJs(o.id)}')"><i class="bi bi-x-circle me-1"></i> رفض الإشعار</button>
                  </div>
                </div>
              </div>
            </div>
          </div>`;
      })
      .join("");
  }

  const pendingOrders = allOrders
    .filter((o) => o.status === "pending")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  const pendingContainer = document.getElementById("pendingPaymentsContainer");
  if (pendingContainer) {
    pendingContainer.innerHTML =
      pendingOrders.length === 0
        ? `<div class="col-12"><div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white"><i class="bi bi-check2-all display-4 text-success mb-2"></i><h5 class="fw-bold mb-1">لا توجد إشعارات دفع أولى معلقة حالياً</h5><p class="text-muted small mb-0">جميع الطلبات الواردة تمت مراجعة دفعاتها.</p></div></div>`
        : pendingOrders
            .map((o) => {
              const fin = getOrderFinancials(o);
              const dupMatches = getOrderDuplicateMatches(o);
              const payName =
                SVU_PAYMENT_METHODS[o.paymentMethod]?.name || o.paymentMethod;
              const srvName = getOrderServiceDisplayName(o);
              const expectedNow = fin.isDepositPlan
                ? fin.depositExpected
                : fin.totalPrice;
              const receiptHtml = o.receiptImage
                ? `<img src="${o.receiptImage}" alt="إشعار الدفع" class="receipt-thumb border mb-2" onclick="openZoomImage(this.src)" /><div class="small text-muted text-center mb-2"><i class="bi bi-zoom-in"></i> اضغط للتكبير</div>`
                : `<div class="bg-light rounded-3 p-4 text-center text-muted small mb-3"><i class="bi bi-image display-6 opacity-25 d-block mb-1"></i>لم يرفق الطالب صورة للإشعار</div>`;
              const planBanner = fin.isDepositPlan
                ? `<div class="alert alert-warning py-2 px-3 small mb-2 fw-bold"><i class="bi bi-pie-chart-fill me-1"></i> نظام عربون (${fin.depositPercent}%) — المتوقع الآن: ${formatDualPriceHtml(fin.depositExpected, o.exchangeRateAtOrder)}</div>`
                : "";
              const dupBanner =
                dupMatches.length > 0
                  ? `<div class="alert alert-danger py-2 px-3 small mb-2 d-flex align-items-center justify-content-between gap-2">
                      <div><i class="bi bi-shield-exclamation me-1"></i><strong>إشعار مكرّر!</strong> مطابق لـ ${escapeHtml(dupMatches[0].order.id)} (${escapeHtml(dupMatches[0].reasons.join(" + "))})</div>
                      <button type="button" class="btn btn-sm btn-danger py-0 px-2 flex-shrink-0" onclick="window.SVU_ADMIN_V3 && SVU_ADMIN_V3.fraudGuard.openModal()">مقارنة</button>
                    </div>`
                  : "";
              const manualTag =
                o.isManualOrder || o.guestToken
                  ? ' <span class="badge bg-success ms-1" style="font-size:0.68rem;">يدوي</span>'
                  : "";

              return `
                <div class="col-md-6 col-xl-4">
                  <div class="card ${dupMatches.length > 0 ? "border-danger border-2" : "border-0"} shadow-sm rounded-4 h-100 bg-white overflow-hidden">
                    <div class="card-header ${dupMatches.length > 0 ? "bg-danger text-white" : "bg-warning bg-opacity-25 text-dark"} border-0 py-3 d-flex justify-content-between align-items-center">
                      <div><span class="badge bg-dark fs-6">${escapeHtml(o.id)}</span>${manualTag}</div>
                      <span class="small fw-bold">${escapeHtml(payName)}</span>
                    </div>
                    <div class="card-body d-flex flex-column">
                      ${dupBanner}
                      <h6 class="fw-bold mb-1">${escapeHtml(o.studentName)} <small class="text-muted">(${escapeHtml(o.studentId || "خارج التطبيق")})</small></h6>
                      <div class="small text-muted mb-2">${escapeHtml(o.courseCode)} • ${escapeHtml(srvName)}</div>
                      ${planBanner}
                      <div class="mb-2">${buildDeadlineHtml(o.deadline, o.status)}</div>
                      <div class="bg-light rounded-3 p-2 px-3 small mb-3"><span class="text-muted">رقم الإشعار:</span> <strong class="ms-1 text-dark" dir="ltr">${escapeHtml(o.paymentRef || "غير مدخل")}</strong></div>
                      ${receiptHtml}
                      <div class="mt-auto">
                        <div class="row g-2 mb-3">
                          <div class="col-6"><label class="form-label small fw-semibold mb-1">السعر الكلي:</label><input type="number" id="payPrice_${escapeHtml(o.id)}" class="form-control form-control-sm fw-bold text-primary" value="${fin.totalPrice}" step="5000" min="0" ${canEditPrice ? "" : "disabled"} /></div>
                          <div class="col-6"><label class="form-label small fw-semibold mb-1 text-success">المستلم فعلياً:</label><input type="number" id="payPaid_${escapeHtml(o.id)}" class="form-control form-control-sm fw-bold text-success" value="${expectedNow}" step="5000" min="0" /></div>
                        </div>
                        <div class="d-grid gap-2">
                          <button type="button" class="btn btn-primary btn-sm fw-bold" onclick="approveOrderPayment('${escapeJs(o.id)}', 'paid')"><i class="bi bi-check-circle-fill me-1"></i> تأكيد استلام الدفعة</button>
                          <button type="button" class="btn btn-success btn-sm fw-bold" onclick="approveOrderPayment('${escapeJs(o.id)}', 'progress')"><i class="bi bi-play-circle-fill me-1"></i> تأكيد الدفع وبدء العمل فوراً</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>`;
            })
            .join("");
  }

  const cancelledOrders = allOrders.filter((o) => o.status === "cancelled");
  const cancelledSection = document.getElementById("cancelledPaymentsSection");
  const cancelledContainer = document.getElementById(
    "cancelledPaymentsContainer",
  );
  if (!cancelledSection || !cancelledContainer) return;
  cancelledSection.classList.toggle("d-none", cancelledOrders.length === 0);
  cancelledContainer.innerHTML = cancelledOrders
    .map((o) => {
      const payName =
        SVU_PAYMENT_METHODS[o.paymentMethod]?.name || o.paymentMethod;
      const waMsg = encodeURIComponent(
        `مرحباً ${o.studentName}، بخصوص طلبك الملغي رقم ${o.id} ورقم الحوالة ${o.paymentRef || "-"}.`,
      );
      return `
        <div class="col-md-6">
          <div class="card border-danger border-opacity-25 shadow-sm rounded-4 p-3 bg-white">
            <div class="d-flex justify-content-between align-items-center mb-2"><span class="badge bg-danger">${escapeHtml(o.id)}</span><span class="small fw-bold text-primary">${formatPrice(o.price)}</span></div>
            <div class="fw-bold small">${escapeHtml(o.studentName)} (${escapeHtml(o.studentId || "يدوي")})</div>
            <div class="small text-muted mb-1">الدفع: ${escapeHtml(payName)} • الإشعار: <strong>${escapeHtml(o.paymentRef || "-")}</strong></div>
            <div class="small text-danger mb-2">السبب: ${escapeHtml(o.cancelReason || "إلغاء قبل بدء العمل")}</div>
            <div class="d-flex gap-2">
              <a href="https://wa.me/${formatWhatsAppPhone(o.phone)}?text=${waMsg}" target="_blank" class="btn btn-sm btn-outline-success"><i class="bi bi-whatsapp me-1"></i> تواصل للتسوية</a>
              ${canDelete ? `<button type="button" class="btn btn-sm btn-outline-danger" onclick="adminDeleteOrder('${escapeJs(o.id)}')">حذف السجل</button>` : ""}
            </div>
          </div>
        </div>`;
    })
    .join("");
}

function approveOrderPayment(orderId, nextStatus) {
  if (!SVU_ADMIN_AUTH.hasPermission("reviewPayments")) {
    return showToast("ليس لديك صلاحية تأكيد الدفع.", "warning");
  }
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;

  const priceInput = document.getElementById("payPrice_" + orderId);
  const paidInput = document.getElementById("payPaid_" + orderId);
  const updates = { status: nextStatus };

  let totalPrice = Number(order.price || 0);
  if (SVU_ADMIN_AUTH.hasPermission("editOrderPrice") && priceInput) {
    const edited = Number(priceInput.value || 0);
    if (!isNaN(edited) && edited >= 0) {
      totalPrice = edited;
      updates.price = totalPrice;
    }
  }

  let receivedNow = totalPrice;
  if (paidInput) {
    const val = Number(paidInput.value || 0);
    if (!isNaN(val) && val >= 0) receivedNow = Math.min(totalPrice, val);
  }
  updates.paidAmount = receivedNow;
  const remainingAfter = Math.max(0, totalPrice - receivedNow);
  const label = SVU_STATUSES[nextStatus]?.label || nextStatus;
  const histMsg =
    remainingAfter > 0
      ? `تأكيد استلام عربون (${formatPrice(receivedNow)}) والمتبقي (${formatPrice(remainingAfter)}) — التحويل إلى "${label}"`
      : `تأكيد استلام كامل المبلغ (${formatPrice(receivedNow)}) وتحويل الطلب إلى "${label}"`;

  SVU_DB.updateOrder(orderId, updates, histMsg);
  showStatusPopupNotification(nextStatus, orderId, histMsg);
  renderAllAdminViews();
}

function approveSecondPayment(orderId, customReceivedAmount) {
  if (!SVU_ADMIN_AUTH.hasPermission("reviewPayments")) {
    return showToast("ليس لديك صلاحية تأكيد الدفع.", "warning");
  }
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;
  const fin = getOrderFinancials(order);
  const inputEl = document.getElementById("secPayAmount_" + orderId);
  const received =
    typeof customReceivedAmount === "number"
      ? customReceivedAmount
      : Number(inputEl ? inputEl.value : fin.remainingAmount);
  const safeReceived = Math.max(
    0,
    isNaN(received) ? fin.remainingAmount : received,
  );
  const nextPaid = Math.min(fin.totalPrice, fin.paidAmount + safeReceived);
  const nextRemaining = Math.max(0, fin.totalPrice - nextPaid);

  SVU_DB.updateOrder(
    orderId,
    {
      paidAmount: nextPaid,
      secondPaymentStatus: nextRemaining === 0 ? "approved" : "partial",
    },
    `تأكيد استلام الدفعة الثانية (${formatPrice(safeReceived)}) — إجمالي المدفوع الآن: ${formatPrice(nextPaid)}`,
  );

  if (order.studentAccountId) {
    SVU_NOTIFICATIONS.sendToStudents({
      targetType: "student",
      targetValue: order.studentAccountId,
      category: "payment",
      title: `تم تأكيد الدفعة الثانية للطلب ${orderId}`,
      message:
        nextRemaining === 0
          ? `تم استلام كامل المبلغ المتبقي بنجاح! يمكنك الآن تحميل الحل النهائي للطلب ${orderId} مباشرة.`
          : `تم استلام ${formatPrice(safeReceived)}، المتبقي: ${formatPrice(nextRemaining)}.`,
      orderId,
      url: "student-dashboard.html",
    });
  }

  svuVibrate([30, 20, 45]);
  playNotificationSound("success");
  showToast(
    nextRemaining === 0
      ? `تم تأكيد استلام المتبقي للطلب ${orderId} وفتح التحميل للطالب فوراً!`
      : `تم تسجيل استلام ${formatPrice(safeReceived)} (المتبقي: ${formatPrice(nextRemaining)}).`,
    "success",
  );
  if (currentDetailOrderId === orderId) openOrderDetailsModal(orderId);
  renderAllAdminViews();
}

async function rejectSecondPayment(orderId) {
  if (!SVU_ADMIN_AUTH.hasPermission("reviewPayments")) return;
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;
  const reason = await svuPrompt({
    title: "رفض إشعار الدفعة الثانية",
    message: "اكتب سبباً واضحاً للطالب:",
    placeholder: "السبب...",
    confirmText: "رفض وإبلاغ الطالب",
    cancelText: "إلغاء",
  });
  if (!reason) return;

  SVU_DB.updateOrder(
    orderId,
    { secondPaymentStatus: "rejected", secondPaymentRejectReason: reason },
    `رفض إشعار الدفعة الثانية (${reason})`,
  );
  if (order.studentAccountId) {
    SVU_NOTIFICATIONS.sendToStudents({
      targetType: "student",
      targetValue: order.studentAccountId,
      category: "payment",
      title: `ملاحظة حول الدفعة الثانية للطلب ${orderId}`,
      message: `تعذر تأكيد إشعار الدفعة الثانية: ${reason}. يرجى إعادة رفع الإشعار الصحيح.`,
      orderId,
      url: "student-dashboard.html",
    });
  }
  showToast("تم رفض الإشعار وإرسال تنبيه للطالب.", "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
6. حسابات الطلاب + رتب الولاء + المحفظة + العربون والحسم الخاص
   --------------------------------------------------------- */
function renderStudentsTable() {
  const allStudents = SVU_AUTH.getStudents();
  const canManage = SVU_ADMIN_AUTH.hasPermission("manageStudents");
  const rawQuery = (
    document.getElementById("studentsSearchInput")?.value || ""
  ).trim();
  const searchMode =
    document.getElementById("studentsSearchBy")?.value || "name";
  const progFilter =
    document.getElementById("studentsProgramFilter")?.value || "all";
  const rankFilter =
    document.getElementById("studentsRankFilter")?.value || "all";

  const filtered = allStudents.filter((s) => {
    if (progFilter !== "all" && s.program !== progFilter) return false;
    if (rankFilter !== "all") {
      const rank = getStudentLoyaltyRank(s);
      if (!rank || !rank.tier || rank.tier.id !== rankFilter) return false;
    }
    return !rawQuery || matchesAdminStudentSearch(s, rawQuery, searchMode);
  });

  setText("studentsCountLabel", `${filtered.length} طالب`);
  const tbody = document.getElementById("studentsTableBody");
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="8" class="text-center py-5 text-muted">لا يوجد طلاب مطابقون للبحث.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map((s) => {
      const progName = SVU_PROGRAMS[s.program]?.name || s.program;
      const stats = SVU_AUTH.getStudentStats(s) || {
        totalOrders: 0,
        totalPaid: 0,
        totalRemaining: 0,
        walletBalance: 0,
      };
      const isActive = s.status !== "suspended";
      const hasEmail = Boolean(s.email && String(s.email).trim());
      const loyaltyHtml = getStudentLoyaltyBadgeHtml(s, true);

      const privBadges = [];
      if (s.allowDeposit) {
        privBadges.push(
          `<span class="badge bg-warning text-dark" style="font-size:0.68rem;"><i class="bi bi-pie-chart-fill me-1"></i>عربون ${s.depositPercent || 50}%</span>`,
        );
      }
      if (Number(s.personalDiscountValue || 0) > 0) {
        const dTxt =
          s.personalDiscountType === "percent"
            ? `${s.personalDiscountValue}%`
            : formatPrice(s.personalDiscountValue);
        privBadges.push(
          `<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25" style="font-size:0.68rem;"><i class="bi bi-stars me-1"></i>حسم ${escapeHtml(dTxt)}</span>`,
        );
      }

      const emailInlineHtml = hasEmail
        ? `<div class="mt-1"><button type="button" class="btn btn-link btn-sm p-0 text-decoration-none text-primary small d-inline-flex align-items-center gap-1" dir="ltr" onclick="openAdminEmailForStudent('${escapeJs(s.id)}')"><i class="bi ${s.emailVerified ? "bi-envelope-check-fill text-primary" : "bi-envelope-fill text-secondary"}"></i><span class="text-truncate" style="max-width:160px;">${escapeHtml(s.email)}</span></button></div>`
        : '<div class="text-muted mt-1" style="font-size:0.72rem;">بدون بريد إلكتروني</div>';

      return `
        <tr>
          <td>
            <button type="button" class="btn btn-link p-0 text-decoration-none text-start d-flex align-items-center gap-2" onclick="openStudentProfileAdminModal('${escapeJs(s.id)}')">
              ${getStudentAvatarHtml(s, 36)}
              <div>
                <div class="fw-bold text-body">${escapeHtml(s.fullName)}</div>
                ${loyaltyHtml ? `<div class="mt-1">${loyaltyHtml}</div>` : ""}
              </div>
            </button>
          </td>
          <td><span class="badge bg-light text-dark border">${escapeHtml(s.studentId)}</span></td>
          <td class="small"><div>${escapeHtml(progName)}</div>${privBadges.length ? `<div class="d-flex flex-wrap gap-1 mt-1">${privBadges.join("")}</div>` : ""}</td>
          <td><a href="https://wa.me/${formatWhatsAppPhone(s.phone)}" target="_blank" class="text-decoration-none text-success fw-semibold" dir="ltr"><i class="bi bi-whatsapp me-1"></i>${escapeHtml(s.phone)}</a>${emailInlineHtml}</td>
          <td>
            <button type="button" class="btn btn-sm btn-link text-decoration-none fw-bold p-0" onclick="viewStudentOrders('${escapeJs(s.studentId)}')">${stats.totalOrders} طلب <i class="bi bi-arrow-left-short"></i></button>
            <div class="text-muted" style="font-size:0.72rem;">مدفوع: <strong class="text-success">${formatPrice(stats.totalPaid)}</strong></div>
            ${stats.walletBalance > 0 ? `<div class="text-primary fw-bold" style="font-size:0.72rem;"><i class="bi bi-wallet2 me-1"></i>محفظة: ${formatPrice(stats.walletBalance)}</div>` : ""}
            ${stats.totalRemaining > 0 ? `<div class="text-danger fw-bold" style="font-size:0.72rem;">متبقي: ${formatPrice(stats.totalRemaining)}</div>` : ""}
          </td>
          <td class="small text-muted">${formatArabicDate(s.createdAt)}</td>
          <td><span class="badge ${isActive ? "bg-success bg-opacity-10 text-success" : "bg-danger bg-opacity-10 text-danger"} rounded-pill px-3 py-2">${isActive ? "نشط" : "مجمّد"}</span></td>
          <td>
            <div class="d-flex flex-nowrap gap-1">
              <button type="button" class="btn btn-sm btn-outline-primary" title="ملف ومحفظة الطالب وامتيازاته" onclick="openStudentProfileAdminModal('${escapeJs(s.id)}')"><i class="bi bi-person-vcard-fill"></i></button>
              ${hasEmail ? `<button type="button" class="btn btn-sm btn-outline-info" title="إيميل" onclick="openAdminEmailForStudent('${escapeJs(s.id)}')"><i class="bi bi-envelope-fill"></i></button>` : ""}
              ${
                canManage
                  ? `<button type="button" class="btn btn-sm btn-outline-secondary" title="إرسال رابط استعادة كلمة المرور" onclick="adminResetStudentPassword('${escapeJs(s.id)}')"><i class="bi bi-key"></i></button>
                     <button type="button" class="btn btn-sm ${isActive ? "btn-outline-warning" : "btn-outline-success"}" title="${isActive ? "تجميد" : "تفعيل"}" onclick="adminToggleStudent('${escapeJs(s.id)}')"><i class="bi ${isActive ? "bi-pause-circle" : "bi-play-circle"}"></i></button>
                     <button type="button" class="btn btn-sm btn-outline-danger" title="حذف" onclick="adminDeleteStudent('${escapeJs(s.id)}', '${escapeJs(s.fullName)}')"><i class="bi bi-trash"></i></button>`
                  : ""
              }
            </div>
          </td>
        </tr>`;
    })
    .join("");
}

function renderStudentModalWallet(student) {
  if (!student) return;
  const bal = Math.max(0, Number(student.walletBalance || 0));
  setText("stuModalWalletBalanceBadge", formatPrice(bal));

  const canManage = SVU_ADMIN_AUTH.hasPermission("manageStudents");
  const applyBtn = document.getElementById("stuWalletApplyBtn");
  if (applyBtn) applyBtn.disabled = !canManage;

  const listEl = document.getElementById("stuModalWalletHistoryList");
  if (!listEl) return;
  const history = Array.isArray(student.walletHistory)
    ? student.walletHistory
    : [];

  listEl.innerHTML =
    history.length === 0
      ? '<div class="text-muted small bg-white rounded-3 p-2 text-center border">لا توجد حركات مسجلة في محفظة هذا الطالب بعد.</div>'
      : history
          .map((h) => {
            const isPlus = Number(h.amount || 0) >= 0;
            return `
              <div class="bg-white border rounded-3 p-2 px-3 d-flex justify-content-between align-items-center gap-2 small">
                <div>
                  <div class="fw-semibold">${escapeHtml(h.reason || "حركة محفظة")}</div>
                  <div class="text-muted" style="font-size:0.72rem;">
                    بواسطة: ${escapeHtml(h.byName || "النظام")} • ${formatArabicDateTime(h.at)} • الرصيد بعدها: <strong>${formatPrice(h.balanceAfter)}</strong>
                  </div>
                </div>
                <span class="badge ${isPlus ? "bg-success" : "bg-danger"} text-nowrap" dir="ltr">
                  ${isPlus ? "+" : ""}${formatPrice(h.amount)}
                </span>
              </div>`;
          })
          .join("");
}
window.renderStudentModalWallet = renderStudentModalWallet;

function openStudentProfileAdminModal(studentAccountId) {
  const student = SVU_AUTH.getStudents().find((s) => s.id === studentAccountId);
  if (!student) return showToast("لم يتم العثور على حساب الطالب.", "warning");

  currentStudentModalId = student.id;
  const stats = SVU_AUTH.getStudentStats(student);
  const isActive = student.status !== "suspended";

  const avatarWrap = document.getElementById("stuModalAvatarWrap");
  if (avatarWrap) avatarWrap.innerHTML = getStudentAvatarHtml(student, 64);

  const loyaltyWrap = document.getElementById("stuModalLoyaltyWrap");
  if (loyaltyWrap) {
    loyaltyWrap.innerHTML = getStudentLoyaltyBadgeHtml(student, false);
  }

  setText("stuModalFullName", student.fullName);
  setText("stuModalStudentId", student.studentId);
  setText(
    "stuModalProgram",
    SVU_PROGRAMS[student.program]?.name || student.program,
  );
  setText("stuModalPhone", student.phone || "-");
  setText(
    "stuModalEmail",
    student.email
      ? student.email + (student.emailVerified ? " ✓" : "")
      : "غير مضاف",
  );
  setText(
    "stuModalCreatedAt",
    "تاريخ الانضمام: " + formatArabicDate(student.createdAt),
  );

  const statusBadge = document.getElementById("stuModalStatusBadge");
  if (statusBadge) {
    statusBadge.textContent = isActive ? "حساب نشط" : "حساب مجمّد";
    statusBadge.className = `badge rounded-pill px-3 py-2 ${isActive ? "bg-success" : "bg-danger"}`;
  }

  const statsGrid = document.getElementById("stuModalStatsGrid");
  if (statsGrid && stats) {
    const studyHrs = (Number(stats.studyMinutesTotal || 0) / 60).toFixed(1);
    statsGrid.innerHTML = [
      { lbl: "إجمالي الطلبات", val: stats.totalOrders, cls: "text-primary" },
      { lbl: "الطلبات النشطة", val: stats.activeOrders, cls: "text-info" },
      { lbl: "المكتملة", val: stats.doneOrders, cls: "text-success" },
      {
        lbl: "إجمالي المدفوع",
        val: formatPrice(stats.totalPaid),
        cls: "text-success",
      },
      {
        lbl: "المتبقي بذمّته",
        val: formatPrice(stats.totalRemaining),
        cls: stats.totalRemaining > 0 ? "text-danger" : "text-muted",
      },
      {
        lbl: "ساعات الدراسة / كود الدعوة",
        val: `${studyHrs} س • ${SVU_AUTH.getStudentReferralCode(student)}`,
        cls: "text-primary",
      },
    ]
      .map(
        (c) =>
          `<div class="col-6 col-md-4"><div class="p-2 px-3 bg-light border rounded-3 text-center h-100"><div class="text-muted" style="font-size:0.74rem;">${c.lbl}</div><div class="fw-bold ${c.cls} mt-1 small">${escapeHtml(String(c.val))}</div></div></div>`,
      )
      .join("");
  }

  renderStudentModalWallet(student);

  const canManage = SVU_ADMIN_AUTH.hasPermission("manageStudents");
  const depChk = document.getElementById("stuPrivAllowDeposit");
  if (depChk) {
    depChk.checked = Boolean(student.allowDeposit);
    depChk.disabled = !canManage;
  }
  setVal("stuPrivDepositPercent", Number(student.depositPercent || 50));
  setVal(
    "stuPrivDiscType",
    student.personalDiscountType === "percent" ? "percent" : "fixed",
  );
  setVal("stuPrivDiscValue", Number(student.personalDiscountValue || 0));
  setVal("stuPrivDiscNote", student.personalDiscountNote || "");
  toggleEl("saveStudentPrivilegesBtn", canManage);

  const ordersListEl = document.getElementById("stuModalOrdersList");
  if (ordersListEl && stats) {
    ordersListEl.innerHTML =
      stats.orders.length === 0
        ? '<div class="text-muted small text-center py-3 bg-light rounded-3">لا توجد طلبات لهذا الطالب حتى الآن.</div>'
        : stats.orders
            .map((o) => {
              const st = SVU_STATUSES[o.status] || SVU_STATUSES.pending;
              const fin = getOrderFinancials(o);
              const srv = getOrderServiceDisplayName(o);
              return `
                <div class="p-2 px-3 border rounded-3 d-flex flex-wrap justify-content-between align-items-center gap-2 small">
                  <div>
                    <span class="badge bg-primary me-1">${escapeHtml(o.id)}</span>
                    <strong>${escapeHtml(o.courseCode)}</strong> <span class="text-muted">• ${escapeHtml(srv)}</span>
                    <div class="text-muted mt-1" style="font-size:0.75rem;">
                      السعر: <strong>${formatPrice(fin.totalPrice)}</strong> • مدفوع: <strong class="text-success">${formatPrice(fin.paidAmount)}</strong>
                      ${fin.remainingAmount > 0 ? `• متبقي: <strong class="text-danger">${formatPrice(fin.remainingAmount)}</strong>` : ""} • ${formatArabicDate(o.createdAt)}
                    </div>
                  </div>
                  <div class="d-flex align-items-center gap-2">
                    <span class="badge ${st.badgeClass} rounded-pill">${st.label}</span>
                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="studentProfileAdminModal?.hide(); openOrderDetailsModal('${escapeJs(o.id)}')">فتح</button>
                  </div>
                </div>`;
            })
            .join("");
  }

  studentProfileAdminModal?.show();
}

async function adminResetStudentPassword(accountId) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) return;
  const student = SVU_AUTH.getStudents().find((s) => s.id === accountId);
  if (!student) return;

  if (!student.email || !String(student.email).trim()) {
    return showToast(
      "هذا الطالب ليس لديه بريد إلكتروني مرتبط لإرسال رابط الاستعادة الآمن.",
      "warning",
    );
  }

  const ok = await svuConfirm({
    title: "إرسال رابط استعادة كلمة المرور الرسمي",
    message: `سيتم إرسال رابط مشفّر وآمن من Firebase Authentication إلى بريد الطالب:\n${student.email}\nليقوم بتعيين كلمة مرور جديدة بنفسه.`,
    confirmText: "إرسال الرابط الآن",
    cancelText: "إلغاء",
    variant: "primary",
    icon: "bi-shield-lock-fill",
  });
  if (!ok) return;

  const res = await SVU_AUTH.sendPasswordResetLink(student.email);
  if (!res.ok) {
    playNotificationSound("error");
    return showToast(res.error || "تعذر إرسال رابط الاستعادة.", "danger");
  }

  playNotificationSound("success");
  const sendWa = await svuConfirm({
    title: "تم إرسال رابط الاستعادة بنجاح",
    message: `أرسلنا رابط إعادة تعيين كلمة المرور إلى ${student.email}.\nهل تريد إبلاغ الطالب عبر واتساب لتفقّد بريده؟`,
    confirmText: "تنبيه عبر واتساب",
    cancelText: "إغلاق",
    variant: "success",
    icon: "bi-whatsapp",
  });
  if (sendWa) {
    const msg = [
      `مرحباً ${student.fullName}، أرسلنا رابطاً آمناً لإعادة تعيين كلمة المرور إلى بريدك الإلكتروني (${student.email}) في منصة ${SVU_CONFIG.brandName}.`,
      "يرجى فتح البريد الوارد أو مجلد الرسائل غير المرغوب فيها (Spam) والضغط على الرابط لتعيين كلمة مرور جديدة.",
    ].join("\n");
    window.open(
      `https://wa.me/${formatWhatsAppPhone(student.phone)}?text=${encodeURIComponent(msg)}`,
      "_blank",
    );
  }
}

function viewStudentOrders(studentId) {
  if (!SVU_ADMIN_AUTH.hasPermission("viewOrders")) return;
  setVal("ordersSearchBy", "studentId");
  updateOrdersSearchPlaceholder();
  setVal("ordersSearchInput", studentId);
  setVal("ordersStatusFilter", "all");
  setVal("ordersProgramFilter", "all");
  switchAdminSection("orders");
}

function adminToggleStudent(accountId) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) return;
  const updated = SVU_AUTH.toggleStudentStatus(accountId);
  if (!updated) return;
  playNotificationSound("status");
  showToast(
    updated.status === "suspended"
      ? `تم تجميد حساب الطالب ${updated.fullName}`
      : `تم إعادة تفعيل حساب الطالب ${updated.fullName}`,
    updated.status === "suspended" ? "warning" : "success",
  );
  renderStudentsTable();
}

async function adminDeleteStudent(accountId, name) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) return;
  const ok = await svuConfirm({
    title: "حذف حساب طالب",
    message: `هل أنت متأكد من حذف حساب الطالب "${name}"؟\n(ملاحظة: التجميد هو الخيار الآمن للحفاظ على سجل الطلبات).`,
    confirmText: "نعم، حذف الحساب",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;
  const res = await SVU_AUTH.deleteStudent(accountId);
  if (res && res.ok === false) {
    playNotificationSound("error");
    return showToast(
      res.error || "حذف حسابات الطلاب مقفول أمنياً من قواعد قاعدة البيانات.",
      "warning",
    );
  }
  playNotificationSound("status");
  showToast(`تم حذف حساب الطالب ${name}.`, "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
   نافذة مراسلة الطالب بالبريد الإلكتروني
   --------------------------------------------------------- */
function ensureAdminEmailModal() {
  let modalEl = document.getElementById("adminEmailComposeModal");
  if (modalEl) return modalEl;

  modalEl = document.createElement("div");
  modalEl.id = "adminEmailComposeModal";
  modalEl.className = "modal fade";
  modalEl.tabIndex = -1;
  modalEl.innerHTML = `
    <div class="modal-dialog modal-dialog-centered modal-lg">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header bg-primary text-white py-3">
          <h5 class="modal-title fw-bold"><i class="bi bi-envelope-paper-fill text-warning me-2"></i> مراسلة الطالب عبر البريد الإلكتروني</h5>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body p-4">
          <div id="adminEmailErrorBox" class="alert alert-danger py-2 px-3 small d-none rounded-3"></div>
          <div class="bg-light border rounded-3 p-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div><div class="small text-muted">المستلم:</div><div class="fw-bold" id="adminEmailStudentName">-</div><div class="small text-primary fw-semibold" dir="ltr" id="adminEmailTargetAddress">-</div></div>
            <button type="button" id="adminCopyStudentEmailBtn" class="btn btn-sm btn-outline-secondary"><i class="bi bi-copy me-1"></i> نسخ البريد</button>
          </div>
          <div class="mb-3 d-flex flex-wrap gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary admin-email-tpl-btn" data-tpl="ready">جاهزية الحل</button>
            <button type="button" class="btn btn-sm btn-outline-primary admin-email-tpl-btn" data-tpl="paid">تأكيد الدفع</button>
            <button type="button" class="btn btn-sm btn-outline-primary admin-email-tpl-btn" data-tpl="followup">متابعة واستفسار</button>
          </div>
          <div class="mb-3"><label for="adminEmailSubjectInput" class="form-label small fw-semibold">عنوان الرسالة *</label><input type="text" id="adminEmailSubjectInput" class="form-control" required /></div>
          <div class="mb-3"><label for="adminEmailBodyInput" class="form-label small fw-semibold">نص الرسالة *</label><textarea id="adminEmailBodyInput" class="form-control" rows="5" required></textarea></div>
          <div class="bg-warning bg-opacity-10 border border-warning border-opacity-25 rounded-3 p-3">
            <label for="adminPlatformSenderEmailInput" class="form-label small fw-bold text-dark mb-1"><i class="bi bi-shield-lock-fill text-warning me-1"></i> بريد المنصة الرسمي لفتح Gmail بحساب المنصة حصراً</label>
            <input type="email" id="adminPlatformSenderEmailInput" class="form-control form-control-sm" dir="ltr" placeholder="academic.advisor.svu@gmail.com" />
          </div>
        </div>
        <div class="modal-footer border-top py-3 d-flex flex-wrap justify-content-between gap-2">
          <button type="button" class="btn btn-light border" data-bs-dismiss="modal">إغلاق</button>
          <div class="d-flex flex-wrap gap-2">
            <button type="button" id="adminOpenGmailBtn" class="btn btn-outline-primary fw-bold"><i class="bi bi-google me-1"></i> فتح في Gmail</button>
            <button type="button" id="adminSendDirectEmailBtn" class="btn btn-primary fw-bold px-4"><i class="bi bi-send-fill me-1"></i> إرسال فوري من اللوحة</button>
          </div>
        </div>
      </div>
    </div>`;

  document.body.appendChild(modalEl);
  adminEmailModal = new bootstrap.Modal(modalEl);

  const senderInput = document.getElementById("adminPlatformSenderEmailInput");
  try {
    senderInput.value =
      localStorage.getItem(SVU_PLATFORM_SENDER_EMAIL_KEY) || "";
  } catch {}
  senderInput.addEventListener("input", () => {
    try {
      localStorage.setItem(
        SVU_PLATFORM_SENDER_EMAIL_KEY,
        senderInput.value.trim(),
      );
    } catch {}
  });
  document
    .getElementById("adminCopyStudentEmailBtn")
    .addEventListener("click", () => {
      if (currentEmailContext?.email) {
        svuCopyText(currentEmailContext.email, "تم نسخ البريد الإلكتروني!");
      }
    });

  modalEl.querySelectorAll(".admin-email-tpl-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!currentEmailContext) return;
      const tpl = btn.dataset.tpl;
      const orderPart = currentEmailContext.orderId
        ? `رقم ${currentEmailContext.orderId}${currentEmailContext.courseCode ? " لمادة " + currentEmailContext.courseCode : ""}`
        : "";
      if (tpl === "ready") {
        setVal(
          "adminEmailSubjectInput",
          `طلبك ${currentEmailContext.orderId || ""} أصبح جاهزاً للاستلام - ${SVU_CONFIG.brandName}`.trim(),
        );
        setVal(
          "adminEmailBodyInput",
          `نود إعلامك بأن طلبك ${orderPart} قد أصبح جاهزاً للاستلام الآن.\nيمكنك الدخول إلى قسم «متابعة طلباتي» لتحميل الحل النهائي.`,
        );
      } else if (tpl === "paid") {
        setVal(
          "adminEmailSubjectInput",
          `تم تأكيد الدفع لطلبك ${currentEmailContext.orderId || ""} - ${SVU_CONFIG.brandName}`.trim(),
        );
        setVal(
          "adminEmailBodyInput",
          `تم تأكيد استلام الدفعة الخاصة بطلبك ${orderPart} بنجاح، وقد تم تحويل الطلب للمختص للمباشرة بالعمل.`,
        );
      } else {
        setVal(
          "adminEmailSubjectInput",
          `متابعة بخصوص ${orderPart || "حسابك"} - ${SVU_CONFIG.brandName}`,
        );
        setVal(
          "adminEmailBodyInput",
          `نتواصل معك من إدارة منصة ${SVU_CONFIG.brandName} بخصوص ${orderPart || "حسابك لدينا"}.`,
        );
      }
    });
  });

  document
    .getElementById("adminSendDirectEmailBtn")
    .addEventListener("click", async () => {
      if (!currentEmailContext?.email) return;
      const errBox = document.getElementById("adminEmailErrorBox");
      errBox.classList.add("d-none");
      const subject = document
        .getElementById("adminEmailSubjectInput")
        .value.trim();
      const message = document
        .getElementById("adminEmailBodyInput")
        .value.trim();
      if (!subject || !message) {
        errBox.textContent = "يرجى كتابة عنوان الرسالة ونصّها.";
        errBox.classList.remove("d-none");
        return playNotificationSound("error");
      }
      const btn = document.getElementById("adminSendDirectEmailBtn");
      const oldHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-1"></span> جاري الإرسال...';
      try {
        const response = await fetch(SVU_ADMIN_EMAIL_SCRIPT_URL, {
          method: "POST",
          redirect: "follow",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            type: "custom",
            email: currentEmailContext.email,
            name: currentEmailContext.studentName,
            subject,
            message,
            orderId: currentEmailContext.orderId || "",
          }),
        });
        if (!response.ok) throw new Error("HTTP error");
        const result = await response.json();
        if (!result || result.status !== "success") {
          throw new Error(result?.message || "Error");
        }
        if (currentEmailContext.orderId) {
          SVU_DB.updateOrder(
            currentEmailContext.orderId,
            { lastEmailSentAt: new Date().toISOString() },
            `إرسال بريد إلكتروني للطالب (${subject})`,
          );
        }
        svuVibrate(30);
        playNotificationSound("success");
        showToast(
          `تم إرسال البريد إلى ${currentEmailContext.studentName} بنجاح!`,
          "success",
        );
        adminEmailModal.hide();
      } catch {
        errBox.textContent =
          "تعذر إرسال البريد من اللوحة. تحقق من الاتصال أو استخدم زر «فتح في Gmail».";
        errBox.classList.remove("d-none");
        playNotificationSound("error");
      } finally {
        btn.disabled = false;
        btn.innerHTML = oldHtml;
      }
    });

  document.getElementById("adminOpenGmailBtn").addEventListener("click", () => {
    if (!currentEmailContext?.email) return;
    const errBox = document.getElementById("adminEmailErrorBox");
    errBox.classList.add("d-none");
    const senderEmail = document
      .getElementById("adminPlatformSenderEmailInput")
      .value.trim();
    const subject = document
      .getElementById("adminEmailSubjectInput")
      .value.trim();
    const message = document.getElementById("adminEmailBodyInput").value.trim();
    if (!senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(senderEmail)) {
      errBox.textContent =
        "أدخل بريد المنصة الرسمي في الحقل الأصفر بالأسفل لضمان الفتح بحساب المنصة حصراً.";
      errBox.classList.remove("d-none");
      return playNotificationSound("error");
    }
    try {
      localStorage.setItem(SVU_PLATFORM_SENDER_EMAIL_KEY, senderEmail);
    } catch {}
    const url = `https://mail.google.com/mail/?authuser=${encodeURIComponent(senderEmail)}&view=cm&fs=1&to=${encodeURIComponent(currentEmailContext.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  });

  return modalEl;
}

function openAdminEmailModal(context) {
  if (!context?.email) {
    return showToast("لا يوجد بريد إلكتروني مسجّل لهذا الطالب.", "warning");
  }
  ensureAdminEmailModal();
  currentEmailContext = context;
  document.getElementById("adminEmailErrorBox")?.classList.add("d-none");
  setText("adminEmailStudentName", context.studentName || "طالب");
  setText("adminEmailTargetAddress", context.email);
  setVal(
    "adminEmailSubjectInput",
    context.defaultSubject || `رسالة من إدارة ${SVU_CONFIG.brandName}`,
  );
  setVal("adminEmailBodyInput", context.defaultBody || "");
  try {
    const saved = localStorage.getItem(SVU_PLATFORM_SENDER_EMAIL_KEY) || "";
    if (saved) setVal("adminPlatformSenderEmailInput", saved);
  } catch {}
  adminEmailModal?.show();
}

function openAdminEmailForStudent(studentAccountId) {
  const s = SVU_AUTH.getStudents().find((x) => x.id === studentAccountId);
  if (!s?.email) {
    return showToast("لا يوجد بريد إلكتروني مسجّل لهذا الطالب.", "warning");
  }
  openAdminEmailModal({
    email: s.email,
    studentName: s.fullName,
    orderId: "",
    courseCode: "",
    defaultSubject: `رسالة من إدارة ${SVU_CONFIG.brandName}`,
    defaultBody: `مرحباً ${s.fullName}،\nنتواصل معك من إدارة منصة ${SVU_CONFIG.brandName}.\n`,
  });
}

function openAdminEmailForOrder(orderId) {
  const o = SVU_DB.getOrderById(orderId);
  if (!o) return;
  const email = getStudentEmailForOrder(o);
  if (!email) {
    return showToast("لا يوجد بريد إلكتروني مسجّل لهذا الطالب.", "warning");
  }
  openAdminEmailModal({
    email,
    studentName: o.studentName,
    orderId: o.id,
    courseCode: o.courseCode || "",
    defaultSubject: `بخصوص طلبك رقم ${o.id} (${o.courseCode || ""}) - ${SVU_CONFIG.brandName}`,
    defaultBody: `نود التواصل معك بخصوص طلبك رقم ${o.id}${o.courseCode ? " لمادة " + o.courseCode : ""}.\n`,
  });
}

/* === نهاية الجزء 2 من 3 لملف admin.js === */
/* =========================================================
   الجزء 3 من 3 (v3.0): الكتالوج وكروب فيسبوك + إعدادات شام كاش +
   الفريق والعمولات + أداة الترحيل والتحصين + النوافذ وتكامل بوابة الجودة +
   المزامنة اللحظية لـ v3.0 + التصدير والبحث والأفاتار
   ========================================================= */

let _pendingReadyEmailAfterGate = {};

/* ---------------------------------------------------------
7. الخدمات + سعر الصرف + الكوبونات + الأفرع + الأسئلة + الموقع وكروب فيسبوك
   --------------------------------------------------------- */
function updateExchangeRateLivePreview() {
  const previewEl = document.getElementById("exRateLivePreview");
  if (!previewEl) return;
  const rate = Number(document.getElementById("exRateValueInput")?.value || 0);
  const step = Number(
    document.getElementById("exRateRoundingSelect")?.value || 0.5,
  );
  if (!rate || rate <= 0) {
    return (previewEl.textContent = "أدخل سعر صرف صحيح لمعاينة التحويل.");
  }
  const calc = (syp) => {
    const raw = syp / rate;
    return formatUsdPrice(
      step === 1
        ? Math.ceil(raw)
        : step === 0.5
          ? Math.ceil(raw * 2) / 2
          : Math.round(raw * 100) / 100,
    );
  };
  previewEl.innerHTML = `<i class="bi bi-calculator-fill text-success me-1"></i><strong>معاينة فورية:</strong> 150,000 ≈ <strong class="text-success" dir="ltr">${calc(150000)}</strong> | 600,000 ≈ <strong class="text-success" dir="ltr">${calc(600000)}</strong> | <span dir="ltr">$10 = ${(10 * rate).toLocaleString("en-US")}</span> ${escapeHtml(SVU_CONFIG.currency)}`;
}

function ensureDynamicCatalogBlocks() {
  const catalogSection = document.getElementById("section-catalog");
  if (
    !catalogSection ||
    document.getElementById("dynamicHomeContentAdminBlock")
  ) {
    return;
  }

  const block = document.createElement("div");
  block.id = "dynamicHomeContentAdminBlock";
  block.className = "mt-4";
  block.innerHTML = `
    <div class="card border-0 shadow-sm rounded-4 bg-white p-4 mb-4">
      <h5 class="fw-bold mb-1"><i class="bi bi-layout-text-window-reverse text-primary me-1"></i> عنوان ووصف قسم الخدمات في الرئيسية</h5>
      <form id="servicesSectionHeaderForm" class="row g-3 mt-1">
        <div class="col-md-5"><label for="homeSrvSecTitleInput" class="form-label small fw-semibold">عنوان القسم *</label><input type="text" id="homeSrvSecTitleInput" class="form-control" required /></div>
        <div class="col-md-7"><label for="homeSrvSecSubtitleInput" class="form-label small fw-semibold">الوصف التعريفي</label><input type="text" id="homeSrvSecSubtitleInput" class="form-control" /></div>
        <div class="col-12"><button type="submit" class="btn btn-primary fw-bold px-4"><i class="bi bi-save me-1"></i> حفظ العنوان والوصف</button></div>
      </form>
    </div>

    <div class="card border-0 shadow-sm rounded-4 bg-white p-4 mb-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h5 class="fw-bold mb-0"><i class="bi bi-question-circle-fill text-primary me-1"></i> إدارة الأسئلة الشائعة (FAQ)</h5>
        <span id="catalogFaqsCount" class="badge bg-primary rounded-pill px-3 py-2">0 سؤال</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-5">
          <div class="bg-light rounded-4 p-3 border">
            <h6 id="faqFormTitle" class="fw-bold text-primary mb-3"><i class="bi bi-plus-circle me-1"></i> إضافة سؤال شائع جديد</h6>
            <form id="faqEditorForm">
              <input type="hidden" id="faqEditIndex" value="" />
              <div class="mb-3"><label for="faqQuestionInput" class="form-label small fw-semibold">السؤال *</label><input type="text" id="faqQuestionInput" class="form-control form-control-sm" required /></div>
              <div class="mb-3"><label for="faqAnswerInput" class="form-label small fw-semibold">الإجابة *</label><textarea id="faqAnswerInput" class="form-control form-control-sm" rows="4" required></textarea></div>
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary btn-sm fw-bold flex-grow-1">حفظ السؤال</button>
                <button type="button" id="faqCancelEditBtn" class="btn btn-outline-secondary btn-sm d-none">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
        <div class="col-lg-7">
          <div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light small"><tr><th style="width:45px">#</th><th>السؤال والإجابة</th><th style="width:155px">التحكم</th></tr></thead><tbody id="catalogFaqsTableBody"></tbody></table></div>
        </div>
      </div>
    </div>

    <div class="card border-0 shadow-sm rounded-4 bg-white p-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h5 class="fw-bold mb-0"><i class="bi bi-phone-flip text-success me-1"></i> إدارة إصدار التطبيق وتنبيه التحديث (APK)</h5>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-sm btn-outline-primary fw-semibold rounded-3" onclick="switchAdminSection('master-control')"><i class="bi bi-sliders me-1"></i> تخصيص صفحة التحميل</button>
          <a href="download.html" target="_blank" class="btn btn-sm btn-outline-success fw-semibold rounded-3"><i class="bi bi-box-arrow-up-left me-1"></i> معاينة الصفحة</a>
        </div>
      </div>
      <form id="appReleaseConfigForm" class="row g-3 mt-1">
        <div class="col-md-3"><label for="appVersionInput" class="form-label small fw-semibold">رقم الإصدار *</label><input type="text" id="appVersionInput" class="form-control" dir="ltr" required /></div>
        <div class="col-md-5"><label for="apkDownloadUrlInput" class="form-label small fw-semibold">رابط ملف APK</label><input type="text" id="apkDownloadUrlInput" class="form-control" dir="ltr" /></div>
        <div class="col-md-4"><label for="appUpdateNoticeInput" class="form-label small fw-semibold">ملاحظة التحديث</label><input type="text" id="appUpdateNoticeInput" class="form-control" /></div>
        <div class="col-12"><button type="submit" class="btn btn-success fw-bold px-4"><i class="bi bi-cloud-check-fill me-1"></i> حفظ إعدادات الإصدار</button></div>
      </form>
    </div>`;

  catalogSection.appendChild(block);

  document
    .getElementById("servicesSectionHeaderForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      SVU_CONFIG.servicesSectionTitle = document
        .getElementById("homeSrvSecTitleInput")
        .value.trim();
      SVU_CONFIG.servicesSectionSubtitle = document
        .getElementById("homeSrvSecSubtitleInput")
        .value.trim();
      await SVU_CATALOG.saveAll();
      playNotificationSound("success");
      showToast("تم تحديث عنوان ووصف الخدمات فوراً!", "success");
    });

  document
    .getElementById("faqCancelEditBtn")
    ?.addEventListener("click", resetFaqForm);
  document
    .getElementById("faqEditorForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      const qText = document.getElementById("faqQuestionInput").value.trim();
      const aText = document.getElementById("faqAnswerInput").value.trim();
      const editIdxRaw = document.getElementById("faqEditIndex").value.trim();
      if (editIdxRaw !== "") {
        const idx = parseInt(editIdxRaw, 10);
        if (!isNaN(idx) && SVU_FAQS[idx]) {
          SVU_FAQS[idx] = {
            id: SVU_FAQS[idx].id || SVU_CATALOG.generateKey("faq"),
            question: qText,
            answer: aText,
          };
        }
      } else {
        SVU_FAQS.push({
          id: SVU_CATALOG.generateKey("faq"),
          question: qText,
          answer: aText,
        });
      }
      await SVU_CATALOG.saveAll();
      resetFaqForm();
      playNotificationSound("success");
      showToast("تم حفظ الأسئلة الشائعة بنجاح!", "success");
      renderCatalogSection();
    });

  document
    .getElementById("appReleaseConfigForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      SVU_CONFIG.appVersion =
        document.getElementById("appVersionInput").value.trim() || "3.0";
      SVU_CONFIG.apkDownloadUrl =
        document.getElementById("apkDownloadUrlInput").value.trim() ||
        "Academic-Advisor-A+.apk";
      SVU_CONFIG.appUpdateNotice = document
        .getElementById("appUpdateNoticeInput")
        .value.trim();
      await SVU_CATALOG.saveAll();
      renderAdminAppStatsStrip();
      playNotificationSound("success");
      showToast(
        `تم حفظ إعدادات الإصدار (${SVU_CONFIG.appVersion}) فوراً!`,
        "success",
      );
    });
}

function initCatalogHandlers() {
  ensureDynamicCatalogBlocks();

  document
    .getElementById("exRateValueInput")
    ?.addEventListener("input", updateExchangeRateLivePreview);
  document
    .getElementById("exRateRoundingSelect")
    ?.addEventListener("change", updateExchangeRateLivePreview);
  document
    .getElementById("exchangeRateForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      const rate = Number(
        document.getElementById("exRateValueInput").value || 0,
      );
      if (rate <= 0) return showToast("يرجى إدخال سعر صرف صحيح.", "warning");
      SVU_CONFIG.exchangeRateEnabled =
        document.getElementById("exRateEnabledCheck").checked;
      SVU_CONFIG.usdToSypRate = rate;
      SVU_CONFIG.usdRoundingStep = Number(
        document.getElementById("exRateRoundingSelect").value || 0.5,
      );
      SVU_CONFIG.exchangeRateNote = document
        .getElementById("exRateNoteInput")
        .value.trim();
      SVU_CONFIG.exchangeRateUpdatedAt = new Date().toISOString();
      await SVU_CATALOG.saveAll();
      renderAdminAppStatsStrip();
      renderCatalogSection();
      playNotificationSound("success");
      showToast(
        `تم تحديث سعر الصرف إلى ${rate.toLocaleString("en-US")} ${SVU_CONFIG.currency} لكل 1$!`,
        "success",
      );
    });

  document
    .getElementById("systemsToggleForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      SVU_CONFIG.couponsEnabled = document.getElementById(
        "sysCouponsEnabledCheck",
      ).checked;
      SVU_CONFIG.depositSystemEnabled = document.getElementById(
        "sysDepositEnabledCheck",
      ).checked;
      await SVU_CATALOG.saveAll();
      playNotificationSound("success");
      showToast("تم حفظ حالة إظهار وإخفاء الأنظمة بنجاح!", "success");
    });

  document
    .getElementById("cpnCancelEditBtn")
    ?.addEventListener("click", resetCouponForm);
  document
    .getElementById("couponEditorForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      const res = await SVU_COUPONS_MANAGER.saveCoupon({
        id: document.getElementById("cpnEditId").value.trim(),
        code: document.getElementById("cpnCodeInput").value,
        type: document.getElementById("cpnTypeSelect").value,
        value: document.getElementById("cpnValueInput").value,
        minOrderAmount: document.getElementById("cpnMinOrderInput").value,
        startDate: document.getElementById("cpnStartDateInput").value,
        endDate: document.getElementById("cpnEndDateInput").value,
        maxTotalUses: document.getElementById("cpnMaxTotalInput").value,
        maxUsesPerStudent: document.getElementById("cpnMaxPerStudentInput")
          .value,
        note: document.getElementById("cpnNoteInput").value,
        active: document.getElementById("cpnActiveCheck").checked,
        visible: document.getElementById("cpnActiveCheck").checked,
      });
      if (!res.ok) {
        return (playNotificationSound("error"), showToast(res.error, "danger"));
      }
      resetCouponForm();
      playNotificationSound("success");
      showToast("تم حفظ كود الحسم وتحديثه فوراً!", "success");
      renderCatalogSection();
    });

  document
    .getElementById("srvCancelEditBtn")
    ?.addEventListener("click", resetServiceForm);
  document
    .getElementById("serviceEditorForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      const key =
        document.getElementById("srvEditKey").value.trim() ||
        SVU_CATALOG.generateKey("srv");
      const srvName = document.getElementById("srvNameInput").value.trim();
      const srvPrice = Number(
        document.getElementById("srvPriceInput").value || 0,
      );
      const srvDesc = document.getElementById("srvDescInput").value.trim();
      const shouldNotify = Boolean(
        document.getElementById("srvNotifyStudentsCheck")?.checked,
      );
      SVU_SERVICES[key] = {
        name: srvName,
        basePrice: srvPrice,
        icon: document.getElementById("srvIconSelect").value,
        description: srvDesc,
        active: document.getElementById("srvActiveCheck").checked,
      };
      await SVU_CATALOG.saveAll();
      if (shouldNotify) {
        await SVU_NOTIFICATIONS.sendToStudents({
          targetType: "all",
          category: "service",
          title: "خدمة جديدة في المنصة: " + srvName,
          message:
            (srvDesc || "أضفنا خدمة أكاديمية جديدة.") +
            " — السعر: " +
            formatPrice(srvPrice),
          url: "order-request.html?service=" + encodeURIComponent(key),
        });
      }
      resetServiceForm();
      playNotificationSound("success");
      showToast(
        shouldNotify
          ? "تم حفظ الخدمة وإرسال إشعار للطلاب!"
          : "تم حفظ الخدمة وتحديث الموقع فوراً!",
        "success",
      );
      renderCatalogSection();
    });

  document
    .getElementById("pricingRulesForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      SVU_CONFIG.urgentFee = Number(
        document.getElementById("ruleUrgentFeeInput").value || 0,
      );
      SVU_CONFIG.urgentDays = Number(
        document.getElementById("ruleUrgentDaysInput").value || 0,
      );
      SVU_CONFIG.globalDiscount = Number(
        document.getElementById("ruleGlobalDiscountInput").value || 0,
      );
      SVU_CONFIG.globalDiscountNote = document
        .getElementById("ruleGlobalDiscountNoteInput")
        .value.trim();
      await SVU_CATALOG.saveAll();
      playNotificationSound("success");
      showToast("تم حفظ قواعد الاستعجال والحسم العام!", "success");
    });

  document
    .getElementById("progCancelEditBtn")
    ?.addEventListener("click", resetProgramForm);
  document
    .getElementById("programEditorForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      const key =
        document.getElementById("progEditKey").value.trim() ||
        SVU_CATALOG.generateKey("prog");
      SVU_PROGRAMS[key] = {
        name: document.getElementById("progNameInput").value.trim(),
        discountAmount: Number(
          document.getElementById("progDiscountInput").value || 0,
        ),
        offerNote: document.getElementById("progOfferNoteInput").value.trim(),
      };
      await SVU_CATALOG.saveAll();
      resetProgramForm();
      populateProgramFilters();
      playNotificationSound("success");
      showToast("تم حفظ الفرع الدراسي بنجاح!", "success");
      renderCatalogSection();
    });

  document
    .getElementById("siteConfigForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      SVU_CONFIG.brandName = document
        .getElementById("siteBrandNameInput")
        .value.trim();
      SVU_CONFIG.currency = document
        .getElementById("siteCurrencyInput")
        .value.trim();
      SVU_CONFIG.whatsappNumber = document
        .getElementById("siteWhatsappInput")
        .value.trim();
      SVU_CONFIG.whatsappLabel1 =
        document.getElementById("siteWhatsappLabel1Input")?.value.trim() ||
        "الطلبات والاستفسارات";
      SVU_CONFIG.whatsappNumber2 =
        document.getElementById("siteWhatsapp2Input")?.value.trim() || "";
      SVU_CONFIG.whatsappLabel2 =
        document.getElementById("siteWhatsappLabel2Input")?.value.trim() ||
        "الدعم الفني";
      SVU_CONFIG.whatsappChannel = document
        .getElementById("siteChannelInput")
        .value.trim();
      SVU_CONFIG.facebookGroup =
        document.getElementById("siteFacebookGroupInput")?.value.trim() || "";
      SVU_CONFIG.telegramChannel =
        document.getElementById("siteTelegramChannelInput")?.value.trim() || "";
      SVU_CONFIG.showOfferBanner = document.getElementById(
        "siteShowOfferBannerCheck",
      ).checked;
      SVU_CONFIG.offerBannerBadge = document
        .getElementById("siteOfferBadgeInput")
        .value.trim();
      SVU_CONFIG.offerBannerTitle = document
        .getElementById("siteOfferTitleInput")
        .value.trim();
      SVU_CONFIG.offerBannerDesc = document
        .getElementById("siteOfferDescInput")
        .value.trim();
      const notifyOffer = Boolean(
        document.getElementById("siteNotifyOfferStudentsCheck")?.checked,
      );
      await SVU_CATALOG.saveAll();
      if (notifyOffer) {
        await SVU_NOTIFICATIONS.sendToStudents({
          targetType: "all",
          category: "offer",
          title: SVU_CONFIG.offerBannerTitle || "عرض جديد في المنصة!",
          message: SVU_CONFIG.offerBannerDesc || "تفقّد العروض الجديدة الآن.",
          url: "index.html#offers",
        });
        const chk = document.getElementById("siteNotifyOfferStudentsCheck");
        if (chk) chk.checked = false;
      }
      playNotificationSound("success");
      showToast(
        notifyOffer
          ? "تم حفظ بيانات الموقع وإرسال إشعار العرض للطلاب!"
          : "تم حفظ بيانات الموقع وأرقام الدعم والروابط بنجاح!",
        "success",
      );
    });
}

function renderCatalogSection() {
  ensureDynamicCatalogBlocks();

  const srvEntries = Object.entries(SVU_SERVICES);
  setText("catalogServicesCount", `${srvEntries.length} خدمة`);
  const srvBody = document.getElementById("catalogServicesTableBody");
  if (srvBody) {
    const maint =
      typeof SVU_V3_MANAGER !== "undefined"
        ? SVU_V3_MANAGER.getMaintenance()
        : { enabled: false, services: [] };
    srvBody.innerHTML =
      srvEntries.length === 0
        ? '<tr><td colspan="4" class="text-center py-4 text-muted">لا توجد خدمات مضافة.</td></tr>'
        : srvEntries
            .map(([key, s]) => {
              const isMaint =
                maint.enabled &&
                Array.isArray(maint.services) &&
                maint.services.includes(key);
              const stateBadge = isMaint
                ? '<span class="badge bg-warning text-dark rounded-pill px-3"><i class="bi bi-cone-striped me-1"></i>قيد الصيانة</span>'
                : s.active !== false
                  ? '<span class="badge bg-success bg-opacity-10 text-success rounded-pill px-3">ظاهرة</span>'
                  : '<span class="badge bg-secondary bg-opacity-10 text-secondary rounded-pill px-3">مخفية</span>';
              return `
                <tr>
                  <td><div class="fw-bold"><i class="bi ${escapeHtml(s.icon || "bi-patch-check-fill")} text-primary me-1"></i> ${escapeHtml(s.name)}</div><small class="text-muted">${escapeHtml(s.description || "")}</small></td>
                  <td class="fw-bold text-primary text-nowrap">${formatDualPriceHtml(s.basePrice)}</td>
                  <td>${stateBadge}</td>
                  <td><div class="d-flex gap-1"><button type="button" class="btn btn-sm btn-outline-primary" onclick="editCatalogService('${escapeJs(key)}')"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCatalogService('${escapeJs(key)}')"><i class="bi bi-trash"></i></button></div></td>
                </tr>`;
            })
            .join("");
  }

  const exChk = document.getElementById("exRateEnabledCheck");
  if (exChk) exChk.checked = Boolean(SVU_CONFIG.exchangeRateEnabled);
  setVal("exRateValueInput", Number(SVU_CONFIG.usdToSypRate || 11500));
  setVal("exRateRoundingSelect", String(SVU_CONFIG.usdRoundingStep || 0.5));
  setVal("exRateNoteInput", SVU_CONFIG.exchangeRateNote || "");
  setText(
    "exRateLastUpdatedBadge",
    SVU_CONFIG.exchangeRateUpdatedAt
      ? "آخر تحديث: " + formatArabicDateTime(SVU_CONFIG.exchangeRateUpdatedAt)
      : "لم يُحدّث بعد",
  );
  updateExchangeRateLivePreview();

  const sysCpn = document.getElementById("sysCouponsEnabledCheck");
  if (sysCpn) sysCpn.checked = Boolean(SVU_CONFIG.couponsEnabled);
  const sysDep = document.getElementById("sysDepositEnabledCheck");
  if (sysDep) sysDep.checked = Boolean(SVU_CONFIG.depositSystemEnabled);

  const cpnList = SVU_COUPONS_MANAGER.getAll();
  setText("couponsCountBadge", `${cpnList.length} كود`);
  const cpnBody = document.getElementById("couponsTableBody");
  if (cpnBody) {
    const todayIso = SVU_COUPONS_MANAGER.getLocalTodayIso();
    cpnBody.innerHTML =
      cpnList.length === 0
        ? '<tr><td colspan="5" class="text-center py-4 text-muted">لا توجد أكواد حسم مضافة بعد.</td></tr>'
        : cpnList
            .map((cp) => {
              const isOn = cp.active && cp.visible;
              const isExpired = cp.endDate && todayIso > cp.endDate;
              const isFull =
                cp.maxTotalUses > 0 &&
                Number(cp.usedCount || 0) >= cp.maxTotalUses;
              let stBadge =
                '<span class="badge bg-success bg-opacity-10 text-success rounded-pill">مفعّل وظاهر</span>';
              if (!isOn) {
                stBadge =
                  '<span class="badge bg-secondary bg-opacity-10 text-secondary rounded-pill">مخفي</span>';
              } else if (isExpired) {
                stBadge =
                  '<span class="badge bg-danger bg-opacity-10 text-danger rounded-pill">منتهي</span>';
              } else if (isFull) {
                stBadge =
                  '<span class="badge bg-warning text-dark rounded-pill">مكتمل العدد</span>';
              }
              const valTxt =
                cp.type === "percent"
                  ? `-${cp.value}%`
                  : `-${formatPrice(cp.value)}`;
              const periodTxt =
                cp.startDate || cp.endDate
                  ? `${cp.startDate || "الآن"} ← ${cp.endDate || "مفتوح"}`
                  : "دائم";
              const usageTxt =
                cp.maxTotalUses > 0
                  ? `${cp.usedCount || 0} / ${cp.maxTotalUses}`
                  : `${cp.usedCount || 0} / مفتوح`;
              return `
                <tr>
                  <td><span class="badge bg-dark svu-copy-id-btn" dir="ltr" onclick="svuCopyText('${escapeJs(cp.code)}', 'تم نسخ كود الحسم ${escapeJs(cp.code)}')">${escapeHtml(cp.code)}</span> <span class="badge bg-success ms-1">${escapeHtml(valTxt)}</span>${cp.note ? `<div class="text-muted" style="font-size:0.72rem;">${escapeHtml(cp.note)}</div>` : ""}</td>
                  <td class="small text-muted text-nowrap">${escapeHtml(periodTxt)}</td>
                  <td class="small fw-semibold">${escapeHtml(usageTxt)}</td>
                  <td>${stBadge}</td>
                  <td><div class="d-flex flex-nowrap gap-1"><button type="button" class="btn btn-sm ${isOn ? "btn-outline-warning" : "btn-outline-success"}" onclick="toggleCatalogCoupon('${escapeJs(cp.id)}')"><i class="bi ${isOn ? "bi-eye-slash" : "bi-eye"}"></i></button><button type="button" class="btn btn-sm btn-outline-primary" onclick="editCatalogCoupon('${escapeJs(cp.id)}')"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCatalogCoupon('${escapeJs(cp.id)}')"><i class="bi bi-trash"></i></button></div></td>
                </tr>`;
            })
            .join("");
  }

  setVal("ruleUrgentFeeInput", Number(SVU_CONFIG.urgentFee || 0));
  setVal("ruleUrgentDaysInput", Number(SVU_CONFIG.urgentDays || 0));
  setVal("ruleGlobalDiscountInput", Number(SVU_CONFIG.globalDiscount || 0));
  setVal("ruleGlobalDiscountNoteInput", SVU_CONFIG.globalDiscountNote || "");

  const progEntries = Object.entries(SVU_PROGRAMS);
  setText("catalogProgramsCount", `${progEntries.length} فرع`);
  const progBody = document.getElementById("catalogProgramsTableBody");
  if (progBody) {
    progBody.innerHTML =
      progEntries.length === 0
        ? '<tr><td colspan="4" class="text-center py-4 text-muted">لا توجد أفرع مضافة.</td></tr>'
        : progEntries
            .map(([key, p]) => {
              const disc = Number(p.discountAmount || 0);
              return `<tr><td class="fw-bold">${escapeHtml(p.name)}</td><td>${disc > 0 ? `<span class="badge bg-success">${formatPrice(disc)}</span>` : '<span class="text-muted small">بدون حسم</span>'}</td><td class="small text-muted">${escapeHtml(disc > 0 ? p.offerNote || "-" : "-")}</td><td><div class="d-flex gap-1"><button type="button" class="btn btn-sm btn-outline-primary" onclick="editCatalogProgram('${escapeJs(key)}')"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCatalogProgram('${escapeJs(key)}')"><i class="bi bi-trash"></i></button></div></td></tr>`;
            })
            .join("");
  }

  setVal("siteBrandNameInput", SVU_CONFIG.brandName || "");
  setVal("siteCurrencyInput", SVU_CONFIG.currency || "ل.س");
  setVal("siteWhatsappInput", SVU_CONFIG.whatsappNumber || "");
  setVal(
    "siteWhatsappLabel1Input",
    SVU_CONFIG.whatsappLabel1 || "الطلبات والاستفسارات",
  );
  setVal("siteWhatsapp2Input", SVU_CONFIG.whatsappNumber2 || "");
  setVal("siteWhatsappLabel2Input", SVU_CONFIG.whatsappLabel2 || "الدعم الفني");
  setVal("siteChannelInput", SVU_CONFIG.whatsappChannel || "");
  setVal("siteFacebookGroupInput", SVU_CONFIG.facebookGroup || "");
  setVal("siteTelegramChannelInput", SVU_CONFIG.telegramChannel || "");
  setVal("siteOfferBadgeInput", SVU_CONFIG.offerBannerBadge || "");
  setVal("siteOfferTitleInput", SVU_CONFIG.offerBannerTitle || "");
  setVal("siteOfferDescInput", SVU_CONFIG.offerBannerDesc || "");
  setVal(
    "homeSrvSecTitleInput",
    SVU_CONFIG.servicesSectionTitle || "خدماتنا الأكاديمية المتكاملة",
  );
  setVal("homeSrvSecSubtitleInput", SVU_CONFIG.servicesSectionSubtitle || "");
  setVal("appVersionInput", SVU_CONFIG.appVersion || "3.0");
  setVal(
    "apkDownloadUrlInput",
    SVU_CONFIG.apkDownloadUrl || "Academic-Advisor-A+.apk",
  );
  setVal("appUpdateNoticeInput", SVU_CONFIG.appUpdateNotice || "");
  const bannerCheck = document.getElementById("siteShowOfferBannerCheck");
  if (bannerCheck) bannerCheck.checked = Boolean(SVU_CONFIG.showOfferBanner);

  const faqsBodyEl = document.getElementById("catalogFaqsTableBody");
  if (faqsBodyEl && typeof SVU_FAQS !== "undefined") {
    setText("catalogFaqsCount", `${SVU_FAQS.length} سؤال`);
    faqsBodyEl.innerHTML =
      SVU_FAQS.length === 0
        ? '<tr><td colspan="3" class="text-center py-4 text-muted">لا توجد أسئلة شائعة حالياً.</td></tr>'
        : SVU_FAQS.map(
            (item, idx) => `
              <tr>
                <td class="fw-bold text-muted">${idx + 1}</td>
                <td><div class="fw-bold small">${escapeHtml(item.question)}</div><div class="text-muted small" style="white-space:pre-line;">${escapeHtml(item.answer)}</div></td>
                <td><div class="d-flex flex-nowrap gap-1"><button type="button" class="btn btn-sm btn-outline-secondary" ${idx === 0 ? "disabled" : ""} onclick="moveCatalogFaq(${idx}, -1)"><i class="bi bi-arrow-up"></i></button><button type="button" class="btn btn-sm btn-outline-secondary" ${idx === SVU_FAQS.length - 1 ? "disabled" : ""} onclick="moveCatalogFaq(${idx}, 1)"><i class="bi bi-arrow-down"></i></button><button type="button" class="btn btn-sm btn-outline-primary" onclick="editCatalogFaq(${idx})"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCatalogFaq(${idx})"><i class="bi bi-trash"></i></button></div></td>
              </tr>`,
          ).join("");
  }
}

function editCatalogCoupon(couponId) {
  const cp = SVU_COUPONS_MANAGER.getAll().find((c) => c.id === couponId);
  if (!cp) return;
  setVal("cpnEditId", cp.id);
  setVal("cpnCodeInput", cp.code);
  setVal("cpnTypeSelect", cp.type);
  setVal("cpnValueInput", cp.value);
  setVal("cpnMinOrderInput", cp.minOrderAmount || 0);
  setVal("cpnStartDateInput", cp.startDate || "");
  setVal("cpnEndDateInput", cp.endDate || "");
  setVal("cpnMaxTotalInput", cp.maxTotalUses || 0);
  setVal("cpnMaxPerStudentInput", cp.maxUsesPerStudent || 1);
  setVal("cpnNoteInput", cp.note || "");
  const chk = document.getElementById("cpnActiveCheck");
  if (chk) chk.checked = Boolean(cp.active && cp.visible);
  const t = document.getElementById("cpnFormTitle");
  if (t) {
    t.innerHTML = `<i class="bi bi-pencil-square me-1"></i> تعديل كود الحسم (${escapeHtml(cp.code)})`;
  }
  document.getElementById("cpnCancelEditBtn")?.classList.remove("d-none");
}
function resetCouponForm() {
  document.getElementById("couponEditorForm")?.reset();
  setVal("cpnEditId", "");
  setVal("cpnMinOrderInput", "0");
  setVal("cpnMaxTotalInput", "10");
  setVal("cpnMaxPerStudentInput", "1");
  const chk = document.getElementById("cpnActiveCheck");
  if (chk) chk.checked = true;
  const t = document.getElementById("cpnFormTitle");
  if (t) {
    t.innerHTML =
      '<i class="bi bi-ticket-perforated-fill me-1"></i> إنشاء كود حسم (كوبون) جديد';
  }
  document.getElementById("cpnCancelEditBtn")?.classList.add("d-none");
}
async function toggleCatalogCoupon(couponId) {
  const res = await SVU_COUPONS_MANAGER.toggleVisibility(couponId);
  if (!res.ok) return;
  playNotificationSound("status");
  showToast(
    res.active
      ? `تم إظهار وتفعيل الكود ${res.coupon.code}`
      : `تم إخفاء وإيقاف الكود ${res.coupon.code}`,
    res.active ? "success" : "warning",
  );
  renderCatalogSection();
}
async function deleteCatalogCoupon(couponId) {
  const ok = await svuConfirm({
    title: "حذف كود الحسم",
    message: "هل أنت متأكد من حذف هذا الكود نهائياً؟",
    confirmText: "نعم، حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;
  await SVU_COUPONS_MANAGER.deleteCoupon(couponId);
  resetCouponForm();
  showToast("تم حذف كود الحسم.", "warning");
  renderCatalogSection();
}
function editCatalogFaq(idx) {
  const item = SVU_FAQS[idx];
  if (!item) return;
  setVal("faqEditIndex", String(idx));
  setVal("faqQuestionInput", item.question || "");
  setVal("faqAnswerInput", item.answer || "");
  const t = document.getElementById("faqFormTitle");
  if (t) {
    t.innerHTML = `<i class="bi bi-pencil-square me-1"></i> تعديل السؤال #${idx + 1}`;
  }
  document.getElementById("faqCancelEditBtn")?.classList.remove("d-none");
}
function resetFaqForm() {
  document.getElementById("faqEditorForm")?.reset();
  setVal("faqEditIndex", "");
  const t = document.getElementById("faqFormTitle");
  if (t) {
    t.innerHTML = '<i class="bi bi-plus-circle me-1"></i> إضافة سؤال شائع جديد';
  }
  document.getElementById("faqCancelEditBtn")?.classList.add("d-none");
}
async function moveCatalogFaq(index, direction) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  const target = index + direction;
  if (target < 0 || target >= SVU_FAQS.length) return;
  [SVU_FAQS[index], SVU_FAQS[target]] = [SVU_FAQS[target], SVU_FAQS[index]];
  resetFaqForm();
  await SVU_CATALOG.saveAll();
  renderCatalogSection();
}
async function deleteCatalogFaq(index) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog") || !SVU_FAQS[index]) {
    return;
  }
  const ok = await svuConfirm({
    title: "حذف سؤال شائع",
    message: "هل تريد حذف هذا السؤال؟",
    confirmText: "حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;
  SVU_FAQS.splice(index, 1);
  resetFaqForm();
  await SVU_CATALOG.saveAll();
  renderCatalogSection();
}
function editCatalogService(key) {
  const s = SVU_SERVICES[key];
  if (!s) return;
  setVal("srvEditKey", key);
  setVal("srvNameInput", s.name || "");
  setVal("srvPriceInput", Number(s.basePrice || 0));
  setVal("srvIconSelect", s.icon || "bi-file-earmark-code");
  setVal("srvDescInput", s.description || "");
  const chk = document.getElementById("srvActiveCheck");
  if (chk) chk.checked = s.active !== false;
  const nChk = document.getElementById("srvNotifyStudentsCheck");
  if (nChk) nChk.checked = false;
  const t = document.getElementById("srvFormTitle");
  if (t) t.innerHTML = '<i class="bi bi-pencil-square me-1"></i> تعديل الخدمة';
  document.getElementById("srvCancelEditBtn")?.classList.remove("d-none");
}
function resetServiceForm() {
  document.getElementById("serviceEditorForm")?.reset();
  setVal("srvEditKey", "");
  const chk = document.getElementById("srvActiveCheck");
  if (chk) chk.checked = true;
  const nChk = document.getElementById("srvNotifyStudentsCheck");
  if (nChk) nChk.checked = false;
  const t = document.getElementById("srvFormTitle");
  if (t) {
    t.innerHTML = '<i class="bi bi-plus-circle me-1"></i> إضافة خدمة جديدة';
  }
  document.getElementById("srvCancelEditBtn")?.classList.add("d-none");
}
async function deleteCatalogService(key) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  const ok = await svuConfirm({
    title: "حذف الخدمة",
    message: "هل تريد حذف هذه الخدمة؟",
    confirmText: "حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;
  delete SVU_SERVICES[key];
  await SVU_CATALOG.saveAll();
  renderCatalogSection();
}
function editCatalogProgram(key) {
  const p = SVU_PROGRAMS[key];
  if (!p) return;
  setVal("progEditKey", key);
  setVal("progNameInput", p.name || "");
  setVal("progDiscountInput", Number(p.discountAmount || 0));
  setVal("progOfferNoteInput", p.offerNote || "");
  const t = document.getElementById("progFormTitle");
  if (t) {
    t.innerHTML =
      '<i class="bi bi-pencil-square me-1"></i> تعديل الفرع الدراسي';
  }
  document.getElementById("progCancelEditBtn")?.classList.remove("d-none");
}
function resetProgramForm() {
  document.getElementById("programEditorForm")?.reset();
  setVal("progEditKey", "");
  setVal("progDiscountInput", "0");
  const t = document.getElementById("progFormTitle");
  if (t) {
    t.innerHTML = '<i class="bi bi-plus-circle me-1"></i> إضافة فرع دراسي جديد';
  }
  document.getElementById("progCancelEditBtn")?.classList.add("d-none");
}
async function deleteCatalogProgram(key) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  const ok = await svuConfirm({
    title: "حذف الفرع",
    message: "هل تريد حذف هذا الفرع الدراسي؟",
    confirmText: "حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;
  delete SVU_PROGRAMS[key];
  await SVU_CATALOG.saveAll();
  populateProgramFilters();
  renderCatalogSection();
}

/* ---------------------------------------------------------
8. إعدادات الدفع وباركود شام كاش
   --------------------------------------------------------- */
function initPaymentSettingsForm() {
  const form = document.getElementById("paymentSettingsForm");
  const barcodeInput = document.getElementById("setChamBarcodeInput");
  const removeBtn = document.getElementById("removeBarcodeBtn");
  if (!form) return;

  barcodeInput?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    compressImageToDataURL(file, 550, 0.88)
      .then((url) => {
        pendingBarcodeDataUrl = url;
        updateBarcodePreviewUI(url);
      })
      .catch(() => showToast("تعذر قراءة صورة الباركود.", "warning"));
  });

  removeBtn?.addEventListener("click", () => {
    pendingBarcodeDataUrl = "";
    if (barcodeInput) barcodeInput.value = "";
    updateBarcodePreviewUI("");
    showToast("تمت إزالة الباركود، اضغط حفظ لتثبيت التغيير.", "info");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!SVU_ADMIN_AUTH.hasPermission("editPaymentSettings")) return;
    const current = SVU_PAYMENT_SETTINGS.get();
    const btn = form.querySelector('button[type="submit"]');
    const orig = btn ? btn.innerHTML : "";
    if (btn) {
      btn.disabled = true;
      btn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span> جاري الحفظ...';
    }
    try {
      await SVU_PAYMENT_SETTINGS.save({
        chamCashAccountName: document
          .getElementById("setChamName")
          .value.trim(),
        chamCashCode: document.getElementById("setChamCode").value.trim(),
        chamCashNote: document.getElementById("setChamNote").value.trim(),
        transferRecipientInfo: document
          .getElementById("setTransferInfo")
          .value.trim(),
        chamCashBarcodeImage:
          pendingBarcodeDataUrl !== null
            ? pendingBarcodeDataUrl
            : current.chamCashBarcodeImage,
      });
      pendingBarcodeDataUrl = null;
      if (barcodeInput) barcodeInput.value = "";
      playNotificationSound("success");
      showToast("تم حفظ إعدادات شام كاش وتحديثها للطلاب فوراً!", "success");
    } catch {
      playNotificationSound("error");
      showToast("تعذر حفظ الإعدادات.", "danger");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = orig;
      }
    }
  });
}

function loadPaymentSettingsIntoForm() {
  const s = SVU_PAYMENT_SETTINGS.get();
  setVal("setChamName", s.chamCashAccountName || "");
  setVal("setChamCode", s.chamCashCode || "");
  setVal("setChamNote", s.chamCashNote || "");
  setVal("setTransferInfo", s.transferRecipientInfo || "");
  pendingBarcodeDataUrl = null;
  updateBarcodePreviewUI(s.chamCashBarcodeImage || "");
}

function updateBarcodePreviewUI(dataUrl) {
  const img = document.getElementById("setChamBarcodePreview");
  const placeholder = document.getElementById("noBarcodePlaceholder");
  const removeBtn = document.getElementById("removeBarcodeBtn");
  if (!img) return;
  img.src = dataUrl || "";
  img.classList.toggle("d-none", !dataUrl);
  placeholder?.classList.toggle("d-none", Boolean(dataUrl));
  removeBtn?.classList.toggle("d-none", !dataUrl);
}

/* ---------------------------------------------------------
9. الفريق والصلاحيات + العمولات + التحصين والترحيل إلى Firebase Auth
   --------------------------------------------------------- */
const PERM_CHECKBOX_KEYS = [
  "viewOverview",
  "viewRevenue",
  "viewOrders",
  "assignOrders",
  "manageOrderWork",
  "editOrderPrice",
  "deleteOrders",
  "reviewPayments",
  "editPaymentSettings",
  "viewStudents",
  "manageStudents",
  "manageCatalog",
  "manageV2Content",
  "exportExcel",
];

function ensureOwnerMaintenanceBlock() {
  const teamSection = document.getElementById("section-team");
  if (!teamSection) return;
  const existingMig = document.getElementById("founderAuthMigrationCard");
  const existingClean = document.getElementById("ownerPreLaunchCleanupCard");

  if (!SVU_ADMIN_AUTH.isFounder()) {
    if (existingMig) existingMig.remove();
    if (existingClean) existingClean.remove();
    return;
  }

  if (!existingMig) {
    const migCard = document.createElement("div");
    migCard.id = "founderAuthMigrationCard";
    migCard.className =
      "card border-primary border-opacity-50 shadow-sm rounded-4 bg-white p-4 mt-4";
    migCard.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-2">
        <div>
          <h5 class="fw-bold text-primary mb-1">
            <i class="bi bi-shield-lock-fill text-warning me-1"></i>
            ترحيل الحسابات وتحصين قاعدة البيانات (Firebase Auth — حصري للمؤسّس)
          </h5>
          <p class="text-muted small mb-0">
            يرحّل الطلاب المسجّلين سابقاً إلى <strong>Firebase Authentication</strong>، يربط طلباتهم بـ UID، يفصل حسابات الإدارة عن الكتالوج، ويحذف كلمات المرور النصية من Firestore تلقائياً.
          </p>
        </div>
        <button type="button" id="btnRunFounderSecurityMigration" class="btn btn-primary fw-bold px-4">
          <i class="bi bi-shield-check me-1"></i> بدء الترحيل والتحصين الآن
        </button>
      </div>
      <div class="bg-light border rounded-3 p-2 px-3 small d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div>
          <span class="text-muted">معرّف المالك المؤسّس (Founder UID):</span>
          <strong id="founderAuthUidDisplay" class="text-primary ms-1" dir="ltr">---</strong>
        </div>
        <button type="button" id="btnCopyFounderUid" class="btn btn-sm btn-outline-secondary fw-semibold">
          <i class="bi bi-copy me-1"></i> نسخ UID لقواعد Firestore
        </button>
      </div>
      <pre id="founderMigrationLogBox" class="bg-dark text-light rounded-3 p-3 small mb-0 d-none" style="max-height:220px;overflow:auto;white-space:pre-wrap;direction:rtl;"></pre>`;
    teamSection.appendChild(migCard);

    document
      .getElementById("btnCopyFounderUid")
      ?.addEventListener("click", () => {
        const uid =
          (typeof svuAuth !== "undefined" &&
            svuAuth &&
            svuAuth.currentUser &&
            svuAuth.currentUser.uid) ||
          "";
        if (!uid) {
          return showToast(
            "يرجى تسجيل الدخول بحساب Firebase Auth أولاً.",
            "warning",
          );
        }
        svuCopyText(uid, "تم نسخ معرّف المالك (Founder UID) بنجاح!");
      });

    document
      .getElementById("btnRunFounderSecurityMigration")
      ?.addEventListener("click", async () => {
        if (
          typeof SVU_AUTH_MIGRATION === "undefined" ||
          typeof SVU_AUTH_MIGRATION.runFullMigration !== "function"
        ) {
          return showToast(
            "يرجى تحديث ملف data.js إلى النسخة المحصّنة أولاً.",
            "warning",
          );
        }
        const ok = await svuConfirm({
          title: "بدء ترحيل الحسابات وتحصين قاعدة البيانات",
          message:
            "سيتم إنشاء حسابات Firebase Auth للطلاب القدامى بنفس إيميلاتهم وكلمات مرورهم، ربط طلباتهم، بناء فهرس الدخول الآمن، فصل admins عن catalog، وحذف كلمات المرور النصية من Firestore. متابعة؟",
          confirmText: "نعم، ابدأ التحصين الآن",
          cancelText: "إلغاء",
          variant: "primary",
          icon: "bi-shield-lock-fill",
        });
        if (!ok) return;

        const btn = document.getElementById("btnRunFounderSecurityMigration");
        const logBox = document.getElementById("founderMigrationLogBox");
        const oldHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-2"></span> جاري الترحيل...';
        if (logBox) {
          logBox.classList.remove("d-none");
          logBox.textContent = "بدء عملية التحصين والترحيل...\n";
        }
        const appendLog = (msg) => {
          if (!logBox) return;
          logBox.textContent += "• " + msg + "\n";
          logBox.scrollTop = logBox.scrollHeight;
        };

        try {
          const res = await SVU_AUTH_MIGRATION.runFullMigration(appendLog);
          if (!res.ok) {
            playNotificationSound("error");
            showToast(res.error || "حدث خطأ أثناء الترحيل.", "danger");
          } else {
            playNotificationSound("success");
            showToast(
              `اكتمل التحصين! تم ترحيل ${res.migratedCount} طالب وتأمين ${res.ordersLinked} طلب.`,
              "success",
            );
            renderAllAdminViews();
          }
        } catch (err) {
          appendLog(
            "خطأ غير متوقع: " + (err && err.message ? err.message : err),
          );
          playNotificationSound("error");
          showToast("تعذر إتمام الترحيل. راجع السجل أدناه.", "danger");
        } finally {
          btn.disabled = false;
          btn.innerHTML = oldHtml;
        }
      });
  }

  const uidEl = document.getElementById("founderAuthUidDisplay");
  if (uidEl) {
    const uid =
      (typeof svuAuth !== "undefined" &&
        svuAuth &&
        svuAuth.currentUser &&
        svuAuth.currentUser.uid) ||
      "غير مسجّل بـ Firebase Auth بعد";
    uidEl.textContent = uid;
  }

  if (!existingClean) {
    const card = document.createElement("div");
    card.id = "ownerPreLaunchCleanupCard";
    card.className =
      "card border-danger border-opacity-25 shadow-sm rounded-4 bg-white p-4 mt-4";
    card.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h5 class="fw-bold text-danger mb-1"><i class="bi bi-trash3 me-1"></i> تنظيف الطلبات التجريبية (حصري للمالك المؤسّس)</h5>
          <p class="text-muted small mb-0">يحذف الطلبات الحالية ويعيد الترقيم ليبدأ من <strong>#1</strong> (ملاحظة: يتوقف تلقائياً بعد تفعيل قواعد منع الحذف الصارمة).</p>
        </div>
        <button type="button" id="ownerClearOrdersBtn" class="btn btn-outline-danger fw-bold px-4"><i class="bi bi-arrow-counterclockwise me-1"></i> تصفير الطلبات والعداد</button>
      </div>`;
    teamSection.appendChild(card);

    document
      .getElementById("ownerClearOrdersBtn")
      .addEventListener("click", async () => {
        const ok = await svuConfirm({
          title: "تحذير: تصفير جميع الطلبات!",
          message:
            "سيتم حذف جميع الطلبات المسجّلة حالياً وإعادة العداد إلى #1. هل أنت متأكد؟",
          confirmText: "نعم، صفّر الآن",
          cancelText: "إلغاء",
          variant: "danger",
        });
        if (!ok) return;
        const res = await SVU_DB.clearAllOrdersAndResetCounter();
        if (!res.ok) return showToast(res.error, "danger");
        playNotificationSound("success");
        showToast("تم تصفير الطلبات والعداد بنجاح!", "success");
        renderAllAdminViews();
      });
  }
}

function initTeamHandlers() {
  const roleSel = document.getElementById("teamRoleSelect");
  roleSel?.addEventListener("change", () =>
    toggleEl("teamPermsWrapper", roleSel.value !== "co_owner"),
  );

  const ownerPassInput = document.getElementById("ownerPasswordInput");
  if (ownerPassInput) {
    ownerPassInput.required = false;
    ownerPassInput.placeholder = "اتركه فارغاً للإبقاء على كلمة المرور الحالية";
  }

  document
    .getElementById("ownerCredentialsForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.isOwner()) return;
      const res = await SVU_ADMIN_AUTH.saveOwnerCredentials({
        name: document.getElementById("ownerNameInput").value,
        username: document.getElementById("ownerUsernameInput").value,
        password: document.getElementById("ownerPasswordInput").value,
      });
      if (!res.ok) {
        return (playNotificationSound("error"), showToast(res.error, "danger"));
      }
      setVal("ownerPasswordInput", "");
      applyAdminIdentityAndPermissions();
      ensureAdminGreetingAndLiveBar();
      playNotificationSound("success");
      showToast("تم تحديث بيانات حسابك الشخصي بنجاح!", "success");
      renderTeamSection();
    });

  document
    .getElementById("teamCancelEditBtn")
    ?.addEventListener("click", resetTeamForm);
  document
    .getElementById("teamMemberForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.isOwner()) return;
      const isCoOwner =
        SVU_ADMIN_AUTH.isFounder() &&
        document.getElementById("teamRoleSelect")?.value === "co_owner";
      const perms = {
        ordersScope: document.getElementById("perm_ordersScope").value,
      };
      PERM_CHECKBOX_KEYS.forEach((k) => {
        const el = document.getElementById("perm_" + k);
        perms[k] = el ? el.checked : false;
      });
      const res = await SVU_ADMIN_AUTH.saveTeamMember({
        id: document.getElementById("teamEditId").value.trim(),
        name: document.getElementById("teamNameInput").value,
        username: document.getElementById("teamUserInput").value,
        password: document.getElementById("teamPassInput").value,
        commissionType:
          document.getElementById("teamCommType")?.value || "percent",
        commissionValue: Number(
          document.getElementById("teamCommValue")?.value || 0,
        ),
        isCoOwner,
        active: document.getElementById("teamActiveCheck").checked,
        permissions: perms,
      });
      if (!res.ok) {
        return (playNotificationSound("error"), showToast(res.error, "danger"));
      }
      resetTeamForm();
      playNotificationSound("success");
      showToast(
        isCoOwner
          ? "تم حفظ حساب «المالك الشريك» بنجاح!"
          : "تم حفظ حساب المشرف وصلاحياته وعمولته بنجاح!",
        "success",
      );
      renderTeamSection();
    });

  document
    .getElementById("supStatsAdminSelect")
    ?.addEventListener("change", renderSupervisorStats);
  document
    .getElementById("supStatsFromDate")
    ?.addEventListener("change", renderSupervisorStats);
  document
    .getElementById("supStatsToDate")
    ?.addEventListener("change", renderSupervisorStats);
  document.getElementById("supStatsResetBtn")?.addEventListener("click", () => {
    setVal("supStatsAdminSelect", "all");
    setVal("supStatsFromDate", "");
    setVal("supStatsToDate", "");
    renderSupervisorStats();
  });

  document
    .getElementById("btnDownloadBackupJson")
    ?.addEventListener("click", () => {
      const res = SVU_BACKUP.downloadBackupJson();
      if (!res.ok) return showToast(res.error, "danger");
      svuVibrate(30);
      playNotificationSound("success");
      showToast(
        `تم تنزيل النسخة الاحتياطية (${res.counts.students} طالب، ${res.counts.orders} طلب)!`,
        "success",
      );
    });

  document
    .getElementById("restoreBackupFileInput")
    ?.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file || !SVU_ADMIN_AUTH.isFounder()) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (
          !parsed ||
          !["svu-backup-v1", "svu-backup-v2", "svu-backup-v3"].includes(
            parsed.schemaVersion,
          )
        ) {
          return showToast("ملف النسخة الاحتياطية غير صالح.", "danger");
        }
        const stuCount = Array.isArray(parsed.students)
          ? parsed.students.length
          : 0;
        const ordCount = Array.isArray(parsed.orders)
          ? parsed.orders.length
          : 0;
        const ok1 = await svuConfirm({
          title: "استعادة نسخة احتياطية كاملة",
          message: `النسخة تحتوي (${stuCount} طالب و${ordCount} طلب) بتاريخ ${formatArabicDateTime(parsed.exportedAt)}. متابعة؟`,
          confirmText: "متابعة",
          cancelText: "إلغاء",
          variant: "warning",
        });
        if (!ok1) return;
        const ok2 = await svuConfirm({
          title: "تأكيد نهائي للاستعادة",
          message:
            "هل أنت متأكد من استعادة البيانات إلى قاعدة البيانات السحابية الآن؟",
          confirmText: "نعم، استعد البيانات",
          cancelText: "تراجع",
          variant: "danger",
        });
        if (!ok2) return;
        showToast("جاري استعادة البيانات...", "info");
        const res = await SVU_BACKUP.restoreFromBackupJson(parsed);
        if (!res.ok) return showToast(res.error, "danger");
        playNotificationSound("success");
        showToast("تمت استعادة النسخة الاحتياطية بنجاح!", "success");
        renderAllAdminViews();
      } catch {
        showToast("تعذر قراءة ملف النسخة الاحتياطية.", "danger");
      }
    });
}

function renderTeamSection() {
  if (!SVU_ADMIN_AUTH.isOwner()) return;
  ensureOwnerMaintenanceBlock();
  const currentAdmin = SVU_ADMIN_AUTH.getCurrentAdmin();
  const isFounder = SVU_ADMIN_AUTH.isFounder(currentAdmin);
  const myRole = SVU_ADMIN_AUTH.getRoleInfo(currentAdmin);

  toggleEl("founderBackupCard", isFounder);
  toggleEl("teamRoleSelectWrap", isFounder);
  const h = document.getElementById("ownerCredsHeading");
  if (h) {
    h.innerHTML = `<i class="bi bi-person-fill-lock me-1"></i> تعديل بيانات حسابي الشخصي (${myRole.label})`;
  }

  if (currentAdmin) {
    setVal("ownerNameInput", currentAdmin.name || "");
    setVal(
      "ownerUsernameInput",
      currentAdmin.email || currentAdmin.username || "",
    );
    setVal("ownerPasswordInput", "");
  }

  const allAdmins = SVU_ADMIN_AUTH.getAdmins();
  setText("teamMembersCount", `${allAdmins.length} عضو`);
  const tbody = document.getElementById("teamMembersTableBody");
  if (tbody) {
    tbody.innerHTML = allAdmins
      .map((m) => {
        const role = SVU_ADMIN_AUTH.getRoleInfo(m);
        const p = m.permissions || {};
        const isActive = m.active !== false;
        const scopeBadge =
          role.isFounder || role.isCoOwner || p.ordersScope === "all"
            ? '<span class="badge bg-info bg-opacity-10 text-info border border-info">كل الطلبات</span>'
            : '<span class="badge bg-warning bg-opacity-25 text-dark border border-warning">طلباته فقط</span>';
        const permSummary = role.isFounder
          ? "صلاحيات مطلقة + حماية كاملة + النسخ الاحتياطي"
          : role.isCoOwner
            ? "صلاحيات إدارة كاملة (باستثناء حساب المالك المؤسّس)"
            : [
                p.manageOrderWork && "العمل والحل",
                p.assignOrders && "إسناد",
                p.reviewPayments && "الدفع",
                p.viewRevenue && "الأرباح",
                p.viewStudents && "الطلاب",
                p.manageCatalog && "مركز التحكم",
                p.manageV2Content && "محتوى الأدوات",
                p.editPaymentSettings && "شام كاش",
                p.exportExcel && "إكسل",
              ]
                .filter(Boolean)
                .join(" • ") || "عرض محدود";
        const canEditThis = !role.isFounder && (!role.isCoOwner || isFounder);
        const actionsCell = role.isFounder
          ? '<span class="badge bg-warning text-dark"><i class="bi bi-shield-lock-fill me-1"></i>محمي</span>'
          : canEditThis
            ? `<div class="d-flex flex-nowrap gap-1"><button type="button" class="btn btn-sm btn-outline-primary" onclick="editTeamMember('${escapeJs(m.id)}')"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm ${isActive ? "btn-outline-warning" : "btn-outline-success"}" onclick="toggleTeamMember('${escapeJs(m.id)}')"><i class="bi ${isActive ? "bi-pause-circle" : "bi-play-circle"}"></i></button><button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteTeamMember('${escapeJs(m.id)}', '${escapeJs(m.name)}')"><i class="bi bi-trash"></i></button></div>`
            : '<span class="text-muted small">حصري للمؤسّس</span>';

        return `
          <tr class="${role.isFounder ? "table-warning bg-opacity-10" : ""}">
            <td>
              <div class="d-flex align-items-center gap-2">
                <button type="button" class="btn p-0 border-0 bg-transparent"
                  title="${canEditThis || m.id === currentAdmin.id ? "اضغط لتغيير الصورة أو الأفاتار" : ""}"
                  ${canEditThis || m.id === currentAdmin.id ? `onclick="openAdminAvatarModal('${escapeJs(m.id)}')"` : "disabled"}>
                  ${getAdminAvatarHtml(m, 36)}
                </button>
                <div>
                  <div class="d-flex align-items-center gap-1 flex-wrap"><span class="fw-bold">${escapeHtml(m.name)}</span><span class="badge ${role.badgeClass}" style="font-size:0.68rem;">${role.label}</span></div>
                  <div class="small text-muted" dir="ltr">${escapeHtml(m.email || "@" + (m.username || ""))}</div>
                </div>
              </div>
            </td>
            <td>${scopeBadge}</td>
            <td class="small text-muted">${escapeHtml(permSummary)}</td>
            <td><span class="badge ${isActive ? "bg-success bg-opacity-10 text-success" : "bg-danger bg-opacity-10 text-danger"} rounded-pill px-3">${isActive ? "نشط" : "موقوف"}</span></td>
            <td>${actionsCell}</td>
          </tr>`;
      })
      .join("");
  }

  const supSel = document.getElementById("supStatsAdminSelect");
  if (supSel) {
    const prev = supSel.value || "all";
    supSel.innerHTML =
      '<option value="all">جميع أعضاء الفريق والمشرفين</option>' +
      allAdmins
        .map(
          (a) =>
            `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} (${SVU_ADMIN_AUTH.getRoleInfo(a).label})</option>`,
        )
        .join("");
    supSel.value = prev;
  }
  renderSupervisorStats();

  if (
    window.SVU_ADMIN_PRO &&
    typeof window.SVU_ADMIN_PRO.renderCommissionsTable === "function"
  ) {
    window.SVU_ADMIN_PRO.renderCommissionsTable();
  }
}

function renderSupervisorStats() {
  if (!SVU_ADMIN_AUTH.isOwner()) return;
  const selectedId =
    document.getElementById("supStatsAdminSelect")?.value || "all";
  const fromDate = document.getElementById("supStatsFromDate")?.value || "";
  const toDate = document.getElementById("supStatsToDate")?.value || "";

  const allOrders = SVU_DB.getOrders().filter((o) => {
    if (o.status === "cancelled") return false;
    const d = getLocalDateIso(o.createdAt);
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  });

  const admins =
    selectedId === "all"
      ? SVU_ADMIN_AUTH.getAdmins()
      : SVU_ADMIN_AUTH.getAdmins().filter((a) => a.id === selectedId);
  const compute = (list) => {
    let inProg = 0,
      done = 0,
      overdue = 0,
      doneValue = 0,
      rSum = 0,
      rCnt = 0;
    list.forEach((o) => {
      if (o.status === "done") {
        done += 1;
        doneValue += getOrderFinancials(o).paidAmount;
      } else {
        inProg += 1;
        if (getDaysRemaining(o.deadline) < 0) overdue += 1;
      }
      if (o.rating) {
        rSum += Number(o.rating);
        rCnt += 1;
      }
    });
    return {
      assigned: list.length,
      inProg,
      done,
      overdue,
      doneValue,
      avgRating: rCnt ? (rSum / rCnt).toFixed(1) : null,
      rCnt,
    };
  };

  let totA = 0,
    totP = 0,
    totD = 0,
    totV = 0;
  const rowsHtml = admins
    .map((adm) => {
      const st = compute(allOrders.filter((o) => o.assignedAdminId === adm.id));
      totA += st.assigned;
      totP += st.inProg;
      totD += st.done;
      totV += st.doneValue;
      const role = SVU_ADMIN_AUTH.getRoleInfo(adm);
      return `<tr><td><div class="d-flex align-items-center gap-2">${getAdminAvatarHtml(adm, 32)}<div><div class="fw-bold">${escapeHtml(adm.name)}</div><span class="badge ${role.badgeClass}" style="font-size:0.65rem;">${role.label}</span></div></div></td><td class="fw-bold">${st.assigned}</td><td class="text-info fw-semibold">${st.inProg}</td><td class="text-success fw-bold">${st.done}</td><td>${st.overdue > 0 ? `<span class="badge bg-danger">${st.overdue}</span>` : '<span class="text-muted">0</span>'}</td><td>${st.avgRating ? `<span class="badge bg-warning text-dark">${st.avgRating}/5 (${st.rCnt})</span>` : '<span class="text-muted">—</span>'}</td><td class="fw-bold text-primary text-nowrap">${formatPrice(st.doneValue)}</td></tr>`;
    })
    .join("");

  let unassignedRow = "";
  if (selectedId === "all") {
    const ust = compute(allOrders.filter((o) => !o.assignedAdminId));
    unassignedRow = `<tr class="table-light"><td class="text-muted fw-semibold">طلبات غير مسندة بعد</td><td>${ust.assigned}</td><td>${ust.inProg}</td><td>${ust.done}</td><td>${ust.overdue}</td><td>${ust.avgRating ? `${ust.avgRating}/5` : "—"}</td><td class="text-nowrap">${formatPrice(ust.doneValue)}</td></tr>`;
  }

  const summaryEl = document.getElementById("supStatsSummaryRow");
  if (summaryEl) {
    const ratePct = totA > 0 ? Math.round((totD / totA) * 100) : 0;
    summaryEl.innerHTML = [
      { lbl: "الطلبات المسندة", val: totA, cls: "text-primary" },
      { lbl: "قيد التنفيذ", val: totP, cls: "text-info" },
      {
        lbl: "المكتملة (نسبة الإنجاز)",
        val: `${totD} (${ratePct}%)`,
        cls: "text-success",
      },
      {
        lbl: "قيمة المنجز المحصّل",
        val: formatPrice(totV),
        cls: "text-primary",
      },
    ]
      .map(
        (c) =>
          `<div class="col-6 col-md-3"><div class="p-2 px-3 bg-light border rounded-3 text-center"><div class="text-muted" style="font-size:0.74rem;">${c.lbl}</div><div class="fw-bold ${c.cls} mt-1">${escapeHtml(String(c.val))}</div></div></div>`,
      )
      .join("");
  }

  const tbody = document.getElementById("supStatsTableBody");
  if (tbody) {
    tbody.innerHTML =
      rowsHtml + unassignedRow ||
      '<tr><td colspan="7" class="text-center py-4 text-muted">لا توجد بيانات للعرض.</td></tr>';
  }
}

function editTeamMember(adminId) {
  const m = SVU_ADMIN_AUTH.getAdmins().find((a) => a.id === adminId);
  if (!m || SVU_ADMIN_AUTH.isFounder(m)) return;
  if (SVU_ADMIN_AUTH.isCoOwner(m) && !SVU_ADMIN_AUTH.isFounder()) return;
  setVal("teamEditId", m.id);
  setVal("teamNameInput", m.name || "");
  setVal("teamUserInput", m.email || m.username || "");
  const passEl = document.getElementById("teamPassInput");
  if (passEl) {
    passEl.value = "";
    passEl.required = false;
    passEl.placeholder = "اتركه فارغاً للإبقاء على كلمة المرور الحالية";
  }
  setVal("teamCommType", m.commissionType === "fixed" ? "fixed" : "percent");
  setVal("teamCommValue", Number(m.commissionValue || 0));
  const activeChk = document.getElementById("teamActiveCheck");
  if (activeChk) activeChk.checked = m.active !== false;
  const roleSel = document.getElementById("teamRoleSelect");
  if (roleSel) {
    roleSel.value = SVU_ADMIN_AUTH.isCoOwner(m) ? "co_owner" : "supervisor";
    toggleEl("teamPermsWrapper", roleSel.value !== "co_owner");
  }
  const p = m.permissions || {};
  setVal("perm_ordersScope", p.ordersScope === "all" ? "all" : "assigned");
  PERM_CHECKBOX_KEYS.forEach((k) => {
    const el = document.getElementById("perm_" + k);
    if (el) el.checked = Boolean(p[k]);
  });
  const t = document.getElementById("teamFormTitle");
  if (t) {
    t.innerHTML =
      '<i class="bi bi-pencil-square me-1"></i> تعديل حساب وصلاحيات العضو';
  }
  document.getElementById("teamCancelEditBtn")?.classList.remove("d-none");
}

function resetTeamForm() {
  document.getElementById("teamMemberForm")?.reset();
  setVal("teamEditId", "");
  setVal("teamRoleSelect", "supervisor");
  setVal("teamCommType", "percent");
  setVal("teamCommValue", "0");
  const passEl = document.getElementById("teamPassInput");
  if (passEl) {
    passEl.required = true;
    passEl.placeholder = "6 أحرف أو أرقام على الأقل";
  }
  toggleEl("teamPermsWrapper", true);
  Object.entries({
    teamActiveCheck: true,
    perm_viewOrders: true,
    perm_manageOrderWork: true,
    perm_viewOverview: true,
  }).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.checked = val;
  });
  setVal("perm_ordersScope", "assigned");
  const t = document.getElementById("teamFormTitle");
  if (t) {
    t.innerHTML =
      '<i class="bi bi-person-plus-fill me-1"></i> إضافة عضو فريق / مشرف جديد';
  }
  document.getElementById("teamCancelEditBtn")?.classList.add("d-none");
}

async function toggleTeamMember(adminId) {
  const res = await SVU_ADMIN_AUTH.toggleTeamMemberActive(adminId);
  if (!res.ok) return showToast(res.error, "danger");
  playNotificationSound("status");
  showToast(
    res.admin.active ? "تم تفعيل الحساب." : "تم إيقاف الحساب.",
    res.admin.active ? "success" : "warning",
  );
  renderTeamSection();
}

async function deleteTeamMember(adminId, name) {
  const ok = await svuConfirm({
    title: "حذف حساب من الفريق",
    message: `هل أنت متأكد من حذف حساب "${name}" نهائياً؟`,
    confirmText: "نعم، حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;
  const res = await SVU_ADMIN_AUTH.deleteTeamMember(adminId);
  if (!res.ok) return showToast(res.error, "danger");
  playNotificationSound("status");
  showToast("تم حذف الحساب بنجاح.", "warning");
  renderTeamSection();
}

/* ---------------------------------------------------------
10. النوافذ المنبثقة (التفاصيل + المحفظة + الملاحظات السرية + رفع الحل + بوابة الجودة)
   --------------------------------------------------------- */
function ensureSolutionReadyEmailOption() {
  const solModal = document.getElementById("uploadSolutionModal");
  if (!solModal || document.getElementById("solSendReadyEmailWrap")) return;
  const doneChk = document.getElementById("solMarkDoneCheck");
  const anchor = doneChk
    ? doneChk.closest(".form-check") || doneChk.parentElement
    : null;
  const wrap = document.createElement("div");
  wrap.id = "solSendReadyEmailWrap";
  wrap.className = "form-check mt-2 p-2 px-3 bg-light border rounded-3";
  wrap.innerHTML = `
    <input class="form-check-input" type="checkbox" id="solSendReadyEmailCheck" checked />
    <label class="form-check-label small fw-semibold" for="solSendReadyEmailCheck"><i class="bi bi-envelope-check-fill text-primary me-1"></i> إرسال إشعار فوري إلى بريد الطالب بجهوزية الحل</label>
    <div id="solSendReadyEmailHint" class="text-muted mt-1" style="font-size:0.74rem;"></div>`;
  if (anchor?.parentElement) anchor.insertAdjacentElement("afterend", wrap);
  else solModal.querySelector(".modal-body")?.appendChild(wrap);
}

function initModalsAndHandlers() {
  const detEl = document.getElementById("orderDetailsModal");
  const stuEl = document.getElementById("studentProfileAdminModal");
  const solEl = document.getElementById("uploadSolutionModal");
  const zoomEl = document.getElementById("imageZoomModal");
  if (detEl) orderDetailsModal = new bootstrap.Modal(detEl);
  if (stuEl) studentProfileAdminModal = new bootstrap.Modal(stuEl);
  if (solEl) uploadSolutionModal = new bootstrap.Modal(solEl);
  if (zoomEl) imageZoomModal = new bootstrap.Modal(zoomEl);

  ensureSolutionReadyEmailOption();

  document
    .getElementById("stuWalletApplyBtn")
    ?.addEventListener("click", async () => {
      if (
        !currentStudentModalId ||
        !SVU_ADMIN_AUTH.hasPermission("manageStudents")
      ) {
        return;
      }
      const actionType =
        document.getElementById("stuWalletActionType")?.value || "credit";
      const rawAmount = Number(
        document.getElementById("stuWalletAmountInput")?.value || 0,
      );
      const reason =
        document.getElementById("stuWalletReasonInput")?.value.trim() ||
        (actionType === "credit"
          ? "إضافة رصيد من إدارة المنصة"
          : "خصم رصيد من إدارة المنصة");
      if (!rawAmount || rawAmount <= 0) {
        return showToast("يرجى إدخال مبلغ صحيح أكبر من صفر.", "warning");
      }
      const delta = actionType === "debit" ? -rawAmount : rawAmount;
      const res = await SVU_AUTH.adjustStudentWallet(
        currentStudentModalId,
        delta,
        reason,
        { type: actionType },
      );
      if (!res.ok) {
        return showToast(res.error || "تعذر تنفيذ الحركة.", "danger");
      }

      setVal("stuWalletAmountInput", "");
      setVal("stuWalletReasonInput", "");
      renderStudentModalWallet(res.student);
      renderStudentsTable();
      svuVibrate(25);
      playNotificationSound("success");
      showToast(
        actionType === "credit"
          ? `تم إضافة ${formatPrice(rawAmount)} إلى محفظة الطالب بنجاح!`
          : `تم خصم ${formatPrice(rawAmount)} من محفظة الطالب بنجاح.`,
        "success",
      );
    });

  document
    .getElementById("saveStudentPrivilegesBtn")
    ?.addEventListener("click", async () => {
      if (!currentStudentModalId) return;
      const oldStu = SVU_AUTH.getStudents().find(
        (s) => s.id === currentStudentModalId,
      );
      const allowDeposit = Boolean(
        document.getElementById("stuPrivAllowDeposit")?.checked,
      );
      const depositPercent = Number(
        document.getElementById("stuPrivDepositPercent")?.value || 50,
      );
      const res = await SVU_AUTH.updateStudentPrivileges(
        currentStudentModalId,
        {
          allowDeposit,
          depositPercent,
          personalDiscountType:
            document.getElementById("stuPrivDiscType")?.value || "fixed",
          personalDiscountValue: Number(
            document.getElementById("stuPrivDiscValue")?.value || 0,
          ),
          personalDiscountNote:
            document.getElementById("stuPrivDiscNote")?.value.trim() || "",
        },
      );
      if (!res.ok) return showToast(res.error, "danger");
      if (oldStu && !oldStu.allowDeposit && allowDeposit) {
        SVU_NOTIFICATIONS.sendToStudents({
          targetType: "student",
          targetValue: currentStudentModalId,
          category: "payment",
          title: "تم تفعيل ميزة الدفع بالعربون لحسابك!",
          message: `أصبح بإمكانك الآن اختيار الدفع على دفعتين (عربون ${depositPercent}% + المتبقي عند الجهوزية) عند تقديم طلب جديد.`,
          url: "order-request.html",
        });
      }
      svuVibrate(25);
      playNotificationSound("success");
      showToast("تم حفظ امتيازات هذا الطالب بنجاح!", "success");
      renderStudentsTable();
    });

  const addNoteHandler = () => {
    if (!currentDetailOrderId) return;
    const input = document.getElementById("detailNewInternalNoteInput");
    const txt = input ? input.value.trim() : "";
    if (!txt) return;
    SVU_DB.addInternalNote(currentDetailOrderId, txt);
    if (input) input.value = "";
    renderOrderInternalNotes(SVU_DB.getOrderById(currentDetailOrderId));
    renderOrdersTable();
    showToast("تمت إضافة الملاحظة السرية للفريق فقط.", "info");
  };
  document
    .getElementById("detailAddInternalNoteBtn")
    ?.addEventListener("click", addNoteHandler);
  document
    .getElementById("detailNewInternalNoteInput")
    ?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addNoteHandler();
      }
    });

  const detailWaBtn = document.getElementById("detailWhatsappBtn");
  if (detailWaBtn) {
    if (!document.getElementById("detailReadyReminderBtn")) {
      const remBtn = document.createElement("button");
      remBtn.type = "button";
      remBtn.id = "detailReadyReminderBtn";
      remBtn.className = "btn btn-warning text-dark fw-bold btn-sm";
      remBtn.innerHTML =
        '<i class="bi bi-bell-fill me-1"></i> تذكير بجاهزية الخدمة';
      remBtn.addEventListener("click", () => {
        if (currentDetailOrderId) {
          sendReadyServiceReminder(currentDetailOrderId);
        }
      });
      detailWaBtn.insertAdjacentElement("beforebegin", remBtn);
    }
    if (!document.getElementById("detailEmailBtn")) {
      const emailBtn = document.createElement("button");
      emailBtn.type = "button";
      emailBtn.id = "detailEmailBtn";
      emailBtn.className = "btn btn-outline-info fw-bold btn-sm d-none";
      emailBtn.innerHTML =
        '<i class="bi bi-envelope-fill me-1"></i> مراسلة بالإيميل';
      emailBtn.addEventListener("click", () => {
        if (currentDetailOrderId) openAdminEmailForOrder(currentDetailOrderId);
      });
      detailWaBtn.insertAdjacentElement("afterend", emailBtn);
    }
  }

  document
    .getElementById("saveOrderDetailBtn")
    ?.addEventListener("click", () => {
      if (!currentDetailOrderId) return;
      const oid = currentDetailOrderId;
      const oldOrder = SVU_DB.getOrderById(oid);
      if (!oldOrder) return;
      const oldFin = getOrderFinancials(oldOrder);
      const updates = {};
      const actions = [];

      let nextPrice = oldFin.totalPrice;
      if (SVU_ADMIN_AUTH.hasPermission("editOrderPrice")) {
        const newPrice = Number(
          document.getElementById("detailPriceInput")?.value || 0,
        );
        if (newPrice !== oldFin.totalPrice) {
          nextPrice = newPrice;
          updates.price = newPrice;
          actions.push(`تعديل السعر إلى ${formatPrice(newPrice)}`);
        }
      }
      if (
        SVU_ADMIN_AUTH.hasPermission("editOrderPrice") ||
        SVU_ADMIN_AUTH.hasPermission("reviewPayments")
      ) {
        const newPaid = Math.min(
          nextPrice,
          Math.max(
            0,
            Number(
              document.getElementById("detailPaidAmountInput")?.value || 0,
            ),
          ),
        );
        if (newPaid !== oldFin.paidAmount) {
          updates.paidAmount = newPaid;
          actions.push(
            `تحديث المدفوع فعلياً إلى ${formatPrice(newPaid)} (المتبقي: ${formatPrice(Math.max(0, nextPrice - newPaid))})`,
          );
        }
      }
      if (SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) {
        const newStatus = document.getElementById("detailStatusSelect")?.value;
        if (newStatus && newStatus !== oldOrder.status) {
          updates.status = newStatus;
          if (
            oldOrder.paymentPlan !== "deposit" &&
            ["paid", "progress", "done"].includes(newStatus) &&
            typeof updates.paidAmount === "undefined" &&
            oldFin.paidAmount === 0
          ) {
            updates.paidAmount = nextPrice;
          }
          actions.push(
            `تغيير الحالة إلى "${SVU_STATUSES[newStatus]?.label || newStatus}"`,
          );
        }
      }
      if (SVU_ADMIN_AUTH.hasPermission("assignOrders")) {
        const newAdminId =
          document.getElementById("detailAssignedAdminSelect")?.value || "";
        if (newAdminId !== (oldOrder.assignedAdminId || "")) {
          const adm = SVU_ADMIN_AUTH.getAdmins().find(
            (a) => a.id === newAdminId,
          );
          updates.assignedAdminId = adm ? adm.id : "";
          updates.assignedAdminName = adm ? adm.name : "";
          actions.push(
            adm ? `إسناد الطلب إلى ${adm.name}` : "إلغاء إسناد الطلب",
          );
        }
      }

      // إغلاق نافذة التفاصيل أولاً حتى لا تتداخل مع بوابة فحص الجودة إن فُتحت
      orderDetailsModal?.hide();

      if (actions.length > 0) {
        SVU_DB.updateOrder(oid, updates, actions.join(" • "));
        const after = SVU_DB.getOrderById(oid);
        const gated = updates.status === "done" && after && after.status !== "done";
        if (!gated) {
          if (updates.status) {
            showStatusPopupNotification(
              updates.status,
              oid,
              "تم حفظ التعديلات وتحديث حالة الطلب.",
            );
          } else {
            playNotificationSound("status");
            showToast(`تم تحديث بيانات الطلب ${oid} بنجاح.`, "success");
          }
        }
      }
      renderAllAdminViews();
    });

  document.getElementById("solFileInput")?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return (uploadedSolutionDataUrl = "");
    if (file.size > 600 * 1024) {
      showToast(
        "حجم الملف أكبر من 600KB. يُفضّل رفعه على Google Drive ولصق الرابط هنا.",
        "warning",
      );
      e.target.value = "";
      return (uploadedSolutionDataUrl = "");
    }
    setVal("solFileNameInput", file.name);
    const reader = new FileReader();
    reader.onload = (ev) => (uploadedSolutionDataUrl = ev.target.result);
    reader.readAsDataURL(file);
  });

  document.getElementById("saveSolutionBtn")?.addEventListener("click", () => {
    if (
      !currentSolutionOrderId ||
      !SVU_ADMIN_AUTH.hasPermission("manageOrderWork")
    ) {
      return;
    }
    const oid = currentSolutionOrderId;
    const targetOrder = SVU_DB.getOrderById(oid);
    const studentEmail = getStudentEmailForOrder(targetOrder);
    const sendEmailChk = document.getElementById("solSendReadyEmailCheck");
    const shouldSendReadyEmail = Boolean(
      sendEmailChk && sendEmailChk.checked && studentEmail,
    );
    const fileName =
      document.getElementById("solFileNameInput").value.trim() ||
      `${oid}_Solution.pdf`;
    const externalLink = document.getElementById("solLinkInput").value.trim();
    const markDone = document.getElementById("solMarkDoneCheck").checked;
    const updates = {
      solutionFileName: fileName,
      solutionLink: externalLink || uploadedSolutionDataUrl || "#",
    };
    if (markDone) updates.status = "done";

    uploadSolutionModal?.hide();

    // تعليق إرسال البريد مؤقتاً في حال اعترضت بوابة الجودة الإجبارية التحويل إلى "done"
    if (shouldSendReadyEmail && markDone) {
      _pendingReadyEmailAfterGate[oid] = {
        email: studentEmail,
        fileName: fileName,
      };
    }

    SVU_DB.updateOrder(
      oid,
      updates,
      `رفع الحل النهائي (${fileName})${markDone ? " وتجهيز الطلب للاستلام" : ""}`,
    );

    const afterOrder = SVU_DB.getOrderById(oid);
    const gatedByQuality =
      markDone && afterOrder && afterOrder.status !== "done";

    if (!gatedByQuality) {
      delete _pendingReadyEmailAfterGate[oid];
      const finAfter = getOrderFinancials(afterOrder || targetOrder);
      showStatusPopupNotification(
        markDone ? "done" : "progress",
        oid,
        finAfter.isDownloadLocked
          ? `تم رفع الحل! التحميل مقفول تلقائياً حتى يسدّد الطالب المتبقي (${formatPrice(finAfter.remainingAmount)}).`
          : "تم رفع الحل النهائي بنجاح وتجهيزه للطالب!",
      );
      if (shouldSendReadyEmail && targetOrder) {
        sendOrderReadyEmailNotice(afterOrder || targetOrder, studentEmail, fileName);
      }
    }

    renderAllAdminViews();
  });
}

function renderOrderInternalNotes(order) {
  const listEl = document.getElementById("detailInternalNotesList");
  if (!listEl || !order) return;
  const notes = Array.isArray(order.internalNotes) ? order.internalNotes : [];
  const currentAdm = SVU_ADMIN_AUTH.getCurrentAdmin();
  const isOwner = SVU_ADMIN_AUTH.isOwner(currentAdm);
  listEl.innerHTML =
    notes.length === 0
      ? '<div class="text-muted small">لا توجد ملاحظات داخلية سرية لهذا الطلب بعد.</div>'
      : notes
          .map((n) => {
            const canDel = isOwner || (currentAdm && currentAdm.id === n.byId);
            return `<div class="d-flex justify-content-between align-items-start gap-2 py-2 border-bottom"><div><div class="fw-semibold">${escapeHtml(n.text)}</div><div class="text-muted" style="font-size:0.72rem;"><i class="bi bi-person-fill me-1"></i>${escapeHtml(n.byName || "مشرف")} (${escapeHtml(n.byRole || "")}) • ${formatArabicDateTime(n.at)}</div></div>${canDel ? `<button type="button" class="btn btn-sm btn-link text-danger p-0" onclick="deleteOrderInternalNote('${escapeJs(order.id)}', '${escapeJs(n.id)}')"><i class="bi bi-x-lg"></i></button>` : ""}</div>`;
          })
          .join("");
}

function deleteOrderInternalNote(orderId, noteId) {
  SVU_DB.deleteInternalNote(orderId, noteId);
  renderOrderInternalNotes(SVU_DB.getOrderById(orderId));
  renderOrdersTable();
}

function toggleManualDownloadUnlock(orderId) {
  if (!SVU_ADMIN_AUTH.hasPermission("reviewPayments")) return;
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;
  const nextVal = !Boolean(order.unlockDownloadOverride);
  SVU_DB.updateOrder(
    orderId,
    { unlockDownloadOverride: nextVal },
    nextVal
      ? "فك قفل تحميل الحل استثنائياً قبل سداد المتبقي"
      : "إعادة قفل تحميل الحل حتى سداد المتبقي",
  );
  showToast(
    nextVal
      ? "تم فك قفل التحميل للطالب استثنائياً."
      : "تم إعادة قفل التحميل حتى سداد المتبقي.",
    "info",
  );
  openOrderDetailsModal(orderId);
  renderOrdersTable();
}

function openOrderDetailsModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order || !SVU_ADMIN_AUTH.canSeeOrder(order)) return;
  currentDetailOrderId = order.id;

  const progName = SVU_PROGRAMS[order.program]?.name || order.program;
  const srvName = getOrderServiceDisplayName(order);
  const payName =
    SVU_PAYMENT_METHODS[order.paymentMethod]?.name || order.paymentMethod;
  const studentEmail = getStudentEmailForOrder(order);
  const fin = getOrderFinancials(order);

  const detailIdEl = document.getElementById("detailOrderId");
  if (detailIdEl) {
    detailIdEl.textContent = order.id;
    detailIdEl.style.cursor = "pointer";
    detailIdEl.onclick = () =>
      svuCopyText(order.id, `تم نسخ رقم الطلب ${order.id}`);
  }

  setTextMulti(["detailStudentName"], order.studentName || "-");
  setTextMulti(["detailStudentId"], order.studentId || "خارج التطبيق");
  setTextMulti(["detailStudentPhone", "detailPhone"], order.phone || "-");
  setTextMulti(["detailProgram"], progName || "-");
  setTextMulti(["detailService"], srvName || "-");
  setTextMulti(["detailCourseCode"], order.courseCode || "-");
  setTextMulti(["detailDeadline"], formatArabicDate(order.deadline));

  const briefLines =
    Array.isArray(order.briefDetails) && order.briefDetails.length
      ? "\n\n— مواصفات الطلب الذكي —\n" +
        order.briefDetails.map((b) => `• ${b.label}: ${b.value}`).join("\n")
      : "";
  setTextMulti(
    ["detailDetails", "detailNotes"],
    (order.details || order.notes || "لا توجد ملاحظات إضافية.") + briefLines,
  );
  setTextMulti(["detailTaskFile"], order.taskFileName || "-");
  setTextMulti(["detailPaymentMethod", "detailPayMethod"], payName || "-");
  setTextMulti(["detailPaymentRef", "detailPayRef"], order.paymentRef || "-");

  const finBox = document.getElementById("detailFinancialSummaryBox");
  if (finBox) {
    const canRevPay = SVU_ADMIN_AUTH.hasPermission("reviewPayments");
    const extras = [];
    if (order.couponCode) {
      extras.push(
        `كود حسم: <strong>${escapeHtml(order.couponCode)}</strong> (-${formatPrice(order.couponDiscount || 0)})`,
      );
    }
    if (Number(order.personalDiscountApplied || 0) > 0) {
      extras.push(
        `حسم خاص بالطالب: -${formatPrice(order.personalDiscountApplied)}`,
      );
    }
    if (Number(order.loyaltyDiscountApplied || 0) > 0) {
      extras.push(
        `خصم رتبة الولاء: -${formatPrice(order.loyaltyDiscountApplied)}`,
      );
    }
    if (Number(order.walletUsed || 0) > 0) {
      extras.push(`مسدّد من المحفظة: ${formatPrice(order.walletUsed)}`);
    }
    if (Number(order.exchangeRateAtOrder || 0) > 0) {
      extras.push(
        `سعر الصرف وقت الطلب: <span dir="ltr">1$ = ${Number(order.exchangeRateAtOrder).toLocaleString("en-US")}</span>`,
      );
    }

    const secPayHtml = fin.hasPendingSecondPayment
      ? `<div class="alert alert-success py-2 px-3 mt-2 mb-0 d-flex flex-wrap align-items-center justify-content-between gap-2"><div><strong><i class="bi bi-cash-coin me-1"></i> وصل إشعار الدفعة الثانية!</strong> رقم الحوالة: <strong dir="ltr">${escapeHtml(order.secondPaymentRef || "-")}</strong>${order.secondPaymentImage ? `<button type="button" class="btn btn-link btn-sm p-0 ms-2" onclick="openZoomImage('${escapeJs(order.secondPaymentImage)}')">معاينة الصورة</button>` : ""}</div>${canRevPay ? `<button type="button" class="btn btn-success btn-sm fw-bold" onclick="approveSecondPayment('${escapeJs(order.id)}', ${fin.remainingAmount})">تأكيد استلام ${formatPrice(fin.remainingAmount)} وفتح التحميل</button>` : ""}</div>`
      : "";
    const lockCtrlHtml =
      fin.remainingAmount > 0 && order.status === "done" && canRevPay
        ? `<div class="mt-2 pt-2 border-top d-flex flex-wrap align-items-center justify-content-between gap-2"><span class="${fin.isDownloadLocked ? "text-danger fw-bold" : "text-warning-emphasis fw-bold"}"><i class="bi ${fin.isDownloadLocked ? "bi-lock-fill" : "bi-unlock-fill"} me-1"></i>${fin.isDownloadLocked ? "التحميل مقفول تلقائياً لوجود مبلغ متبقٍ." : "تم فك قفل التحميل استثنائياً."}</span><button type="button" class="btn btn-sm ${fin.isDownloadLocked ? "btn-outline-warning text-dark" : "btn-outline-danger"} fw-bold" onclick="toggleManualDownloadUnlock('${escapeJs(order.id)}')">${fin.isDownloadLocked ? "فك قفل التحميل استثنائياً" : "إعادة قفل التحميل"}</button></div>`
        : "";

    finBox.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div><span class="badge ${fin.isDepositPlan ? "bg-warning text-dark" : "bg-primary"} me-1">${fin.isDepositPlan ? `عربون (${fin.depositPercent}%)` : "دفع كامل"}</span> الإجمالي: <strong class="text-primary">${formatDualPriceHtml(fin.totalPrice, order.exchangeRateAtOrder)}</strong></div>
        <div class="d-flex flex-wrap gap-3"><span>المدفوع فعلياً: <strong class="text-success">${formatPrice(fin.paidAmount)}</strong></span><span>المتبقي: <strong class="${fin.remainingAmount > 0 ? "text-danger" : "text-muted"}">${formatPrice(fin.remainingAmount)}</strong></span></div>
      </div>
      ${extras.length ? `<div class="text-muted mt-2" style="font-size:0.78rem;">${extras.join(" • ")}</div>` : ""}${secPayHtml}${lockCtrlHtml}`;
  }

  const receiptImg = document.getElementById("detailReceiptImg");
  const noReceipt = document.getElementById("detailNoReceipt");
  if (receiptImg) {
    if (order.receiptImage) {
      receiptImg.src = order.receiptImage;
      receiptImg.classList.remove("d-none");
      receiptImg.onclick = () => openZoomImage(order.receiptImage);
      noReceipt?.classList.add("d-none");
    } else {
      receiptImg.src = "";
      receiptImg.classList.add("d-none");
      noReceipt?.classList.remove("d-none");
    }
  }

  const priceInput = document.getElementById("detailPriceInput");
  if (priceInput) {
    priceInput.value = fin.totalPrice;
    priceInput.disabled = !SVU_ADMIN_AUTH.hasPermission("editOrderPrice");
  }
  const paidInput = document.getElementById("detailPaidAmountInput");
  if (paidInput) {
    paidInput.value = fin.paidAmount;
    paidInput.disabled =
      !SVU_ADMIN_AUTH.hasPermission("editOrderPrice") &&
      !SVU_ADMIN_AUTH.hasPermission("reviewPayments");
  }
  const statusSel = document.getElementById("detailStatusSelect");
  if (statusSel) {
    statusSel.value = order.status || "pending";
    statusSel.disabled = !SVU_ADMIN_AUTH.hasPermission("manageOrderWork");
  }
  const assignSel = document.getElementById("detailAssignedAdminSelect");
  if (assignSel) {
    assignSel.innerHTML =
      '<option value="">— غير مسنَد —</option>' +
      SVU_ADMIN_AUTH.getActiveAdmins()
        .map(
          (a) =>
            `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`,
        )
        .join("");
    assignSel.value = order.assignedAdminId || "";
    assignSel.disabled = !SVU_ADMIN_AUTH.hasPermission("assignOrders");
  }

  setVal("detailNewInternalNoteInput", "");
  renderOrderInternalNotes(order);

  if (
    window.SVU_ADMIN_PRO &&
    typeof window.SVU_ADMIN_PRO.syncOrderDetailsExtras === "function"
  ) {
    window.SVU_ADMIN_PRO.syncOrderDetailsExtras(order);
  }
  if (typeof renderOrderDetailV3Bar === "function") {
    renderOrderDetailV3Bar();
  }

  const historyEl =
    document.getElementById("detailHistoryList") ||
    document.getElementById("detailOrderHistory");
  if (historyEl) {
    const ratingBlock = order.rating
      ? `<div class="alert alert-warning py-2 px-3 small mb-2"><strong><i class="bi bi-star-fill me-1"></i> تقييم الطالب: ${order.rating}/5</strong>${order.ratingComment ? `<div class="mt-1">"${escapeHtml(order.ratingComment)}"</div>` : ""}</div>`
      : "";
    const histItems = Array.isArray(order.history) ? order.history : [];
    historyEl.innerHTML =
      ratingBlock +
      (histItems.length
        ? histItems
            .map(
              (h) =>
                `<div class="border-bottom py-2 small"><div class="fw-semibold">${escapeHtml(h.action)}</div><div class="text-muted" style="font-size:0.75rem;">بواسطة: ${escapeHtml(h.byName || "النظام")} • ${formatArabicDateTime(h.at)}</div></div>`,
            )
            .join("")
        : '<div class="text-muted small py-2">لا توجد حركات مسجلة بعد.</div>');
  }

  const waBtn = document.getElementById("detailWhatsappBtn");
  if (waBtn) {
    waBtn.href = `https://wa.me/${formatWhatsAppPhone(order.phone)}?text=${encodeURIComponent(`مرحباً ${order.studentName}، معك إدارة منصة ${SVU_CONFIG.brandName} بخصوص طلبك رقم ${order.id} (${order.courseCode}).`)}`;
  }
  toggleEl("detailEmailBtn", Boolean(studentEmail));
  toggleEl("detailReadyReminderBtn", order.status !== "cancelled");
  orderDetailsModal?.show();
}

function openUploadSolutionModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order || !SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) return;
  ensureSolutionReadyEmailOption();
  currentSolutionOrderId = order.id;
  uploadedSolutionDataUrl = "";
  setText("solModalOrderId", order.id);
  setVal("solFileNameInput", order.solutionFileName || "");
  setVal(
    "solLinkInput",
    order.solutionLink && !order.solutionLink.startsWith("data:")
      ? order.solutionLink
      : "",
  );
  const fileIn = document.getElementById("solFileInput");
  if (fileIn) fileIn.value = "";
  const doneChk = document.getElementById("solMarkDoneCheck");
  if (doneChk) doneChk.checked = true;

  const studentEmail = getStudentEmailForOrder(order);
  const emailChk = document.getElementById("solSendReadyEmailCheck");
  const emailHint = document.getElementById("solSendReadyEmailHint");
  if (emailChk && emailHint) {
    emailChk.disabled = !studentEmail;
    emailChk.checked = Boolean(studentEmail);
    emailHint.innerHTML = studentEmail
      ? `سيُرسل الإشعار تلقائياً إلى: <strong dir="ltr" class="text-primary">${escapeHtml(studentEmail)}</strong>`
      : "لا يوجد بريد إلكتروني مسجّل لهذا الطالب.";
  }
  uploadSolutionModal?.show();
}

function openZoomImage(src) {
  const img = document.getElementById("zoomedImageTarget");
  if (!img || !src) return;
  img.src = src;
  imageZoomModal?.show();
}

/* ---------------------------------------------------------
11. المزامنة اللحظية وإشعارات الأدمن وتحديثات v2.0 + v3.0
   --------------------------------------------------------- */
function initLiveSyncListener() {
  window.addEventListener("svu:orders-updated", (e) => {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    const detail = e.detail || {};
    const added = Array.isArray(detail.addedOrders) ? detail.addedOrders : [];
    const changes = Array.isArray(detail.statusChanges)
      ? detail.statusChanges
      : [];

    // إرسال إيميل جهوزية الحل المعلّق فور اجتياز بوابة فحص الجودة (Quality Gate)
    Object.keys(_pendingReadyEmailAfterGate).forEach((oid) => {
      const ord = SVU_DB.getOrderById(oid);
      if (ord && ord.status === "done") {
        const job = _pendingReadyEmailAfterGate[oid];
        delete _pendingReadyEmailAfterGate[oid];
        sendOrderReadyEmailNotice(ord, job.email, job.fileName);
      }
    });

    if (!detail.isLocal && added.length > 0) {
      added.forEach((order) => {
        if (!SVU_ADMIN_AUTH.canSeeOrder(order)) return;
        lastAddedOrderIds[order.id] = true;
        setTimeout(() => {
          delete lastAddedOrderIds[order.id];
        }, 6500);

        svuVibrate([40, 30, 60]);
        playNotificationSound("success");
        showToast(
          `طالب: ${order.studentName} • مادة: ${order.courseCode || "-"} (${formatPrice(order.price)})`,
          "success",
          `وصل طلب جديد ${order.id}!`,
        );
        SVU_PUSH.sendSystemNotification(
          `طلب جديد ${order.id} - ${SVU_CONFIG.brandName}`,
          `${order.studentName} — ${order.courseCode || ""}`,
          "./admin.html",
          true,
        );
      });
    } else if (!detail.isLocal) {
      changes.forEach((ch) => {
        if (!SVU_ADMIN_AUTH.canSeeOrder(ch.order)) return;
        const st = SVU_STATUSES[ch.newStatus];
        showStatusPopupNotification(
          ch.newStatus,
          ch.order.id,
          `تغيّرت حالة الطلب إلى "${st ? st.label : ch.newStatus}" (${ch.order.studentName}).`,
        );
      });
    }

    renderAllAdminViews();

    if (
      currentDetailOrderId &&
      document.getElementById("orderDetailsModal")?.classList.contains("show")
    ) {
      const liveOrd = SVU_DB.getOrderById(currentDetailOrderId);
      if (liveOrd && window.SVU_ADMIN_PRO?.syncOrderDetailsExtras) {
        window.SVU_ADMIN_PRO.syncOrderDetailsExtras(liveOrd);
      }
      if (typeof renderOrderDetailV3Bar === "function") {
        renderOrderDetailV3Bar();
      }
    }
  });

  window.addEventListener("svu:students-updated", (e) => {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    renderAllAdminViews();
    if (!e.detail?.isLocal && SVU_ADMIN_AUTH.hasPermission("viewStudents")) {
      playNotificationSound("status");
      showToast("تم تسجيل طالب جديد أو تحديث بيانات طالب للتو.", "info");
    }
  });
  window.addEventListener("svu:admin-notifications-updated", () => {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    updateAdminNotificationsBadges();
    if (currentActiveSection === "notifications") renderNotificationsSection();
  });
  window.addEventListener("svu:student-notifications-updated", () => {
    if (
      SVU_ADMIN_AUTH.getCurrentAdmin() &&
      currentActiveSection === "notifications"
    ) {
      renderNotificationsSection();
    }
  });
  window.addEventListener("svu:settings-updated", () => {
    if (currentActiveSection === "settings") loadPaymentSettingsIntoForm();
  });
  window.addEventListener("svu:catalog-updated", () => {
    if (SVU_ADMIN_AUTH.getCurrentAdmin()) renderAllAdminViews();
  });
  window.addEventListener("svu:app-stats-updated", () => {
    if (SVU_ADMIN_AUTH.getCurrentAdmin()) renderAdminAppStatsStrip();
  });

  [
    "svu:v2-content-updated",
    "svu:v2-exams-updated",
    "svu:v2-portfolio-updated",
    "svu:v2-community-updated",
    "svu:v3-maintenance-updated",
    "svu:v3-quotes-updated",
    "svu:v3-audit-updated",
    "svu:v3-insights-updated",
  ].forEach((evtName) => {
    window.addEventListener(evtName, () => {
      if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
      renderOverviewSection();
      if (currentActiveSection === "payments") renderPaymentsSection();
      if (currentActiveSection === "catalog") renderCatalogSection();
      if (window.SVU_ADMIN_PRO?.renderAll) window.SVU_ADMIN_PRO.renderAll();
    });
  });
}

/* ---------------------------------------------------------
12. تصدير الجداول إلى Excel (CSV)
   --------------------------------------------------------- */
function bindExcelExportButtons() {
  [
    ["exportOrdersBtn", exportOrdersToExcel],
    ["exportStudentsBtn", exportStudentsToExcel],
  ].forEach(([id, fn]) => {
    const btn = document.getElementById(id);
    if (btn && !btn.getAttribute("onclick")) btn.addEventListener("click", fn);
  });
}

function downloadCsvFile(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.map(esc).join(","),
    ...rows.map((r) => r.map(esc).join(",")),
  ].join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportOrdersToExcel() {
  if (!SVU_ADMIN_AUTH.hasPermission("exportExcel")) {
    return showToast("ليس لديك صلاحية التصدير.", "warning");
  }
  const headers = [
    "رقم الطلب",
    "المصدر",
    "اسم الطالب",
    "الرقم الجامعي",
    "الهاتف",
    "البريد الإلكتروني",
    "الفرع",
    "الخدمة",
    "المادة",
    "موعد التسليم",
    "الإجمالي",
    "المدفوع فعلياً",
    "المتبقي",
    "كود الحسم",
    "عرض سعر خاص",
    "الحالة",
    "طريقة الدفع",
    "رقم الإشعار",
    "المشرف",
    "التقييم",
    "تاريخ الإنشاء",
  ];
  const rows = SVU_ADMIN_AUTH.getVisibleOrders().map((o) => {
    const fin = getOrderFinancials(o);
    return [
      o.id,
      o.isManualOrder ? "طلب يدوي / واتساب" : "التطبيق",
      o.studentName,
      o.studentId || "خارج التطبيق",
      o.phone,
      getStudentEmailForOrder(o),
      SVU_PROGRAMS[o.program]?.name || o.program,
      getOrderServiceDisplayName(o),
      o.courseCode,
      o.deadline,
      fin.totalPrice,
      fin.paidAmount,
      fin.remainingAmount,
      o.couponCode || "",
      o.quoteId || "",
      SVU_STATUSES[o.status]?.label || o.status,
      SVU_PAYMENT_METHODS[o.paymentMethod]?.name || o.paymentMethod,
      o.paymentRef || "",
      o.assignedAdminName || "",
      o.rating ? `${o.rating}/5` : "",
      formatArabicDateTime(o.createdAt),
    ];
  });
  downloadCsvFile(
    `SVU_Orders_${getLocalDateIso(new Date())}.csv`,
    headers,
    rows,
  );
  playNotificationSound("success");
  showToast("تم تصدير جدول الطلبات بنجاح.", "success");
}

function exportStudentsToExcel() {
  if (!SVU_ADMIN_AUTH.hasPermission("exportExcel")) {
    return showToast("ليس لديك صلاحية التصدير.", "warning");
  }
  const headers = [
    "الاسم الكامل",
    "الرقم الجامعي",
    "الفرع",
    "رتبة الولاء",
    "رصيد المحفظة",
    "الواتساب",
    "البريد الإلكتروني",
    "عدد الطلبات",
    "إجمالي المدفوع",
    "المتبقي بذمّته",
    "نظام العربون",
    "الحالة",
    "تاريخ التسجيل",
  ];
  const rows = SVU_AUTH.getStudents().map((s) => {
    const st = SVU_AUTH.getStudentStats(s);
    const rank = getStudentLoyaltyRank(s);
    return [
      s.fullName,
      s.studentId,
      SVU_PROGRAMS[s.program]?.name || s.program,
      rank?.tier?.name || "مستجد",
      st ? st.walletBalance : 0,
      s.phone,
      s.email || "",
      st ? st.totalOrders : 0,
      st ? st.totalPaid : 0,
      st ? st.totalRemaining : 0,
      s.allowDeposit ? `مفعّل (${s.depositPercent || 50}%)` : "لا",
      s.status === "suspended" ? "مجمّد" : "نشط",
      formatArabicDate(s.createdAt),
    ];
  });
  downloadCsvFile(
    `SVU_Students_${getLocalDateIso(new Date())}.csv`,
    headers,
    rows,
  );
  playNotificationSound("success");
  showToast("تم تصدير قائمة الطلاب بنجاح.", "success");
}

/* ---------------------------------------------------------
13. أدوات البحث الدقيق والتنسيق العامة
   --------------------------------------------------------- */
function normalizeArabicDigits(str) {
  return String(str || "").replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d)),
  );
}

function matchesAdminOrderSearch(order, rawQuery, searchBy) {
  const q = normalizeArabicDigits(rawQuery).trim().toLowerCase();
  if (!q) return true;
  const orderId = normalizeArabicDigits(order.id).trim().toLowerCase();
  const sName = normalizeArabicDigits(order.studentName).toLowerCase();
  const sId = normalizeArabicDigits(order.studentId).toLowerCase();
  const course = normalizeArabicDigits(order.courseCode).toLowerCase();
  const phone = normalizeArabicDigits(order.phone).replace(/[^\d]/g, "");
  const qPhone = q.replace(/[^\d]/g, "");
  const payRef = normalizeArabicDigits(order.paymentRef).toLowerCase();
  const guestTok = String(order.guestToken || "").toLowerCase();
  const quoteId = String(order.quoteId || "").toLowerCase();
  const srvTitle = String(order.customServiceTitle || "").toLowerCase();

  switch (searchBy) {
    case "id": {
      const cleanNum = q.replace(/^#/, "");
      return orderId === "#" + cleanNum || orderId === q;
    }
    case "studentName":
      return sName.includes(q);
    case "studentId":
      return sId.includes(q);
    case "course":
      return course.includes(q);
    case "phone":
      return qPhone
        ? phone.includes(qPhone)
        : normalizeArabicDigits(order.phone).toLowerCase().includes(q);
    case "paymentRef":
      return payRef.includes(q);
    default:
      return (
        orderId.includes(q) ||
        sName.includes(q) ||
        sId.includes(q) ||
        course.includes(q) ||
        payRef.includes(q) ||
        guestTok.includes(q) ||
        quoteId.includes(q) ||
        srvTitle.includes(q) ||
        (qPhone && phone.includes(qPhone))
      );
  }
}

function matchesAdminStudentSearch(student, rawQuery, searchBy) {
  const q = normalizeArabicDigits(rawQuery).trim().toLowerCase();
  if (!q) return true;
  const sName = normalizeArabicDigits(student.fullName).toLowerCase();
  const sId = normalizeArabicDigits(student.studentId).toLowerCase();
  const email = String(student.email || "")
    .trim()
    .toLowerCase();
  const phone = normalizeArabicDigits(student.phone).replace(/[^\d]/g, "");
  const qPhone = q.replace(/[^\d]/g, "");

  if (searchBy === "name") return sName.includes(q);
  if (searchBy === "studentId") return sId.includes(q);
  if (searchBy === "email") return email.includes(q);
  if (searchBy === "phone") {
    return qPhone
      ? phone.includes(qPhone)
      : normalizeArabicDigits(student.phone).toLowerCase().includes(q);
  }
  return (
    sName.includes(q) ||
    sId.includes(q) ||
    email.includes(q) ||
    (qPhone && phone.includes(qPhone))
  );
}

function buildDeadlineHtml(deadlineStr, status) {
  const formatted = formatArabicDate(deadlineStr);
  if (status === "done" || status === "cancelled") {
    return `<span class="small text-muted">${formatted}</span>`;
  }
  const days = getDaysRemaining(deadlineStr);
  if (days < 0) {
    return `<div class="small fw-semibold">${formatted}</div><span class="badge bg-danger">تجاوز الموعد</span>`;
  }
  if (days <= 3) {
    return `<div class="small fw-semibold text-danger">${formatted}</div><span class="badge bg-danger bg-opacity-75">عاجل (${days} يوم)</span>`;
  }
  return `<div class="small fw-semibold">${formatted}</div><span class="text-muted" style="font-size:0.74rem;">متبقي ${days} يوم</span>`;
}

function formatWhatsAppPhone(phone) {
  const digits = String(phone || "").replace(/[^\d]/g, "");
  if (digits.startsWith("09") && digits.length === 10) {
    return "963" + digits.slice(1);
  }
  if (digits.startsWith("00")) return digits.slice(2);
  return digits;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeJs(str) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'");
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function setTextMulti(ids, val) {
  ids.forEach((id) => setText(id, val));
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

function toggleEl(id, show) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle("d-none", !show);
}

function compressImageToDataURL(file, maxWidth = 650, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------------------------------------------------------
14. الصورة الشخصية والأفاتار للمالكين والمشرفين
   --------------------------------------------------------- */
let _adminAvatarTargetId = null;
let _adminAvatarDraft = { type: "initials", value: "" };

function syncAdminAvatarUI(adminObj) {
  const admin = adminObj || SVU_ADMIN_AUTH.getCurrentAdmin();
  if (!admin || typeof getAdminAvatarHtml !== "function") return;

  const topbarBtn = document.querySelector(".admin-topbar .dropdown > button");
  if (topbarBtn) {
    let slot = document.getElementById("adminTopbarAvatarSlot");
    if (!slot) {
      const oldIcon = topbarBtn.querySelector("i.bi-person-circle");
      slot = document.createElement("span");
      slot.id = "adminTopbarAvatarSlot";
      slot.className = "d-inline-flex align-items-center";
      if (oldIcon) oldIcon.replaceWith(slot);
      else topbarBtn.prepend(slot);
    }
    slot.innerHTML = getAdminAvatarHtml(admin, 32);
  }

  const topbarMenu = document.querySelector(".admin-topbar .dropdown-menu");
  if (topbarMenu && !document.getElementById("topbarChangeAvatarItem")) {
    const li = document.createElement("li");
    li.id = "topbarChangeAvatarItem";
    li.innerHTML =
      '<button type="button" class="dropdown-item small py-2" onclick="openAdminAvatarModal()">' +
      '<i class="bi bi-camera-fill text-warning me-1"></i> تغيير صورتي الشخصية / الأفاتار</button>';
    topbarMenu.prepend(li);
  }

  const mobileBadge = document.querySelector(
    ".svu-app-header .svu-app-brand-badge",
  );
  if (mobileBadge) {
    mobileBadge.innerHTML = getAdminAvatarHtml(admin, 38);
    mobileBadge.style.cssText =
      "background:transparent;padding:0;border:none;cursor:pointer;";
    mobileBadge.title = "اضغط لتغيير صورتك أو الأفاتار";
    if (!mobileBadge.dataset.avatarBound) {
      mobileBadge.dataset.avatarBound = "1";
      mobileBadge.addEventListener("click", () => openAdminAvatarModal());
    }
  }

  const offcanvasBadge = document.querySelector(
    "#adminMobileSidebar .svu-app-brand-badge",
  );
  if (offcanvasBadge) {
    offcanvasBadge.innerHTML = getAdminAvatarHtml(admin, 40);
    offcanvasBadge.style.cssText =
      "background:transparent;padding:0;border:none;cursor:pointer;";
    if (!offcanvasBadge.dataset.avatarBound) {
      offcanvasBadge.dataset.avatarBound = "1";
      offcanvasBadge.addEventListener("click", () => {
        bootstrap.Offcanvas.getInstance(
          document.getElementById("adminMobileSidebar"),
        )?.hide();
        openAdminAvatarModal();
      });
    }
  }

  const offcanvasBody = document.querySelector(
    "#adminMobileSidebar .offcanvas-body",
  );
  if (
    offcanvasBody &&
    !document.getElementById("mobileSidebarChangeAvatarBtn")
  ) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "mobileSidebarChangeAvatarBtn";
    btn.className = "btn btn-outline-warning btn-sm w-100 rounded-3";
    btn.innerHTML =
      '<i class="bi bi-camera-fill me-1"></i> تغيير صورتي / الأفاتار';
    btn.addEventListener("click", () => {
      bootstrap.Offcanvas.getInstance(
        document.getElementById("adminMobileSidebar"),
      )?.hide();
      openAdminAvatarModal();
    });
    const hr = offcanvasBody.querySelector("hr");
    if (hr) hr.insertAdjacentElement("afterend", btn);
    else offcanvasBody.appendChild(btn);
  }

  const ownerHeading = document.getElementById("ownerCredsHeading");
  if (ownerHeading && ownerHeading.parentElement) {
    let wrap = document.getElementById("ownerSelfAvatarTrigger");
    if (!wrap) {
      wrap = document.createElement("button");
      wrap.type = "button";
      wrap.id = "ownerSelfAvatarTrigger";
      wrap.className =
        "btn btn-sm btn-outline-primary rounded-3 d-inline-flex align-items-center gap-2 fw-semibold";
      wrap.addEventListener("click", () => openAdminAvatarModal());
      ownerHeading.parentElement.appendChild(wrap);
    }
    wrap.innerHTML = `${getAdminAvatarHtml(admin, 26)}<span>تغيير صورتي</span>`;
  }
}

function openAdminAvatarModal(targetAdminId) {
  const current = SVU_ADMIN_AUTH.getCurrentAdmin();
  if (!current) return;

  const target = targetAdminId
    ? SVU_ADMIN_AUTH.getAdmins().find((a) => a.id === targetAdminId)
    : current;
  if (!target) return;

  _adminAvatarTargetId = target.id;
  _adminAvatarDraft = {
    type: target.avatarType || "initials",
    value: target.avatarValue || "",
  };

  const renderPreview = () => {
    const box = document.getElementById("admAvPreviewBox");
    if (!box) return;
    box.innerHTML = getAdminAvatarHtml(
      Object.assign({}, target, {
        avatarType: _adminAvatarDraft.type,
        avatarValue: _adminAvatarDraft.value,
      }),
      74,
    );
    document.querySelectorAll(".adm-preset-av-btn").forEach((btn) => {
      const sel =
        _adminAvatarDraft.type === "preset" &&
        _adminAvatarDraft.value === btn.dataset.preset;
      btn.style.outline = sel ? "3px solid #f59e0b" : "none";
      btn.style.transform = sel ? "scale(1.07)" : "none";
    });
  };

  let modalEl = document.getElementById("adminAvatarPickerModal");
  if (!modalEl) {
    const presetsHtml = SVU_AVATAR_PRESETS.map(
      (p) =>
        `<button type="button" class="btn p-0 border-0 rounded-3 adm-preset-av-btn" data-preset="${escapeHtml(p.id)}" title="${escapeHtml(p.label)}" style="transition:transform 0.15s;">${getStudentAvatarHtml({ avatarType: "preset", avatarValue: p.id }, 42)}</button>`,
    ).join("");

    modalEl = document.createElement("div");
    modalEl.id = "adminAvatarPickerModal";
    modalEl.className = "modal fade";
    modalEl.tabIndex = -1;
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <form id="adminAvatarPickerForm" class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          <div class="modal-header bg-primary text-white border-0 py-3">
            <h6 class="modal-title fw-bold mb-0">
              <i class="bi bi-camera-fill text-warning me-2"></i>
              تغيير الصورة الشخصية — <span id="admAvTargetName"></span>
            </h6>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <div class="d-flex align-items-center gap-3 p-3 bg-light border rounded-4 mb-3">
              <div id="admAvPreviewBox"></div>
              <div class="flex-grow-1">
                <div class="fw-bold small mb-2">ارفع صورة من جهازك أو اختر أفاتار:</div>
                <div class="d-flex flex-wrap gap-2">
                  <label for="admAvFileInput" class="btn btn-primary btn-sm fw-bold mb-0" style="cursor:pointer;">
                    <i class="bi bi-upload me-1"></i> رفع صورة شخصية
                  </label>
                  <input type="file" id="admAvFileInput" accept="image/*" class="d-none" />
                  <button type="button" id="admAvResetInitialsBtn" class="btn btn-outline-secondary btn-sm">
                    حرف الاسم
                  </button>
                </div>
              </div>
            </div>
            <div class="small fw-semibold text-muted mb-2">أو اختر أفاتار جاهز:</div>
            <div class="d-flex flex-wrap gap-2">${presetsHtml}</div>
          </div>
          <div class="modal-footer border-top py-3">
            <button type="button" class="btn btn-light border btn-sm" data-bs-dismiss="modal">إلغاء</button>
            <button type="submit" id="admAvSaveBtn" class="btn btn-accent fw-bold px-4 btn-sm">
              <i class="bi bi-check2-circle me-1"></i> حفظ الصورة
            </button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(modalEl);

    modalEl.querySelectorAll(".adm-preset-av-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        svuVibrate(15);
        _adminAvatarDraft = { type: "preset", value: btn.dataset.preset };
        renderPreview();
      });
    });

    document
      .getElementById("admAvResetInitialsBtn")
      .addEventListener("click", () => {
        _adminAvatarDraft = { type: "initials", value: "" };
        renderPreview();
      });

    document
      .getElementById("admAvFileInput")
      .addEventListener("change", (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        compressImageToDataURL(file, 180, 0.72)
          .then((dataUrl) => {
            _adminAvatarDraft = { type: "photo", value: dataUrl };
            renderPreview();
          })
          .catch(() => showToast("تعذر قراءة الصورة المختارة.", "warning"));
      });

    document
      .getElementById("adminAvatarPickerForm")
      .addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("admAvSaveBtn");
        const oldHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-1"></span> جاري الحفظ...';
        try {
          const res = await SVU_ADMIN_AUTH.updateAdminAvatar(
            _adminAvatarTargetId,
            _adminAvatarDraft.type,
            _adminAvatarDraft.value,
          );
          if (!res.ok) {
            playNotificationSound("error");
            return showToast(res.error, "danger");
          }
          bootstrap.Modal.getOrCreateInstance(modalEl).hide();
          svuVibrate(25);
          playNotificationSound("success");
          showToast("تم حفظ الصورة الشخصية بنجاح!", "success");
          renderAllAdminViews();
        } finally {
          btn.disabled = false;
          btn.innerHTML = oldHtml;
        }
      });
  }

  setText("admAvTargetName", target.name);
  renderPreview();
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}
/* === نهاية ملف admin.js (الإصدار v3.0 المحصّن الكامل) === */