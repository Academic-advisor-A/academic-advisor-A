/* =========================================================
   منصة المرشد الأكاديمي (SVU) - منطق لوحة تحكم الأدمن (admin.js)
   ========================================================= */

let currentDetailOrderId = null;
let currentSolutionOrderId = null;
let uploadedSolutionDataUrl = "";
let pendingBarcodeDataUrl = null;
let currentActiveSection = "overview";

let orderDetailsModal = null;
let uploadSolutionModal = null;
let imageZoomModal = null;

document.addEventListener("DOMContentLoaded", async function () {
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

  if (SVU_ADMIN_AUTH.getCurrentAdmin()) {
    unlockAdminDashboard(false);
  }
});

/* ---------------------------------------------------------
1. شاشة القفل والدخول والخروج وتطبيق الصلاحيات
   --------------------------------------------------------- */
function initAdminLockScreen() {
  const loginForm = document.getElementById("adminLoginForm");
  const errorBox = document.getElementById("adminLoginError");
  const toggleBtn = document.getElementById("toggleAdminPassBtn");
  const passInput = document.getElementById("adminPassword");

  if (toggleBtn && passInput) {
    toggleBtn.addEventListener("click", function () {
      const isHidden = passInput.type === "password";
      passInput.type = isHidden ? "text" : "password";
      toggleBtn.innerHTML = isHidden
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
    });
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    errorBox.classList.add("d-none");

    const user = document.getElementById("adminUsername").value.trim();
    const pass = passInput.value;

    const res = SVU_ADMIN_AUTH.login(user, pass);
    if (!res.ok) {
      errorBox.textContent = res.error;
      errorBox.classList.remove("d-none");
      playNotificationSound("error");
      return;
    }

    playNotificationSound("success");
    unlockAdminDashboard(true);
  });

  document.querySelectorAll(".admin-logout-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      SVU_ADMIN_AUTH.logout();
      document.getElementById("adminDashboardApp").classList.add("d-none");
      document.getElementById("adminLockScreen").classList.remove("d-none");
      document.getElementById("adminPassword").value = "";
      showToast("تم قفل لوحة التحكم بنجاح.", "info");
    });
  });
}

function unlockAdminDashboard(showWelcomeToast) {
  const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
  if (!admin) return;

  document.getElementById("adminLockScreen").classList.add("d-none");
  document.getElementById("adminDashboardApp").classList.remove("d-none");

  applyAdminIdentityAndPermissions();

  // اختيار أول قسم مسموح لهذا الحساب تلقائياً
  const firstAllowed = getFirstAllowedSection();
  switchAdminSection(firstAllowed);

  if (showWelcomeToast !== false) {
    showToast("مرحباً بك، " + admin.name, "success");
  }
}

function applyAdminIdentityAndPermissions() {
  const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
  if (!admin) return;

  const isOwner = SVU_ADMIN_AUTH.isOwner(admin);

  // تحديث شارة الحساب الحالي (في الديسكتوب والموبايل)
  document.querySelectorAll(".current-admin-name-label").forEach(function (el) {
    el.textContent = admin.name;
  });
  const userEl = document.getElementById("currentAdminUsernameLabel");
  if (userEl) userEl.textContent = "@" + admin.username;

  document.querySelectorAll(".current-admin-role-badge").forEach(function (el) {
    el.textContent = isOwner ? "المالك" : "مشرف";
    el.classList.toggle("bg-danger", isOwner);
    el.classList.toggle("bg-primary", !isOwner);
  });

  const topbarOwnerItem = document.getElementById("topbarOwnerTeamItem");
  if (topbarOwnerItem) {
    topbarOwnerItem.classList.toggle("d-none", !isOwner);
  }

  // إظهار/إخفاء أزرار القائمة الجانبية حسب الصلاحيات
  document.querySelectorAll(".admin-nav-btn").forEach(function (btn) {
    const perm = btn.dataset.perm;
    const allowed = perm ? SVU_ADMIN_AUTH.hasPermission(perm, admin) : true;
    btn.classList.toggle("d-none", !allowed);
  });

  // إظهار/إخفاء أزرار تصدير الإكسل
  const canExcel = SVU_ADMIN_AUTH.hasPermission("exportExcel", admin);
  document.querySelectorAll(".excel-export-btn").forEach(function (btn) {
    btn.classList.toggle("d-none", !canExcel);
  });

  // عناصر الإحصائيات حسب الصلاحية
  const revCard = document.getElementById("overviewRevenueCard");
  if (revCard) {
    revCard.classList.toggle(
      "d-none",
      !SVU_ADMIN_AUTH.hasPermission("viewRevenue", admin),
    );
  }
  const payBtnBox = document.getElementById("overviewPaymentsBtnBox");
  if (payBtnBox) {
    payBtnBox.classList.toggle(
      "d-none",
      !SVU_ADMIN_AUTH.hasPermission("reviewPayments", admin),
    );
  }
  const stuCard = document.getElementById("kpiStudentsCard");
  if (stuCard) {
    stuCard.classList.toggle(
      "d-none",
      !SVU_ADMIN_AUTH.hasPermission("viewStudents", admin),
    );
  }
}

function getFirstAllowedSection() {
  const order = [
    { sec: "overview", perm: "viewOverview" },
    { sec: "orders", perm: "viewOrders" },
    { sec: "payments", perm: "reviewPayments" },
    { sec: "students", perm: "viewStudents" },
    { sec: "catalog", perm: "manageCatalog" },
    { sec: "settings", perm: "editPaymentSettings" },
    { sec: "team", perm: "manageTeam" },
  ];
  for (let i = 0; i < order.length; i++) {
    if (SVU_ADMIN_AUTH.hasPermission(order[i].perm)) {
      return order[i].sec;
    }
  }
  return "overview";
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
2. التنقل بين أقسام اللوحة + حقن قوائم معايير البحث + التحديث الشامل
   --------------------------------------------------------- */
function injectSearchByDropdown(inputEl, selectId, optionsHtml) {
  if (!inputEl) return null;
  let sel = document.getElementById(selectId);
  if (sel) return sel;

  sel = document.createElement("select");
  sel.id = selectId;
  sel.className = "form-select";
  sel.style.maxWidth = "155px";
  sel.style.flex = "0 0 auto";
  sel.innerHTML = optionsHtml;

  if (
    inputEl.parentElement &&
    inputEl.parentElement.classList.contains("input-group")
  ) {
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

  const placeholders = {
    id: "أدخل رقم الطلب بدقة (مثال: 2 أو #2)...",
    studentName: "ابحث باسم الطالب...",
    studentId: "ابحث بالرقم الجامعي...",
    course: "ابحث برمز أو اسم المادة...",
    phone: "ابحث برقم الواتساب...",
    paymentRef: "ابحث برقم الإشعار أو الحوالة...",
    all: "بحث شامل في الطلبات...",
  };
  input.placeholder = placeholders[sel.value] || "ابحث في الطلبات...";
}

function updateStudentsSearchPlaceholder() {
  const input = document.getElementById("studentsSearchInput");
  const sel = document.getElementById("studentsSearchBy");
  if (!input || !sel) return;

  const placeholders = {
    name: "ابحث باسم الطالب...",
    studentId: "ابحث بالرقم الجامعي...",
    phone: "ابحث برقم الواتساب...",
    all: "بحث شامل في حسابات الطلاب...",
  };
  input.placeholder = placeholders[sel.value] || "ابحث في حسابات الطلاب...";
}

function initNavigationEvents() {
  document.querySelectorAll(".admin-nav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      switchAdminSection(btn.dataset.section);

      const offcanvasEl = document.getElementById("adminMobileSidebar");
      if (offcanvasEl) {
        const instance = bootstrap.Offcanvas.getInstance(offcanvasEl);
        if (instance) instance.hide();
      }
    });
  });

  const refreshBtn = document.getElementById("refreshAdminBtn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      renderAllAdminViews();
      showToast("تم تحديث جميع البيانات بنجاح.", "info");
    });
  }

  // حقن القائمة المنسدلة لاختيار معيار البحث في جدول الطلبات
  const ordersSearchInput = document.getElementById("ordersSearchInput");
  const ordersSearchBy = injectSearchByDropdown(
    ordersSearchInput,
    "ordersSearchBy",
    '<option value="id">رقم الطلب</option>' +
      '<option value="studentName">اسم الطالب</option>' +
      '<option value="studentId">الرقم الجامعي</option>' +
      '<option value="course">المادة</option>' +
      '<option value="phone">رقم الواتساب</option>' +
      '<option value="paymentRef">رقم الإشعار</option>' +
      '<option value="all">الكل</option>',
  );
  updateOrdersSearchPlaceholder();

  if (ordersSearchBy) {
    ordersSearchBy.addEventListener("change", function () {
      updateOrdersSearchPlaceholder();
      renderOrdersTable();
    });
  }

  ordersSearchInput.addEventListener("input", renderOrdersTable);
  document
    .getElementById("ordersStatusFilter")
    .addEventListener("change", renderOrdersTable);
  document
    .getElementById("ordersProgramFilter")
    .addEventListener("change", renderOrdersTable);
  document
    .getElementById("resetOrdersFilterBtn")
    .addEventListener("click", function () {
      document.getElementById("ordersSearchInput").value = "";
      if (ordersSearchBy) {
        ordersSearchBy.value = "id";
        updateOrdersSearchPlaceholder();
      }
      document.getElementById("ordersStatusFilter").value = "all";
      document.getElementById("ordersProgramFilter").value = "all";
      renderOrdersTable();
    });

  // حقن القائمة المنسدلة لاختيار معيار البحث في جدول الطلاب
  const studentsSearchInput = document.getElementById("studentsSearchInput");
  const studentsSearchBy = injectSearchByDropdown(
    studentsSearchInput,
    "studentsSearchBy",
    '<option value="name">اسم الطالب</option>' +
      '<option value="studentId">الرقم الجامعي</option>' +
      '<option value="phone">رقم الواتساب</option>' +
      '<option value="all">الكل</option>',
  );
  updateStudentsSearchPlaceholder();

  if (studentsSearchBy) {
    studentsSearchBy.addEventListener("change", function () {
      updateStudentsSearchPlaceholder();
      renderStudentsTable();
    });
  }

  studentsSearchInput.addEventListener("input", renderStudentsTable);
  document
    .getElementById("studentsProgramFilter")
    .addEventListener("change", renderStudentsTable);
}

function switchAdminSection(sectionName) {
  const requiredPerm = getPermForSection(sectionName);
  if (!SVU_ADMIN_AUTH.hasPermission(requiredPerm)) {
    showToast("ليس لديك صلاحية للوصول إلى هذا القسم.", "warning");
    return;
  }

  currentActiveSection = sectionName;

  document.querySelectorAll(".admin-section").forEach(function (sec) {
    sec.classList.add("d-none");
  });
  const target = document.getElementById("section-" + sectionName);
  if (target) target.classList.remove("d-none");

  document.querySelectorAll(".admin-nav-btn").forEach(function (btn) {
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
  const selects = [
    document.getElementById("ordersProgramFilter"),
    document.getElementById("studentsProgramFilter"),
  ];
  selects.forEach(function (sel) {
    if (!sel) return;
    const prev = sel.value || "all";
    sel.innerHTML = '<option value="all">جميع الفروع الدراسية</option>';
    Object.entries(SVU_PROGRAMS).forEach(function (entry) {
      const opt = document.createElement("option");
      opt.value = entry[0];
      opt.textContent = entry[1].name;
      sel.appendChild(opt);
    });
    sel.value = prev;
  });
}

function renderAllAdminViews() {
  if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
  applyAdminIdentityAndPermissions();
  populateProgramFilters();
  renderOverviewSection();
  renderOrdersTable();
  renderPaymentsSection();
  renderStudentsTable();
  if (SVU_ADMIN_AUTH.hasPermission("manageCatalog")) {
    renderCatalogSection();
  }
  if (SVU_ADMIN_AUTH.isOwner()) {
    renderTeamSection();
  }
}

/* ---------------------------------------------------------
3. القسم الأول: الإحصائيات العامة وأقرب المواعيد
   --------------------------------------------------------- */
function renderOverviewSection() {
  const orders = SVU_ADMIN_AUTH.getVisibleOrders();
  const students = SVU_AUTH.getStudents();
  const todayStr = new Date().toISOString().split("T")[0];
  const isAssignedOnly = SVU_ADMIN_AUTH.getOrdersScope() === "assigned";

  const scopeHint = document.getElementById("overviewScopeHint");
  if (scopeHint) {
    scopeHint.textContent = isAssignedOnly
      ? "تعرض هذه الإحصائيات الطلبات المخصّصة لحسابك فقط"
      : "نظرة سريعة على جميع طلبات المنصة والمواعيد العاجلة";
  }

  const todayCount = orders.filter(function (o) {
    return String(o.createdAt || "").startsWith(todayStr);
  }).length;
  const pendingCount = orders.filter(function (o) {
    return o.status === "pending";
  }).length;
  const progressCount = orders.filter(function (o) {
    return o.status === "paid" || o.status === "progress";
  }).length;
  const doneCount = orders.filter(function (o) {
    return o.status === "done";
  }).length;
  const cancelledCount = orders.filter(function (o) {
    return o.status === "cancelled";
  }).length;

  const confirmedRevenue = orders
    .filter(function (o) {
      return (
        o.status === "paid" || o.status === "progress" || o.status === "done"
      );
    })
    .reduce(function (sum, o) {
      return sum + Number(o.price || 0);
    }, 0);

  document.getElementById("kpiToday").textContent = todayCount;
  document.getElementById("kpiPending").textContent = pendingCount;
  document.getElementById("kpiProgress").textContent = progressCount;
  document.getElementById("kpiDone").textContent = doneCount;
  document.getElementById("kpiCancelled").textContent = cancelledCount;
  document.getElementById("kpiStudents").textContent = students.length;
  document.getElementById("kpiRevenue").textContent =
    formatPrice(confirmedRevenue);

  document
    .querySelectorAll(".pending-payments-badge")
    .forEach(function (badge) {
      badge.textContent = pendingCount;
      badge.classList.toggle("d-none", pendingCount === 0);
    });

  const urgentBody = document.getElementById("urgentDeadlinesBody");
  const activeOrders = orders
    .filter(function (o) {
      return o.status !== "done" && o.status !== "cancelled";
    })
    .sort(function (a, b) {
      return new Date(a.deadline) - new Date(b.deadline);
    })
    .slice(0, 5);

  if (activeOrders.length === 0) {
    urgentBody.innerHTML =
      '<tr><td colspan="6" class="text-center py-4 text-muted">لا توجد طلبات نشطة حالياً.</td></tr>';
    return;
  }

  urgentBody.innerHTML = activeOrders
    .map(function (o) {
      const st = SVU_STATUSES[o.status] || SVU_STATUSES.pending;
      const srvName = SVU_SERVICES[o.service]
        ? SVU_SERVICES[o.service].name
        : o.service;
      return (
        "<tr>" +
        '<td><span class="badge bg-primary">' +
        escapeHtml(o.id) +
        "</span></td>" +
        "<td>" +
        '<div class="fw-bold">' +
        escapeHtml(o.studentName) +
        "</div>" +
        '<small class="text-muted">' +
        escapeHtml(o.studentId) +
        "</small>" +
        "</td>" +
        "<td>" +
        '<div class="fw-semibold">' +
        escapeHtml(o.courseCode) +
        "</div>" +
        '<small class="text-muted">' +
        escapeHtml(srvName) +
        "</small>" +
        "</td>" +
        "<td>" +
        buildDeadlineHtml(o.deadline, o.status) +
        "</td>" +
        '<td><span class="badge ' +
        st.badgeClass +
        ' rounded-pill px-3 py-2">' +
        st.label +
        "</span></td>" +
        "<td>" +
        '<button type="button" class="btn btn-sm btn-outline-primary" onclick="openOrderDetailsModal(\'' +
        escapeHtml(o.id) +
        '\')"><i class="bi bi-eye"></i> فتح</button>' +
        "</td>" +
        "</tr>"
      );
    })
    .join("");
}

/* ---------------------------------------------------------
4. القسم الثاني: جدول إدارة الطلبات الواردة + الإسناد + التقييم
   --------------------------------------------------------- */
function renderOrdersTable() {
  const allOrders = SVU_ADMIN_AUTH.getVisibleOrders();
  const isAssignedOnly = SVU_ADMIN_AUTH.getOrdersScope() === "assigned";
  const canWork = SVU_ADMIN_AUTH.hasPermission("manageOrderWork");
  const canAssign = SVU_ADMIN_AUTH.hasPermission("assignOrders");
  const canDelete = SVU_ADMIN_AUTH.hasPermission("deleteOrders");
  const activeAdmins = SVU_ADMIN_AUTH.getActiveAdmins();

  const ordersScopeHint = document.getElementById("ordersScopeHint");
  if (ordersScopeHint) {
    ordersScopeHint.textContent = isAssignedOnly
      ? "تظهر هنا الطلبات المخصّصة لحسابك فقط، مرتبة حسب الأقرب موعداً للتسليم"
      : "مرتبة تلقائياً حسب الأقرب موعداً للتسليم (Urgent Deadlines أولاً)";
  }

  const rawQuery = document.getElementById("ordersSearchInput").value.trim();
  const searchByEl = document.getElementById("ordersSearchBy");
  const searchMode = searchByEl ? searchByEl.value : "id";
  const statusFilter = document.getElementById("ordersStatusFilter").value;
  const programFilter = document.getElementById("ordersProgramFilter").value;

  const filtered = allOrders.filter(function (o) {
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    const matchProg = programFilter === "all" || o.program === programFilter;
    const matchQuery =
      !rawQuery || matchesAdminOrderSearch(o, rawQuery, searchMode);
    return matchStatus && matchProg && matchQuery;
  });

  const priorityWeight = function (status) {
    if (status === "done") return 2;
    if (status === "cancelled") return 3;
    return 1;
  };

  filtered.sort(function (a, b) {
    const weightDiff = priorityWeight(a.status) - priorityWeight(b.status);
    if (weightDiff !== 0) return weightDiff;
    return new Date(a.deadline) - new Date(b.deadline);
  });

  document.getElementById("ordersCountLabel").textContent =
    filtered.length + " طلب";
  const tbody = document.getElementById("ordersTableBody");

  if (filtered.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="8" class="text-center py-5 text-muted">لا توجد طلبات مطابقة للعرض حالياً.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map(function (o) {
      const progName = SVU_PROGRAMS[o.program]
        ? SVU_PROGRAMS[o.program].name
        : o.program;
      const srvName = SVU_SERVICES[o.service]
        ? SVU_SERVICES[o.service].name
        : o.service;
      const st = SVU_STATUSES[o.status] || SVU_STATUSES.pending;
      const waPhone = formatWhatsAppPhone(o.phone);
      const waMsg = encodeURIComponent(
        "مرحباً " +
          o.studentName +
          "، معك إدارة منصة " +
          SVU_CONFIG.brandName +
          " بخصوص طلبك رقم " +
          o.id +
          " (" +
          o.courseCode +
          ").",
      );

      // عمود إسناد الطلب للمشرف
      let assignCellHtml = "";
      if (canAssign) {
        const opts = ['<option value="">— غير مسنَد —</option>']
          .concat(
            activeAdmins.map(function (adm) {
              const sel = o.assignedAdminId === adm.id ? "selected" : "";
              return (
                '<option value="' +
                escapeHtml(adm.id) +
                '" ' +
                sel +
                ">" +
                escapeHtml(adm.name) +
                "</option>"
              );
            }),
          )
          .join("");
        assignCellHtml =
          '<select class="form-select form-select-sm" style="min-width:135px" onchange="quickAssignOrder(\'' +
          escapeHtml(o.id) +
          "', this.value)\">" +
          opts +
          "</select>";
      } else {
        assignCellHtml = o.assignedAdminName
          ? '<span class="badge bg-light text-dark border"><i class="bi bi-person-check me-1"></i>' +
            escapeHtml(o.assignedAdminName) +
            "</span>"
          : '<span class="text-muted small">—</span>';
      }

      // عمود تغيير الحالة
      let statusCellHtml = "";
      if (canWork) {
        statusCellHtml =
          '<select class="form-select form-select-sm fw-semibold" style="min-width:140px" onchange="quickChangeOrderStatus(\'' +
          escapeHtml(o.id) +
          "', this.value)\">" +
          '<option value="pending" ' +
          (o.status === "pending" ? "selected" : "") +
          ">قيد المراجعة</option>" +
          '<option value="paid" ' +
          (o.status === "paid" ? "selected" : "") +
          ">تم تأكيد الدفع</option>" +
          '<option value="progress" ' +
          (o.status === "progress" ? "selected" : "") +
          ">قيد الإنجاز</option>" +
          '<option value="done" ' +
          (o.status === "done" ? "selected" : "") +
          ">جاهز للاستلام</option>" +
          '<option value="cancelled" ' +
          (o.status === "cancelled" ? "selected" : "") +
          ">ملغي من الطالب</option>" +
          "</select>";
      } else {
        statusCellHtml =
          '<span class="badge ' +
          st.badgeClass +
          ' rounded-pill px-3 py-2">' +
          st.label +
          "</span>";
      }

      const uploadBtnHtml = canWork
        ? '<button type="button" class="btn btn-sm btn-outline-success" title="رفع الحل النهائي" onclick="openUploadSolutionModal(\'' +
          escapeHtml(o.id) +
          '\')"><i class="bi bi-cloud-arrow-up"></i></button>'
        : "";

      const deleteBtnHtml = canDelete
        ? '<button type="button" class="btn btn-sm btn-outline-danger" title="حذف الطلب نهائياً" onclick="adminDeleteOrder(\'' +
          escapeHtml(o.id) +
          '\')"><i class="bi bi-trash"></i></button>'
        : "";

      return (
        '<tr class="' +
        (o.status === "cancelled" ? "table-light opacity-75" : "") +
        '">' +
        "<td>" +
        '<span class="badge ' +
        (o.status === "cancelled" ? "bg-danger" : "bg-primary") +
        '">' +
        escapeHtml(o.id) +
        "</span>" +
        (o.solutionFileName
          ? '<div class="small text-success mt-1"><i class="bi bi-file-earmark-check"></i> مرفق حل</div>'
          : "") +
        (o.rating
          ? '<div class="small mt-1"><span class="badge bg-warning text-dark"><i class="bi bi-star-fill me-1"></i>' +
            o.rating +
            "/5</span></div>"
          : o.status === "done"
            ? '<div class="small text-muted mt-1" style="font-size:0.72rem;">بانتظار التقييم</div>'
            : "") +
        "</td>" +
        "<td>" +
        '<div class="fw-bold">' +
        escapeHtml(o.studentName) +
        "</div>" +
        '<div class="small text-muted">' +
        escapeHtml(o.studentId) +
        " • " +
        escapeHtml(progName) +
        "</div>" +
        "</td>" +
        "<td>" +
        '<div class="fw-semibold">' +
        escapeHtml(o.courseCode) +
        "</div>" +
        '<div class="small text-muted">' +
        escapeHtml(srvName) +
        "</div>" +
        "</td>" +
        "<td>" +
        buildDeadlineHtml(o.deadline, o.status) +
        "</td>" +
        '<td class="fw-bold text-primary text-nowrap">' +
        formatPrice(o.price) +
        "</td>" +
        "<td>" +
        assignCellHtml +
        "</td>" +
        "<td>" +
        statusCellHtml +
        "</td>" +
        "<td>" +
        '<div class="d-flex flex-nowrap gap-1">' +
        '<button type="button" class="btn btn-sm btn-outline-primary" title="التفاصيل وسجل الحركات" onclick="openOrderDetailsModal(\'' +
        escapeHtml(o.id) +
        '\')"><i class="bi bi-eye"></i></button>' +
        uploadBtnHtml +
        '<a href="https://wa.me/' +
        waPhone +
        "?text=" +
        waMsg +
        '" target="_blank" class="btn btn-sm btn-outline-success" title="مراسلة الطالب عبر واتساب"><i class="bi bi-whatsapp"></i></a>' +
        deleteBtnHtml +
        "</div>" +
        "</td>" +
        "</tr>"
      );
    })
    .join("");
}

function quickAssignOrder(orderId, adminId) {
  if (!SVU_ADMIN_AUTH.hasPermission("assignOrders")) {
    showToast("ليس لديك صلاحية إسناد الطلبات.", "warning");
    return;
  }
  const targetAdmin = SVU_ADMIN_AUTH.getAdmins().find(function (a) {
    return a.id === adminId;
  });
  const assignedName = targetAdmin ? targetAdmin.name : "";
  const actionText = assignedName
    ? "إسناد الطلب إلى المشرف: " + assignedName
    : "إلغاء إسناد الطلب عن المشرف";

  SVU_DB.updateOrder(
    orderId,
    {
      assignedAdminId: targetAdmin ? targetAdmin.id : "",
      assignedAdminName: assignedName,
    },
    actionText,
  );
  playNotificationSound("status");
  showToast(
    assignedName
      ? "تم إسناد الطلب " + orderId + " إلى " + assignedName
      : "تم إلغاء إسناد الطلب " + orderId,
    "success",
  );
  renderAllAdminViews();
}

function quickChangeOrderStatus(orderId, newStatus) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) {
    showToast("ليس لديك صلاحية تغيير حالة الطلب.", "warning");
    return;
  }
  const label = SVU_STATUSES[newStatus]
    ? SVU_STATUSES[newStatus].label
    : newStatus;
  SVU_DB.updateOrder(
    orderId,
    { status: newStatus },
    'تغيير حالة الطلب إلى "' + label + '"',
  );
  playNotificationSound("status");
  showToast(
    "تم تغيير حالة الطلب " + orderId + ' إلى "' + label + '"',
    "success",
  );
  renderAllAdminViews();
}

function adminDeleteOrder(orderId) {
  if (!SVU_ADMIN_AUTH.hasPermission("deleteOrders")) {
    showToast("ليس لديك صلاحية حذف الطلبات.", "warning");
    return;
  }
  if (
    !confirm(
      "هل أنت متأكد من حذف الطلب " +
        orderId +
        " نهائياً؟ لا يمكن التراجع عن هذه العملية.",
    )
  ) {
    return;
  }
  SVU_DB.deleteOrder(orderId);
  playNotificationSound("status");
  showToast("تم حذف الطلب " + orderId + " بنجاح.", "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
5. القسم الثالث: مراجعة إشعارات الدفع والتسعير
   --------------------------------------------------------- */
function renderPaymentsSection() {
  const allOrders = SVU_ADMIN_AUTH.getVisibleOrders();
  const canEditPrice = SVU_ADMIN_AUTH.hasPermission("editOrderPrice");
  const canDelete = SVU_ADMIN_AUTH.hasPermission("deleteOrders");

  const pendingOrders = allOrders
    .filter(function (o) {
      return o.status === "pending";
    })
    .sort(function (a, b) {
      return new Date(a.deadline) - new Date(b.deadline);
    });

  const pendingContainer = document.getElementById("pendingPaymentsContainer");

  if (pendingOrders.length === 0) {
    pendingContainer.innerHTML =
      '<div class="col-12"><div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">' +
      '<i class="bi bi-check2-all display-4 text-success mb-2"></i>' +
      '<h5 class="fw-bold mb-1">لا توجد إشعارات دفع معلقة حالياً</h5>' +
      '<p class="text-muted small mb-0">جميع الطلبات الواردة تمت مراجعة دفعاتها.</p>' +
      "</div></div>";
  } else {
    pendingContainer.innerHTML = pendingOrders
      .map(function (o) {
        const payName = SVU_PAYMENT_METHODS[o.paymentMethod]
          ? SVU_PAYMENT_METHODS[o.paymentMethod].name
          : o.paymentMethod;
        const srvName = SVU_SERVICES[o.service]
          ? SVU_SERVICES[o.service].name
          : o.service;

        const receiptHtml = o.receiptImage
          ? '<img src="' +
            o.receiptImage +
            '" alt="إشعار الدفع" class="receipt-thumb border mb-2" onclick="openZoomImage(this.src)" />' +
            '<div class="small text-muted text-center mb-2"><i class="bi bi-zoom-in"></i> اضغط على الإشعار للتكبير</div>'
          : '<div class="bg-light rounded-3 p-4 text-center text-muted small mb-3">' +
            '<i class="bi bi-image display-6 opacity-25 d-block mb-1"></i>' +
            "لم يرفق الطالب صورة للإشعار (راجع رقم الحوالة أو واتساب)</div>";

        return (
          '<div class="col-md-6 col-xl-4"><div class="card border-0 shadow-sm rounded-4 h-100 bg-white overflow-hidden">' +
          '<div class="card-header bg-warning bg-opacity-25 border-0 py-3 d-flex justify-content-between align-items-center">' +
          '<span class="badge bg-dark fs-6">' +
          escapeHtml(o.id) +
          "</span>" +
          '<span class="small fw-bold text-dark">' +
          escapeHtml(payName) +
          "</span>" +
          "</div>" +
          '<div class="card-body d-flex flex-column">' +
          '<h6 class="fw-bold mb-1">' +
          escapeHtml(o.studentName) +
          ' <small class="text-muted">(' +
          escapeHtml(o.studentId) +
          ")</small></h6>" +
          '<div class="small text-muted mb-2">' +
          escapeHtml(o.courseCode) +
          " • " +
          escapeHtml(srvName) +
          "</div>" +
          '<div class="mb-2">' +
          buildDeadlineHtml(o.deadline, o.status) +
          "</div>" +
          '<div class="bg-light rounded-3 p-2 px-3 small mb-3">' +
          '<span class="text-muted">رقم الإشعار / الحوالة:</span> ' +
          '<strong class="ms-1 text-dark" dir="ltr">' +
          escapeHtml(o.paymentRef || "غير مدخل") +
          "</strong></div>" +
          receiptHtml +
          '<div class="mt-auto">' +
          '<label class="form-label small fw-semibold mb-1">السعر المعتمد (' +
          escapeHtml(SVU_CONFIG.currency) +
          "):</label>" +
          '<input type="number" id="payPrice_' +
          escapeHtml(o.id) +
          '" class="form-control form-control-sm fw-bold text-primary mb-3" value="' +
          Number(o.price || 0) +
          '" step="5000" min="0" ' +
          (canEditPrice ? "" : "disabled") +
          " />" +
          '<div class="d-grid gap-2">' +
          '<button type="button" class="btn btn-primary btn-sm fw-bold" onclick="approveOrderPayment(\'' +
          escapeHtml(o.id) +
          "', 'paid')\"><i class=\"bi bi-check-circle-fill me-1\"></i> تأكيد استلام الدفع</button>" +
          '<button type="button" class="btn btn-success btn-sm fw-bold" onclick="approveOrderPayment(\'' +
          escapeHtml(o.id) +
          "', 'progress')\"><i class=\"bi bi-play-circle-fill me-1\"></i> تأكيد الدفع وبدء العمل فوراً</button>" +
          "</div></div></div></div></div>"
        );
      })
      .join("");
  }

  const cancelledOrders = allOrders.filter(function (o) {
    return o.status === "cancelled";
  });
  const cancelledSection = document.getElementById("cancelledPaymentsSection");
  const cancelledContainer = document.getElementById(
    "cancelledPaymentsContainer",
  );

  if (cancelledOrders.length === 0) {
    cancelledSection.classList.add("d-none");
  } else {
    cancelledSection.classList.remove("d-none");
    cancelledContainer.innerHTML = cancelledOrders
      .map(function (o) {
        const payName = SVU_PAYMENT_METHODS[o.paymentMethod]
          ? SVU_PAYMENT_METHODS[o.paymentMethod].name
          : o.paymentMethod;
        const waPhone = formatWhatsAppPhone(o.phone);
        const waMsg = encodeURIComponent(
          "مرحباً " +
            o.studentName +
            "، بخصوص طلبك الملغي رقم " +
            o.id +
            " ورقم الحوالة " +
            (o.paymentRef || "-") +
            ".",
        );
        return (
          '<div class="col-md-6"><div class="card border-danger border-opacity-25 shadow-sm rounded-4 p-3 bg-white">' +
          '<div class="d-flex justify-content-between align-items-center mb-2">' +
          '<span class="badge bg-danger">' +
          escapeHtml(o.id) +
          "</span>" +
          '<span class="small fw-bold text-primary">' +
          formatPrice(o.price) +
          "</span></div>" +
          '<div class="fw-bold small">' +
          escapeHtml(o.studentName) +
          " (" +
          escapeHtml(o.studentId) +
          ")</div>" +
          '<div class="small text-muted mb-1">الدفع: ' +
          escapeHtml(payName) +
          " • الإشعار: <strong>" +
          escapeHtml(o.paymentRef || "-") +
          "</strong></div>" +
          '<div class="small text-danger mb-2">السبب: ' +
          escapeHtml(o.cancelReason || "إلغاء قبل بدء العمل") +
          "</div>" +
          '<div class="d-flex gap-2">' +
          '<a href="https://wa.me/' +
          waPhone +
          "?text=" +
          waMsg +
          '" target="_blank" class="btn btn-sm btn-outline-success"><i class="bi bi-whatsapp me-1"></i> تواصل للتسوية</a>' +
          (canDelete
            ? '<button type="button" class="btn btn-sm btn-outline-danger" onclick="adminDeleteOrder(\'' +
              escapeHtml(o.id) +
              "')\">حذف السجل</button>"
            : "") +
          "</div></div></div>"
        );
      })
      .join("");
  }
}

function approveOrderPayment(orderId, nextStatus) {
  if (!SVU_ADMIN_AUTH.hasPermission("reviewPayments")) {
    showToast("ليس لديك صلاحية تأكيد الدفع.", "warning");
    return;
  }
  const priceInput = document.getElementById("payPrice_" + orderId);
  const canEditPrice = SVU_ADMIN_AUTH.hasPermission("editOrderPrice");
  const updates = { status: nextStatus };

  if (canEditPrice && priceInput) {
    const finalPrice = Number(priceInput.value || 0);
    if (!isNaN(finalPrice)) updates.price = finalPrice;
  }

  const statusLabel = SVU_STATUSES[nextStatus]
    ? SVU_STATUSES[nextStatus].label
    : nextStatus;

  SVU_DB.updateOrder(
    orderId,
    updates,
    'تأكيد استلام الدفع وتحويل الطلب إلى "' + statusLabel + '"',
  );
  playNotificationSound("status");
  showToast(
    "تم تأكيد دفع الطلب " + orderId + ' وتحويله إلى "' + statusLabel + '"',
    "success",
  );
  renderAllAdminViews();
}

/* ---------------------------------------------------------
6. القسم الرابع: إدارة حسابات الطلاب المسجلين
   --------------------------------------------------------- */
function renderStudentsTable() {
  const allStudents = SVU_AUTH.getStudents();
  const allOrders = SVU_DB.getOrders();
  const canManage = SVU_ADMIN_AUTH.hasPermission("manageStudents");

  const rawQuery = document.getElementById("studentsSearchInput").value.trim();
  const searchByEl = document.getElementById("studentsSearchBy");
  const searchMode = searchByEl ? searchByEl.value : "name";
  const progFilter = document.getElementById("studentsProgramFilter").value;

  const filtered = allStudents.filter(function (s) {
    const matchProg = progFilter === "all" || s.program === progFilter;
    const matchQuery =
      !rawQuery || matchesAdminStudentSearch(s, rawQuery, searchMode);
    return matchProg && matchQuery;
  });

  document.getElementById("studentsCountLabel").textContent =
    filtered.length + " طالب";
  const tbody = document.getElementById("studentsTableBody");

  if (filtered.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="8" class="text-center py-5 text-muted">لا يوجد طلاب مطابقون للبحث.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map(function (s) {
      const progName = SVU_PROGRAMS[s.program]
        ? SVU_PROGRAMS[s.program].name
        : s.program;
      const orderCount = allOrders.filter(function (o) {
        return (
          o.studentAccountId === s.id ||
          String(o.studentId || "")
            .trim()
            .toLowerCase() ===
            String(s.studentId || "")
              .trim()
              .toLowerCase()
        );
      }).length;

      const isActive = s.status !== "suspended";
      const waPhone = formatWhatsAppPhone(s.phone);

      const actionsHtml = canManage
        ? '<div class="d-flex flex-nowrap gap-1">' +
          '<button type="button" class="btn btn-sm ' +
          (isActive ? "btn-outline-warning" : "btn-outline-success") +
          '" title="' +
          (isActive ? "تجميد الحساب" : "إعادة تفعيل الحساب") +
          '" onclick="adminToggleStudent(\'' +
          escapeHtml(s.id) +
          '\')"><i class="bi ' +
          (isActive ? "bi-pause-circle" : "bi-play-circle") +
          '"></i></button>' +
          '<button type="button" class="btn btn-sm btn-outline-danger" title="حذف الحساب" onclick="adminDeleteStudent(\'' +
          escapeHtml(s.id) +
          "', '" +
          escapeHtml(s.fullName) +
          '\')"><i class="bi bi-trash"></i></button>' +
          "</div>"
        : '<span class="text-muted small">عرض فقط</span>';

      return (
        "<tr>" +
        '<td class="fw-bold">' +
        escapeHtml(s.fullName) +
        "</td>" +
        '<td><span class="badge bg-light text-dark border">' +
        escapeHtml(s.studentId) +
        "</span></td>" +
        '<td class="small">' +
        escapeHtml(progName) +
        "</td>" +
        '<td><a href="https://wa.me/' +
        waPhone +
        '" target="_blank" class="text-decoration-none text-success fw-semibold" dir="ltr"><i class="bi bi-whatsapp me-1"></i>' +
        escapeHtml(s.phone) +
        "</a></td>" +
        '<td><button type="button" class="btn btn-sm btn-link text-decoration-none fw-bold p-0" onclick="viewStudentOrders(\'' +
        escapeHtml(s.studentId) +
        "')\">" +
        orderCount +
        ' طلب <i class="bi bi-arrow-left-short"></i></button></td>' +
        '<td class="small text-muted">' +
        formatArabicDate(s.createdAt) +
        "</td>" +
        '<td><span class="badge ' +
        (isActive
          ? "bg-success bg-opacity-10 text-success"
          : "bg-danger bg-opacity-10 text-danger") +
        ' rounded-pill px-3 py-2">' +
        (isActive ? "نشط" : "مجمّد") +
        "</span></td>" +
        "<td>" +
        actionsHtml +
        "</td>" +
        "</tr>"
      );
    })
    .join("");
}

function viewStudentOrders(studentId) {
  if (!SVU_ADMIN_AUTH.hasPermission("viewOrders")) return;
  const searchByEl = document.getElementById("ordersSearchBy");
  if (searchByEl) {
    searchByEl.value = "studentId";
    updateOrdersSearchPlaceholder();
  }
  document.getElementById("ordersSearchInput").value = studentId;
  document.getElementById("ordersStatusFilter").value = "all";
  document.getElementById("ordersProgramFilter").value = "all";
  switchAdminSection("orders");
}

function adminToggleStudent(accountId) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) return;
  const updated = SVU_AUTH.toggleStudentStatus(accountId);
  if (!updated) return;
  playNotificationSound("status");
  const msg =
    updated.status === "suspended"
      ? "تم تجميد حساب الطالب " + updated.fullName
      : "تم إعادة تفعيل حساب الطالب " + updated.fullName;
  showToast(msg, updated.status === "suspended" ? "warning" : "success");
  renderStudentsTable();
}

function adminDeleteStudent(accountId, name) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) return;
  if (!confirm('هل أنت متأكد من حذف حساب الطالب "' + name + '"؟')) return;
  SVU_AUTH.deleteStudent(accountId);
  playNotificationSound("status");
  showToast("تم حذف حساب الطالب " + name + ".", "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
7. القسم الخامس: إدارة الخدمات والأسعار والأفرع والأسئلة الشائعة وبيانات الموقع
   --------------------------------------------------------- */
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
  block.innerHTML =
    // 1. بطاقة تعديل عنوان ووصف قسم الخدمات في الصفحة الرئيسية
    '<div class="card border-0 shadow-sm rounded-4 bg-white p-4 mb-4">' +
    '<h5 class="fw-bold mb-1"><i class="bi bi-layout-text-window-reverse text-primary me-1"></i> عنوان ووصف قسم «خدماتنا الأكاديمية المتكاملة» في الرئيسية</h5>' +
    '<p class="text-muted small mb-3">يُحدّث العنوان الرئيسي والنص التعريفي فوق بطاقات الخدمات في الصفحة الرئيسية فور الحفظ.</p>' +
    '<form id="servicesSectionHeaderForm" class="row g-3">' +
    '<div class="col-md-5">' +
    '<label for="homeSrvSecTitleInput" class="form-label small fw-semibold">عنوان القسم <span class="text-danger">*</span></label>' +
    '<input type="text" id="homeSrvSecTitleInput" class="form-control" required placeholder="خدماتنا الأكاديمية المتكاملة" />' +
    "</div>" +
    '<div class="col-md-7">' +
    '<label for="homeSrvSecSubtitleInput" class="form-label small fw-semibold">الوصف التعريفي أسفل العنوان</label>' +
    '<input type="text" id="homeSrvSecSubtitleInput" class="form-control" placeholder="وصف مختصر يظهر تحت عنوان الخدمات..." />' +
    "</div>" +
    '<div class="col-12">' +
    '<button type="submit" class="btn btn-primary fw-bold px-4"><i class="bi bi-save me-1"></i> حفظ عنوان ووصف القسم</button>' +
    "</div>" +
    "</form></div>" +
    // 2. بطاقة إدارة الأسئلة الشائعة (FAQ) في الصفحة الرئيسية
    '<div class="card border-0 shadow-sm rounded-4 bg-white p-4">' +
    '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
    "<div>" +
    '<h5 class="fw-bold mb-1"><i class="bi bi-question-circle-fill text-primary me-1"></i> إدارة الأسئلة الشائعة (FAQ) في الصفحة الرئيسية</h5>' +
    '<p class="text-muted small mb-0">أضف أو عدّل أو احذف أو رتّب الأسئلة والأجوبة وستظهر للطلاب فوراً.</p>' +
    "</div>" +
    '<span id="catalogFaqsCount" class="badge bg-primary rounded-pill px-3 py-2">0 سؤال</span>' +
    "</div>" +
    '<div class="row g-4">' +
    '<div class="col-lg-5">' +
    '<div class="bg-light rounded-4 p-3 border">' +
    '<h6 id="faqFormTitle" class="fw-bold text-primary mb-3"><i class="bi bi-plus-circle me-1"></i> إضافة سؤال شائع جديد</h6>' +
    '<form id="faqEditorForm">' +
    '<input type="hidden" id="faqEditIndex" value="" />' +
    '<div class="mb-3">' +
    '<label for="faqQuestionInput" class="form-label small fw-semibold">نص السؤال <span class="text-danger">*</span></label>' +
    '<input type="text" id="faqQuestionInput" class="form-control form-control-sm" required placeholder="مثال: كيف يتم تسليم الحل النهائي؟" />' +
    "</div>" +
    '<div class="mb-3">' +
    '<label for="faqAnswerInput" class="form-label small fw-semibold">الإجابة <span class="text-danger">*</span></label>' +
    '<textarea id="faqAnswerInput" class="form-control form-control-sm" rows="4" required placeholder="اكتب الإجابة الواضحة للطالب هنا..."></textarea>' +
    "</div>" +
    '<div class="d-flex gap-2">' +
    '<button type="submit" class="btn btn-primary btn-sm fw-bold flex-grow-1"><i class="bi bi-check2-circle me-1"></i> حفظ السؤال</button>' +
    '<button type="button" id="faqCancelEditBtn" class="btn btn-outline-secondary btn-sm d-none">إلغاء</button>' +
    "</div>" +
    "</form></div></div>" +
    '<div class="col-lg-7">' +
    '<div class="table-responsive">' +
    '<table class="table table-hover align-middle mb-0">' +
    '<thead class="table-light small">' +
    "<tr>" +
    '<th style="width:45px">#</th>' +
    "<th>السؤال والإجابة</th>" +
    '<th style="width:155px">التحكم</th>' +
    "</tr>" +
    "</thead>" +
    '<tbody id="catalogFaqsTableBody"></tbody>' +
    "</table></div></div>" +
    "</div></div>";

  catalogSection.appendChild(block);

  // ربط نموذج عنوان ووصف قسم الخدمات
  const headerForm = document.getElementById("servicesSectionHeaderForm");
  if (headerForm) {
    headerForm.addEventListener("submit", async function (e) {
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
      } catch (err) {
        console.error(err);
        showToast("تعذر حفظ التعديل على السيرفر.", "danger");
      }
    });
  }

  // ربط نموذج الأسئلة الشائعة
  const faqForm = document.getElementById("faqEditorForm");
  const faqCancelBtn = document.getElementById("faqCancelEditBtn");
  if (faqCancelBtn) {
    faqCancelBtn.addEventListener("click", resetFaqForm);
  }

  if (faqForm) {
    faqForm.addEventListener("submit", async function (e) {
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
      } catch (err) {
        console.error(err);
        showToast("تعذر حفظ الأسئلة الشائعة على السيرفر.", "danger");
      }
    });
  }
}

function initCatalogHandlers() {
  ensureDynamicCatalogBlocks();

  // 1. نموذج الخدمة
  const srvForm = document.getElementById("serviceEditorForm");
  const srvCancelBtn = document.getElementById("srvCancelEditBtn");

  if (srvCancelBtn) {
    srvCancelBtn.addEventListener("click", resetServiceForm);
  }

  if (srvForm) {
    srvForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;

      const editKey = document.getElementById("srvEditKey").value.trim();
      const key = editKey || SVU_CATALOG.generateKey("srv");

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
      } catch (err) {
        console.error(err);
        showToast("تعذر حفظ الخدمة على السيرفر.", "danger");
      }
    });
  }

  // 2. نموذج قواعد الاستعجال والحسم العام
  const rulesForm = document.getElementById("pricingRulesForm");
  if (rulesForm) {
    rulesForm.addEventListener("submit", async function (e) {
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
      } catch (err) {
        console.error(err);
        showToast("تعذر حفظ القواعد على السيرفر.", "danger");
      }
    });
  }

  // 3. نموذج الفرع الدراسي
  const progForm = document.getElementById("programEditorForm");
  const progCancelBtn = document.getElementById("progCancelEditBtn");

  if (progCancelBtn) {
    progCancelBtn.addEventListener("click", resetProgramForm);
  }

  if (progForm) {
    progForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;

      const editKey = document.getElementById("progEditKey").value.trim();
      const key = editKey || SVU_CATALOG.generateKey("prog");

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
      } catch (err) {
        console.error(err);
        showToast("تعذر حفظ الفرع على السيرفر.", "danger");
      }
    });
  }

  // 4. نموذج بيانات الموقع وبانر العروض
  const siteForm = document.getElementById("siteConfigForm");
  if (siteForm) {
    siteForm.addEventListener("submit", async function (e) {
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
      } catch (err) {
        console.error(err);
        showToast("تعذر حفظ بيانات الموقع على السيرفر.", "danger");
      }
    });
  }
}

function renderCatalogSection() {
  ensureDynamicCatalogBlocks();

  // 1. جدول الخدمات
  const srvEntries = Object.entries(SVU_SERVICES);
  document.getElementById("catalogServicesCount").textContent =
    srvEntries.length + " خدمة";
  const srvBody = document.getElementById("catalogServicesTableBody");

  if (srvEntries.length === 0) {
    srvBody.innerHTML =
      '<tr><td colspan="4" class="text-center py-4 text-muted">لا توجد خدمات مضافة.</td></tr>';
  } else {
    srvBody.innerHTML = srvEntries
      .map(function (entry) {
        const key = entry[0];
        const s = entry[1];
        const isActive = s.active !== false;
        return (
          "<tr>" +
          "<td>" +
          '<div class="fw-bold"><i class="bi ' +
          escapeHtml(s.icon || "bi-patch-check-fill") +
          ' text-primary me-1"></i> ' +
          escapeHtml(s.name) +
          "</div>" +
          '<small class="text-muted">' +
          escapeHtml(s.description || "") +
          "</small>" +
          "</td>" +
          '<td class="fw-bold text-primary text-nowrap">' +
          formatPrice(s.basePrice) +
          "</td>" +
          '<td><span class="badge ' +
          (isActive
            ? "bg-success bg-opacity-10 text-success"
            : "bg-secondary bg-opacity-10 text-secondary") +
          ' rounded-pill px-3">' +
          (isActive ? "ظاهرة" : "مخفية") +
          "</span></td>" +
          "<td>" +
          '<div class="d-flex gap-1">' +
          '<button type="button" class="btn btn-sm btn-outline-primary" onclick="editCatalogService(\'' +
          escapeHtml(key) +
          '\')"><i class="bi bi-pencil"></i></button>' +
          '<button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCatalogService(\'' +
          escapeHtml(key) +
          '\')"><i class="bi bi-trash"></i></button>' +
          "</div></td></tr>"
        );
      })
      .join("");
  }

  // 2. قواعد الاستعجال والحسم العام
  document.getElementById("ruleUrgentFeeInput").value = Number(
    SVU_CONFIG.urgentFee || 0,
  );
  document.getElementById("ruleUrgentDaysInput").value = Number(
    SVU_CONFIG.urgentDays || 0,
  );
  document.getElementById("ruleGlobalDiscountInput").value = Number(
    SVU_CONFIG.globalDiscount || 0,
  );
  document.getElementById("ruleGlobalDiscountNoteInput").value =
    SVU_CONFIG.globalDiscountNote || "";

  // 3. جدول الأفرع
  const progEntries = Object.entries(SVU_PROGRAMS);
  document.getElementById("catalogProgramsCount").textContent =
    progEntries.length + " فرع";
  const progBody = document.getElementById("catalogProgramsTableBody");

  if (progEntries.length === 0) {
    progBody.innerHTML =
      '<tr><td colspan="4" class="text-center py-4 text-muted">لا توجد أفرع مضافة.</td></tr>';
  } else {
    progBody.innerHTML = progEntries
      .map(function (entry) {
        const key = entry[0];
        const p = entry[1];
        const disc = Number(p.discountAmount || 0);
        return (
          "<tr>" +
          '<td class="fw-bold">' +
          escapeHtml(p.name) +
          "</td>" +
          "<td>" +
          (disc > 0
            ? '<span class="badge bg-success">' + formatPrice(disc) + "</span>"
            : '<span class="text-muted small">بدون حسم</span>') +
          "</td>" +
          '<td class="small text-muted">' +
          escapeHtml(disc > 0 ? p.offerNote || "-" : "-") +
          "</td>" +
          '<td><div class="d-flex gap-1">' +
          '<button type="button" class="btn btn-sm btn-outline-primary" onclick="editCatalogProgram(\'' +
          escapeHtml(key) +
          '\')"><i class="bi bi-pencil"></i></button>' +
          '<button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteCatalogProgram(\'' +
          escapeHtml(key) +
          '\')"><i class="bi bi-trash"></i></button>' +
          "</div></td></tr>"
        );
      })
      .join("");
  }

  // 4. بيانات الموقع وبانر العروض
  document.getElementById("siteBrandNameInput").value =
    SVU_CONFIG.brandName || "";
  document.getElementById("siteCurrencyInput").value =
    SVU_CONFIG.currency || "ل.س";
  document.getElementById("siteWhatsappInput").value =
    SVU_CONFIG.whatsappNumber || "";
  document.getElementById("siteChannelInput").value =
    SVU_CONFIG.whatsappChannel || "";
  document.getElementById("siteShowOfferBannerCheck").checked = Boolean(
    SVU_CONFIG.showOfferBanner,
  );
  document.getElementById("siteOfferBadgeInput").value =
    SVU_CONFIG.offerBannerBadge || "";
  document.getElementById("siteOfferTitleInput").value =
    SVU_CONFIG.offerBannerTitle || "";
  document.getElementById("siteOfferDescInput").value =
    SVU_CONFIG.offerBannerDesc || "";

  // 5. عنوان ووصف قسم الخدمات في الرئيسية
  const srvSecTitleEl = document.getElementById("homeSrvSecTitleInput");
  const srvSecSubEl = document.getElementById("homeSrvSecSubtitleInput");
  if (srvSecTitleEl) {
    srvSecTitleEl.value =
      SVU_CONFIG.servicesSectionTitle || "خدماتنا الأكاديمية المتكاملة";
  }
  if (srvSecSubEl) {
    srvSecSubEl.value = SVU_CONFIG.servicesSectionSubtitle || "";
  }

  // 6. جدول الأسئلة الشائعة (FAQ)
  const faqsCountEl = document.getElementById("catalogFaqsCount");
  const faqsBodyEl = document.getElementById("catalogFaqsTableBody");
  if (faqsCountEl && faqsBodyEl && typeof SVU_FAQS !== "undefined") {
    faqsCountEl.textContent = SVU_FAQS.length + " سؤال";
    if (SVU_FAQS.length === 0) {
      faqsBodyEl.innerHTML =
        '<tr><td colspan="3" class="text-center py-4 text-muted">لا توجد أسئلة شائعة مضافة حالياً.</td></tr>';
    } else {
      faqsBodyEl.innerHTML = SVU_FAQS.map(function (item, idx) {
        const isFirst = idx === 0;
        const isLast = idx === SVU_FAQS.length - 1;
        return (
          "<tr>" +
          '<td class="fw-bold text-muted">' +
          (idx + 1) +
          "</td>" +
          "<td>" +
          '<div class="fw-bold small">' +
          escapeHtml(item.question) +
          "</div>" +
          '<div class="text-muted small" style="white-space:pre-line;">' +
          escapeHtml(item.answer) +
          "</div>" +
          "</td>" +
          "<td>" +
          '<div class="d-flex flex-nowrap gap-1">' +
          '<button type="button" class="btn btn-sm btn-outline-secondary" title="نقل للأعلى" ' +
          (isFirst ? "disabled" : "") +
          ' onclick="moveCatalogFaq(' +
          idx +
          ', -1)"><i class="bi bi-arrow-up"></i></button>' +
          '<button type="button" class="btn btn-sm btn-outline-secondary" title="نقل للأسفل" ' +
          (isLast ? "disabled" : "") +
          ' onclick="moveCatalogFaq(' +
          idx +
          ', 1)"><i class="bi bi-arrow-down"></i></button>' +
          '<button type="button" class="btn btn-sm btn-outline-primary" title="تعديل السؤال" onclick="editCatalogFaq(' +
          idx +
          ')"><i class="bi bi-pencil"></i></button>' +
          '<button type="button" class="btn btn-sm btn-outline-danger" title="حذف السؤال" onclick="deleteCatalogFaq(' +
          idx +
          ')"><i class="bi bi-trash"></i></button>' +
          "</div></td></tr>"
        );
      }).join("");
    }
  }
}

function editCatalogFaq(index) {
  const item = SVU_FAQS[index];
  if (!item) return;
  document.getElementById("faqEditIndex").value = String(index);
  document.getElementById("faqQuestionInput").value = item.question || "";
  document.getElementById("faqAnswerInput").value = item.answer || "";
  document.getElementById("faqFormTitle").innerHTML =
    '<i class="bi bi-pencil-square me-1"></i> تعديل السؤال الشائع #' +
    (index + 1);
  document.getElementById("faqCancelEditBtn").classList.remove("d-none");
  document.getElementById("faqQuestionInput").focus();
}

function resetFaqForm() {
  const form = document.getElementById("faqEditorForm");
  if (form) form.reset();
  const idxEl = document.getElementById("faqEditIndex");
  if (idxEl) idxEl.value = "";
  const titleEl = document.getElementById("faqFormTitle");
  if (titleEl) {
    titleEl.innerHTML =
      '<i class="bi bi-plus-circle me-1"></i> إضافة سؤال شائع جديد';
  }
  const cancelBtn = document.getElementById("faqCancelEditBtn");
  if (cancelBtn) cancelBtn.classList.add("d-none");
}

async function moveCatalogFaq(index, direction) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  const target = index + direction;
  if (target < 0 || target >= SVU_FAQS.length) return;

  const temp = SVU_FAQS[index];
  SVU_FAQS[index] = SVU_FAQS[target];
  SVU_FAQS[target] = temp;

  resetFaqForm();
  try {
    await SVU_CATALOG.saveAll();
    playNotificationSound("status");
    showToast("تم تحديث ترتيب الأسئلة الشائعة.", "success");
    renderCatalogSection();
  } catch (err) {
    console.error(err);
    showToast("تعذر حفظ الترتيب على السيرفر.", "danger");
  }
}

async function deleteCatalogFaq(index) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  if (!SVU_FAQS[index]) return;
  if (!confirm("هل أنت متأكد من حذف هذا السؤال من الصفحة الرئيسية؟")) return;

  SVU_FAQS.splice(index, 1);
  resetFaqForm();
  try {
    await SVU_CATALOG.saveAll();
    playNotificationSound("status");
    showToast("تم حذف السؤال الشائع بنجاح.", "warning");
    renderCatalogSection();
  } catch (err) {
    console.error(err);
    showToast("تعذر حذف السؤال من السيرفر.", "danger");
  }
}

function editCatalogService(key) {
  const s = SVU_SERVICES[key];
  if (!s) return;
  document.getElementById("srvEditKey").value = key;
  document.getElementById("srvNameInput").value = s.name || "";
  document.getElementById("srvPriceInput").value = Number(s.basePrice || 0);
  document.getElementById("srvIconSelect").value =
    s.icon || "bi-file-earmark-code";
  document.getElementById("srvDescInput").value = s.description || "";
  document.getElementById("srvActiveCheck").checked = s.active !== false;
  document.getElementById("srvFormTitle").innerHTML =
    '<i class="bi bi-pencil-square me-1"></i> تعديل الخدمة';
  document.getElementById("srvCancelEditBtn").classList.remove("d-none");
}

function resetServiceForm() {
  document.getElementById("serviceEditorForm").reset();
  document.getElementById("srvEditKey").value = "";
  document.getElementById("srvActiveCheck").checked = true;
  document.getElementById("srvFormTitle").innerHTML =
    '<i class="bi bi-plus-circle me-1"></i> إضافة خدمة جديدة';
  document.getElementById("srvCancelEditBtn").classList.add("d-none");
}

async function deleteCatalogService(key) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  if (!confirm("هل أنت متأكد من حذف هذه الخدمة؟")) return;
  delete SVU_SERVICES[key];
  await SVU_CATALOG.saveAll();
  playNotificationSound("status");
  showToast("تم حذف الخدمة بنجاح.", "warning");
  renderCatalogSection();
}

function editCatalogProgram(key) {
  const p = SVU_PROGRAMS[key];
  if (!p) return;
  document.getElementById("progEditKey").value = key;
  document.getElementById("progNameInput").value = p.name || "";
  document.getElementById("progDiscountInput").value = Number(
    p.discountAmount || 0,
  );
  document.getElementById("progOfferNoteInput").value = p.offerNote || "";
  document.getElementById("progFormTitle").innerHTML =
    '<i class="bi bi-pencil-square me-1"></i> تعديل الفرع الدراسي';
  document.getElementById("progCancelEditBtn").classList.remove("d-none");
}

function resetProgramForm() {
  document.getElementById("programEditorForm").reset();
  document.getElementById("progEditKey").value = "";
  document.getElementById("progDiscountInput").value = "0";
  document.getElementById("progFormTitle").innerHTML =
    '<i class="bi bi-plus-circle me-1"></i> إضافة فرع دراسي جديد';
  document.getElementById("progCancelEditBtn").classList.add("d-none");
}

async function deleteCatalogProgram(key) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
  if (!confirm("هل أنت متأكد من حذف هذا الفرع الدراسي؟")) return;
  delete SVU_PROGRAMS[key];
  await SVU_CATALOG.saveAll();
  populateProgramFilters();
  playNotificationSound("status");
  showToast("تم حذف الفرع الدراسي.", "warning");
  renderCatalogSection();
}

/* ---------------------------------------------------------
8. القسم السادس: إعدادات الدفع وباركود شام كاش
   --------------------------------------------------------- */
function initPaymentSettingsForm() {
  const form = document.getElementById("paymentSettingsForm");
  const barcodeInput = document.getElementById("setChamBarcodeInput");
  const removeBtn = document.getElementById("removeBarcodeBtn");

  barcodeInput.addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) return;

    compressImageToDataURL(file, 550, 0.88)
      .then(function (dataUrl) {
        pendingBarcodeDataUrl = dataUrl;
        updateBarcodePreviewUI(dataUrl);
      })
      .catch(function () {
        showToast(
          "تعذر قراءة صورة الباركود، يرجى اختيار صورة صالحة.",
          "warning",
        );
      });
  });

  removeBtn.addEventListener("click", function () {
    pendingBarcodeDataUrl = "";
    barcodeInput.value = "";
    updateBarcodePreviewUI("");
    showToast(
      "تمت إزالة الباركود، اضغط (حفظ الإعدادات) لتثبيت التغيير.",
      "info",
    );
  });

  form.addEventListener("submit", async function (e) {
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
      const updatedData = {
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
      };

      await SVU_PAYMENT_SETTINGS.save(updatedData);
      pendingBarcodeDataUrl = null;
      barcodeInput.value = "";
      playNotificationSound("success");
      showToast(
        "تم حفظ إعدادات شام كاش والباركود وتحديثها للطلاب فوراً!",
        "success",
      );
    } catch (err) {
      console.error("Save payment settings error:", err);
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
  const settings = SVU_PAYMENT_SETTINGS.get();
  document.getElementById("setChamName").value =
    settings.chamCashAccountName || "";
  document.getElementById("setChamCode").value = settings.chamCashCode || "";
  document.getElementById("setChamNote").value = settings.chamCashNote || "";
  document.getElementById("setTransferInfo").value =
    settings.transferRecipientInfo || "";
  pendingBarcodeDataUrl = null;
  updateBarcodePreviewUI(settings.chamCashBarcodeImage || "");
}

function updateBarcodePreviewUI(dataUrl) {
  const img = document.getElementById("setChamBarcodePreview");
  const placeholder = document.getElementById("noBarcodePlaceholder");
  const removeBtn = document.getElementById("removeBarcodeBtn");

  if (dataUrl) {
    img.src = dataUrl;
    img.classList.remove("d-none");
    placeholder.classList.add("d-none");
    removeBtn.classList.remove("d-none");
  } else {
    img.src = "";
    img.classList.add("d-none");
    placeholder.classList.remove("d-none");
    removeBtn.classList.add("d-none");
  }
}

/* ---------------------------------------------------------
9. القسم السابع: إدارة الفريق والصلاحيات وحساب المالك (حصري للمالك)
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

function initTeamHandlers() {
  // 1. حفظ بيانات حساب المالك الشخصي
  const ownerForm = document.getElementById("ownerCredentialsForm");
  if (ownerForm) {
    ownerForm.addEventListener("submit", async function (e) {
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
      playNotificationSound("success");
      showToast("تم تحديث بيانات حسابك (المالك) بنجاح!", "success");
    });
  }

  // 2. إضافة / تعديل مشرف
  const teamForm = document.getElementById("teamMemberForm");
  const cancelBtn = document.getElementById("teamCancelEditBtn");

  if (cancelBtn) {
    cancelBtn.addEventListener("click", resetTeamForm);
  }

  if (teamForm) {
    teamForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!SVU_ADMIN_AUTH.isOwner()) return;

      const perms = {
        ordersScope: document.getElementById("perm_ordersScope").value,
      };
      PERM_CHECKBOX_KEYS.forEach(function (k) {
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
}

function renderTeamSection() {
  if (!SVU_ADMIN_AUTH.isOwner()) return;

  const owner = SVU_ADMIN_AUTH.getOwner();
  if (owner) {
    document.getElementById("ownerNameInput").value = owner.name || "";
    document.getElementById("ownerUsernameInput").value = owner.username || "";
    document.getElementById("ownerPasswordInput").value = owner.password || "";
  }

  const members = SVU_ADMIN_AUTH.getAdmins().filter(function (a) {
    return !a.isOwner;
  });

  document.getElementById("teamMembersCount").textContent =
    members.length + " مشرف";
  const tbody = document.getElementById("teamMembersTableBody");

  if (members.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center py-5 text-muted">لم تقم بإضافة أي مشرفين بعد. استخدم النموذج لإضافة أول عضو في فريقك.</td></tr>';
    return;
  }

  tbody.innerHTML = members
    .map(function (m) {
      const p = m.permissions || {};
      const isActive = m.active !== false;
      const scopeBadge =
        p.ordersScope === "all"
          ? '<span class="badge bg-info bg-opacity-10 text-info border border-info">كل الطلبات</span>'
          : '<span class="badge bg-warning bg-opacity-25 text-dark border border-warning">طلباته فقط</span>';

      const permLabels = [];
      if (p.manageOrderWork) permLabels.push("العمل والحل");
      if (p.assignOrders) permLabels.push("إسناد");
      if (p.reviewPayments) permLabels.push("الدفع");
      if (p.viewRevenue) permLabels.push("الأرباح");
      if (p.viewStudents) permLabels.push("الطلاب");
      if (p.manageCatalog) permLabels.push("الخدمات والموقع");
      if (p.editPaymentSettings) permLabels.push("شام كاش");
      if (p.exportExcel) permLabels.push("إكسل");

      return (
        "<tr>" +
        "<td>" +
        '<div class="fw-bold">' +
        escapeHtml(m.name) +
        "</div>" +
        '<div class="small text-muted" dir="ltr">@' +
        escapeHtml(m.username) +
        "</div>" +
        "</td>" +
        "<td>" +
        scopeBadge +
        "</td>" +
        '<td class="small text-muted">' +
        (permLabels.length > 0 ? permLabels.join(" • ") : "عرض محدود") +
        "</td>" +
        '<td><span class="badge ' +
        (isActive
          ? "bg-success bg-opacity-10 text-success"
          : "bg-danger bg-opacity-10 text-danger") +
        ' rounded-pill px-3">' +
        (isActive ? "نشط" : "موقوف") +
        "</span></td>" +
        '<td><div class="d-flex flex-nowrap gap-1">' +
        '<button type="button" class="btn btn-sm btn-outline-primary" title="تعديل الحساب والصلاحيات" onclick="editTeamMember(\'' +
        escapeHtml(m.id) +
        '\')"><i class="bi bi-pencil"></i></button>' +
        '<button type="button" class="btn btn-sm ' +
        (isActive ? "btn-outline-warning" : "btn-outline-success") +
        '" title="' +
        (isActive ? "إيقاف الحساب" : "تفعيل الحساب") +
        '" onclick="toggleTeamMember(\'' +
        escapeHtml(m.id) +
        '\')"><i class="bi ' +
        (isActive ? "bi-pause-circle" : "bi-play-circle") +
        '"></i></button>' +
        '<button type="button" class="btn btn-sm btn-outline-danger" title="حذف الحساب" onclick="deleteTeamMember(\'' +
        escapeHtml(m.id) +
        "', '" +
        escapeHtml(m.name) +
        '\')"><i class="bi bi-trash"></i></button>' +
        "</div></td></tr>"
      );
    })
    .join("");
}

function editTeamMember(adminId) {
  const m = SVU_ADMIN_AUTH.getAdmins().find(function (a) {
    return a.id === adminId;
  });
  if (!m || m.isOwner) return;

  document.getElementById("teamEditId").value = m.id;
  document.getElementById("teamNameInput").value = m.name || "";
  document.getElementById("teamUserInput").value = m.username || "";
  document.getElementById("teamPassInput").value = m.password || "";
  document.getElementById("teamActiveCheck").checked = m.active !== false;

  const p = m.permissions || {};
  document.getElementById("perm_ordersScope").value =
    p.ordersScope === "all" ? "all" : "assigned";
  PERM_CHECKBOX_KEYS.forEach(function (k) {
    const el = document.getElementById("perm_" + k);
    if (el) el.checked = Boolean(p[k]);
  });

  document.getElementById("teamFormTitle").innerHTML =
    '<i class="bi bi-pencil-square me-1"></i> تعديل حساب وصلاحيات المشرف';
  document.getElementById("teamCancelEditBtn").classList.remove("d-none");
}

function resetTeamForm() {
  document.getElementById("teamMemberForm").reset();
  document.getElementById("teamEditId").value = "";
  document.getElementById("teamActiveCheck").checked = true;
  document.getElementById("perm_ordersScope").value = "assigned";
  document.getElementById("perm_viewOrders").checked = true;
  document.getElementById("perm_manageOrderWork").checked = true;
  document.getElementById("perm_viewOverview").checked = true;
  document.getElementById("teamFormTitle").innerHTML =
    '<i class="bi bi-person-plus-fill me-1"></i> إضافة عضو فريق / مشرف جديد';
  document.getElementById("teamCancelEditBtn").classList.add("d-none");
}

async function toggleTeamMember(adminId) {
  const res = await SVU_ADMIN_AUTH.toggleTeamMemberActive(adminId);
  if (!res.ok) {
    showToast(res.error, "danger");
    return;
  }
  playNotificationSound("status");
  showToast(
    res.admin.active ? "تم تفعيل حساب المشرف." : "تم إيقاف حساب المشرف.",
    res.admin.active ? "success" : "warning",
  );
  renderTeamSection();
}

async function deleteTeamMember(adminId, name) {
  if (!confirm('هل أنت متأكد من حذف حساب المشرف "' + name + '" نهائياً؟')) {
    return;
  }
  const res = await SVU_ADMIN_AUTH.deleteTeamMember(adminId);
  if (!res.ok) {
    showToast(res.error, "danger");
    return;
  }
  playNotificationSound("status");
  showToast("تم حذف حساب المشرف بنجاح.", "warning");
  renderTeamSection();
}

/* ---------------------------------------------------------
10. النوافذ المنبثقة (التفاصيل + سجل الحركات + التقييم + رفع الحل)
   --------------------------------------------------------- */
function initModalsAndHandlers() {
  orderDetailsModal = new bootstrap.Modal(
    document.getElementById("orderDetailsModal"),
  );
  uploadSolutionModal = new bootstrap.Modal(
    document.getElementById("uploadSolutionModal"),
  );
  imageZoomModal = new bootstrap.Modal(
    document.getElementById("imageZoomModal"),
  );

  document
    .getElementById("saveOrderDetailBtn")
    .addEventListener("click", function () {
      if (!currentDetailOrderId) return;
      const oldOrder = SVU_DB.getOrderById(currentDetailOrderId);
      if (!oldOrder) return;

      const updates = {};
      const actions = [];

      if (SVU_ADMIN_AUTH.hasPermission("editOrderPrice")) {
        const newPrice = Number(
          document.getElementById("detailPriceInput").value || 0,
        );
        if (newPrice !== Number(oldOrder.price || 0)) {
          updates.price = newPrice;
          actions.push("تعديل السعر إلى " + formatPrice(newPrice));
        }
      }

      if (SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) {
        const newStatus = document.getElementById("detailStatusSelect").value;
        if (newStatus !== oldOrder.status) {
          updates.status = newStatus;
          const label = SVU_STATUSES[newStatus]
            ? SVU_STATUSES[newStatus].label
            : newStatus;
          actions.push('تغيير الحالة إلى "' + label + '"');
        }
      }

      if (SVU_ADMIN_AUTH.hasPermission("assignOrders")) {
        const newAdminId = document.getElementById(
          "detailAssignedAdminSelect",
        ).value;
        if (newAdminId !== (oldOrder.assignedAdminId || "")) {
          const adm = SVU_ADMIN_AUTH.getAdmins().find(function (a) {
            return a.id === newAdminId;
          });
          updates.assignedAdminId = adm ? adm.id : "";
          updates.assignedAdminName = adm ? adm.name : "";
          actions.push(
            adm ? "إسناد الطلب إلى " + adm.name : "إلغاء إسناد الطلب",
          );
        }
      }

      if (actions.length > 0) {
        SVU_DB.updateOrder(currentDetailOrderId, updates, actions.join(" • "));
        playNotificationSound("status");
        showToast(
          "تم تحديث بيانات الطلب " + currentDetailOrderId + " بنجاح.",
          "success",
        );
      }

      orderDetailsModal.hide();
      renderAllAdminViews();
    });

  document
    .getElementById("solFileInput")
    .addEventListener("change", function (e) {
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

      document.getElementById("solFileNameInput").value = file.name;
      const reader = new FileReader();
      reader.onload = function (ev) {
        uploadedSolutionDataUrl = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

  document
    .getElementById("saveSolutionBtn")
    .addEventListener("click", function () {
      if (!currentSolutionOrderId) return;
      if (!SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) return;

      const fileName =
        document.getElementById("solFileNameInput").value.trim() ||
        currentSolutionOrderId + "_Solution.pdf";
      const externalLink = document.getElementById("solLinkInput").value.trim();
      const markDone = document.getElementById("solMarkDoneCheck").checked;
      const finalLink = externalLink || uploadedSolutionDataUrl || "#";

      const updates = {
        solutionFileName: fileName,
        solutionLink: finalLink,
      };
      if (markDone) {
        updates.status = "done";
      }

      SVU_DB.updateOrder(
        currentSolutionOrderId,
        updates,
        "رفع الحل النهائي (" +
          fileName +
          ")" +
          (markDone ? " وتجهيز الطلب للاستلام" : ""),
      );
      uploadSolutionModal.hide();
      playNotificationSound("status");
      showToast(
        "تم رفع الحل النهائي للطلب " + currentSolutionOrderId + " بنجاح!",
        "success",
      );
      renderAllAdminViews();
    });
}

function openOrderDetailsModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order || !SVU_ADMIN_AUTH.canSeeOrder(order)) return;
  currentDetailOrderId = order.id;

  const progName = SVU_PROGRAMS[order.program]
    ? SVU_PROGRAMS[order.program].name
    : order.program;
  const srvName = SVU_SERVICES[order.service]
    ? SVU_SERVICES[order.service].name
    : order.service;
  const payName = SVU_PAYMENT_METHODS[order.paymentMethod]
    ? SVU_PAYMENT_METHODS[order.paymentMethod].name
    : order.paymentMethod;

  document.getElementById("detailOrderId").textContent = order.id;
  document.getElementById("detailStudentInfo").innerHTML =
    escapeHtml(order.studentName) +
    '<br /><span class="text-muted fw-normal">الرقم الجامعي: ' +
    escapeHtml(order.studentId) +
    " • هاتف: " +
    escapeHtml(order.phone) +
    "</span>";
  document.getElementById("detailCourseInfo").innerHTML =
    escapeHtml(order.courseCode) +
    '<br /><span class="text-muted fw-normal">' +
    escapeHtml(srvName) +
    " • " +
    escapeHtml(progName) +
    "</span>";
  document.getElementById("detailDeadlineInfo").innerHTML = buildDeadlineHtml(
    order.deadline,
    order.status,
  );
  document.getElementById("detailTaskFile").textContent =
    order.taskFileName || "لم يُرفق ملف";
  document.getElementById("detailPaymentInfo").innerHTML =
    escapeHtml(payName) +
    '<br /><span class="text-muted fw-normal">رقم الإشعار: ' +
    escapeHtml(order.paymentRef || "-") +
    "</span>";

  // عرض الملاحظات + تقييم الطالب إن وُجد
  let detailsHtml = escapeHtml(
    order.details || "لا توجد ملاحظات إضافية من الطالب.",
  );
  if (order.rating) {
    detailsHtml +=
      '<div class="mt-2 pt-2 border-top text-dark">' +
      '<span class="badge bg-warning text-dark me-1"><i class="bi bi-star-fill me-1"></i> تقييم الطالب: ' +
      order.rating +
      "/5</span>" +
      (order.ratingComment
        ? '<span class="small text-muted ms-1">"' +
          escapeHtml(order.ratingComment) +
          '"</span>'
        : "") +
      "</div>";
  }
  document.getElementById("detailDetailsText").innerHTML = detailsHtml;

  const cancelBox = document.getElementById("detailCancelBox");
  if (order.status === "cancelled") {
    cancelBox.classList.remove("d-none");
    document.getElementById("detailCancelReason").textContent =
      order.cancelReason || "تم الإلغاء من قبل الطالب";
  } else {
    cancelBox.classList.add("d-none");
  }

  const receiptBox = document.getElementById("detailReceiptBox");
  const receiptImg = document.getElementById("detailReceiptImg");
  if (order.receiptImage) {
    receiptImg.src = order.receiptImage;
    receiptImg.onclick = function () {
      openZoomImage(order.receiptImage);
    };
    receiptBox.classList.remove("d-none");
  } else {
    receiptBox.classList.add("d-none");
  }

  // حقول التعديل حسب صلاحية الحساب الحالي
  const canEditPrice = SVU_ADMIN_AUTH.hasPermission("editOrderPrice");
  const canWork = SVU_ADMIN_AUTH.hasPermission("manageOrderWork");
  const canAssign = SVU_ADMIN_AUTH.hasPermission("assignOrders");

  const priceInput = document.getElementById("detailPriceInput");
  priceInput.value = Number(order.price || 0);
  priceInput.disabled = !canEditPrice;

  const statusSelect = document.getElementById("detailStatusSelect");
  statusSelect.value = order.status;
  statusSelect.disabled = !canWork;

  const assignSelect = document.getElementById("detailAssignedAdminSelect");
  assignSelect.innerHTML =
    '<option value="">— غير مسنَد لمشرف —</option>' +
    SVU_ADMIN_AUTH.getActiveAdmins()
      .map(function (a) {
        return (
          '<option value="' +
          escapeHtml(a.id) +
          '">' +
          escapeHtml(a.name) +
          "</option>"
        );
      })
      .join("");
  assignSelect.value = order.assignedAdminId || "";
  assignSelect.disabled = !canAssign;

  document
    .getElementById("saveOrderDetailBtn")
    .classList.toggle("d-none", !canEditPrice && !canWork && !canAssign);

  // عرض سجل الحركات باسم المشرف والتوقيت
  const historyListEl = document.getElementById("detailHistoryList");
  const history = Array.isArray(order.history) ? order.history : [];
  if (history.length === 0) {
    historyListEl.innerHTML =
      '<div class="text-muted">لا توجد حركات مسجّلة على هذا الطلب بعد.</div>';
  } else {
    historyListEl.innerHTML = history
      .map(function (h) {
        return (
          '<div class="history-item">' +
          '<div class="fw-semibold text-dark">' +
          escapeHtml(h.action) +
          "</div>" +
          '<div class="text-muted" style="font-size:0.78rem">' +
          '<i class="bi bi-person-fill me-1"></i>' +
          escapeHtml(h.byName || "النظام") +
          " • " +
          formatArabicDateTime(h.at) +
          "</div></div>"
        );
      })
      .join("");
  }

  const waPhone = formatWhatsAppPhone(order.phone);
  const waMsg = encodeURIComponent(
    "مرحباً " +
      order.studentName +
      "، معك إدارة منصة " +
      SVU_CONFIG.brandName +
      " بخصوص طلبك رقم " +
      order.id +
      " لمادة " +
      order.courseCode +
      ".",
  );
  document.getElementById("detailWhatsappBtn").href =
    "https://wa.me/" + waPhone + "?text=" + waMsg;

  orderDetailsModal.show();
}

function openUploadSolutionModal(orderId) {
  if (!SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) return;
  const order = SVU_DB.getOrderById(orderId);
  if (!order || !SVU_ADMIN_AUTH.canSeeOrder(order)) return;

  currentSolutionOrderId = order.id;
  uploadedSolutionDataUrl = "";

  document.getElementById("solOrderId").textContent = order.id;
  document.getElementById("solFileNameInput").value =
    order.solutionFileName || order.courseCode + "_Solution.pdf";
  document.getElementById("solLinkInput").value =
    order.solutionLink &&
    !order.solutionLink.startsWith("data:") &&
    order.solutionLink !== "#"
      ? order.solutionLink
      : "";
  document.getElementById("solFileInput").value = "";
  document.getElementById("solMarkDoneCheck").checked = true;

  uploadSolutionModal.show();
}

function openZoomImage(src) {
  document.getElementById("zoomedImageEl").src = src;
  imageZoomModal.show();
}

/* ---------------------------------------------------------
11. التحديث التلقائي اللحظي من Firebase Firestore
   --------------------------------------------------------- */
function initLiveSyncListener() {
  window.addEventListener("svu:orders-updated", function (e) {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    renderAllAdminViews();

    if (!e.detail || !e.detail.isLocal) {
      playNotificationSound("success");
      showToast("تحديث جديد في الطلبات!", "info");
    }
  });

  window.addEventListener("svu:students-updated", function (e) {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    renderAllAdminViews();

    if (
      (!e.detail || !e.detail.isLocal) &&
      SVU_ADMIN_AUTH.hasPermission("viewStudents")
    ) {
      playNotificationSound("status");
      showToast("تم تسجيل حساب طالب جديد على المنصة!", "info");
    }
  });

  window.addEventListener("svu:settings-updated", function () {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    if (SVU_ADMIN_AUTH.hasPermission("editPaymentSettings")) {
      loadPaymentSettingsIntoForm();
    }
  });

  window.addEventListener("svu:catalog-updated", function () {
    const activeAdmin = SVU_ADMIN_AUTH.getCurrentAdmin();
    if (!activeAdmin) {
      document.getElementById("adminDashboardApp").classList.add("d-none");
      document.getElementById("adminLockScreen").classList.remove("d-none");
      return;
    }
    renderAllAdminViews();
    if (
      !SVU_ADMIN_AUTH.hasPermission(getPermForSection(currentActiveSection))
    ) {
      switchAdminSection(getFirstAllowedSection());
    }
  });
}

/* ---------------------------------------------------------
12. دوال البحث الدقيق وأدوات مساعدة
   --------------------------------------------------------- */
function normalizeArabicDigits(str) {
  return String(str || "").replace(/[٠-٩]/g, function (d) {
    return String("٠١٢٣٤٥٦٧٨٩".indexOf(d));
  });
}

function matchesAdminOrderSearch(order, rawQuery, searchBy) {
  const q = normalizeArabicDigits(rawQuery).trim().toLowerCase();
  if (!q) return true;

  const mode = searchBy || "id";
  const orderId = normalizeArabicDigits(order.id).trim().toLowerCase();
  const stuName = normalizeArabicDigits(order.studentName).toLowerCase();
  const stuId = normalizeArabicDigits(order.studentId).trim().toLowerCase();
  const course = normalizeArabicDigits(order.courseCode).toLowerCase();
  const phone = normalizeArabicDigits(order.phone).toLowerCase();
  const payRef = normalizeArabicDigits(order.paymentRef).toLowerCase();

  if (mode === "id") {
    const cleanNum = q.replace(/^#/, "");
    return orderId === "#" + cleanNum || orderId === q;
  }
  if (mode === "studentName") {
    return stuName.includes(q);
  }
  if (mode === "studentId") {
    return stuId.includes(q);
  }
  if (mode === "course") {
    return course.includes(q);
  }
  if (mode === "phone") {
    return phone.includes(q);
  }
  if (mode === "paymentRef") {
    return payRef.includes(q);
  }

  // mode === "all"
  return (
    orderId.includes(q) ||
    stuName.includes(q) ||
    stuId.includes(q) ||
    course.includes(q) ||
    phone.includes(q) ||
    payRef.includes(q)
  );
}

function matchesAdminStudentSearch(student, rawQuery, searchBy) {
  const q = normalizeArabicDigits(rawQuery).trim().toLowerCase();
  if (!q) return true;

  const mode = searchBy || "name";
  const name = normalizeArabicDigits(student.fullName).toLowerCase();
  const stuId = normalizeArabicDigits(student.studentId).trim().toLowerCase();
  const phone = normalizeArabicDigits(student.phone).toLowerCase();

  if (mode === "name") {
    return name.includes(q);
  }
  if (mode === "studentId") {
    return stuId.includes(q);
  }
  if (mode === "phone") {
    return phone.includes(q);
  }

  // mode === "all"
  return name.includes(q) || stuId.includes(q) || phone.includes(q);
}

function buildDeadlineHtml(deadlineStr, status) {
  const dateText = formatArabicDate(deadlineStr);
  if (status === "done" || status === "cancelled") {
    return '<span class="small text-muted">' + dateText + "</span>";
  }

  const days = getDaysRemaining(deadlineStr);
  if (days < 0) {
    return (
      '<span class="fw-bold text-danger small">' +
      dateText +
      '</span> <span class="badge bg-danger">متأخر</span>'
    );
  }
  if (days <= 3) {
    return (
      '<span class="fw-bold text-danger small">' +
      dateText +
      '</span> <span class="badge bg-danger bg-opacity-75">عاجل (' +
      days +
      "ي)</span>"
    );
  }
  return (
    '<span class="small fw-semibold">' +
    dateText +
    '</span> <span class="badge bg-light text-dark border">بعد ' +
    days +
    "ي</span>"
  );
}

function formatWhatsAppPhone(phone) {
  let clean = String(phone || "").replace(/[^\d+]/g, "");
  if (clean.startsWith("09")) {
    clean = "963" + clean.slice(1);
  } else if (clean.startsWith("+")) {
    clean = clean.slice(1);
  }
  return clean || SVU_CONFIG.whatsappNumber;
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
  const mw = maxWidth || 550;
  const q = quality || 0.88;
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

/* =========================================================
13. تصدير البيانات إلى ملفات Excel (.xlsx) حسب الصلاحية
   ========================================================= */
function getTodayFileStamp() {
  return new Date().toISOString().split("T")[0];
}

function buildOrdersExcelRows() {
  return SVU_ADMIN_AUTH.getVisibleOrders().map(function (o) {
    return {
      "رقم الطلب": o.id,
      "اسم الطالب": o.studentName,
      "الرقم الجامعي": o.studentId,
      "رقم الواتساب": o.phone,
      "الفرع الدراسي": SVU_PROGRAMS[o.program]
        ? SVU_PROGRAMS[o.program].name
        : o.program,
      "نوع الخدمة": SVU_SERVICES[o.service]
        ? SVU_SERVICES[o.service].name
        : o.service,
      المادة: o.courseCode,
      "موعد التسليم": o.deadline,
      التكلفة: Number(o.price || 0),
      "حالة الطلب": SVU_STATUSES[o.status]
        ? SVU_STATUSES[o.status].label
        : o.status,
      التقييم: o.rating ? o.rating + "/5" : "لم يُقيّم",
      "تعليق التقييم": o.ratingComment || "-",
      "المشرف المكلّف": o.assignedAdminName || "-",
      "آخر حركة بواسطة": o.lastActionBy || "-",
      "طريقة الدفع": SVU_PAYMENT_METHODS[o.paymentMethod]
        ? SVU_PAYMENT_METHODS[o.paymentMethod].name
        : o.paymentMethod,
      "رقم الإشعار": o.paymentRef || "-",
      "ملف الوظيفة": o.taskFileName || "-",
      "ملف الحل النهائي": o.solutionFileName || "-",
      "ملاحظات / سبب الإلغاء":
        o.status === "cancelled" ? o.cancelReason || "ملغي" : o.details || "-",
      "تاريخ الإنشاء": formatArabicDate(o.createdAt),
    };
  });
}

function buildPaymentsExcelRows() {
  return SVU_ADMIN_AUTH.getVisibleOrders().map(function (o) {
    let financialStatus = "بانتظار التأكيد";
    if (o.status === "paid" || o.status === "progress" || o.status === "done") {
      financialStatus = "دفعة مؤكدة";
    } else if (o.status === "cancelled") {
      financialStatus = "ملغي (يحتاج مراجعة تسوية)";
    }

    return {
      "رقم الطلب": o.id,
      "اسم الطالب": o.studentName,
      "الرقم الجامعي": o.studentId,
      "رقم الواتساب": o.phone,
      "طريقة الدفع": SVU_PAYMENT_METHODS[o.paymentMethod]
        ? SVU_PAYMENT_METHODS[o.paymentMethod].name
        : o.paymentMethod,
      "رقم الإشعار / الحوالة": o.paymentRef || "-",
      المبلغ: Number(o.price || 0),
      "الحالة المالية": financialStatus,
      "حالة الطلب": SVU_STATUSES[o.status]
        ? SVU_STATUSES[o.status].label
        : o.status,
      "تاريخ العملية": formatArabicDate(o.createdAt),
    };
  });
}

function buildStudentsExcelRows() {
  const allOrders = SVU_DB.getOrders();
  return SVU_AUTH.getStudents().map(function (s) {
    const studentOrders = allOrders.filter(function (o) {
      return (
        o.studentAccountId === s.id ||
        String(o.studentId || "")
          .trim()
          .toLowerCase() ===
          String(s.studentId || "")
            .trim()
            .toLowerCase()
      );
    });

    const totalSpent = studentOrders
      .filter(function (o) {
        return (
          o.status === "paid" || o.status === "progress" || o.status === "done"
        );
      })
      .reduce(function (sum, o) {
        return sum + Number(o.price || 0);
      }, 0);

    return {
      "معرّف الحساب": s.id,
      "الاسم الكامل": s.fullName,
      "الرقم الجامعي": s.studentId,
      "الفرع الدراسي": SVU_PROGRAMS[s.program]
        ? SVU_PROGRAMS[s.program].name
        : s.program,
      "رقم الواتساب": s.phone,
      "عدد الطلبات": studentOrders.length,
      "إجمالي المدفوعات المؤكدة": totalSpent,
      "حالة الحساب": s.status === "suspended" ? "مجمّد" : "نشط",
      "تاريخ التسجيل": formatArabicDate(s.createdAt),
    };
  });
}

function downloadExcelSheets(sheetsList, fileBaseName) {
  if (!SVU_ADMIN_AUTH.hasPermission("exportExcel")) {
    showToast("ليس لديك صلاحية تصدير ملفات Excel.", "warning");
    return;
  }

  const hasData = sheetsList.some(function (sh) {
    return sh.rows && sh.rows.length > 0;
  });
  if (!hasData) {
    showToast("لا توجد بيانات لتصديرها حالياً.", "warning");
    return;
  }

  if (typeof XLSX !== "undefined") {
    const wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };

    sheetsList.forEach(function (sh) {
      const safeRows =
        sh.rows.length > 0 ? sh.rows : [{ ملاحظة: "لا توجد سجلات حالياً" }];
      const ws = XLSX.utils.json_to_sheet(safeRows);

      const keys = Object.keys(safeRows[0]);
      ws["!cols"] = keys.map(function (k) {
        const maxLen = Math.max.apply(
          null,
          [k.length].concat(
            safeRows.map(function (r) {
              return String(r[k] !== undefined && r[k] !== null ? r[k] : "")
                .length;
            }),
          ),
        );
        return { wch: Math.min(Math.max(maxLen + 5, 14), 40) };
      });
      ws["!views"] = [{ RTL: true }];

      XLSX.utils.book_append_sheet(wb, ws, sh.sheetName.slice(0, 31));
    });

    XLSX.writeFile(wb, fileBaseName + "_" + getTodayFileStamp() + ".xlsx");
    playNotificationSound("success");
    showToast("تم تصدير ملف الإكسل (.xlsx) بنجاح!", "success");
    return;
  }

  showToast("تعذر تحميل مكتبة Excel، تحقق من الإنترنت.", "warning");
}

function exportOrdersToExcel() {
  downloadExcelSheets(
    [{ sheetName: "الطلبات", rows: buildOrdersExcelRows() }],
    "SVU_Orders",
  );
}

function exportPaymentsToExcel() {
  downloadExcelSheets(
    [{ sheetName: "الدفعات والسحوبات", rows: buildPaymentsExcelRows() }],
    "SVU_Payments",
  );
}

function exportStudentsToExcel() {
  downloadExcelSheets(
    [{ sheetName: "حسابات الطلاب", rows: buildStudentsExcelRows() }],
    "SVU_Students",
  );
}

function exportAllToExcel() {
  const sheets = [{ sheetName: "الطلبات", rows: buildOrdersExcelRows() }];
  if (SVU_ADMIN_AUTH.hasPermission("reviewPayments")) {
    sheets.push({
      sheetName: "الدفعات والسحوبات",
      rows: buildPaymentsExcelRows(),
    });
  }
  if (SVU_ADMIN_AUTH.hasPermission("viewStudents")) {
    sheets.push({
      sheetName: "حسابات الطلاب",
      rows: buildStudentsExcelRows(),
    });
  }
  downloadExcelSheets(sheets, "SVU_Full_Report");
}
/* === نهاية ملف admin.js === */
