/* =========================================================
   منصة المرشد الأكاديمي (SVU) - منطق لوحة تحكم الأدمن (admin.js)
   ========================================================= */

const ADMIN_SESSION_KEY = "svu_admin_authenticated_v1";
let currentDetailOrderId = null;
let currentSolutionOrderId = null;
let uploadedSolutionDataUrl = "";
let pendingBarcodeDataUrl = null;

let orderDetailsModal = null;
let uploadSolutionModal = null;
let imageZoomModal = null;

document.addEventListener("DOMContentLoaded", async () => {
  // انتظار جاهزية الاتصال بـ Firebase Firestore قبل تحميل اللوحة
  if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready) {
    await SVU_CLOUD.ready;
  }

  initAdminLockScreen();
  populateProgramFilters();
  initNavigationEvents();
  initModalsAndHandlers();
  initPaymentSettingsForm();
  initLiveSyncListener();

  if (sessionStorage.getItem(ADMIN_SESSION_KEY) === "true") {
    unlockAdminDashboard(false);
  }
});

/* ---------------------------------------------------------
1. شاشة القفل والدخول والخروج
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

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    errorBox.classList.add("d-none");

    const user = document.getElementById("adminUsername").value.trim();
    const pass = passInput.value;

    if (
      user === SVU_CONFIG.adminCredentials.username &&
      pass === SVU_CONFIG.adminCredentials.password
    ) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
      playNotificationSound("success");
      unlockAdminDashboard(true);
    } else {
      errorBox.textContent = "اسم المستخدم أو كلمة المرور غير صحيحة.";
      errorBox.classList.remove("d-none");
      playNotificationSound("error");
    }
  });

  document.querySelectorAll(".admin-logout-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      document.getElementById("adminDashboardApp").classList.add("d-none");
      document.getElementById("adminLockScreen").classList.remove("d-none");
      document.getElementById("adminPassword").value = "";
      showToast("تم قفل لوحة التحكم بنجاح.", "info");
    });
  });
}

function unlockAdminDashboard(showWelcomeToast = true) {
  document.getElementById("adminLockScreen").classList.add("d-none");
  document.getElementById("adminDashboardApp").classList.remove("d-none");
  renderAllAdminViews();
  loadPaymentSettingsIntoForm();

  if (showWelcomeToast) {
    showToast("مرحباً بك في لوحة إدارة المرشد الأكاديمي A+", "success");
  }
}

/* ---------------------------------------------------------
2. التنقل بين أقسام اللوحة + التحديث الشامل
   --------------------------------------------------------- */
function initNavigationEvents() {
  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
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
    refreshBtn.addEventListener("click", () => {
      renderAllAdminViews();
      showToast("تم تحديث جميع البيانات بنجاح.", "info");
    });
  }

  document
    .getElementById("ordersSearchInput")
    .addEventListener("input", renderOrdersTable);
  document
    .getElementById("ordersStatusFilter")
    .addEventListener("change", renderOrdersTable);
  document
    .getElementById("ordersProgramFilter")
    .addEventListener("change", renderOrdersTable);
  document
    .getElementById("resetOrdersFilterBtn")
    .addEventListener("click", () => {
      document.getElementById("ordersSearchInput").value = "";
      document.getElementById("ordersStatusFilter").value = "all";
      document.getElementById("ordersProgramFilter").value = "all";
      renderOrdersTable();
    });

  document
    .getElementById("studentsSearchInput")
    .addEventListener("input", renderStudentsTable);
  document
    .getElementById("studentsProgramFilter")
    .addEventListener("change", renderStudentsTable);
}

function switchAdminSection(sectionName) {
  document.querySelectorAll(".admin-section").forEach((sec) => {
    sec.classList.add("d-none");
  });
  const target = document.getElementById(`section-${sectionName}`);
  if (target) target.classList.remove("d-none");

  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionName);
  });

  if (sectionName === "settings") {
    loadPaymentSettingsIntoForm();
  } else {
    renderAllAdminViews();
  }
}

function populateProgramFilters() {
  const selects = [
    document.getElementById("ordersProgramFilter"),
    document.getElementById("studentsProgramFilter"),
  ];
  selects.forEach((sel) => {
    if (!sel) return;
    Object.entries(SVU_PROGRAMS).forEach(([key, prog]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = prog.name;
      sel.appendChild(opt);
    });
  });
}

function renderAllAdminViews() {
  renderOverviewSection();
  renderOrdersTable();
  renderPaymentsSection();
  renderStudentsTable();
}

/* ---------------------------------------------------------
3. القسم الأول: الإحصائيات العامة وأقرب المواعيد
   --------------------------------------------------------- */
function renderOverviewSection() {
  const orders = SVU_DB.getOrders();
  const students = SVU_AUTH.getStudents();
  const todayStr = new Date().toISOString().split("T")[0];

  const todayCount = orders.filter((o) =>
    String(o.createdAt || "").startsWith(todayStr),
  ).length;
  const pendingCount = orders.filter((o) => o.status === "pending").length;
  const progressCount = orders.filter(
    (o) => o.status === "paid" || o.status === "progress",
  ).length;
  const doneCount = orders.filter((o) => o.status === "done").length;
  const cancelledCount = orders.filter((o) => o.status === "cancelled").length;

  const confirmedRevenue = orders
    .filter(
      (o) =>
        o.status === "paid" || o.status === "progress" || o.status === "done",
    )
    .reduce((sum, o) => sum + Number(o.price || 0), 0);

  document.getElementById("kpiToday").textContent = todayCount;
  document.getElementById("kpiPending").textContent = pendingCount;
  document.getElementById("kpiProgress").textContent = progressCount;
  document.getElementById("kpiDone").textContent = doneCount;
  document.getElementById("kpiCancelled").textContent = cancelledCount;
  document.getElementById("kpiStudents").textContent = students.length;
  document.getElementById("kpiRevenue").textContent =
    formatPrice(confirmedRevenue);

  document.querySelectorAll(".pending-payments-badge").forEach((badge) => {
    badge.textContent = pendingCount;
    badge.classList.toggle("d-none", pendingCount === 0);
  });

  const urgentBody = document.getElementById("urgentDeadlinesBody");
  const activeOrders = orders
    .filter((o) => o.status !== "done" && o.status !== "cancelled")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 5);

  if (activeOrders.length === 0) {
    urgentBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">لا توجد طلبات نشطة حالياً.</td></tr>`;
    return;
  }

  urgentBody.innerHTML = activeOrders
    .map((o) => {
      const st = SVU_STATUSES[o.status] || SVU_STATUSES.pending;
      const srvName = SVU_SERVICES[o.service]?.name || o.service;
      return `
        <tr>
          <td><span class="badge bg-primary">${escapeHtml(o.id)}</span></td>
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
            <button type="button" class="btn btn-sm btn-outline-primary" onclick="openOrderDetailsModal('${escapeHtml(o.id)}')">
              <i class="bi bi-eye"></i> فتح
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

/* ---------------------------------------------------------
4. القسم الثاني: جدول إدارة الطلبات الواردة (مرتب حسب العاجل)
   --------------------------------------------------------- */
function renderOrdersTable() {
  const allOrders = SVU_DB.getOrders();
  const query = document
    .getElementById("ordersSearchInput")
    .value.trim()
    .toLowerCase();
  const statusFilter = document.getElementById("ordersStatusFilter").value;
  const programFilter = document.getElementById("ordersProgramFilter").value;

  let filtered = allOrders.filter((o) => {
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    const matchProg = programFilter === "all" || o.program === programFilter;
    const matchQuery =
      !query ||
      o.id.toLowerCase().includes(query) ||
      String(o.studentName || "")
        .toLowerCase()
        .includes(query) ||
      String(o.studentId || "")
        .toLowerCase()
        .includes(query) ||
      String(o.courseCode || "")
        .toLowerCase()
        .includes(query);
    return matchStatus && matchProg && matchQuery;
  });

  const priorityWeight = (status) => {
    if (status === "done") return 2;
    if (status === "cancelled") return 3;
    return 1;
  };

  filtered.sort((a, b) => {
    const weightDiff = priorityWeight(a.status) - priorityWeight(b.status);
    if (weightDiff !== 0) return weightDiff;
    return new Date(a.deadline) - new Date(b.deadline);
  });

  document.getElementById("ordersCountLabel").textContent =
    `${filtered.length} طلب`;
  const tbody = document.getElementById("ordersTableBody");

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-5 text-muted">لا توجد طلبات مطابقة لخيارات البحث الحالية.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((o) => {
      const progName = SVU_PROGRAMS[o.program]?.name || o.program;
      const srvName = SVU_SERVICES[o.service]?.name || o.service;
      const waPhone = formatWhatsAppPhone(o.phone);
      const waMsg = encodeURIComponent(
        `مرحباً ${o.studentName}، معك إدارة منصة المرشد الأكاديمي A+ بخصوص طلبك رقم ${o.id} (${o.courseCode}).`,
      );

      return `
        <tr class="${o.status === "cancelled" ? "table-light opacity-75" : ""}">
          <td>
            <span class="badge ${o.status === "cancelled" ? "bg-danger" : "bg-primary"}">${escapeHtml(o.id)}</span>
            ${o.solutionFileName ? `<div class="small text-success mt-1"><i class="bi bi-file-earmark-check"></i> مرفق حل</div>` : ""}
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
          <td style="min-width: 150px;">
            <select class="form-select form-select-sm fw-semibold" onchange="quickChangeOrderStatus('${escapeHtml(o.id)}', this.value)">
              <option value="pending" ${o.status === "pending" ? "selected" : ""}>قيد المراجعة</option>
              <option value="paid" ${o.status === "paid" ? "selected" : ""}>تم تأكيد الدفع</option>
              <option value="progress" ${o.status === "progress" ? "selected" : ""}>قيد الإنجاز</option>
              <option value="done" ${o.status === "done" ? "selected" : ""}>جاهز للاستلام</option>
              <option value="cancelled" ${o.status === "cancelled" ? "selected" : ""}>ملغي من الطالب</option>
            </select>
          </td>
          <td>
            <div class="d-flex flex-nowrap gap-1">
              <button type="button" class="btn btn-sm btn-outline-primary" title="التفاصيل وتعديل السعر" onclick="openOrderDetailsModal('${escapeHtml(o.id)}')">
                <i class="bi bi-eye"></i>
              </button>
              <button type="button" class="btn btn-sm btn-outline-success" title="رفع الحل النهائي" onclick="openUploadSolutionModal('${escapeHtml(o.id)}')">
                <i class="bi bi-cloud-arrow-up"></i>
              </button>
              <a href="https://wa.me/${waPhone}?text=${waMsg}" target="_blank" class="btn btn-sm btn-outline-success" title="مراسلة الطالب عبر واتساب">
                <i class="bi bi-whatsapp"></i>
              </a>
              <button type="button" class="btn btn-sm btn-outline-danger" title="حذف الطلب نهائياً" onclick="adminDeleteOrder('${escapeHtml(o.id)}')">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function quickChangeOrderStatus(orderId, newStatus) {
  SVU_DB.updateOrder(orderId, { status: newStatus });
  const label = SVU_STATUSES[newStatus]?.label || newStatus;
  playNotificationSound("status");
  showToast(`تم تغيير حالة الطلب ${orderId} إلى "${label}"`, "success");
  renderAllAdminViews();
}

function adminDeleteOrder(orderId) {
  if (
    !confirm(
      `هل أنت متأكد من حذف الطلب ${orderId} نهائياً؟ لا يمكن التراجع عن هذه العملية.`,
    )
  ) {
    return;
  }
  SVU_DB.deleteOrder(orderId);
  playNotificationSound("status");
  showToast(`تم حذف الطلب ${orderId} بنجاح.`, "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
5. القسم الثالث: مراجعة إشعارات الدفع والتسعير
   --------------------------------------------------------- */
function renderPaymentsSection() {
  const allOrders = SVU_DB.getOrders();
  const pendingOrders = allOrders
    .filter((o) => o.status === "pending")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  const pendingContainer = document.getElementById("pendingPaymentsContainer");

  if (pendingOrders.length === 0) {
    pendingContainer.innerHTML = `
      <div class="col-12">
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
          <i class="bi bi-check2-all display-4 text-success mb-2"></i>
          <h5 class="fw-bold mb-1">لا توجد إشعارات دفع معلقة حالياً</h5>
          <p class="text-muted small mb-0">جميع الطلبات الواردة تمت مراجعة دفعاتها.</p>
        </div>
      </div>
    `;
  } else {
    pendingContainer.innerHTML = pendingOrders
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
                  <label class="form-label small fw-semibold mb-1">السعر المعتمد (ل.س):</label>
                  <input type="number" id="payPrice_${escapeHtml(o.id)}" class="form-control form-control-sm fw-bold text-primary mb-3" value="${Number(o.price || 0)}" step="5000" min="0" />

                  <div class="d-grid gap-2">
                    <button type="button" class="btn btn-primary btn-sm fw-bold" onclick="approveOrderPayment('${escapeHtml(o.id)}', 'paid')">
                      <i class="bi bi-check-circle-fill me-1"></i> تأكيد استلام الدفع
                    </button>
                    <button type="button" class="btn btn-success btn-sm fw-bold" onclick="approveOrderPayment('${escapeHtml(o.id)}', 'progress')">
                      <i class="bi bi-play-circle-fill me-1"></i> تأكيد الدفع وبدء العمل فوراً
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  const cancelledOrders = allOrders.filter((o) => o.status === "cancelled");
  const cancelledSection = document.getElementById("cancelledPaymentsSection");
  const cancelledContainer = document.getElementById(
    "cancelledPaymentsContainer",
  );

  if (cancelledOrders.length === 0) {
    cancelledSection.classList.add("d-none");
  } else {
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
                <button type="button" class="btn btn-sm btn-outline-danger" onclick="adminDeleteOrder('${escapeHtml(o.id)}')">
                  حذف السجل
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }
}

function approveOrderPayment(orderId, nextStatus) {
  const priceInput = document.getElementById(`payPrice_${orderId}`);
  const finalPrice = priceInput ? Number(priceInput.value || 0) : undefined;

  const updates = { status: nextStatus };
  if (!isNaN(finalPrice)) updates.price = finalPrice;

  SVU_DB.updateOrder(orderId, updates);
  playNotificationSound("status");
  const statusLabel = SVU_STATUSES[nextStatus]?.label || nextStatus;
  showToast(
    `تم تأكيد دفع الطلب ${orderId} وتحويله إلى "${statusLabel}"`,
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

  const query = document
    .getElementById("studentsSearchInput")
    .value.trim()
    .toLowerCase();
  const progFilter = document.getElementById("studentsProgramFilter").value;

  const filtered = allStudents.filter((s) => {
    const matchProg = progFilter === "all" || s.program === progFilter;
    const matchQuery =
      !query ||
      String(s.fullName || "")
        .toLowerCase()
        .includes(query) ||
      String(s.studentId || "")
        .toLowerCase()
        .includes(query) ||
      String(s.phone || "")
        .toLowerCase()
        .includes(query);
    return matchProg && matchQuery;
  });

  document.getElementById("studentsCountLabel").textContent =
    `${filtered.length} طالب`;
  const tbody = document.getElementById("studentsTableBody");

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-5 text-muted">لا يوجد طلاب مطابقون للبحث.</td></tr>`;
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

      return `
        <tr>
          <td class="fw-bold">${escapeHtml(s.fullName)}</td>
          <td><span class="badge bg-light text-dark border">${escapeHtml(s.studentId)}</span></td>
          <td class="small">${escapeHtml(progName)}</td>
          <td>
            <a href="https://wa.me/${waPhone}" target="_blank" class="text-decoration-none text-success fw-semibold" dir="ltr">
              <i class="bi bi-whatsapp me-1"></i>${escapeHtml(s.phone)}
            </a>
          </td>
          <td>
            <button type="button" class="btn btn-sm btn-link text-decoration-none fw-bold p-0" onclick="viewStudentOrders('${escapeHtml(s.studentId)}')">
              ${orderCount} طلب <i class="bi bi-arrow-left-short"></i>
            </button>
          </td>
          <td class="small text-muted">${formatArabicDate(s.createdAt)}</td>
          <td>
            <span class="badge ${isActive ? "bg-success bg-opacity-10 text-success" : "bg-danger bg-opacity-10 text-danger"} rounded-pill px-3 py-2">
              ${isActive ? "نشط" : "مجمّد"}
            </span>
          </td>
          <td>
            <div class="d-flex flex-nowrap gap-1">
              <button type="button" class="btn btn-sm ${isActive ? "btn-outline-warning" : "btn-outline-success"}"
                title="${isActive ? "تجميد الحساب" : "إعادة تفعيل الحساب"}"
                onclick="adminToggleStudent('${escapeHtml(s.id)}')">
                <i class="bi ${isActive ? "bi-pause-circle" : "bi-play-circle"}"></i>
              </button>
              <button type="button" class="btn btn-sm btn-outline-danger" title="حذف الحساب" onclick="adminDeleteStudent('${escapeHtml(s.id)}', '${escapeHtml(s.fullName)}')">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function viewStudentOrders(studentId) {
  document.getElementById("ordersSearchInput").value = studentId;
  document.getElementById("ordersStatusFilter").value = "all";
  document.getElementById("ordersProgramFilter").value = "all";
  switchAdminSection("orders");
}

function adminToggleStudent(accountId) {
  const updated = SVU_AUTH.toggleStudentStatus(accountId);
  if (!updated) return;
  playNotificationSound("status");
  const msg =
    updated.status === "suspended"
      ? `تم تجميد حساب الطالب ${updated.fullName}`
      : `تم إعادة تفعيل حساب الطالب ${updated.fullName}`;
  showToast(msg, updated.status === "suspended" ? "warning" : "success");
  renderStudentsTable();
}

function adminDeleteStudent(accountId, name) {
  if (!confirm(`هل أنت متأكد من حذف حساب الطالب "${name}"؟`)) return;
  SVU_AUTH.deleteStudent(accountId);
  playNotificationSound("status");
  showToast(`تم حذف حساب الطالب ${name}.`, "warning");
  renderAllAdminViews();
}

/* ---------------------------------------------------------
7. القسم الخامس: إعدادات الدفع وباركود شام كاش
   --------------------------------------------------------- */
function initPaymentSettingsForm() {
  const form = document.getElementById("paymentSettingsForm");
  const barcodeInput = document.getElementById("setChamBarcodeInput");
  const removeBtn = document.getElementById("removeBarcodeBtn");

  barcodeInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    compressImageToDataURL(file, 550, 0.88)
      .then((dataUrl) => {
        pendingBarcodeDataUrl = dataUrl;
        updateBarcodePreviewUI(dataUrl);
      })
      .catch(() => {
        showToast(
          "تعذر قراءة صورة الباركود، يرجى اختيار صورة صالحة.",
          "warning",
        );
      });
  });

  removeBtn.addEventListener("click", () => {
    pendingBarcodeDataUrl = "";
    barcodeInput.value = "";
    updateBarcodePreviewUI("");
    showToast(
      "تمت إزالة الباركود، اضغط (حفظ الإعدادات) لتثبيت التغيير.",
      "info",
    );
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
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
      showToast(
        "تعذر حفظ الإعدادات على السيرفر. تحقق من الإنترنت وحاول مجدداً.",
        "danger",
      );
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
8. النوافذ المنبثقة (التفاصيل + رفع الحل + تكبير الصورة)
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
    .addEventListener("click", () => {
      if (!currentDetailOrderId) return;
      const newPrice = Number(
        document.getElementById("detailPriceInput").value || 0,
      );
      const newStatus = document.getElementById("detailStatusSelect").value;

      SVU_DB.updateOrder(currentDetailOrderId, {
        price: newPrice,
        status: newStatus,
      });

      orderDetailsModal.hide();
      playNotificationSound("status");
      showToast(
        `تم تحديث بيانات الطلب ${currentDetailOrderId} بنجاح.`,
        "success",
      );
      renderAllAdminViews();
    });

  // قراءة ملف الحل المرفوع مباشرة (بحد أقصى 600KB ليتوافق مع Firestore)
  document.getElementById("solFileInput").addEventListener("change", (e) => {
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
    reader.onload = (ev) => {
      uploadedSolutionDataUrl = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("saveSolutionBtn").addEventListener("click", () => {
    if (!currentSolutionOrderId) return;

    const fileName =
      document.getElementById("solFileNameInput").value.trim() ||
      `${currentSolutionOrderId}_Solution.pdf`;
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

    SVU_DB.updateOrder(currentSolutionOrderId, updates);
    uploadSolutionModal.hide();
    playNotificationSound("status");
    showToast(
      `تم رفع الحل النهائي للطلب ${currentSolutionOrderId} بنجاح!`,
      "success",
    );
    renderAllAdminViews();
  });
}

function openOrderDetailsModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;
  currentDetailOrderId = order.id;

  const progName = SVU_PROGRAMS[order.program]?.name || order.program;
  const srvName = SVU_SERVICES[order.service]?.name || order.service;
  const payName =
    SVU_PAYMENT_METHODS[order.paymentMethod]?.name || order.paymentMethod;

  document.getElementById("detailOrderId").textContent = order.id;
  document.getElementById("detailStudentInfo").innerHTML = `
    ${escapeHtml(order.studentName)}<br />
    <span class="text-muted fw-normal">الرقم الجامعي: ${escapeHtml(order.studentId)} • هاتف: ${escapeHtml(order.phone)}</span>
  `;
  document.getElementById("detailCourseInfo").innerHTML = `
    ${escapeHtml(order.courseCode)}<br />
    <span class="text-muted fw-normal">${escapeHtml(srvName)} • ${escapeHtml(progName)}</span>
  `;
  document.getElementById("detailDeadlineInfo").innerHTML = buildDeadlineHtml(
    order.deadline,
    order.status,
  );
  document.getElementById("detailTaskFile").textContent =
    order.taskFileName || "لم يُرفق ملف";
  document.getElementById("detailPaymentInfo").innerHTML = `
    ${escapeHtml(payName)}<br />
    <span class="text-muted fw-normal">رقم الإشعار: ${escapeHtml(order.paymentRef || "-")}</span>
  `;
  document.getElementById("detailDetailsText").textContent =
    order.details || "لا توجد ملاحظات إضافية من الطالب.";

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
    receiptImg.onclick = () => openZoomImage(order.receiptImage);
    receiptBox.classList.remove("d-none");
  } else {
    receiptBox.classList.add("d-none");
  }

  document.getElementById("detailPriceInput").value = Number(order.price || 0);
  document.getElementById("detailStatusSelect").value = order.status;

  const waPhone = formatWhatsAppPhone(order.phone);
  const waMsg = encodeURIComponent(
    `مرحباً ${order.studentName}، معك إدارة منصة المرشد الأكاديمي A+ بخصوص طلبك رقم ${order.id} لمادة ${order.courseCode}.`,
  );
  document.getElementById("detailWhatsappBtn").href =
    `https://wa.me/${waPhone}?text=${waMsg}`;

  orderDetailsModal.show();
}

function openUploadSolutionModal(orderId) {
  const order = SVU_DB.getOrderById(orderId);
  if (!order) return;
  currentSolutionOrderId = order.id;
  uploadedSolutionDataUrl = "";

  document.getElementById("solOrderId").textContent = order.id;
  document.getElementById("solFileNameInput").value =
    order.solutionFileName || `${order.courseCode}_Solution.pdf`;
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
9. التحديث التلقائي اللحظي من Firebase Firestore
   --------------------------------------------------------- */
function initLiveSyncListener() {
  window.addEventListener("svu:orders-updated", (e) => {
    if (sessionStorage.getItem(ADMIN_SESSION_KEY) !== "true") return;
    renderAllAdminViews();

    if (!e.detail?.isLocal) {
      playNotificationSound("success");
      showToast(
        "تحديث جديد: وصل طلب جديد أو تم تعديل طلب من أحد الطلاب!",
        "info",
      );
    }
  });

  window.addEventListener("svu:students-updated", (e) => {
    if (sessionStorage.getItem(ADMIN_SESSION_KEY) !== "true") return;
    renderAllAdminViews();

    if (!e.detail?.isLocal) {
      playNotificationSound("status");
      showToast("تم تسجيل حساب طالب جديد على المنصة!", "info");
    }
  });

  window.addEventListener("svu:settings-updated", () => {
    if (sessionStorage.getItem(ADMIN_SESSION_KEY) !== "true") return;
    loadPaymentSettingsIntoForm();
  });
}

/* ---------------------------------------------------------
10. أدوات مساعدة
   --------------------------------------------------------- */
function buildDeadlineHtml(deadlineStr, status) {
  const dateText = formatArabicDate(deadlineStr);
  if (status === "done" || status === "cancelled") {
    return `<span class="small text-muted">${dateText}</span>`;
  }

  const days = getDaysRemaining(deadlineStr);
  if (days < 0) {
    return `<span class="fw-bold text-danger small">${dateText}</span> <span class="badge bg-danger">متأخر</span>`;
  }
  if (days <= 3) {
    return `<span class="fw-bold text-danger small">${dateText}</span> <span class="badge bg-danger bg-opacity-75">عاجل (${days}ي)</span>`;
  }
  return `<span class="small fw-semibold">${dateText}</span> <span class="badge bg-light text-dark border">بعد ${days}ي</span>`;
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

function compressImageToDataURL(file, maxWidth = 550, quality = 0.88) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/* =========================================================
11. تصدير البيانات إلى ملفات Excel (.xlsx)
   ========================================================= */
function getTodayFileStamp() {
  return new Date().toISOString().split("T")[0];
}

function buildOrdersExcelRows() {
  return SVU_DB.getOrders().map((o) => ({
    "رقم الطلب": o.id,
    "اسم الطالب": o.studentName,
    "الرقم الجامعي": o.studentId,
    "رقم الواتساب": o.phone,
    "الفرع الدراسي": SVU_PROGRAMS[o.program]?.name || o.program,
    "نوع الخدمة": SVU_SERVICES[o.service]?.name || o.service,
    المادة: o.courseCode,
    "موعد التسليم": o.deadline,
    "التكلفة (ل.س)": Number(o.price || 0),
    "حالة الطلب": SVU_STATUSES[o.status]?.label || o.status,
    "طريقة الدفع":
      SVU_PAYMENT_METHODS[o.paymentMethod]?.name || o.paymentMethod,
    "رقم الإشعار": o.paymentRef || "-",
    "ملف الوظيفة": o.taskFileName || "-",
    "ملف الحل النهائي": o.solutionFileName || "-",
    "ملاحظات / سبب الإلغاء":
      o.status === "cancelled" ? o.cancelReason || "ملغي" : o.details || "-",
    "تاريخ الإنشاء": formatArabicDate(o.createdAt),
  }));
}

function buildPaymentsExcelRows() {
  return SVU_DB.getOrders().map((o) => {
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
      "طريقة الدفع":
        SVU_PAYMENT_METHODS[o.paymentMethod]?.name || o.paymentMethod,
      "رقم الإشعار / الحوالة": o.paymentRef || "-",
      "المبلغ (ل.س)": Number(o.price || 0),
      "الحالة المالية": financialStatus,
      "حالة الطلب": SVU_STATUSES[o.status]?.label || o.status,
      "تاريخ العملية": formatArabicDate(o.createdAt),
    };
  });
}

function buildStudentsExcelRows() {
  const allOrders = SVU_DB.getOrders();
  return SVU_AUTH.getStudents().map((s) => {
    const studentOrders = allOrders.filter(
      (o) =>
        o.studentAccountId === s.id ||
        String(o.studentId || "")
          .trim()
          .toLowerCase() ===
          String(s.studentId || "")
            .trim()
            .toLowerCase(),
    );

    const totalSpent = studentOrders
      .filter(
        (o) =>
          o.status === "paid" || o.status === "progress" || o.status === "done",
      )
      .reduce((sum, o) => sum + Number(o.price || 0), 0);

    return {
      "معرّف الحساب": s.id,
      "الاسم الكامل": s.fullName,
      "الرقم الجامعي": s.studentId,
      "الفرع الدراسي": SVU_PROGRAMS[s.program]?.name || s.program,
      "رقم الواتساب": s.phone,
      "عدد الطلبات": studentOrders.length,
      "إجمالي المدفوعات المؤكدة (ل.س)": totalSpent,
      "حالة الحساب": s.status === "suspended" ? "مجمّد" : "نشط",
      "تاريخ التسجيل": formatArabicDate(s.createdAt),
    };
  });
}

function downloadExcelSheets(sheetsList, fileBaseName) {
  const hasData = sheetsList.some((sh) => sh.rows && sh.rows.length > 0);
  if (!hasData) {
    showToast("لا توجد بيانات لتصديرها حالياً.", "warning");
    return;
  }

  if (typeof XLSX !== "undefined") {
    const wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };

    sheetsList.forEach(({ sheetName, rows }) => {
      const safeRows =
        rows.length > 0 ? rows : [{ ملاحظة: "لا توجد سجلات حالياً" }];
      const ws = XLSX.utils.json_to_sheet(safeRows);

      const keys = Object.keys(safeRows[0]);
      ws["!cols"] = keys.map((k) => {
        const maxLen = Math.max(
          k.length,
          ...safeRows.map((r) => String(r[k] ?? "").length),
        );
        return { wch: Math.min(Math.max(maxLen + 5, 14), 40) };
      });
      ws["!views"] = [{ RTL: true }];

      XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
    });

    XLSX.writeFile(wb, `${fileBaseName}_${getTodayFileStamp()}.xlsx`);
    playNotificationSound("success");
    showToast("تم تصدير ملف الإكسل (.xlsx) بنجاح!", "success");
    return;
  }

  const firstSheet = sheetsList[0];
  const headers = Object.keys(firstSheet.rows[0]);
  const csvLines = [
    headers.join(","),
    ...firstSheet.rows.map((row) =>
      headers
        .map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`)
        .join(","),
    ),
  ];

  const blob = new Blob(["\uFEFF" + csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileBaseName}_${getTodayFileStamp()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("تم تصدير الملف بصيغة CSV بنجاح.", "success");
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
  downloadExcelSheets(
    [
      { sheetName: "الطلبات", rows: buildOrdersExcelRows() },
      { sheetName: "الدفعات والسحوبات", rows: buildPaymentsExcelRows() },
      { sheetName: "حسابات الطلاب", rows: buildStudentsExcelRows() },
    ],
    "SVU_Full_Report",
  );
}
