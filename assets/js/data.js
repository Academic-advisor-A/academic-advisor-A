/* =========================================================
   منصة المرشد الأكاديمي (SVU) - ملف البيانات والإعدادات العامة
   ========================================================= */

const SVU_CONFIG = {
  brandName: "المرشد الأكاديمي A+",
  whatsappNumber: "963936460067",
  whatsappChannel: "https://whatsapp.com/channel/0029Vb9IAPwJf05Y7W93gN04",
  currency: "ل.س",
  // بيانات دخول لوحة الأدمن (يمكنك تغييرها متى شئت)
  adminCredentials: {
    username: "admin",
    password: "svu2026",
  },
};

// 1. الفروع الدراسية في الجامعة الافتراضية
const SVU_PROGRAMS = {
  tic: {
    name: "المعهد التقاني للحاسوب (TIC)",
    discountAmount: 15000,
    offerNote: "سعر تفضيلي لطلاب المعاهد التقانية",
  },
  ite: {
    name: "هندسة المعلوماتية (ITE)",
    discountAmount: 0,
    offerNote: "",
  },
  educ: {
    name: "دبلوم التأهيل التربوي (EDUC)",
    discountAmount: 25000,
    offerNote: "عرض خاص لطلاب دبلوم التأهيل التربوي",
  },
  ba: {
    name: "الإدارة والعلوم الإدارية (BA / BSCM)",
    discountAmount: 0,
    offerNote: "",
  },
  law: {
    name: "الحقوق (BL)",
    discountAmount: 0,
    offerNote: "",
  },
  media: {
    name: "الإعلام والاتصال (BMC)",
    discountAmount: 0,
    offerNote: "",
  },
  tourism: {
    name: "الإدارة السياحية والفندقية (BTHM)",
    discountAmount: 0,
    offerNote: "",
  },
  other: {
    name: "اختصاص آخر / دراسات عليا",
    discountAmount: 0,
    offerNote: "",
  },
};

// 2. الخدمات المتاحة وأسعارها الأساسية التقديرية
const SVU_SERVICES = {
  assignment: {
    name: "حل الوظائف والتكليفات الفصلية",
    basePrice: 150000,
  },
  project: {
    name: "إعداد حلقات البحث ومشاريع التخرج",
    basePrice: 600000,
  },
  arcgis: {
    name: "أعمال الخرائط وتطبيقات ArcGIS",
    basePrice: 250000,
  },
  atoz: {
    name: "متابعة وتنسيق شامل من A to Z",
    basePrice: 350000,
  },
};

// 3. طرق الدفع المعتمدة فقط
const SVU_PAYMENT_METHODS = {
  chamcash: {
    name: "شام كاش (Cham Cash)",
    details:
      "امسح الباركود أو انسخ رمز الحساب للتحويل عبر شام كاش ثم أرفق صورة الإشعار.",
  },
  haram: {
    name: "شركة الهرم للحوالات المالية",
    details: "يرجى التحويل عبر شركة الهرم وإرفاق رقم الوصل وصورة الإشعار.",
  },
  fouad: {
    name: "شركة الفؤاد للحوالات المالية",
    details: "يرجى التحويل عبر شركة الفؤاد وإرفاق رقم الوصل وصورة الإشعار.",
  },
};

// 4. حالات الطلب الأربعة
const SVU_STATUSES = {
  pending: {
    label: "قيد المراجعة",
    badgeClass: "badge-pending",
    step: 1,
    icon: "bi-hourglass-split",
  },
  paid: {
    label: "تم تأكيد الدفع",
    badgeClass: "badge-paid",
    step: 2,
    icon: "bi-credit-card-2-front-fill",
  },
  progress: {
    label: "قيد الإنجاز",
    badgeClass: "badge-progress",
    step: 3,
    icon: "bi-gear-wide-connected",
  },
  done: {
    label: "جاهز للاستلام",
    badgeClass: "badge-done",
    step: 4,
    icon: "bi-check-circle-fill",
  },
  cancelled: {
    label: "ملغي من الطالب",
    badgeClass: "badge-cancelled",
    step: 0,
    icon: "bi-x-circle-fill",
  },
};

/* =========================================================
   إعدادات استلام الدفعات (باركود ورمز شام كاش + الهرم/الفؤاد)
   ========================================================= */
const SVU_PAYMENT_SETTINGS = {
  KEY: "svu_payment_settings_v1",

  getDefaults() {
    return {
      chamCashAccountName: "المرشد الأكاديمي A+",
      chamCashCode: "0936460067",
      chamCashBarcodeImage: "",
      chamCashNote:
        "امسح الباركود أو انسخ الرمز للتحويل عبر شام كاش، ثم أدخل رقم العملية وأرفق صورة الإشعار.",
      transferRecipientInfo:
        "للحصول على بيانات المستلم للهرم أو الفؤاد يرجى التواصل على واتساب: 0936460067",
    };
  },

  get() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.KEY));
      return saved ? { ...this.getDefaults(), ...saved } : this.getDefaults();
    } catch {
      return this.getDefaults();
    }
  },

  save(settings) {
    const merged = { ...this.get(), ...settings };
    localStorage.setItem(this.KEY, JSON.stringify(merged));
    return merged;
  },
};

/* =========================================================
   نظام حسابات الطلاب (SVU_AUTH)
   ========================================================= */
const SVU_AUTH = {
  USERS_KEY: "svu_students_accounts_v1",
  SESSION_KEY: "svu_current_student_id_v1",
  INIT_KEY: "svu_students_initialized_v1",

  initDemoStudents() {
    if (localStorage.getItem(this.INIT_KEY)) return;

    const demoStudents = [
      {
        id: "STU-1",
        fullName: "أحمد العلي",
        studentId: "184520",
        phone: "0944112233",
        program: "tic",
        password: "123456",
        status: "active",
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      },
      {
        id: "STU-2",
        fullName: "سارة محمود",
        studentId: "201944",
        phone: "0933556677",
        program: "educ",
        password: "123456",
        status: "active",
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
    ];

    localStorage.setItem(this.USERS_KEY, JSON.stringify(demoStudents));
    localStorage.setItem(this.INIT_KEY, "true");
  },

  getStudents() {
    this.initDemoStudents();
    try {
      return JSON.parse(localStorage.getItem(this.USERS_KEY)) || [];
    } catch {
      return [];
    }
  },

  saveStudents(students) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(students));
  },

  register({ fullName, studentId, phone, program, password }) {
    const students = this.getStudents();
    const cleanStudentId = String(studentId || "").trim();
    const cleanPhone = String(phone || "").trim();

    if (!fullName || !cleanStudentId || !cleanPhone || !program || !password) {
      return { ok: false, error: "يرجى تعبئة جميع الحقول المطلوبة." };
    }

    if (password.length < 6) {
      return {
        ok: false,
        error: "يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.",
      };
    }

    const existsStudentId = students.some(
      (s) => s.studentId.toLowerCase() === cleanStudentId.toLowerCase(),
    );
    if (existsStudentId) {
      return {
        ok: false,
        error: "هذا الرقم الجامعي مسجّل مسبقاً، يرجى تسجيل الدخول.",
      };
    }

    const existsPhone = students.some((s) => s.phone === cleanPhone);
    if (existsPhone) {
      return { ok: false, error: "رقم الواتساب هذا مرتبط بحساب آخر مسبقاً." };
    }

    const newStudent = {
      id: `STU-${Date.now().toString().slice(-5)}`,
      fullName: fullName.trim(),
      studentId: cleanStudentId,
      phone: cleanPhone,
      program,
      password,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    students.unshift(newStudent);
    this.saveStudents(students);
    localStorage.setItem(this.SESSION_KEY, newStudent.id);

    return { ok: true, student: newStudent };
  },

  login(identifier, password) {
    const students = this.getStudents();
    const cleanId = String(identifier || "")
      .trim()
      .toLowerCase();

    const found = students.find(
      (s) =>
        s.studentId.toLowerCase() === cleanId ||
        s.phone.toLowerCase() === cleanId,
    );

    if (!found || found.password !== password) {
      return {
        ok: false,
        error: "الرقم الجامعي / رقم الواتساب أو كلمة المرور غير صحيحة.",
      };
    }

    if (found.status === "suspended") {
      return {
        ok: false,
        error:
          "تم تجميد هذا الحساب من قبل إدارة المنصة. يرجى التواصل معنا عبر واتساب.",
      };
    }

    localStorage.setItem(this.SESSION_KEY, found.id);
    return { ok: true, student: found };
  },

  logout() {
    localStorage.removeItem(this.SESSION_KEY);
  },

  getCurrentStudent() {
    const sessionId = localStorage.getItem(this.SESSION_KEY);
    if (!sessionId) return null;

    const student = this.getStudents().find((s) => s.id === sessionId) || null;
    if (!student || student.status === "suspended") {
      this.logout();
      return null;
    }
    return student;
  },

  toggleStudentStatus(accountId) {
    const students = this.getStudents();
    const idx = students.findIndex((s) => s.id === accountId);
    if (idx === -1) return null;

    students[idx].status =
      students[idx].status === "active" ? "suspended" : "active";
    this.saveStudents(students);
    return students[idx];
  },

  deleteStudent(accountId) {
    const students = this.getStudents().filter((s) => s.id !== accountId);
    this.saveStudents(students);
    if (localStorage.getItem(this.SESSION_KEY) === accountId) {
      this.logout();
    }
  },
};

/* =========================================================
   حاسبة السعر التلقائية (بدون نسب مئوية)
   ========================================================= */
function calculateOrderPrice(programKey, serviceKey, deadlineStr) {
  const service = SVU_SERVICES[serviceKey];
  const program = SVU_PROGRAMS[programKey];

  if (!service) {
    return {
      basePrice: 0,
      urgentFee: 0,
      discount: 0,
      finalPrice: 0,
      offerNote: "",
      isUrgent: false,
    };
  }

  const basePrice = service.basePrice;
  const discount = program ? program.discountAmount : 0;
  const offerNote = program ? program.offerNote : "";

  let urgentFee = 0;
  let isUrgent = false;
  if (deadlineStr) {
    const daysLeft = getDaysRemaining(deadlineStr);
    if (daysLeft >= 0 && daysLeft <= 3) {
      urgentFee = 50000;
      isUrgent = true;
    }
  }

  const finalPrice = Math.max(0, basePrice + urgentFee - discount);

  return {
    basePrice,
    urgentFee,
    discount,
    finalPrice,
    offerNote,
    isUrgent,
  };
}

/* =========================================================
   أدوات مساعدة للتنسيق والتواريخ
   ========================================================= */
function formatPrice(amount) {
  return (
    Number(amount || 0).toLocaleString("en-US") + " " + SVU_CONFIG.currency
  );
}

function getDaysRemaining(deadlineStr) {
  if (!deadlineStr) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deadlineStr);
  target.setHours(0, 0, 0, 0);
  const diffMs = target - today;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function formatArabicDate(dateStr) {
  if (!dateStr) return "غير محدد";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("ar-SY", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

/* =========================================================
   إدارة التخزين المحلي للطلبات (SVU_DB)
   ========================================================= */
const SVU_DB = {
  ORDERS_KEY: "svu_platform_orders_v1",
  SEQ_KEY: "svu_platform_seq_v1",
  INIT_KEY: "svu_platform_initialized_v1",

  initDemoData() {
    if (localStorage.getItem(this.INIT_KEY)) return;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 2);
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);

    const demoOrders = [
      {
        id: "SVU-101",
        studentAccountId: "STU-1",
        studentName: "أحمد العلي",
        studentId: "184520",
        phone: "0944112233",
        program: "tic",
        service: "assignment",
        courseCode: "BWP401",
        details: "وظيفة برمجة الويب المطلوبة مع ملف التوثيق الكامل.",
        deadline: tomorrow.toISOString().split("T")[0],
        paymentMethod: "chamcash",
        paymentRef: "CH-889412",
        receiptImage: "",
        taskFileName: "BWP401_Task.pdf",
        solutionFileName: "",
        solutionLink: "",
        price: 185000,
        status: "pending",
        createdAt: new Date().toISOString(),
      },
      {
        id: "SVU-102",
        studentAccountId: "STU-2",
        studentName: "سارة محمود",
        studentId: "201944",
        phone: "0933556677",
        program: "educ",
        service: "project",
        courseCode: "EDU302",
        details: "حلقة بحث حول طرائق التدريس الحديثة مع عرض PowerPoint.",
        deadline: nextWeek.toISOString().split("T")[0],
        paymentMethod: "haram",
        paymentRef: "HR-55102",
        receiptImage: "",
        taskFileName: "Research_Guidelines.docx",
        solutionFileName: "EDU302_Final_Solution.pdf",
        solutionLink: "#",
        price: 575000,
        status: "done",
        createdAt: new Date().toISOString(),
      },
    ];

    localStorage.setItem(this.ORDERS_KEY, JSON.stringify(demoOrders));
    localStorage.setItem(this.SEQ_KEY, "102");
    localStorage.setItem(this.INIT_KEY, "true");
  },

  getOrders() {
    this.initDemoData();
    try {
      return JSON.parse(localStorage.getItem(this.ORDERS_KEY)) || [];
    } catch {
      return [];
    }
  },

  saveOrders(orders) {
    localStorage.setItem(this.ORDERS_KEY, JSON.stringify(orders));
  },

  getNextOrderId() {
    this.initDemoData();
    const current = parseInt(localStorage.getItem(this.SEQ_KEY) || "100", 10);
    const next = current + 1;
    localStorage.setItem(this.SEQ_KEY, String(next));
    return `SVU-${next}`;
  },

  createOrder(orderData) {
    const orders = this.getOrders();
    const newOrder = {
      id: this.getNextOrderId(),
      ...orderData,
      status: "pending",
      solutionFileName: "",
      solutionLink: "",
      createdAt: new Date().toISOString(),
    };
    orders.unshift(newOrder);
    this.saveOrders(orders);
    return newOrder;
  },

  getOrdersByStudent(student) {
    if (!student) return [];
    return this.getOrders().filter(
      (o) =>
        o.studentAccountId === student.id ||
        String(o.studentId || "")
          .trim()
          .toLowerCase() ===
          String(student.studentId || "")
            .trim()
            .toLowerCase(),
    );
  },

  getOrderById(orderId) {
    const cleanId = String(orderId || "")
      .trim()
      .toUpperCase();
    return this.getOrders().find((o) => o.id.toUpperCase() === cleanId) || null;
  },

  updateOrder(orderId, updates) {
    const orders = this.getOrders();
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) return null;
    orders[index] = { ...orders[index], ...updates };
    this.saveOrders(orders);
    return orders[index];
  },

  deleteOrder(orderId) {
    const orders = this.getOrders().filter((o) => o.id !== orderId);
    this.saveOrders(orders);
  },
};

/* =========================================================
   محرك الصوت (Web Audio API) - بدون ملفات خارجية
   ========================================================= */
function playNotificationSound(type = "status") {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq, startTime, duration, volume = 0.12) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    if (type === "status") {
      playTone(587.33, now, 0.14);
      playTone(880.0, now + 0.12, 0.22);
    } else if (type === "success") {
      playTone(523.25, now, 0.12);
      playTone(659.25, now + 0.1, 0.12);
      playTone(783.99, now + 0.2, 0.25);
    } else if (type === "error") {
      playTone(260, now, 0.18, 0.15);
      playTone(210, now + 0.15, 0.22, 0.15);
    }
  } catch (e) {
    // تجاهل الخطأ في حال حظر المتصفح للصوت
  }
}

/* =========================================================
   نظام الإشعارات الأنيقة (Toast Notifications)
   ========================================================= */
function showToast(message, type = "success") {
  let container = document.getElementById("svuToastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "svuToastContainer";
    container.className = "toast-container-svu d-flex flex-column gap-2";
    document.body.appendChild(container);
  }

  const styles = {
    success: { bg: "#0f5132", icon: "bi-check-circle-fill" },
    info: { bg: "#0f2942", icon: "bi-info-circle-fill" },
    warning: { bg: "#92400e", icon: "bi-exclamation-triangle-fill" },
    danger: { bg: "#842029", icon: "bi-x-circle-fill" },
  };

  const theme = styles[type] || styles.info;
  const toastEl = document.createElement("div");
  toastEl.className =
    "d-flex align-items-center gap-2 text-white px-4 py-3 rounded-3 shadow-lg";
  toastEl.style.backgroundColor = theme.bg;
  toastEl.style.minWidth = "280px";
  toastEl.style.maxWidth = "380px";
  toastEl.style.transition = "all 0.3s ease";
  toastEl.style.opacity = "0";
  toastEl.style.transform = "translateY(-10px)";

  toastEl.innerHTML = `
    <i class="bi ${theme.icon} fs-5"></i>
    <span class="small fw-semibold flex-grow-1">${message}</span>
    <button type="button" class="btn-close btn-close-white btn-sm" aria-label="Close"></button>
  `;

  toastEl
    .querySelector("button")
    .addEventListener("click", () => toastEl.remove());
  container.appendChild(toastEl);

  requestAnimationFrame(() => {
    toastEl.style.opacity = "1";
    toastEl.style.transform = "translateY(0)";
  });

  setTimeout(() => {
    toastEl.style.opacity = "0";
    toastEl.style.transform = "translateY(-10px)";
    setTimeout(() => toastEl.remove(), 300);
  }, 3800);
}

// تهيئة البيانات التجريبية عند تحميل أي صفحة
SVU_AUTH.initDemoStudents();
SVU_DB.initDemoData();
