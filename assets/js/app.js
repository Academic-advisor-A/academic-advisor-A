/* =========================================================
   منصة المرشد الأكاديمي (SVU) - منطق واجهة الطلاب (app.js)
   ========================================================= */

document.addEventListener("DOMContentLoaded", async function () {
  if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready) {
    await SVU_CLOUD.ready;
  }

  // 1. تحديث اسم المنصة وروابط الواتساب وبطاقات الصفحة الرئيسية والأسئلة الشائعة تلقائياً
  renderDynamicSiteBranding();
  renderHomeServicesAndOffer();
  renderHomeFaqs();

  // 2. تحديث أزرار الحساب في الهيدر + الوضع الليلي + زر المشاركة
  renderNavbarAuth();
  initDarkMode();
  initShareButton();

  // 3. تشغيل الصفحة الحالية حسب العناصر الموجودة فيها
  if (document.getElementById("studentLoginForm")) {
    initAuthPage();
  }
  if (document.getElementById("orderRequestForm")) {
    initOrderRequestPage();
  }
  if (document.getElementById("dashboardMainContent")) {
    initStudentDashboardPage();
  }

  // الاستماع اللحظي لأي تعديل في الكتالوج أو الأسئلة الشائعة أو إعدادات الموقع من لوحة الأدمن
  window.addEventListener("svu:catalog-updated", function () {
    renderDynamicSiteBranding();
    renderHomeServicesAndOffer();
    renderHomeFaqs();
  });
});

/* ---------------------------------------------------------
0. تحديث الهوية والروابط وبطاقات الصفحة الرئيسية والأسئلة الشائعة من لوحة التحكم
   --------------------------------------------------------- */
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
  // 1. عنوان ووصف وبطاقات الخدمات في الصفحة الرئيسية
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
      grid.innerHTML = activeServices
        .map(function (entry) {
          const key = entry[0];
          const srv = entry[1];
          const icon = srv.icon || "bi-patch-check-fill";
          return (
            '<div class="col-md-6 col-lg-3">' +
            '<div class="card service-card p-4 h-100 d-flex flex-column">' +
            '<div class="icon-box"><i class="bi ' +
            escapeHtml(icon) +
            '"></i></div>' +
            '<h5 class="fw-bold mb-2">' +
            escapeHtml(srv.name) +
            "</h5>" +
            '<div class="mb-2"><span class="badge bg-primary bg-opacity-10 text-primary fw-bold px-2 py-1">' +
            formatPrice(srv.basePrice) +
            "</span></div>" +
            '<p class="text-muted small mb-4 flex-grow-1">' +
            escapeHtml(
              srv.description || "خدمة أكاديمية متكاملة بإشراف مختصين.",
            ) +
            "</p>" +
            '<a href="order-request.html?service=' +
            encodeURIComponent(key) +
            '" class="btn btn-outline-primary mt-auto w-100 fw-semibold">اطلب الخدمة</a>' +
            "</div></div>"
          );
        })
        .join("");
    }
  }

  // 2. بانر العروض في الصفحة الرئيسية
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
    const isFirst = idx === 0;
    return (
      '<div class="accordion-item border-0 shadow-sm rounded-3 mb-3 overflow-hidden">' +
      '<h2 class="accordion-header" id="' +
      headingId +
      '">' +
      '<button class="accordion-button fw-bold ' +
      (isFirst ? "" : "collapsed") +
      '" type="button" data-bs-toggle="collapse" data-bs-target="#' +
      collapseId +
      '" aria-expanded="' +
      (isFirst ? "true" : "false") +
      '" aria-controls="' +
      collapseId +
      '">' +
      escapeHtml(item.question) +
      "</button></h2>" +
      '<div id="' +
      collapseId +
      '" class="accordion-collapse collapse ' +
      (isFirst ? "show" : "") +
      '" aria-labelledby="' +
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
1. تحديث شريط التنقل (زر تسجيل الدخول / قائمة اسم الطالب)
   --------------------------------------------------------- */
function renderNavbarAuth() {
  const navArea = document.getElementById("navAuthArea");
  if (!navArea) return;

  const student = SVU_AUTH.getCurrentStudent();

  if (!student) {
    navArea.innerHTML =
      '<a href="auth.html" class="btn btn-outline-light px-3">' +
      '<i class="bi bi-person-circle me-1"></i> دخول / حساب جديد</a>' +
      '<a href="order-request.html" class="btn btn-accent px-4">' +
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
      '<a href="order-request.html" class="btn btn-accent px-4">' +
      '<i class="bi bi-send-check me-1"></i> اطلب خدمتك الآن</a>';

    const editProfileNavBtn = document.getElementById("navEditProfileBtn");
    if (editProfileNavBtn) {
      editProfileNavBtn.addEventListener("click", openStudentProfileModal);
    }

    const logoutBtn = document.getElementById("navLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        SVU_AUTH.logout();
        showToast("تم تسجيل الخروج بنجاح.", "info");
        setTimeout(function () {
          window.location.href = "index.html";
        }, 500);
      });
    }
  }
}

/* ---------------------------------------------------------
2. منطق صفحة تسجيل الدخول وحساب جديد (auth.html)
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

  const loginForm = document.getElementById("studentLoginForm");
  const loginErrorBox = document.getElementById("loginErrorBox");

  loginForm.addEventListener("submit", function (e) {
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
    showToast("أهلاً بعودتك، " + res.student.fullName + "!", "success");
    setTimeout(function () {
      window.location.href = redirectTarget;
    }, 600);
  });

  const registerForm = document.getElementById("studentRegisterForm");
  const registerErrorBox = document.getElementById("registerErrorBox");

  registerForm.addEventListener("submit", async function (e) {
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
        password: password,
      });

      if (!res.ok) {
        registerErrorBox.textContent = res.error;
        registerErrorBox.classList.remove("d-none");
        playNotificationSound("error");
        return;
      }

      playNotificationSound("success");
      showToast(
        "تم إنشاء حسابك بنجاح، أهلاً بك " + res.student.fullName + "!",
        "success",
      );
      setTimeout(function () {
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
3. منطق صفحة تقديم الطلب وحاسبة السعر (order-request.html)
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

  const calcBasePrice = document.getElementById("calcBasePrice");
  const calcUrgentRow = document.getElementById("calcUrgentRow");
  const calcUrgentFee = document.getElementById("calcUrgentFee");
  const calcDiscountRow = document.getElementById("calcDiscountRow");
  const calcOfferLabel = document.getElementById("calcOfferLabel");
  const calcDiscountAmount = document.getElementById("calcDiscountAmount");
  const calcFinalPrice = document.getElementById("calcFinalPrice");
  const calcOfferBadge = document.getElementById("calcOfferBadge");

  let uploadedReceiptBase64 = "";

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

    return result;
  };

  programSelect.addEventListener("change", updateCalculator);
  serviceSelect.addEventListener("change", updateCalculator);
  deadlineInput.addEventListener("change", updateCalculator);

  window.addEventListener("svu:catalog-updated", function () {
    populateOrderDropdowns();
    updateCalculator();
  });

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
        '<div class="mt-1 fw-semibold text-dark">' +
        escapeHtml(settings.transferRecipientInfo) +
        "</div>";
    } else {
      chamCashCard.classList.add("d-none");
      paymentHintBox.classList.add("d-none");
    }
  };

  paymentMethodSelect.addEventListener("change", renderPaymentDetails);
  window.addEventListener("svu:settings-updated", renderPaymentDetails);

  const copyChamBtn = document.getElementById("copyChamCodeBtn");
  if (copyChamBtn) {
    copyChamBtn.addEventListener("click", function () {
      const codeInput = document.getElementById("chamCodeDisplay");
      if (!codeInput || !codeInput.value) return;

      navigator.clipboard
        .writeText(codeInput.value)
        .then(function () {
          showToast("تم نسخ رمز حساب شام كاش بنجاح!", "success");
        })
        .catch(function () {
          codeInput.select();
          document.execCommand("copy");
          showToast("تم نسخ رمز حساب شام كاش بنجاح!", "success");
        });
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

  updateCalculator();

  form.addEventListener("submit", async function (e) {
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
      showToast("تم تسجيل طلبك بنجاح برقم " + createdOrder.id, "success");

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

      document.getElementById("modalOrderId").textContent = createdOrder.id;
      document.getElementById("modalWhatsappConfirmBtn").href = waLink;
      document.getElementById("modalTrackBtn").href = "student-dashboard.html";

      // إضافة زر حفظ الإيصال كصورة داخل نافذة نجاح الطلب
      const trackBtn = document.getElementById("modalTrackBtn");
      if (trackBtn && trackBtn.parentElement) {
        let receiptBtn = document.getElementById("modalDownloadReceiptBtn");
        if (!receiptBtn) {
          receiptBtn = document.createElement("button");
          receiptBtn.type = "button";
          receiptBtn.id = "modalDownloadReceiptBtn";
          receiptBtn.className = "btn btn-outline-primary fw-bold";
          receiptBtn.innerHTML =
            '<i class="bi bi-receipt-cutoff me-1"></i> حفظ إيصال الطلب كصورة';
          trackBtn.parentElement.appendChild(receiptBtn);
        }
        receiptBtn.onclick = function () {
          downloadOrderReceiptImage(createdOrder);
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
4. منطق لوحة متابعة طلبات الطالب (student-dashboard.html)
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

  // طلب إذن الإشعارات من موبايل الطالب
  if ("Notification" in window && Notification.permission === "default") {
    try {
      Notification.requestPermission();
    } catch (err) {}
  }

  const progName = SVU_PROGRAMS[currentStudent.program]
    ? SVU_PROGRAMS[currentStudent.program].name
    : currentStudent.program;
  document.getElementById("dashStudentName").textContent =
    "أهلاً بك، " + currentStudent.fullName;
  document.getElementById("dashStudentMeta").textContent =
    "الرقم الجامعي: " + currentStudent.studentId + " • " + progName;

  // زر تعديل بيانات الطالب داخل لوحة المتابعة
  const metaEl = document.getElementById("dashStudentMeta");
  if (metaEl && !document.getElementById("dashEditProfileBtn")) {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.id = "dashEditProfileBtn";
    editBtn.className = "btn btn-sm btn-outline-primary mt-2 fw-semibold";
    editBtn.innerHTML = '<i class="bi bi-person-gear me-1"></i> تعديل بياناتي';
    editBtn.addEventListener("click", openStudentProfileModal);
    metaEl.insertAdjacentElement("afterend", editBtn);
  }

  const container = document.getElementById("studentOrdersContainer");
  const filterInput = document.getElementById("dashFilterInput");

  // حقن القائمة المنسدلة لاختيار معيار البحث بجانب خانة البحث
  let searchBySelect = document.getElementById("dashSearchBy");
  if (filterInput && !searchBySelect) {
    searchBySelect = document.createElement("select");
    searchBySelect.id = "dashSearchBy";
    searchBySelect.className = "form-select";
    searchBySelect.style.maxWidth = "155px";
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
      wrapper.className = "input-group";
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
      container.innerHTML =
        '<div class="col-12"><div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">' +
        '<i class="bi bi-inbox display-4 text-primary opacity-50 mb-3"></i>' +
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
        '<div><a href="order-request.html" class="btn btn-accent px-4"><i class="bi bi-send-check me-1"></i> تقديم طلب جديد</a></div>' +
        "</div></div>";
      return;
    }

    container.innerHTML = filtered
      .map(function (order) {
        return buildStudentOrderCard(order);
      })
      .join("");

    container
      .querySelectorAll(".btn-download-solution")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          handleSolutionDownload(
            btn.dataset.filename || "Solution.pdf",
            btn.dataset.link || "",
            btn.dataset.orderid,
          );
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
        if (cancelModal) cancelModal.show();
      });
    });

    // تفعيل اختيار نجوم التقييم
    container.querySelectorAll(".btn-star-pick").forEach(function (btn) {
      btn.addEventListener("click", function () {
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

  window.addEventListener("svu:orders-updated", function (e) {
    renderMyOrders();
    if (!e.detail || !e.detail.isLocal) {
      playNotificationSound("status");
      showToast("تم تحديث حالة أحد طلباتك للتو من قبل المشرف!", "info");

      // إظهار إشعار حقيقي في شريط إشعارات الموبايل
      if ("Notification" in window && Notification.permission === "granted") {
        const notifTitle =
          "تحديث على طلبك - " + (SVU_CONFIG.brandName || "المرشد الأكاديمي A+");
        const notifOptions = {
          body: "تم تحديث حالة أحد طلباتك الآن، اضغط للمتابعة.",
          icon: "assets/icon/icon-192.png",
          badge: "assets/icon/icon-192.png",
          vibrate: [200, 100, 200],
        };
        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.ready
            .then(function (reg) {
              reg.showNotification(notifTitle, notifOptions);
            })
            .catch(function () {
              try {
                new Notification(notifTitle, notifOptions);
              } catch (err) {}
            });
        } else {
          try {
            new Notification(notifTitle, notifOptions);
          } catch (err) {}
        }
      }
    }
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
    const pName = SVU_PROGRAMS[active.program]
      ? SVU_PROGRAMS[active.program].name
      : active.program;
    document.getElementById("dashStudentName").textContent =
      "أهلاً بك، " + active.fullName;
    document.getElementById("dashStudentMeta").textContent =
      "الرقم الجامعي: " + active.studentId + " • " + pName;
  });
}

function buildStudentOrderCard(order) {
  const statusInfo = SVU_STATUSES[order.status] || SVU_STATUSES.pending;
  const currentStep = statusInfo.step;
  const isCancelled = order.status === "cancelled";
  const canCancel = order.status === "pending" || order.status === "paid";
  const isReady = order.status === "done";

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

  let progressSectionHtml = "";
  if (isCancelled) {
    progressSectionHtml =
      '<div class="alert alert-danger border-0 rounded-3 mb-4 small d-flex align-items-center gap-2">' +
      '<i class="bi bi-x-octagon-fill fs-5"></i>' +
      "<div><strong>تم إلغاء هذا الطلب.</strong>" +
      (order.cancelReason
        ? '<span class="d-block text-muted">السبب: ' +
          escapeHtml(order.cancelReason) +
          "</span>"
        : "") +
      "</div></div>";
  } else {
    const steps = [
      { key: "pending", label: "قيد المراجعة", step: 1 },
      { key: "paid", label: "تم الدفع", step: 2 },
      { key: "progress", label: "قيد الإنجاز", step: 3 },
      { key: "done", label: "جاهز", step: 4 },
    ];
    const progressPercent = ((currentStep - 1) / 3) * 100;

    const stepsHtml = steps
      .map(function (s) {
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

        return (
          '<div class="text-center" style="z-index: 2; width: 25%;">' +
          '<div class="mx-auto rounded-circle border d-flex align-items-center justify-content-center mb-1 ' +
          circleClass +
          '" style="width: 34px; height: 34px; font-size: 0.85rem;">' +
          (isDone ? '<i class="bi bi-check-lg"></i>' : s.step) +
          "</div>" +
          '<div class="small ' +
          textClass +
          '" style="font-size: 0.78rem;">' +
          s.label +
          "</div></div>"
        );
      })
      .join("");

    progressSectionHtml =
      '<div class="position-relative mb-4 pt-2 pb-1">' +
      '<div class="progress position-absolute start-0 end-0" style="height: 4px; top: 24px; z-index: 1; margin: 0 12%;">' +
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
      '<button type="button" class="btn btn-success fw-bold px-4 btn-download-solution" ' +
      'data-orderid="' +
      escapeHtml(order.id) +
      '" data-filename="' +
      escapeHtml(order.solutionFileName || order.id + "_Solution.pdf") +
      '" data-link="' +
      escapeHtml(order.solutionLink || "") +
      '">' +
      '<i class="bi bi-cloud-arrow-down-fill me-1"></i> تحميل الحل النهائي (' +
      escapeHtml(order.solutionFileName || "ملف الحل") +
      ")</button>";
  } else if (isCancelled) {
    actionButtonsHtml =
      '<span class="text-muted small"><i class="bi bi-slash-circle me-1"></i> الطلب متوقف وملغي.</span>';
  } else if (canCancel) {
    actionButtonsHtml =
      '<div class="d-flex flex-wrap gap-2">' +
      '<button type="button" class="btn btn-light text-muted border px-3" disabled>' +
      '<i class="bi bi-lock-fill me-1"></i> التحميل يتفعّل فور جهوزية الحل</button>' +
      '<button type="button" class="btn btn-outline-danger fw-semibold btn-cancel-order" data-orderid="' +
      escapeHtml(order.id) +
      '"><i class="bi bi-x-circle me-1"></i> إلغاء الطلب</button></div>';
  } else {
    actionButtonsHtml =
      '<div class="d-flex flex-wrap align-items-center gap-2">' +
      '<button type="button" class="btn btn-light text-muted border px-3" disabled>' +
      '<i class="bi bi-gear-wide-connected me-1"></i> جاري العمل على طلبك</button>' +
      '<span class="small text-muted"><i class="bi bi-shield-check text-primary me-1"></i> بدأ العمل الفعلي (لا يمكن الإلغاء أو استرداد المبلغ)</span></div>';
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
        '<div class="mt-3 pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-2 small">' +
        '<div><span class="fw-bold text-dark me-2">تقييمك للخدمة:</span>' +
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
          '" style="font-size:1.3rem;">' +
          '<i class="bi bi-star text-warning"></i></button>';
      }
      ratingBoxHtml =
        '<div class="mt-3 pt-3 border-top rating-box" data-orderid="' +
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
    '<div class="col-12"><div class="card border-0 shadow-sm rounded-4 overflow-hidden bg-white ' +
    (isCancelled ? "opacity-75" : "") +
    '">' +
    '<div class="card-header bg-white border-bottom py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">' +
    '<div class="d-flex align-items-center gap-2">' +
    '<span class="badge ' +
    (isCancelled ? "bg-danger" : "bg-primary") +
    ' fs-6 px-3 py-2">' +
    escapeHtml(order.id) +
    "</span>" +
    '<div><h5 class="fw-bold mb-0">' +
    escapeHtml(order.courseCode) +
    '</h5><small class="text-muted">' +
    escapeHtml(srvName) +
    " • " +
    escapeHtml(progName) +
    "</small></div></div>" +
    '<span class="badge ' +
    statusInfo.badgeClass +
    ' fs-6 px-3 py-2 rounded-pill"><i class="bi ' +
    statusInfo.icon +
    ' me-1"></i> ' +
    statusInfo.label +
    "</span></div>" +
    '<div class="card-body p-4">' +
    progressSectionHtml +
    '<div class="row g-3 bg-light rounded-3 p-3 mb-4 small">' +
    '<div class="col-sm-6 col-md-3"><span class="text-muted d-block">تاريخ التسليم المطلوب</span><div class="mt-1">' +
    deadlineBadge +
    "</div></div>" +
    '<div class="col-sm-6 col-md-3"><span class="text-muted d-block">التكلفة المقدرة</span><strong class="text-primary fs-6">' +
    formatPrice(order.price) +
    "</strong></div>" +
    '<div class="col-sm-6 col-md-3"><span class="text-muted d-block">طريقة الدفع / الإشعار</span><strong>' +
    escapeHtml(payName) +
    '</strong><span class="d-block text-muted">' +
    escapeHtml(order.paymentRef || "-") +
    "</span></div>" +
    '<div class="col-sm-6 col-md-3"><span class="text-muted d-block">ملف الوظيفة المرفق</span><strong class="text-truncate d-block">' +
    escapeHtml(order.taskFileName || "-") +
    "</strong></div></div>" +
    '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
    actionButtonsHtml +
    '<div class="d-flex flex-wrap gap-2">' +
    '<button type="button" class="btn btn-outline-primary fw-semibold btn-download-receipt" data-orderid="' +
    escapeHtml(order.id) +
    '"><i class="bi bi-receipt-cutoff me-1"></i> إيصال الطلب</button>' +
    '<a href="https://wa.me/' +
    SVU_CONFIG.whatsappNumber +
    "?text=" +
    waFollowText +
    '" target="_blank" class="btn btn-outline-success fw-semibold">' +
    '<i class="bi bi-whatsapp me-1"></i> ' +
    (isCancelled ? "متابعة الحوالة عبر واتساب" : "استفسار عبر واتساب") +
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

  // خلفية بيضاء
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // الهيدر الكحلي
  ctx.fillStyle = "#0f2942";
  ctx.fillRect(0, 0, canvas.width, 165);

  // شريط ذهبي أسفل الهيدر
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

  // رقم الطلب والحالة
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

  // تفاصيل الطلب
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

  // مربع التكلفة الإجمالية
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

  // الفوتر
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
   نافذة تعديل بيانات الطالب (Profile Modal)
   --------------------------------------------------------- */
function openStudentProfileModal() {
  const student = SVU_AUTH.getCurrentStudent();
  if (!student) return;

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

      const btn = document.getElementById("saveProfileSubmitBtn");
      const oldHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-1"></span> جاري الحفظ...';

      try {
        const res = await SVU_AUTH.updateProfile(activeStudent.id, {
          fullName: document.getElementById("profFullName").value,
          phone: document.getElementById("profPhone").value,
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

        // تحديث الهيدر ولوحة الطالب وصفحة الطلب فوراً بالبيانات الجديدة
        renderNavbarAuth();
        initDarkMode();
        initShareButton();

        const updated = res.student;
        const pName = SVU_PROGRAMS[updated.program]
          ? SVU_PROGRAMS[updated.program].name
          : updated.program;

        const dashName = document.getElementById("dashStudentName");
        const dashMeta = document.getElementById("dashStudentMeta");
        if (dashName) dashName.textContent = "أهلاً بك، " + updated.fullName;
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
        playNotificationSound("success");
        showToast("تم تحديث بيانات حسابك بنجاح!", "success");
      } finally {
        btn.disabled = false;
        btn.innerHTML = oldHtml;
      }
    });
  }

  // تعبئة البيانات الحالية للطالب في كل مرة تُفتح فيها النافذة
  document.getElementById("profErrorBox").classList.add("d-none");
  document.getElementById("profStudentId").value = student.studentId || "";
  document.getElementById("profFullName").value = student.fullName || "";
  document.getElementById("profPhone").value = student.phone || "";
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

  // mode === "all"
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
   الوضع الليلي (Dark Mode) - زر تلقائي في الهيدر
   --------------------------------------------------------- */
function initDarkMode() {
  const THEME_KEY = "svu_dark_mode";
  const isDark = localStorage.getItem(THEME_KEY) === "1";

  if (isDark) {
    document.body.classList.add("dark-mode");
  }

  const navArea = document.getElementById("navAuthArea");
  if (!navArea || document.getElementById("svuThemeToggleBtn")) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "svuThemeToggleBtn";
  btn.className =
    "btn btn-outline-light px-2 py-1 d-flex align-items-center justify-content-center";
  btn.style.width = "38px";
  btn.style.height = "38px";
  btn.title = isDark ? "التبديل للوضع النهاري" : "التبديل للوضع الليلي";
  btn.innerHTML = isDark
    ? '<i class="bi bi-sun-fill text-warning"></i>'
    : '<i class="bi bi-moon-stars-fill"></i>';

  btn.addEventListener("click", function () {
    const nowDark = document.body.classList.toggle("dark-mode");
    localStorage.setItem(THEME_KEY, nowDark ? "1" : "0");
    btn.title = nowDark ? "التبديل للوضع النهاري" : "التبديل للوضع الليلي";
    btn.innerHTML = nowDark
      ? '<i class="bi bi-sun-fill text-warning"></i>'
      : '<i class="bi bi-moon-stars-fill"></i>';
  });

  navArea.prepend(btn);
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
      navigator.clipboard
        .writeText(shareText + "\n" + shareUrl)
        .then(function () {
          showToast("تم نسخ رابط المنصة لمشاركته مع أصدقائك!", "success");
        })
        .catch(function () {
          showToast("رابط المنصة: " + shareUrl, "info");
        });
    }
  });

  navArea.prepend(btn);
}
/* === نهاية ملف app.js === */
