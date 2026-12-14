/* =========================================================
   منصة المرشد الأكاديمي (SVU) - منطق لوحة تحكم الأدمن (admin.js)
   ========================================================= */

const SVU_ADMIN_EMAIL_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwNNDd_ewnc9P-pokM9Swi0EUbOHrH5qFpBMHoJrIX-PL8EpsZAWPbKI8UmwTaflmIP/exec";
const SVU_PLATFORM_SENDER_EMAIL_KEY = "svu_platform_sender_email_v1";

let currentDetailOrderId = null;
let currentSolutionOrderId = null;
let currentEmailContext = null;
let uploadedSolutionDataUrl = "";
let pendingBarcodeDataUrl = null;
let currentActiveSection = "overview";

// حالة مستقلة تماماً لفلترة الإيرادات بالتاريخ (لا تتداخل مع أي فلتر آخر)
let revenueFilterFrom = "";
let revenueFilterTo = "";

let orderDetailsModal = null;
let uploadSolutionModal = null;
let imageZoomModal = null;
let adminEmailModal = null;

document.addEventListener("DOMContentLoaded", async () => {
  renderAdminInitialSkeletons();

  if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready) {
    await SVU_CLOUD.ready;
  }

  initAdminLockScreen();
  populateProgramFilters();
  initNavigationEvents();
  initModalsAndHandlers();
  initPaymentSettingsForm();
  initCatalogHandlers();
  initTeamHandlers();
  initLiveSyncListener();
  initAdminNetworkIndicator();
  bindExcelExportButtons();

  if (SVU_ADMIN_AUTH.getCurrentAdmin()) {
    unlockAdminDashboard(false);
  }
});

/* ---------------------------------------------------------
0. التحميل الهيكلي (Skeleton) + الترحيب بالوقت + إحصائيات التحميل الحية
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

  const targets = [
    ["urgentDeadlinesBody", 6, 3],
    ["ordersTableBody", 8, 4],
    ["studentsTableBody", 8, 3],
  ];

  targets.forEach(([id, cols, count]) => {
    const el = document.getElementById(id);
    if (el && el.children.length === 0) {
      el.innerHTML = buildRows(cols, count);
    }
  });
}

function getPublicPlatformUrl(pageName) {
  const isLocal = ["localhost", "127.0.0.1", ""].includes(
    window.location.hostname,
  );
  if (isLocal) {
    return `https://academic-advisor-a.github.io/${pageName}`;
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
          <span class="badge bg-primary bg-opacity-10 text-primary p-2 rounded-3">
            <i class="bi bi-phone-fill fs-5"></i>
          </span>
          <div>
            <div class="fw-bold small">إحصائيات صفحة تحميل التطبيق</div>
            <div class="text-muted" style="font-size:0.74rem;">
              الإصدار المنشور حالياً: <strong id="adminAppVersionLabel" class="text-primary">v1.0</strong>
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

  const rawVer = String(SVU_CONFIG.appVersion || "1.0").trim();
  const formattedVer = rawVer.toLowerCase().startsWith("v")
    ? rawVer
    : "v" + rawVer;
  setText("adminAppVersionLabel", formattedVer);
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
1. شاشة القفل والدخول والخروج وتطبيق الصلاحيات
   --------------------------------------------------------- */
function initAdminLockScreen() {
  const loginForm = document.getElementById("adminLoginForm");
  const errorBox = document.getElementById("adminLoginError");
  const toggleBtn = document.getElementById("toggleAdminPassBtn");
  const passInput = document.getElementById("adminPassword");

  if (toggleBtn && passInput) {
    toggleBtn.addEventListener("click", () => {
      const isHidden = passInput.type === "password";
      passInput.type = isHidden ? "text" : "password";
      toggleBtn.innerHTML = isHidden
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      errorBox.classList.add("d-none");

      const user = document.getElementById("adminUsername").value.trim();
      const pass = passInput.value;
      const res = SVU_ADMIN_AUTH.login(user, pass);

      if (!res.ok) {
        errorBox.textContent = res.error;
        errorBox.classList.remove("d-none");
        svuVibrate([40, 30, 40]);
        playNotificationSound("error");
        return;
      }

      svuVibrate(35);
      playNotificationSound("success");
      unlockAdminDashboard(true);
    });
  }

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

      SVU_ADMIN_AUTH.logout();
      document.getElementById("adminDashboardApp").classList.add("d-none");
      document.getElementById("adminLockScreen").classList.remove("d-none");
      if (passInput) passInput.value = "";
      showToast("تم قفل لوحة التحكم بنجاح.", "info");
    });
  });
}

function unlockAdminDashboard(showWelcomeToast) {
  const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
  if (!admin) return;

  document.getElementById("adminLockScreen").classList.add("d-none");
  document.getElementById("adminDashboardApp").classList.remove("d-none");

  SVU_PUSH.syncCurrentIdentity();
  SVU_PUSH.requestPermission();

  applyAdminIdentityAndPermissions();
  ensureAdminGreetingAndLiveBar();
  switchAdminSection(getFirstAllowedSection());

  if (showWelcomeToast !== false) {
    const greet = getTimeGreeting(admin.name);
    showToast(greet.fullText, "success", "تم فتح لوحة التحكم");
  }
}

function applyAdminIdentityAndPermissions() {
  const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
  if (!admin) return;
  const isOwner = SVU_ADMIN_AUTH.isOwner(admin);

  document.querySelectorAll(".current-admin-name-label").forEach((el) => {
    el.textContent = admin.name;
  });

  const userEl = document.getElementById("currentAdminUsernameLabel");
  if (userEl) userEl.textContent = "@" + admin.username;

  document.querySelectorAll(".current-admin-role-badge").forEach((el) => {
    el.textContent = isOwner ? "المالك" : "مشرف";
    el.classList.toggle("bg-danger", isOwner);
    el.classList.toggle("bg-primary", !isOwner);
  });

  toggleEl("topbarOwnerTeamItem", isOwner);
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

  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    const perm = btn.dataset.perm;
    const allowed = perm ? SVU_ADMIN_AUTH.hasPermission(perm, admin) : true;
    btn.classList.toggle("d-none", !allowed);
  });

  const canExcel = SVU_ADMIN_AUTH.hasPermission("exportExcel", admin);
  document.querySelectorAll(".excel-export-btn").forEach((btn) => {
    btn.classList.toggle("d-none", !canExcel);
  });
}

function getFirstAllowedSection() {
  const order = [
    ["overview", "viewOverview"],
    ["orders", "viewOrders"],
    ["payments", "reviewPayments"],
    ["students", "viewStudents"],
    ["catalog", "manageCatalog"],
    ["settings", "editPaymentSettings"],
    ["team", "manageTeam"],
  ];
  const found = order.find(([, perm]) => SVU_ADMIN_AUTH.hasPermission(perm));
  return found ? found[0] : "overview";
}

function getPermForSection(sectionName) {
  const map = {
    overview: "viewOverview",
    orders: "viewOrders",
    payments: "reviewPayments",
    students: "viewStudents",
    catalog: "manageCatalog",
    settings: "editPaymentSettings",
    team: "manageTeam",
  };
  return map[sectionName] || "viewOverview";
}

/* ---------------------------------------------------------
2. التنقل بين أقسام اللوحة + قوائم البحث المستقلة + التحديث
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
    all: "بحث شامل في الطلبات...",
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
      if (offcanvasEl) {
        bootstrap.Offcanvas.getInstance(offcanvasEl)?.hide();
      }
    });
  });

  document.getElementById("refreshAdminBtn")?.addEventListener("click", () => {
    svuVibrate(20);
    renderAllAdminViews();
    showToast("تم تحديث جميع البيانات بنجاح.", "info");
  });

  // قائمة معيار البحث في جدول الطلبات (مستقلة تماماً عن فلترة الإيرادات)
  const ordersSearchInput = document.getElementById("ordersSearchInput");
  const ordersSearchBy = injectSearchByDropdown(
    ordersSearchInput,
    "ordersSearchBy",
    `
      <option value="id">رقم الطلب</option>
      <option value="studentName">اسم الطالب</option>
      <option value="studentId">الرقم الجامعي</option>
      <option value="course">المادة</option>
      <option value="phone">رقم الواتساب</option>
      <option value="paymentRef">رقم الإشعار</option>
      <option value="all">الكل</option>
    `,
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
      const statusSel = document.getElementById("ordersStatusFilter");
      const progSel = document.getElementById("ordersProgramFilter");
      if (statusSel) statusSel.value = "all";
      if (progSel) progSel.value = "all";
      renderOrdersTable();
    });

  // قائمة معيار البحث في جدول الطلاب
  const studentsSearchInput = document.getElementById("studentsSearchInput");
  const studentsSearchBy = injectSearchByDropdown(
    studentsSearchInput,
    "studentsSearchBy",
    `
      <option value="name">اسم الطالب</option>
      <option value="studentId">الرقم الجامعي</option>
      <option value="phone">رقم الواتساب</option>
      <option value="email">البريد الإلكتروني</option>
      <option value="all">الكل</option>
    `,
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

  if (sectionName === "settings") {
    loadPaymentSettingsIntoForm();
  } else if (sectionName === "catalog") {
    renderCatalogSection();
  } else if (sectionName === "team") {
    renderTeamSection();
  } else {
    renderAllAdminViews();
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
  if (SVU_ADMIN_AUTH.hasPermission("manageCatalog")) renderCatalogSection();
  if (SVU_ADMIN_AUTH.isOwner()) renderTeamSection();
}

/* ---------------------------------------------------------
3. النظرة العامة + فلترة الإيرادات المستقلة بالتاريخ + أقرب المواعيد
   --------------------------------------------------------- */
function getLocalDateIso(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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
      <div class="fw-bold small text-success">
        <i class="bi bi-calendar-range me-1"></i> فلترة الإيرادات حسب الفترة الزمنية (مستقلة تماماً)
      </div>
      <div class="btn-group btn-group-sm" role="group">
        <button type="button" id="revPresetTodayBtn" class="btn btn-outline-success">اليوم</button>
        <button type="button" id="revPresetMonthBtn" class="btn btn-outline-success">هذا الشهر</button>
        <button type="button" id="revPresetAllBtn" class="btn btn-outline-secondary">الكل</button>
      </div>
    </div>
    <div class="row g-2 align-items-end">
      <div class="col-sm-4">
        <label for="revDateFromInput" class="form-label small text-muted mb-1">من تاريخ</label>
        <input type="date" id="revDateFromInput" class="form-control form-control-sm" />
      </div>
      <div class="col-sm-4">
        <label for="revDateToInput" class="form-label small text-muted mb-1">إلى تاريخ</label>
        <input type="date" id="revDateToInput" class="form-control form-control-sm" />
      </div>
      <div class="col-sm-4">
        <div class="bg-white border rounded-3 px-3 py-2 text-center">
          <div id="revFilteredLabel" class="text-muted" style="font-size:0.72rem;">إجمالي الإيرادات (كل الفترات)</div>
          <div id="revFilteredAmount" class="fw-bold text-success fs-6">0</div>
          <div id="revFilteredMeta" class="text-muted" style="font-size:0.7rem;">0 طلب مدفوع ومؤكد</div>
        </div>
      </div>
    </div>`;

  (revCard.querySelector(".card-body") || revCard).appendChild(box);

  const fromInput = document.getElementById("revDateFromInput");
  const toInput = document.getElementById("revDateToInput");

  const applyRange = (fromVal, toVal) => {
    revenueFilterFrom = fromVal || "";
    revenueFilterTo = toVal || "";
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
    const firstDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    applyRange(firstDay, getLocalDateIso(now));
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

  const confirmed = SVU_ADMIN_AUTH.getVisibleOrders().filter((o) =>
    ["paid", "progress", "done"].includes(o.status),
  );

  const matching = confirmed.filter((o) => {
    const orderDay = getLocalDateIso(o.createdAt);
    if (!orderDay) return false;
    if (revenueFilterFrom && orderDay < revenueFilterFrom) return false;
    if (revenueFilterTo && orderDay > revenueFilterTo) return false;
    return true;
  });

  const total = matching.reduce((sum, o) => sum + Number(o.price || 0), 0);
  amountEl.textContent = formatPrice(total);
  metaEl.textContent = `${matching.length} طلب مدفوع ومؤكد`;

  if (revenueFilterFrom && revenueFilterTo) {
    labelEl.textContent =
      revenueFilterFrom === revenueFilterTo
        ? `إيرادات يوم ${revenueFilterFrom}`
        : `من ${revenueFilterFrom} إلى ${revenueFilterTo}`;
  } else if (revenueFilterFrom) {
    labelEl.textContent = `الإيرادات من ${revenueFilterFrom} حتى اليوم`;
  } else if (revenueFilterTo) {
    labelEl.textContent = `الإيرادات حتى ${revenueFilterTo}`;
  } else {
    labelEl.textContent = "إجمالي الإيرادات (كل الفترات)";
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

  const pendingCount = orders.filter((o) => o.status === "pending").length;
  const confirmedRevenue = orders
    .filter((o) => ["paid", "progress", "done"].includes(o.status))
    .reduce((sum, o) => sum + Number(o.price || 0), 0);

  setText(
    "kpiToday",
    orders.filter((o) => getLocalDateIso(o.createdAt) === todayStr).length,
  );
  setText("kpiPending", pendingCount);
  setText(
    "kpiProgress",
    orders.filter((o) => o.status === "paid" || o.status === "progress").length,
  );
  setText("kpiDone", orders.filter((o) => o.status === "done").length);
  setText(
    "kpiCancelled",
    orders.filter((o) => o.status === "cancelled").length,
  );
  setText("kpiStudents", students.length);
  setText("kpiRevenue", formatPrice(confirmedRevenue));

  if (SVU_ADMIN_AUTH.hasPermission("viewRevenue")) {
    ensureIndependentRevenueDateFilter();
    renderFilteredRevenueStats();
  }

  document.querySelectorAll(".pending-payments-badge").forEach((badge) => {
    badge.textContent = pendingCount;
    badge.classList.toggle("d-none", pendingCount === 0);
  });

  const urgentBody = document.getElementById("urgentDeadlinesBody");
  if (!urgentBody) return;

  const activeOrders = orders
    .filter((o) => o.status !== "done" && o.status !== "cancelled")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 5);

  if (activeOrders.length === 0) {
    urgentBody.innerHTML =
      '<tr><td colspan="6" class="text-center py-4 text-muted">لا توجد طلبات نشطة حالياً.</td></tr>';
    return;
  }

  urgentBody.innerHTML = activeOrders
    .map((o) => {
      const st = SVU_STATUSES[o.status] || SVU_STATUSES.pending;
      const srvName = SVU_SERVICES[o.service]?.name || o.service;
      return `
        <tr>
          <td>
            <span class="badge bg-primary svu-copy-id-btn" title="اضغط للنسخ"
              onclick="svuCopyText('${escapeJs(o.id)}', 'تم نسخ رقم الطلب ${escapeJs(o.id)}')">
              ${escapeHtml(o.id)}
            </span>
          </td>
          <td>
            <div class="fw-bold">${escapeHtml(o.studentName)}</div>
            <small class="text-muted">${escapeHtml(o.studentId)}</small>
          </td>
          <td>
            <div class="fw-semibold">${escapeHtml(o.courseCode)}</div>
            <small class="text-muted">${escapeHtml(srvName)}</small>
          </td>
          <td>${buildDeadlineHtml(o.deadline, o.status)}</td>
          <td><span class="badge ${st.badgeClass} rounded-pill px-3 py-2">${st.label}</span></td>
          <td>
            <button type="button" class="btn btn-sm btn-outline-primary"
              onclick="openOrderDetailsModal('${escapeJs(o.id)}')">
              <i class="bi bi-eye"></i> فتح
            </button>
          </td>
        </tr>`;
    })
    .join("");
}

/* ---------------------------------------------------------
4. جدول الطلبات الواردة + الإسناد + زر التذكير + مراسلة الإيميل
   --------------------------------------------------------- */
function getStudentEmailForOrder(order) {
  if (!order) return "";
  if (order.email && String(order.email).trim()) {
    return String(order.email).trim();
  }
  const students = SVU_AUTH.getStudents();
  const matched = students.find(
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
  const srvName = SVU_SERVICES[order.service]?.name || order.service;
  const waPhone = formatWhatsAppPhone(order.phone);
  const msg = [
    `مرحباً ${order.studentName}،`,
    `نود إعلامك بأن خدمتك في الطلب رقم (${order.id}) لمادة (${order.courseCode} - ${srvName}) قد أصبحت جاهزة للاستلام الآن عبر منصة ${SVU_CONFIG.brandName}.`,
    'يمكنك الدخول إلى قسم "متابعة طلباتي" داخل التطبيق لتحميل الحل النهائي مباشرة.',
    "مع تمنياتنا لك بالتوفيق والنجاح!",
  ].join("\n");
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
}

function sendReadyServiceReminder(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;

  svuVibrate(25);
  window.open(buildReadyReminderWhatsAppUrl(order), "_blank");

  SVU_DB.updateOrder(
    orderId,
    { lastReminderSentAt: new Date().toISOString() },
    `إرسال رسالة تذكير للطالب بجاهزية الخدمة (رقم الطلب ${order.id})`,
  );
  showToast(
    `تم فتح رسالة تذكير بجاهزية الطلب ${order.id} عبر واتساب.`,
    "success",
  );
}

async function sendOrderReadyEmailNotice(order, studentEmail, fileName) {
  if (!order || !studentEmail) return;

  const srvName =
    SVU_SERVICES[order.service]?.name || order.service || "الخدمة الأكاديمية";
  const dashboardUrl = getPublicPlatformUrl("student-dashboard.html");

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
        dashboardUrl: dashboardUrl,
      }),
    });

    if (!response.ok) throw new Error("HTTP error");
    const result = await response.json();
    if (!result || result.status !== "success") {
      throw new Error((result && result.message) || "Email error");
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
      "تم حفظ الحل بنجاح، لكن تعذر إرسال إشعار البريد الإلكتروني. يمكنك مراسلة الطالب يدوياً.",
      "warning",
    );
  }
}

function renderOrdersTable() {
  const allOrders = SVU_ADMIN_AUTH.getVisibleOrders();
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

  const rawQuery = (
    document.getElementById("ordersSearchInput")?.value || ""
  ).trim();
  const searchMode = document.getElementById("ordersSearchBy")?.value || "id";
  const statusFilter =
    document.getElementById("ordersStatusFilter")?.value || "all";
  const programFilter =
    document.getElementById("ordersProgramFilter")?.value || "all";

  const filtered = allOrders
    .filter((o) => {
      const matchStatus = statusFilter === "all" || o.status === statusFilter;
      const matchProg = programFilter === "all" || o.program === programFilter;
      const matchQuery =
        !rawQuery || matchesAdminOrderSearch(o, rawQuery, searchMode);
      return matchStatus && matchProg && matchQuery;
    })
    .sort((a, b) => {
      const weight = (st) => (st === "done" ? 2 : st === "cancelled" ? 3 : 1);
      const diff = weight(a.status) - weight(b.status);
      return diff !== 0 ? diff : new Date(a.deadline) - new Date(b.deadline);
    });

  setText("ordersCountLabel", `${filtered.length} طلب`);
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
      const srvName = SVU_SERVICES[o.service]?.name || o.service;
      const st = SVU_STATUSES[o.status] || SVU_STATUSES.pending;
      const waPhone = formatWhatsAppPhone(o.phone);
      const studentEmail = getStudentEmailForOrder(o);
      const waMsg = encodeURIComponent(
        `مرحباً ${o.studentName}، معك إدارة منصة ${SVU_CONFIG.brandName} بخصوص طلبك رقم ${o.id} (${o.courseCode}).`,
      );

      const assignCellHtml = canAssign
        ? `<select class="form-select form-select-sm" style="min-width:135px"
              onchange="quickAssignOrder('${escapeJs(o.id)}', this.value)">
              <option value="">— غير مسنَد —</option>
              ${activeAdmins
                .map(
                  (adm) =>
                    `<option value="${escapeHtml(adm.id)}" ${o.assignedAdminId === adm.id ? "selected" : ""}>${escapeHtml(adm.name)}</option>`,
                )
                .join("")}
            </select>`
        : o.assignedAdminName
          ? `<span class="badge bg-light text-dark border"><i class="bi bi-person-check me-1"></i>${escapeHtml(o.assignedAdminName)}</span>`
          : '<span class="text-muted small">—</span>';

      const statusCellHtml = canWork
        ? `<select class="form-select form-select-sm fw-semibold" style="min-width:140px"
              onchange="quickChangeOrderStatus('${escapeJs(o.id)}', this.value)">
              <option value="pending" ${o.status === "pending" ? "selected" : ""}>قيد المراجعة</option>
              <option value="paid" ${o.status === "paid" ? "selected" : ""}>تم تأكيد الدفع</option>
              <option value="progress" ${o.status === "progress" ? "selected" : ""}>قيد الإنجاز</option>
              <option value="done" ${o.status === "done" ? "selected" : ""}>جاهز للاستلام</option>
              <option value="cancelled" ${o.status === "cancelled" ? "selected" : ""}>ملغي من الطالب</option>
            </select>`
        : `<span class="badge ${st.badgeClass} rounded-pill px-3 py-2">${st.label}</span>`;

      const ratingHtml = o.rating
        ? `<div class="small mt-1"><span class="badge bg-warning text-dark"><i class="bi bi-star-fill me-1"></i>${o.rating}/5</span></div>`
        : o.status === "done"
          ? '<div class="small text-muted mt-1" style="font-size:0.72rem;">بانتظار التقييم</div>'
          : "";

      return `
        <tr class="${o.status === "cancelled" ? "table-light opacity-75" : ""}">
          <td>
            <span class="badge svu-copy-id-btn ${o.status === "cancelled" ? "bg-danger" : "bg-primary"}"
              title="اضغط لنسخ رقم الطلب"
              onclick="svuCopyText('${escapeJs(o.id)}', 'تم نسخ رقم الطلب ${escapeJs(o.id)}')">
              ${escapeHtml(o.id)}
            </span>
            ${o.solutionFileName ? '<div class="small text-success mt-1"><i class="bi bi-file-earmark-check"></i> مرفق حل</div>' : ""}
            ${ratingHtml}
          </td>
          <td>
            <div class="fw-bold">${escapeHtml(o.studentName)}</div>
            <div class="small text-muted">${escapeHtml(o.studentId)} • ${escapeHtml(progName)}</div>
          </td>
          <td>
            <div class="fw-semibold">${escapeHtml(o.courseCode)}</div>
            <div class="small text-muted">${escapeHtml(srvName)}</div>
          </td>
          <td>${buildDeadlineHtml(o.deadline, o.status)}</td>
          <td class="fw-bold text-primary text-nowrap">${formatPrice(o.price)}</td>
          <td>${assignCellHtml}</td>
          <td>${statusCellHtml}</td>
          <td>
            <div class="d-flex flex-nowrap gap-1">
              <button type="button" class="btn btn-sm btn-outline-primary" title="التفاصيل وسجل الحركات"
                onclick="openOrderDetailsModal('${escapeJs(o.id)}')">
                <i class="bi bi-eye"></i>
              </button>
              ${
                canWork
                  ? `<button type="button" class="btn btn-sm btn-outline-success" title="رفع الحل النهائي"
                      onclick="openUploadSolutionModal('${escapeJs(o.id)}')">
                      <i class="bi bi-cloud-arrow-up"></i>
                    </button>`
                  : ""
              }
              ${
                o.status !== "cancelled"
                  ? `<button type="button" class="btn btn-sm ${o.status === "done" ? "btn-warning text-dark" : "btn-outline-warning"}"
                      title="إرسال رسالة تذكير بجاهزية الخدمة للطالب"
                      onclick="sendReadyServiceReminder('${escapeJs(o.id)}')">
                      <i class="bi bi-bell-fill"></i>
                    </button>`
                  : ""
              }
              <a href="https://wa.me/${waPhone}?text=${waMsg}" target="_blank"
                class="btn btn-sm btn-outline-success" title="مراسلة الطالب عبر واتساب">
                <i class="bi bi-whatsapp"></i>
              </a>
              ${
                studentEmail
                  ? `<button type="button" class="btn btn-sm btn-outline-info" title="مراسلة الطالب عبر البريد الإلكتروني"
                      onclick="openAdminEmailForOrder('${escapeJs(o.id)}')">
                      <i class="bi bi-envelope-fill"></i>
                    </button>`
                  : ""
              }
              ${
                canDelete
                  ? `<button type="button" class="btn btn-sm btn-outline-danger" title="حذف الطلب نهائياً"
                      onclick="adminDeleteOrder('${escapeJs(o.id)}')">
                      <i class="bi bi-trash"></i>
                    </button>`
                  : ""
              }
            </div>
          </td>
        </tr>`;
    })
    .join("");
}

function quickAssignOrder(orderId, adminId) {
  if (!SVU_ADMIN_AUTH.hasPermission("assignOrders")) {
    showToast("ليس لديك صلاحية إسناد الطلبات.", "warning");
    return;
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
    showToast("ليس لديك صلاحية تغيير حالة الطلب.", "warning");
    return;
  }
  const label = SVU_STATUSES[newStatus]?.label || newStatus;
  SVU_DB.updateOrder(
    orderId,
    { status: newStatus },
    `تغيير حالة الطلب إلى "${label}"`,
  );
  showStatusPopupNotification(
    newStatus,
    orderId,
    `تم تحديث حالة الطلب إلى "${label}" وإشعار الطالب.`,
  );
  renderAllAdminViews();
}

async function adminDeleteOrder(orderId) {
  if (!SVU_ADMIN_AUTH.hasPermission("deleteOrders")) {
    showToast("ليس لديك صلاحية حذف الطلبات.", "warning");
    return;
  }
  const ok = await svuConfirm({
    title: "حذف الطلب نهائياً",
    message: `هل أنت متأكد من حذف الطلب ${orderId} نهائياً؟\nلا يمكن التراجع عن هذه العملية بعد تنفيذها.`,
    confirmText: "نعم، احذف الطلب",
    cancelText: "تراجع",
    variant: "danger",
  });
  if (!ok) return;

  SVU_DB.deleteOrder(orderId);
  playNotificationSound("status");
  showToast(`تم حذف الطلب ${orderId} بنجاح.`, "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
5. مراجعة إشعارات الدفع والتسعير
   --------------------------------------------------------- */
function renderPaymentsSection() {
  const allOrders = SVU_ADMIN_AUTH.getVisibleOrders();
  const canEditPrice = SVU_ADMIN_AUTH.hasPermission("editOrderPrice");
  const canDelete = SVU_ADMIN_AUTH.hasPermission("deleteOrders");

  const pendingOrders = allOrders
    .filter((o) => o.status === "pending")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  const pendingContainer = document.getElementById("pendingPaymentsContainer");
  if (pendingContainer) {
    pendingContainer.innerHTML =
      pendingOrders.length === 0
        ? `<div class="col-12">
            <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
              <i class="bi bi-check2-all display-4 text-success mb-2"></i>
              <h5 class="fw-bold mb-1">لا توجد إشعارات دفع معلقة حالياً</h5>
              <p class="text-muted small mb-0">جميع الطلبات الواردة تمت مراجعة دفعاتها.</p>
            </div>
          </div>`
        : pendingOrders
            .map((o) => {
              const payName =
                SVU_PAYMENT_METHODS[o.paymentMethod]?.name || o.paymentMethod;
              const srvName = SVU_SERVICES[o.service]?.name || o.service;
              const receiptHtml = o.receiptImage
                ? `<img src="${o.receiptImage}" alt="إشعار الدفع" class="receipt-thumb border mb-2" onclick="openZoomImage(this.src)" />
                   <div class="small text-muted text-center mb-2"><i class="bi bi-zoom-in"></i> اضغط على الإشعار للتكبير</div>`
                : `<div class="bg-light rounded-3 p-4 text-center text-muted small mb-3">
                     <i class="bi bi-image display-6 opacity-25 d-block mb-1"></i>
                     لم يرفق الطالب صورة للإشعار (راجع رقم الحوالة أو واتساب)
                   </div>`;

              return `
                <div class="col-md-6 col-xl-4">
                  <div class="card border-0 shadow-sm rounded-4 h-100 bg-white overflow-hidden">
                    <div class="card-header bg-warning bg-opacity-25 border-0 py-3 d-flex justify-content-between align-items-center">
                      <span class="badge bg-dark fs-6">${escapeHtml(o.id)}</span>
                      <span class="small fw-bold text-dark">${escapeHtml(payName)}</span>
                    </div>
                    <div class="card-body d-flex flex-column">
                      <h6 class="fw-bold mb-1">${escapeHtml(o.studentName)} <small class="text-muted">(${escapeHtml(o.studentId)})</small></h6>
                      <div class="small text-muted mb-2">${escapeHtml(o.courseCode)} • ${escapeHtml(srvName)}</div>
                      <div class="mb-2">${buildDeadlineHtml(o.deadline, o.status)}</div>
                      <div class="bg-light rounded-3 p-2 px-3 small mb-3">
                        <span class="text-muted">رقم الإشعار / الحوالة:</span>
                        <strong class="ms-1 text-dark" dir="ltr">${escapeHtml(o.paymentRef || "غير مدخل")}</strong>
                      </div>
                      ${receiptHtml}
                      <div class="mt-auto">
                        <label class="form-label small fw-semibold mb-1">السعر المعتمد (${escapeHtml(SVU_CONFIG.currency)}):</label>
                        <input type="number" id="payPrice_${escapeHtml(o.id)}" class="form-control form-control-sm fw-bold text-primary mb-3"
                          value="${Number(o.price || 0)}" step="5000" min="0" ${canEditPrice ? "" : "disabled"} />
                        <div class="d-grid gap-2">
                          <button type="button" class="btn btn-primary btn-sm fw-bold"
                            onclick="approveOrderPayment('${escapeJs(o.id)}', 'paid')">
                            <i class="bi bi-check-circle-fill me-1"></i> تأكيد استلام الدفع
                          </button>
                          <button type="button" class="btn btn-success btn-sm fw-bold"
                            onclick="approveOrderPayment('${escapeJs(o.id)}', 'progress')">
                            <i class="bi bi-play-circle-fill me-1"></i> تأكيد الدفع وبدء العمل فوراً
                          </button>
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

  if (cancelledOrders.length === 0) {
    cancelledSection.classList.add("d-none");
    return;
  }

  cancelledSection.classList.remove("d-none");
  cancelledContainer.innerHTML = cancelledOrders
    .map((o) => {
      const payName =
        SVU_PAYMENT_METHODS[o.paymentMethod]?.name || o.paymentMethod;
      const waPhone = formatWhatsAppPhone(o.phone);
      const waMsg = encodeURIComponent(
        `مرحباً ${o.studentName}، بخصوص طلبك الملغي رقم ${o.id} ورقم الحوالة ${o.paymentRef || "-"}.`,
      );
      return `
        <div class="col-md-6">
          <div class="card border-danger border-opacity-25 shadow-sm rounded-4 p-3 bg-white">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="badge bg-danger">${escapeHtml(o.id)}</span>
              <span class="small fw-bold text-primary">${formatPrice(o.price)}</span>
            </div>
            <div class="fw-bold small">${escapeHtml(o.studentName)} (${escapeHtml(o.studentId)})</div>
            <div class="small text-muted mb-1">الدفع: ${escapeHtml(payName)} • الإشعار: <strong>${escapeHtml(o.paymentRef || "-")}</strong></div>
            <div class="small text-danger mb-2">السبب: ${escapeHtml(o.cancelReason || "إلغاء قبل بدء العمل")}</div>
            <div class="d-flex gap-2">
              <a href="https://wa.me/${waPhone}?text=${waMsg}" target="_blank" class="btn btn-sm btn-outline-success">
                <i class="bi bi-whatsapp me-1"></i> تواصل للتسوية
              </a>
              ${
                canDelete
                  ? `<button type="button" class="btn btn-sm btn-outline-danger" onclick="adminDeleteOrder('${escapeJs(o.id)}')">حذف السجل</button>`
                  : ""
              }
            </div>
          </div>
        </div>`;
    })
    .join("");
}

function approveOrderPayment(orderId, nextStatus) {
  if (!SVU_ADMIN_AUTH.hasPermission("reviewPayments")) {
    showToast("ليس لديك صلاحية تأكيد الدفع.", "warning");
    return;
  }
  const priceInput = document.getElementById("payPrice_" + orderId);
  const updates = { status: nextStatus };

  if (SVU_ADMIN_AUTH.hasPermission("editOrderPrice") && priceInput) {
    const finalPrice = Number(priceInput.value || 0);
    if (!isNaN(finalPrice)) updates.price = finalPrice;
  }

  const label = SVU_STATUSES[nextStatus]?.label || nextStatus;
  SVU_DB.updateOrder(
    orderId,
    updates,
    `تأكيد استلام الدفع وتحويل الطلب إلى "${label}"`,
  );
  showStatusPopupNotification(
    nextStatus,
    orderId,
    `تم تأكيد الدفع وتحويل الطلب إلى "${label}".`,
  );
  renderAllAdminViews();
}

/* ---------------------------------------------------------
6. إدارة حسابات الطلاب + مراسلة البريد الإلكتروني + إعادة تعيين كلمة المرور
   --------------------------------------------------------- */
function renderStudentsTable() {
  const allStudents = SVU_AUTH.getStudents();
  const allOrders = SVU_DB.getOrders();
  const canManage = SVU_ADMIN_AUTH.hasPermission("manageStudents");

  const rawQuery = (
    document.getElementById("studentsSearchInput")?.value || ""
  ).trim();
  const searchMode =
    document.getElementById("studentsSearchBy")?.value || "name";
  const progFilter =
    document.getElementById("studentsProgramFilter")?.value || "all";

  const filtered = allStudents.filter((s) => {
    const matchProg = progFilter === "all" || s.program === progFilter;
    const matchQuery =
      !rawQuery || matchesAdminStudentSearch(s, rawQuery, searchMode);
    return matchProg && matchQuery;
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
      const orderCount = allOrders.filter(
        (o) =>
          o.studentAccountId === s.id ||
          String(o.studentId || "")
            .trim()
            .toLowerCase() ===
            String(s.studentId || "")
              .trim()
              .toLowerCase(),
      ).length;

      const isActive = s.status !== "suspended";
      const waPhone = formatWhatsAppPhone(s.phone);
      const hasEmail = Boolean(s.email && String(s.email).trim());

      const emailInlineHtml = hasEmail
        ? `<div class="mt-1">
            <button type="button"
              class="btn btn-link btn-sm p-0 text-decoration-none text-primary small d-inline-flex align-items-center gap-1"
              dir="ltr"
              title="اضغط لمراسلة الطالب عبر البريد الإلكتروني"
              onclick="openAdminEmailForStudent('${escapeJs(s.id)}')">
              <i class="bi ${s.emailVerified ? "bi-envelope-check-fill text-primary" : "bi-envelope-fill text-secondary"}"></i>
              <span class="text-truncate" style="max-width:170px;">${escapeHtml(s.email)}</span>
            </button>
          </div>`
        : '<div class="text-muted mt-1" style="font-size:0.72rem;">بدون بريد إلكتروني</div>';

      const emailActionBtn = hasEmail
        ? `<button type="button" class="btn btn-sm btn-outline-info" title="مراسلة عبر البريد الإلكتروني"
            onclick="openAdminEmailForStudent('${escapeJs(s.id)}')">
            <i class="bi bi-envelope-fill"></i>
          </button>`
        : "";

      const actionsHtml = canManage
        ? `<div class="d-flex flex-nowrap gap-1">
            ${emailActionBtn}
            <button type="button" class="btn btn-sm btn-outline-primary" title="إعادة تعيين كلمة مرور الطالب"
              onclick="adminResetStudentPassword('${escapeJs(s.id)}')">
              <i class="bi bi-key"></i>
            </button>
            <button type="button" class="btn btn-sm ${isActive ? "btn-outline-warning" : "btn-outline-success"}"
              title="${isActive ? "تجميد الحساب" : "إعادة تفعيل الحساب"}"
              onclick="adminToggleStudent('${escapeJs(s.id)}')">
              <i class="bi ${isActive ? "bi-pause-circle" : "bi-play-circle"}"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" title="حذف الحساب"
              onclick="adminDeleteStudent('${escapeJs(s.id)}', '${escapeJs(s.fullName)}')">
              <i class="bi bi-trash"></i>
            </button>
          </div>`
        : hasEmail
          ? `<div class="d-flex flex-nowrap gap-1">${emailActionBtn}</div>`
          : '<span class="text-muted small">عرض فقط</span>';

      return `
        <tr>
          <td class="fw-bold">${escapeHtml(s.fullName)}</td>
          <td><span class="badge bg-light text-dark border">${escapeHtml(s.studentId)}</span></td>
          <td class="small">${escapeHtml(progName)}</td>
          <td>
            <a href="https://wa.me/${waPhone}" target="_blank" class="text-decoration-none text-success fw-semibold" dir="ltr">
              <i class="bi bi-whatsapp me-1"></i>${escapeHtml(s.phone)}
            </a>
            ${emailInlineHtml}
          </td>
          <td>
            <button type="button" class="btn btn-sm btn-link text-decoration-none fw-bold p-0"
              onclick="viewStudentOrders('${escapeJs(s.studentId)}')">
              ${orderCount} طلب <i class="bi bi-arrow-left-short"></i>
            </button>
          </td>
          <td class="small text-muted">${formatArabicDate(s.createdAt)}</td>
          <td>
            <span class="badge ${isActive ? "bg-success bg-opacity-10 text-success" : "bg-danger bg-opacity-10 text-danger"} rounded-pill px-3 py-2">
              ${isActive ? "نشط" : "مجمّد"}
            </span>
          </td>
          <td>${actionsHtml}</td>
        </tr>`;
    })
    .join("");
}

async function adminResetStudentPassword(accountId) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) return;
  const student = SVU_AUTH.getStudents().find((s) => s.id === accountId);
  if (!student) return;

  const newPass = await svuPrompt({
    title: "إعادة تعيين كلمة المرور",
    message: `أدخل كلمة المرور الجديدة للطالب: ${student.fullName} (${student.studentId})`,
    placeholder: "6 أحرف أو أرقام على الأقل",
    confirmText: "حفظ كلمة المرور",
    cancelText: "إلغاء",
    minLength: 6,
  });
  if (!newPass) return;

  const res = await SVU_AUTH.resetStudentPassword(accountId, newPass);
  if (!res.ok) {
    playNotificationSound("error");
    showToast(res.error, "danger");
    return;
  }

  playNotificationSound("success");
  const sendWa = await svuConfirm({
    title: "تم تعيين كلمة المرور بنجاح",
    message: `أصبحت كلمة المرور الجديدة للطالب ${student.fullName} هي: ${newPass}\nهل تريد إرسالها له مباشرة عبر واتساب الآن؟`,
    confirmText: "إرسال عبر واتساب",
    cancelText: "إغلاق",
    variant: "success",
    icon: "bi-whatsapp",
  });

  if (sendWa) {
    const waPhone = formatWhatsAppPhone(student.phone);
    const msg = [
      `مرحباً ${student.fullName}، تم إعادة تعيين كلمة المرور لحسابك في منصة ${SVU_CONFIG.brandName}.`,
      `• الرقم الجامعي: ${student.studentId}`,
      `• كلمة المرور الجديدة: ${newPass}`,
      "يمكنك تغييرها في أي وقت من قائمة (تعديل بياناتي).",
    ].join("\n");
    window.open(
      `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`,
      "_blank",
    );
  }
}

function viewStudentOrders(studentId) {
  if (!SVU_ADMIN_AUTH.hasPermission("viewOrders")) return;
  const searchByEl = document.getElementById("ordersSearchBy");
  if (searchByEl) {
    searchByEl.value = "studentId";
    updateOrdersSearchPlaceholder();
  }
  const searchInput = document.getElementById("ordersSearchInput");
  if (searchInput) searchInput.value = studentId;
  const stFilter = document.getElementById("ordersStatusFilter");
  const prFilter = document.getElementById("ordersProgramFilter");
  if (stFilter) stFilter.value = "all";
  if (prFilter) prFilter.value = "all";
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
    message: `هل أنت متأكد من حذف حساب الطالب "${name}" نهائياً؟`,
    confirmText: "نعم، حذف الحساب",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;

  SVU_AUTH.deleteStudent(accountId);
  playNotificationSound("status");
  showToast(`تم حذف حساب الطالب ${name}.`, "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
   نافذة مراسلة الطالب بالبريد الإلكتروني (طريقتان بحساب المنصة حصراً)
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
          <h5 class="modal-title fw-bold">
            <i class="bi bi-envelope-paper-fill text-warning me-2"></i>
            مراسلة الطالب عبر البريد الإلكتروني
          </h5>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="إغلاق"></button>
        </div>
        <div class="modal-body p-4">
          <div id="adminEmailErrorBox" class="alert alert-danger py-2 px-3 small d-none rounded-3"></div>

          <div class="bg-light border rounded-3 p-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <div class="small text-muted">المستلم:</div>
              <div class="fw-bold" id="adminEmailStudentName">-</div>
              <div class="small text-primary fw-semibold" dir="ltr" id="adminEmailTargetAddress">-</div>
            </div>
            <button type="button" id="adminCopyStudentEmailBtn" class="btn btn-sm btn-outline-secondary">
              <i class="bi bi-copy me-1"></i> نسخ البريد
            </button>
          </div>

          <div class="mb-3">
            <div class="small fw-semibold text-muted mb-2">قوالب سريعة:</div>
            <div class="d-flex flex-wrap gap-1">
              <button type="button" class="btn btn-sm btn-outline-primary admin-email-tpl-btn" data-tpl="ready">
                <i class="bi bi-check-circle me-1"></i> جاهزية الحل
              </button>
              <button type="button" class="btn btn-sm btn-outline-primary admin-email-tpl-btn" data-tpl="paid">
                <i class="bi bi-credit-card me-1"></i> تأكيد الدفع
              </button>
              <button type="button" class="btn btn-sm btn-outline-primary admin-email-tpl-btn" data-tpl="followup">
                <i class="bi bi-chat-dots me-1"></i> متابعة واستفسار
              </button>
            </div>
          </div>

          <div class="mb-3">
            <label for="adminEmailSubjectInput" class="form-label small fw-semibold">عنوان الرسالة <span class="text-danger">*</span></label>
            <input type="text" id="adminEmailSubjectInput" class="form-control" placeholder="عنوان الرسالة..." required />
          </div>

          <div class="mb-3">
            <label for="adminEmailBodyInput" class="form-label small fw-semibold">نص الرسالة <span class="text-danger">*</span></label>
            <textarea id="adminEmailBodyInput" class="form-control" rows="5" placeholder="اكتب رسالتك للطالب هنا..." required></textarea>
          </div>

          <div class="bg-warning bg-opacity-10 border border-warning border-opacity-25 rounded-3 p-3">
            <label for="adminPlatformSenderEmailInput" class="form-label small fw-bold text-dark mb-1">
              <i class="bi bi-shield-lock-fill text-warning me-1"></i>
              بريد المنصة الرسمي (يُحفظ مرة واحدة لضمان فتح Gmail بحساب المنصة حصراً)
            </label>
            <input type="email" id="adminPlatformSenderEmailInput" class="form-control form-control-sm" dir="ltr"
              placeholder="مثال: academic.advisor.svu@gmail.com" />
            <div class="form-text small mb-0">
              • زر <strong>«إرسال فوري من اللوحة»</strong> يرسل تلقائياً من حساب المنصة المربوط بالسكربت على كل الأجهزة.<br>
              • زر <strong>«فتح في Gmail»</strong> يستخدم هذا العنوان لفتح حساب المنصة مباشرةً بدل حسابك الشخصي.
            </div>
          </div>
        </div>
        <div class="modal-footer border-top py-3 d-flex flex-wrap justify-content-between gap-2">
          <button type="button" class="btn btn-light border" data-bs-dismiss="modal">إغلاق</button>
          <div class="d-flex flex-wrap gap-2">
            <button type="button" id="adminOpenGmailBtn" class="btn btn-outline-primary fw-bold">
              <i class="bi bi-google me-1"></i> فتح في Gmail (بحساب المنصة)
            </button>
            <button type="button" id="adminSendDirectEmailBtn" class="btn btn-primary fw-bold px-4">
              <i class="bi bi-send-fill me-1"></i> إرسال فوري من اللوحة
            </button>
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
        svuCopyText(
          currentEmailContext.email,
          "تم نسخ البريد الإلكتروني للطالب!",
        );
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
          `نود إعلامك بأن طلبك ${orderPart} قد أصبح جاهزاً للاستلام الآن.\nيمكنك الدخول إلى قسم «متابعة طلباتي» في منصة ${SVU_CONFIG.brandName} لتحميل الحل النهائي مباشرة.\nمع تمنياتنا لك بالتوفيق والنجاح!`,
        );
      } else if (tpl === "paid") {
        setVal(
          "adminEmailSubjectInput",
          `تم تأكيد الدفع لطلبك ${currentEmailContext.orderId || ""} - ${SVU_CONFIG.brandName}`.trim(),
        );
        setVal(
          "adminEmailBodyInput",
          `تم تأكيد استلام الدفعة الخاصة بطلبك ${orderPart} بنجاح، وقد تم تحويل الطلب للمختص للمباشرة بالعمل فوراً.\nيمكنك متابعة مراحل الإنجاز لحظياً من لوحة طلباتك.`,
        );
      } else {
        setVal(
          "adminEmailSubjectInput",
          `متابعة بخصوص ${orderPart || "حسابك"} - ${SVU_CONFIG.brandName}`,
        );
        setVal(
          "adminEmailBodyInput",
          `نتواصل معك من إدارة منصة ${SVU_CONFIG.brandName} بخصوص ${orderPart || "حسابك لدينا"}.\nيرجى الرد على هذه الرسالة أو التواصل معنا عبر واتساب المنصة لاستكمال التفاصيل.`,
        );
      }
    });
  });

  // الطريقة 1: الإرسال الفوري من داخل اللوحة عبر سكربت حساب المنصة حصراً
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
        errBox.textContent = "يرجى كتابة عنوان الرسالة ونصّها قبل الإرسال.";
        errBox.classList.remove("d-none");
        playNotificationSound("error");
        return;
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
            subject: subject,
            message: message,
            orderId: currentEmailContext.orderId || "",
          }),
        });

        if (!response.ok)
          throw new Error("فشل الاتصال بخدمة البريد الإلكتروني.");
        const result = await response.json();
        if (!result || result.status !== "success") {
          throw new Error(
            (result && result.message) || "تعذر إرسال البريد الإلكتروني.",
          );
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
          `تم إرسال البريد الإلكتروني إلى ${currentEmailContext.studentName} بحساب المنصة بنجاح!`,
          "success",
        );
        adminEmailModal.hide();
      } catch (err) {
        console.error("Admin direct email failed:", err);
        errBox.textContent =
          "تعذر إرسال البريد من اللوحة. تأكد من تحديث كود Google Apps Script ونشر إصدار جديد، أو استخدم زر «فتح في Gmail».";
        errBox.classList.remove("d-none");
        playNotificationSound("error");
      } finally {
        btn.disabled = false;
        btn.innerHTML = oldHtml;
      }
    });

  // الطريقة 2: فتح Gmail مباشرة بحساب المنصة حصراً (authuser)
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
        "لضمان فتح Gmail بحساب المنصة حصراً (وليس حسابك الشخصي)، أدخل بريد المنصة الرسمي في الحقل الأصفر بالأسفل مرة واحدة فقط.";
      errBox.classList.remove("d-none");
      document.getElementById("adminPlatformSenderEmailInput").focus();
      playNotificationSound("error");
      return;
    }

    try {
      localStorage.setItem(SVU_PLATFORM_SENDER_EMAIL_KEY, senderEmail);
    } catch {}

    const gmailUrl =
      "https://mail.google.com/mail/?authuser=" +
      encodeURIComponent(senderEmail) +
      "&view=cm&fs=1&to=" +
      encodeURIComponent(currentEmailContext.email) +
      "&su=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(message);

    svuVibrate(20);
    window.open(gmailUrl, "_blank");

    if (currentEmailContext.orderId) {
      SVU_DB.updateOrder(
        currentEmailContext.orderId,
        { lastEmailSentAt: new Date().toISOString() },
        `فتح مراسلة عبر Gmail للطالب (${subject || "بدون عنوان"})`,
      );
    }
    showToast(
      `تم فتح Gmail بحساب المنصة (${senderEmail}) لمراسلة الطالب.`,
      "info",
    );
  });

  return modalEl;
}

function openAdminEmailModal(context) {
  if (!context || !context.email) {
    showToast("لا يوجد بريد إلكتروني مسجّل لهذا الطالب.", "warning");
    return;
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
    const savedSender =
      localStorage.getItem(SVU_PLATFORM_SENDER_EMAIL_KEY) || "";
    if (savedSender) setVal("adminPlatformSenderEmailInput", savedSender);
  } catch {}

  adminEmailModal?.show();
}

function openAdminEmailForStudent(studentAccountId) {
  const student = SVU_AUTH.getStudents().find((s) => s.id === studentAccountId);
  if (!student || !student.email) {
    showToast("لا يوجد بريد إلكتروني مسجّل لهذا الطالب.", "warning");
    return;
  }

  openAdminEmailModal({
    email: student.email,
    studentName: student.fullName,
    orderId: "",
    courseCode: "",
    defaultSubject: `رسالة من إدارة ${SVU_CONFIG.brandName}`,
    defaultBody: `مرحباً ${student.fullName}،\nنتواصل معك من إدارة منصة ${SVU_CONFIG.brandName}.\n`,
  });
}

function openAdminEmailForOrder(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;
  const email = getStudentEmailForOrder(order);
  if (!email) {
    showToast("لا يوجد بريد إلكتروني مسجّل لهذا الطالب.", "warning");
    return;
  }

  openAdminEmailModal({
    email: email,
    studentName: order.studentName,
    orderId: order.id,
    courseCode: order.courseCode || "",
    defaultSubject: `بخصوص طلبك رقم ${order.id} (${order.courseCode || ""}) - ${SVU_CONFIG.brandName}`,
    defaultBody: `نود التواصل معك بخصوص طلبك رقم ${order.id}${order.courseCode ? " لمادة " + order.courseCode : ""}.\n`,
  });
}

/* ---------------------------------------------------------
7. إدارة الخدمات + الأفرع + الأسئلة الشائعة + إصدار التطبيق + OneSignal
   --------------------------------------------------------- */
function ensureDynamicCatalogBlocks() {
  const catalogSection = document.getElementById("section-catalog");
  if (
    !catalogSection ||
    document.getElementById("dynamicHomeContentAdminBlock")
  )
    return;

  const block = document.createElement("div");
  block.id = "dynamicHomeContentAdminBlock";
  block.className = "mt-4";
  block.innerHTML = `
    <div class="card border-0 shadow-sm rounded-4 bg-white p-4 mb-4">
      <h5 class="fw-bold mb-1">
        <i class="bi bi-layout-text-window-reverse text-primary me-1"></i>
        عنوان ووصف قسم «خدماتنا الأكاديمية المتكاملة» في الرئيسية
      </h5>
      <p class="text-muted small mb-3">يُحدّث العنوان الرئيسي والنص التعريفي فوق بطاقات الخدمات في الصفحة الرئيسية فور الحفظ.</p>
      <form id="servicesSectionHeaderForm" class="row g-3">
        <div class="col-md-5">
          <label for="homeSrvSecTitleInput" class="form-label small fw-semibold">عنوان القسم <span class="text-danger">*</span></label>
          <input type="text" id="homeSrvSecTitleInput" class="form-control" required placeholder="خدماتنا الأكاديمية المتكاملة" />
        </div>
        <div class="col-md-7">
          <label for="homeSrvSecSubtitleInput" class="form-label small fw-semibold">الوصف التعريفي أسفل العنوان</label>
          <input type="text" id="homeSrvSecSubtitleInput" class="form-control" placeholder="وصف مختصر يظهر تحت عنوان الخدمات..." />
        </div>
        <div class="col-12">
          <button type="submit" class="btn btn-primary fw-bold px-4"><i class="bi bi-save me-1"></i> حفظ عنوان ووصف القسم</button>
        </div>
      </form>
    </div>

    <div class="card border-0 shadow-sm rounded-4 bg-white p-4 mb-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h5 class="fw-bold mb-1"><i class="bi bi-question-circle-fill text-primary me-1"></i> إدارة الأسئلة الشائعة (FAQ) في الصفحة الرئيسية</h5>
          <p class="text-muted small mb-0">أضف أو عدّل أو احذف أو رتّب الأسئلة والأجوبة وستظهر للطلاب فوراً.</p>
        </div>
        <span id="catalogFaqsCount" class="badge bg-primary rounded-pill px-3 py-2">0 سؤال</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-5">
          <div class="bg-light rounded-4 p-3 border">
            <h6 id="faqFormTitle" class="fw-bold text-primary mb-3"><i class="bi bi-plus-circle me-1"></i> إضافة سؤال شائع جديد</h6>
            <form id="faqEditorForm">
              <input type="hidden" id="faqEditIndex" value="" />
              <div class="mb-3">
                <label for="faqQuestionInput" class="form-label small fw-semibold">نص السؤال <span class="text-danger">*</span></label>
                <input type="text" id="faqQuestionInput" class="form-control form-control-sm" required placeholder="مثال: كيف يتم تسليم الحل النهائي؟" />
              </div>
              <div class="mb-3">
                <label for="faqAnswerInput" class="form-label small fw-semibold">الإجابة <span class="text-danger">*</span></label>
                <textarea id="faqAnswerInput" class="form-control form-control-sm" rows="4" required placeholder="اكتب الإجابة الواضحة للطالب هنا..."></textarea>
              </div>
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary btn-sm fw-bold flex-grow-1"><i class="bi bi-check2-circle me-1"></i> حفظ السؤال</button>
                <button type="button" id="faqCancelEditBtn" class="btn btn-outline-secondary btn-sm d-none">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
        <div class="col-lg-7">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light small">
                <tr>
                  <th style="width:45px">#</th>
                  <th>السؤال والإجابة</th>
                  <th style="width:155px">التحكم</th>
                </tr>
              </thead>
              <tbody id="catalogFaqsTableBody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="card border-0 shadow-sm rounded-4 bg-white p-4 mb-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <div>
          <h5 class="fw-bold mb-1">
            <i class="bi bi-phone-flip text-success me-1"></i>
            إدارة إصدار التطبيق وتنبيه التحديث (APK & Update Banner)
          </h5>
          <p class="text-muted small mb-0">
            عند رفع رقم الإصدار هنا (مثلاً من <strong>1.0</strong> إلى <strong>1.1</strong>) يظهر تلقائياً شريط تنبيه للطلاب يوجّههم لصفحة التحميل <code>download.html</code>.
          </p>
        </div>
        <a href="download.html" target="_blank" class="btn btn-sm btn-outline-success fw-semibold rounded-3">
          <i class="bi bi-box-arrow-up-left me-1"></i> معاينة صفحة التحميل
        </a>
      </div>
      <form id="appReleaseConfigForm" class="row g-3 mt-1">
        <div class="col-md-3">
          <label for="appVersionInput" class="form-label small fw-semibold">رقم الإصدار الحالي <span class="text-danger">*</span></label>
          <input type="text" id="appVersionInput" class="form-control" dir="ltr" required placeholder="1.0" />
        </div>
        <div class="col-md-5">
          <label for="apkDownloadUrlInput" class="form-label small fw-semibold">رابط ملف التطبيق (APK)</label>
          <input type="text" id="apkDownloadUrlInput" class="form-control" dir="ltr" placeholder="Academic-Advisor-A+.apk" />
        </div>
        <div class="col-md-4">
          <label for="appUpdateNoticeInput" class="form-label small fw-semibold">ملاحظة التحديث للطلاب (اختياري)</label>
          <input type="text" id="appUpdateNoticeInput" class="form-control" placeholder="مثال: يتوفر تحديث جديد بميزات إضافية!" />
        </div>
        <div class="col-12 d-flex flex-wrap align-items-center gap-2">
          <button type="submit" class="btn btn-success fw-bold px-4">
            <i class="bi bi-cloud-check-fill me-1"></i> حفظ إعدادات الإصدار والتحديث
          </button>
          <span class="small text-muted">تذكّر تحديث <code>SVU_CLIENT_APP_VERSION</code> في <code>app.js</code> عند بناء ملف APK جديد.</span>
        </div>
      </form>
    </div>

    <div class="card border-0 shadow-sm rounded-4 bg-white p-4">
      <h5 class="fw-bold mb-1"><i class="bi bi-bell-fill text-warning me-1"></i> إعدادات إشعارات الخلفية (OneSignal Push)</h5>
      <p class="text-muted small mb-3">اربط حساب OneSignal المجاني لإرسال إشعارات حقيقية للموبايل حتى لو كان تطبيق الطلاب أو لوحة التحكم مغلقاً بالكامل.</p>
      <form id="oneSignalConfigForm" class="row g-3">
        <div class="col-md-6">
          <label for="osAppIdInput" class="form-label small fw-semibold">OneSignal App ID</label>
          <input type="text" id="osAppIdInput" class="form-control" dir="ltr" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
        </div>
        <div class="col-md-6">
          <label for="osRestKeyInput" class="form-label small fw-semibold">OneSignal REST API Key</label>
          <input type="password" id="osRestKeyInput" class="form-control" dir="ltr" placeholder="os_v2_app_..." />
        </div>
        <div class="col-12 d-flex flex-wrap align-items-center gap-2">
          <button type="submit" class="btn btn-warning text-dark fw-bold px-4"><i class="bi bi-broadcast me-1"></i> حفظ وتفعيل OneSignal</button>
          <span class="small text-muted">اترك الحقلين فارغين للاكتفاء بالإشعارات اللحظية المجانية بدون OneSignal.</span>
        </div>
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
      try {
        await SVU_CATALOG.saveAll();
        playNotificationSound("success");
        showToast(
          "تم تحديث عنوان ووصف قسم الخدمات في الرئيسية فوراً!",
          "success",
        );
      } catch {
        showToast("تعذر حفظ التعديل على السيرفر.", "danger");
      }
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
      if (!qText || !aText) {
        showToast("يرجى كتابة السؤال والإجابة.", "warning");
        return;
      }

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

      try {
        await SVU_CATALOG.saveAll();
        resetFaqForm();
        playNotificationSound("success");
        showToast(
          "تم حفظ الأسئلة الشائعة وتحديث الصفحة الرئيسية فوراً!",
          "success",
        );
        renderCatalogSection();
      } catch {
        showToast("تعذر حفظ الأسئلة الشائعة على السيرفر.", "danger");
      }
    });

  document
    .getElementById("appReleaseConfigForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;

      const ver =
        document.getElementById("appVersionInput").value.trim() || "1.0";
      const apkUrl =
        document.getElementById("apkDownloadUrlInput").value.trim() ||
        "Academic-Advisor-A+.apk";
      const notice = document
        .getElementById("appUpdateNoticeInput")
        .value.trim();

      SVU_CONFIG.appVersion = ver;
      SVU_CONFIG.apkDownloadUrl = apkUrl;
      SVU_CONFIG.appUpdateNotice = notice;

      try {
        await SVU_CATALOG.saveAll();
        renderAdminAppStatsStrip();
        playNotificationSound("success");
        showToast(
          `تم حفظ إعدادات الإصدار (${ver}) وتحديث صفحة التحميل والتنبيهات فوراً!`,
          "success",
        );
      } catch {
        showToast("تعذر حفظ إعدادات الإصدار على السيرفر.", "danger");
      }
    });

  document
    .getElementById("oneSignalConfigForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      SVU_CONFIG.oneSignalAppId = document
        .getElementById("osAppIdInput")
        .value.trim();
      SVU_CONFIG.oneSignalRestKey = document
        .getElementById("osRestKeyInput")
        .value.trim();
      try {
        await SVU_CATALOG.saveAll();
        SVU_PUSH.initialized = false;
        SVU_PUSH.init();
        playNotificationSound("success");
        showToast("تم حفظ إعدادات OneSignal بنجاح!", "success");
      } catch {
        showToast("تعذر حفظ إعدادات OneSignal على السيرفر.", "danger");
      }
    });
}

function initCatalogHandlers() {
  ensureDynamicCatalogBlocks();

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
      SVU_SERVICES[key] = {
        name: document.getElementById("srvNameInput").value.trim(),
        basePrice: Number(document.getElementById("srvPriceInput").value || 0),
        icon: document.getElementById("srvIconSelect").value,
        description: document.getElementById("srvDescInput").value.trim(),
        active: document.getElementById("srvActiveCheck").checked,
      };

      try {
        await SVU_CATALOG.saveAll();
        resetServiceForm();
        playNotificationSound("success");
        showToast("تم حفظ الخدمة وتحديث الموقع للطلاب فوراً!", "success");
        renderCatalogSection();
      } catch {
        showToast("تعذر حفظ الخدمة على السيرفر.", "danger");
      }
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

      try {
        await SVU_CATALOG.saveAll();
        playNotificationSound("success");
        showToast("تم حفظ قواعد الاستعجال والحسم العام بنجاح!", "success");
      } catch {
        showToast("تعذر حفظ القواعد على السيرفر.", "danger");
      }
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

      try {
        await SVU_CATALOG.saveAll();
        resetProgramForm();
        populateProgramFilters();
        playNotificationSound("success");
        showToast("تم حفظ الفرع الدراسي وتحديث القوائم فوراً!", "success");
        renderCatalogSection();
      } catch {
        showToast("تعذر حفظ الفرع على السيرفر.", "danger");
      }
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
      SVU_CONFIG.whatsappChannel = document
        .getElementById("siteChannelInput")
        .value.trim();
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

      try {
        await SVU_CATALOG.saveAll();
        playNotificationSound("success");
        showToast("تم حفظ بيانات الموقع وبانر العروض بنجاح!", "success");
      } catch {
        showToast("تعذر حفظ بيانات الموقع على السيرفر.", "danger");
      }
    });
}

function renderCatalogSection() {
  ensureDynamicCatalogBlocks();

  const srvEntries = Object.entries(SVU_SERVICES);
  setText("catalogServicesCount", `${srvEntries.length} خدمة`);
  const srvBody = document.getElementById("catalogServicesTableBody");
  if (srvBody) {
    srvBody.innerHTML =
      srvEntries.length === 0
        ? '<tr><td colspan="4" class="text-center py-4 text-muted">لا توجد خدمات مضافة.</td></tr>'
        : srvEntries
            .map(([key, s]) => {
              const isActive = s.active !== false;
              return `
                <tr>
                  <td>
                    <div class="fw-bold"><i class="bi ${escapeHtml(s.icon || "bi-patch-check-fill")} text-primary me-1"></i> ${escapeHtml(s.name)}</div>
                    <small class="text-muted">${escapeHtml(s.description || "")}</small>
                  </td>
                  <td class="fw-bold text-primary text-nowrap">${formatPrice(s.basePrice)}</td>
                  <td>
                    <span class="badge ${isActive ? "bg-success bg-opacity-10 text-success" : "bg-secondary bg-opacity-10 text-secondary"} rounded-pill px-3">
                      ${isActive ? "ظاهرة" : "مخفية"}
                    </span>
                  </td>
                  <td>
                    <div class="d-flex gap-1">
                      <button type="button" class="btn btn-sm btn-outline-primary" onclick="editCatalogService('${escapeJs(key)}')"><i class="bi bi-pencil"></i></button>
                      <button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCatalogService('${escapeJs(key)}')"><i class="bi bi-trash"></i></button>
                    </div>
                  </td>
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
              return `
                <tr>
                  <td class="fw-bold">${escapeHtml(p.name)}</td>
                  <td>${disc > 0 ? `<span class="badge bg-success">${formatPrice(disc)}</span>` : '<span class="text-muted small">بدون حسم</span>'}</td>
                  <td class="small text-muted">${escapeHtml(disc > 0 ? p.offerNote || "-" : "-")}</td>
                  <td>
                    <div class="d-flex gap-1">
                      <button type="button" class="btn btn-sm btn-outline-primary" onclick="editCatalogProgram('${escapeJs(key)}')"><i class="bi bi-pencil"></i></button>
                      <button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCatalogProgram('${escapeJs(key)}')"><i class="bi bi-trash"></i></button>
                    </div>
                  </td>
                </tr>`;
            })
            .join("");
  }

  setVal("siteBrandNameInput", SVU_CONFIG.brandName || "");
  setVal("siteCurrencyInput", SVU_CONFIG.currency || "ل.س");
  setVal("siteWhatsappInput", SVU_CONFIG.whatsappNumber || "");
  setVal("siteChannelInput", SVU_CONFIG.whatsappChannel || "");
  setVal("siteOfferBadgeInput", SVU_CONFIG.offerBannerBadge || "");
  setVal("siteOfferTitleInput", SVU_CONFIG.offerBannerTitle || "");
  setVal("siteOfferDescInput", SVU_CONFIG.offerBannerDesc || "");
  setVal(
    "homeSrvSecTitleInput",
    SVU_CONFIG.servicesSectionTitle || "خدماتنا الأكاديمية المتكاملة",
  );
  setVal("homeSrvSecSubtitleInput", SVU_CONFIG.servicesSectionSubtitle || "");
  setVal("appVersionInput", SVU_CONFIG.appVersion || "1.0");
  setVal(
    "apkDownloadUrlInput",
    SVU_CONFIG.apkDownloadUrl || "Academic-Advisor-A+.apk",
  );
  setVal("appUpdateNoticeInput", SVU_CONFIG.appUpdateNotice || "");
  setVal("osAppIdInput", SVU_CONFIG.oneSignalAppId || "");
  setVal("osRestKeyInput", SVU_CONFIG.oneSignalRestKey || "");

  const bannerCheck = document.getElementById("siteShowOfferBannerCheck");
  if (bannerCheck) bannerCheck.checked = Boolean(SVU_CONFIG.showOfferBanner);

  const faqsBodyEl = document.getElementById("catalogFaqsTableBody");
  if (faqsBodyEl && typeof SVU_FAQS !== "undefined") {
    setText("catalogFaqsCount", `${SVU_FAQS.length} سؤال`);
    faqsBodyEl.innerHTML =
      SVU_FAQS.length === 0
        ? '<tr><td colspan="3" class="text-center py-4 text-muted">لا توجد أسئلة شائعة مضافة حالياً.</td></tr>'
        : SVU_FAQS.map(
            (item, idx) => `
              <tr>
                <td class="fw-bold text-muted">${idx + 1}</td>
                <td>
                  <div class="fw-bold small">${escapeHtml(item.question)}</div>
                  <div class="text-muted small" style="white-space:pre-line;">${escapeHtml(item.answer)}</div>
                </td>
                <td>
                  <div class="d-flex flex-nowrap gap-1">
                    <button type="button" class="btn btn-sm btn-outline-secondary" title="نقل للأعلى" ${idx === 0 ? "disabled" : ""} onclick="moveCatalogFaq(${idx}, -1)"><i class="bi bi-arrow-up"></i></button>
                    <button type="button" class="btn btn-sm btn-outline-secondary" title="نقل للأسفل" ${idx === SVU_FAQS.length - 1 ? "disabled" : ""} onclick="moveCatalogFaq(${idx}, 1)"><i class="bi bi-arrow-down"></i></button>
                    <button type="button" class="btn btn-sm btn-outline-primary" title="تعديل" onclick="editCatalogFaq(${idx})"><i class="bi bi-pencil"></i></button>
                    <button type="button" class="btn btn-sm btn-outline-danger" title="حذف" onclick="deleteCatalogFaq(${idx})"><i class="bi bi-trash"></i></button>
                  </div>
                </td>
              </tr>`,
          ).join("");
  }
}

function editCatalogFaq(index) {
  const item = SVU_FAQS[index];
  if (!item) return;
  setVal("faqEditIndex", String(index));
  setVal("faqQuestionInput", item.question || "");
  setVal("faqAnswerInput", item.answer || "");
  const titleEl = document.getElementById("faqFormTitle");
  if (titleEl)
    titleEl.innerHTML = `<i class="bi bi-pencil-square me-1"></i> تعديل السؤال الشائع #${index + 1}`;
  document.getElementById("faqCancelEditBtn")?.classList.remove("d-none");
  document.getElementById("faqQuestionInput")?.focus();
}

function resetFaqForm() {
  document.getElementById("faqEditorForm")?.reset();
  setVal("faqEditIndex", "");
  const titleEl = document.getElementById("faqFormTitle");
  if (titleEl)
    titleEl.innerHTML =
      '<i class="bi bi-plus-circle me-1"></i> إضافة سؤال شائع جديد';
  document.getElementById("faqCancelEditBtn")?.classList.add("d-none");
}

async function moveCatalogFaq(index, direction) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  const target = index + direction;
  if (target < 0 || target >= SVU_FAQS.length) return;
  [SVU_FAQS[index], SVU_FAQS[target]] = [SVU_FAQS[target], SVU_FAQS[index]];
  resetFaqForm();
  try {
    await SVU_CATALOG.saveAll();
    playNotificationSound("status");
    showToast("تم تحديث ترتيب الأسئلة الشائعة.", "success");
    renderCatalogSection();
  } catch {
    showToast("تعذر حفظ الترتيب على السيرفر.", "danger");
  }
}

async function deleteCatalogFaq(index) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog") || !SVU_FAQS[index])
    return;
  const ok = await svuConfirm({
    title: "حذف سؤال شائع",
    message: "هل أنت متأكد من حذف هذا السؤال من الصفحة الرئيسية؟",
    confirmText: "نعم، حذف السؤال",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;

  SVU_FAQS.splice(index, 1);
  resetFaqForm();
  try {
    await SVU_CATALOG.saveAll();
    playNotificationSound("status");
    showToast("تم حذف السؤال الشائع بنجاح.", "warning");
    renderCatalogSection();
  } catch {
    showToast("تعذر حذف السؤال من السيرفر.", "danger");
  }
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
  const titleEl = document.getElementById("srvFormTitle");
  if (titleEl)
    titleEl.innerHTML = '<i class="bi bi-pencil-square me-1"></i> تعديل الخدمة';
  document.getElementById("srvCancelEditBtn")?.classList.remove("d-none");
}

function resetServiceForm() {
  document.getElementById("serviceEditorForm")?.reset();
  setVal("srvEditKey", "");
  const chk = document.getElementById("srvActiveCheck");
  if (chk) chk.checked = true;
  const titleEl = document.getElementById("srvFormTitle");
  if (titleEl)
    titleEl.innerHTML =
      '<i class="bi bi-plus-circle me-1"></i> إضافة خدمة جديدة';
  document.getElementById("srvCancelEditBtn")?.classList.add("d-none");
}

async function deleteCatalogService(key) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  const ok = await svuConfirm({
    title: "حذف الخدمة",
    message: "هل أنت متأكد من حذف هذه الخدمة من المنصة؟",
    confirmText: "نعم، حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;

  delete SVU_SERVICES[key];
  await SVU_CATALOG.saveAll();
  playNotificationSound("status");
  showToast("تم حذف الخدمة بنجاح.", "warning");
  renderCatalogSection();
}

function editCatalogProgram(key) {
  const p = SVU_PROGRAMS[key];
  if (!p) return;
  setVal("progEditKey", key);
  setVal("progNameInput", p.name || "");
  setVal("progDiscountInput", Number(p.discountAmount || 0));
  setVal("progOfferNoteInput", p.offerNote || "");
  const titleEl = document.getElementById("progFormTitle");
  if (titleEl)
    titleEl.innerHTML =
      '<i class="bi bi-pencil-square me-1"></i> تعديل الفرع الدراسي';
  document.getElementById("progCancelEditBtn")?.classList.remove("d-none");
}

function resetProgramForm() {
  document.getElementById("programEditorForm")?.reset();
  setVal("progEditKey", "");
  setVal("progDiscountInput", "0");
  const titleEl = document.getElementById("progFormTitle");
  if (titleEl)
    titleEl.innerHTML =
      '<i class="bi bi-plus-circle me-1"></i> إضافة فرع دراسي جديد';
  document.getElementById("progCancelEditBtn")?.classList.add("d-none");
}

async function deleteCatalogProgram(key) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  const ok = await svuConfirm({
    title: "حذف الفرع الدراسي",
    message: "هل أنت متأكد من حذف هذا الفرع الدراسي؟",
    confirmText: "نعم، حذف",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;

  delete SVU_PROGRAMS[key];
  await SVU_CATALOG.saveAll();
  populateProgramFilters();
  playNotificationSound("status");
  showToast("تم حذف الفرع الدراسي.", "warning");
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
      .then((dataUrl) => {
        pendingBarcodeDataUrl = dataUrl;
        updateBarcodePreviewUI(dataUrl);
      })
      .catch(() =>
        showToast(
          "تعذر قراءة صورة الباركود، يرجى اختيار صورة صالحة.",
          "warning",
        ),
      );
  });

  removeBtn?.addEventListener("click", () => {
    pendingBarcodeDataUrl = "";
    if (barcodeInput) barcodeInput.value = "";
    updateBarcodePreviewUI("");
    showToast(
      "تمت إزالة الباركود، اضغط (حفظ الإعدادات) لتثبيت التغيير.",
      "info",
    );
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!SVU_ADMIN_AUTH.hasPermission("editPaymentSettings")) return;

    const current = SVU_PAYMENT_SETTINGS.get();
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML =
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
      showToast(
        "تم حفظ إعدادات شام كاش والباركود وتحديثها للطلاب فوراً!",
        "success",
      );
    } catch {
      playNotificationSound("error");
      showToast("تعذر حفظ الإعدادات على السيرفر.", "danger");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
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

  if (dataUrl) {
    img.src = dataUrl;
    img.classList.remove("d-none");
    placeholder?.classList.add("d-none");
    removeBtn?.classList.remove("d-none");
  } else {
    img.src = "";
    img.classList.add("d-none");
    placeholder?.classList.remove("d-none");
    removeBtn?.classList.add("d-none");
  }
}

/* ---------------------------------------------------------
9. إدارة الفريق والصلاحيات + تنظيف الطلبات التجريبية (حصري للمالك)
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
  "exportExcel",
];

function ensureOwnerMaintenanceBlock() {
  const teamSection = document.getElementById("section-team");
  if (
    !teamSection ||
    !SVU_ADMIN_AUTH.isOwner() ||
    document.getElementById("ownerPreLaunchCleanupCard")
  ) {
    return;
  }

  const card = document.createElement("div");
  card.id = "ownerPreLaunchCleanupCard";
  card.className =
    "card border-danger border-opacity-25 shadow-sm rounded-4 bg-white p-4 mt-4";
  card.innerHTML = `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
      <div>
        <h5 class="fw-bold text-danger mb-1"><i class="bi bi-trash3 me-1"></i> تنظيف الطلبات التجريبية قبل الإطلاق</h5>
        <p class="text-muted small mb-0">
          يحذف جميع الطلبات الحالية من قاعدة البيانات ويُعيد ترقيم الطلبات ليبدأ أول طالب حقيقي من <strong>#1</strong>
          (لا يمس حسابات الفريق أو الخدمات).
        </p>
      </div>
      <button type="button" id="ownerClearOrdersBtn" class="btn btn-outline-danger fw-bold px-4">
        <i class="bi bi-arrow-counterclockwise me-1"></i> تصفير الطلبات والعداد
      </button>
    </div>`;

  teamSection.appendChild(card);

  document
    .getElementById("ownerClearOrdersBtn")
    .addEventListener("click", async () => {
      const ok = await svuConfirm({
        title: "تحذير: تصفير جميع الطلبات!",
        message:
          "سيتم حذف جميع الطلبات المسجّلة حالياً وإعادة العداد إلى #1.\nاستخدم هذا الخيار فقط لمسح الطلبات التجريبية قبل إطلاق التطبيق للطلاب.",
        confirmText: "نعم، صفّر الطلبات الآن",
        cancelText: "إلغاء",
        variant: "danger",
      });
      if (!ok) return;

      const btn = document.getElementById("ownerClearOrdersBtn");
      const oldHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-1"></span> جاري التنظيف...';

      try {
        const res = await SVU_DB.clearAllOrdersAndResetCounter();
        if (!res.ok) {
          showToast(res.error, "danger");
          return;
        }
        playNotificationSound("success");
        showToast(
          "تم حذف الطلبات التجريبية وتصفير العداد بنجاح! أول طلب قادم سيحمل الرقم #1.",
          "success",
        );
        renderAllAdminViews();
      } finally {
        btn.disabled = false;
        btn.innerHTML = oldHtml;
      }
    });
}

function initTeamHandlers() {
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
        playNotificationSound("error");
        showToast(res.error, "danger");
        return;
      }
      applyAdminIdentityAndPermissions();
      ensureAdminGreetingAndLiveBar();
      playNotificationSound("success");
      showToast("تم تحديث بيانات حسابك (المالك) بنجاح!", "success");
    });

  document
    .getElementById("teamCancelEditBtn")
    ?.addEventListener("click", resetTeamForm);

  document
    .getElementById("teamMemberForm")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.isOwner()) return;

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
        active: document.getElementById("teamActiveCheck").checked,
        permissions: perms,
      });

      if (!res.ok) {
        playNotificationSound("error");
        showToast(res.error, "danger");
        return;
      }

      resetTeamForm();
      playNotificationSound("success");
      showToast("تم حفظ حساب المشرف وصلاحياته بنجاح!", "success");
      renderTeamSection();
    });
}

function renderTeamSection() {
  if (!SVU_ADMIN_AUTH.isOwner()) return;
  ensureOwnerMaintenanceBlock();

  const owner = SVU_ADMIN_AUTH.getOwner();
  if (owner) {
    setVal("ownerNameInput", owner.name || "");
    setVal("ownerUsernameInput", owner.username || "");
    setVal("ownerPasswordInput", owner.password || "");
  }

  const members = SVU_ADMIN_AUTH.getAdmins().filter((a) => !a.isOwner);
  setText("teamMembersCount", `${members.length} مشرف`);
  const tbody = document.getElementById("teamMembersTableBody");
  if (!tbody) return;

  if (members.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center py-5 text-muted">لم تقم بإضافة أي مشرفين بعد.</td></tr>';
    return;
  }

  tbody.innerHTML = members
    .map((m) => {
      const p = m.permissions || {};
      const isActive = m.active !== false;
      const scopeBadge =
        p.ordersScope === "all"
          ? '<span class="badge bg-info bg-opacity-10 text-info border border-info">كل الطلبات</span>'
          : '<span class="badge bg-warning bg-opacity-25 text-dark border border-warning">طلباته فقط</span>';

      const permLabels = [
        p.manageOrderWork && "العمل والحل",
        p.assignOrders && "إسناد",
        p.reviewPayments && "الدفع",
        p.viewRevenue && "الأرباح",
        p.viewStudents && "الطلاب",
        p.manageCatalog && "الخدمات والموقع",
        p.editPaymentSettings && "شام كاش",
        p.exportExcel && "إكسل",
      ].filter(Boolean);

      return `
        <tr>
          <td>
            <div class="fw-bold">${escapeHtml(m.name)}</div>
            <div class="small text-muted" dir="ltr">@${escapeHtml(m.username)}</div>
          </td>
          <td>${scopeBadge}</td>
          <td class="small text-muted">${permLabels.length ? permLabels.join(" • ") : "عرض محدود"}</td>
          <td>
            <span class="badge ${isActive ? "bg-success bg-opacity-10 text-success" : "bg-danger bg-opacity-10 text-danger"} rounded-pill px-3">
              ${isActive ? "نشط" : "موقوف"}
            </span>
          </td>
          <td>
            <div class="d-flex flex-nowrap gap-1">
              <button type="button" class="btn btn-sm btn-outline-primary" onclick="editTeamMember('${escapeJs(m.id)}')"><i class="bi bi-pencil"></i></button>
              <button type="button" class="btn btn-sm ${isActive ? "btn-outline-warning" : "btn-outline-success"}" onclick="toggleTeamMember('${escapeJs(m.id)}')">
                <i class="bi ${isActive ? "bi-pause-circle" : "bi-play-circle"}"></i>
              </button>
              <button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteTeamMember('${escapeJs(m.id)}', '${escapeJs(m.name)}')"><i class="bi bi-trash"></i></button>
            </div>
          </td>
        </tr>`;
    })
    .join("");
}

function editTeamMember(adminId) {
  const m = SVU_ADMIN_AUTH.getAdmins().find((a) => a.id === adminId);
  if (!m || m.isOwner) return;

  setVal("teamEditId", m.id);
  setVal("teamNameInput", m.name || "");
  setVal("teamUserInput", m.username || "");
  setVal("teamPassInput", m.password || "");
  const activeChk = document.getElementById("teamActiveCheck");
  if (activeChk) activeChk.checked = m.active !== false;

  const p = m.permissions || {};
  setVal("perm_ordersScope", p.ordersScope === "all" ? "all" : "assigned");
  PERM_CHECKBOX_KEYS.forEach((k) => {
    const el = document.getElementById("perm_" + k);
    if (el) el.checked = Boolean(p[k]);
  });

  const titleEl = document.getElementById("teamFormTitle");
  if (titleEl)
    titleEl.innerHTML =
      '<i class="bi bi-pencil-square me-1"></i> تعديل حساب وصلاحيات المشرف';
  document.getElementById("teamCancelEditBtn")?.classList.remove("d-none");
}

function resetTeamForm() {
  document.getElementById("teamMemberForm")?.reset();
  setVal("teamEditId", "");
  const defaults = {
    teamActiveCheck: true,
    perm_viewOrders: true,
    perm_manageOrderWork: true,
    perm_viewOverview: true,
  };
  Object.entries(defaults).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.checked = val;
  });
  setVal("perm_ordersScope", "assigned");
  const titleEl = document.getElementById("teamFormTitle");
  if (titleEl)
    titleEl.innerHTML =
      '<i class="bi bi-person-plus-fill me-1"></i> إضافة عضو فريق / مشرف جديد';
  document.getElementById("teamCancelEditBtn")?.classList.add("d-none");
}

async function toggleTeamMember(adminId) {
  const res = await SVU_ADMIN_AUTH.toggleTeamMemberActive(adminId);
  if (!res.ok) return showToast(res.error, "danger");
  playNotificationSound("status");
  showToast(
    res.admin.active ? "تم تفعيل حساب المشرف." : "تم إيقاف حساب المشرف.",
    res.admin.active ? "success" : "warning",
  );
  renderTeamSection();
}

async function deleteTeamMember(adminId, name) {
  const ok = await svuConfirm({
    title: "حذف حساب مشرف",
    message: `هل أنت متأكد من حذف حساب المشرف "${name}" نهائياً؟`,
    confirmText: "نعم، حذف الحساب",
    cancelText: "إلغاء",
    variant: "danger",
  });
  if (!ok) return;

  const res = await SVU_ADMIN_AUTH.deleteTeamMember(adminId);
  if (!res.ok) return showToast(res.error, "danger");
  playNotificationSound("status");
  showToast("تم حذف حساب المشرف بنجاح.", "warning");
  renderTeamSection();
}

/* ---------------------------------------------------------
10. النوافذ المنبثقة (التفاصيل + التذكير + مراسلة الإيميل + رفع الحل + تكبير الإشعار)
   --------------------------------------------------------- */
function ensureSolutionReadyEmailOption() {
  const solModal = document.getElementById("uploadSolutionModal");
  if (!solModal || document.getElementById("solSendReadyEmailWrap")) return;

  const doneChk = document.getElementById("solMarkDoneCheck");
  const anchor = doneChk
    ? doneChk.closest(".form-check") || doneChk.parentElement
    : null;
  const body = solModal.querySelector(".modal-body");

  const wrap = document.createElement("div");
  wrap.id = "solSendReadyEmailWrap";
  wrap.className = "form-check mt-2 p-2 px-3 bg-light border rounded-3";
  wrap.innerHTML = `
    <input class="form-check-input" type="checkbox" id="solSendReadyEmailCheck" checked />
    <label class="form-check-label small fw-semibold" for="solSendReadyEmailCheck">
      <i class="bi bi-envelope-check-fill text-primary me-1"></i>
      إرسال إشعار فوري إلى بريد الطالب بجهوزية الحل
    </label>
    <div id="solSendReadyEmailHint" class="text-muted mt-1" style="font-size:0.74rem;"></div>`;

  if (anchor && anchor.parentElement) {
    anchor.insertAdjacentElement("afterend", wrap);
  } else if (body) {
    body.appendChild(wrap);
  }
}

function initModalsAndHandlers() {
  const detEl = document.getElementById("orderDetailsModal");
  const solEl = document.getElementById("uploadSolutionModal");
  const zoomEl = document.getElementById("imageZoomModal");

  if (detEl) orderDetailsModal = new bootstrap.Modal(detEl);
  if (solEl) uploadSolutionModal = new bootstrap.Modal(solEl);
  if (zoomEl) imageZoomModal = new bootstrap.Modal(zoomEl);

  ensureSolutionReadyEmailOption();

  // زر "تذكير بجاهزية الخدمة" + زر "مراسلة بالإيميل" داخل نافذة تفاصيل الطلب
  const detailWaBtn = document.getElementById("detailWhatsappBtn");
  if (detailWaBtn) {
    if (!document.getElementById("detailReadyReminderBtn")) {
      const remBtn = document.createElement("button");
      remBtn.type = "button";
      remBtn.id = "detailReadyReminderBtn";
      remBtn.className = "btn btn-warning text-dark fw-bold";
      remBtn.innerHTML =
        '<i class="bi bi-bell-fill me-1"></i> تذكير بجاهزية الخدمة';
      remBtn.addEventListener("click", () => {
        if (currentDetailOrderId)
          sendReadyServiceReminder(currentDetailOrderId);
      });
      detailWaBtn.insertAdjacentElement("beforebegin", remBtn);
    }

    if (!document.getElementById("detailEmailBtn")) {
      const emailBtn = document.createElement("button");
      emailBtn.type = "button";
      emailBtn.id = "detailEmailBtn";
      emailBtn.className = "btn btn-outline-info fw-bold d-none";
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
      const oldOrder = SVU_DB.getOrderById(currentDetailOrderId);
      if (!oldOrder) return;

      const updates = {};
      const actions = [];

      if (SVU_ADMIN_AUTH.hasPermission("editOrderPrice")) {
        const newPrice = Number(
          document.getElementById("detailPriceInput")?.value || 0,
        );
        if (newPrice !== Number(oldOrder.price || 0)) {
          updates.price = newPrice;
          actions.push(`تعديل السعر إلى ${formatPrice(newPrice)}`);
        }
      }

      if (SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) {
        const newStatus = document.getElementById("detailStatusSelect")?.value;
        if (newStatus && newStatus !== oldOrder.status) {
          updates.status = newStatus;
          const label = SVU_STATUSES[newStatus]?.label || newStatus;
          actions.push(`تغيير الحالة إلى "${label}"`);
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

      if (actions.length > 0) {
        SVU_DB.updateOrder(currentDetailOrderId, updates, actions.join(" • "));
        if (updates.status) {
          showStatusPopupNotification(
            updates.status,
            currentDetailOrderId,
            "تم حفظ التعديلات وتحديث حالة الطلب.",
          );
        } else {
          playNotificationSound("status");
          showToast(
            `تم تحديث بيانات الطلب ${currentDetailOrderId} بنجاح.`,
            "success",
          );
        }
      }

      orderDetailsModal?.hide();
      renderAllAdminViews();
    });

  document.getElementById("solFileInput")?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) {
      uploadedSolutionDataUrl = "";
      return;
    }
    if (file.size > 600 * 1024) {
      showToast(
        "حجم الملف أكبر من 600KB. يُفضّل رفعه على Google Drive ولصق الرابط هنا.",
        "warning",
      );
      e.target.value = "";
      uploadedSolutionDataUrl = "";
      return;
    }
    setVal("solFileNameInput", file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      uploadedSolutionDataUrl = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("saveSolutionBtn")?.addEventListener("click", () => {
    if (
      !currentSolutionOrderId ||
      !SVU_ADMIN_AUTH.hasPermission("manageOrderWork")
    )
      return;

    const targetOrder = SVU_DB.getOrderById(currentSolutionOrderId);
    const studentEmail = getStudentEmailForOrder(targetOrder);
    const sendEmailChk = document.getElementById("solSendReadyEmailCheck");
    const shouldSendReadyEmail = Boolean(
      sendEmailChk && sendEmailChk.checked && studentEmail,
    );

    const fileName =
      document.getElementById("solFileNameInput").value.trim() ||
      `${currentSolutionOrderId}_Solution.pdf`;
    const externalLink = document.getElementById("solLinkInput").value.trim();
    const markDone = document.getElementById("solMarkDoneCheck").checked;
    const updates = {
      solutionFileName: fileName,
      solutionLink: externalLink || uploadedSolutionDataUrl || "#",
    };
    if (markDone) updates.status = "done";

    SVU_DB.updateOrder(
      currentSolutionOrderId,
      updates,
      `رفع الحل النهائي (${fileName})${markDone ? " وتجهيز الطلب للاستلام" : ""}`,
    );
    uploadSolutionModal?.hide();
    showStatusPopupNotification(
      markDone ? "done" : "progress",
      currentSolutionOrderId,
      "تم رفع الحل النهائي بنجاح وتجهيزه للطالب!",
    );
    renderAllAdminViews();

    if (shouldSendReadyEmail && targetOrder) {
      sendOrderReadyEmailNotice(targetOrder, studentEmail, fileName);
    }
  });
}

function openOrderDetailsModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order || !SVU_ADMIN_AUTH.canSeeOrder(order)) return;
  currentDetailOrderId = order.id;

  const progName = SVU_PROGRAMS[order.program]?.name || order.program;
  const srvName = SVU_SERVICES[order.service]?.name || order.service;
  const payName =
    SVU_PAYMENT_METHODS[order.paymentMethod]?.name || order.paymentMethod;
  const studentEmail = getStudentEmailForOrder(order);

  const detailIdEl = document.getElementById("detailOrderId");
  if (detailIdEl) {
    detailIdEl.textContent = order.id;
    detailIdEl.style.cursor = "pointer";
    detailIdEl.title = "اضغط لنسخ رقم الطلب";
    detailIdEl.onclick = () =>
      svuCopyText(order.id, `تم نسخ رقم الطلب ${order.id}`);
  }

  setTextMulti(["detailStudentName"], order.studentName || "-");
  setTextMulti(["detailStudentId"], order.studentId || "-");
  setTextMulti(["detailStudentPhone", "detailPhone"], order.phone || "-");
  setTextMulti(["detailProgram"], progName || "-");
  setTextMulti(["detailService"], srvName || "-");
  setTextMulti(["detailCourseCode"], order.courseCode || "-");
  setTextMulti(["detailDeadline"], formatArabicDate(order.deadline));
  setTextMulti(
    ["detailDetails", "detailNotes"],
    order.details || "لا توجد ملاحظات إضافية.",
  );
  setTextMulti(["detailTaskFile"], order.taskFileName || "-");
  setTextMulti(["detailPaymentMethod", "detailPayMethod"], payName || "-");
  setTextMulti(["detailPaymentRef", "detailPayRef"], order.paymentRef || "-");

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
    priceInput.value = Number(order.price || 0);
    priceInput.disabled = !SVU_ADMIN_AUTH.hasPermission("editOrderPrice");
  }

  const statusSel = document.getElementById("detailStatusSelect");
  if (statusSel) {
    statusSel.value = order.status || "pending";
    statusSel.disabled = !SVU_ADMIN_AUTH.hasPermission("manageOrderWork");
  }

  const assignSel = document.getElementById("detailAssignedAdminSelect");
  if (assignSel) {
    assignSel.innerHTML =
      '<option value="">— غير مسنَد لأي مشرف —</option>' +
      SVU_ADMIN_AUTH.getActiveAdmins()
        .map(
          (a) =>
            `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`,
        )
        .join("");
    assignSel.value = order.assignedAdminId || "";
    assignSel.disabled = !SVU_ADMIN_AUTH.hasPermission("assignOrders");
  }

  // عرض سجل الحركات + التقييم إن وُجد
  const historyEl =
    document.getElementById("detailHistoryList") ||
    document.getElementById("detailOrderHistory");
  if (historyEl) {
    const ratingBlock = order.rating
      ? `<div class="alert alert-warning py-2 px-3 small mb-2">
           <strong><i class="bi bi-star-fill me-1"></i> تقييم الطالب: ${order.rating}/5</strong>
           ${order.ratingComment ? `<div class="mt-1">"${escapeHtml(order.ratingComment)}"</div>` : ""}
         </div>`
      : "";
    const histItems = Array.isArray(order.history) ? order.history : [];
    const listHtml = histItems.length
      ? histItems
          .map(
            (h) => `
              <div class="border-bottom py-2 small">
                <div class="fw-semibold">${escapeHtml(h.action)}</div>
                <div class="text-muted" style="font-size:0.75rem;">
                  بواسطة: ${escapeHtml(h.byName || "النظام")} • ${formatArabicDateTime(h.at)}
                </div>
              </div>`,
          )
          .join("")
      : '<div class="text-muted small py-2">لا توجد حركات مسجلة بعد.</div>';
    historyEl.innerHTML = ratingBlock + listHtml;
  }

  const waBtn = document.getElementById("detailWhatsappBtn");
  if (waBtn) {
    const waPhone = formatWhatsAppPhone(order.phone);
    const waMsg = encodeURIComponent(
      `مرحباً ${order.studentName}، معك إدارة منصة ${SVU_CONFIG.brandName} بخصوص طلبك رقم ${order.id} (${order.courseCode}).`,
    );
    waBtn.href = `https://wa.me/${waPhone}?text=${waMsg}`;
  }

  const emailBtn = document.getElementById("detailEmailBtn");
  if (emailBtn) {
    emailBtn.classList.toggle("d-none", !studentEmail);
  }

  const remBtn = document.getElementById("detailReadyReminderBtn");
  if (remBtn) remBtn.classList.toggle("d-none", order.status === "cancelled");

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
    if (studentEmail) {
      emailChk.disabled = false;
      emailChk.checked = true;
      emailHint.innerHTML = `سيُرسل الإشعار تلقائياً من بريد المنصة إلى: <strong dir="ltr" class="text-primary">${escapeHtml(studentEmail)}</strong>`;
    } else {
      emailChk.disabled = true;
      emailChk.checked = false;
      emailHint.textContent = "لا يوجد بريد إلكتروني مسجّل لهذا الطالب.";
    }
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
11. المزامنة اللحظية وإشعارات الأدمن (الداخلية + شريط الموبايل)
   --------------------------------------------------------- */
function initLiveSyncListener() {
  window.addEventListener("svu:orders-updated", (e) => {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    renderAllAdminViews();

    const detail = e.detail || {};
    if (detail.isLocal) return;

    const added = Array.isArray(detail.addedOrders) ? detail.addedOrders : [];
    const changes = Array.isArray(detail.statusChanges)
      ? detail.statusChanges
      : [];

    if (added.length > 0) {
      added.forEach((order) => {
        if (!SVU_ADMIN_AUTH.canSeeOrder(order)) return;
        svuVibrate([40, 30, 60]);
        playNotificationSound("success");
        showToast(
          `طالب: ${order.studentName} • مادة: ${order.courseCode || "-"} (${formatPrice(order.price)})`,
          "success",
          `وصل طلب جديد ${order.id}!`,
        );
        SVU_PUSH.sendSystemNotification(
          `طلب جديد ${order.id} - ${SVU_CONFIG.brandName}`,
          `${order.studentName} — ${order.courseCode || ""} (${formatPrice(order.price)})`,
          "./admin.html",
          true,
        );
      });
      return;
    }

    if (changes.length > 0) {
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
  });

  window.addEventListener("svu:students-updated", (e) => {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    renderAllAdminViews();
    if (!e.detail?.isLocal && SVU_ADMIN_AUTH.hasPermission("viewStudents")) {
      playNotificationSound("status");
      showToast("تم تسجيل طالب جديد أو تحديث بيانات الطلاب للتو.", "info");
    }
  });

  window.addEventListener("svu:settings-updated", () => {
    if (currentActiveSection === "settings") loadPaymentSettingsIntoForm();
  });

  window.addEventListener("svu:catalog-updated", () => {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    renderAllAdminViews();
  });

  window.addEventListener("svu:app-stats-updated", () => {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    renderAdminAppStatsStrip();
  });
}

/* ---------------------------------------------------------
12. تصدير الجداول إلى ملف Excel (CSV مع UTF-8 BOM)
   --------------------------------------------------------- */
function bindExcelExportButtons() {
  const bindIfNeeded = (id, fn) => {
    const btn = document.getElementById(id);
    if (btn && !btn.getAttribute("onclick")) {
      btn.addEventListener("click", fn);
    }
  };
  bindIfNeeded("exportOrdersBtn", exportOrdersToExcel);
  bindIfNeeded("exportStudentsBtn", exportStudentsToExcel);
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
    showToast("ليس لديك صلاحية تصدير ملفات إكسل.", "warning");
    return;
  }
  const orders = SVU_ADMIN_AUTH.getVisibleOrders();
  const headers = [
    "رقم الطلب",
    "اسم الطالب",
    "الرقم الجامعي",
    "الهاتف",
    "البريد الإلكتروني",
    "الفرع",
    "الخدمة",
    "المادة",
    "موعد التسليم",
    "السعر",
    "الحالة",
    "طريقة الدفع",
    "رقم الإشعار",
    "المشرف المسؤول",
    "التقييم",
    "تاريخ الإنشاء",
  ];
  const rows = orders.map((o) => [
    o.id,
    o.studentName,
    o.studentId,
    o.phone,
    getStudentEmailForOrder(o),
    SVU_PROGRAMS[o.program]?.name || o.program,
    SVU_SERVICES[o.service]?.name || o.service,
    o.courseCode,
    o.deadline,
    o.price,
    SVU_STATUSES[o.status]?.label || o.status,
    SVU_PAYMENT_METHODS[o.paymentMethod]?.name || o.paymentMethod,
    o.paymentRef || "",
    o.assignedAdminName || "",
    o.rating ? `${o.rating}/5` : "",
    formatArabicDateTime(o.createdAt),
  ]);

  downloadCsvFile(
    `SVU_Orders_${getLocalDateIso(new Date())}.csv`,
    headers,
    rows,
  );
  playNotificationSound("success");
  showToast("تم تصدير جدول الطلبات إلى ملف Excel بنجاح.", "success");
}

function exportStudentsToExcel() {
  if (!SVU_ADMIN_AUTH.hasPermission("exportExcel")) {
    showToast("ليس لديك صلاحية تصدير ملفات إكسل.", "warning");
    return;
  }
  const students = SVU_AUTH.getStudents();
  const headers = [
    "الاسم الكامل",
    "الرقم الجامعي",
    "الفرع",
    "رقم الواتساب",
    "البريد الإلكتروني",
    "الحالة",
    "تاريخ التسجيل",
  ];
  const rows = students.map((s) => [
    s.fullName,
    s.studentId,
    SVU_PROGRAMS[s.program]?.name || s.program,
    s.phone,
    s.email || "",
    s.status === "suspended" ? "مجمّد" : "نشط",
    formatArabicDate(s.createdAt),
  ]);

  downloadCsvFile(
    `SVU_Students_${getLocalDateIso(new Date())}.csv`,
    headers,
    rows,
  );
  playNotificationSound("success");
  showToast("تم تصدير قائمة الطلاب إلى ملف Excel بنجاح.", "success");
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
  if (digits.startsWith("09") && digits.length === 10)
    return "963" + digits.slice(1);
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
/* === نهاية ملف admin.js === */
