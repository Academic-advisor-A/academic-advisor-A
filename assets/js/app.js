/* =========================================================
   منصة المرشد الأكاديمي (SVU) - منطق واجهة الطلاب (app.js)
   ========================================================= */

document.addEventListener("DOMContentLoaded", async () => {
  // انتظار جاهزية الاتصال بقاعدة بيانات Firebase قبل تشغيل الصفحة
  if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready) {
    await SVU_CLOUD.ready;
  }

  // 1. تحديث أزرار الحساب في الهيدر بكل الصفحات
  renderNavbarAuth();

  // 2. تشغيل الصفحة الحالية حسب العناصر الموجودة فيها
  if (document.getElementById("studentLoginForm")) {
    initAuthPage();
  }
  if (document.getElementById("orderRequestForm")) {
    initOrderRequestPage();
  }
  if (document.getElementById("dashboardMainContent")) {
    initStudentDashboardPage();
  }
});

/* ---------------------------------------------------------
0. تحديث شريط التنقل (زر تسجيل الدخول / قائمة اسم الطالب)
   --------------------------------------------------------- */
function renderNavbarAuth() {
  const navArea = document.getElementById("navAuthArea");
  if (!navArea) return;

  const student = SVU_AUTH.getCurrentStudent();

  if (!student) {
    navArea.innerHTML = `
      <a href="auth.html" class="btn btn-outline-light px-3">
        <i class="bi bi-person-circle me-1"></i> دخول / حساب جديد
      </a>
      <a href="order-request.html" class="btn btn-accent px-4">
        <i class="bi bi-send-check me-1"></i> اطلب خدمتك الآن
      </a>
    `;
  } else {
    const firstName = student.fullName.split(" ")[0] || student.fullName;
    navArea.innerHTML = `
      <div class="dropdown">
        <button class="btn btn-outline-light dropdown-toggle d-flex align-items-center gap-2 px-3" type="button" data-bs-toggle="dropdown">
          <i class="bi bi-person-check-fill text-warning"></i>
          <span>${escapeHtml(firstName)}</span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end shadow border-0 rounded-3 mt-2">
          <li class="px-3 py-2 border-bottom">
            <div class="fw-bold small text-dark">${escapeHtml(student.fullName)}</div>
            <div class="text-muted" style="font-size: 0.78rem;">الرقم الجامعي: ${escapeHtml(student.studentId)}</div>
          </li>
          <li>
            <a class="dropdown-item py-2 small" href="student-dashboard.html">
              <i class="bi bi-list-check text-primary me-1"></i> متابعة طلباتي
            </a>
          </li>
          <li>
            <a class="dropdown-item py-2 small" href="order-request.html">
              <i class="bi bi-plus-circle text-success me-1"></i> تقديم طلب جديد
            </a>
          </li>
          <li><hr class="dropdown-divider my-1" /></li>
          <li>
            <button type="button" id="navLogoutBtn" class="dropdown-item py-2 small text-danger fw-semibold">
              <i class="bi bi-box-arrow-right me-1"></i> تسجيل الخروج
            </button>
          </li>
        </ul>
      </div>
      <a href="order-request.html" class="btn btn-accent px-4">
        <i class="bi bi-send-check me-1"></i> اطلب خدمتك الآن
      </a>
    `;

    const logoutBtn = document.getElementById("navLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        SVU_AUTH.logout();
        showToast("تم تسجيل الخروج بنجاح.", "info");
        setTimeout(() => {
          window.location.href = "index.html";
        }, 500);
      });
    }
  }
}

/* ---------------------------------------------------------
1. منطق صفحة تسجيل الدخول وحساب جديد (auth.html)
   --------------------------------------------------------- */
function initAuthPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const redirectTarget = urlParams.get("redirect") || "student-dashboard.html";
  const initialTab = urlParams.get("tab");

  // إذا كان الطالب مسجلاً دخوله أصلاً، يتم تحويله مباشرة
  if (SVU_AUTH.getCurrentStudent()) {
    window.location.href = redirectTarget;
    return;
  }

  // إظهار رسالة تنبيه إذا جاء محولاً من صفحة الطلب أو لوحة المتابعة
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

  // التبديل التلقائي لتبويب إنشاء الحساب إذا طُلب في الرابط
  if (initialTab === "register") {
    const regTabBtn = document.getElementById("register-tab");
    if (regTabBtn) new bootstrap.Tab(regTabBtn).show();
  }

  // تعبئة قائمة الفروع الدراسية في نموذج التسجيل
  const regProgramSelect = document.getElementById("regProgram");
  if (regProgramSelect) {
    Object.entries(SVU_PROGRAMS).forEach(([key, prog]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = prog.name;
      regProgramSelect.appendChild(opt);
    });
  }

  // أزرار إظهار / إخفاء كلمة المرور
  document.querySelectorAll(".toggle-pass-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.innerHTML = isHidden
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
    });
  });

  // أزرار التعبئة السريعة إن كانت ما زالت موجودة في HTML
  document.querySelectorAll(".fill-demo-login").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("loginIdentifier").value = btn.dataset.id;
      document.getElementById("loginPassword").value = btn.dataset.pass;
    });
  });

  // معالجة تسجيل الدخول
  const loginForm = document.getElementById("studentLoginForm");
  const loginErrorBox = document.getElementById("loginErrorBox");

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    loginErrorBox.classList.add("d-none");

    const identifier = document.getElementById("loginIdentifier").value;
    const password = document.getElementById("loginPassword").value;

    const res = SVU_AUTH.login(identifier, password);
    if (!res.ok) {
      loginErrorBox.textContent = res.error;
      loginErrorBox.classList.remove("d-none");
      playNotificationSound("error");
      return;
    }

    playNotificationSound("success");
    showToast(`أهلاً بعودتك، ${res.student.fullName}!`, "success");
    setTimeout(() => {
      window.location.href = redirectTarget;
    }, 600);
  });

  // معالجة إنشاء حساب جديد (مع انتظار الحفظ في Firestore)
  const registerForm = document.getElementById("studentRegisterForm");
  const registerErrorBox = document.getElementById("registerErrorBox");

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    registerErrorBox.classList.add("d-none");

    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;

    if (password !== confirmPassword) {
      registerErrorBox.textContent = "كلمتا المرور غير متطابقتين، يرجى التأكد.";
      registerErrorBox.classList.remove("d-none");
      playNotificationSound("error");
      return;
    }

    const submitBtn = registerForm.querySelector('button[type="submit"]');
    const originalHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span> جاري إنشاء الحساب...';
    }

    try {
      const res = await SVU_AUTH.register({
        fullName: document.getElementById("regFullName").value,
        studentId: document.getElementById("regStudentId").value,
        phone: document.getElementById("regPhone").value,
        program: document.getElementById("regProgram").value,
        password,
      });

      if (!res.ok) {
        registerErrorBox.textContent = res.error;
        registerErrorBox.classList.remove("d-none");
        playNotificationSound("error");
        return;
      }

      playNotificationSound("success");
      showToast(
        `تم إنشاء حسابك بنجاح، أهلاً بك ${res.student.fullName}!`,
        "success",
      );
      setTimeout(() => {
        window.location.href = redirectTarget;
      }, 700);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    }
  });
}

/* ---------------------------------------------------------
2. منطق صفحة تقديم الطلب وحاسبة السعر (order-request.html)
   --------------------------------------------------------- */
function initOrderRequestPage() {
  const authGuard = document.getElementById("orderAuthGuard");
  const mainContent = document.getElementById("orderMainContent");
  const currentStudent = SVU_AUTH.getCurrentStudent();

  // قفل الحماية: إذا لم يسجل الطالب دخوله نُظهر شاشة القفل فقط
  if (!currentStudent) {
    authGuard.classList.remove("d-none");
    mainContent.classList.add("d-none");

    const currentPath = encodeURIComponent(
      "order-request.html" + window.location.search,
    );
    const loginLink = document.getElementById("guardLoginLink");
    const registerLink = document.getElementById("guardRegisterLink");
    if (loginLink) loginLink.href = `auth.html?redirect=${currentPath}`;
    if (registerLink)
      registerLink.href = `auth.html?tab=register&redirect=${currentPath}`;
    return;
  }

  // الطالب مسجل دخوله -> إظهار النموذج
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

  // عناصر حاسبة السعر
  const calcBasePrice = document.getElementById("calcBasePrice");
  const calcUrgentRow = document.getElementById("calcUrgentRow");
  const calcUrgentFee = document.getElementById("calcUrgentFee");
  const calcDiscountRow = document.getElementById("calcDiscountRow");
  const calcOfferLabel = document.getElementById("calcOfferLabel");
  const calcDiscountAmount = document.getElementById("calcDiscountAmount");
  const calcFinalPrice = document.getElementById("calcFinalPrice");
  const calcOfferBadge = document.getElementById("calcOfferBadge");

  let uploadedReceiptBase64 = "";

  // 1. تعبئة القوائم المنسدلة
  Object.entries(SVU_PROGRAMS).forEach(([key, prog]) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = prog.name;
    programSelect.appendChild(opt);
  });

  Object.entries(SVU_SERVICES).forEach(([key, srv]) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = `${srv.name} (${formatPrice(srv.basePrice)})`;
    serviceSelect.appendChild(opt);
  });

  Object.entries(SVU_PAYMENT_METHODS).forEach(([key, pm]) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = pm.name;
    paymentMethodSelect.appendChild(opt);
  });

  // 2. دالة تعبئة بيانات الطالب تلقائياً من حسابه
  const fillStudentInfo = () => {
    document.getElementById("bannerStudentName").textContent =
      currentStudent.fullName;
    document.getElementById("bannerStudentId").textContent =
      currentStudent.studentId;
    document.getElementById("studentName").value = currentStudent.fullName;
    document.getElementById("studentId").value = currentStudent.studentId;
    document.getElementById("studentPhone").value = currentStudent.phone;
    if (currentStudent.program && SVU_PROGRAMS[currentStudent.program]) {
      programSelect.value = currentStudent.program;
    }
  };
  fillStudentInfo();

  // 3. منع اختيار تاريخ تسليم في الماضي
  const todayStr = new Date().toISOString().split("T")[0];
  deadlineInput.setAttribute("min", todayStr);

  // 4. التقاط الخدمة القادمة من رابط الصفحة الرئيسية (?service=...)
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedService = urlParams.get("service");
  if (preselectedService && SVU_SERVICES[preselectedService]) {
    serviceSelect.value = preselectedService;
  }

  // 5. تحديث حاسبة السعر الفورية
  const updateCalculator = () => {
    const result = calculateOrderPrice(
      programSelect.value,
      serviceSelect.value,
      deadlineInput.value,
    );

    calcBasePrice.textContent = formatPrice(result.basePrice);
    calcFinalPrice.textContent = formatPrice(result.finalPrice);

    if (result.isUrgent && result.urgentFee > 0) {
      calcUrgentRow.classList.remove("d-none");
      calcUrgentFee.textContent = `+ ${formatPrice(result.urgentFee)}`;
      deadlineAlert.innerHTML = `<span class="text-danger fw-semibold"><i class="bi bi-alarm-fill"></i> موعد تسليم مستعجل (أقل من 3 أيام) - تم إضافة أولوية تنفيذ.</span>`;
    } else {
      calcUrgentRow.classList.add("d-none");
      if (deadlineInput.value) {
        const days = getDaysRemaining(deadlineInput.value);
        deadlineAlert.innerHTML = `<span class="text-success"><i class="bi bi-calendar-check"></i> متبقي ${days} يوم على التسليم.</span>`;
      } else {
        deadlineAlert.textContent = "";
      }
    }

    if (result.discount > 0 && result.basePrice > 0) {
      calcDiscountRow.classList.remove("d-none");
      calcOfferLabel.innerHTML = `<i class="bi bi-stars"></i> عرض خاص:`;
      calcDiscountAmount.textContent = `- ${formatPrice(result.discount)}`;
      calcOfferBadge.classList.remove("d-none");
      calcOfferBadge.innerHTML = `<i class="bi bi-patch-check-fill me-1"></i> ${result.offerNote}`;
    } else {
      calcDiscountRow.classList.add("d-none");
      calcOfferBadge.classList.add("d-none");
    }

    return result;
  };

  programSelect.addEventListener("change", updateCalculator);
  serviceSelect.addEventListener("change", updateCalculator);
  deadlineInput.addEventListener("change", updateCalculator);

  // 6. عرض بيانات شام كاش (الرمز والباركود) أو تعليمات الهرم/الفؤاد
  const renderPaymentDetails = () => {
    const selectedMethod = paymentMethodSelect.value;
    const settings = SVU_PAYMENT_SETTINGS.get();

    if (selectedMethod === "chamcash") {
      chamCashCard.classList.remove("d-none");
      paymentHintBox.classList.add("d-none");

      document.getElementById("chamAccountNameDisplay").textContent =
        settings.chamCashAccountName || "المرشد الأكاديمي A+";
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
      paymentHintBox.innerHTML = `
        <i class="bi bi-wallet2 me-1"></i> <strong>${pm.name}:</strong> ${pm.details}
        <div class="mt-1 fw-semibold text-dark">${escapeHtml(settings.transferRecipientInfo)}</div>
      `;
    } else {
      chamCashCard.classList.add("d-none");
      paymentHintBox.classList.add("d-none");
    }
  };

  paymentMethodSelect.addEventListener("change", renderPaymentDetails);
  window.addEventListener("svu:settings-updated", renderPaymentDetails);

  // زر نسخ رمز شام كاش
  const copyChamBtn = document.getElementById("copyChamCodeBtn");
  if (copyChamBtn) {
    copyChamBtn.addEventListener("click", () => {
      const codeInput = document.getElementById("chamCodeDisplay");
      if (!codeInput || !codeInput.value) return;

      navigator.clipboard
        .writeText(codeInput.value)
        .then(() => {
          showToast("تم نسخ رمز حساب شام كاش بنجاح!", "success");
        })
        .catch(() => {
          codeInput.select();
          document.execCommand("copy");
          showToast("تم نسخ رمز حساب شام كاش بنجاح!", "success");
        });
    });
  }

  // 7. ضغط ومعاينة صورة إشعار الدفع
  receiptInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) {
      uploadedReceiptBase64 = "";
      receiptPreviewWrapper.classList.add("d-none");
      return;
    }

    compressImageToDataURL(file, 650, 0.72)
      .then((dataUrl) => {
        uploadedReceiptBase64 = dataUrl;
        receiptPreviewImg.src = dataUrl;
        receiptPreviewWrapper.classList.remove("d-none");
      })
      .catch(() => {
        showToast(
          "تعذر قراءة صورة الإشعار، يرجى اختيار صورة صالحة.",
          "warning",
        );
      });
  });

  updateCalculator();

  // 8. إرسال الطلب وربطه بحساب الطالب (مع انتظار الحفظ في Firestore)
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const policyCheck = document.getElementById("policyAgreeCheck");
    if (policyCheck && !policyCheck.checked) {
      showToast(
        "يرجى الموافقة على سياسة الدفع والإلغاء قبل تثبيت الطلب.",
        "warning",
      );
      playNotificationSound("error");
      policyCheck.focus();
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span> جاري تثبيت الطلب...';
    }

    try {
      const priceResult = updateCalculator();
      const taskFileEl = document.getElementById("taskFile");
      const taskFileName = taskFileEl.files[0]
        ? taskFileEl.files[0].name
        : "لم يُرفق ملف (سيُرسل عبر واتساب)";

      const orderPayload = {
        studentAccountId: currentStudent.id,
        studentName: currentStudent.fullName,
        studentId: currentStudent.studentId,
        phone: document.getElementById("studentPhone").value.trim(),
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

      playNotificationSound("success");
      showToast(`تم تسجيل طلبك بنجاح برقم ${createdOrder.id}`, "success");

      const progName =
        SVU_PROGRAMS[createdOrder.program]?.name || createdOrder.program;
      const srvName =
        SVU_SERVICES[createdOrder.service]?.name || createdOrder.service;
      const payName =
        SVU_PAYMENT_METHODS[createdOrder.paymentMethod]?.name ||
        createdOrder.paymentMethod;

      const waMessage = [
        `مرحباً منصة المرشد الأكاديمي A+، أرغب بتأكيد طلبي الجديد:`,
        `• رقم الطلب: ${createdOrder.id}`,
        `• اسم الطالب: ${createdOrder.studentName} (${createdOrder.studentId})`,
        `• الفرع: ${progName}`,
        `• الخدمة: ${srvName}`,
        `• المادة: ${createdOrder.courseCode}`,
        `• تاريخ التسليم المطلوب: ${createdOrder.deadline}`,
        `• التكلفة التقديرية: ${formatPrice(createdOrder.price)}`,
        `• طريقة الدفع: ${payName}`,
        `• رقم الإشعار: ${createdOrder.paymentRef}`,
      ].join("\n");

      const waLink = `https://wa.me/${SVU_CONFIG.whatsappNumber}?text=${encodeURIComponent(waMessage)}`;

      document.getElementById("modalOrderId").textContent = createdOrder.id;
      document.getElementById("modalWhatsappConfirmBtn").href = waLink;
      document.getElementById("modalTrackBtn").href = `student-dashboard.html`;

      const successModal = new bootstrap.Modal(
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
3. منطق لوحة متابعة طلبات الطالب (student-dashboard.html)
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

  const progName =
    SVU_PROGRAMS[currentStudent.program]?.name || currentStudent.program;
  document.getElementById("dashStudentName").textContent =
    `أهلاً بك، ${currentStudent.fullName}`;
  document.getElementById("dashStudentMeta").textContent =
    `الرقم الجامعي: ${currentStudent.studentId} • ${progName}`;

  const container = document.getElementById("studentOrdersContainer");
  const filterInput = document.getElementById("dashFilterInput");

  // عناصر نافذة إلغاء الطلب
  const cancelModalEl = document.getElementById("cancelOrderModal");
  const cancelModal = cancelModalEl ? new bootstrap.Modal(cancelModalEl) : null;
  const confirmCancelBtn = document.getElementById("confirmCancelOrderBtn");
  let pendingCancelOrderId = null;

  const renderMyOrders = () => {
    const allMyOrders = SVU_DB.getOrdersByStudent(currentStudent);

    // تحديث الإحصائيات السريعة للطالب
    document.getElementById("statMyTotal").textContent = allMyOrders.length;
    document.getElementById("statMyPending").textContent = allMyOrders.filter(
      (o) => o.status === "pending" || o.status === "paid",
    ).length;
    document.getElementById("statMyProgress").textContent = allMyOrders.filter(
      (o) => o.status === "progress",
    ).length;
    document.getElementById("statMyDone").textContent = allMyOrders.filter(
      (o) => o.status === "done",
    ).length;

    const query = String(filterInput.value || "")
      .trim()
      .toLowerCase();
    const filtered = query
      ? allMyOrders.filter(
          (o) =>
            o.id.toLowerCase().includes(query) ||
            String(o.courseCode || "")
              .toLowerCase()
              .includes(query),
        )
      : allMyOrders;

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="col-12">
          <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
            <i class="bi bi-inbox display-4 text-primary opacity-50 mb-3"></i>
            <h5 class="fw-bold mb-2">${query ? "لا توجد طلبات مطابقة للفلتر" : "لا توجد طلبات مسجلة في حسابك بعد"}</h5>
            <p class="text-muted small mb-4">
              ${query ? "جرّب مسح خانة البحث لعرض جميع طلباتك." : "ابدأ الآن بتقديم أول طلب خدمة أكاديمية وسيظهر هنا فوراً لمتابعته."}
            </p>
            <div>
              <a href="order-request.html" class="btn btn-accent px-4">
                <i class="bi bi-send-check me-1"></i> تقديم طلب جديد
              </a>
            </div>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((order) => buildStudentOrderCard(order))
      .join("");

    // ربط أزرار تحميل الحل
    container.querySelectorAll(".btn-download-solution").forEach((btn) => {
      btn.addEventListener("click", () => {
        handleSolutionDownload(
          btn.dataset.filename || "Solution.pdf",
          btn.dataset.link || "",
          btn.dataset.orderid,
        );
      });
    });

    // ربط أزرار إلغاء الطلب (متاحة فقط قبل "قيد الإنجاز")
    container.querySelectorAll(".btn-cancel-order").forEach((btn) => {
      btn.addEventListener("click", () => {
        pendingCancelOrderId = btn.dataset.orderid;
        document.getElementById("cancelModalOrderId").textContent =
          pendingCancelOrderId;
        document.getElementById("cancelReasonInput").value = "";
        if (cancelModal) cancelModal.show();
      });
    });
  };

  // تنفيذ الإلغاء بعد التأكيد مع فحص فوري للحالة
  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener("click", () => {
      if (!pendingCancelOrderId) return;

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
      SVU_DB.updateOrder(pendingCancelOrderId, {
        status: "cancelled",
        cancelReason: reason || "إلغاء بناءً على رغبة الطالب قبل بدء العمل",
        cancelledAt: new Date().toISOString(),
      });

      if (cancelModal) cancelModal.hide();
      pendingCancelOrderId = null;
      playNotificationSound("status");
      showToast("تم إلغاء الطلب وتسجيله في سجل الإدارة.", "warning");
      renderMyOrders();
    });
  }

  filterInput.addEventListener("input", renderMyOrders);
  renderMyOrders();

  // استماع لحظي من Firebase لتحديثات الأدمن + صوت التنبيه
  window.addEventListener("svu:orders-updated", (e) => {
    renderMyOrders();
    if (!e.detail?.isLocal) {
      playNotificationSound("status");
      showToast("تم تحديث حالة أحد طلباتك للتو من قبل المشرف!", "info");
    }
  });

  // في حال تم تجميد الحساب من قبل الأدمن أثناء فتح الصفحة
  window.addEventListener("svu:students-updated", () => {
    if (!SVU_AUTH.getCurrentStudent()) {
      showToast("تم إيقاف الجلسة أو تجميد الحساب من قبل الإدارة.", "warning");
      setTimeout(() => {
        window.location.href = "auth.html";
      }, 1000);
    }
  });
}

function buildStudentOrderCard(order) {
  const statusInfo = SVU_STATUSES[order.status] || SVU_STATUSES.pending;
  const currentStep = statusInfo.step;
  const isCancelled = order.status === "cancelled";
  const canCancel = order.status === "pending" || order.status === "paid";
  const isReady = order.status === "done";

  const progName = SVU_PROGRAMS[order.program]?.name || order.program;
  const srvName = SVU_SERVICES[order.service]?.name || order.service;
  const payName =
    SVU_PAYMENT_METHODS[order.paymentMethod]?.name || order.paymentMethod;
  const daysLeft = getDaysRemaining(order.deadline);

  let deadlineBadge = `<span class="badge bg-light text-dark border"><i class="bi bi-calendar3 me-1"></i> ${formatArabicDate(order.deadline)}</span>`;
  if (!isReady && !isCancelled) {
    if (daysLeft < 0) {
      deadlineBadge += ` <span class="badge bg-danger">تجاوز الموعد</span>`;
    } else if (daysLeft <= 3) {
      deadlineBadge += ` <span class="badge bg-danger bg-opacity-75">عاجل (${daysLeft} يوم)</span>`;
    }
  }

  let progressSectionHtml = "";
  if (isCancelled) {
    progressSectionHtml = `
      <div class="alert alert-danger border-0 rounded-3 mb-4 small d-flex align-items-center gap-2">
        <i class="bi bi-x-octagon-fill fs-5"></i>
        <div>
          <strong>تم إلغاء هذا الطلب.</strong>
          ${order.cancelReason ? `<span class="d-block text-muted">السبب: ${escapeHtml(order.cancelReason)}</span>` : ""}
        </div>
      </div>
    `;
  } else {
    const steps = [
      { key: "pending", label: "قيد المراجعة", step: 1 },
      { key: "paid", label: "تم الدفع", step: 2 },
      { key: "progress", label: "قيد الإنجاز", step: 3 },
      { key: "done", label: "جاهز", step: 4 },
    ];
    const progressPercent = ((currentStep - 1) / 3) * 100;

    const stepsHtml = steps
      .map((s) => {
        const isDone = currentStep >= s.step;
        const isCurrent = currentStep === s.step;
        const circleClass = isDone
          ? "bg-primary text-white border-primary"
          : "bg-white text-muted border";
        const textClass = isCurrent
          ? "fw-bold text-primary"
          : isDone
            ? "fw-semibold text-dark"
            : "text-muted";

        return `
          <div class="text-center" style="z-index: 2; width: 25%;">
            <div class="mx-auto rounded-circle border d-flex align-items-center justify-content-center mb-1 ${circleClass}"
                 style="width: 34px; height: 34px; font-size: 0.85rem;">
              ${isDone ? '<i class="bi bi-check-lg"></i>' : s.step}
            </div>
            <div class="small ${textClass}" style="font-size: 0.78rem;">${s.label}</div>
          </div>
        `;
      })
      .join("");

    progressSectionHtml = `
      <div class="position-relative mb-4 pt-2 pb-1">
        <div class="progress position-absolute start-0 end-0" style="height: 4px; top: 24px; z-index: 1; margin: 0 12%;">
          <div class="progress-bar bg-primary" role="progressbar" style="width: ${progressPercent}%;"></div>
        </div>
        <div class="d-flex justify-content-between position-relative">
          ${stepsHtml}
        </div>
      </div>
    `;
  }

  const waFollowText = encodeURIComponent(
    isCancelled
      ? `مرحباً المرشد الأكاديمي A+، قمت بإلغاء الطلب رقم ${order.id} وأرغب بالمتابعة بخصوص الحوالة.`
      : `مرحباً المرشد الأكاديمي A+، أستفسر عن حالة طلبي رقم ${order.id} لمادة ${order.courseCode}.`,
  );

  let actionButtonsHtml = "";
  if (isReady) {
    actionButtonsHtml = `
      <button type="button" class="btn btn-success fw-bold px-4 btn-download-solution"
        data-orderid="${escapeHtml(order.id)}"
        data-filename="${escapeHtml(order.solutionFileName || order.id + "_Solution.pdf")}"
        data-link="${escapeHtml(order.solutionLink || "")}">
        <i class="bi bi-cloud-arrow-down-fill me-1"></i> تحميل الحل النهائي (${escapeHtml(order.solutionFileName || "ملف الحل")})
      </button>
    `;
  } else if (isCancelled) {
    actionButtonsHtml = `
      <span class="text-muted small"><i class="bi bi-slash-circle me-1"></i> الطلب متوقف وملغي.</span>
    `;
  } else if (canCancel) {
    actionButtonsHtml = `
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-light text-muted border px-3" disabled>
          <i class="bi bi-lock-fill me-1"></i> التحميل يتفعّل فور جهوزية الحل
        </button>
        <button type="button" class="btn btn-outline-danger fw-semibold btn-cancel-order" data-orderid="${escapeHtml(order.id)}">
          <i class="bi bi-x-circle me-1"></i> إلغاء الطلب
        </button>
      </div>
    `;
  } else {
    actionButtonsHtml = `
      <div class="d-flex flex-wrap align-items-center gap-2">
        <button type="button" class="btn btn-light text-muted border px-3" disabled>
          <i class="bi bi-gear-wide-connected me-1"></i> جاري العمل على طلبك
        </button>
        <span class="small text-muted">
          <i class="bi bi-shield-check text-primary me-1"></i> بدأ العمل الفعلي (لا يمكن الإلغاء أو استرداد المبلغ)
        </span>
      </div>
    `;
  }

  return `
    <div class="col-12">
      <div class="card border-0 shadow-sm rounded-4 overflow-hidden bg-white ${isCancelled ? "opacity-75" : ""}">
        <div class="card-header bg-white border-bottom py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div class="d-flex align-items-center gap-2">
            <span class="badge ${isCancelled ? "bg-danger" : "bg-primary"} fs-6 px-3 py-2">${escapeHtml(order.id)}</span>
            <div>
              <h5 class="fw-bold mb-0">${escapeHtml(order.courseCode)}</h5>
              <small class="text-muted">${escapeHtml(srvName)} • ${escapeHtml(progName)}</small>
            </div>
          </div>
          <span class="badge ${statusInfo.badgeClass} fs-6 px-3 py-2 rounded-pill">
            <i class="bi ${statusInfo.icon} me-1"></i> ${statusInfo.label}
          </span>
        </div>

        <div class="card-body p-4">
          ${progressSectionHtml}

          <div class="row g-3 bg-light rounded-3 p-3 mb-4 small">
            <div class="col-sm-6 col-md-3">
              <span class="text-muted d-block">تاريخ التسليم المطلوب</span>
              <div class="mt-1">${deadlineBadge}</div>
            </div>
            <div class="col-sm-6 col-md-3">
              <span class="text-muted d-block">التكلفة المقدرة</span>
              <strong class="text-primary fs-6">${formatPrice(order.price)}</strong>
            </div>
            <div class="col-sm-6 col-md-3">
              <span class="text-muted d-block">طريقة الدفع / الإشعار</span>
              <strong>${escapeHtml(payName)}</strong>
              <span class="d-block text-muted">${escapeHtml(order.paymentRef || "-")}</span>
            </div>
            <div class="col-sm-6 col-md-3">
              <span class="text-muted d-block">ملف الوظيفة المرفق</span>
              <strong class="text-truncate d-block">${escapeHtml(order.taskFileName || "-")}</strong>
            </div>
          </div>

          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            ${actionButtonsHtml}
            <a href="https://wa.me/${SVU_CONFIG.whatsappNumber}?text=${waFollowText}" target="_blank" class="btn btn-outline-success fw-semibold">
              <i class="bi bi-whatsapp me-1"></i> ${isCancelled ? "متابعة الحوالة عبر واتساب" : "استفسار عبر واتساب"}
            </a>
          </div>
        </div>
      </div>
    </div>
  `;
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
    showToast(`جاري تحميل الحل النهائي للطلب ${orderId}...`, "success");
    return;
  }

  const sampleText = `منصة المرشد الأكاديمي A+ (SVU)\nرقم الطلب: ${orderId}\nاسم الملف: ${fileName}\n\nهذه نسخة معاينة لملف الحل النهائي. عند رفع المشرف لملف فعلي أو رابط Google Drive من لوحة الأدمن، سيُحمّل الملف الحقيقي هنا مباشرة.`;
  const blob = new Blob([sampleText], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.replace(/\.[^/.]+$/, "") + "_Preview.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`تم تنزيل ملف الحل (${fileName}) بنجاح`, "success");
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

function compressImageToDataURL(file, maxWidth = 650, quality = 0.72) {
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
