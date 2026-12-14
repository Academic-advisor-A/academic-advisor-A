/* =========================================================
   منصة المرشد الأكاديمي (SVU) - البيانات والربط مع Firebase Firestore
   الإصدار الشامل (رقما الدعم + الإشعارات الدائمة + سعر الصرف + الكوبونات
   + العربون والحسم الخاص + المالك المؤسّس/الشريك + الأفاتار + النسخ الاحتياطي)
   ========================================================= */

const SVU_BRAND_CACHE_KEY = "svu_brand_cache_v3";
const SVU_CATALOG_CACHE_KEY = "svu_catalog_cache_v3";

const DEFAULT_SVU_CONFIG = {
  brandName: "المرشد الأكاديمي A+",
  whatsappNumber: "963936460067",
  whatsappLabel1: "الطلبات والاستفسارات",
  whatsappNumber2: "963936933252",
  whatsappLabel2: "الدعم الفني",
  whatsappChannel: "https://whatsapp.com/channel/0029Vb9IAPwJf05Y7W93gN04",
  currency: "ل.س",
  urgentFee: 50000,
  urgentDays: 3,
  globalDiscount: 0,
  globalDiscountNote: "",
  showOfferBanner: false,
  offerBannerBadge: "عروض الفصل الحالي",
  offerBannerTitle: "عروض خاصة وحسومات لطلاب الجامعة الافتراضية",
  offerBannerDesc:
    "استفد من أسعارنا التفضيلية وحزم المواد عند تفعيل العروض الفصلية.",
  servicesSectionTitle: "خدماتنا الأكاديمية المتكاملة",
  servicesSectionSubtitle:
    "اختر الخدمة التي تحتاجها ودع فريقنا المختص يتولى المهمة باحترافية",
  // إعدادات سعر الصرف (الدولار مقابل الليرة السورية لشام كاش وغيرها)
  exchangeRateEnabled: true,
  usdToSypRate: 11500,
  usdRoundingStep: 0.5, // 0.01 = دقيق خانتين | 0.5 = تقريب لأقرب نصف دولار | 1 = تقريب لدولار صحيح
  exchangeRateNote: "سعر الصرف المعتمد للتحويل بالدولار عبر شام كاش",
  exchangeRateUpdatedAt: "",
  // مفاتيح التحكم العامة بالأنظمة المتقدمة (إظهار / إخفاء من لوحة التحكم)
  couponsEnabled: true,
  depositSystemEnabled: true,
  // إصدار التطبيق والتحديثات
  appVersion: "1.0",
  appUpdateNotice: "",
  apkDownloadUrl: "Academic-Advisor-A+.apk",
  // إعدادات OneSignal
  oneSignalAppId: "",
  oneSignalRestKey: "",
};

const SVU_CONFIG = JSON.parse(JSON.stringify(DEFAULT_SVU_CONFIG));

// قائمة الأفاتارات الجاهزة للطلاب (تُستخدم كبديل سريع عن رفع الصورة الشخصية)
const SVU_AVATAR_PRESETS = [
  {
    id: "grad_navy",
    label: "خريج كلاسيكي",
    icon: "bi-mortarboard-fill",
    bg: "linear-gradient(135deg,#0f2942,#1e40af)",
    color: "#f59e0b",
  },
  {
    id: "code_teal",
    label: "مبرمج / تقاني",
    icon: "bi-code-slash",
    bg: "linear-gradient(135deg,#0f766e,#0ea5e9)",
    color: "#ffffff",
  },
  {
    id: "star_gold",
    label: "متفوّق A+",
    icon: "bi-award-fill",
    bg: "linear-gradient(135deg,#b45309,#f59e0b)",
    color: "#ffffff",
  },
  {
    id: "book_indigo",
    label: "باحث أكاديمي",
    icon: "bi-journal-bookmark-fill",
    bg: "linear-gradient(135deg,#312e81,#6366f1)",
    color: "#fde68a",
  },
  {
    id: "globe_emerald",
    label: "خرائط وهندسة",
    icon: "bi-globe-americas",
    bg: "linear-gradient(135deg,#065f46,#10b981)",
    color: "#ffffff",
  },
  {
    id: "spark_rose",
    label: "إبداعي",
    icon: "bi-stars",
    bg: "linear-gradient(135deg,#9f1239,#ec4899)",
    color: "#fef08a",
  },
  {
    id: "laptop_slate",
    label: "طالب افتراضية",
    icon: "bi-laptop-fill",
    bg: "linear-gradient(135deg,#1e293b,#475569)",
    color: "#38bdf8",
  },
  {
    id: "rocket_violet",
    label: "طموح",
    icon: "bi-rocket-takeoff-fill",
    bg: "linear-gradient(135deg,#581c87,#9333ea)",
    color: "#fde047",
  },
];

// الأسئلة الشائعة الافتراضية
const DEFAULT_SVU_FAQS = [
  {
    id: "faq_1",
    question: "هل الحلول والوظائف خالية من الانتحال العلمي (الاقتباس)؟",
    answer:
      "نعم بالتأكيد. يتم إعداد كل وظيفة أو حلقة بحث بشكل مخصص ومستقل لكل طالب بإشراف مختصين في المادة، مع مراعاة شروط التوثيق الأكاديمي الصارمة في الجامعة الافتراضية لتجنب أي تشابه أو اقتباس.",
  },
  {
    id: "faq_2",
    question: "ما هي طرق الدفع المتاحة لتأكيد الطلب؟",
    answer:
      "نوفر طرق دفع مرنة ومناسبة لجميع الطلاب داخل سوريا وخارجها، تشمل التحويل عبر شام كاش وشركات الحوالات المحلية (الهرم / الفؤاد)، ويُرفق إشعار الدفع مباشرة ضمن نموذج الطلب.",
  },
  {
    id: "faq_3",
    question: "هل بياناتي الجامعية وملفاتي سرية بالكامل؟",
    answer:
      "نلتزم بالسرية التامة لجميع معلومات الطالب (الاسم، الرقم الجامعي، وملفات المواد). لا يتم مشاركة بياناتك أو ملفاتك مع أي طرف ثالث نهائياً.",
  },
  {
    id: "faq_4",
    question: "كيف أتابع حالة طلبي وأستلم الحل النهائي؟",
    answer:
      'فور إرسال الطلب ستحصل على رقم طلب خاص بك، ويمكنك متابعة حالته لحظياً من صفحة "متابعة طلباتي" ومعرفة انتقاله بين مراحل العمل حتى يصبح "جاهزاً" لتحميل ملف الحل مباشرة.',
  },
  {
    id: "faq_5",
    question: "هل يمكن طلب تعديل أو استفسار بعد استلام الوظيفة؟",
    answer:
      "بالتأكيد، نتابع معك حتى لحظة رفع الوظيفة على نظام الجامعة (LMS). إذا كان لديك أي ملاحظة أو استفسار لفهم الحل قبل المناقشة أو التسليم، فريقنا جاهز لدعمك عبر الواتساب.",
  },
];

const SVU_FAQS = JSON.parse(JSON.stringify(DEFAULT_SVU_FAQS));

// الكوبونات وأكواد الحسم (تُدار من لوحة التحكم وتُزامن مع الكتالوج)
const SVU_COUPONS = [];

// الصلاحيات الافتراضية لأي مشرف جديد تضيفه لاحقاً
const DEFAULT_MEMBER_PERMISSIONS = {
  viewOverview: true,
  viewRevenue: false,
  viewOrders: true,
  ordersScope: "assigned", // "assigned" = الطلبات المخصّصة له فقط | "all" = جميع الطلبات
  assignOrders: false,
  manageOrderWork: true,
  editOrderPrice: false,
  deleteOrders: false,
  reviewPayments: false,
  editPaymentSettings: false,
  viewStudents: false,
  manageStudents: false,
  manageCatalog: false,
  exportExcel: false,
};

// حساب المالك المؤسّس الافتراضي الوحيد (محمي تماماً من التعديل أو الحذف من أي مالك شريك)
const DEFAULT_SVU_ADMINS = [
  {
    id: "OWNER-1",
    name: "سلمان (المالك المؤسّس)",
    username: "admin",
    password: "svu2026",
    isOwner: true,
    isFounder: true,
    active: true,
    permissions: {
      viewOverview: true,
      viewRevenue: true,
      viewOrders: true,
      ordersScope: "all",
      assignOrders: true,
      manageOrderWork: true,
      editOrderPrice: true,
      deleteOrders: true,
      reviewPayments: true,
      editPaymentSettings: true,
      viewStudents: true,
      manageStudents: true,
      manageCatalog: true,
      exportExcel: true,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

let _adminsCache = JSON.parse(JSON.stringify(DEFAULT_SVU_ADMINS));

// إعدادات مشروعك في Firebase
const SVU_FIREBASE_CONFIG = {
  apiKey: "AIzaSyC9UFqZbMDfloFNxr4vvMXntCmJku74J_Q",
  authDomain: "svu-services-platform.firebaseapp.com",
  projectId: "svu-services-platform",
  storageBucket: "svu-services-platform.firebasestorage.app",
  messagingSenderId: "74837643611",
  appId: "1:74837643611:web:f17acbc30ac46c7788ca7e",
};

// 1. الفروع الدراسية الافتراضية
const DEFAULT_SVU_PROGRAMS = {
  tic: {
    name: "المعهد التقاني للحاسوب (TIC)",
    discountAmount: 0,
    offerNote: "",
  },
  ite: { name: "هندسة المعلوماتية (ITE)", discountAmount: 0, offerNote: "" },
  educ: {
    name: "دبلوم التأهيل التربوي (EDUC)",
    discountAmount: 0,
    offerNote: "",
  },
  ba: {
    name: "الإدارة والعلوم الإدارية (BA / BSCM)",
    discountAmount: 0,
    offerNote: "",
  },
  law: { name: "الحقوق (BL)", discountAmount: 0, offerNote: "" },
  media: { name: "الإعلام والاتصال (BMC)", discountAmount: 0, offerNote: "" },
  tourism: {
    name: "الإدارة السياحية والفندقية (BTHM)",
    discountAmount: 0,
    offerNote: "",
  },
  other: { name: "اختصاص آخر / دراسات عليا", discountAmount: 0, offerNote: "" },
};

const SVU_PROGRAMS = JSON.parse(JSON.stringify(DEFAULT_SVU_PROGRAMS));

// 2. الخدمات المتاحة وأسعارها الافتراضية
const DEFAULT_SVU_SERVICES = {
  assignment: {
    name: "حل الوظائف والتكليفات الفصلية",
    basePrice: 150000,
    description:
      "إنجاز الوظائف الفصلية لمختلف البرامج مع شرح وافٍ ومنهجية خالية من الانتحال العلمي.",
    icon: "bi-file-earmark-code",
    active: true,
  },
  project: {
    name: "حلقات البحث ومشاريع التخرج",
    basePrice: 600000,
    description:
      "إعداد متكامل لحلقات البحث ومشاريع التخرج من اختيار العنوان وبناء الكود أو الدراسة حتى التوثيق والعرض.",
    icon: "bi-journal-bookmark-fill",
    active: true,
  },
  arcgis: {
    name: "أعمال الخرائط وتطبيقات ArcGIS",
    basePrice: 250000,
    description:
      "تصميم الخرائط الرقمية، التحليل المكاني، وتطبيقات نظم المعلومات الجغرافية بدقة عالية.",
    icon: "bi-globe-americas",
    active: true,
  },
  atoz: {
    name: "متابعة وتنسيق شامل من A to Z",
    basePrice: 350000,
    description:
      "تسجيل المواد، متابعة المواعيد الامتحانية، تنسيق الكروبات، والخدمات الإدارية الكاملة طوال الفصل.",
    icon: "bi-kanban",
    active: true,
  },
};

const SVU_SERVICES = JSON.parse(JSON.stringify(DEFAULT_SVU_SERVICES));

// 3. طرق الدفع المعتمدة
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
    color: "#b45309",
    toastType: "warning",
    studentMsg: "تم استلام طلبك وهو الآن قيد المراجعة من قبل الفريق.",
  },
  paid: {
    label: "تم تأكيد الدفع",
    badgeClass: "badge-paid",
    step: 2,
    icon: "bi-credit-card-2-front-fill",
    color: "#0369a1",
    toastType: "info",
    studentMsg: "تم تأكيد استلام الدفعة بنجاح وسيتم المباشرة بالعمل قريباً.",
  },
  progress: {
    label: "قيد الإنجاز",
    badgeClass: "badge-progress",
    step: 3,
    icon: "bi-gear-wide-connected",
    color: "#1d4ed8",
    toastType: "info",
    studentMsg: "بدأ المختص بالعمل الفعلي على طلبك الآن!",
  },
  done: {
    label: "جاهز للاستلام",
    badgeClass: "badge-done",
    step: 4,
    icon: "bi-check-circle-fill",
    color: "#15803d",
    toastType: "success",
    studentMsg: "مبارك! طلبك أصبح جاهزاً للاستلام الآن من لوحة المتابعة.",
  },
  cancelled: {
    label: "ملغي من الطالب",
    badgeClass: "badge-cancelled",
    step: 0,
    icon: "bi-x-circle-fill",
    color: "#b91c1c",
    toastType: "danger",
    studentMsg: "تم تسجيل إلغاء الطلب في النظام.",
  },
};

/* =========================================================
   أدوات أرقام الدعم الفني وسعر الصرف والأفاتار والحسابات المالية الدقيقة
   ========================================================= */
function getSupportWhatsAppNumbers() {
  const list = [];
  const n1 = String(SVU_CONFIG.whatsappNumber || "").replace(/[^\d]/g, "");
  const n2 = String(SVU_CONFIG.whatsappNumber2 || "").replace(/[^\d]/g, "");

  if (n1) {
    list.push({
      number: n1,
      label: SVU_CONFIG.whatsappLabel1 || "الدعم والطلبات (الرقم الرئيسي)",
    });
  }
  if (n2 && n2 !== n1) {
    list.push({
      number: n2,
      label: SVU_CONFIG.whatsappLabel2 || "الدعم الفني (الرقم الثاني)",
    });
  }
  return list;
}

function convertSypToUsd(sypAmount, customRate) {
  const rate = Number(customRate || SVU_CONFIG.usdToSypRate || 0);
  const amount = Number(sypAmount || 0);
  if (!rate || rate <= 0 || amount <= 0) return 0;
  const rawUsd = amount / rate;
  const step = Number(SVU_CONFIG.usdRoundingStep || 0.01);
  if (step === 1) return Math.ceil(rawUsd);
  if (step === 0.5) return Math.ceil(rawUsd * 2) / 2;
  return Math.round(rawUsd * 100) / 100;
}

function convertUsdToSyp(usdAmount, customRate) {
  const rate = Number(customRate || SVU_CONFIG.usdToSypRate || 0);
  const usd = Number(usdAmount || 0);
  if (!rate || rate <= 0 || usd <= 0) return 0;
  return Math.round(usd * rate);
}

function formatUsdPrice(usdAmount) {
  const num = Number(usdAmount || 0);
  const isInt = Math.abs(num - Math.round(num)) < 0.001;
  return "$" + (isInt ? num.toFixed(0) : num.toFixed(2));
}

function formatDualPriceHtml(sypAmount, customRate) {
  const mainText = formatPrice(sypAmount);
  if (
    !SVU_CONFIG.exchangeRateEnabled ||
    !Number(SVU_CONFIG.usdToSypRate || 0)
  ) {
    return mainText;
  }
  const usd = convertSypToUsd(sypAmount, customRate);
  if (usd <= 0) return mainText;
  return (
    mainText +
    ' <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 ms-1" dir="ltr">≈ ' +
    formatUsdPrice(usd) +
    "</span>"
  );
}

function getStudentAvatarHtml(student, sizePx) {
  const size = Number(sizePx || 42);
  const stu = student || {};
  const radius = Math.round(size * 0.28);

  if (stu.avatarType === "photo" && stu.avatarValue) {
    return (
      '<img src="' +
      stu.avatarValue +
      '" alt="avatar" style="width:' +
      size +
      "px;height:" +
      size +
      "px;border-radius:" +
      radius +
      'px;object-fit:cover;flex-shrink:0;border:2px solid rgba(245,158,11,0.45);" />'
    );
  }

  if (stu.avatarType === "preset" && stu.avatarValue) {
    const preset = SVU_AVATAR_PRESETS.find(function (p) {
      return p.id === stu.avatarValue;
    });
    if (preset) {
      return (
        '<span style="width:' +
        size +
        "px;height:" +
        size +
        "px;border-radius:" +
        radius +
        "px;background:" +
        preset.bg +
        ";color:" +
        preset.color +
        ";display:inline-flex;align-items:center;justify-content:center;font-size:" +
        Math.round(size * 0.46) +
        'px;flex-shrink:0;box-shadow:0 3px 10px rgba(0,0,0,0.14);">' +
        '<i class="bi ' +
        preset.icon +
        '"></i></span>'
      );
    }
  }

  const nameClean = String(stu.fullName || "ط").trim();
  const initial = nameClean ? nameClean.charAt(0).toUpperCase() : "ط";
  return (
    '<span style="width:' +
    size +
    "px;height:" +
    size +
    "px;border-radius:" +
    radius +
    "px;background:linear-gradient(135deg,#0f2942,#163a5f);color:#f59e0b;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:" +
    Math.round(size * 0.44) +
    'px;flex-shrink:0;">' +
    initial +
    "</span>"
  );
}
function getAdminAvatarHtml(adminObj, sizePx) {
  const size = Number(sizePx || 36);
  const adm = adminObj || {};
  const radius = Math.round(size * 0.28);
  const isFounder = Boolean(adm.isFounder === true || adm.id === "OWNER-1");
  const isCoOwner = Boolean(adm.isOwner === true && !isFounder);
  const borderCol = isFounder
    ? "#f59e0b"
    : isCoOwner
      ? "#ef4444"
      : "rgba(59,130,246,0.55)";

  if (adm.avatarType === "photo" && adm.avatarValue) {
    return (
      '<img src="' +
      adm.avatarValue +
      '" alt="admin-avatar" style="width:' +
      size +
      "px;height:" +
      size +
      "px;border-radius:" +
      radius +
      "px;object-fit:cover;flex-shrink:0;border:2px solid " +
      borderCol +
      ';" />'
    );
  }

  if (adm.avatarType === "preset" && adm.avatarValue) {
    const preset = SVU_AVATAR_PRESETS.find(function (p) {
      return p.id === adm.avatarValue;
    });
    if (preset) {
      return (
        '<span style="width:' +
        size +
        "px;height:" +
        size +
        "px;border-radius:" +
        radius +
        "px;background:" +
        preset.bg +
        ";color:" +
        preset.color +
        ";border:2px solid " +
        borderCol +
        ";display:inline-flex;align-items:center;justify-content:center;font-size:" +
        Math.round(size * 0.45) +
        'px;flex-shrink:0;">' +
        '<i class="bi ' +
        preset.icon +
        '"></i></span>'
      );
    }
  }

  const nameClean = String(adm.name || "م").trim();
  const initial = nameClean ? nameClean.charAt(0).toUpperCase() : "م";
  const bg = isFounder
    ? "linear-gradient(135deg,#0f2942,#b45309)"
    : isCoOwner
      ? "linear-gradient(135deg,#7f1d1d,#dc2626)"
      : "linear-gradient(135deg,#0f2942,#1d4ed8)";
  return (
    '<span style="width:' +
    size +
    "px;height:" +
    size +
    "px;border-radius:" +
    radius +
    "px;background:" +
    bg +
    ";color:#fde68a;border:2px solid " +
    borderCol +
    ";display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:" +
    Math.round(size * 0.44) +
    'px;flex-shrink:0;">' +
    initial +
    "</span>"
  );
}
// المحرك المحاسبي الدقيق للطلبات (يدعم الدفع الكامل والعربون والطلبات القديمة بدقة 100%)
function getOrderFinancials(order) {
  if (!order) {
    return {
      totalPrice: 0,
      paidAmount: 0,
      remainingAmount: 0,
      isDepositPlan: false,
      depositPercent: 100,
      depositExpected: 0,
      isFullyPaid: false,
      isPartiallyPaid: false,
      isDownloadLocked: false,
      hasPendingSecondPayment: false,
      paymentStatus: "unpaid",
    };
  }

  const totalPrice = Math.max(0, Number(order.price || 0));
  const isDepositPlan = order.paymentPlan === "deposit";
  const depositPercent = isDepositPlan
    ? Math.min(90, Math.max(10, Number(order.depositPercent || 50)))
    : 100;
  const depositExpected = isDepositPlan
    ? Math.round((totalPrice * depositPercent) / 100)
    : totalPrice;

  let paidAmount = 0;
  if (typeof order.paidAmount === "number" && !isNaN(order.paidAmount)) {
    paidAmount = Math.max(0, Math.min(totalPrice, order.paidAmount));
  } else if (["paid", "progress", "done"].includes(order.status)) {
    // توافق تام مع الطلبات القديمة قبل إضافة نظام العربون
    paidAmount = totalPrice;
  }

  const remainingAmount = Math.max(0, totalPrice - paidAmount);
  const isCancelled = order.status === "cancelled";
  const isFullyPaid =
    !isCancelled &&
    totalPrice >= 0 &&
    remainingAmount === 0 &&
    (paidAmount > 0 || totalPrice === 0);
  const isPartiallyPaid = !isCancelled && paidAmount > 0 && remainingAmount > 0;
  const hasPendingSecondPayment =
    !isCancelled &&
    remainingAmount > 0 &&
    order.secondPaymentStatus === "pending";

  const isDownloadLocked =
    order.status === "done" &&
    remainingAmount > 0 &&
    !Boolean(order.unlockDownloadOverride);

  let paymentStatus = "unpaid";
  if (isFullyPaid) paymentStatus = "paid";
  else if (isPartiallyPaid) paymentStatus = "partial";

  return {
    totalPrice: totalPrice,
    paidAmount: paidAmount,
    remainingAmount: remainingAmount,
    isDepositPlan: isDepositPlan,
    depositPercent: depositPercent,
    depositExpected: depositExpected,
    isFullyPaid: isFullyPaid,
    isPartiallyPaid: isPartiallyPaid,
    isDownloadLocked: isDownloadLocked,
    hasPendingSecondPayment: hasPendingSecondPayment,
    paymentStatus: paymentStatus,
  };
}

/* =========================================================
   الكاش المحلي الفوري للهوية البصرية (Zero-Flicker Cache)
   ========================================================= */
function _saveLocalCatalogCache() {
  try {
    const brandData = {
      brandName: SVU_CONFIG.brandName,
      whatsappNumber: SVU_CONFIG.whatsappNumber,
      whatsappNumber2: SVU_CONFIG.whatsappNumber2,
      currency: SVU_CONFIG.currency,
    };
    localStorage.setItem(SVU_BRAND_CACHE_KEY, JSON.stringify(brandData));

    const catalogData = {
      config: SVU_CONFIG,
      programs: SVU_PROGRAMS,
      services: SVU_SERVICES,
      faqs: SVU_FAQS,
      coupons: SVU_COUPONS,
    };
    localStorage.setItem(SVU_CATALOG_CACHE_KEY, JSON.stringify(catalogData));
  } catch (e) {}
}

function _hydrateFromLocalCache() {
  try {
    const rawCatalog = localStorage.getItem(SVU_CATALOG_CACHE_KEY);
    if (rawCatalog) {
      const parsed = JSON.parse(rawCatalog);
      _applyCatalogSnapshot(parsed, true);
    }
  } catch (e) {}
}

/* =========================================================
   إدارة الكتالوج الديناميكي (الخدمات + الأفرع + الأسئلة + الكوبونات + الفريق)
   ========================================================= */
function _replaceObjectContents(targetObj, sourceObj) {
  Object.keys(targetObj).forEach(function (k) {
    delete targetObj[k];
  });
  Object.entries(sourceObj || {}).forEach(function (entry) {
    targetObj[entry[0]] = entry[1];
  });
}

function _normalizeAdminObject(a) {
  const isFounder = Boolean(a && (a.isFounder === true || a.id === "OWNER-1"));
  const isOwner = Boolean(isFounder || (a && a.isOwner === true));
  const perms = Object.assign(
    {},
    DEFAULT_MEMBER_PERMISSIONS,
    a && a.permissions ? a.permissions : {},
  );
  if (isOwner) {
    Object.keys(perms).forEach(function (k) {
      perms[k] = k === "ordersScope" ? "all" : true;
    });
  }
  return {
    id: a.id || "ADM-" + Date.now().toString().slice(-5),
    name: a.name || "مشرف",
    username: a.username || "",
    password: a.password || "",
    isOwner: isOwner,
    isFounder: isFounder,
    active: isFounder ? true : a.active !== false,
    avatarType: a.avatarType || "initials",
    avatarValue: a.avatarValue || "",
    permissions: perms,
    createdAt: a.createdAt || new Date().toISOString(),
  };
}

function _applyCatalogSnapshot(data, skipLocalSave) {
  if (!data || typeof data !== "object") return;

  if (data.config && typeof data.config === "object") {
    const c = data.config;
    SVU_CONFIG.brandName = c.brandName || DEFAULT_SVU_CONFIG.brandName;
    SVU_CONFIG.whatsappNumber =
      c.whatsappNumber || DEFAULT_SVU_CONFIG.whatsappNumber;
    SVU_CONFIG.whatsappLabel1 =
      typeof c.whatsappLabel1 === "string" && c.whatsappLabel1.trim()
        ? c.whatsappLabel1.trim()
        : DEFAULT_SVU_CONFIG.whatsappLabel1;
    SVU_CONFIG.whatsappNumber2 =
      typeof c.whatsappNumber2 === "string"
        ? c.whatsappNumber2.trim()
        : DEFAULT_SVU_CONFIG.whatsappNumber2;
    SVU_CONFIG.whatsappLabel2 =
      typeof c.whatsappLabel2 === "string" && c.whatsappLabel2.trim()
        ? c.whatsappLabel2.trim()
        : DEFAULT_SVU_CONFIG.whatsappLabel2;
    SVU_CONFIG.whatsappChannel =
      typeof c.whatsappChannel === "string"
        ? c.whatsappChannel
        : DEFAULT_SVU_CONFIG.whatsappChannel;
    SVU_CONFIG.currency = c.currency || DEFAULT_SVU_CONFIG.currency;
    SVU_CONFIG.urgentFee =
      typeof c.urgentFee !== "undefined"
        ? Number(c.urgentFee)
        : DEFAULT_SVU_CONFIG.urgentFee;
    SVU_CONFIG.urgentDays =
      typeof c.urgentDays !== "undefined"
        ? Number(c.urgentDays)
        : DEFAULT_SVU_CONFIG.urgentDays;
    SVU_CONFIG.globalDiscount =
      typeof c.globalDiscount !== "undefined" ? Number(c.globalDiscount) : 0;
    SVU_CONFIG.globalDiscountNote = c.globalDiscountNote || "";
    SVU_CONFIG.showOfferBanner = Boolean(c.showOfferBanner);
    SVU_CONFIG.offerBannerBadge =
      c.offerBannerBadge || DEFAULT_SVU_CONFIG.offerBannerBadge;
    SVU_CONFIG.offerBannerTitle =
      c.offerBannerTitle || DEFAULT_SVU_CONFIG.offerBannerTitle;
    SVU_CONFIG.offerBannerDesc =
      c.offerBannerDesc || DEFAULT_SVU_CONFIG.offerBannerDesc;
    SVU_CONFIG.servicesSectionTitle =
      typeof c.servicesSectionTitle === "string" &&
      c.servicesSectionTitle.trim()
        ? c.servicesSectionTitle
        : DEFAULT_SVU_CONFIG.servicesSectionTitle;
    SVU_CONFIG.servicesSectionSubtitle =
      typeof c.servicesSectionSubtitle === "string"
        ? c.servicesSectionSubtitle
        : DEFAULT_SVU_CONFIG.servicesSectionSubtitle;
    SVU_CONFIG.exchangeRateEnabled =
      typeof c.exchangeRateEnabled !== "undefined"
        ? Boolean(c.exchangeRateEnabled)
        : DEFAULT_SVU_CONFIG.exchangeRateEnabled;
    SVU_CONFIG.usdToSypRate =
      typeof c.usdToSypRate !== "undefined" && Number(c.usdToSypRate) > 0
        ? Number(c.usdToSypRate)
        : DEFAULT_SVU_CONFIG.usdToSypRate;
    SVU_CONFIG.usdRoundingStep =
      typeof c.usdRoundingStep !== "undefined" && Number(c.usdRoundingStep) > 0
        ? Number(c.usdRoundingStep)
        : DEFAULT_SVU_CONFIG.usdRoundingStep;
    SVU_CONFIG.exchangeRateNote =
      typeof c.exchangeRateNote === "string"
        ? c.exchangeRateNote
        : DEFAULT_SVU_CONFIG.exchangeRateNote;
    SVU_CONFIG.exchangeRateUpdatedAt = c.exchangeRateUpdatedAt || "";
    SVU_CONFIG.couponsEnabled =
      typeof c.couponsEnabled !== "undefined"
        ? Boolean(c.couponsEnabled)
        : DEFAULT_SVU_CONFIG.couponsEnabled;
    SVU_CONFIG.depositSystemEnabled =
      typeof c.depositSystemEnabled !== "undefined"
        ? Boolean(c.depositSystemEnabled)
        : DEFAULT_SVU_CONFIG.depositSystemEnabled;
    SVU_CONFIG.appVersion =
      typeof c.appVersion === "string" && c.appVersion.trim()
        ? c.appVersion.trim()
        : DEFAULT_SVU_CONFIG.appVersion;
    SVU_CONFIG.appUpdateNotice =
      typeof c.appUpdateNotice === "string"
        ? c.appUpdateNotice.trim()
        : DEFAULT_SVU_CONFIG.appUpdateNotice;
    SVU_CONFIG.apkDownloadUrl =
      typeof c.apkDownloadUrl === "string" && c.apkDownloadUrl.trim()
        ? c.apkDownloadUrl.trim()
        : DEFAULT_SVU_CONFIG.apkDownloadUrl;
    SVU_CONFIG.oneSignalAppId =
      typeof c.oneSignalAppId === "string"
        ? c.oneSignalAppId.trim()
        : DEFAULT_SVU_CONFIG.oneSignalAppId;
    SVU_CONFIG.oneSignalRestKey =
      typeof c.oneSignalRestKey === "string"
        ? c.oneSignalRestKey.trim()
        : DEFAULT_SVU_CONFIG.oneSignalRestKey;
  }

  if (data.programs && typeof data.programs === "object") {
    _replaceObjectContents(SVU_PROGRAMS, data.programs);
  }

  if (data.services && typeof data.services === "object") {
    _replaceObjectContents(SVU_SERVICES, data.services);
  }

  if (Array.isArray(data.faqs)) {
    SVU_FAQS.length = 0;
    data.faqs.forEach(function (item, idx) {
      if (!item || !item.question) return;
      SVU_FAQS.push({
        id: item.id || "faq_" + (idx + 1),
        question: String(item.question || "").trim(),
        answer: String(item.answer || "").trim(),
      });
    });
  }

  if (Array.isArray(data.coupons)) {
    SVU_COUPONS.length = 0;
    data.coupons.forEach(function (cp) {
      if (!cp || !cp.code) return;
      SVU_COUPONS.push({
        id: cp.id || "CPN-" + Date.now().toString(36),
        code: String(cp.code || "")
          .trim()
          .toUpperCase(),
        type: cp.type === "percent" ? "percent" : "fixed",
        value: Number(cp.value || 0),
        minOrderAmount: Number(cp.minOrderAmount || 0),
        startDate: cp.startDate || "",
        endDate: cp.endDate || "",
        maxTotalUses: Number(cp.maxTotalUses || 0), // 0 = غير محدود
        maxUsesPerStudent: Number(cp.maxUsesPerStudent || 1),
        usedCount: Number(cp.usedCount || 0),
        usedByStudentIds: Array.isArray(cp.usedByStudentIds)
          ? cp.usedByStudentIds
          : [],
        active: cp.active !== false,
        visible: cp.visible !== false,
        note: String(cp.note || "").trim(),
        createdAt: cp.createdAt || new Date().toISOString(),
      });
    });
  }

  if (Array.isArray(data.admins) && data.admins.length > 0) {
    const normalized = data.admins.map(_normalizeAdminObject);
    const hasFounder = normalized.some(function (x) {
      return x.isFounder === true;
    });
    if (!hasFounder) {
      const firstOwner =
        normalized.find(function (x) {
          return x.isOwner === true;
        }) || normalized[0];
      firstOwner.isOwner = true;
      firstOwner.isFounder = true;
      firstOwner.active = true;
    }
    _adminsCache = normalized;
  }

  if (!skipLocalSave) {
    _saveLocalCatalogCache();
  }
}

// استدعاء الكاش المحلي فوراً قبل الاتصال بالسيرفر (صفر وميض)
_hydrateFromLocalCache();

const SVU_CATALOG = {
  getSnapshot() {
    return {
      config: JSON.parse(JSON.stringify(SVU_CONFIG)),
      programs: JSON.parse(JSON.stringify(SVU_PROGRAMS)),
      services: JSON.parse(JSON.stringify(SVU_SERVICES)),
      faqs: JSON.parse(JSON.stringify(SVU_FAQS)),
      coupons: JSON.parse(JSON.stringify(SVU_COUPONS)),
      admins: JSON.parse(JSON.stringify(_adminsCache)),
    };
  },

  async saveAll() {
    const payload = Object.assign({}, this.getSnapshot(), {
      updatedAt: new Date().toISOString(),
    });
    _saveLocalCatalogCache();
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("catalog")
        .set(payload);
    }
    window.dispatchEvent(new CustomEvent("svu:catalog-updated"));
    return payload;
  },

  getActiveServices() {
    return Object.entries(SVU_SERVICES).filter(function (entry) {
      return entry[1] && entry[1].active !== false;
    });
  },

  generateKey(prefix) {
    const p = prefix || "item";
    return (
      p +
      "_" +
      Date.now().toString(36) +
      "_" +
      Math.random().toString(36).slice(2, 5)
    );
  },
};

/* =========================================================
   محرك أكواد الحسم (الكوبونات الترويجية - SVU_COUPONS_MANAGER)
   ========================================================= */
const SVU_COUPONS_MANAGER = {
  getAll() {
    return SVU_COUPONS;
  },

  getLocalTodayIso() {
    const d = new Date();
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  },

  validate(rawCode, student, orderSubtotal) {
    if (!SVU_CONFIG.couponsEnabled) {
      return { ok: false, error: "أكواد الحسم متوقفة حالياً من إدارة المنصة." };
    }

    const code = String(rawCode || "")
      .trim()
      .toUpperCase();
    if (!code) {
      return { ok: false, error: "يرجى إدخال كود الحسم أولاً." };
    }

    const coupon = SVU_COUPONS.find(function (c) {
      return String(c.code || "").toUpperCase() === code;
    });

    if (!coupon || coupon.active === false || coupon.visible === false) {
      return { ok: false, error: "كود الحسم غير صالح أو غير متاح حالياً." };
    }

    const today = this.getLocalTodayIso();
    if (coupon.startDate && today < coupon.startDate) {
      return {
        ok: false,
        error: "هذا الكود لم يبدأ بعد (يبدأ بتاريخ " + coupon.startDate + ").",
      };
    }
    if (coupon.endDate && today > coupon.endDate) {
      return {
        ok: false,
        error: "انتهت صلاحية كود الحسم هذا بتاريخ " + coupon.endDate + ".",
      };
    }

    if (
      coupon.maxTotalUses > 0 &&
      Number(coupon.usedCount || 0) >= coupon.maxTotalUses
    ) {
      return {
        ok: false,
        error: "تم استنفاد العدد الأقصى للطلبات المسموحة لهذا الكود.",
      };
    }

    if (student && coupon.maxUsesPerStudent > 0) {
      const stuKey = student.id || student.studentId;
      const usedByThis = (coupon.usedByStudentIds || []).filter(function (id) {
        return id === stuKey;
      }).length;
      if (usedByThis >= coupon.maxUsesPerStudent) {
        return {
          ok: false,
          error: "لقد استخدمت كود الحسم هذا الحد الأقصى المسموح به لحسابك.",
        };
      }
    }

    const subtotal = Math.max(0, Number(orderSubtotal || 0));
    if (coupon.minOrderAmount > 0 && subtotal < coupon.minOrderAmount) {
      return {
        ok: false,
        error:
          "الحد الأدنى لقيمة الطلب للاستفادة من هذا الكود هو " +
          formatPrice(coupon.minOrderAmount) +
          ".",
      };
    }

    let discountAmount = 0;
    if (coupon.type === "percent") {
      const pct = Math.min(100, Math.max(0, Number(coupon.value || 0)));
      discountAmount = Math.round((subtotal * pct) / 100);
    } else {
      discountAmount = Math.min(
        subtotal,
        Math.max(0, Number(coupon.value || 0)),
      );
    }

    return {
      ok: true,
      coupon: coupon,
      discountAmount: discountAmount,
      label:
        coupon.type === "percent"
          ? "كود " + coupon.code + " (-" + coupon.value + "%)"
          : "كود " + coupon.code + " (-" + formatPrice(coupon.value) + ")",
    };
  },

  async recordUsage(rawCode, student) {
    const code = String(rawCode || "")
      .trim()
      .toUpperCase();
    if (!code) return;
    const idx = SVU_COUPONS.findIndex(function (c) {
      return String(c.code || "").toUpperCase() === code;
    });
    if (idx === -1) return;

    SVU_COUPONS[idx].usedCount = Number(SVU_COUPONS[idx].usedCount || 0) + 1;
    if (student) {
      const stuKey = student.id || student.studentId;
      if (!Array.isArray(SVU_COUPONS[idx].usedByStudentIds)) {
        SVU_COUPONS[idx].usedByStudentIds = [];
      }
      SVU_COUPONS[idx].usedByStudentIds.push(stuKey);
    }

    try {
      await SVU_CATALOG.saveAll();
    } catch (e) {
      console.error("Record coupon usage error:", e);
    }
  },

  async saveCoupon(data) {
    const code = String(data.code || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    if (!code || code.length < 2) {
      return { ok: false, error: "يرجى كتابة كود حسم صحيح (حرفين فأكثر)." };
    }
    const val = Number(data.value || 0);
    if (val <= 0) {
      return { ok: false, error: "يرجى إدخال قيمة حسم أكبر من صفر." };
    }
    if (data.type === "percent" && val > 100) {
      return { ok: false, error: "نسبة الحسم لا يمكن أن تتجاوز 100%." };
    }

    const dup = SVU_COUPONS.find(function (c) {
      return c.id !== data.id && c.code.toUpperCase() === code;
    });
    if (dup) {
      return { ok: false, error: "يوجد كود حسم بنفس الاسم مسبقاً." };
    }

    if (data.id) {
      const idx = SVU_COUPONS.findIndex(function (c) {
        return c.id === data.id;
      });
      if (idx === -1) return { ok: false, error: "الكود غير موجود." };
      SVU_COUPONS[idx] = Object.assign({}, SVU_COUPONS[idx], {
        code: code,
        type: data.type === "percent" ? "percent" : "fixed",
        value: val,
        minOrderAmount: Number(data.minOrderAmount || 0),
        startDate: data.startDate || "",
        endDate: data.endDate || "",
        maxTotalUses: Number(data.maxTotalUses || 0),
        maxUsesPerStudent: Number(data.maxUsesPerStudent || 1),
        active: data.active !== false,
        visible: data.visible !== false,
        note: String(data.note || "").trim(),
      });
    } else {
      SVU_COUPONS.unshift({
        id: "CPN-" + Date.now().toString(36),
        code: code,
        type: data.type === "percent" ? "percent" : "fixed",
        value: val,
        minOrderAmount: Number(data.minOrderAmount || 0),
        startDate: data.startDate || "",
        endDate: data.endDate || "",
        maxTotalUses: Number(data.maxTotalUses || 0),
        maxUsesPerStudent: Number(data.maxUsesPerStudent || 1),
        usedCount: 0,
        usedByStudentIds: [],
        active: data.active !== false,
        visible: data.visible !== false,
        note: String(data.note || "").trim(),
        createdAt: new Date().toISOString(),
      });
    }

    await SVU_CATALOG.saveAll();
    return { ok: true };
  },

  async toggleVisibility(couponId) {
    const idx = SVU_COUPONS.findIndex(function (c) {
      return c.id === couponId;
    });
    if (idx === -1) return { ok: false };
    const nextState = !(SVU_COUPONS[idx].active && SVU_COUPONS[idx].visible);
    SVU_COUPONS[idx].active = nextState;
    SVU_COUPONS[idx].visible = nextState;
    await SVU_CATALOG.saveAll();
    return { ok: true, active: nextState, coupon: SVU_COUPONS[idx] };
  },

  async deleteCoupon(couponId) {
    const idx = SVU_COUPONS.findIndex(function (c) {
      return c.id === couponId;
    });
    if (idx === -1) return { ok: false };
    SVU_COUPONS.splice(idx, 1);
    await SVU_CATALOG.saveAll();
    return { ok: true };
  },
};

/* =========================================================
   نظام المالك المؤسّس + المالك الشريك + الفريق والصلاحيات (SVU_ADMIN_AUTH)
   ========================================================= */
const SVU_ADMIN_AUTH = {
  SESSION_KEY: "svu_current_admin_id_v3",

  getAdmins() {
    return _adminsCache;
  },

  getActiveAdmins() {
    return _adminsCache.filter(function (a) {
      return a.active !== false;
    });
  },

  getFounder() {
    return (
      _adminsCache.find(function (a) {
        return a.isFounder === true || a.id === "OWNER-1";
      }) || _adminsCache[0]
    );
  },

  getOwner() {
    return this.getFounder();
  },

  isFounder(adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    return Boolean(
      admin && (admin.isFounder === true || admin.id === "OWNER-1"),
    );
  },

  isCoOwner(adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    return Boolean(admin && admin.isOwner === true && !this.isFounder(admin));
  },

  isOwner(adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    return Boolean(
      admin && (admin.isOwner === true || admin.isFounder === true),
    );
  },

  getRoleInfo(adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    if (this.isFounder(admin)) {
      return {
        label: "المالك المؤسّس",
        icon: "bi-award-fill",
        badgeClass: "bg-warning text-dark border border-warning",
        isFounder: true,
        isCoOwner: false,
      };
    }
    if (this.isCoOwner(admin)) {
      return {
        label: "مالك شريك",
        icon: "bi-shield-fill-check",
        badgeClass: "bg-danger text-white",
        isFounder: false,
        isCoOwner: true,
      };
    }
    return {
      label: "مشرف",
      icon: "bi-person-badge-fill",
      badgeClass: "bg-primary text-white",
      isFounder: false,
      isCoOwner: false,
    };
  },

  login(username, password) {
    const cleanUser = String(username || "")
      .trim()
      .toLowerCase();
    const found = this.getAdmins().find(function (a) {
      return String(a.username || "").toLowerCase() === cleanUser;
    });

    if (!found || found.password !== password) {
      return { ok: false, error: "اسم المستخدم أو كلمة المرور غير صحيحة." };
    }

    if (found.active === false) {
      return {
        ok: false,
        error: "تم إيقاف هذا الحساب من قبل المالك المؤسّس للمنصة.",
      };
    }

    sessionStorage.setItem(this.SESSION_KEY, found.id);
    return { ok: true, admin: found };
  },

  logout() {
    sessionStorage.removeItem(this.SESSION_KEY);
  },

  getCurrentAdmin() {
    const adminId = sessionStorage.getItem(this.SESSION_KEY);
    if (!adminId) return null;

    const found =
      this.getAdmins().find(function (a) {
        return a.id === adminId;
      }) || null;

    if (!found || found.active === false) {
      if (SVU_CLOUD.isReady) this.logout();
      return null;
    }
    return found;
  },

  hasPermission(permKey, adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin) return false;
    if (permKey === "founderOnly") {
      return this.isFounder(admin);
    }
    if (permKey === "manageTeam") {
      return this.isOwner(admin);
    }
    if (this.isOwner(admin)) return true;
    return Boolean(admin.permissions && admin.permissions[permKey]);
  },

  getOrdersScope(adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin) return "assigned";
    if (this.isOwner(admin)) return "all";
    if (admin.permissions && admin.permissions.ordersScope === "all") {
      return "all";
    }
    return "assigned";
  },

  canSeeOrder(order, adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin || !order) return false;
    if (this.isOwner(admin)) return true;
    if (this.getOrdersScope(admin) === "all") return true;
    return order.assignedAdminId === admin.id;
  },

  getVisibleOrders(adminObj) {
    const self = this;
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin) return [];
    if (this.isOwner(admin) || this.getOrdersScope(admin) === "all") {
      return SVU_DB.getOrders();
    }
    return SVU_DB.getOrders().filter(function (o) {
      return self.canSeeOrder(o, admin);
    });
  },
  async updateAdminAvatar(targetAdminId, avatarType, avatarValue) {
    const current = this.getCurrentAdmin();
    if (!current) {
      return { ok: false, error: "يرجى تسجيل الدخول أولاً." };
    }

    const targetId = targetAdminId || current.id;
    const list = JSON.parse(JSON.stringify(_adminsCache));
    const idx = list.findIndex(function (a) {
      return a.id === targetId;
    });
    if (idx === -1) return { ok: false, error: "الحساب غير موجود." };

    const target = list[idx];
    const isSelf = target.id === current.id;

    if (!isSelf) {
      if (!this.isOwner(current)) {
        return { ok: false, error: "يمكنك تغيير صورتك الشخصية فقط." };
      }
      if (target.isFounder === true || target.id === "OWNER-1") {
        return {
          ok: false,
          error: "حساب المالك المؤسّس محمي ولا يمكن تعديل صورته من حساب آخر.",
        };
      }
      if (target.isOwner === true && !this.isFounder(current)) {
        return {
          ok: false,
          error: "فقط المالك المؤسّس يمكنه تعديل صورة المالك الشريك.",
        };
      }
    }

    list[idx].avatarType = avatarType || "initials";
    list[idx].avatarValue = avatarValue || "";

    _adminsCache = list;
    await SVU_CATALOG.saveAll();
    return { ok: true, admin: list[idx] };
  },

  async saveOwnerCredentials(data) {
    const current = this.getCurrentAdmin();
    if (!current || !this.isOwner(current)) {
      return { ok: false, error: "غير مصرّح لك بتعديل بيانات هذا الحساب." };
    }

    const cleanName = String(data.name || "").trim();
    const cleanUser = String(data.username || "").trim();
    const cleanPass = String(data.password || "");

    if (!cleanName || !cleanUser || !cleanPass) {
      return {
        ok: false,
        error: "يرجى تعبئة الاسم واسم المستخدم وكلمة المرور.",
      };
    }
    if (cleanPass.length < 4) {
      return {
        ok: false,
        error: "يجب أن تكون كلمة المرور 4 أحرف أو أرقام على الأقل.",
      };
    }

    const list = JSON.parse(JSON.stringify(_adminsCache));
    // المالك يعدّل حسابه الشخصي فقط (فلا يستطيع المالك الشريك أبداً تعديل حساب المالك المؤسّس)
    const targetIdx = list.findIndex(function (a) {
      return a.id === current.id;
    });
    if (targetIdx === -1) return { ok: false, error: "الحساب غير موجود." };

    const duplicate = list.find(function (a, i) {
      return (
        i !== targetIdx &&
        String(a.username || "").toLowerCase() === cleanUser.toLowerCase()
      );
    });
    if (duplicate) {
      return { ok: false, error: "اسم المستخدم هذا مستخدم لحساب آخر." };
    }

    list[targetIdx].name = cleanName;
    list[targetIdx].username = cleanUser;
    list[targetIdx].password = cleanPass;

    _adminsCache = list;
    await SVU_CATALOG.saveAll();
    return { ok: true, admin: list[targetIdx] };
  },

  async saveTeamMember(data) {
    const current = this.getCurrentAdmin();
    if (!this.isOwner(current)) {
      return { ok: false, error: "فقط مالك المنصة يمكنه إدارة حسابات الفريق." };
    }

    const cleanName = String(data.name || "").trim();
    const cleanUser = String(data.username || "").trim();
    const cleanPass = String(data.password || "");
    const wantsCoOwner = Boolean(data.isCoOwner === true);

    if (wantsCoOwner && !this.isFounder(current)) {
      return {
        ok: false,
        error: "إضافة أو تعديل «مالك شريك» محصورة بالمالك المؤسّس فقط.",
      };
    }

    if (!cleanName || !cleanUser || !cleanPass) {
      return {
        ok: false,
        error: "يرجى تعبئة الاسم واسم المستخدم وكلمة المرور.",
      };
    }
    if (cleanPass.length < 4) {
      return {
        ok: false,
        error: "يجب أن تكون كلمة المرور 4 أحرف أو أرقام على الأقل.",
      };
    }

    const list = JSON.parse(JSON.stringify(_adminsCache));
    const duplicate = list.find(function (a) {
      return (
        a.id !== data.id &&
        String(a.username || "").toLowerCase() === cleanUser.toLowerCase()
      );
    });
    if (duplicate) {
      return { ok: false, error: "اسم المستخدم مستخدم مسبقاً لحساب آخر." };
    }

    const cleanPerms = Object.assign(
      {},
      DEFAULT_MEMBER_PERMISSIONS,
      data.permissions || {},
    );
    if (wantsCoOwner) {
      Object.keys(cleanPerms).forEach(function (k) {
        cleanPerms[k] = k === "ordersScope" ? "all" : true;
      });
    }

    if (data.id) {
      const idx = list.findIndex(function (a) {
        return a.id === data.id;
      });
      if (idx === -1) return { ok: false, error: "الحساب غير موجود." };
      if (list[idx].isFounder === true || list[idx].id === "OWNER-1") {
        return {
          ok: false,
          error: "لا يمكن تعديل حساب المالك المؤسّس من هذه القائمة.",
        };
      }
      if (list[idx].isOwner === true && !this.isFounder(current)) {
        return {
          ok: false,
          error: "فقط المالك المؤسّس يمكنه تعديل حساب مالك شريك.",
        };
      }

      list[idx] = Object.assign({}, list[idx], {
        name: cleanName,
        username: cleanUser,
        password: cleanPass,
        isOwner: wantsCoOwner,
        isFounder: false,
        active: data.active !== false,
        permissions: cleanPerms,
      });
    } else {
      list.push({
        id:
          (wantsCoOwner ? "COOWNER-" : "ADM-") +
          Date.now().toString().slice(-5),
        name: cleanName,
        username: cleanUser,
        password: cleanPass,
        isOwner: wantsCoOwner,
        isFounder: false,
        active: data.active !== false,
        permissions: cleanPerms,
        createdAt: new Date().toISOString(),
      });
    }

    _adminsCache = list;
    await SVU_CATALOG.saveAll();
    return { ok: true };
  },

  async toggleTeamMemberActive(adminId) {
    const current = this.getCurrentAdmin();
    if (!this.isOwner(current)) {
      return { ok: false, error: "صلاحية محصورة بمالك المنصة فقط." };
    }
    const list = JSON.parse(JSON.stringify(_adminsCache));
    const idx = list.findIndex(function (a) {
      return a.id === adminId;
    });
    if (idx === -1) return { ok: false, error: "الحساب غير موجود." };
    if (list[idx].isFounder === true || list[idx].id === "OWNER-1") {
      return {
        ok: false,
        error: "حساب المالك المؤسّس محمي ولا يمكن إيقافه أبداً.",
      };
    }
    if (list[idx].isOwner === true && !this.isFounder(current)) {
      return {
        ok: false,
        error: "فقط المالك المؤسّس يمكنه إيقاف حساب مالك شريك.",
      };
    }

    list[idx].active = list[idx].active === false ? true : false;
    _adminsCache = list;
    await SVU_CATALOG.saveAll();
    return { ok: true, admin: list[idx] };
  },

  async deleteTeamMember(adminId) {
    const current = this.getCurrentAdmin();
    if (!this.isOwner(current)) {
      return { ok: false, error: "صلاحية محصورة بمالك المنصة فقط." };
    }
    const target = _adminsCache.find(function (a) {
      return a.id === adminId;
    });
    if (!target) return { ok: false, error: "الحساب غير موجود." };
    if (target.isFounder === true || target.id === "OWNER-1") {
      return {
        ok: false,
        error: "حساب المالك المؤسّس محمي ولا يمكن حذفه أبداً.",
      };
    }
    if (target.isOwner === true && !this.isFounder(current)) {
      return {
        ok: false,
        error: "فقط المالك المؤسّس يمكنه حذف حساب مالك شريك.",
      };
    }

    _adminsCache = _adminsCache.filter(function (a) {
      return a.id !== adminId;
    });
    await SVU_CATALOG.saveAll();
    return { ok: true };
  },
};

/* =========================================================
   محرك الإشعارات بالخلفية (OneSignal + إشعارات النظام المحلية)
   ========================================================= */
const SVU_PUSH = {
  initialized: false,

  init() {
    if (this.initialized) return;
    const appId = SVU_CONFIG.oneSignalAppId;
    if (!appId) return;

    this.initialized = true;
    window.OneSignalDeferred = window.OneSignalDeferred || [];

    if (!document.getElementById("svuOneSignalSdkScript")) {
      const script = document.createElement("script");
      script.id = "svuOneSignalSdkScript";
      script.src =
        "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
      script.defer = true;
      document.head.appendChild(script);
    }

    window.OneSignalDeferred.push(async function (OneSignal) {
      try {
        await OneSignal.init({
          appId: appId,
          allowLocalhostAsSecureOrigin: true,
          notifyButton: { enable: false },
        });
        SVU_PUSH.syncCurrentIdentity();
      } catch (err) {
        console.log("OneSignal init skipped:", err);
      }
    });
  },

  syncCurrentIdentity() {
    if (!SVU_CONFIG.oneSignalAppId) return;
    const isAdminPage = Boolean(document.getElementById("adminLockScreen"));
    const admin = isAdminPage ? SVU_ADMIN_AUTH.getCurrentAdmin() : null;
    const student = !isAdminPage ? SVU_AUTH.getCurrentStudent() : null;

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function (OneSignal) {
      try {
        if (admin) {
          await OneSignal.login("admin_" + admin.id);
          OneSignal.User.addTag("role", "admin");
        } else if (student) {
          await OneSignal.login("student_" + student.id);
          OneSignal.User.addTag("role", "student");
        }
      } catch (err) {}
    });
  },

  async requestPermission() {
    if (SVU_CONFIG.oneSignalAppId && window.OneSignalDeferred) {
      window.OneSignalDeferred.push(async function (OneSignal) {
        try {
          await OneSignal.Notifications.requestPermission();
        } catch (e) {}
      });
    } else if (
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      try {
        await Notification.requestPermission();
      } catch (e) {}
    }
  },

  async sendRemotePush(options) {
    const appId = SVU_CONFIG.oneSignalAppId;
    const restKey = SVU_CONFIG.oneSignalRestKey;
    if (!appId || !restKey) return false;

    const body = {
      app_id: appId,
      headings: { ar: options.title, en: options.title },
      contents: { ar: options.message, en: options.message },
      url: options.url || window.location.origin + window.location.pathname,
    };

    if (options.targetExternalId) {
      body.include_aliases = { external_id: [options.targetExternalId] };
      body.target_channel = "push";
    } else if (options.roleTag) {
      body.filters = [
        { field: "tag", key: "role", relation: "=", value: options.roleTag },
      ];
    } else {
      return false;
    }

    try {
      const res = await fetch("https://api.onesignal.com/notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: "Key " + restKey,
        },
        body: JSON.stringify(body),
      });
      return res.ok;
    } catch (err) {
      console.log("OneSignal push error:", err);
      return false;
    }
  },

  sendSystemNotification(title, body, targetUrl, isAdminIcon) {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return;
    }
    const iconPath = isAdminIcon
      ? "assets/icon/admin-icon-192.png"
      : "assets/icon/icon-192.png";
    const opts = {
      body: body,
      icon: iconPath,
      badge: iconPath,
      vibrate: [180, 90, 180],
      data: { url: targetUrl || "./student-dashboard.html" },
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then(function (reg) {
          reg.showNotification(title, opts);
        })
        .catch(function () {
          try {
            new Notification(title, opts);
          } catch (e) {}
        });
    } else {
      try {
        new Notification(title, opts);
      } catch (e) {}
    }
  },
};

/* =========================================================
   مركز الإشعارات الدائم (محفوظ داخل payment_settings لضمان العمل الفوري 100%)
   ========================================================= */
let _adminNotificationsCache = [];
let _studentNotificationsCache = [];
let _prevStudentNotifIds = {};
let _studentNotifsInitialized = false;

const SVU_NOTIFICATIONS = {
  STUDENT_READ_KEY_PREFIX: "svu_stu_notif_read_v1_",
  STUDENT_DISMISS_KEY_PREFIX: "svu_stu_notif_dismiss_v1_",

  // --- 1. إشعارات لوحة التحكم الدائمة (لا تُحذف إلا يدوياً من الأدمن) ---
  getAdminLogs() {
    return _adminNotificationsCache;
  },

  getAdminUnreadCount() {
    return _adminNotificationsCache.filter(function (n) {
      return !n.read;
    }).length;
  },

  async _persistAdminLogs() {
    const trimmed = _adminNotificationsCache.slice(0, 200);
    _adminNotificationsCache = trimmed;
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("admin_notifications")
        .set({
          items: trimmed,
          updatedAt: new Date().toISOString(),
        });
    }
  },

  async _persistStudentLogs() {
    const trimmed = _studentNotificationsCache.slice(0, 200);
    _studentNotificationsCache = trimmed;
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("student_notifications")
        .set({
          items: trimmed,
          updatedAt: new Date().toISOString(),
        });
    }
  },

  async addAdminLog(entry) {
    const id =
      "ANOT-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 5);
    const docData = {
      id: id,
      category: entry.category || "general", // student_register | student_update | password_reset | order_created | order_cancelled | order_rated | second_payment
      title: String(entry.title || "إشعار جديد"),
      message: String(entry.message || ""),
      changes: Array.isArray(entry.changes) ? entry.changes : [], // [{ field, from, to }]
      studentAccountId: entry.studentAccountId || "",
      studentId: entry.studentId || "",
      studentName: entry.studentName || "",
      orderId: entry.orderId || "",
      read: false,
      createdAt: new Date().toISOString(),
    };

    _adminNotificationsCache = [docData]
      .concat(_adminNotificationsCache)
      .slice(0, 200);
    window.dispatchEvent(new CustomEvent("svu:admin-notifications-updated"));

    if (svuFirestore) {
      try {
        await svuFirestore
          .collection("payment_settings")
          .doc("admin_notifications")
          .set(
            {
              items: firebase.firestore.FieldValue.arrayUnion(docData),
              updatedAt: new Date().toISOString(),
            },
            { merge: true },
          );
      } catch (err) {
        console.error("Add admin notification error:", err);
      }
    }
    return docData;
  },

  async markAdminRead(notifId) {
    const idx = _adminNotificationsCache.findIndex(function (n) {
      return n.id === notifId;
    });
    if (idx !== -1) _adminNotificationsCache[idx].read = true;
    window.dispatchEvent(new CustomEvent("svu:admin-notifications-updated"));
    try {
      await this._persistAdminLogs();
    } catch (e) {}
  },

  async markAllAdminRead() {
    _adminNotificationsCache.forEach(function (n) {
      n.read = true;
    });
    window.dispatchEvent(new CustomEvent("svu:admin-notifications-updated"));
    try {
      await this._persistAdminLogs();
    } catch (e) {}
  },

  async deleteAdminLog(notifId) {
    _adminNotificationsCache = _adminNotificationsCache.filter(function (n) {
      return n.id !== notifId;
    });
    window.dispatchEvent(new CustomEvent("svu:admin-notifications-updated"));
    try {
      await this._persistAdminLogs();
    } catch (e) {}
  },

  async deleteReadAdminLogs() {
    _adminNotificationsCache = _adminNotificationsCache.filter(function (n) {
      return !n.read;
    });
    window.dispatchEvent(new CustomEvent("svu:admin-notifications-updated"));
    try {
      await this._persistAdminLogs();
    } catch (e) {}
  },

  // --- 2. إشعارات الطلاب والإرسال الجماعي (Broadcast) ---
  getAllStudentNotifications() {
    return _studentNotificationsCache;
  },

  _getStudentLocalSet(prefix, student) {
    if (!student) return [];
    try {
      const raw = localStorage.getItem(prefix + student.id);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  },

  _saveStudentLocalSet(prefix, student, arr) {
    if (!student) return;
    try {
      localStorage.setItem(
        prefix + student.id,
        JSON.stringify(arr.slice(-200)),
      );
    } catch (e) {}
  },

  getNotificationsForStudent(student) {
    if (!student) return [];
    const readIds = this._getStudentLocalSet(
      this.STUDENT_READ_KEY_PREFIX,
      student,
    );
    const dismissedIds = this._getStudentLocalSet(
      this.STUDENT_DISMISS_KEY_PREFIX,
      student,
    );
    const createdAtMs = new Date(student.createdAt || 0).getTime();

    return _studentNotificationsCache
      .filter(function (n) {
        if (!n || dismissedIds.includes(n.id)) return false;
        if (n.targetType === "student") {
          return (
            n.targetValue === student.id ||
            String(n.targetValue || "").toLowerCase() ===
              String(student.studentId || "").toLowerCase()
          );
        }
        if (n.targetType === "program") {
          return n.targetValue === student.program;
        }
        // إشعار جماعي لجميع الطلاب (يظهر للطلاب المسجلين أو خلال آخر 30 يوماً)
        if (n.targetType === "all") {
          if (!student.createdAt || isNaN(createdAtMs)) return true;
          const nMs = new Date(n.createdAt || 0).getTime();
          return isNaN(nMs) || nMs >= createdAtMs - 1000 * 60 * 60 * 24 * 30;
        }
        return false;
      })
      .map(function (n) {
        return Object.assign({}, n, { read: readIds.includes(n.id) });
      });
  },

  getStudentUnreadCount(student) {
    return this.getNotificationsForStudent(student).filter(function (n) {
      return !n.read;
    }).length;
  },

  markStudentRead(student, notifId) {
    if (!student) return;
    const set = this._getStudentLocalSet(this.STUDENT_READ_KEY_PREFIX, student);
    if (!set.includes(notifId)) {
      set.push(notifId);
      this._saveStudentLocalSet(this.STUDENT_READ_KEY_PREFIX, student, set);
    }
    window.dispatchEvent(new CustomEvent("svu:student-notifications-updated"));
  },

  markAllStudentRead(student) {
    if (!student) return;
    const items = this.getNotificationsForStudent(student);
    const set = this._getStudentLocalSet(this.STUDENT_READ_KEY_PREFIX, student);
    items.forEach(function (n) {
      if (!set.includes(n.id)) set.push(n.id);
    });
    this._saveStudentLocalSet(this.STUDENT_READ_KEY_PREFIX, student, set);
    window.dispatchEvent(new CustomEvent("svu:student-notifications-updated"));
  },

  dismissForStudent(student, notifId) {
    if (!student) return;
    const set = this._getStudentLocalSet(
      this.STUDENT_DISMISS_KEY_PREFIX,
      student,
    );
    if (!set.includes(notifId)) {
      set.push(notifId);
      this._saveStudentLocalSet(this.STUDENT_DISMISS_KEY_PREFIX, student, set);
    }
    window.dispatchEvent(new CustomEvent("svu:student-notifications-updated"));
  },

  async sendToStudents(payload) {
    const id =
      "SNOT-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 5);
    const actor = SVU_ADMIN_AUTH.getCurrentAdmin();

    const docData = {
      id: id,
      targetType: payload.targetType || "all", // all | program | student
      targetValue: payload.targetValue || "",
      category: payload.category || "announcement", // order_status | payment | offer | service | announcement | update
      title: String(payload.title || "إشعار من المنصة"),
      message: String(payload.message || ""),
      orderId: payload.orderId || "",
      url: payload.url || "",
      createdBy: actor ? actor.name : "إدارة المنصة",
      createdAt: new Date().toISOString(),
    };

    _studentNotificationsCache = [docData]
      .concat(_studentNotificationsCache)
      .slice(0, 200);
    _prevStudentNotifIds[id] = true;
    window.dispatchEvent(new CustomEvent("svu:student-notifications-updated"));

    if (svuFirestore) {
      try {
        await svuFirestore
          .collection("payment_settings")
          .doc("student_notifications")
          .set(
            {
              items: firebase.firestore.FieldValue.arrayUnion(docData),
              updatedAt: new Date().toISOString(),
            },
            { merge: true },
          );
      } catch (err) {
        console.error("Send student notification error:", err);
        showToast("تعذر حفظ الإشعار في قاعدة البيانات.", "danger");
      }
    }

    if (payload.sendPush) {
      if (docData.targetType === "student" && docData.targetValue) {
        SVU_PUSH.sendRemotePush({
          targetExternalId: "student_" + docData.targetValue,
          title: docData.title,
          message: docData.message,
          url: docData.url || undefined,
        });
      } else {
        SVU_PUSH.sendRemotePush({
          roleTag: "student",
          title: docData.title,
          message: docData.message,
          url: docData.url || undefined,
        });
      }
    }

    return docData;
  },

  async deleteStudentBroadcast(notifId) {
    _studentNotificationsCache = _studentNotificationsCache.filter(
      function (n) {
        return n.id !== notifId;
      },
    );
    window.dispatchEvent(new CustomEvent("svu:student-notifications-updated"));
    try {
      await this._persistStudentLogs();
    } catch (e) {}
  },
};

/* =========================================================
   محرك الاتصال السحابي والمزامنة اللحظية (SVU_CLOUD)
   ========================================================= */
let svuFirestore = null;
let _studentsCache = [];
let _ordersCache = [];
let _paymentSettingsCache = null;
let _appStatsCache = {
  visits: 0,
  downloads: 0,
  lastVisitAt: "",
  lastDownloadAt: "",
};
let _prevOrdersStatusMap = {};

let _lastLocalOrdersWrite = 0;
let _lastLocalStudentsWrite = 0;

const SVU_APP_STATS = {
  get() {
    return Object.assign({}, _appStatsCache);
  },
};

function _showCloudSplash() {
  const isAdminPage = Boolean(document.getElementById("adminLockScreen"));
  const needsSplash = Boolean(
    isAdminPage ||
    document.getElementById("studentLoginForm") ||
    document.getElementById("orderRequestForm") ||
    document.getElementById("dashboardMainContent"),
  );
  if (!needsSplash || document.getElementById("svuCloudSplash")) return;

  let cachedName = SVU_CONFIG.brandName || "المرشد الأكاديمي A+";
  try {
    const raw = localStorage.getItem(SVU_BRAND_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.brandName) cachedName = parsed.brandName;
    }
  } catch (e) {}

  const splashIcon = isAdminPage
    ? "assets/icon/admin-icon-192.png"
    : "assets/icon/icon-192.png";
  const splashSubtitle = isAdminPage
    ? "لوحة التحكم والإدارة — جاري المزامنة اللحظية..."
    : "جاري الاتصال بالمنصة وتحديث بياناتك...";

  const splash = document.createElement("div");
  splash.id = "svuCloudSplash";
  splash.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:linear-gradient(145deg,#0b192c 0%,#0f2942 55%,#124e66 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:24px;transition:opacity 0.35s ease;";
  splash.innerHTML =
    '<img src="' +
    splashIcon +
    '" alt="Logo" onerror="this.style.display=\'none\'" style="width:84px;height:84px;border-radius:20px;box-shadow:0 10px 28px rgba(0,0,0,0.35);margin-bottom:16px;border:2px solid rgba(245,158,11,0.45);" />' +
    '<div style="font-size:1.55rem;font-weight:800;margin-bottom:10px;letter-spacing:0.3px;">' +
    cachedName +
    "</div>" +
    '<div class="spinner-border text-warning mb-3" role="status" style="width:2.1rem;height:2.1rem;"></div>' +
    '<div style="font-size:0.9rem;opacity:0.88;">' +
    splashSubtitle +
    "</div>";
  document.body.appendChild(splash);
}

function _hideCloudSplash() {
  const splash = document.getElementById("svuCloudSplash");
  if (!splash) return;
  splash.style.opacity = "0";
  setTimeout(function () {
    splash.remove();
  }, 350);
}

const SVU_CLOUD = {
  isReady: false,
  hasError: false,
  ready: null,

  init() {
    const self = this;
    _showCloudSplash();

    if (typeof firebase === "undefined") {
      self.isReady = true;
      self.hasError = true;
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
      self.isReady = true;
      self.hasError = true;
      _hideCloudSplash();
      console.error("خطأ في تهيئة Firebase:", err);
      return Promise.resolve();
    }

    let studentsLoaded = false;
    let ordersLoaded = false;
    let settingsLoaded = false;
    let catalogLoaded = false;
    let resolved = false;

    return new Promise(function (resolve) {
      const finishInit = function () {
        if (resolved) return;
        resolved = true;
        self.isReady = true;
        _hideCloudSplash();
        SVU_PUSH.init();
        resolve();
      };

      const checkAllLoaded = function () {
        if (studentsLoaded && ordersLoaded && settingsLoaded && catalogLoaded) {
          finishInit();
        }
      };

      setTimeout(function () {
        if (!resolved) {
          self.hasError = true;
          finishInit();
          if (navigator.onLine) {
            showToast(
              "الاتصال بقاعدة البيانات بطيء حالياً، تم عرض النسخة المحفوظة ريثما تكتمل المزامنة.",
              "warning",
            );
          }
        }
      }, 7500);

      // 1. الاستماع اللحظي لجدول الطلاب
      svuFirestore.collection("students").onSnapshot(
        function (snap) {
          const list = [];
          snap.forEach(function (doc) {
            list.push(Object.assign({ id: doc.id }, doc.data()));
          });
          list.sort(function (a, b) {
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
          });
          _studentsCache = list;

          const wasLoaded = studentsLoaded;
          studentsLoaded = true;
          checkAllLoaded();

          if (wasLoaded) {
            const isLocal = Date.now() - _lastLocalStudentsWrite < 2500;
            window.dispatchEvent(
              new CustomEvent("svu:students-updated", {
                detail: { isLocal: isLocal },
              }),
            );
          }
        },
        function (err) {
          console.error("Firestore students error:", err);
          studentsLoaded = true;
          checkAllLoaded();
        },
      );

      // 2. الاستماع اللحظي لجدول الطلبات
      svuFirestore.collection("orders").onSnapshot(
        function (snap) {
          const list = [];
          snap.forEach(function (doc) {
            list.push(Object.assign({ id: doc.id }, doc.data()));
          });
          list.sort(function (a, b) {
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
          });

          const addedOrders = [];
          const statusChanges = [];
          const nextMap = {};

          list.forEach(function (o) {
            nextMap[o.id] = o.status;
            if (ordersLoaded) {
              if (!(o.id in _prevOrdersStatusMap)) {
                addedOrders.push(o);
              } else if (_prevOrdersStatusMap[o.id] !== o.status) {
                statusChanges.push({
                  order: o,
                  oldStatus: _prevOrdersStatusMap[o.id],
                  newStatus: o.status,
                });
              }
            }
          });

          _prevOrdersStatusMap = nextMap;
          _ordersCache = list;

          const wasLoaded = ordersLoaded;
          ordersLoaded = true;
          checkAllLoaded();

          if (wasLoaded) {
            const isLocal = Date.now() - _lastLocalOrdersWrite < 2500;
            window.dispatchEvent(
              new CustomEvent("svu:orders-updated", {
                detail: {
                  isLocal: isLocal,
                  addedOrders: addedOrders,
                  statusChanges: statusChanges,
                },
              }),
            );
          }
        },
        function (err) {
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
          function (doc) {
            _paymentSettingsCache = doc.exists ? doc.data() : null;
            const wasLoaded = settingsLoaded;
            settingsLoaded = true;
            checkAllLoaded();

            if (wasLoaded) {
              window.dispatchEvent(new CustomEvent("svu:settings-updated"));
            }
          },
          function (err) {
            console.error("Firestore settings error:", err);
            settingsLoaded = true;
            checkAllLoaded();
          },
        );

      // 4. الاستماع اللحظي للكتالوج والكوبونات والأسئلة الشائعة وحسابات الفريق
      svuFirestore
        .collection("payment_settings")
        .doc("catalog")
        .onSnapshot(
          function (doc) {
            if (doc.exists) {
              _applyCatalogSnapshot(doc.data());
            }
            const wasLoaded = catalogLoaded;
            catalogLoaded = true;
            checkAllLoaded();

            if (wasLoaded) {
              SVU_PUSH.init();
              window.dispatchEvent(new CustomEvent("svu:catalog-updated"));
            }
          },
          function (err) {
            console.error("Firestore catalog error:", err);
            catalogLoaded = true;
            checkAllLoaded();
          },
        );

      // 5. الاستماع اللحظي لإحصائيات صفحة التحميل
      svuFirestore
        .collection("payment_settings")
        .doc("app_stats")
        .onSnapshot(
          function (doc) {
            const d = doc.exists ? doc.data() : {};
            _appStatsCache = {
              visits: Number(d.visits || 0),
              downloads: Number(d.downloads || 0),
              lastVisitAt: d.lastVisitAt || "",
              lastDownloadAt: d.lastDownloadAt || "",
            };
            window.dispatchEvent(
              new CustomEvent("svu:app-stats-updated", {
                detail: _appStatsCache,
              }),
            );
          },
          function () {},
        );

      // 6. الاستماع اللحظي لمركز إشعارات الأدمن الدائم (داخل payment_settings)
      svuFirestore
        .collection("payment_settings")
        .doc("admin_notifications")
        .onSnapshot(
          function (doc) {
            const items =
              doc.exists && Array.isArray(doc.data().items)
                ? doc.data().items.slice()
                : [];
            items.sort(function (a, b) {
              return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            });
            _adminNotificationsCache = items;
            window.dispatchEvent(
              new CustomEvent("svu:admin-notifications-updated"),
            );
          },
          function (err) {
            console.error("Firestore admin_notifications error:", err);
          },
        );

      // 7. الاستماع اللحظي لمركز إشعارات الطلاب والإعلانات الجماعية (داخل payment_settings)
      svuFirestore
        .collection("payment_settings")
        .doc("student_notifications")
        .onSnapshot(
          function (doc) {
            const items =
              doc.exists && Array.isArray(doc.data().items)
                ? doc.data().items.slice()
                : [];
            items.sort(function (a, b) {
              return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            });

            const newlyAdded = [];
            items.forEach(function (it) {
              if (
                _studentNotifsInitialized &&
                it &&
                it.id &&
                !_prevStudentNotifIds[it.id]
              ) {
                newlyAdded.push(it);
              }
              if (it && it.id) _prevStudentNotifIds[it.id] = true;
            });

            _studentNotifsInitialized = true;
            _studentNotificationsCache = items;
            window.dispatchEvent(
              new CustomEvent("svu:student-notifications-updated", {
                detail: { added: newlyAdded },
              }),
            );
          },
          function (err) {
            console.error("Firestore student_notifications error:", err);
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
      chamCashAccountName: SVU_CONFIG.brandName,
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
      ? Object.assign({}, this.getDefaults(), _paymentSettingsCache)
      : this.getDefaults();
  },

  async save(settings) {
    const merged = Object.assign({}, this.get(), settings, {
      updatedAt: new Date().toISOString(),
    });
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
   أدوات تطبيع وحماية البريد الإلكتروني (منع تكرار حيلة Gmail)
   ========================================================= */
function normalizeEmailForDuplicateCheck(email) {
  const clean = String(email || "")
    .trim()
    .toLowerCase();
  const atIdx = clean.indexOf("@");
  if (atIdx === -1) return clean;

  let local = clean.slice(0, atIdx);
  let domain = clean.slice(atIdx + 1);

  if (domain === "googlemail.com") {
    domain = "gmail.com";
  }

  if (domain === "gmail.com") {
    const plusIdx = local.indexOf("+");
    if (plusIdx !== -1) {
      local = local.slice(0, plusIdx);
    }
    local = local.replace(/\./g, "");
  }

  return local + "@" + domain;
}

function maskEmailAddress(email) {
  const clean = String(email || "").trim();
  const atIdx = clean.indexOf("@");
  if (atIdx <= 1) return clean;
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx);
  const visible = local.slice(0, Math.min(2, local.length));
  return visible + "***" + domain;
}

/* =========================================================
   نظام حسابات الطلاب (SVU_AUTH) - مع الأفاتار، العربون، الحسم الخاص، وسجل الإشعارات
   ========================================================= */
const SVU_AUTH = {
  SESSION_KEY: "svu_current_student_id_v1",

  getStudents() {
    return _studentsCache;
  },

  getStudentStats(student) {
    if (!student) return null;
    const orders = SVU_DB.getOrdersByStudent(student);
    let totalBilled = 0;
    let totalPaid = 0;
    let totalRemaining = 0;
    let ratingSum = 0;
    let ratingCount = 0;

    orders.forEach(function (o) {
      if (o.status !== "cancelled") {
        const fin = getOrderFinancials(o);
        totalBilled += fin.totalPrice;
        totalPaid += fin.paidAmount;
        totalRemaining += fin.remainingAmount;
      }
      if (o.rating) {
        ratingSum += Number(o.rating);
        ratingCount += 1;
      }
    });

    return {
      orders: orders,
      totalOrders: orders.length,
      activeOrders: orders.filter(function (o) {
        return o.status !== "done" && o.status !== "cancelled";
      }).length,
      doneOrders: orders.filter(function (o) {
        return o.status === "done";
      }).length,
      cancelledOrders: orders.filter(function (o) {
        return o.status === "cancelled";
      }).length,
      totalBilled: totalBilled,
      totalPaid: totalPaid,
      totalRemaining: totalRemaining,
      avgRating: ratingCount ? (ratingSum / ratingCount).toFixed(1) : null,
      ratingCount: ratingCount,
    };
  },

  validateEmailForProfile(accountId, email) {
    const cleanEmail = String(email || "")
      .trim()
      .toLowerCase();
    if (!cleanEmail) {
      return { ok: true, email: "" };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      return { ok: false, error: "يرجى إدخال عنوان بريد إلكتروني صحيح." };
    }

    const canonicalEmail = normalizeEmailForDuplicateCheck(cleanEmail);
    const existsEmail = _studentsCache.some(function (s) {
      if (s.id === accountId || !s.email) return false;
      return normalizeEmailForDuplicateCheck(s.email) === canonicalEmail;
    });

    if (existsEmail) {
      return {
        ok: false,
        error: "هذا البريد الإلكتروني مرتبط بحساب طالب آخر مسبقاً.",
      };
    }

    return { ok: true, email: cleanEmail };
  },

  validateBeforeRegister(data) {
    const fullName = String(data.fullName || "").trim();
    const cleanStudentId = String(data.studentId || "").trim();
    const cleanPhone = String(data.phone || "").trim();
    const cleanEmail = String(data.email || "")
      .trim()
      .toLowerCase();
    const canonicalEmail = normalizeEmailForDuplicateCheck(cleanEmail);
    const program = data.program;
    const password = String(data.password || "");

    if (
      !fullName ||
      !cleanStudentId ||
      !cleanPhone ||
      !cleanEmail ||
      !program ||
      !password
    ) {
      return { ok: false, error: "يرجى تعبئة جميع الحقول المطلوبة." };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      return { ok: false, error: "يرجى إدخال عنوان بريد إلكتروني صحيح." };
    }

    if (password.length < 6) {
      return {
        ok: false,
        error: "يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.",
      };
    }

    const students = this.getStudents();

    if (
      students.some(function (s) {
        return (
          String(s.studentId || "").toLowerCase() ===
          cleanStudentId.toLowerCase()
        );
      })
    ) {
      return {
        ok: false,
        error: "هذا الرقم الجامعي مسجّل مسبقاً، يرجى تسجيل الدخول.",
      };
    }

    if (
      students.some(function (s) {
        return String(s.phone || "").trim() === cleanPhone;
      })
    ) {
      return { ok: false, error: "رقم الواتساب هذا مرتبط بحساب آخر مسبقاً." };
    }

    if (
      students.some(function (s) {
        if (!s.email) return false;
        return normalizeEmailForDuplicateCheck(s.email) === canonicalEmail;
      })
    ) {
      return {
        ok: false,
        error:
          "هذا البريد الإلكتروني مسجّل بحساب آخر مسبقاً، يرجى تسجيل الدخول.",
      };
    }

    return { ok: true };
  },

  async register(data) {
    const check = this.validateBeforeRegister(data);
    if (!check.ok) return check;

    const cleanStudentId = String(data.studentId || "").trim();
    const cleanPhone = String(data.phone || "").trim();
    const cleanEmail = String(data.email || "")
      .trim()
      .toLowerCase();

    const newStudent = {
      id: "STU-" + Date.now().toString().slice(-6),
      fullName: String(data.fullName || "").trim(),
      studentId: cleanStudentId,
      phone: cleanPhone,
      email: cleanEmail,
      emailCanonical: normalizeEmailForDuplicateCheck(cleanEmail),
      emailVerified: Boolean(data.emailVerified),
      program: data.program,
      password: data.password,
      avatarType: "preset",
      avatarValue: "grad_navy",
      // امتيازات الدفع الجزئي والحسم الخاص (مغلقة افتراضياً وتُفعّل انتقائياً من اللوحة)
      allowDeposit: false,
      depositPercent: 50,
      personalDiscountType: "fixed", // fixed | percent
      personalDiscountValue: 0,
      personalDiscountNote: "",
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
      _studentsCache = [newStudent].concat(
        _studentsCache.filter(function (s) {
          return s.id !== newStudent.id;
        }),
      );
      localStorage.setItem(this.SESSION_KEY, newStudent.id);
      SVU_PUSH.syncCurrentIdentity();

      // تسجيل إشعار دائم في لوحة التحكم بانضمام طالب جديد
      const progName = SVU_PROGRAMS[newStudent.program]
        ? SVU_PROGRAMS[newStudent.program].name
        : newStudent.program;
      SVU_NOTIFICATIONS.addAdminLog({
        category: "student_register",
        title: "تسجيل طالب جديد: " + newStudent.fullName,
        message:
          "انضم الطالب " +
          newStudent.fullName +
          " (" +
          newStudent.studentId +
          ") — الفرع: " +
          progName,
        changes: [
          { field: "الرقم الجامعي", from: "—", to: newStudent.studentId },
          { field: "الواتساب", from: "—", to: newStudent.phone },
          { field: "البريد الإلكتروني", from: "—", to: newStudent.email },
        ],
        studentAccountId: newStudent.id,
        studentId: newStudent.studentId,
        studentName: newStudent.fullName,
      });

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
    const isEmailInput = cleanId.includes("@");
    const canonicalInput = isEmailInput
      ? normalizeEmailForDuplicateCheck(cleanId)
      : "";

    const found = students.find(function (s) {
      const matchId = String(s.studentId || "").toLowerCase() === cleanId;
      const matchPhone = String(s.phone || "").toLowerCase() === cleanId;
      const matchEmail =
        isEmailInput &&
        s.email &&
        normalizeEmailForDuplicateCheck(s.email) === canonicalInput;
      return matchId || matchPhone || matchEmail;
    });

    if (!found || found.password !== password) {
      return {
        ok: false,
        error:
          "الرقم الجامعي / الواتساب / البريد الإلكتروني أو كلمة المرور غير صحيحة.",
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
    SVU_PUSH.syncCurrentIdentity();
    return { ok: true, student: found };
  },

  findAccountForReset(identifier) {
    const students = this.getStudents();
    const cleanId = String(identifier || "")
      .trim()
      .toLowerCase();

    if (!cleanId) {
      return {
        ok: false,
        error: "يرجى إدخال البريد الإلكتروني أو الرقم الجامعي أو رقم الواتساب.",
      };
    }

    const isEmailInput = cleanId.includes("@");
    const canonicalInput = isEmailInput
      ? normalizeEmailForDuplicateCheck(cleanId)
      : "";

    const found = students.find(function (s) {
      const matchId = String(s.studentId || "").toLowerCase() === cleanId;
      const matchPhone = String(s.phone || "").toLowerCase() === cleanId;
      const matchEmail =
        isEmailInput &&
        s.email &&
        normalizeEmailForDuplicateCheck(s.email) === canonicalInput;
      return matchId || matchPhone || matchEmail;
    });

    if (!found) {
      return {
        ok: false,
        error:
          "لم يتم العثور على حساب مسجّل بهذه البيانات. تأكد من الإدخال الصحيح.",
      };
    }

    if (found.status === "suspended") {
      return {
        ok: false,
        error:
          "هذا الحساب مجمّد حالياً من قبل الإدارة. يرجى التواصل معنا عبر واتساب.",
      };
    }

    if (!found.email || !String(found.email).trim()) {
      return {
        ok: false,
        noEmail: true,
        student: found,
        error:
          "هذا الحساب غير مرتبط ببريد إلكتروني. يمكنك استعادة كلمة المرور عبر التواصل المباشر مع الدعم على واتساب.",
      };
    }

    return { ok: true, student: found };
  },

  logout() {
    localStorage.removeItem(this.SESSION_KEY);
  },

  getCurrentStudent() {
    const sessionId = localStorage.getItem(this.SESSION_KEY);
    if (!sessionId) return null;

    const student =
      this.getStudents().find(function (s) {
        return s.id === sessionId;
      }) || null;
    if (!student || student.status === "suspended") {
      if (SVU_CLOUD.isReady) this.logout();
      return null;
    }
    return student;
  },

  async updateProfile(accountId, data) {
    const idx = _studentsCache.findIndex(function (s) {
      return s.id === accountId;
    });
    if (idx === -1) return { ok: false, error: "الحساب غير موجود." };

    const current = _studentsCache[idx];
    const cleanName = String(data.fullName || "").trim();
    const cleanPhone = String(data.phone || "").trim();
    const cleanProgram = String(data.program || "").trim();
    const newPassword = String(data.newPassword || "");
    const currentPassword = String(data.currentPassword || "");

    if (!cleanName || !cleanPhone || !cleanProgram) {
      return {
        ok: false,
        error: "يرجى تعبئة الاسم ورقم الواتساب والفرع الدراسي.",
      };
    }

    const existsPhone = _studentsCache.some(function (s) {
      return s.id !== accountId && s.phone === cleanPhone;
    });
    if (existsPhone) {
      return { ok: false, error: "رقم الواتساب هذا مرتبط بحساب آخر مسبقاً." };
    }

    const updates = {
      fullName: cleanName,
      phone: cleanPhone,
      program: cleanProgram,
      updatedAt: new Date().toISOString(),
    };

    const changes = [];
    if (cleanName !== current.fullName) {
      changes.push({
        field: "الاسم الكامل",
        from: current.fullName || "—",
        to: cleanName,
      });
    }
    if (cleanPhone !== current.phone) {
      changes.push({
        field: "رقم الواتساب",
        from: current.phone || "—",
        to: cleanPhone,
      });
    }
    if (cleanProgram !== current.program) {
      const oldP = SVU_PROGRAMS[current.program]
        ? SVU_PROGRAMS[current.program].name
        : current.program || "—";
      const newP = SVU_PROGRAMS[cleanProgram]
        ? SVU_PROGRAMS[cleanProgram].name
        : cleanProgram;
      changes.push({ field: "الفرع الدراسي", from: oldP, to: newP });
    }

    // البريد الإلكتروني
    if (typeof data.email !== "undefined") {
      const emailCheck = this.validateEmailForProfile(accountId, data.email);
      if (!emailCheck.ok) return { ok: false, error: emailCheck.error };

      const prevEmail = String(current.email || "")
        .trim()
        .toLowerCase();
      const nextEmail = emailCheck.email;

      if (nextEmail && nextEmail !== prevEmail) {
        if (!data.emailVerified) {
          return {
            ok: false,
            error: "يرجى تأكيد البريد الإلكتروني برمز التحقق أولاً.",
          };
        }
        updates.email = nextEmail;
        updates.emailCanonical = normalizeEmailForDuplicateCheck(nextEmail);
        updates.emailVerified = true;
        changes.push({
          field: "البريد الإلكتروني",
          from: prevEmail || "غير مضاف",
          to: nextEmail + " (موثّق)",
        });
      } else if (
        nextEmail &&
        nextEmail === prevEmail &&
        data.emailVerified &&
        !current.emailVerified
      ) {
        updates.emailVerified = true;
        changes.push({
          field: "توثيق البريد الإلكتروني",
          from: "غير موثّق",
          to: nextEmail + " (موثّق)",
        });
      }
    }

    // الصورة الشخصية / الأفاتار
    if (typeof data.avatarType !== "undefined") {
      const nextType = data.avatarType || "initials";
      const nextVal = data.avatarValue || "";
      if (nextType !== current.avatarType || nextVal !== current.avatarValue) {
        updates.avatarType = nextType;
        updates.avatarValue = nextVal;
        changes.push({
          field: "الصورة الشخصية",
          from: current.avatarType === "photo" ? "صورة مخصّصة" : "أفاتار",
          to: nextType === "photo" ? "صورة شخصية جديدة" : "أفاتار جديد",
        });
      }
    }

    // كلمة المرور
    if (newPassword) {
      if (currentPassword !== current.password) {
        return { ok: false, error: "كلمة المرور الحالية غير صحيحة." };
      }
      if (newPassword.length < 6) {
        return {
          ok: false,
          error:
            "يجب أن تتكون كلمة المرور الجديدة من 6 أحرف أو أرقام على الأقل.",
        };
      }
      updates.password = newPassword;
      changes.push({
        field: "كلمة المرور",
        from: "••••••",
        to: "تم التغيير من قبل الطالب",
      });
    }

    try {
      _lastLocalStudentsWrite = Date.now();
      if (svuFirestore) {
        await svuFirestore
          .collection("students")
          .doc(accountId)
          .update(updates);
      }
      _studentsCache[idx] = Object.assign({}, current, updates);
      window.dispatchEvent(
        new CustomEvent("svu:students-updated", { detail: { isLocal: true } }),
      );

      // تسجيل التعديلات التفصيلية في مركز إشعارات لوحة التحكم الدائم
      if (changes.length > 0) {
        const fieldsSummary = changes
          .map(function (c) {
            return c.field;
          })
          .join("، ");
        SVU_NOTIFICATIONS.addAdminLog({
          category: "student_update",
          title: "تعديل بيانات الطالب: " + cleanName,
          message:
            "قام الطالب " +
            cleanName +
            " (" +
            current.studentId +
            ") بتعديل: " +
            fieldsSummary,
          changes: changes,
          studentAccountId: accountId,
          studentId: current.studentId,
          studentName: cleanName,
        });
      }

      return { ok: true, student: _studentsCache[idx] };
    } catch (err) {
      console.error("Update profile error:", err);
      return {
        ok: false,
        error:
          "تعذر حفظ التعديلات في قاعدة البيانات. تحقق من اتصالك بالإنترنت.",
      };
    }
  },

  // تحديث امتيازات الطالب المالية من لوحة التحكم (العربون الانتقائي + الحسم الخاص بالطالب)
  async updateStudentPrivileges(accountId, privData) {
    if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) {
      return { ok: false, error: "ليس لديك صلاحية تعديل امتيازات الطلاب." };
    }
    const idx = _studentsCache.findIndex(function (s) {
      return s.id === accountId;
    });
    if (idx === -1) return { ok: false, error: "الحساب غير موجود." };

    const allowDeposit = Boolean(privData.allowDeposit);
    const depositPercent = Math.min(
      90,
      Math.max(10, Number(privData.depositPercent || 50)),
    );
    const personalDiscountType =
      privData.personalDiscountType === "percent" ? "percent" : "fixed";
    let personalDiscountValue = Math.max(
      0,
      Number(privData.personalDiscountValue || 0),
    );
    if (personalDiscountType === "percent") {
      personalDiscountValue = Math.min(100, personalDiscountValue);
    }
    const personalDiscountNote = String(
      privData.personalDiscountNote || "",
    ).trim();

    const updates = {
      allowDeposit: allowDeposit,
      depositPercent: depositPercent,
      personalDiscountType: personalDiscountType,
      personalDiscountValue: personalDiscountValue,
      personalDiscountNote: personalDiscountNote,
      updatedAt: new Date().toISOString(),
    };

    try {
      _lastLocalStudentsWrite = Date.now();
      if (svuFirestore) {
        await svuFirestore
          .collection("students")
          .doc(accountId)
          .update(updates);
      }
      _studentsCache[idx] = Object.assign({}, _studentsCache[idx], updates);
      window.dispatchEvent(
        new CustomEvent("svu:students-updated", { detail: { isLocal: true } }),
      );
      return { ok: true, student: _studentsCache[idx] };
    } catch (err) {
      console.error("Update student privileges error:", err);
      return { ok: false, error: "تعذر حفظ الامتيازات على السيرفر." };
    }
  },

  async resetStudentPassword(accountId, newPassword, viaSelfEmailReset) {
    const cleanPass = String(newPassword || "").trim();
    if (cleanPass.length < 6) {
      return {
        ok: false,
        error: "يجب أن تتكون كلمة المرور الجديدة من 6 أحرف أو أرقام على الأقل.",
      };
    }

    const idx = _studentsCache.findIndex(function (s) {
      return s.id === accountId;
    });
    if (idx === -1) return { ok: false, error: "الحساب غير موجود." };

    const student = _studentsCache[idx];
    const updates = {
      password: cleanPass,
      updatedAt: new Date().toISOString(),
    };

    try {
      _lastLocalStudentsWrite = Date.now();
      if (svuFirestore) {
        await svuFirestore
          .collection("students")
          .doc(accountId)
          .update(updates);
      }
      _studentsCache[idx] = Object.assign({}, student, updates);

      if (viaSelfEmailReset) {
        SVU_NOTIFICATIONS.addAdminLog({
          category: "password_reset",
          title: "استعادة كلمة مرور طالب: " + student.fullName,
          message:
            "قام الطالب " +
            student.fullName +
            " (" +
            student.studentId +
            ") بإعادة تعيين كلمة مروره ذاتياً عبر البريد الإلكتروني.",
          changes: [
            {
              field: "كلمة المرور",
              from: "••••••",
              to: "أُعيد تعيينها عبر كود البريد الإلكتروني",
            },
          ],
          studentAccountId: student.id,
          studentId: student.studentId,
          studentName: student.fullName,
        });
      }

      return { ok: true, student: _studentsCache[idx] };
    } catch (err) {
      console.error("Reset student password error:", err);
      return { ok: false, error: "تعذر تحديث كلمة المرور على السيرفر." };
    }
  },

  toggleStudentStatus(accountId) {
    const idx = _studentsCache.findIndex(function (s) {
      return s.id === accountId;
    });
    if (idx === -1) return null;

    const nextStatus =
      _studentsCache[idx].status === "active" ? "suspended" : "active";
    _studentsCache[idx] = Object.assign({}, _studentsCache[idx], {
      status: nextStatus,
    });

    _lastLocalStudentsWrite = Date.now();
    if (svuFirestore) {
      svuFirestore
        .collection("students")
        .doc(accountId)
        .update({ status: nextStatus })
        .catch(function (err) {
          console.error("Toggle student error:", err);
          showToast("تعذر تحديث حالة الحساب على السيرفر.", "danger");
        });
    }
    return _studentsCache[idx];
  },

  deleteStudent(accountId) {
    _studentsCache = _studentsCache.filter(function (s) {
      return s.id !== accountId;
    });
    if (localStorage.getItem(this.SESSION_KEY) === accountId) {
      this.logout();
    }

    _lastLocalStudentsWrite = Date.now();
    if (svuFirestore) {
      svuFirestore
        .collection("students")
        .doc(accountId)
        .delete()
        .catch(function (err) {
          console.error("Delete student error:", err);
          showToast("تعذر حذف الحساب من السيرفر.", "danger");
        });
    }
  },
};

/* =========================================================
   إدارة الطلبات السحابية + العربون + الملاحظات السرية + الإشعارات (SVU_DB)
   ========================================================= */
const SVU_DB = {
  getOrders() {
    return _ordersCache;
  },

  async getNextOrderId() {
    if (!svuFirestore) {
      return "#" + Date.now().toString().slice(-4);
    }

    const counterRef = svuFirestore
      .collection("payment_settings")
      .doc("counter");

    try {
      const nextNum = await svuFirestore.runTransaction(async function (tx) {
        const doc = await tx.get(counterRef);
        let current = 0;

        if (doc.exists && typeof doc.data().lastOrderSeq === "number") {
          current = doc.data().lastOrderSeq;
        } else {
          _ordersCache.forEach(function (o) {
            const num = parseInt(String(o.id || "").replace(/\D/g, ""), 10);
            if (!isNaN(num) && num > current) current = num;
          });
        }

        const next = current + 1;
        tx.set(counterRef, { lastOrderSeq: next }, { merge: true });
        return next;
      });

      return "#" + nextNum;
    } catch (err) {
      console.error("Order counter error:", err);
      return "#" + Date.now().toString().slice(-5);
    }
  },

  async createOrder(orderData) {
    const newId = await this.getNextOrderId();
    const nowIso = new Date().toISOString();
    const totalPrice = Math.max(0, Number(orderData.price || 0));
    const isDeposit = orderData.paymentPlan === "deposit";
    const depPct = isDeposit
      ? Math.min(90, Math.max(10, Number(orderData.depositPercent || 50)))
      : 100;
    const depExpected = isDeposit
      ? Math.round((totalPrice * depPct) / 100)
      : totalPrice;

    const newOrder = Object.assign(
      {
        id: newId,
        paymentPlan: isDeposit ? "deposit" : "full",
        depositPercent: depPct,
        depositExpected: depExpected,
        paidAmount: 0,
        paymentStatus: "unpaid",
        secondPaymentRef: "",
        secondPaymentMethod: "",
        secondPaymentImage: "",
        secondPaymentSubmittedAt: "",
        secondPaymentAmount: 0,
        secondPaymentStatus: "",
        unlockDownloadOverride: false,
        couponCode: "",
        couponDiscount: 0,
        personalDiscountApplied: 0,
        exchangeRateAtOrder: SVU_CONFIG.exchangeRateEnabled
          ? Number(SVU_CONFIG.usdToSypRate || 0)
          : 0,
        internalNotes: [],
      },
      orderData,
      {
        id: newId,
        price: totalPrice,
        status: "pending",
        solutionFileName: "",
        solutionLink: "",
        assignedAdminId: "",
        assignedAdminName: "",
        history: [
          {
            action: isDeposit
              ? "تم إنشاء الطلب بنظام الدفع الجزئي (عربون " + depPct + "%)"
              : "تم إنشاء الطلب من قبل الطالب",
            byName: orderData.studentName || "طالب",
            byUsername: orderData.studentId || "",
            at: nowIso,
          },
        ],
        createdAt: nowIso,
      },
    );

    _lastLocalOrdersWrite = Date.now();
    if (svuFirestore) {
      await svuFirestore.collection("orders").doc(newOrder.id).set(newOrder);
    }

    _prevOrdersStatusMap[newOrder.id] = newOrder.status;
    _ordersCache = [newOrder].concat(
      _ordersCache.filter(function (o) {
        return o.id !== newOrder.id;
      }),
    );

    // تسجيل إشعار دائم في لوحة التحكم
    const srvName = SVU_SERVICES[newOrder.service]
      ? SVU_SERVICES[newOrder.service].name
      : newOrder.service;
    SVU_NOTIFICATIONS.addAdminLog({
      category: "order_created",
      title: "طلب جديد " + newOrder.id + " — " + newOrder.studentName,
      message:
        srvName +
        " (" +
        (newOrder.courseCode || "-") +
        ") • التكلفة: " +
        formatPrice(newOrder.price) +
        (isDeposit ? " • نظام عربون " + depPct + "%" : ""),
      changes: newOrder.couponCode
        ? [
            {
              field: "كود حسم مستخدم",
              from: newOrder.couponCode,
              to: "-" + formatPrice(newOrder.couponDiscount || 0),
            },
          ]
        : [],
      studentAccountId: newOrder.studentAccountId || "",
      studentId: newOrder.studentId || "",
      studentName: newOrder.studentName || "",
      orderId: newOrder.id,
    });

    // إرسال إشعار Push للأدمن عبر OneSignal إن كان مفعّلاً
    SVU_PUSH.sendRemotePush({
      roleTag: "admin",
      title: "طلب جديد " + newOrder.id + " - " + SVU_CONFIG.brandName,
      message:
        "طالب: " +
        newOrder.studentName +
        " • مادة: " +
        (newOrder.courseCode || ""),
      url:
        window.location.origin +
        window.location.pathname.replace(/[^/]*$/, "admin.html"),
    });

    return newOrder;
  },

  getOrdersByStudent(student) {
    if (!student) return [];
    return this.getOrders().filter(function (o) {
      return (
        o.studentAccountId === student.id ||
        String(o.studentId || "")
          .trim()
          .toLowerCase() ===
          String(student.studentId || "")
            .trim()
            .toLowerCase()
      );
    });
  },

  getActiveStudentOrdersCount(student) {
    return this.getOrdersByStudent(student).filter(function (o) {
      return o.status !== "done" && o.status !== "cancelled";
    }).length;
  },

  getOrderById(orderId) {
    const cleanId = String(orderId || "")
      .trim()
      .toUpperCase();
    return (
      this.getOrders().find(function (o) {
        return o.id.toUpperCase() === cleanId;
      }) || null
    );
  },

  // إضافة ملاحظة داخلية سرية على الطلب (لا تظهر للطالب أبداً)
  addInternalNote(orderId, noteText) {
    const clean = String(noteText || "").trim();
    const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
    if (!clean || !admin) return null;

    const order = this.getOrderById(orderId);
    if (!order) return null;

    const roleInfo = SVU_ADMIN_AUTH.getRoleInfo(admin);
    const existing = Array.isArray(order.internalNotes)
      ? order.internalNotes.slice(0, 49)
      : [];
    const newNote = {
      id: "NOTE-" + Date.now().toString(36),
      text: clean,
      byId: admin.id,
      byName: admin.name,
      byRole: roleInfo.label,
      at: new Date().toISOString(),
    };

    const nextNotes = [newNote].concat(existing);
    return this.updateOrder(orderId, { internalNotes: nextNotes });
  },

  deleteInternalNote(orderId, noteId) {
    const order = this.getOrderById(orderId);
    if (!order || !Array.isArray(order.internalNotes)) return null;
    const nextNotes = order.internalNotes.filter(function (n) {
      return n.id !== noteId;
    });
    return this.updateOrder(orderId, { internalNotes: nextNotes });
  },

  // رفع إشعار الدفعة الثانية من قبل الطالب
  submitSecondPayment(orderId, data, student) {
    const order = this.getOrderById(orderId);
    if (!order) return null;
    const fin = getOrderFinancials(order);
    const nowIso = new Date().toISOString();

    const updated = this.updateOrder(
      orderId,
      {
        secondPaymentMethod:
          data.paymentMethod || order.paymentMethod || "chamcash",
        secondPaymentRef: String(data.paymentRef || "").trim(),
        secondPaymentImage: data.receiptImage || "",
        secondPaymentAmount: fin.remainingAmount,
        secondPaymentSubmittedAt: nowIso,
        secondPaymentStatus: "pending",
      },
      "قام الطالب برفع إشعار الدفعة الثانية المتبقية (" +
        formatPrice(fin.remainingAmount) +
        ")",
      {
        name: (student ? student.fullName : order.studentName) + " (الطالب)",
        username: student ? student.studentId : order.studentId,
      },
    );

    SVU_NOTIFICATIONS.addAdminLog({
      category: "second_payment",
      title: "إشعار دفعة ثانية للطلب " + orderId,
      message:
        "رفع الطالب " +
        order.studentName +
        " إشعار سداد المتبقي (" +
        formatPrice(fin.remainingAmount) +
        ") • رقم الحوالة: " +
        (data.paymentRef || "-"),
      changes: [
        {
          field: "المبلغ المتبقي المرسل",
          from: formatPrice(fin.paidAmount) + " مدفوع سابقاً",
          to: "+" + formatPrice(fin.remainingAmount),
        },
      ],
      studentAccountId: order.studentAccountId || "",
      studentId: order.studentId || "",
      studentName: order.studentName || "",
      orderId: orderId,
    });

    return updated;
  },

  updateOrder(orderId, updates, historyAction, customActor) {
    const index = _ordersCache.findIndex(function (o) {
      return o.id === orderId;
    });
    const oldOrder = index !== -1 ? _ordersCache[index] : null;
    const finalUpdates = Object.assign({}, updates);

    // مزامنة paymentStatus تلقائياً عند تحديث السعر أو المبلغ المدفوع
    if (
      oldOrder &&
      (typeof finalUpdates.paidAmount !== "undefined" ||
        typeof finalUpdates.price !== "undefined")
    ) {
      const mergedPreview = Object.assign({}, oldOrder, finalUpdates);
      const fin = getOrderFinancials(mergedPreview);
      finalUpdates.paidAmount = fin.paidAmount;
      finalUpdates.paymentStatus = fin.paymentStatus;
    }

    if (historyAction) {
      const existingHistory =
        oldOrder && Array.isArray(oldOrder.history)
          ? oldOrder.history.slice(0, 49)
          : [];
      const actor = customActor || SVU_ADMIN_AUTH.getCurrentAdmin();
      const entry = {
        action: historyAction,
        byName: actor ? actor.name : "النظام",
        byUsername: actor ? actor.username : "",
        at: new Date().toISOString(),
      };
      finalUpdates.history = [entry].concat(existingHistory);
      finalUpdates.lastActionBy = entry.byName;
      finalUpdates.lastActionAt = entry.at;
    }

    if (index !== -1) {
      _ordersCache[index] = Object.assign(
        {},
        _ordersCache[index],
        finalUpdates,
      );
      if (finalUpdates.status) {
        _prevOrdersStatusMap[orderId] = finalUpdates.status;
      }
    }

    _lastLocalOrdersWrite = Date.now();
    if (svuFirestore) {
      svuFirestore
        .collection("orders")
        .doc(orderId)
        .update(finalUpdates)
        .catch(function (err) {
          console.error("Update order error:", err);
          showToast(
            "تعذر حفظ التعديل على السيرفر. تأكد من حجم الملف والإنترنت.",
            "danger",
          );
        });
    }

    // إشعارات تلقائية متبادلة (لوحة التحكم <-> الطالب)
    if (oldOrder) {
      // 1. إذا ألغى الطالب الطلب أو قيّمه -> إشعار دائم للأدمن
      if (
        customActor &&
        finalUpdates.status === "cancelled" &&
        oldOrder.status !== "cancelled"
      ) {
        SVU_NOTIFICATIONS.addAdminLog({
          category: "order_cancelled",
          title: "إلغاء الطلب " + orderId + " من الطالب",
          message:
            "قام الطالب " +
            oldOrder.studentName +
            " بإلغاء الطلب. السبب: " +
            (finalUpdates.cancelReason || "بدون سبب"),
          studentAccountId: oldOrder.studentAccountId || "",
          studentId: oldOrder.studentId || "",
          studentName: oldOrder.studentName || "",
          orderId: orderId,
        });
      } else if (customActor && finalUpdates.rating && !oldOrder.rating) {
        SVU_NOTIFICATIONS.addAdminLog({
          category: "order_rated",
          title: "تقييم جديد (" + finalUpdates.rating + "/5) للطلب " + orderId,
          message:
            "قيّم الطالب " +
            oldOrder.studentName +
            " الخدمة بـ " +
            finalUpdates.rating +
            "/5" +
            (finalUpdates.ratingComment
              ? ' — "' + finalUpdates.ratingComment + '"'
              : ""),
          studentAccountId: oldOrder.studentAccountId || "",
          studentId: oldOrder.studentId || "",
          studentName: oldOrder.studentName || "",
          orderId: orderId,
        });
      }

      // 2. إذا غيّر الأدمن حالة الطلب -> إشعار دائم في جرس الطالب + Push
      if (
        finalUpdates.status &&
        finalUpdates.status !== oldOrder.status &&
        oldOrder.studentAccountId &&
        !customActor
      ) {
        const stInfo = SVU_STATUSES[finalUpdates.status];
        const mergedAfter = Object.assign({}, oldOrder, finalUpdates);
        const finAfter = getOrderFinancials(mergedAfter);

        let stuMsg = stInfo
          ? "أصبحت حالة طلبك (" +
            oldOrder.courseCode +
            '): "' +
            stInfo.label +
            '" — ' +
            stInfo.studentMsg
          : "تم تحديث حالة طلبك الآن.";

        if (finalUpdates.status === "done" && finAfter.isDownloadLocked) {
          stuMsg =
            "طلبك " +
            orderId +
            " أصبح جاهزاً! يرجى سداد المبلغ المتبقي (" +
            formatPrice(finAfter.remainingAmount) +
            ") لفتح تحميل الحل النهائي.";
        }

        SVU_NOTIFICATIONS.sendToStudents({
          targetType: "student",
          targetValue: oldOrder.studentAccountId,
          category: "order_status",
          title: "تحديث طلبك " + orderId,
          message: stuMsg,
          orderId: orderId,
          url: "student-dashboard.html",
          sendPush: true,
        });
      }
    }

    return index !== -1 ? _ordersCache[index] : null;
  },

  deleteOrder(orderId) {
    delete _prevOrdersStatusMap[orderId];
    _ordersCache = _ordersCache.filter(function (o) {
      return o.id !== orderId;
    });

    _lastLocalOrdersWrite = Date.now();
    if (svuFirestore) {
      svuFirestore
        .collection("orders")
        .doc(orderId)
        .delete()
        .catch(function (err) {
          console.error("Delete order error:", err);
          showToast("تعذر حذف الطلب من السيرفر.", "danger");
        });
    }
  },

  async clearAllOrdersAndResetCounter() {
    if (!SVU_ADMIN_AUTH.isFounder()) {
      return { ok: false, error: "هذه العملية محصورة بالمالك المؤسّس فقط." };
    }
    if (!svuFirestore) {
      return { ok: false, error: "قاعدة البيانات غير متصلة حالياً." };
    }
    try {
      const snap = await svuFirestore.collection("orders").get();
      const batchPromises = [];
      snap.forEach(function (doc) {
        batchPromises.push(doc.ref.delete());
      });
      await Promise.all(batchPromises);
      await svuFirestore
        .collection("payment_settings")
        .doc("counter")
        .set({ lastOrderSeq: 0 }, { merge: true });

      _ordersCache = [];
      _prevOrdersStatusMap = {};
      return { ok: true };
    } catch (err) {
      console.error("Clear orders error:", err);
      return { ok: false, error: "تعذر تنظيف الطلبات من السيرفر." };
    }
  },
};

/* =========================================================
   النسخ الاحتياطي والاستعادة الكاملة (حصري للمالك المؤسّس - SVU_BACKUP)
   ========================================================= */
const SVU_BACKUP = {
  buildBackupObject() {
    return {
      schemaVersion: "svu-backup-v1",
      exportedAt: new Date().toISOString(),
      exportedBy: SVU_ADMIN_AUTH.getCurrentAdmin()
        ? SVU_ADMIN_AUTH.getCurrentAdmin().name
        : "Owner",
      catalog: SVU_CATALOG.getSnapshot(),
      paymentSettings: SVU_PAYMENT_SETTINGS.get(),
      appStats: SVU_APP_STATS.get(),
      students: JSON.parse(JSON.stringify(_studentsCache)),
      orders: JSON.parse(JSON.stringify(_ordersCache)),
      adminNotifications: JSON.parse(JSON.stringify(_adminNotificationsCache)),
      studentNotifications: JSON.parse(
        JSON.stringify(_studentNotificationsCache),
      ),
    };
  },

  downloadBackupJson() {
    if (!SVU_ADMIN_AUTH.isFounder()) {
      return { ok: false, error: "النسخ الاحتياطي محصور بالمالك المؤسّس فقط." };
    }
    const data = this.buildBackupObject();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const d = new Date();
    const stamp =
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0");
    const a = document.createElement("a");
    a.href = url;
    a.download = "SVU_Platform_Backup_" + stamp + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return {
      ok: true,
      counts: { students: data.students.length, orders: data.orders.length },
    };
  },

  async restoreFromBackupJson(parsed) {
    if (!SVU_ADMIN_AUTH.isFounder()) {
      return {
        ok: false,
        error: "استعادة النسخة الاحتياطية محصورة بالمالك المؤسّس فقط.",
      };
    }
    if (!parsed || parsed.schemaVersion !== "svu-backup-v1") {
      return {
        ok: false,
        error: "ملف النسخة الاحتياطية غير صالح أو بصيغة غير مدعومة.",
      };
    }
    if (!svuFirestore) {
      return { ok: false, error: "لا يوجد اتصال بقاعدة البيانات حالياً." };
    }

    try {
      // 1. استعادة الكتالوج والإعدادات
      if (parsed.catalog) {
        _applyCatalogSnapshot(parsed.catalog);
        await SVU_CATALOG.saveAll();
      }
      if (parsed.paymentSettings) {
        await SVU_PAYMENT_SETTINGS.save(parsed.paymentSettings);
      }
      if (parsed.appStats) {
        await svuFirestore
          .collection("payment_settings")
          .doc("app_stats")
          .set(parsed.appStats, { merge: true });
      }

      // 2. استعادة الطلاب
      if (Array.isArray(parsed.students)) {
        await Promise.all(
          parsed.students.map(function (stu) {
            if (!stu || !stu.id) return Promise.resolve();
            return svuFirestore.collection("students").doc(stu.id).set(stu);
          }),
        );
      }

      // 3. استعادة الطلبات وتحديث عداد الطلبات
      if (Array.isArray(parsed.orders)) {
        let maxSeq = 0;
        await Promise.all(
          parsed.orders.map(function (ord) {
            if (!ord || !ord.id) return Promise.resolve();
            const num = parseInt(String(ord.id).replace(/\D/g, ""), 10);
            if (!isNaN(num) && num > maxSeq) maxSeq = num;
            return svuFirestore.collection("orders").doc(ord.id).set(ord);
          }),
        );
        if (maxSeq > 0) {
          await svuFirestore
            .collection("payment_settings")
            .doc("counter")
            .set({ lastOrderSeq: maxSeq }, { merge: true });
        }
      }

      // 4. استعادة الإشعارات (داخل payment_settings)
      if (Array.isArray(parsed.adminNotifications)) {
        await svuFirestore
          .collection("payment_settings")
          .doc("admin_notifications")
          .set({
            items: parsed.adminNotifications.slice(0, 200),
            updatedAt: new Date().toISOString(),
          });
      }
      if (Array.isArray(parsed.studentNotifications)) {
        await svuFirestore
          .collection("payment_settings")
          .doc("student_notifications")
          .set({
            items: parsed.studentNotifications.slice(0, 200),
            updatedAt: new Date().toISOString(),
          });
      }

      return { ok: true };
    } catch (err) {
      console.error("Restore backup error:", err);
      return {
        ok: false,
        error: "حدث خطأ أثناء استعادة البيانات إلى قاعدة البيانات.",
      };
    }
  },
};

/* =========================================================
   حاسبة السعر التلقائية (تشمل الحسم العام + حسم الفرع + الحسم الخاص بالطالب + الكوبون + الدولار)
   ========================================================= */
function calculateOrderPrice(programKey, serviceKey, deadlineStr, options) {
  const opts = options || {};
  const service = SVU_SERVICES[serviceKey];
  const program = SVU_PROGRAMS[programKey];

  if (!service) {
    return {
      basePrice: 0,
      urgentFee: 0,
      programDiscount: 0,
      globalDiscount: 0,
      personalDiscount: 0,
      couponDiscount: 0,
      couponCode: "",
      couponLabel: "",
      discount: 0,
      finalPrice: 0,
      usdEquivalent: 0,
      offerNote: "",
      isUrgent: false,
    };
  }

  const basePrice = Number(service.basePrice || 0);
  const programDiscount = program ? Number(program.discountAmount || 0) : 0;
  const globalDiscount = Number(SVU_CONFIG.globalDiscount || 0);

  let urgentFee = 0;
  let isUrgent = false;
  const configuredUrgentFee = Number(SVU_CONFIG.urgentFee || 0);
  const configuredUrgentDays =
    typeof SVU_CONFIG.urgentDays !== "undefined"
      ? Number(SVU_CONFIG.urgentDays)
      : 3;

  if (deadlineStr && configuredUrgentFee > 0) {
    const daysLeft = getDaysRemaining(deadlineStr);
    if (daysLeft >= 0 && daysLeft <= configuredUrgentDays) {
      urgentFee = configuredUrgentFee;
      isUrgent = true;
    }
  }

  const grossBeforeDiscounts = basePrice + urgentFee;

  // الحسم الخاص بالطالب (إن فعّلته لهذا الطالب من لوحة التحكم)
  let personalDiscount = 0;
  const student = opts.student || null;
  if (student && Number(student.personalDiscountValue || 0) > 0) {
    if (student.personalDiscountType === "percent") {
      const pct = Math.min(
        100,
        Math.max(0, Number(student.personalDiscountValue)),
      );
      personalDiscount = Math.round((grossBeforeDiscounts * pct) / 100);
    } else {
      personalDiscount = Number(student.personalDiscountValue);
    }
  }

  const subtotalBeforeCoupon = Math.max(
    0,
    grossBeforeDiscounts - programDiscount - globalDiscount - personalDiscount,
  );

  // كود الحسم (الكوبون)
  let couponDiscount = 0;
  let couponCode = "";
  let couponLabel = "";
  if (opts.couponCode) {
    const cRes = SVU_COUPONS_MANAGER.validate(
      opts.couponCode,
      student,
      subtotalBeforeCoupon,
    );
    if (cRes.ok) {
      couponDiscount = cRes.discountAmount;
      couponCode = cRes.coupon.code;
      couponLabel = cRes.label;
    }
  }

  const totalDiscount =
    programDiscount + globalDiscount + personalDiscount + couponDiscount;

  const notes = [];
  if (programDiscount > 0 && program && program.offerNote) {
    notes.push(program.offerNote);
  }
  if (globalDiscount > 0 && SVU_CONFIG.globalDiscountNote) {
    notes.push(SVU_CONFIG.globalDiscountNote);
  }
  if (personalDiscount > 0) {
    notes.push(
      student && student.personalDiscountNote
        ? student.personalDiscountNote
        : "حسم خاص مفعّل لحسابك",
    );
  }
  if (couponDiscount > 0 && couponLabel) {
    notes.push(couponLabel);
  }

  const offerNote =
    notes.join(" • ") || (totalDiscount > 0 ? "حسم مفعّل من إدارة المنصة" : "");

  const finalPrice = Math.max(0, grossBeforeDiscounts - totalDiscount);
  const usdEquivalent = SVU_CONFIG.exchangeRateEnabled
    ? convertSypToUsd(finalPrice)
    : 0;

  return {
    basePrice: basePrice,
    urgentFee: urgentFee,
    programDiscount: programDiscount,
    globalDiscount: globalDiscount,
    personalDiscount: personalDiscount,
    couponDiscount: couponDiscount,
    couponCode: couponCode,
    couponLabel: couponLabel,
    discount: totalDiscount,
    finalPrice: finalPrice,
    usdEquivalent: usdEquivalent,
    offerNote: offerNote,
    isUrgent: isUrgent,
  };
}

/* =========================================================
   أدوات مساعدة: الترحيب بالوقت + الاهتزاز + النسخ + التواريخ
   ========================================================= */
function getTimeGreeting(personName) {
  const hour = new Date().getHours();
  let phrase = "مرحباً";
  let icon = "bi-stars";

  if (hour >= 5 && hour < 12) {
    phrase = "صباح الخير";
    icon = "bi-sunrise-fill";
  } else if (hour >= 12 && hour < 17) {
    phrase = "طاب يومك";
    icon = "bi-sun-fill";
  } else if (hour >= 17 && hour < 22) {
    phrase = "مساء الخير";
    icon = "bi-sunset-fill";
  } else {
    phrase = "مساء النور";
    icon = "bi-moon-stars-fill";
  }

  const cleanName = String(personName || "").trim();
  return {
    phrase: phrase,
    icon: icon,
    fullText: cleanName ? phrase + "، " + cleanName : phrase + " بك في منصتك",
  };
}

function svuVibrate(pattern) {
  try {
    if (navigator && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern || 35);
    }
  } catch (e) {}
}

function svuCopyText(text, successMsg) {
  const clean = String(text || "");
  if (!clean) return;
  svuVibrate(25);

  const onCopied = function () {
    showToast(successMsg || "تم النسخ بنجاح!", "success");
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(clean)
      .then(onCopied)
      .catch(function () {
        _fallbackCopy(clean, onCopied);
      });
  } else {
    _fallbackCopy(clean, onCopied);
  }
}

function _fallbackCopy(text, cb) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    if (cb) cb();
  } catch (e) {}
  ta.remove();
}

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
  } catch (e) {
    return dateStr;
  }
}

function formatArabicDateTime(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    return d.toLocaleString("ar-SY", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    return dateStr;
  }
}

/* =========================================================
   شريط مراقبة الاتصال بالإنترنت (Offline Banner)
   ========================================================= */
function initNetworkStatusBanner() {
  if (document.getElementById("svuOfflineBanner")) return;

  const banner = document.createElement("div");
  banner.id = "svuOfflineBanner";
  banner.className = "svu-offline-banner";
  banner.setAttribute("role", "alert");
  document.body.appendChild(banner);

  let hideTimer = null;

  const showOffline = function () {
    clearTimeout(hideTimer);
    banner.classList.remove("is-online");
    banner.innerHTML =
      '<i class="bi bi-wifi-off fs-6"></i>' +
      "<span>لا يتوفر اتصال بالإنترنت حالياً — يتم عرض البيانات المحفوظة مؤقتاً</span>";
    banner.classList.add("show");
    window.dispatchEvent(
      new CustomEvent("svu:network-change", { detail: { online: false } }),
    );
  };

  const showOnlineRestored = function () {
    clearTimeout(hideTimer);
    banner.classList.add("is-online");
    banner.innerHTML =
      '<i class="bi bi-wifi fs-6"></i>' +
      "<span>تمت استعادة الاتصال بالإنترنت — جاري المزامنة اللحظية...</span>";
    banner.classList.add("show");
    window.dispatchEvent(
      new CustomEvent("svu:network-change", { detail: { online: true } }),
    );
    hideTimer = setTimeout(function () {
      banner.classList.remove("show");
    }, 2800);
  };

  window.addEventListener("offline", showOffline);
  window.addEventListener("online", showOnlineRestored);

  if (!navigator.onLine) {
    showOffline();
  }
}

/* =========================================================
   نوافذ التأكيد والتنبيه المخصصة (بديل confirm / alert / prompt)
   ========================================================= */
function _ensureCustomDialogModal() {
  let modalEl = document.getElementById("svuCustomDialogModal");
  if (modalEl) return modalEl;

  modalEl = document.createElement("div");
  modalEl.id = "svuCustomDialogModal";
  modalEl.className = "modal fade";
  modalEl.tabIndex = -1;
  modalEl.setAttribute("data-bs-backdrop", "static");
  modalEl.innerHTML =
    '<div class="modal-dialog modal-dialog-centered modal-sm" style="max-width:410px;">' +
    '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
    '<div class="modal-body p-4 text-center">' +
    '<div id="svuDlgIconWrap" class="svu-confirm-icon-wrap bg-warning bg-opacity-10 text-warning">' +
    '<i id="svuDlgIcon" class="bi bi-exclamation-triangle-fill"></i>' +
    "</div>" +
    '<h5 id="svuDlgTitle" class="fw-bold mb-2">تأكيد الإجراء</h5>' +
    '<p id="svuDlgMessage" class="text-muted small mb-3" style="white-space:pre-line;"></p>' +
    '<div id="svuDlgInputWrap" class="mb-3 d-none text-start">' +
    '<input type="text" id="svuDlgInput" class="form-control" />' +
    '<div id="svuDlgInputError" class="text-danger small mt-1 d-none"></div>' +
    "</div>" +
    '<div class="d-flex justify-content-center gap-2 mt-3">' +
    '<button type="button" id="svuDlgCancelBtn" class="btn btn-light border px-4 fw-semibold">إلغاء</button>' +
    '<button type="button" id="svuDlgConfirmBtn" class="btn btn-primary px-4 fw-bold">تأكيد</button>' +
    "</div>" +
    "</div></div></div>";

  document.body.appendChild(modalEl);
  return modalEl;
}

function svuConfirm(options) {
  const opts =
    typeof options === "string"
      ? { message: options }
      : Object.assign({}, options);

  const modalEl = _ensureCustomDialogModal();
  const iconWrap = document.getElementById("svuDlgIconWrap");
  const iconEl = document.getElementById("svuDlgIcon");
  const titleEl = document.getElementById("svuDlgTitle");
  const msgEl = document.getElementById("svuDlgMessage");
  const inputWrap = document.getElementById("svuDlgInputWrap");
  const cancelBtn = document.getElementById("svuDlgCancelBtn");
  const confirmBtn = document.getElementById("svuDlgConfirmBtn");

  const variant = opts.variant || "warning";
  const themeMap = {
    danger: {
      wrap: "bg-danger bg-opacity-10 text-danger",
      icon: "bi-trash3-fill",
      btn: "btn-danger",
    },
    warning: {
      wrap: "bg-warning bg-opacity-10 text-warning",
      icon: "bi-exclamation-triangle-fill",
      btn: "btn-warning text-dark",
    },
    success: {
      wrap: "bg-success bg-opacity-10 text-success",
      icon: "bi-check-circle-fill",
      btn: "btn-success",
    },
    primary: {
      wrap: "bg-primary bg-opacity-10 text-primary",
      icon: "bi-question-circle-fill",
      btn: "btn-primary",
    },
  };
  const theme = themeMap[variant] || themeMap.warning;

  iconWrap.className = "svu-confirm-icon-wrap " + theme.wrap;
  iconEl.className = "bi " + (opts.icon || theme.icon);
  titleEl.textContent = opts.title || "تأكيد الإجراء";
  msgEl.textContent = opts.message || "";
  inputWrap.classList.add("d-none");

  cancelBtn.classList.remove("d-none");
  cancelBtn.textContent = opts.cancelText || "إلغاء";
  confirmBtn.className = "btn px-4 fw-bold " + theme.btn;
  confirmBtn.textContent = opts.confirmText || "تأكيد";

  svuVibrate(20);

  return new Promise(function (resolve) {
    let settled = false;
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

    const cleanupAndResolve = function (val) {
      if (settled) return;
      settled = true;
      confirmBtn.onclick = null;
      cancelBtn.onclick = null;
      modalEl.removeEventListener("hidden.bs.modal", onHidden);
      resolve(val);
    };

    const onHidden = function () {
      cleanupAndResolve(false);
    };

    confirmBtn.onclick = function () {
      svuVibrate(30);
      modal.hide();
      cleanupAndResolve(true);
    };

    cancelBtn.onclick = function () {
      modal.hide();
      cleanupAndResolve(false);
    };

    modalEl.addEventListener("hidden.bs.modal", onHidden);
    modal.show();
  });
}

function svuAlert(options) {
  const opts =
    typeof options === "string"
      ? { message: options }
      : Object.assign({}, options);

  const modalEl = _ensureCustomDialogModal();
  const iconWrap = document.getElementById("svuDlgIconWrap");
  const iconEl = document.getElementById("svuDlgIcon");
  const titleEl = document.getElementById("svuDlgTitle");
  const msgEl = document.getElementById("svuDlgMessage");
  const inputWrap = document.getElementById("svuDlgInputWrap");
  const cancelBtn = document.getElementById("svuDlgCancelBtn");
  const confirmBtn = document.getElementById("svuDlgConfirmBtn");

  iconWrap.className =
    "svu-confirm-icon-wrap bg-primary bg-opacity-10 text-primary";
  iconEl.className = "bi " + (opts.icon || "bi-info-circle-fill");
  titleEl.textContent = opts.title || "تنبيه";
  msgEl.textContent = opts.message || "";
  inputWrap.classList.add("d-none");
  cancelBtn.classList.add("d-none");
  confirmBtn.className = "btn btn-primary px-4 fw-bold";
  confirmBtn.textContent = opts.confirmText || "حسناً";

  return new Promise(function (resolve) {
    let settled = false;
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

    const finish = function () {
      if (settled) return;
      settled = true;
      confirmBtn.onclick = null;
      modalEl.removeEventListener("hidden.bs.modal", finish);
      resolve();
    };

    confirmBtn.onclick = function () {
      modal.hide();
      finish();
    };

    modalEl.addEventListener("hidden.bs.modal", finish);
    modal.show();
  });
}

function svuPrompt(options) {
  const opts = Object.assign({}, options);
  const modalEl = _ensureCustomDialogModal();
  const iconWrap = document.getElementById("svuDlgIconWrap");
  const iconEl = document.getElementById("svuDlgIcon");
  const titleEl = document.getElementById("svuDlgTitle");
  const msgEl = document.getElementById("svuDlgMessage");
  const inputWrap = document.getElementById("svuDlgInputWrap");
  const inputEl = document.getElementById("svuDlgInput");
  const errEl = document.getElementById("svuDlgInputError");
  const cancelBtn = document.getElementById("svuDlgCancelBtn");
  const confirmBtn = document.getElementById("svuDlgConfirmBtn");

  iconWrap.className =
    "svu-confirm-icon-wrap bg-primary bg-opacity-10 text-primary";
  iconEl.className = "bi " + (opts.icon || "bi-key-fill");
  titleEl.textContent = opts.title || "أدخل القيمة";
  msgEl.textContent = opts.message || "";

  inputWrap.classList.remove("d-none");
  inputEl.type = opts.inputType || "text";
  inputEl.placeholder = opts.placeholder || "";
  inputEl.value = opts.defaultValue || "";
  errEl.classList.add("d-none");

  cancelBtn.classList.remove("d-none");
  cancelBtn.textContent = opts.cancelText || "إلغاء";
  confirmBtn.className = "btn btn-primary px-4 fw-bold";
  confirmBtn.textContent = opts.confirmText || "حفظ";

  return new Promise(function (resolve) {
    let settled = false;
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

    const finish = function (val) {
      if (settled) return;
      settled = true;
      confirmBtn.onclick = null;
      cancelBtn.onclick = null;
      modalEl.removeEventListener("hidden.bs.modal", onHidden);
      resolve(val);
    };

    const onHidden = function () {
      finish(null);
    };

    confirmBtn.onclick = function () {
      const val = inputEl.value.trim();
      if (opts.minLength && val.length < opts.minLength) {
        errEl.textContent =
          "يرجى إدخال " + opts.minLength + " أحرف/أرقام على الأقل.";
        errEl.classList.remove("d-none");
        return;
      }
      svuVibrate(25);
      modal.hide();
      finish(val);
    };

    cancelBtn.onclick = function () {
      modal.hide();
      finish(null);
    };

    modalEl.addEventListener("hidden.bs.modal", onHidden);
    modal.show();
    setTimeout(function () {
      inputEl.focus();
    }, 250);
  });
}

/* =========================================================
   محرك الصوت (Web Audio API) - بدون ملفات خارجية
   ========================================================= */
function playNotificationSound(type) {
  const soundType = type || "status";
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = function (freq, startTime, duration, volume) {
      const vol = typeof volume === "number" ? volume : 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(vol, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    if (soundType === "status") {
      playTone(587.33, now, 0.14);
      playTone(880.0, now + 0.12, 0.22);
    } else if (soundType === "success") {
      playTone(523.25, now, 0.12);
      playTone(659.25, now + 0.1, 0.12);
      playTone(783.99, now + 0.2, 0.25);
    } else if (soundType === "error") {
      playTone(260, now, 0.18, 0.15);
      playTone(210, now + 0.15, 0.22, 0.15);
    }
  } catch (e) {}
}

/* =========================================================
   نظام الإشعارات الداخلية المنبثقة (Toast + إشعارات مخصّصة حسب حالة الطلب)
   ========================================================= */
function showToast(message, type, title) {
  const toastType = type || "success";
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

  const theme = styles[toastType] || styles.info;
  const toastEl = document.createElement("div");
  toastEl.className =
    "svu-toast-rich d-flex align-items-center gap-2 text-white px-4 py-3 rounded-3 shadow-lg";
  toastEl.style.backgroundColor = theme.bg;
  toastEl.style.minWidth = "280px";
  toastEl.style.maxWidth = "390px";
  toastEl.style.transition = "all 0.3s ease";
  toastEl.style.opacity = "0";
  toastEl.style.transform = "translateY(-10px)";

  toastEl.innerHTML =
    '<i class="bi ' +
    theme.icon +
    ' fs-5 flex-shrink-0"></i>' +
    '<div class="flex-grow-1">' +
    (title
      ? '<div class="fw-bold small mb-1" style="color:#fde68a;">' +
        title +
        "</div>"
      : "") +
    '<div class="small fw-semibold">' +
    message +
    "</div></div>" +
    '<button type="button" class="btn-close btn-close-white btn-sm flex-shrink-0" aria-label="Close"></button>';

  toastEl.querySelector("button").addEventListener("click", function () {
    toastEl.remove();
  });
  container.appendChild(toastEl);

  requestAnimationFrame(function () {
    toastEl.style.opacity = "1";
    toastEl.style.transform = "translateY(0)";
  });

  setTimeout(function () {
    toastEl.style.opacity = "0";
    toastEl.style.transform = "translateY(-10px)";
    setTimeout(function () {
      toastEl.remove();
    }, 300);
  }, 4500);
}

function showStatusPopupNotification(statusKey, orderId, customText) {
  const st = SVU_STATUSES[statusKey] || SVU_STATUSES.pending;
  const heading = "الطلب " + orderId + " — " + st.label;
  const bodyText = customText || st.studentMsg;
  svuVibrate(statusKey === "done" ? [40, 30, 60] : 30);
  playNotificationSound(statusKey === "done" ? "success" : "status");
  showToast(bodyText, st.toastType || "info", heading);
}

// تفعيل شريط مراقبة الإنترنت فور جاهزية DOM
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initNetworkStatusBanner);
} else {
  initNetworkStatusBanner();
}

// بدء الاتصال السحابي فور تحميل الملف
SVU_CLOUD.ready = SVU_CLOUD.init();

// تسجيل تطبيق الويب التقدّمي (PWA)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./sw.js").catch(function (err) {
      console.log("PWA ServiceWorker skipped:", err);
    });
  });
}
/* === نهاية ملف data.js === */
