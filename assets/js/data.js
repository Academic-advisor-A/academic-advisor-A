/* =========================================================
   منصة المرشد الأكاديمي (SVU) - البيانات والربط مع Firebase Firestore
   ========================================================= */

const SVU_BRAND_CACHE_KEY = "svu_brand_cache_v2";
const SVU_CATALOG_CACHE_KEY = "svu_catalog_cache_v2";

const DEFAULT_SVU_CONFIG = {
  brandName: "المرشد الأكاديمي A+",
  whatsappNumber: "963936460067",
  whatsappChannel: "https://whatsapp.com/channel/0029Vb9IAPwJf05Y7W93gN04",
  currency: "ل.س",
  urgentFee: 50000,
  urgentDays: 3,
  globalDiscount: 0, // 0 = لا يوجد أي حسم إلا إذا أضفته من لوحة التحكم
  globalDiscountNote: "",
  showOfferBanner: false, // مخفي افتراضياً حتى تفعّل عرضاً من لوحة التحكم
  offerBannerBadge: "عروض الفصل الحالي",
  offerBannerTitle: "عروض خاصة وحسومات لطلاب الجامعة الافتراضية",
  offerBannerDesc:
    "استفد من أسعارنا التفضيلية وحزم المواد عند تفعيل العروض الفصلية.",
  servicesSectionTitle: "خدماتنا الأكاديمية المتكاملة",
  servicesSectionSubtitle:
    "اختر الخدمة التي تحتاجها ودع فريقنا المختص يتولى المهمة باحترافية",
  appVersion: "1.0", // رقم الإصدار الحالي للتطبيق (يتحكم بصفحة التحميل وشريط التحديث)
  appUpdateNotice: "", // ملاحظة اختيارية تظهر للطلاب عند توفر تحديث جديد
  apkDownloadUrl: "Academic-Advisor-A+.apk", // رابط ملف الـ APK
  oneSignalAppId: "", // يُعبأ عند ربط OneSignal لإشعارات الخلفية
  oneSignalRestKey: "", // مفتاح REST API من OneSignal (اختياري)
};

const SVU_CONFIG = JSON.parse(JSON.stringify(DEFAULT_SVU_CONFIG));

// الأسئلة الشائعة الافتراضية (أسئلتك الـ 5 الأصلية - قابلة للإضافة والتعديل والحذف والترتيب من لوحة التحكم)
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

// الصلاحيات الافتراضية لأي مشرف جديد تضيفه لاحقاً
const DEFAULT_MEMBER_PERMISSIONS = {
  viewOverview: true,
  viewRevenue: false,
  viewOrders: true,
  ordersScope: "assigned", // "assigned" = الطلبات المخصّصة له فقط | "all" = جميع الطلبات
  assignOrders: false,
  manageOrderWork: true, // تغيير حالة الطلب ورفع ملف الحل النهائي
  editOrderPrice: false,
  deleteOrders: false,
  reviewPayments: false,
  editPaymentSettings: false,
  viewStudents: false,
  manageStudents: false,
  manageCatalog: false, // إدارة الخدمات والأسعار والأفرع والأسئلة الشائعة وبيانات الموقع
  exportExcel: false,
};

// حساب المالك الافتراضي الوحيد (يمكنك تعديل اسمه وكلمة مروره وإضافة الفريق من لوحة التحكم)
const DEFAULT_SVU_ADMINS = [
  {
    id: "OWNER-1",
    name: "سلمان (المالك)",
    username: "admin",
    password: "svu2026",
    isOwner: true,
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

// 1. الفروع الدراسية الافتراضية (جميع الحسومات 0 افتراضياً)
const DEFAULT_SVU_PROGRAMS = {
  tic: {
    name: "المعهد التقاني للحاسوب (TIC)",
    discountAmount: 0,
    offerNote: "",
  },
  ite: {
    name: "هندسة المعلوماتية (ITE)",
    discountAmount: 0,
    offerNote: "",
  },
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

const SVU_PROGRAMS = JSON.parse(JSON.stringify(DEFAULT_SVU_PROGRAMS));

// 2. الخدمات المتاحة وأسعارها الافتراضية (تتحدث تلقائياً في الرئيسية وصفحة الطلب)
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
    studentMsg: "مبارك! طلبك أصبح جاهزاً للتحميل الآن من لوحة المتابعة.",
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
   الكاش المحلي الفوري للهوية البصرية (Zero-Flicker Cache)
   ========================================================= */
function _saveLocalCatalogCache() {
  try {
    const brandData = {
      brandName: SVU_CONFIG.brandName,
      whatsappNumber: SVU_CONFIG.whatsappNumber,
      currency: SVU_CONFIG.currency,
    };
    localStorage.setItem(SVU_BRAND_CACHE_KEY, JSON.stringify(brandData));

    const catalogData = {
      config: SVU_CONFIG,
      programs: SVU_PROGRAMS,
      services: SVU_SERVICES,
      faqs: SVU_FAQS,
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
   إدارة الكتالوج الديناميكي (الخدمات + الأفرع + الأسئلة الشائعة + الإعدادات + الفريق)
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
  const isOwner = Boolean(a && a.isOwner === true);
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
    active: isOwner ? true : a.active !== false,
    permissions: perms,
    createdAt: a.createdAt || new Date().toISOString(),
  };
}

function _applyCatalogSnapshot(data, skipLocalSave) {
  if (!data || typeof data !== "object") return;

  if (data.config && typeof data.config === "object") {
    SVU_CONFIG.brandName =
      data.config.brandName || DEFAULT_SVU_CONFIG.brandName;
    SVU_CONFIG.whatsappNumber =
      data.config.whatsappNumber || DEFAULT_SVU_CONFIG.whatsappNumber;
    SVU_CONFIG.whatsappChannel =
      typeof data.config.whatsappChannel === "string"
        ? data.config.whatsappChannel
        : DEFAULT_SVU_CONFIG.whatsappChannel;
    SVU_CONFIG.currency = data.config.currency || DEFAULT_SVU_CONFIG.currency;
    SVU_CONFIG.urgentFee =
      typeof data.config.urgentFee !== "undefined"
        ? Number(data.config.urgentFee)
        : DEFAULT_SVU_CONFIG.urgentFee;
    SVU_CONFIG.urgentDays =
      typeof data.config.urgentDays !== "undefined"
        ? Number(data.config.urgentDays)
        : DEFAULT_SVU_CONFIG.urgentDays;
    SVU_CONFIG.globalDiscount =
      typeof data.config.globalDiscount !== "undefined"
        ? Number(data.config.globalDiscount)
        : 0;
    SVU_CONFIG.globalDiscountNote = data.config.globalDiscountNote || "";
    SVU_CONFIG.showOfferBanner = Boolean(data.config.showOfferBanner);
    SVU_CONFIG.offerBannerBadge =
      data.config.offerBannerBadge || DEFAULT_SVU_CONFIG.offerBannerBadge;
    SVU_CONFIG.offerBannerTitle =
      data.config.offerBannerTitle || DEFAULT_SVU_CONFIG.offerBannerTitle;
    SVU_CONFIG.offerBannerDesc =
      data.config.offerBannerDesc || DEFAULT_SVU_CONFIG.offerBannerDesc;
    SVU_CONFIG.servicesSectionTitle =
      typeof data.config.servicesSectionTitle === "string" &&
      data.config.servicesSectionTitle.trim()
        ? data.config.servicesSectionTitle
        : DEFAULT_SVU_CONFIG.servicesSectionTitle;
    SVU_CONFIG.servicesSectionSubtitle =
      typeof data.config.servicesSectionSubtitle === "string"
        ? data.config.servicesSectionSubtitle
        : DEFAULT_SVU_CONFIG.servicesSectionSubtitle;
    SVU_CONFIG.appVersion =
      typeof data.config.appVersion === "string" &&
      data.config.appVersion.trim()
        ? data.config.appVersion.trim()
        : DEFAULT_SVU_CONFIG.appVersion;
    SVU_CONFIG.appUpdateNotice =
      typeof data.config.appUpdateNotice === "string"
        ? data.config.appUpdateNotice.trim()
        : DEFAULT_SVU_CONFIG.appUpdateNotice;
    SVU_CONFIG.apkDownloadUrl =
      typeof data.config.apkDownloadUrl === "string" &&
      data.config.apkDownloadUrl.trim()
        ? data.config.apkDownloadUrl.trim()
        : DEFAULT_SVU_CONFIG.apkDownloadUrl;
    SVU_CONFIG.oneSignalAppId =
      typeof data.config.oneSignalAppId === "string"
        ? data.config.oneSignalAppId.trim()
        : DEFAULT_SVU_CONFIG.oneSignalAppId;
    SVU_CONFIG.oneSignalRestKey =
      typeof data.config.oneSignalRestKey === "string"
        ? data.config.oneSignalRestKey.trim()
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

  if (Array.isArray(data.admins) && data.admins.length > 0) {
    const normalized = data.admins.map(_normalizeAdminObject);
    const hasOwner = normalized.some(function (x) {
      return x.isOwner === true;
    });
    if (!hasOwner) {
      normalized[0].isOwner = true;
      normalized[0].active = true;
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
   نظام المالك والفريق والصلاحيات التفصيلية (SVU_ADMIN_AUTH)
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

  getOwner() {
    return (
      _adminsCache.find(function (a) {
        return a.isOwner === true;
      }) || _adminsCache[0]
    );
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
        error: "تم إيقاف هذا الحساب من قبل مالك المنصة.",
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

  isOwner(adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    return Boolean(admin && admin.isOwner === true);
  },

  hasPermission(permKey, adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin) return false;
    if (permKey === "manageTeam") {
      return admin.isOwner === true; // محصورة بالمالك فقط ولا تُمنح لأحد غيره
    }
    if (admin.isOwner === true) return true;
    return Boolean(admin.permissions && admin.permissions[permKey]);
  },

  getOrdersScope(adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin) return "assigned";
    if (admin.isOwner === true) return "all";
    if (admin.permissions && admin.permissions.ordersScope === "all") {
      return "all";
    }
    return "assigned";
  },

  canSeeOrder(order, adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin || !order) return false;
    if (admin.isOwner === true) return true;
    if (this.getOrdersScope(admin) === "all") return true;
    return order.assignedAdminId === admin.id;
  },

  getVisibleOrders(adminObj) {
    const self = this;
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin) return [];
    if (admin.isOwner === true || this.getOrdersScope(admin) === "all") {
      return SVU_DB.getOrders();
    }
    return SVU_DB.getOrders().filter(function (o) {
      return self.canSeeOrder(o, admin);
    });
  },

  async saveOwnerCredentials(data) {
    if (!this.isOwner()) {
      return { ok: false, error: "غير مصرّح لك بتعديل بيانات المالك." };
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
    const ownerIdx = list.findIndex(function (a) {
      return a.isOwner === true;
    });
    if (ownerIdx === -1) return { ok: false, error: "حساب المالك غير موجود." };

    const duplicate = list.find(function (a, i) {
      return (
        i !== ownerIdx &&
        String(a.username || "").toLowerCase() === cleanUser.toLowerCase()
      );
    });
    if (duplicate) {
      return { ok: false, error: "اسم المستخدم هذا مستخدم لحساب مشرف آخر." };
    }

    list[ownerIdx].name = cleanName;
    list[ownerIdx].username = cleanUser;
    list[ownerIdx].password = cleanPass;

    _adminsCache = list;
    await SVU_CATALOG.saveAll();
    return { ok: true, admin: list[ownerIdx] };
  },

  async saveTeamMember(data) {
    if (!this.isOwner()) {
      return { ok: false, error: "فقط مالك المنصة يمكنه إدارة حسابات الفريق." };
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

    if (data.id) {
      const idx = list.findIndex(function (a) {
        return a.id === data.id;
      });
      if (idx === -1) return { ok: false, error: "الحساب غير موجود." };
      if (list[idx].isOwner === true) {
        return {
          ok: false,
          error: "لتعديل بيانات المالك استخدم نموذج تعديل حساب المالك.",
        };
      }

      list[idx] = Object.assign({}, list[idx], {
        name: cleanName,
        username: cleanUser,
        password: cleanPass,
        active: data.active !== false,
        permissions: cleanPerms,
      });
    } else {
      list.push({
        id: "ADM-" + Date.now().toString().slice(-5),
        name: cleanName,
        username: cleanUser,
        password: cleanPass,
        isOwner: false,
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
    if (!this.isOwner()) {
      return { ok: false, error: "صلاحية محصورة بمالك المنصة فقط." };
    }
    const list = JSON.parse(JSON.stringify(_adminsCache));
    const idx = list.findIndex(function (a) {
      return a.id === adminId;
    });
    if (idx === -1) return { ok: false, error: "الحساب غير موجود." };
    if (list[idx].isOwner === true) {
      return { ok: false, error: "لا يمكن إيقاف حساب المالك." };
    }

    list[idx].active = list[idx].active === false ? true : false;
    _adminsCache = list;
    await SVU_CATALOG.saveAll();
    return { ok: true, admin: list[idx] };
  },

  async deleteTeamMember(adminId) {
    if (!this.isOwner()) {
      return { ok: false, error: "صلاحية محصورة بمالك المنصة فقط." };
    }
    const target = _adminsCache.find(function (a) {
      return a.id === adminId;
    });
    if (!target) return { ok: false, error: "الحساب غير موجود." };
    if (target.isOwner === true) {
      return { ok: false, error: "لا يمكن حذف حساب المالك." };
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

  // إرسال إشعار Push حقيقي عبر OneSignal (يصل حتى لو التطبيق مغلق بالكامل)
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

  // إشعار محلي عبر Service Worker (يعمل فوراً عند فتح التطبيق أو بالخلفية)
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

      // 2. الاستماع اللحظي لجدول الطلبات مع كشف دقيق للطلبات الجديدة وتغيير الحالات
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

      // 4. الاستماع اللحظي للكتالوج والأسئلة الشائعة وحسابات الفريق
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

      // 5. الاستماع اللحظي لإحصائيات صفحة التحميل (لا يعيق التحميل الأولي)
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
          function (err) {
            console.log("Firestore app_stats skipped:", err);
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
   نظام حسابات الطلاب (SVU_AUTH) - مربوط بـ Firestore
   ========================================================= */
const SVU_AUTH = {
  SESSION_KEY: "svu_current_student_id_v1",

  getStudents() {
    return _studentsCache;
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
      return {
        ok: false,
        error: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
      };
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
      return {
        ok: false,
        error: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
      };
    }

    if (password.length < 6) {
      return {
        ok: false,
        error: "يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.",
      };
    }

    const students = this.getStudents();

    const existsStudentId = students.some(function (s) {
      return (
        String(s.studentId || "").toLowerCase() === cleanStudentId.toLowerCase()
      );
    });
    if (existsStudentId) {
      return {
        ok: false,
        error: "هذا الرقم الجامعي مسجّل مسبقاً، يرجى تسجيل الدخول.",
      };
    }

    const existsPhone = students.some(function (s) {
      return String(s.phone || "").trim() === cleanPhone;
    });
    if (existsPhone) {
      return { ok: false, error: "رقم الواتساب هذا مرتبط بحساب آخر مسبقاً." };
    }

    const existsEmail = students.some(function (s) {
      if (!s.email) return false;
      return normalizeEmailForDuplicateCheck(s.email) === canonicalEmail;
    });
    if (existsEmail) {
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
    if (!check.ok) {
      return check;
    }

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
    if (idx === -1) {
      return { ok: false, error: "الحساب غير موجود." };
    }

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

    // التحقق من إضافة أو تحديث البريد الإلكتروني وتوثيقه
    if (typeof data.email !== "undefined") {
      const emailCheck = this.validateEmailForProfile(accountId, data.email);
      if (!emailCheck.ok) {
        return { ok: false, error: emailCheck.error };
      }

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
      } else if (nextEmail && nextEmail === prevEmail && data.emailVerified) {
        updates.emailVerified = true;
      }
    }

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

  async resetStudentPassword(accountId, newPassword) {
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
      _studentsCache[idx] = Object.assign({}, _studentsCache[idx], updates);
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
   إدارة الطلبات السحابية + الإسناد + سجل الحركات (SVU_DB)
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
    const newOrder = Object.assign({ id: newId }, orderData, {
      status: "pending",
      solutionFileName: "",
      solutionLink: "",
      assignedAdminId: "",
      assignedAdminName: "",
      history: [
        {
          action: "تم إنشاء الطلب من قبل الطالب",
          byName: orderData.studentName || "طالب",
          byUsername: orderData.studentId || "",
          at: nowIso,
        },
      ],
      createdAt: nowIso,
    });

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

  updateOrder(orderId, updates, historyAction, customActor) {
    const index = _ordersCache.findIndex(function (o) {
      return o.id === orderId;
    });
    const oldOrder = index !== -1 ? _ordersCache[index] : null;
    const finalUpdates = Object.assign({}, updates);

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

    // إرسال إشعار Push للطالب عبر OneSignal عند تغيير حالة طلبه من لوحة التحكم
    if (
      oldOrder &&
      finalUpdates.status &&
      finalUpdates.status !== oldOrder.status &&
      oldOrder.studentAccountId &&
      !customActor
    ) {
      const stInfo = SVU_STATUSES[finalUpdates.status];
      SVU_PUSH.sendRemotePush({
        targetExternalId: "student_" + oldOrder.studentAccountId,
        title: "تحديث طلبك " + orderId + " - " + SVU_CONFIG.brandName,
        message: stInfo
          ? 'أصبحت حالة طلبك: "' + stInfo.label + '" — ' + stInfo.studentMsg
          : "تم تحديث حالة طلبك الآن.",
        url:
          window.location.origin +
          window.location.pathname.replace(/[^/]*$/, "student-dashboard.html"),
      });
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

  // تنظيف جميع الطلبات التجريبية وتصفير عداد الفواتير (حصري للمالك قبل الإطلاق)
  async clearAllOrdersAndResetCounter() {
    if (!SVU_ADMIN_AUTH.isOwner()) {
      return { ok: false, error: "هذه العملية محصورة بمالك المنصة فقط." };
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
   حاسبة السعر التلقائية (بدون حسومات إلا ما تضيفه من اللوحة)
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

  const basePrice = Number(service.basePrice || 0);
  const programDiscount = program ? Number(program.discountAmount || 0) : 0;
  const globalDiscount = Number(SVU_CONFIG.globalDiscount || 0);
  const discount = programDiscount + globalDiscount;

  const notes = [];
  if (programDiscount > 0 && program && program.offerNote) {
    notes.push(program.offerNote);
  }
  if (globalDiscount > 0 && SVU_CONFIG.globalDiscountNote) {
    notes.push(SVU_CONFIG.globalDiscountNote);
  }
  const offerNote =
    notes.join(" • ") || (discount > 0 ? "حسم مفعّل من إدارة المنصة" : "");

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

  const finalPrice = Math.max(0, basePrice + urgentFee - discount);

  return {
    basePrice: basePrice,
    urgentFee: urgentFee,
    discount: discount,
    finalPrice: finalPrice,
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

  const variant = opts.variant || "warning"; // danger | warning | primary | success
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

// إشعار داخلي منبثق مخصص حسب حالة الطلب (للطالب والأدمن)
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
