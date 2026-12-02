/* =========================================================
   منصة المرشد الأكاديمي (SVU) - البيانات والربط مع Firebase Firestore
   ========================================================= */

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

function _applyCatalogSnapshot(data) {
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
}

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
   محرك الاتصال السحابي والمزامنة اللحظية (SVU_CLOUD)
   ========================================================= */
let svuFirestore = null;
let _studentsCache = [];
let _ordersCache = [];
let _paymentSettingsCache = null;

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
  splash.innerHTML =
    '<div style="font-size:1.7rem;font-weight:800;margin-bottom:14px;letter-spacing:0.5px;">' +
    SVU_CONFIG.brandName +
    "</div>" +
    '<div class="spinner-border text-light mb-3" role="status" style="width:2.5rem;height:2.5rem;"></div>' +
    '<div style="font-size:0.95rem;opacity:0.9;">جاري تهيئة النظام والاتصال بقاعدة البيانات...</div>';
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
          showToast(
            "الاتصال بقاعدة البيانات بطيء أو غير متوفر حالياً، تحقق من الإنترنت.",
            "warning",
          );
        }
      }, 8000);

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
          _ordersCache = list;

          const wasLoaded = ordersLoaded;
          ordersLoaded = true;
          checkAllLoaded();

          if (wasLoaded) {
            const isLocal = Date.now() - _lastLocalOrdersWrite < 2500;
            window.dispatchEvent(
              new CustomEvent("svu:orders-updated", {
                detail: { isLocal: isLocal },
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
              window.dispatchEvent(new CustomEvent("svu:catalog-updated"));
            }
          },
          function (err) {
            console.error("Firestore catalog error:", err);
            catalogLoaded = true;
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
   نظام حسابات الطلاب (SVU_AUTH) - مربوط بـ Firestore
   ========================================================= */
const SVU_AUTH = {
  SESSION_KEY: "svu_current_student_id_v1",

  getStudents() {
    return _studentsCache;
  },

  async register(data) {
    const fullName = data.fullName;
    const studentId = data.studentId;
    const phone = data.phone;
    const program = data.program;
    const password = data.password;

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
      return s.phone === cleanPhone;
    });
    if (existsPhone) {
      return { ok: false, error: "رقم الواتساب هذا مرتبط بحساب آخر مسبقاً." };
    }

    const newStudent = {
      id: "STU-" + Date.now().toString().slice(-6),
      fullName: fullName.trim(),
      studentId: cleanStudentId,
      phone: cleanPhone,
      program: program,
      password: password,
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

    const found = students.find(function (s) {
      return (
        String(s.studentId || "").toLowerCase() === cleanId ||
        String(s.phone || "").toLowerCase() === cleanId
      );
    });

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

    _ordersCache = [newOrder].concat(
      _ordersCache.filter(function (o) {
        return o.id !== newOrder.id;
      }),
    );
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
    const finalUpdates = Object.assign({}, updates);

    if (historyAction) {
      const existingHistory =
        index !== -1 && Array.isArray(_ordersCache[index].history)
          ? _ordersCache[index].history.slice(0, 49)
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
    return index !== -1 ? _ordersCache[index] : null;
  },

  deleteOrder(orderId) {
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
  } catch (e) {
    // تجاهل الخطأ في حال حظر المتصفح للصوت
  }
}

/* =========================================================
   نظام الإشعارات الأنيقة (Toast Notifications)
   ========================================================= */
function showToast(message, type) {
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
    "d-flex align-items-center gap-2 text-white px-4 py-3 rounded-3 shadow-lg";
  toastEl.style.backgroundColor = theme.bg;
  toastEl.style.minWidth = "280px";
  toastEl.style.maxWidth = "380px";
  toastEl.style.transition = "all 0.3s ease";
  toastEl.style.opacity = "0";
  toastEl.style.transform = "translateY(-10px)";

  toastEl.innerHTML =
    '<i class="bi ' +
    theme.icon +
    ' fs-5"></i>' +
    '<span class="small fw-semibold flex-grow-1">' +
    message +
    "</span>" +
    '<button type="button" class="btn-close btn-close-white btn-sm" aria-label="Close"></button>';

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
  }, 3800);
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
