/* =========================================================
   منصة المرشد الأكاديمي (SVU) - البيانات والربط مع Firebase Firestore
   ========================================================= */

const SVU_CONFIG = {
  brandName: "المرشد الأكاديمي A+",
  whatsappNumber: "963936460067",
  whatsappChannel: "https://whatsapp.com/channel/0029Vb9IAPwJf05Y7W93gN04",
  currency: "ل.س",
  adminCredentials: {
    username: "admin",
    password: "svu2026",
  },
};

// إعدادات مشروعك في Firebase
const SVU_FIREBASE_CONFIG = {
  apiKey: "AIzaSyC9UFqZbMDfloFNxr4vvMXntCmJku74J_Q",
  authDomain: "svu-services-platform.firebaseapp.com",
  projectId: "svu-services-platform",
  storageBucket: "svu-services-platform.firebasestorage.app",
  messagingSenderId: "74837643611",
  appId: "1:74837643611:web:f17acbc30ac46c7788ca7e",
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

// 4. حالات الطلب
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
   محرك الاتصال السحابي والمزامنة اللحظية (SVU_CLOUD)
   ========================================================= */
let svuFirestore = null;
let _studentsCache = [];
let _ordersCache = [];
let _paymentSettingsCache = null;

// لمنع تكرار صوت التنبيه عند التعديلات التي يجريها نفس الجهاز
let _lastLocalOrdersWrite = 0;
let _lastLocalStudentsWrite = 0;

function _showCloudSplash() {
  const needsSplash = Boolean(
    document.getElementById("studentLoginForm") ||
    document.getElementById("orderRequestForm") ||
    document.getElementById("dashboardMainContent") ||
    document.getElementById("adminLockScreen"),
  );
  if (!needsSplash || document.getElementById("svuCloudSplash")) return;

  const splash = document.createElement("div");
  splash.id = "svuCloudSplash";
  splash.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:linear-gradient(135deg,#0b2239 0%,#124e66 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;transition:opacity 0.35s ease;";
  splash.innerHTML = `
    <div style="font-size:1.7rem;font-weight:800;margin-bottom:14px;letter-spacing:0.5px;">
      ${SVU_CONFIG.brandName}
    </div>
    <div class="spinner-border text-light mb-3" role="status" style="width:2.5rem;height:2.5rem;"></div>
    <div style="font-size:0.95rem;opacity:0.9;">جاري تهيئة النظام والاتصال بقاعدة البيانات...</div>
  `;
  document.body.appendChild(splash);
}

function _hideCloudSplash() {
  const splash = document.getElementById("svuCloudSplash");
  if (!splash) return;
  splash.style.opacity = "0";
  setTimeout(() => splash.remove(), 350);
}

const SVU_CLOUD = {
  isReady: false,
  hasError: false,
  ready: null,

  init() {
    _showCloudSplash();

    if (typeof firebase === "undefined") {
      this.isReady = true;
      this.hasError = true;
      _hideCloudSplash();
      console.error("مكتبات Firebase غير محمّلة في صفحة HTML.");
      return Promise.resolve();
    }

    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(SVU_FIREBASE_CONFIG);
      }
      svuFirestore = firebase.firestore();
    } catch (err) {
      this.isReady = true;
      this.hasError = true;
      _hideCloudSplash();
      console.error("خطأ في تهيئة Firebase:", err);
      return Promise.resolve();
    }

    let studentsLoaded = false;
    let ordersLoaded = false;
    let settingsLoaded = false;
    let resolved = false;

    return new Promise((resolve) => {
      const finishInit = () => {
        if (resolved) return;
        resolved = true;
        this.isReady = true;
        _hideCloudSplash();
        resolve();
      };

      const checkAllLoaded = () => {
        if (studentsLoaded && ordersLoaded && settingsLoaded) {
          finishInit();
        }
      };

      // مهلة أمان (8 ثوانٍ) حتى لا تعلق الصفحة إذا كان الإنترنت مقطوعاً
      setTimeout(() => {
        if (!resolved) {
          this.hasError = true;
          finishInit();
          showToast(
            "الاتصال بقاعدة البيانات بطيء أو غير متوفر حالياً، تحقق من الإنترنت.",
            "warning",
          );
        }
      }, 8000);

      // 1. الاستماع اللحظي لجدول الطلاب
      svuFirestore.collection("students").onSnapshot(
        (snap) => {
          const list = [];
          snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
          list.sort(
            (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
          );
          _studentsCache = list;

          const wasLoaded = studentsLoaded;
          studentsLoaded = true;
          checkAllLoaded();

          if (wasLoaded) {
            const isLocal = Date.now() - _lastLocalStudentsWrite < 2500;
            window.dispatchEvent(
              new CustomEvent("svu:students-updated", {
                detail: { isLocal },
              }),
            );
          }
        },
        (err) => {
          console.error("Firestore students error:", err);
          studentsLoaded = true;
          checkAllLoaded();
        },
      );

      // 2. الاستماع اللحظي لجدول الطلبات
      svuFirestore.collection("orders").onSnapshot(
        (snap) => {
          const list = [];
          snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
          list.sort(
            (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
          );
          _ordersCache = list;

          const wasLoaded = ordersLoaded;
          ordersLoaded = true;
          checkAllLoaded();

          if (wasLoaded) {
            const isLocal = Date.now() - _lastLocalOrdersWrite < 2500;
            window.dispatchEvent(
              new CustomEvent("svu:orders-updated", {
                detail: { isLocal },
              }),
            );
          }
        },
        (err) => {
          console.error("Firestore orders error:", err);
          ordersLoaded = true;
          checkAllLoaded();
        },
      );

      // 3. الاستماع اللحظي لإعدادات الدفع وشام كاش
      svuFirestore
        .collection("payment_settings")
        .doc("main")
        .onSnapshot(
          (doc) => {
            _paymentSettingsCache = doc.exists ? doc.data() : null;
            const wasLoaded = settingsLoaded;
            settingsLoaded = true;
            checkAllLoaded();

            if (wasLoaded) {
              window.dispatchEvent(new CustomEvent("svu:settings-updated"));
            }
          },
          (err) => {
            console.error("Firestore settings error:", err);
            settingsLoaded = true;
            checkAllLoaded();
          },
        );
    });
  },
};

/* =========================================================
   إعدادات استلام الدفعات (باركود ورمز شام كاش + الهرم/الفؤاد)
   ========================================================= */
const SVU_PAYMENT_SETTINGS = {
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
    return _paymentSettingsCache
      ? { ...this.getDefaults(), ..._paymentSettingsCache }
      : this.getDefaults();
  },

  async save(settings) {
    const merged = {
      ...this.get(),
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    _paymentSettingsCache = merged;

    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("main")
        .set(merged, { merge: true });
    }
    return merged;
  },
};

/* =========================================================
   نظام حسابات الطلاب (SVU_AUTH) - مربوط بـ Firestore
   ========================================================= */
const SVU_AUTH = {
  SESSION_KEY: "svu_current_student_id_v1",

  getStudents() {
    return _studentsCache;
  },

  async register({ fullName, studentId, phone, program, password }) {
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
      (s) =>
        String(s.studentId || "").toLowerCase() ===
        cleanStudentId.toLowerCase(),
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
      id: `STU-${Date.now().toString().slice(-6)}`,
      fullName: fullName.trim(),
      studentId: cleanStudentId,
      phone: cleanPhone,
      program,
      password,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    try {
      _lastLocalStudentsWrite = Date.now();
      if (svuFirestore) {
        await svuFirestore
          .collection("students")
          .doc(newStudent.id)
          .set(newStudent);
      }
      _studentsCache = [
        newStudent,
        ..._studentsCache.filter((s) => s.id !== newStudent.id),
      ];
      localStorage.setItem(this.SESSION_KEY, newStudent.id);
      return { ok: true, student: newStudent };
    } catch (err) {
      console.error("Register error:", err);
      return {
        ok: false,
        error: "تعذر حفظ الحساب في قاعدة البيانات. تحقق من اتصالك بالإنترنت.",
      };
    }
  },

  login(identifier, password) {
    const students = this.getStudents();
    const cleanId = String(identifier || "")
      .trim()
      .toLowerCase();

    const found = students.find(
      (s) =>
        String(s.studentId || "").toLowerCase() === cleanId ||
        String(s.phone || "").toLowerCase() === cleanId,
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
      if (SVU_CLOUD.isReady) this.logout();
      return null;
    }
    return student;
  },

  toggleStudentStatus(accountId) {
    const idx = _studentsCache.findIndex((s) => s.id === accountId);
    if (idx === -1) return null;

    const nextStatus =
      _studentsCache[idx].status === "active" ? "suspended" : "active";
    _studentsCache[idx] = { ..._studentsCache[idx], status: nextStatus };

    _lastLocalStudentsWrite = Date.now();
    if (svuFirestore) {
      svuFirestore
        .collection("students")
        .doc(accountId)
        .update({ status: nextStatus })
        .catch((err) => {
          console.error("Toggle student error:", err);
          showToast("تعذر تحديث حالة الحساب على السيرفر.", "danger");
        });
    }
    return _studentsCache[idx];
  },

  deleteStudent(accountId) {
    _studentsCache = _studentsCache.filter((s) => s.id !== accountId);
    if (localStorage.getItem(this.SESSION_KEY) === accountId) {
      this.logout();
    }

    _lastLocalStudentsWrite = Date.now();
    if (svuFirestore) {
      svuFirestore
        .collection("students")
        .doc(accountId)
        .delete()
        .catch((err) => {
          console.error("Delete student error:", err);
          showToast("تعذر حذف الحساب من السيرفر.", "danger");
        });
    }
  },
};

/* =========================================================
   إدارة الطلبات السحابية (SVU_DB) - مربوطة بـ Firestore
   ========================================================= */
const SVU_DB = {
  getOrders() {
    return _ordersCache;
  },

  async getNextOrderId() {
    if (!svuFirestore) {
      return `SVU-${Date.now().toString().slice(-4)}`;
    }

    const counterRef = svuFirestore
      .collection("payment_settings")
      .doc("counter");

    try {
      const nextNum = await svuFirestore.runTransaction(async (tx) => {
        const doc = await tx.get(counterRef);
        let current = 100;

        if (doc.exists && typeof doc.data().lastOrderSeq === "number") {
          current = doc.data().lastOrderSeq;
        } else {
          // في أول طلب، نفحص أعلى رقم موجود لتجنب أي تكرار
          _ordersCache.forEach((o) => {
            const num = parseInt(String(o.id || "").replace(/\D/g, ""), 10);
            if (!isNaN(num) && num > current) current = num;
          });
        }

        const next = current + 1;
        tx.set(counterRef, { lastOrderSeq: next }, { merge: true });
        return next;
      });

      return `SVU-${nextNum}`;
    } catch (err) {
      console.error("Order counter error:", err);
      return `SVU-${Date.now().toString().slice(-5)}`;
    }
  },

  async createOrder(orderData) {
    const newId = await this.getNextOrderId();
    const newOrder = {
      id: newId,
      ...orderData,
      status: "pending",
      solutionFileName: "",
      solutionLink: "",
      createdAt: new Date().toISOString(),
    };

    _lastLocalOrdersWrite = Date.now();
    if (svuFirestore) {
      await svuFirestore.collection("orders").doc(newOrder.id).set(newOrder);
    }

    _ordersCache = [
      newOrder,
      ..._ordersCache.filter((o) => o.id !== newOrder.id),
    ];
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
    const index = _ordersCache.findIndex((o) => o.id === orderId);
    if (index !== -1) {
      _ordersCache[index] = { ..._ordersCache[index], ...updates };
    }

    _lastLocalOrdersWrite = Date.now();
    if (svuFirestore) {
      svuFirestore
        .collection("orders")
        .doc(orderId)
        .update(updates)
        .catch((err) => {
          console.error("Update order error:", err);
          showToast(
            "تعذر حفظ التعديل على السيرفر. تأكد من حجم الملف والإنترنت.",
            "danger",
          );
        });
    }
    return index !== -1 ? _ordersCache[index] : null;
  },

  deleteOrder(orderId) {
    _ordersCache = _ordersCache.filter((o) => o.id !== orderId);

    _lastLocalOrdersWrite = Date.now();
    if (svuFirestore) {
      svuFirestore
        .collection("orders")
        .doc(orderId)
        .delete()
        .catch((err) => {
          console.error("Delete order error:", err);
          showToast("تعذر حذف الطلب من السيرفر.", "danger");
        });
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

// بدء الاتصال السحابي فور تحميل الملف
SVU_CLOUD.ready = SVU_CLOUD.init();
