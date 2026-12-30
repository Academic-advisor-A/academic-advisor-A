/* =========================================================
   منصة المرشد الأكاديمي (SVU) - البيانات والربط مع Firebase Auth + Firestore
   الإصدار الشامل v3.0 المحصّن (Offline/3G Persistence + الطلبات اليدوية +
   الصيانة المتعددة + القاموس الأوفلاين + آلة الزمن + فاحص الإشعارات + الموزّع الذكي)
   (الجزء 1 من 4)
   ========================================================= */
const SVU_BRAND_CACHE_KEY = "svu_brand_cache_v4";
const SVU_CATALOG_CACHE_KEY = "svu_catalog_cache_v4";
const SVU_V3_GLOSSARY_CACHE_KEY = "svu_v3_glossary_cache_v1";
const SVU_V3_MAINTENANCE_CACHE_KEY = "svu_v3_maintenance_cache_v1";

const DEFAULT_SVU_CONFIG = {
  brandName: "المرشد الأكاديمي A+",
  whatsappNumber: "963936460067",
  whatsappLabel1: "الطلبات والاستفسارات",
  whatsappNumber2: "963936933252",
  whatsappLabel2: "الدعم الفني",
  whatsappChannel: "https://whatsapp.com/channel/0029Vb9IAPwJf05Y7W93gN04",
  facebookGroup: "https://www.facebook.com/share/g/1KqQm6WAJ7/",
  telegramChannel: "https://t.me/academic_advisor2027",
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
  usdRoundingStep: 0.5, // 0.01 | 0.5 | 1
  exchangeRateNote: "سعر الصرف المعتمد للتحويل بالدولار عبر شام كاش",
  exchangeRateUpdatedAt: "",

  // مفاتيح الأنظمة المالية الأساسية
  couponsEnabled: true,
  depositSystemEnabled: true,

  // إصدار التطبيق والتحديثات
  appVersion: "3.0",
  appUpdateNotice: "",
  apkDownloadUrl: "Academic-Advisor-A+.apk",

  // =========================================================
  // 1. مركز التحكم الشامل بإظهار وإخفاء جميع الميزات (Feature Flags)
  // =========================================================
  features: {
    // الأدوات الأكاديمية
    passCalculator: true,
    studyPlanMap: true,
    mockExam: false,
    pdfTools: true,
    examReminders: true,
    mofadalaRadar: true,
    quickLinks: true,
    partnerFinder: true,
    studyRoom: true,

    // أدوات الطالب الاحترافية v3.0
    sessionRadar: true,
    projectSplitter: true,
    svuGlossary: true,
    timezoneSync: true,
    privacyShield: true,

    // النمو والولاء والمبيعات
    referralProgram: true,
    groupOrders: true,
    studentWallet: true,
    bundles: true,
    loyaltyRanks: true,
    luckyWheel: false,
    graduationCard: true,
    semesterWrapped: true,
    autoReviews: true,
    portfolio: false,
    capacityBar: true,
    serviceQuiz: true,
    guestPreview: true,
    livePolls: true,
    semesterPulse: true,

    // تجربة الطلب والتفاعل
    smartBriefBuilder: true,
    liveOrderTracker: true,
    orderChat: true,
    depositTeaser: true,
    orderEditAndInquiry: true,
    invoiceExport: true,
    consultations: true,

    // الحيوية والحركة
    seasonsEngine: true,
    skyHeader: true,
    customThemes: true,
    smartBot: true,
    unifiedSearch: true,
    interactiveCards: true,
    animatedIcons: true,
    scrollReveal: true,
    swipeGestures: true,
    newsTicker: true,

    // لوحة التحكم المتقدمة (v2 + v3)
    adminKanban: true,
    adminAnalytics: true,
    adminCommissions: true,
    adminQuickReplies: true,
    adminWeeklyReport: true,
    adminCommandPalette: true,
    adminZeroPendingCelebration: true,
    adminManualOrders: true,
    adminFraudGuard: true,
    adminWorkloadHeatmap: true,
    adminNetProfitCalc: true,
    adminDropOffRadar: true,
    adminQualityGate: true,
    adminAuditUndo: true,
    adminSmartDispatcher: true,
    adminWinBackRadar: true,
    adminCashflowForecast: true,
    adminLivePreview: true,
    adminPromoGenerator: true,
    adminCustomQuotes: true,
    adminStorageGuard: true,
    adminPinLock: true,
    adminMaintenanceSwitch: true,
    adminUnansweredQueries: true,
  },

  // =========================================================
  // 2. إعدادات محرك الأجواء والمواسم وترويسة السماء
  // =========================================================
  seasonEffect: "snow",
  seasonIntensity: "medium",
  seasonApplyTo: {
    home: true,
    student: true,
    download: true,
    admin: true,
  },
  skyHeaderMode: "auto",

  // =========================================================
  // 3. إعدادات شريط الأخبار، المقاعد، الضغط العالي، والخط الزمني للفصل
  // =========================================================
  newsTickerSpeed: 28,
  newsTickerItems: [
    "مرحباً بكم في منصة المرشد الأكاديمي A+ لطلاب الجامعة الافتراضية السورية",
    "تابعوا أحدث العروض وأكواد الحسم من خلال حسابكم داخل المنصة",
  ],

  capacityTotal: 15,
  capacityRemaining: 6,
  capacityLabel: "المقاعد المتبقية لاستلام وظائف ومشاريع هذا الأسبوع",

  busyModeEnabled: false,
  busyModeTitle: "ضغط طلبات مرتفع حالياً",
  busyModeMessage:
    "نشهد حالياً ضغطاً عالياً في تسليمات الفصل، قد تستغرق الطلبات الجديدة وقتاً أطول قليلاً. نشكر تفهمكم!",
  busyModeBlockUrgent: false,

  semesterPulseTitle: "نبض الفصل الدراسي الحالي",
  semesterStage: 2,
  semesterStagesLabels: [
    "التسجيل والمفاضلة",
    "فترة الوظائف",
    "فترة الامتحانات",
    "صدور النتائج",
  ],
  semesterNextEventTitle: "الموعد القادم لتسليم الوظائف",
  semesterNextEventDate: "",

  // =========================================================
  // 4. إعدادات رادار المفاضلة
  // =========================================================
  mofadalaActiveNow: false,
  mofadalaTitle: "رادار المفاضلة والرسوم التفاعلي",
  mofadalaClosedMessage:
    "هذا القسم يعمل تلقائياً فور بدء التسجيل الرسمي على مفاضلة الجامعة الافتراضية السورية — تابعنا ليصلك التنبيه فور الفتح!",
  mofadalaOpenNote:
    "التسجيل على المفاضلة مفتوح الآن! أدخل شهادتك ومعدلك لمعرفة الأفرع المتاحة لك وتكلفة الفصل التقريبية.",

  // =========================================================
  // 5. إعدادات نظام «ادعُ صديقك»
  // =========================================================
  referralRewardMode: "wallet",
  referralRewardValue: 25000,
  referralRewardType: "fixed",
  referralMinOrderAmount: 50000,
  referralNote:
    "شارك كود الدعوة الخاص بك مع زملائك؛ فور إتمام أول طلب مدفوع لأي صديق ينضم عبر كودك، تحصل أنت تلقائياً على مكافأتك!",

  // =========================================================
  // 6. إعدادات نظام «طلب الشلّة»
  // =========================================================
  groupOrderAllowedServices: ["assignment", "project", "arcgis"],
  groupOrderExpiryHours: 48,
  groupOrderAllowSinglePayer: true,
  groupOrderTiers: [
    { members: 2, discountPercent: 10, label: "شخصان (خصم 10%)" },
    { members: 3, discountPercent: 15, label: "3 أشخاص (خصم 15%)" },
    { members: 4, discountPercent: 20, label: "4 أشخاص فأكثر (خصم 20%)" },
  ],

  // =========================================================
  // 7. إعدادات رتب الولاء (VIP Levels)
  // =========================================================
  loyaltyDiscountsEnabled: false,
  loyaltyTiers: [
    {
      id: "freshman",
      name: "مستجد",
      minOrders: 0,
      discountPercent: 0,
      icon: "bi-mortarboard",
      color: "#64748b",
      bg: "#f1f5f9",
      frameColor: "#94a3b8",
    },
    {
      id: "diligent",
      name: "مجتهد",
      minOrders: 2,
      discountPercent: 3,
      icon: "bi-lightning-charge-fill",
      color: "#0369a1",
      bg: "#e0f2fe",
      frameColor: "#0ea5e9",
    },
    {
      id: "honors",
      name: "متفوّق",
      minOrders: 5,
      discountPercent: 5,
      icon: "bi-star-fill",
      color: "#7c3aed",
      bg: "#ede9fe",
      frameColor: "#8b5cf6",
    },
    {
      id: "aplus_star",
      name: "نجم A+",
      minOrders: 9,
      discountPercent: 10,
      icon: "bi-trophy-fill",
      color: "#b45309",
      bg: "#fef3c7",
      frameColor: "#f59e0b",
    },
  ],

  // =========================================================
  // 8. إعدادات عجلة الحظ التفاعلية (Spin & Win)
  // =========================================================
  wheelTriggerMode: "both",
  wheelCooldownDays: 7,
  wheelTitle: "عجلة الحظ من المرشد الأكاديمي A+",
  wheelSubtitle: "جرّب حظك واربح حسماً فورياً أو رصيداً لمحفظتك!",
  wheelSegments: [
    {
      id: "seg_1",
      label: "حسم 5%",
      type: "percent_coupon",
      value: 5,
      color: "#0f2942",
      weight: 30,
    },
    {
      id: "seg_2",
      label: "رصيد 15,000 ل.س",
      type: "wallet",
      value: 15000,
      color: "#d97706",
      weight: 20,
    },
    {
      id: "seg_3",
      label: "حظ أوفر المرة القادمة",
      type: "none",
      value: 0,
      color: "#475569",
      weight: 25,
    },
    {
      id: "seg_4",
      label: "حسم 10%",
      type: "percent_coupon",
      value: 10,
      color: "#0f766e",
      weight: 15,
    },
    {
      id: "seg_5",
      label: "رصيد 25,000 ل.س",
      type: "wallet",
      value: 25000,
      color: "#7c3aed",
      weight: 8,
    },
    {
      id: "seg_6",
      label: "استعجال مجاني",
      type: "free_urgent",
      value: 1,
      color: "#be123c",
      weight: 2,
    },
  ],

  // =========================================================
  // 9. إعدادات التقييمات وحماية الخصوصية + ساحة الشريك
  // =========================================================
  reviewsPrivacyMode: "short_name",
  reviewsMinStars: 4,
  reviewsRequireAdminApproval: true,
  reviewsMaxCount: 8,

  partnerPostExpiryDays: 14,
  partnerNotifySameCourseAll: true,

  // =========================================================
  // 10. إعدادات واجهة التنزيل (Download Page)
  // =========================================================
  downloadPage: {
    badgeText: "التطبيق الرسمي لطلاب الجامعة الافتراضية السورية",
    heroTitle: "حمّل تطبيق المرشد الأكاديمي A+",
    heroSubtitle:
      "كل ما تحتاجه من متابعة طلباتك، أدواتك الأكاديمية، وتنبيهاتك اللحظية في تطبيق واحد سريع وأنيق على هاتفك.",
    downloadBtnText: "تحميل التطبيق للأندرويد (APK)",
    webBtnText: "الدخول عبر المتصفح مباشرة",
    apkSizeText: "حجم خفيف وآمن",
    showAuroraBg: true,
    show3DMockup: true,
    showAnimatedCounters: true,
    showLivePulse: true,
    showTrustTicker: true,
    trustTickerText:
      "معتمد من مئات طلاب الجامعة الافتراضية • تحديثات مستمرة • دعم فني مباشر",
    extraNote: "",
    mockupSlides: [
      {
        title: "لوحة الطالب التفاعلية",
        subtitle: "تابع طلباتك وحالات الإنجاز لحظة بلحظة",
        icon: "bi-speedometer2",
        color: "#0f2942",
        image: "",
      },
      {
        title: "أدوات طلاب الافتراضية",
        subtitle: "حاسبة النجاح، الخطة الدراسية، القاموس، ودمج الـ PDF",
        icon: "bi-tools",
        color: "#0f766e",
        image: "",
      },
      {
        title: "عروض وطلبات الشلّة",
        subtitle: "وفّر أكثر مع رفاقك واستفد من المحفظة والرتب",
        icon: "bi-people-fill",
        color: "#b45309",
        image: "",
      },
    ],
    highlights: [
      {
        icon: "bi-lightning-charge-fill",
        title: "سرعة فائقة على 3G",
        desc: "تصفح فوري ومتابعة لحظية حتى مع الإنترنت الضعيف",
      },
      {
        icon: "bi-shield-lock-fill",
        title: "خصوصية وأمان",
        desc: "حماية كاملة لبياناتك الجامعية وملفاتك مع درع الخصوصية",
      },
      {
        icon: "bi-bell-fill",
        title: "تنبيهات فورية",
        desc: "إشعارات مباشرة عند تحديث أي طلب أو موعد",
      },
    ],
  },
};

const SVU_CONFIG = JSON.parse(JSON.stringify(DEFAULT_SVU_CONFIG));

const SVU_SEASONS_LIST = [
  { id: "none", label: "عادي (بدون مؤثرات جوية)", icon: "bi-slash-circle" },
  {
    id: "new_year",
    label: "🎄 موسم رأس السنة (شجرة مضيئة وزينة)",
    icon: "bi-stars",
  },
  { id: "snow", label: "تساقط الثلج التفاعلي", icon: "bi-snow2" },
  {
    id: "ramadan",
    label: "أجواء رمضان (فوانيس وهلال)",
    icon: "bi-moon-stars-fill",
  },
  {
    id: "graduation",
    label: "موسم التخرج والنتائج",
    icon: "bi-mortarboard-fill",
  },
  { id: "tech", label: "الوضع التقني (جزيئات ضوئية)", icon: "bi-cpu-fill" },
  { id: "autumn", label: "أجواء الخريف (أوراق متساقطة)", icon: "bi-wind" },
  { id: "mofadala", label: "موسم المفاضلة والتسجيل", icon: "bi-stars" },
  { id: "christmas", label: "أجواء الأعياد والكريسماس", icon: "bi-tree-fill" },
  { id: "eid", label: "أجواء العيد والاحتفال", icon: "bi-balloon-heart-fill" },
];

const SVU_THEMES_LIST = [
  {
    id: "default",
    label: "الكحلي والذهبي (الرسمي)",
    primary: "#0f2942",
    accent: "#f59e0b",
  },
  {
    id: "emerald",
    label: "الزمردي الأكاديمي",
    primary: "#064e3b",
    accent: "#10b981",
  },
  {
    id: "royal",
    label: "البنفسجي الملكي",
    primary: "#3b0764",
    accent: "#a855f7",
  },
  {
    id: "warm_read",
    label: "وضع القراءة الدافئ",
    primary: "#431407",
    accent: "#ea580c",
  },
  {
    id: "midnight",
    label: "الليلي العميق",
    primary: "#0f172a",
    accent: "#38bdf8",
  },
];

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
    bg: "linear-gradient(135deg,#1e2942,#475569)",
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
      'فور إرسال الطلب ستحصل على رقم طلب خاص بك، ويمكنك متابعة حالته لحظياً من صفحة "متابعة طلباتي" ومعرفة انتقاله بين مراحل العمل حتى يصبح "جاهزاً للتحميل والاستلام" لتحميل ملف الحل مباشرة.',
  },
  {
    id: "faq_5",
    question: "هل يمكن طلب تعديل أو استفسار بعد تقديم الطلب؟",
    answer:
      "بالتأكيد، يمكنك تعديل تفاصيل طلبك بحرية طالما أنه قيد المراجعة، وبعد تأكيد الدفع والبدء بالإنجاز يتحول الزر مباشرة لاستفسار ومحادثة منظمة مع المشرف المختص حتى التسليم.",
  },
];

const SVU_FAQS = JSON.parse(JSON.stringify(DEFAULT_SVU_FAQS));
const SVU_COUPONS = [];

const DEFAULT_MEMBER_PERMISSIONS = {
  viewOverview: true,
  viewRevenue: false,
  viewOrders: true,
  ordersScope: "assigned",
  assignOrders: false,
  manageOrderWork: true,
  editOrderPrice: false,
  deleteOrders: false,
  reviewPayments: false,
  editPaymentSettings: false,
  viewStudents: false,
  manageStudents: false,
  manageCatalog: false,
  manageV2Content: false,
  exportExcel: false,
};

// ملاحظة أمنية: لم تعد تُخزَّن أي كلمات مرور نصية هنا أو في Firestore — كل الدخول عبر Firebase Authentication
let _adminsCache = [];

// إعدادات مشروعك في Firebase
const SVU_FIREBASE_CONFIG = {
  apiKey: "AIzaSyC9UFqZbMDfloFNxr4vvMXntCmJku74J_Q",
  authDomain: "svu-services-platform.firebaseapp.com",
  projectId: "svu-services-platform",
  storageBucket: "svu-services-platform.firebasestorage.app",
  messagingSenderId: "74837643611",
  appId: "1:74837643611:web:f17acbc30ac46c7788ca7e",
};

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

const SVU_STATUSES = {
  pending: {
    label: "استلمنا طلبك ✨",
    shortLabel: "استلمنا الطلب",
    stageDesc: "وصل طلبك بأمان لفريقنا وجاري التدقيق السريع للبدء.",
    badgeClass: "badge-pending",
    step: 1,
    icon: "bi-inbox-fill",
    color: "#b45309",
    toastType: "warning",
    studentMsg:
      "وصل طلبك لفريقنا بنجاح! نراجعه الآن وسنؤكّده لك خلال أقرب وقت.",
  },
  paid: {
    label: "تم توثيق الدفع — جاري التجهيز",
    shortLabel: "توثيق الدفع",
    stageDesc: "تم توثيق الدفعة بنجاح ويتم تسليم الطلب للمختص المناسب.",
    badgeClass: "badge-paid",
    step: 2,
    icon: "bi-patch-check-fill",
    color: "#0369a1",
    toastType: "info",
    studentMsg:
      "تم توثيق دفعتك بنجاح! نجهّز طلبك الآن لتسليمه للمختص الأفضل بمادتك.",
  },
  progress: {
    label: "قيد الإنجاز مع المختص 🚀",
    shortLabel: "قيد الإنجاز",
    stageDesc: "فريقنا المختص يعمل حالياً على إعداد وتدقيق طلبك بدقة عالية.",
    badgeClass: "badge-progress",
    step: 3,
    icon: "bi-rocket-takeoff-fill",
    color: "#1d4ed8",
    toastType: "info",
    studentMsg:
      "طلبك الآن بين أيدي المختص والعمل عليه مستمر بدقة واحترافية عالية!",
  },
  done: {
    label: "جاهز للتحميل والاستلام 🎉",
    shortLabel: "جاهز للاستلام",
    stageDesc: "تم التدقيق النهائي بنجاح وملف الحل جاهز للتحميل الفوري.",
    badgeClass: "badge-done",
    step: 4,
    icon: "bi-stars",
    color: "#15803d",
    toastType: "success",
    studentMsg:
      "مبارك! أنجزنا طلبك بالكامل وأصبح جاهزاً للتحميل الآن من لوحة المتابعة.",
  },
  cancelled: {
    label: "تم إلغاء الطلب",
    shortLabel: "ملغي",
    stageDesc: "تم إغلاق هذا الطلب بناءً على الإلغاء المسجّل.",
    badgeClass: "badge-cancelled",
    step: 0,
    icon: "bi-x-circle-fill",
    color: "#b91c1c",
    toastType: "danger",
    studentMsg: "تم تسجيل إلغاء الطلب في النظام.",
  },
};

/* =========================================================
   ثوابت الإصدار v3.0: القاموس السياقي الأوفلاين + الصيانة المتعددة
   ========================================================= */
const DEFAULT_V3_MAINTENANCE = {
  enabled: false,
  services: [], // مفاتيح الخدمات المتوقفة للصيانة (مثلاً ["project", "arcgis"])
  sections: [], // الأقسام المتوقفة (مثلاً ["order_page", "mock_exam", "group_orders", "partner_finder", "mofadala", "consultations", "glossary", "session_radar", "project_splitter"])
  message:
    "نقوم حالياً بتحديث وتطوير هذا القسم لتقديم تجربة أسرع وأفضل — سيعود للعمل خلال وقت قصير.",
  eta: "",
  updatedAt: "",
};

const SVU_MAINTENANCE_SECTIONS = [
  { key: "order_page", label: "صفحة تقديم الطلبات بالكامل", icon: "bi-send-check" },
  { key: "mock_exam", label: "محاكي الامتحان الرسمي", icon: "bi-ui-checks" },
  { key: "group_orders", label: "نظام طلب الشلّة الجماعي", icon: "bi-people-fill" },
  { key: "partner_finder", label: "ساحة دوّر على شريك", icon: "bi-person-hearts" },
  { key: "mofadala", label: "رادار المفاضلة والرسوم", icon: "bi-radar" },
  { key: "consultations", label: "حجز الاستشارات الأكاديمية", icon: "bi-headset" },
  { key: "session_radar", label: "رادار الجلسات وخلفية الجدول", icon: "bi-calendar2-week" },
  { key: "project_splitter", label: "مقسّم مهام المشاريع الجماعية", icon: "bi-kanban" },
  { key: "glossary", label: "القاموس السياقي للمصطلحات", icon: "bi-translate" },
];

const DEFAULT_V3_GLOSSARY = [
  {
    id: "gls_1",
    term: "Normalization (1NF / 2NF / 3NF)",
    ar: "تطبيع قواعد البيانات",
    program: "tic",
    explanation:
      "عملية تنظيم الجداول والعلاقات لتقليل تكرار البيانات ومنع شذوذ الإدخال والتعديل والحذف.",
    example:
      "في أسئلة قواعد البيانات: فصل جدول الطلبات عن جدول تفاصيل المواد للوصول للصيغة النظامية الثالثة (3NF).",
  },
  {
    id: "gls_2",
    term: "Encapsulation",
    ar: "التغليف (في البرمجة غرضية التوجه OOP)",
    program: "tic",
    explanation:
      "إخفاء تفاصيل البيانات الداخلية داخل الصف (Class) عبر private والسماح بالوصول لها فقط عبر دوال Get/Set.",
    example:
      "في وظائف C# وJava: جعل رصيد الحساب private وتعديله فقط عبر تابع Deposit يتحقق من القيمة.",
  },
  {
    id: "gls_3",
    term: "Polymorphism",
    ar: "تعدد الأشكال (OOP)",
    program: "ite",
    explanation:
      "قدرة تابع واحد أو واجهة واحدة على تنفيذ سلوك مختلف حسب نوع الكائن الفعلي عند وقت التشغيل.",
    example:
      "تطبيق override لتابع CalculateSalary() بشكل مختلف في صف FullTimeEmployee وصف PartTimeEmployee.",
  },
  {
    id: "gls_4",
    term: "Deadlock",
    ar: "الجمود التام (نظم التشغيل)",
    program: "ite",
    explanation:
      "حالة تتوقف فيها عمليتان أو أكثر لأن كل عملية تنتظر مورداً محجوزاً من العملية الأخرى إلى الأبد.",
    example:
      "شروط حدوثه الأربعة المشهورة في الامتحان: Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.",
  },
  {
    id: "gls_5",
    term: "OSI Model (7 Layers)",
    ar: "نموذج الطبقات السبع للشبكات",
    program: "tic",
    explanation:
      "إطار معياري يقسّم اتصال الشبكة إلى 7 طبقات من الفيزيائية (Physical) حتى التطبيقات (Application).",
    example:
      "الراوتر يعمل في طبقة الشبكة (Layer 3 - IP) بينما السويتش يعمل في طبقة ربط البيانات (Layer 2 - MAC).",
  },
  {
    id: "gls_6",
    term: "SWOT Analysis",
    ar: "تحليل سوات الاستراتيجي",
    program: "ba",
    explanation:
      "أداة تخطيط تقارن العوامل الداخلية (نقاط القوة والضعف) بالعوامل الخارجية (الفرص والتهديدات).",
    example:
      "مطلوب أساسياً في معظم وظائف الإدارة الاستراتيجية والتسويق الإلكتروني لتقييم شركة واقعية.",
  },
  {
    id: "gls_7",
    term: "Break-Even Point (BEP)",
    ar: "نقطة التعادل المالي",
    program: "ba",
    explanation:
      "حجم المبيعات الذي تتساوى عنده الإيرادات الكلية مع التكاليف الكلية (الربح = صفر، لا ربح ولا خسارة).",
    example:
      "القانون الامتحاني: التكاليف الثابتة ÷ (سعر بيع الوحدة − التكلفة المتغيرة للوحدة).",
  },
  {
    id: "gls_8",
    term: "ROI (Return on Investment)",
    ar: "العائد على الاستثمار",
    program: "ba",
    explanation:
      "مؤشر يقيس كفاءة وربحية المشروع مقارنة بالتكلفة المستثمرة فيه كنسبة مئوية.",
    example:
      "ROI = ((صافي الربح − تكلفة الاستثمار) ÷ تكلفة الاستثمار) × 100.",
  },
  {
    id: "gls_9",
    term: "Jurisdiction",
    ar: "الاختصاص القضائي",
    program: "law",
    explanation:
      "السلطة القانونية الممنوحة لمحكمة معينة للنظر في نزاع محدد (اختصاص نوعي، قيمي، أو مكاني).",
    example:
      "في وظائف أصول المحاكمات: التمييز بين الاختصاص المكاني لمحكمة موطن المدعى عليه والاختصاص النوعي.",
  },
  {
    id: "gls_10",
    term: "Force Majeure",
    ar: "القوة القاهرة",
    program: "law",
    explanation:
      "حدث استثنائي غير متوقع ولا يمكن دفعه يجعل تنفيذ الالتزام العقدي مستحيلاً فيُعفي المدين من المسؤولية.",
    example:
      "الكوارث الطبيعية أو الحروب؛ وتُفرّق امتحانياً عن «الظروف الطارئة» التي تجعل التنفيذ مرهقاً لا مستحيلاً.",
  },
  {
    id: "gls_11",
    term: "Raster vs Vector (GIS)",
    ar: "البيانات الشبكية مقابل البيانات الشعاعية",
    program: "other",
    explanation:
      "الشعاعية (Vector) تمثّل المعالم كنقاط وخطوط ومضلعات بدقة هندسية، أما الشبكية (Raster) فتمثّلها كمصفوفة خلايا (Pixels).",
    example:
      "في مشاريع ArcGIS: الطرق والمباني تُرسم Vector (Shapefile) بينما صور الأقمار الصناعية والارتفاعات DEM تكون Raster.",
  },
  {
    id: "gls_12",
    term: "Formative vs Summative Assessment",
    ar: "التقويم التكويني مقابل التقويم الختامي",
    program: "educ",
    explanation:
      "التكويني يتم أثناء العملية التعليمية لتحسين التعلم وتقديم تغذية راجعة، والختامي يتم في النهاية لإصدار حكم أو علامة.",
    example:
      "في دبلوم التأهيل التربوي: الوظيفة الفصلية مثال للتقويم التكويني والامتحان النهائي مثال للتقويم الختامي.",
  },
  {
    id: "gls_13",
    term: "Agenda Setting Theory",
    ar: "نظرية ترتيب الأولويات (الإعلام)",
    program: "media",
    explanation:
      "توضح أن وسائل الإعلام لا تفرض على الجمهور «كيف يفكّر» بل تنجح في تحديد «بماذا يفكّر» عبر إبراز قضايا معينة.",
    example:
      "تُطلب بكثرة في وظائف نظريات الاتصال عند تحليل تغطية قناة إخبارية لقضية رأي عام.",
  },
  {
    id: "gls_14",
    term: "Plagiarism & Academic Citation",
    ar: "الانتحال العلمي والتوثيق الأكاديمي (APA / IEEE)",
    program: "other",
    explanation:
      "نقل أفكار أو نصوص دون إسنادها لمصدرها؛ وتُعتمد في وظائف الجامعة الافتراضية أنظمة توثيق مثل APA أو IEEE لتجنب صفر الاقتباس.",
    example:
      "توثيق مرجع في المتن بنمط APA: (العلي، 2025، ص 42) مع إدراجه كاملاً في قائمة المراجع.",
  },
];

/* === نهاية الجزء 1 من 4 لملف data.js === */
/* =========================================================
   الجزء 2 من 4: الأدوات المساعدة + رتب الولاء + حاسبة النجاح
   + الكتالوج النظيف (بدون admins) + الكوبونات + نظام الفريق (Firebase Auth + الموزّع الذكي + قفل PIN)
   ========================================================= */

/* --- فاحص مفاتيح التحكم العامة بالميزات (Feature Flags) --- */
const SVU_FEATURES = {
  isEnabled(key) {
    if (!SVU_CONFIG || !SVU_CONFIG.features) return true;
    if (typeof SVU_CONFIG.features[key] === "undefined") {
      return DEFAULT_SVU_CONFIG.features &&
        typeof DEFAULT_SVU_CONFIG.features[key] !== "undefined"
        ? Boolean(DEFAULT_SVU_CONFIG.features[key])
        : true;
    }
    return Boolean(SVU_CONFIG.features[key]);
  },

  getAll() {
    return Object.assign(
      {},
      DEFAULT_SVU_CONFIG.features,
      SVU_CONFIG.features || {},
    );
  },
};

/* --- أداة تشفير خفيفة لرمز القفل السريع PIN (SHA-256 مع بديل محلي) --- */
async function _svuHashPin(rawPin, salt) {
  const input = "svu_pin_v3::" + String(salt || "") + "::" + String(rawPin || "").trim();
  try {
    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== "undefined") {
      const data = new TextEncoder().encode(input);
      const buf = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buf))
        .map(function (b) {
          return b.toString(16).padStart(2, "0");
        })
        .join("");
    }
  } catch (e) {}
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return "fnv_" + (h >>> 0).toString(16);
}

/* --- أداة إنشاء نسخة Firebase Auth ثانوية (لإضافة المشرفين وترحيل الطلاب دون خروج المالك) --- */
function _getSecondaryAuth() {
  if (typeof firebase === "undefined" || typeof firebase.auth !== "function") {
    throw new Error("مكتبة Firebase Auth غير محمّلة.");
  }
  const appName = "SVU_SecondaryAuthHelper";
  const existing = firebase.apps.find(function (a) {
    return a.name === appName;
  });
  const secApp =
    existing || firebase.initializeApp(SVU_FIREBASE_CONFIG, appName);
  return secApp.auth();
}

/* --- أداة بناء مفتاح آمن لفهرس الدخول (login_index) --- */
function _makeLoginIndexKey(type, rawVal) {
  const clean = String(rawVal || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9@._+-]/g, "");
  if (!clean) return "";
  return type + "_" + clean.replace(/[/\\#?]/g, "_");
}

async function _writeLoginIndexEntry(docKey, email, extra) {
  if (!svuFirestore || !docKey || !email) return;
  const payload = Object.assign(
    {
      email: String(email).trim().toLowerCase(),
      updatedAt: new Date().toISOString(),
    },
    extra || {},
  );
  await svuFirestore
    .collection("login_index")
    .doc(docKey)
    .set(payload, { merge: true });
}

async function _lookupLoginIndexEmail(type, rawVal) {
  if (!svuFirestore) return null;
  const key = _makeLoginIndexKey(type, rawVal);
  if (!key) return null;
  try {
    const doc = await svuFirestore.collection("login_index").doc(key).get();
    if (!doc.exists) return null;
    const data = doc.data() || {};
    return data.email ? String(data.email).trim().toLowerCase() : null;
  } catch (err) {
    return null;
  }
}

/* --- أدوات أرقام الدعم الفني وسعر الصرف --- */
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

/* --- حاسبة النجاح في الجامعة الافتراضية (0.25 وظيفة + 0.75 امتحان) --- */
function calculatePassNeededGrade(assignmentGrade, targetFinalGrade) {
  const assign = Math.max(0, Math.min(100, Number(assignmentGrade || 0)));
  const target = Math.max(0, Math.min(100, Number(targetFinalGrade || 60)));
  const assignContribution = Math.round(assign * 0.25 * 100) / 100;
  const rawNeeded = (target - assign * 0.25) / 0.75;
  const neededExam = Math.ceil(rawNeeded * 10) / 10;

  let level = "safe";
  if (neededExam <= 0) level = "passed";
  else if (neededExam > 100) level = "impossible";
  else if (neededExam >= 75) level = "hard";
  else if (neededExam >= 55) level = "moderate";

  return {
    assignmentGrade: assign,
    targetFinal: target,
    assignContribution: assignContribution,
    assignmentContribution: assignContribution,
    neededExam: Math.max(0, neededExam),
    isPossible: neededExam <= 100,
    maxPossibleFinal: Math.round((assign * 0.25 + 75) * 10) / 10,
    level: level,
  };
}

/* --- محرك رتب الولاء (VIP Levels) للطلاب --- */
function getStudentLoyaltyRank(student) {
  const tiers =
    Array.isArray(SVU_CONFIG.loyaltyTiers) && SVU_CONFIG.loyaltyTiers.length > 0
      ? SVU_CONFIG.loyaltyTiers.slice().sort(function (a, b) {
          return Number(a.minOrders || 0) - Number(b.minOrders || 0);
        })
      : DEFAULT_SVU_CONFIG.loyaltyTiers;

  let qualifiedOrders = 0;
  if (student && typeof SVU_DB !== "undefined" && SVU_DB.getOrdersByStudent) {
    qualifiedOrders = SVU_DB.getOrdersByStudent(student).filter(function (o) {
      return ["paid", "progress", "done"].includes(o.status);
    }).length;
  }

  let currentTier = tiers[0];
  let nextTier = null;

  for (let i = 0; i < tiers.length; i++) {
    if (qualifiedOrders >= Number(tiers[i].minOrders || 0)) {
      currentTier = tiers[i];
      nextTier = tiers[i + 1] || null;
    }
  }

  let progressPercent = 100;
  let remainingForNext = 0;
  if (nextTier) {
    const startMin = Number(currentTier.minOrders || 0);
    const endMin = Number(nextTier.minOrders || 1);
    const span = Math.max(1, endMin - startMin);
    progressPercent = Math.min(
      100,
      Math.max(0, Math.round(((qualifiedOrders - startMin) / span) * 100)),
    );
    remainingForNext = Math.max(0, endMin - qualifiedOrders);
  }

  return {
    tier: currentTier,
    nextTier: nextTier,
    qualifiedOrders: qualifiedOrders,
    completedOrders: qualifiedOrders,
    progressPercent: progressPercent,
    progressPct: progressPercent,
    remainingForNext: remainingForNext,
  };
}

function getStudentLoyaltyBadgeHtml(student, compact) {
  if (!SVU_FEATURES.isEnabled("loyaltyRanks") || !student) return "";
  const info = getStudentLoyaltyRank(student);
  const t = info.tier;
  if (!t) return "";
  const pad = compact ? "2px 7px" : "3px 10px";
  const fSize = compact ? "0.72rem" : "0.78rem";
  return (
    '<span class="svu-loyalty-badge" style="display:inline-flex;align-items:center;gap:4px;padding:' +
    pad +
    ";border-radius:999px;font-weight:700;font-size:" +
    fSize +
    ";background:" +
    (t.bg || "#f1f5f9") +
    ";color:" +
    (t.color || "#0f2942") +
    ";border:1px solid " +
    (t.frameColor || "#cbd5e1") +
    ';">' +
    '<i class="bi ' +
    (t.icon || "bi-award-fill") +
    '"></i>' +
    "<span>" +
    t.name +
    "</span></span>"
  );
}

/* --- حماية خصوصية اسم الطالب عند عرض التقييمات بالواجهة الرئيسية --- */
function formatReviewerDisplayName(fullName, programKey) {
  const progName =
    SVU_PROGRAMS[programKey] && SVU_PROGRAMS[programKey].name
      ? SVU_PROGRAMS[programKey].name
      : "طالب الجامعة الافتراضية";

  if (SVU_CONFIG.reviewsPrivacyMode === "anonymous") {
    return "طالب — " + progName;
  }

  const parts = String(fullName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "طالب افتراضية";
  if (parts.length === 1) return parts[0];
  return parts[0] + " " + parts[1].charAt(0) + ".";
}

/* --- الأفاتار مع إطار رتبة الولاء للطلاب والأدمن --- */
function getStudentAvatarHtml(student, sizePx) {
  const size = Number(sizePx || 42);
  const stu = student || {};
  const radius = Math.round(size * 0.28);

  let borderCol = "rgba(245,158,11,0.45)";
  if (SVU_FEATURES.isEnabled("loyaltyRanks") && stu.id) {
    const rank = getStudentLoyaltyRank(stu);
    if (rank && rank.tier && rank.tier.frameColor) {
      borderCol = rank.tier.frameColor;
    }
  }

  if (stu.avatarType === "photo" && stu.avatarValue) {
    return (
      '<img src="' +
      stu.avatarValue +
      '" alt="avatar" loading="lazy" decoding="async" style="width:' +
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
        ";border:2px solid " +
        borderCol +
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
    "px;background:linear-gradient(135deg,#0f2942,#163a5f);color:#f59e0b;border:2px solid " +
    borderCol +
    ";display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:" +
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
      '" alt="admin-avatar" loading="lazy" decoding="async" style="width:' +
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

/* --- المحرك المحاسبي الدقيق للطلبات --- */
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
   الكاش المحلي الفوري والدمج الذكي لإعدادات المنصة (Zero-Flicker + 3G)
   ========================================================= */
function _deepMergeDefaults(defaultsObj, incomingObj) {
  const result = JSON.parse(JSON.stringify(defaultsObj));
  if (!incomingObj || typeof incomingObj !== "object") return result;

  Object.keys(incomingObj).forEach(function (key) {
    if (key === "oneSignalAppId" || key === "oneSignalRestKey") return;
    const val = incomingObj[key];
    if (typeof val === "undefined" || val === null) return;

    if (
      typeof val === "object" &&
      !Array.isArray(val) &&
      typeof result[key] === "object" &&
      result[key] !== null &&
      !Array.isArray(result[key])
    ) {
      result[key] = _deepMergeDefaults(result[key], val);
    } else {
      result[key] = val;
    }
  });

  return result;
}

function _saveLocalCatalogCache() {
  try {
    const brandData = {
      brandName: SVU_CONFIG.brandName,
      whatsappNumber: SVU_CONFIG.whatsappNumber,
      whatsappNumber2: SVU_CONFIG.whatsappNumber2,
      currency: SVU_CONFIG.currency,
      seasonEffect: SVU_CONFIG.seasonEffect,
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
   إدارة الكتالوج الديناميكي (مفصول تماماً عن بيانات الإدارة)
   ========================================================= */
function _replaceObjectContents(targetObj, sourceObj) {
  Object.keys(targetObj).forEach(function (k) {
    delete targetObj[k];
  });
  Object.entries(sourceObj || {}).forEach(function (entry) {
    targetObj[entry[0]] = entry[1];
  });
}

function _normalizeAdminObject(a, docId) {
  const uid = String(docId || (a && (a.authUid || a.id)) || "").trim();
  const isFounder = Boolean(a && a.isFounder === true);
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
    id: uid,
    authUid: uid,
    name: (a && a.name) || "مشرف",
    email: String((a && a.email) || "")
      .trim()
      .toLowerCase(),
    username: String((a && a.username) || "")
      .trim()
      .toLowerCase(),
    isOwner: isOwner,
    isFounder: isFounder,
    active: isFounder ? true : a ? a.active !== false : true,
    avatarType: (a && a.avatarType) || "initials",
    avatarValue: (a && a.avatarValue) || "",
    commissionType: a && a.commissionType === "fixed" ? "fixed" : "percent",
    commissionValue: Math.max(0, Number((a && a.commissionValue) || 0)),
    commissionPaidTotal: Math.max(0, Number((a && a.commissionPaidTotal) || 0)),
    // حقول v3.0: الموزّع الذكي + القفل السريع PIN
    specialties: Array.isArray(a && a.specialties)
      ? a.specialties.map(function (s) {
          return String(s || "").trim();
        }).filter(Boolean)
      : [],
    maxActiveOrders: Math.max(1, Number((a && a.maxActiveOrders) || 5)),
    quickPinHash: String((a && a.quickPinHash) || "").trim(),
    permissions: perms,
    createdAt: (a && a.createdAt) || new Date().toISOString(),
  };
}

function _applyCatalogSnapshot(data, skipLocalSave) {
  if (!data || typeof data !== "object") return;

  if (data.config && typeof data.config === "object") {
    const mergedCfg = _deepMergeDefaults(DEFAULT_SVU_CONFIG, data.config);
    mergedCfg.urgentFee = Number(mergedCfg.urgentFee || 0);
    mergedCfg.urgentDays =
      typeof mergedCfg.urgentDays !== "undefined"
        ? Number(mergedCfg.urgentDays)
        : DEFAULT_SVU_CONFIG.urgentDays;
    mergedCfg.globalDiscount = Number(mergedCfg.globalDiscount || 0);
    mergedCfg.usdToSypRate =
      Number(mergedCfg.usdToSypRate) > 0
        ? Number(mergedCfg.usdToSypRate)
        : DEFAULT_SVU_CONFIG.usdToSypRate;
    mergedCfg.usdRoundingStep =
      Number(mergedCfg.usdRoundingStep) > 0
        ? Number(mergedCfg.usdRoundingStep)
        : DEFAULT_SVU_CONFIG.usdRoundingStep;
    mergedCfg.capacityTotal = Math.max(
      1,
      Number(mergedCfg.capacityTotal || 15),
    );
    mergedCfg.capacityRemaining = Math.max(
      0,
      Number(mergedCfg.capacityRemaining || 0),
    );
    mergedCfg.semesterStage = Math.min(
      4,
      Math.max(1, Number(mergedCfg.semesterStage || 2)),
    );
    mergedCfg.referralRewardValue = Math.max(
      0,
      Number(mergedCfg.referralRewardValue || 0),
    );
    mergedCfg.groupOrderExpiryHours = Math.max(
      1,
      Number(mergedCfg.groupOrderExpiryHours || 48),
    );

    _replaceObjectContents(SVU_CONFIG, mergedCfg);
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
        maxTotalUses: Number(cp.maxTotalUses || 0),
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

  if (!skipLocalSave) {
    _saveLocalCatalogCache();
  }
}

_hydrateFromLocalCache();

const SVU_CATALOG = {
  getSnapshot() {
    const cleanConfig = JSON.parse(JSON.stringify(SVU_CONFIG));
    delete cleanConfig.oneSignalAppId;
    delete cleanConfig.oneSignalRestKey;
    return {
      config: cleanConfig,
      programs: JSON.parse(JSON.stringify(SVU_PROGRAMS)),
      services: JSON.parse(JSON.stringify(SVU_SERVICES)),
      faqs: JSON.parse(JSON.stringify(SVU_FAQS)),
      coupons: JSON.parse(JSON.stringify(SVU_COUPONS)),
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
   محرك أكواد الحسم (SVU_COUPONS_MANAGER)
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
      const usedInCoupon = (coupon.usedByStudentIds || []).filter(
        function (id) {
          return id === stuKey;
        },
      ).length;
      const usedInMyOrders =
        typeof SVU_DB !== "undefined" && SVU_DB.getOrdersByStudent
          ? SVU_DB.getOrdersByStudent(student).filter(function (o) {
              return (
                o.status !== "cancelled" &&
                String(o.couponCode || "").toUpperCase() === code
              );
            }).length
          : 0;
      if (Math.max(usedInCoupon, usedInMyOrders) >= coupon.maxUsesPerStudent) {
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
      if (SVU_ADMIN_AUTH.getCurrentAdmin()) {
        await SVU_CATALOG.saveAll();
      }
    } catch (e) {}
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
   نظام المالك المؤسّس + الفريق + العمولات + الموزّع الذكي + قفل PIN (SVU_ADMIN_AUTH)
   ========================================================= */
let _currentAdminRecord = null;

function _translateFirebaseAuthError(err) {
  const code = (err && err.code) || "";
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found" ||
    code === "auth/invalid-email"
  ) {
    return "بيانات الدخول (البريد / الرقم الجامعي أو كلمة المرور) غير صحيحة.";
  }
  if (code === "auth/too-many-requests") {
    return "تم إيقاف الدخول مؤقتاً بسبب كثرة المحاولات. حاول بعد بضع دقائق.";
  }
  if (code === "auth/email-already-in-use") {
    return "هذا البريد الإلكتروني مستخدم بحساب آخر مسبقاً في النظام.";
  }
  if (code === "auth/weak-password") {
    return "كلمة المرور ضعيفة، يجب أن تكون 6 أحرف أو أرقام على الأقل.";
  }
  if (code === "auth/requires-recent-login") {
    return "لأسباب أمنية، يرجى تسجيل الخروج وإعادة الدخول ثم تعديل كلمة المرور.";
  }
  if (code === "auth/network-request-failed") {
    return "تعذر الاتصال بخادم المصادقة. تحقق من اتصالك بالإنترنت.";
  }
  return (err && err.message) || "حدث خطأ غير متوقع في المصادقة.";
}

const SVU_ADMIN_AUTH = {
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
        return a.isFounder === true;
      }) || _currentAdminRecord
    );
  },

  getOwner() {
    return this.getFounder();
  },

  isFounder(adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    return Boolean(admin && admin.isFounder === true);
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

  async login(identifier, password) {
    if (typeof svuAuth === "undefined" || !svuAuth) {
      return {
        ok: false,
        error: "مكتبة Firebase Auth غير محمّلة في صفحة الإدارة.",
      };
    }

    const raw = String(identifier || "").trim();
    const pass = String(password || "");
    if (!raw || !pass) {
      return {
        ok: false,
        error: "يرجى إدخال البريد الإلكتروني وكلمة المرور.",
      };
    }

    let emailToUse = raw.toLowerCase();
    if (!emailToUse.includes("@")) {
      const mapped = await _lookupLoginIndexEmail("adm", emailToUse);
      if (!mapped) {
        return {
          ok: false,
          error:
            "يرجى تسجيل الدخول بالبريد الإلكتروني المرتبط بحساب المالك/المشرف.",
        };
      }
      emailToUse = mapped;
    }

    try {
      const cred = await svuAuth.signInWithEmailAndPassword(emailToUse, pass);
      const user = cred.user;
      if (!user) {
        return { ok: false, error: "تعذر إتمام تسجيل الدخول." };
      }

      const adminDocRef = svuFirestore.collection("admins").doc(user.uid);
      const adminDoc = await adminDocRef.get();
      let adminRecord = null;

      if (adminDoc.exists) {
        adminRecord = _normalizeAdminObject(adminDoc.data(), user.uid);
      } else {
        const existingAdminsSnap = await svuFirestore
          .collection("admins")
          .limit(1)
          .get();
        if (existingAdminsSnap.empty) {
          const defaultUsername = emailToUse.split("@")[0] || "founder";
          adminRecord = _normalizeAdminObject(
            {
              name: "سلمان (المالك المؤسّس)",
              email: emailToUse,
              username: defaultUsername,
              isFounder: true,
              isOwner: true,
              active: true,
              createdAt: new Date().toISOString(),
            },
            user.uid,
          );
          await adminDocRef.set(adminRecord);
          await _writeLoginIndexEntry(
            _makeLoginIndexKey("adm", defaultUsername),
            emailToUse,
            { role: "admin" },
          );
        } else {
          await svuAuth.signOut();
          return {
            ok: false,
            error: "هذا الحساب لا يملك صلاحية الدخول إلى لوحة التحكم.",
          };
        }
      }

      if (adminRecord.active === false) {
        await svuAuth.signOut();
        return {
          ok: false,
          error: "تم إيقاف هذا الحساب من قبل المالك المؤسّس للمنصة.",
        };
      }

      _currentAdminRecord = adminRecord;
      if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.bindAuthDataStreams) {
        await SVU_CLOUD.bindAuthDataStreams(user, true);
      }
      return { ok: true, admin: _currentAdminRecord };
    } catch (err) {
      console.error("Admin Firebase Auth login error:", err);
      return { ok: false, error: _translateFirebaseAuthError(err) };
    }
  },

  async logout() {
    _currentAdminRecord = null;
    if (typeof svuAuth !== "undefined" && svuAuth) {
      try {
        await svuAuth.signOut();
      } catch (e) {}
    }
    if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.unbindProtectedStreams) {
      SVU_CLOUD.unbindProtectedStreams();
    }
  },

  getCurrentAdmin() {
    if (typeof svuAuth === "undefined" || !svuAuth || !svuAuth.currentUser) {
      return null;
    }
    const uid = svuAuth.currentUser.uid;
    const fromCache =
      _adminsCache.find(function (a) {
        return a.id === uid;
      }) || _currentAdminRecord;

    if (!fromCache || fromCache.id !== uid || fromCache.active === false) {
      return null;
    }
    return fromCache;
  },

  hasPermission(permKey, adminObj) {
    const admin = adminObj || this.getCurrentAdmin();
    if (!admin) return false;
    if (permKey === "founderOnly") return this.isFounder(admin);
    if (permKey === "manageTeam") return this.isOwner(admin);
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

  /* --- الموزّع الذكي v3.0: اقتراح أفضل مشرف متاح لطلب معيّن --- */
  suggestBestAdminsForOrder(order) {
    const activeAdmins = this.getActiveAdmins();
    const allOrders =
      typeof SVU_DB !== "undefined" && SVU_DB.getOrders
        ? SVU_DB.getOrders()
        : [];
    const targetProg = String((order && order.program) || "").toLowerCase();
    const targetSrv = String((order && order.service) || "").toLowerCase();

    return activeAdmins
      .map(function (adm) {
        const myOrders = allOrders.filter(function (o) {
          return o.assignedAdminId === adm.id && o.status !== "cancelled";
        });
        const activeCount = myOrders.filter(function (o) {
          return o.status !== "done";
        }).length;
        const maxCap = Math.max(1, Number(adm.maxActiveOrders || 5));
        const rated = myOrders.filter(function (o) {
          return Number(o.rating || 0) > 0;
        });
        const avgRating = rated.length
          ? rated.reduce(function (s, o) {
              return s + Number(o.rating || 0);
            }, 0) / rated.length
          : 4.5;

        const specs = (adm.specialties || []).map(function (s) {
          return String(s).toLowerCase();
        });
        const specialtyMatch =
          (targetProg && specs.includes(targetProg)) ||
          (targetSrv && specs.includes(targetSrv));
        const hasCapacity = activeCount < maxCap;

        let score = 50;
        if (specialtyMatch) score += 35;
        if (hasCapacity) score += 20;
        else score -= 40;
        score += avgRating * 4;
        score -= activeCount * 7;

        return {
          admin: adm,
          activeCount: activeCount,
          maxActiveOrders: maxCap,
          hasCapacity: hasCapacity,
          specialtyMatch: specialtyMatch,
          avgRating: Number(avgRating.toFixed(1)),
          ratedCount: rated.length,
          score: Math.round(score),
        };
      })
      .sort(function (a, b) {
        return b.score - a.score;
      });
  },

  async updateAdminDispatchProfile(adminId, specialties, maxActiveOrders) {
    const current = this.getCurrentAdmin();
    if (!this.isOwner(current)) {
      return { ok: false, error: "صلاحية محصورة بمالك المنصة فقط." };
    }
    const target = _adminsCache.find(function (a) {
      return a.id === adminId;
    });
    if (!target) return { ok: false, error: "الحساب غير موجود." };

    const cleanSpecs = Array.isArray(specialties)
      ? Array.from(
          new Set(
            specialties
              .map(function (s) {
                return String(s || "").trim();
              })
              .filter(Boolean),
          ),
        )
      : [];
    const cleanMax = Math.max(1, Math.min(50, Number(maxActiveOrders || 5)));

    await svuFirestore.collection("admins").doc(adminId).update({
      specialties: cleanSpecs,
      maxActiveOrders: cleanMax,
      updatedAt: new Date().toISOString(),
    });
    target.specialties = cleanSpecs;
    target.maxActiveOrders = cleanMax;
    return { ok: true, admin: target };
  },

  /* --- القفل السريع للوحة برمز PIN مشفّر (v3.0) --- */
  async setMyQuickPin(rawPin) {
    const current = this.getCurrentAdmin();
    if (!current) return { ok: false, error: "يرجى تسجيل الدخول أولاً." };
    const clean = String(rawPin || "").trim();
    if (!/^\d{4,6}$/.test(clean)) {
      return { ok: false, error: "رمز PIN يجب أن يتكوّن من 4 إلى 6 أرقام فقط." };
    }
    const hash = await _svuHashPin(clean, current.id);
    await svuFirestore.collection("admins").doc(current.id).update({
      quickPinHash: hash,
      updatedAt: new Date().toISOString(),
    });
    current.quickPinHash = hash;
    if (_currentAdminRecord && _currentAdminRecord.id === current.id) {
      _currentAdminRecord.quickPinHash = hash;
    }
    try {
      localStorage.setItem("svu_admin_pin_hash_" + current.id, hash);
    } catch (e) {}
    return { ok: true };
  },

  async clearMyQuickPin() {
    const current = this.getCurrentAdmin();
    if (!current) return { ok: false };
    await svuFirestore.collection("admins").doc(current.id).update({
      quickPinHash: "",
      updatedAt: new Date().toISOString(),
    });
    current.quickPinHash = "";
    if (_currentAdminRecord && _currentAdminRecord.id === current.id) {
      _currentAdminRecord.quickPinHash = "";
    }
    try {
      localStorage.removeItem("svu_admin_pin_hash_" + current.id);
    } catch (e) {}
    return { ok: true };
  },

  async verifyMyQuickPin(rawPin) {
    const current = this.getCurrentAdmin();
    if (!current) return false;
    let storedHash = current.quickPinHash || "";
    if (!storedHash) {
      try {
        storedHash =
          localStorage.getItem("svu_admin_pin_hash_" + current.id) || "";
      } catch (e) {}
    }
    if (!storedHash) return false;
    const candidate = await _svuHashPin(rawPin, current.id);
    return candidate === storedHash;
  },

  getAdminCommissionSummary(adminId) {
    const admin = this.getAdmins().find(function (a) {
      return a.id === adminId;
    });
    if (!admin) return null;

    const assignedOrders = SVU_DB.getOrders().filter(function (o) {
      return o.assignedAdminId === admin.id && o.status !== "cancelled";
    });
    const completedOrders = assignedOrders.filter(function (o) {
      return o.status === "done";
    });

    const cType = admin.commissionType === "fixed" ? "fixed" : "percent";
    const cVal = Math.max(0, Number(admin.commissionValue || 0));

    let totalEarned = 0;
    completedOrders.forEach(function (o) {
      if (cType === "fixed") totalEarned += cVal;
      else totalEarned += Math.round((Number(o.price || 0) * cVal) / 100);
    });

    const paidTotal = Math.max(0, Number(admin.commissionPaidTotal || 0));
    const remainingDue = Math.max(0, totalEarned - paidTotal);

    return {
      admin: admin,
      assignedCount: assignedOrders.length,
      completedCount: completedOrders.length,
      commissionType: cType,
      commissionValue: cVal,
      totalEarned: totalEarned,
      paidTotal: paidTotal,
      remainingDue: remainingDue,
    };
  },

  async recordCommissionPayout(adminId, amount) {
    const current = this.getCurrentAdmin();
    if (!this.isOwner(current)) {
      return { ok: false, error: "صلاحية محصورة بمالك المنصة فقط." };
    }
    const val = Math.max(0, Number(amount || 0));
    if (val <= 0) return { ok: false, error: "أدخل مبلغاً أكبر من صفر." };

    const target = _adminsCache.find(function (a) {
      return a.id === adminId;
    });
    if (!target) return { ok: false, error: "الحساب غير موجود." };

    const nextPaid = Math.max(0, Number(target.commissionPaidTotal || 0)) + val;
    await svuFirestore
      .collection("admins")
      .doc(adminId)
      .update({ commissionPaidTotal: nextPaid });
    target.commissionPaidTotal = nextPaid;
    return { ok: true, admin: target };
  },

  async updateAdminAvatar(targetAdminId, avatarType, avatarValue) {
    const current = this.getCurrentAdmin();
    if (!current) return { ok: false, error: "يرجى تسجيل الدخول أولاً." };

    const targetId = targetAdminId || current.id;
    const target = _adminsCache.find(function (a) {
      return a.id === targetId;
    });
    if (!target) return { ok: false, error: "الحساب غير موجود." };

    const isSelf = target.id === current.id;
    if (!isSelf) {
      if (!this.isOwner(current)) {
        return { ok: false, error: "يمكنك تغيير صورتك الشخصية فقط." };
      }
      if (target.isFounder === true) {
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

    const patch = {
      avatarType: avatarType || "initials",
      avatarValue: avatarValue || "",
    };
    await svuFirestore.collection("admins").doc(targetId).update(patch);
    Object.assign(target, patch);
    if (isSelf) Object.assign(_currentAdminRecord, patch);
    return { ok: true, admin: target };
  },

  async saveOwnerCredentials(data) {
    const current = this.getCurrentAdmin();
    if (!current || !this.isOwner(current)) {
      return { ok: false, error: "غير مصرّح لك بتعديل بيانات هذا الحساب." };
    }

    const cleanName = String(data.name || "").trim();
    const cleanUser = String(data.username || "").trim();
    const cleanPass = String(data.password || "");

    if (!cleanName) {
      return { ok: false, error: "يرجى إدخال الاسم." };
    }

    if (cleanPass && cleanPass.length < 6) {
      return {
        ok: false,
        error: "يجب أن تكون كلمة المرور الجديدة 6 أحرف أو أرقام على الأقل.",
      };
    }

    try {
      if (cleanPass && svuAuth && svuAuth.currentUser) {
        await svuAuth.currentUser.updatePassword(cleanPass);
      }

      const nextUsername = cleanUser.includes("@")
        ? current.username || cleanUser.split("@")[0]
        : cleanUser || current.username;

      const patch = {
        name: cleanName,
        username: nextUsername.toLowerCase(),
        updatedAt: new Date().toISOString(),
      };
      await svuFirestore.collection("admins").doc(current.id).update(patch);
      if (nextUsername && current.email) {
        await _writeLoginIndexEntry(
          _makeLoginIndexKey("adm", nextUsername),
          current.email,
          { role: "admin" },
        );
      }
      Object.assign(current, patch);
      if (_currentAdminRecord && _currentAdminRecord.id === current.id) {
        Object.assign(_currentAdminRecord, patch);
      }
      return { ok: true, admin: current };
    } catch (err) {
      return { ok: false, error: _translateFirebaseAuthError(err) };
    }
  },

  async saveTeamMember(data) {
    const current = this.getCurrentAdmin();
    if (!this.isOwner(current)) {
      return { ok: false, error: "فقط مالك المنصة يمكنه إدارة حسابات الفريق." };
    }

    const cleanName = String(data.name || "").trim();
    const rawUserOrEmail = String(data.username || "")
      .trim()
      .toLowerCase();
    const cleanPass = String(data.password || "");
    const wantsCoOwner = Boolean(data.isCoOwner === true);

    if (wantsCoOwner && !this.isFounder(current)) {
      return {
        ok: false,
        error: "إضافة أو تعديل «مالك شريك» محصورة بالمالك المؤسّس فقط.",
      };
    }

    if (!cleanName || !rawUserOrEmail) {
      return {
        ok: false,
        error: "يرجى تعبئة الاسم والبريد الإلكتروني للحساب.",
      };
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

    const commType = data.commissionType === "fixed" ? "fixed" : "percent";
    const commVal = Math.max(0, Number(data.commissionValue || 0));
    const specs = Array.isArray(data.specialties)
      ? data.specialties.map(function (s) {
          return String(s || "").trim();
        }).filter(Boolean)
      : undefined;
    const maxCap =
      typeof data.maxActiveOrders !== "undefined"
        ? Math.max(1, Math.min(50, Number(data.maxActiveOrders || 5)))
        : undefined;

    // تعديل مشرف حالي
    if (data.id) {
      const target = _adminsCache.find(function (a) {
        return a.id === data.id;
      });
      if (!target) return { ok: false, error: "الحساب غير موجود." };
      if (target.isFounder === true) {
        return {
          ok: false,
          error: "لا يمكن تعديل حساب المالك المؤسّس من هذه القائمة.",
        };
      }
      if (target.isOwner === true && !this.isFounder(current)) {
        return {
          ok: false,
          error: "فقط المالك المؤسّس يمكنه تعديل حساب مالك شريك.",
        };
      }

      const patch = {
        name: cleanName,
        isOwner: wantsCoOwner,
        isFounder: false,
        active: data.active !== false,
        commissionType: commType,
        commissionValue: commVal,
        permissions: cleanPerms,
        updatedAt: new Date().toISOString(),
      };
      if (typeof specs !== "undefined") patch.specialties = specs;
      if (typeof maxCap !== "undefined") patch.maxActiveOrders = maxCap;

      await svuFirestore.collection("admins").doc(target.id).update(patch);
      Object.assign(target, patch);
      return { ok: true };
    }

    // إنشاء مشرف جديد عبر Firebase Auth (باستخدام النسخة الثانوية لحفظ جلسة المالك)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawUserOrEmail)) {
      return {
        ok: false,
        error:
          "في النظام المحصّن يجب إدخال بريد إلكتروني صحيح في خانة اسم المستخدم للمشرف الجديد.",
      };
    }
    if (cleanPass.length < 6) {
      return {
        ok: false,
        error: "يجب أن تكون كلمة مرور المشرف 6 أحرف أو أرقام على الأقل.",
      };
    }

    try {
      const secAuth = _getSecondaryAuth();
      const cred = await secAuth.createUserWithEmailAndPassword(
        rawUserOrEmail,
        cleanPass,
      );
      const newUid = cred.user.uid;
      await secAuth.signOut();

      const shortUser = rawUserOrEmail.split("@")[0];
      const newAdminDoc = _normalizeAdminObject(
        {
          name: cleanName,
          email: rawUserOrEmail,
          username: shortUser,
          isOwner: wantsCoOwner,
          isFounder: false,
          active: data.active !== false,
          commissionType: commType,
          commissionValue: commVal,
          commissionPaidTotal: 0,
          specialties: specs || [],
          maxActiveOrders: maxCap || 5,
          permissions: cleanPerms,
          createdAt: new Date().toISOString(),
        },
        newUid,
      );

      await svuFirestore.collection("admins").doc(newUid).set(newAdminDoc);
      await _writeLoginIndexEntry(
        _makeLoginIndexKey("adm", shortUser),
        rawUserOrEmail,
        { role: "admin" },
      );

      _adminsCache.push(newAdminDoc);
      return { ok: true, admin: newAdminDoc };
    } catch (err) {
      console.error("Create team member Auth error:", err);
      return { ok: false, error: _translateFirebaseAuthError(err) };
    }
  },

  async toggleTeamMemberActive(adminId) {
    const current = this.getCurrentAdmin();
    if (!this.isOwner(current)) {
      return { ok: false, error: "صلاحية محصورة بمالك المنصة فقط." };
    }
    const target = _adminsCache.find(function (a) {
      return a.id === adminId;
    });
    if (!target) return { ok: false, error: "الحساب غير موجود." };
    if (target.isFounder === true) {
      return {
        ok: false,
        error: "حساب المالك المؤسّس محمي ولا يمكن إيقافه أبداً.",
      };
    }
    if (target.isOwner === true && !this.isFounder(current)) {
      return {
        ok: false,
        error: "فقط المالك المؤسّس يمكنه إيقاف حساب مالك شريك.",
      };
    }

    const nextActive = target.active === false ? true : false;
    await svuFirestore
      .collection("admins")
      .doc(adminId)
      .update({ active: nextActive });
    target.active = nextActive;
    return { ok: true, admin: target };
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
    if (target.isFounder === true) {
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

    await svuFirestore.collection("admins").doc(adminId).delete();
    _adminsCache = _adminsCache.filter(function (a) {
      return a.id !== adminId;
    });
    return { ok: true };
  },
};

/* === نهاية الجزء 2 من 4 لملف data.js === */
/* =========================================================
   الجزء 3 من 4: الإشعارات المحلية + مركز الإشعارات + محرك المزامنة المحصّن
   (SVU_CLOUD + Firestore Offline/3G Persistence + مزامنة v3.0) + حسابات الطلاب
   ========================================================= */

// قفل مؤقت بالذاكرة لمنع صرف مكافأة الدعوة مرتين لنفس الطالب
const _referralGrantLocks = {};

/* --- محرك التنبيهات المحلية الآمن (بدون OneSignal) --- */
const SVU_PUSH = {
  initialized: true,
  init() {},
  syncCurrentIdentity() {},
  async requestPermission() {
    if ("Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch (e) {}
    }
  },
  async sendRemotePush() {
    return false;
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
   مركز الإشعارات الدائم (محفوظ داخل payment_settings)
   ========================================================= */
let _adminNotificationsCache = [];
let _studentNotificationsCache = [];
let _prevStudentNotifIds = {};
let _studentNotifsInitialized = false;

const SVU_NOTIFICATIONS = {
  STUDENT_READ_KEY_PREFIX: "svu_stu_notif_read_v1_",
  STUDENT_DISMISS_KEY_PREFIX: "svu_stu_notif_dismiss_v1_",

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
      category: entry.category || "general",
      title: String(entry.title || "إشعار جديد"),
      message: String(entry.message || ""),
      changes: Array.isArray(entry.changes) ? entry.changes : [],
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

    if (svuFirestore && svuAuth && svuAuth.currentUser) {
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
        console.warn("Add admin notification skipped:", err && err.code);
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
        if (n.excludeStudentId && n.excludeStudentId === student.id) {
          return false;
        }
        if (n.targetType === "student") {
          return (
            n.targetValue === student.id ||
            (student.authUid && n.targetValue === student.authUid) ||
            String(n.targetValue || "").toLowerCase() ===
              String(student.studentId || "").toLowerCase()
          );
        }
        if (n.targetType === "program") {
          return n.targetValue === student.program;
        }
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
      targetType: payload.targetType || "all",
      targetValue: payload.targetValue || "",
      excludeStudentId: payload.excludeStudentId || "",
      category: payload.category || "announcement",
      title: String(payload.title || "إشعار من المنصة"),
      message: String(payload.message || ""),
      orderId: payload.orderId || "",
      url: payload.url || "",
      createdBy: payload.createdBy || (actor ? actor.name : "إدارة المنصة"),
      createdAt: new Date().toISOString(),
    };

    _studentNotificationsCache = [docData]
      .concat(_studentNotificationsCache)
      .slice(0, 200);
    _prevStudentNotifIds[id] = true;
    window.dispatchEvent(new CustomEvent("svu:student-notifications-updated"));

    if (svuFirestore && svuAuth && svuAuth.currentUser) {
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
        console.warn("Send student notification skipped:", err && err.code);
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
   محرك الاتصال السحابي والمزامنة المحصّنة (SVU_CLOUD + Offline/3G Persistence)
   ========================================================= */
let svuFirestore = null;
let svuAuth = null;
let _studentsCache = [];
let _currentStudentRecord = null;
let _ordersCache = [];
let _directOrdersMap = {};
let _groupOrdersMap = {};
let _paymentSettingsCache = null;
let _appStatsCache = {
  visits: 0,
  downloads: 0,
  lastVisitAt: "",
  lastDownloadAt: "",
};
let _prevOrdersStatusMap = {};
let _ordersStreamInitialized = false;
let _protectedUnsubs = [];
let _activeBoundUid = null;
let _activeBindMode = null;

// كاش مستندات v3.0 (القاموس الأوفلاين + الصيانة المتعددة + آلة الزمن + العروض الخاصة + التحليلات)
let _v3GlossaryCache = JSON.parse(JSON.stringify(DEFAULT_V3_GLOSSARY));
let _v3MaintenanceCache = JSON.parse(JSON.stringify(DEFAULT_V3_MAINTENANCE));
let _adminAuditLogsCache = [];
let _customQuotesCache = [];
let _platformInsightsCache = {
  dropOff: { services: {}, updatedAt: "" },
  unansweredQueries: { items: [], updatedAt: "" },
};
let _adminSecurityCache = {
  lastBackupAt: "",
  lastStorageCleanAt: "",
  autoLockMinutes: 0,
};

// تهيئة القاموس والصيانة فوراً من الكاش المحلي للعمل على 3G وأوفلاين بدون أي تأخير
(function _hydrateV3LocalCaches() {
  try {
    const rawGls = localStorage.getItem(SVU_V3_GLOSSARY_CACHE_KEY);
    if (rawGls) {
      const arr = JSON.parse(rawGls);
      if (Array.isArray(arr) && arr.length > 0) _v3GlossaryCache = arr;
    }
  } catch (e) {}
  try {
    const rawMnt = localStorage.getItem(SVU_V3_MAINTENANCE_CACHE_KEY);
    if (rawMnt) {
      const obj = JSON.parse(rawMnt);
      if (obj && typeof obj === "object") {
        _v3MaintenanceCache = Object.assign(
          {},
          DEFAULT_V3_MAINTENANCE,
          obj,
          {
            services: Array.isArray(obj.services) ? obj.services : [],
            sections: Array.isArray(obj.sections) ? obj.sections : [],
          },
        );
      }
    }
  } catch (e) {}
})();

// كاش مستندات v2.0 المستقلة
let _v2ContentCache = {
  studyPlans: {},
  bundles: [],
  quickLinks: [
    {
      id: "ql_lms",
      title: "نظام التعلم الإلكتروني (LMS)",
      desc: "رفع الوظائف وحضور الجلسات والمحاضرات",
      url: "https://lms.svuonline.org/",
      icon: "bi-mortarboard-fill",
      category: "official",
    },
    {
      id: "ql_svuis",
      title: "نظام معلومات الطلاب (SVUIS)",
      desc: "تسجيل المواد، العلامات، والامتحانات",
      url: "https://svuis.svuonline.org/",
      icon: "bi-person-vcard-fill",
      category: "official",
    },
    {
      id: "ql_site",
      title: "الموقع الرسمي للجامعة الافتراضية",
      desc: "الأخبار الرسمية وإعلانات المفاضلة",
      url: "https://www.svuonline.org/",
      icon: "bi-globe2",
      category: "official",
    },
  ],
  mofadalaRules: [
    {
      id: "mof_tic",
      programKey: "tic",
      certTypes: ["علمي", "مهني معلوماتية"],
      minAvg: 50,
      estSemesterSyp: 450000,
      note: "معهد تقاني للحاسوب (سنتان)",
    },
    {
      id: "mof_ite",
      programKey: "ite",
      certTypes: ["علمي"],
      minAvg: 65,
      estSemesterSyp: 650000,
      note: "إجازة في هندسة المعلوماتية",
    },
    {
      id: "mof_ba",
      programKey: "ba",
      certTypes: ["علمي", "أدبي", "تجاري"],
      minAvg: 55,
      estSemesterSyp: 550000,
      note: "إجازة في علوم الإدارة",
    },
    {
      id: "mof_law",
      programKey: "law",
      certTypes: ["أدبي", "علمي"],
      minAvg: 55,
      estSemesterSyp: 500000,
      note: "إجازة في الحقوق",
    },
    {
      id: "mof_media",
      programKey: "media",
      certTypes: ["أدبي", "علمي"],
      minAvg: 55,
      estSemesterSyp: 520000,
      note: "إجازة في الإعلام والاتصال",
    },
    {
      id: "mof_educ",
      programKey: "educ",
      certTypes: ["إجازة جامعية"],
      minAvg: 50,
      estSemesterSyp: 500000,
      note: "دبلوم التأهيل التربوي",
    },
  ],
  quickReplyTemplates: [
    {
      id: "qr_welcome",
      title: "تأكيد استلام الطلب والعربون",
      channel: "both",
      body: "مرحباً {studentName}، تم تأكيد استلام دفعتك لطلبك رقم {orderId} لمادة ({courseCode}) وبدأ فريقنا المختص بالعمل عليه. بالتوفيق!",
    },
    {
      id: "qr_remaining",
      title: "تذكير بسداد المبلغ المتبقي",
      channel: "both",
      body: "مرحباً {studentName}، طلبك رقم {orderId} ({courseCode}) أصبح جاهزاً للاستلام! يرجى تسديد المبلغ المتبقي ({remaining}) لفتح التحميل مباشرة من حسابك.",
    },
    {
      id: "qr_missing",
      title: "طلب ملف أو تفصيل ناقص",
      channel: "both",
      body: "مرحباً {studentName}، بخصوص طلبك رقم {orderId} ({courseCode}) يرجى تزويدنا بنص الوظيفة أو التعليمات الإضافية لنباشر التنفيذ بدقة.",
    },
    {
      id: "qr_thanks",
      title: "شكر بعد التسليم وطلب تقييم",
      channel: "both",
      body: "مبارك استلام طلبك رقم {orderId} يا {studentName}! يسعدنا جداً تقييمك للخدمة من داخل حسابك في منصة المرشد الأكاديمي A+.",
    },
  ],
  consultationSlots: [
    { id: "slot_1", day: "السبت", time: "08:00 مساءً", active: true },
    { id: "slot_2", day: "الاثنين", time: "08:00 مساءً", active: true },
    { id: "slot_3", day: "الأربعاء", time: "09:00 مساءً", active: true },
  ],
  briefPresets: {
    assignment: [
      {
        key: "docFormat",
        label: "صيغة الملف المطلوبة",
        options: ["Word + PDF", "PDF فقط", "كود برمجي + تقرير"],
      },
      {
        key: "needExplain",
        label: "هل تحتاج شرح للحل؟",
        options: ["لا، الحل فقط", "ملخص خطوات مكتوب", "شرح مفصّل للمناقشة"],
      },
    ],
    project: [
      {
        key: "projectStage",
        label: "المرحلة المطلوبة",
        options: [
          "مشروع كامل",
          "الجزء العملي فقط",
          "التوثيق والتقرير فقط",
          "العرض التقديمي PPT",
        ],
      },
      {
        key: "techStack",
        label: "التقنية أو المنهجية",
        options: [
          "ويب / برمجة",
          "دراسة نظرية / إدارية",
          "ArcGIS / تحليل مكاني",
          "غير محدد بعد",
        ],
      },
    ],
    arcgis: [
      {
        key: "mapType",
        label: "نوع العمل الجغرافي",
        options: [
          "خريطة واحدة جاهزة",
          "تحليل مكاني + تقرير",
          "مشروع ArcGIS كامل (MXD/APRX)",
        ],
      },
    ],
  },
  smartBotFaqs: [
    {
      q: "كيف أطلب وظيفة أو مشروع؟",
      a: "سجّل الدخول بحسابك ثم اضغط على «اطلب خدمة الآن»، اختر فرعك والخدمة والمادة وأرفق إشعار الدفع.",
    },
    {
      q: "ما هي طرق الدفع المتاحة؟",
      a: "نقبل التحويل عبر شام كاش (بالليرة أو الدولار) وشركتي الهرم والفؤاد للحوالات المحلية.",
    },
    {
      q: "كيف أعرف أن طلبي جهز؟",
      a: "يصلك تنبيه فوري داخل جرس التطبيق وتتغير حالة طلبك في صفحة «متابعة طلباتي» إلى جاهز للتحميل والاستلام.",
    },
  ],
};

let _v2ExamsCache = {
  settings: {
    defaultDurationMin: 30,
    defaultQuestionsCount: 15,
    passingScore: 60,
    shuffleQuestions: true,
    showExplanations: true,
    welcomeNote:
      "مرحباً بك في محاكي الامتحان الرسمي لطلاب الجامعة الافتراضية السورية — التزم بالوقت المحدد وجرّب مستواك بثقة!",
  },
  exams: [],
};

let _v2PortfolioCache = [];

let _v2CommunityCache = {
  partnerPosts: [],
  polls: [],
  groupOrders: [],
  consultations: [],
  studyBoard: [],
};

let _lastLocalOrdersWrite = 0;
let _lastLocalStudentsWrite = 0;

const SVU_APP_STATS = {
  get() {
    return Object.assign({}, _appStatsCache);
  },
};

function _showCloudSplash() {
  const isAdminPage =
    Boolean(document.getElementById("adminLockScreen")) ||
    window.location.pathname.toLowerCase().indexOf("admin") !== -1;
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
  const splashSubtitle = !navigator.onLine
    ? "الوضع دون اتصال — جاري فتح بياناتك المحفوظة..."
    : isAdminPage
      ? "لوحة التحكم والإدارة — جاري التحقق الأمني والمزامنة..."
      : "جاري الاتصال الآمن بالمنصة وتحديث بياناتك...";

  const splash = document.createElement("div");
  splash.id = "svuCloudSplash";
  splash.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:linear-gradient(145deg,#0b192c 0%,#0f2942 55%,#124e66 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:24px;transition:opacity 0.3s ease;";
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
  }, 300);
}

function _applyMergedOrdersList(list) {
  list.sort(function (a, b) {
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  const addedOrders = [];
  const statusChanges = [];
  const nextMap = {};

  list.forEach(function (o) {
    nextMap[o.id] = o.status;
    if (_ordersStreamInitialized) {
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

  const wasInitialized = _ordersStreamInitialized;
  _ordersStreamInitialized = true;

  if (wasInitialized) {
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
}

function _flushStudentMergedOrders() {
  const combined = Object.assign({}, _groupOrdersMap, _directOrdersMap);
  _applyMergedOrdersList(Object.values(combined));
}

const SVU_CLOUD = {
  isReady: false,
  hasError: false,
  persistenceEnabled: false,
  ready: null,

  unbindProtectedStreams() {
    _protectedUnsubs.forEach(function (u) {
      try {
        if (typeof u === "function") u();
      } catch (e) {}
    });
    _protectedUnsubs = [];
    _activeBoundUid = null;
    _activeBindMode = null;
    _currentAdminRecord = null;
    _currentStudentRecord = null;
    _adminsCache = [];
    _studentsCache = [];
    _ordersCache = [];
    _directOrdersMap = {};
    _groupOrdersMap = {};
    _prevOrdersStatusMap = {};
    _ordersStreamInitialized = false;
    _adminNotificationsCache = [];
    _adminAuditLogsCache = [];
    _customQuotesCache = [];
    _platformInsightsCache = {
      dropOff: { services: {}, updatedAt: "" },
      unansweredQueries: { items: [], updatedAt: "" },
    };
  },

  async bindAuthDataStreams(user, forceRebind) {
    if (!svuFirestore || !user || !user.uid) {
      this.unbindProtectedStreams();
      return;
    }

    if (!forceRebind && _activeBoundUid === user.uid && _activeBindMode) {
      return;
    }

    this.unbindProtectedStreams();
    _activeBoundUid = user.uid;

    // 1. فحص هل المستخدم الحالي مالك/مشرف في مجموعة admins/{uid}
    let adminDoc = null;
    try {
      adminDoc = await svuFirestore.collection("admins").doc(user.uid).get();
    } catch (e) {
      adminDoc = null;
    }

    if (adminDoc && adminDoc.exists) {
      const adm = _normalizeAdminObject(adminDoc.data(), user.uid);
      if (adm.active !== false) {
        _activeBindMode = "admin";
        _currentAdminRecord = adm;

        return new Promise(function (resolve) {
          let sReady = false;
          let oReady = false;
          let aReady = false;
          let done = false;
          const finish = function () {
            if (!done && sReady && oReady && aReady) {
              done = true;
              resolve();
            }
          };
          setTimeout(function () {
            if (!done) {
              done = true;
              resolve();
            }
          }, navigator.onLine ? 4500 : 1200);

          // أ) الاستماع لقائمة الفريق والإدارة
          _protectedUnsubs.push(
            svuFirestore.collection("admins").onSnapshot(
              function (snap) {
                const arr = [];
                snap.forEach(function (d) {
                  arr.push(_normalizeAdminObject(d.data(), d.id));
                });
                _adminsCache = arr;
                const me = arr.find(function (x) {
                  return x.id === user.uid;
                });
                if (me) _currentAdminRecord = me;
                aReady = true;
                finish();
              },
              function () {
                aReady = true;
                finish();
              },
            ),
          );

          // ب) الاستماع لجميع الطلاب (مسموح للإدارة فقط في القواعد)
          _protectedUnsubs.push(
            svuFirestore.collection("students").onSnapshot(
              function (snap) {
                const list = [];
                snap.forEach(function (doc) {
                  list.push(Object.assign({ id: doc.id }, doc.data()));
                });
                list.sort(function (a, b) {
                  return (
                    new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
                  );
                });
                _studentsCache = list;
                const wasReady = sReady;
                sReady = true;
                finish();
                if (wasReady) {
                  const isLocal = Date.now() - _lastLocalStudentsWrite < 2500;
                  window.dispatchEvent(
                    new CustomEvent("svu:students-updated", {
                      detail: { isLocal: isLocal },
                    }),
                  );
                }
              },
              function () {
                sReady = true;
                finish();
              },
            ),
          );

          // ج) الاستماع لجميع الطلبات (مسموح للإدارة فقط في القواعد)
          _protectedUnsubs.push(
            svuFirestore.collection("orders").onSnapshot(
              function (snap) {
                const list = [];
                snap.forEach(function (doc) {
                  list.push(Object.assign({ id: doc.id }, doc.data()));
                });
                _applyMergedOrdersList(list);
                oReady = true;
                finish();
              },
              function () {
                oReady = true;
                finish();
              },
            ),
          );

          // د) الاستماع لمركز إشعارات الإدارة
          _protectedUnsubs.push(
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
                    return (
                      new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
                    );
                  });
                  _adminNotificationsCache = items;
                  window.dispatchEvent(
                    new CustomEvent("svu:admin-notifications-updated"),
                  );
                },
                function () {},
              ),
          );

          // هـ) مزامنة v3.0 الخاصة بالإدارة: آلة الزمن + عروض الأسعار + تحليلات التسرّب والبحث + أمان النسخ
          _protectedUnsubs.push(
            svuFirestore
              .collection("admin_audit_logs")
              .orderBy("createdAt", "desc")
              .limit(80)
              .onSnapshot(
                function (snap) {
                  const logs = [];
                  snap.forEach(function (d) {
                    logs.push(Object.assign({ id: d.id }, d.data()));
                  });
                  _adminAuditLogsCache = logs;
                  window.dispatchEvent(new CustomEvent("svu:v3-audit-updated"));
                },
                function () {},
              ),
          );

          _protectedUnsubs.push(
            svuFirestore
              .collection("custom_quotes")
              .orderBy("createdAt", "desc")
              .limit(100)
              .onSnapshot(
                function (snap) {
                  const arr = [];
                  snap.forEach(function (d) {
                    arr.push(Object.assign({ id: d.id }, d.data()));
                  });
                  _customQuotesCache = arr;
                  window.dispatchEvent(new CustomEvent("svu:v3-quotes-updated"));
                },
                function () {},
              ),
          );

          _protectedUnsubs.push(
            svuFirestore
              .collection("platform_insights")
              .doc("drop_off")
              .onSnapshot(
                function (doc) {
                  _platformInsightsCache.dropOff = doc.exists
                    ? Object.assign({ services: {} }, doc.data())
                    : { services: {}, updatedAt: "" };
                  window.dispatchEvent(
                    new CustomEvent("svu:v3-insights-updated"),
                  );
                },
                function () {},
              ),
          );

          _protectedUnsubs.push(
            svuFirestore
              .collection("platform_insights")
              .doc("unanswered_queries")
              .onSnapshot(
                function (doc) {
                  _platformInsightsCache.unansweredQueries = doc.exists
                    ? Object.assign({ items: [] }, doc.data())
                    : { items: [], updatedAt: "" };
                  window.dispatchEvent(
                    new CustomEvent("svu:v3-insights-updated"),
                  );
                },
                function () {},
              ),
          );

          _protectedUnsubs.push(
            svuFirestore
              .collection("payment_settings")
              .doc("admin_security")
              .onSnapshot(
                function (doc) {
                  if (doc.exists) {
                    _adminSecurityCache = Object.assign(
                      {},
                      _adminSecurityCache,
                      doc.data(),
                    );
                  }
                  window.dispatchEvent(
                    new CustomEvent("svu:v3-security-updated"),
                  );
                },
                function () {},
              ),
          );
        });
      }
    }

    // 2. المستخدم طالب: الاستماع لمستنده الشخصي وطلباته فقط (عزل تام عن بقية الطلاب)
    _activeBindMode = "student";
    return new Promise(function (resolve) {
      let profileReady = false;
      let ordersReady = false;
      let done = false;
      const finish = function () {
        if (!done && profileReady && ordersReady) {
          done = true;
          resolve();
        }
      };
      setTimeout(function () {
        if (!done) {
          done = true;
          resolve();
        }
      }, navigator.onLine ? 3800 : 1000);

      // أ) مستند الطالب نفسه فقط عبر authUid
      _protectedUnsubs.push(
        svuFirestore
          .collection("students")
          .where("authUid", "==", user.uid)
          .onSnapshot(
            function (snap) {
              const list = [];
              snap.forEach(function (doc) {
                list.push(Object.assign({ id: doc.id }, doc.data()));
              });
              _studentsCache = list;
              _currentStudentRecord = list[0] || null;
              const wasReady = profileReady;
              profileReady = true;
              finish();
              if (wasReady) {
                const isLocal = Date.now() - _lastLocalStudentsWrite < 2500;
                window.dispatchEvent(
                  new CustomEvent("svu:students-updated", {
                    detail: { isLocal: isLocal },
                  }),
                );
              }
            },
            function () {
              profileReady = true;
              finish();
            },
          ),
      );

      // ب) طلبات الطالب المباشرة فقط عبر studentAuthUid
      _protectedUnsubs.push(
        svuFirestore
          .collection("orders")
          .where("studentAuthUid", "==", user.uid)
          .onSnapshot(
            function (snap) {
              const nextDirect = {};
              snap.forEach(function (doc) {
                nextDirect[doc.id] = Object.assign({ id: doc.id }, doc.data());
              });
              _directOrdersMap = nextDirect;
              _flushStudentMergedOrders();
              ordersReady = true;
              finish();
            },
            function () {
              ordersReady = true;
              finish();
            },
          ),
      );

      // ج) طلبات الشلّة التي يشارك فيها الطالب
      _protectedUnsubs.push(
        svuFirestore
          .collection("orders")
          .where("groupMemberUids", "array-contains", user.uid)
          .onSnapshot(
            function (snap) {
              const nextGroup = {};
              snap.forEach(function (doc) {
                nextGroup[doc.id] = Object.assign({ id: doc.id }, doc.data());
              });
              _groupOrdersMap = nextGroup;
              _flushStudentMergedOrders();
            },
            function () {},
          ),
      );
    });
  },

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
      const isAdminPage =
        Boolean(document.getElementById("adminLockScreen")) ||
        window.location.pathname.toLowerCase().indexOf("admin") !== -1;

      let activeFirebaseApp = null;
      if (isAdminPage) {
        activeFirebaseApp =
          firebase.apps.find(function (a) {
            return a.name === "SVU_ADMIN_APP";
          }) || firebase.initializeApp(SVU_FIREBASE_CONFIG, "SVU_ADMIN_APP");
      } else {
        activeFirebaseApp =
          firebase.apps.find(function (a) {
            return a.name === "[DEFAULT]";
          }) || firebase.initializeApp(SVU_FIREBASE_CONFIG);
      }

      svuFirestore = activeFirebaseApp.firestore();
      try {
        svuFirestore.settings({
          experimentalAutoDetectLongPolling: true,
          cacheSizeBytes: 50 * 1024 * 1024, // كاش 50MB للعمل السلس على 3G وأوفلاين
          merge: true,
        });
      } catch (e) {}

      // تفعيل التخزين المحلي الدائم لـ Firestore في IndexedDB (تصفح أوفلاين + طابور إرسال تلقائي عند عودة النت)
      if (typeof svuFirestore.enablePersistence === "function") {
        svuFirestore
          .enablePersistence({ synchronizeTabs: true })
          .then(function () {
            self.persistenceEnabled = true;
          })
          .catch(function (err) {
            if (err && err.code === "failed-precondition") {
              svuFirestore.enablePersistence().catch(function () {});
            }
          });
      }

      svuAuth =
        typeof activeFirebaseApp.auth === "function"
          ? activeFirebaseApp.auth()
          : null;

      if (
        svuAuth &&
        firebase.auth &&
        firebase.auth.Auth &&
        firebase.auth.Auth.Persistence
      ) {
        svuAuth
          .setPersistence(firebase.auth.Auth.Persistence.LOCAL)
          .catch(function () {});
      }
    } catch (err) {
      self.isReady = true;
      self.hasError = true;
      _hideCloudSplash();
      console.error("خطأ في تهيئة Firebase:", err);
      return Promise.resolve();
    }

    let settingsLoaded = false;
    let catalogLoaded = false;
    let authResolved = false;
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
        if (settingsLoaded && catalogLoaded && authResolved) {
          finishInit();
        }
      };

      // مهلة ذكية لشبكات 3G والأوفلاين: لا ينتظر المستخدم شاشة تحميل طويلة
      const splashWaitMs = !navigator.onLine ? 1200 : 5500;
      setTimeout(function () {
        if (!resolved) {
          if (navigator.onLine) self.hasError = true;
          finishInit();
        }
      }, splashWaitMs);

      // 1. مراقبة حالة المصادقة الرسمية (Firebase Authentication)
      if (svuAuth) {
        svuAuth.onAuthStateChanged(async function (user) {
          if (user) {
            await self.bindAuthDataStreams(user);
          } else {
            self.unbindProtectedStreams();
          }

          if (!authResolved) {
            authResolved = true;
            checkAllLoaded();
          } else {
            window.dispatchEvent(
              new CustomEvent("svu:students-updated", {
                detail: { isLocal: true },
              }),
            );
            window.dispatchEvent(
              new CustomEvent("svu:orders-updated", {
                detail: { isLocal: true, addedOrders: [], statusChanges: [] },
              }),
            );
          }
          window.dispatchEvent(new CustomEvent("svu:auth-state-ready"));
        });
      } else {
        authResolved = true;
      }

      // 2. الإعدادات العامة المتاحة للعرض (شام كاش، الكتالوج، الإحصائيات، ومحتوى v2.0 + v3.0)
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
          function () {
            settingsLoaded = true;
            checkAllLoaded();
          },
        );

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
          function () {
            catalogLoaded = true;
            checkAllLoaded();
          },
        );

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
          function () {},
        );

      svuFirestore
        .collection("payment_settings")
        .doc("v2_content")
        .onSnapshot(
          function (doc) {
            if (doc.exists) {
              _v2ContentCache = _deepMergeDefaults(_v2ContentCache, doc.data());
            }
            window.dispatchEvent(new CustomEvent("svu:v2-content-updated"));
          },
          function () {},
        );

      svuFirestore
        .collection("payment_settings")
        .doc("v2_exams")
        .onSnapshot(
          function (doc) {
            if (doc.exists) {
              const d = doc.data() || {};
              _v2ExamsCache = {
                settings: Object.assign(
                  {},
                  _v2ExamsCache.settings,
                  d.settings || {},
                ),
                exams: Array.isArray(d.exams) ? d.exams : [],
              };
            }
            window.dispatchEvent(new CustomEvent("svu:v2-exams-updated"));
          },
          function () {},
        );

      svuFirestore
        .collection("payment_settings")
        .doc("v2_portfolio")
        .onSnapshot(
          function (doc) {
            _v2PortfolioCache =
              doc.exists && Array.isArray(doc.data().items)
                ? doc.data().items
                : [];
            window.dispatchEvent(new CustomEvent("svu:v2-portfolio-updated"));
          },
          function () {},
        );

      svuFirestore
        .collection("payment_settings")
        .doc("v2_community")
        .onSnapshot(
          function (doc) {
            if (doc.exists) {
              const d = doc.data() || {};
              _v2CommunityCache = {
                partnerPosts: Array.isArray(d.partnerPosts)
                  ? d.partnerPosts
                  : [],
                polls: Array.isArray(d.polls) ? d.polls : [],
                groupOrders: Array.isArray(d.groupOrders) ? d.groupOrders : [],
                consultations: Array.isArray(d.consultations)
                  ? d.consultations
                  : [],
                studyBoard: Array.isArray(d.studyBoard) ? d.studyBoard : [],
              };
            }
            window.dispatchEvent(new CustomEvent("svu:v2-community-updated"));
          },
          function () {},
        );

      // مستندات v3.0 العامة (القاموس السياقي الأوفلاين + مفتاح الصيانة الانتقائي المتعدد)
      svuFirestore
        .collection("payment_settings")
        .doc("v3_glossary")
        .onSnapshot(
          function (doc) {
            if (doc.exists && Array.isArray(doc.data().terms) && doc.data().terms.length > 0) {
              _v3GlossaryCache = doc.data().terms;
              try {
                localStorage.setItem(
                  SVU_V3_GLOSSARY_CACHE_KEY,
                  JSON.stringify(_v3GlossaryCache),
                );
              } catch (e) {}
            }
            window.dispatchEvent(new CustomEvent("svu:v3-glossary-updated"));
          },
          function () {},
        );

      svuFirestore
        .collection("payment_settings")
        .doc("v3_maintenance")
        .onSnapshot(
          function (doc) {
            if (doc.exists) {
              const d = doc.data() || {};
              _v3MaintenanceCache = Object.assign(
                {},
                DEFAULT_V3_MAINTENANCE,
                d,
                {
                  services: Array.isArray(d.services) ? d.services : [],
                  sections: Array.isArray(d.sections) ? d.sections : [],
                },
              );
              try {
                localStorage.setItem(
                  SVU_V3_MAINTENANCE_CACHE_KEY,
                  JSON.stringify(_v3MaintenanceCache),
                );
              } catch (e) {}
            }
            window.dispatchEvent(new CustomEvent("svu:v3-maintenance-updated"));
          },
          function () {},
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
   أدوات تطبيع وحماية البريد الإلكتروني
   ========================================================= */
function normalizeEmailForDuplicateCheck(email) {
  const clean = String(email || "")
    .trim()
    .toLowerCase();
  const atIdx = clean.indexOf("@");
  if (atIdx === -1) return clean;

  let local = clean.slice(0, atIdx);
  let domain = clean.slice(atIdx + 1);

  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") {
    const plusIdx = local.indexOf("+");
    if (plusIdx !== -1) local = local.slice(0, plusIdx);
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

function generateStudentReferralCode(studentId) {
  const clean = String(studentId || "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-4)
    .toUpperCase();
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return "SVU-" + (clean || "A") + rand;
}

async function _syncStudentLoginIndex(studentObj) {
  if (!svuFirestore || !studentObj || !studentObj.email) return;
  const cleanEmail = String(studentObj.email).trim().toLowerCase();
  const canonical = normalizeEmailForDuplicateCheck(cleanEmail);
  const meta = {
    studentAccountId: studentObj.id,
    authUid: studentObj.authUid || "",
    role: "student",
  };
  const ops = [];
  if (studentObj.studentId) {
    ops.push(
      _writeLoginIndexEntry(
        _makeLoginIndexKey("sid", studentObj.studentId),
        cleanEmail,
        meta,
      ),
    );
  }
  if (studentObj.phone) {
    ops.push(
      _writeLoginIndexEntry(
        _makeLoginIndexKey("ph", studentObj.phone),
        cleanEmail,
        meta,
      ),
    );
  }
  if (canonical) {
    ops.push(
      _writeLoginIndexEntry(
        _makeLoginIndexKey("em", canonical),
        cleanEmail,
        meta,
      ),
    );
  }
  const refCode =
    studentObj.referralCode || SVU_AUTH.getStudentReferralCode(studentObj);
  if (refCode) {
    ops.push(
      _writeLoginIndexEntry(
        _makeLoginIndexKey("ref", refCode),
        cleanEmail,
        Object.assign({}, meta, { role: "referral" }),
      ),
    );
  }
  await Promise.allSettled(ops);
}

/* =========================================================
   نظام حسابات الطلاب المحصّن بـ Firebase Auth (SVU_AUTH)
   ========================================================= */
const SVU_AUTH = {
  getStudents() {
    return _studentsCache;
  },

  getStudentById(accountId) {
    if (_currentStudentRecord && _currentStudentRecord.id === accountId) {
      return _currentStudentRecord;
    }
    return (
      _studentsCache.find(function (s) {
        return s.id === accountId;
      }) || null
    );
  },

  getStudentReferralCode(student) {
    if (!student) return "";
    if (student.referralCode) return student.referralCode;
    return (
      "SVU-" +
      String(student.id || "000")
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(-5)
        .toUpperCase()
    );
  },

  getStudentStats(student) {
    if (!student) return null;
    const orders = SVU_DB.getOrdersByStudent(student);
    let totalBilled = 0;
    let totalPaid = 0;
    let totalRemaining = 0;
    let totalSaved = 0;
    let ratingSum = 0;
    let ratingCount = 0;

    orders.forEach(function (o) {
      if (o.status !== "cancelled") {
        const fin = getOrderFinancials(o);
        totalBilled += fin.totalPrice;
        totalPaid += fin.paidAmount;
        totalRemaining += fin.remainingAmount;
        totalSaved +=
          Number(o.couponDiscount || 0) +
          Number(o.personalDiscountApplied || 0) +
          Number(o.loyaltyDiscountApplied || 0);
      }
      if (o.rating) {
        ratingSum += Number(o.rating);
        ratingCount += 1;
      }
    });

    const rankInfo = getStudentLoyaltyRank(student);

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
      totalSaved: totalSaved,
      walletBalance: Math.max(0, Number(student.walletBalance || 0)),
      walletHistory: Array.isArray(student.walletHistory)
        ? student.walletHistory
        : [],
      studyMinutesTotal: Math.max(0, Number(student.studyMinutesTotal || 0)),
      loyaltyRank: rankInfo,
      avgRating: ratingCount ? (ratingSum / ratingCount).toFixed(1) : null,
      ratingCount: ratingCount,
    };
  },

  async validateEmailForProfile(accountId, email) {
    const cleanEmail = String(email || "")
      .trim()
      .toLowerCase();
    if (!cleanEmail) return { ok: true, email: "" };

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      return { ok: false, error: "يرجى إدخال عنوان بريد إلكتروني صحيح." };
    }

    const canonicalEmail = normalizeEmailForDuplicateCheck(cleanEmail);
    const key = _makeLoginIndexKey("em", canonicalEmail);
    if (svuFirestore && key) {
      try {
        const doc = await svuFirestore.collection("login_index").doc(key).get();
        if (doc.exists) {
          const d = doc.data() || {};
          if (d.studentAccountId && d.studentAccountId !== accountId) {
            return {
              ok: false,
              error: "هذا البريد الإلكتروني مرتبط بحساب طالب آخر مسبقاً.",
            };
          }
        }
      } catch (e) {}
    }

    return { ok: true, email: cleanEmail };
  },

  async validateBeforeRegister(data) {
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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return { ok: false, error: "يرجى إدخال عنوان بريد إلكتروني صحيح." };
    }

    if (password.length < 6) {
      return {
        ok: false,
        error: "يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.",
      };
    }

    const checks = await Promise.all([
      _lookupLoginIndexEmail("sid", cleanStudentId),
      _lookupLoginIndexEmail("ph", cleanPhone),
      _lookupLoginIndexEmail("em", canonicalEmail),
    ]);

    if (checks[0]) {
      return {
        ok: false,
        error: "هذا الرقم الجامعي مسجّل مسبقاً، يرجى تسجيل الدخول.",
      };
    }
    if (checks[1]) {
      return { ok: false, error: "رقم الواتساب هذا مرتبط بحساب آخر مسبقاً." };
    }
    if (checks[2]) {
      return {
        ok: false,
        error:
          "هذا البريد الإلكتروني مسجّل بحساب آخر مسبقاً، يرجى تسجيل الدخول.",
      };
    }

    return { ok: true };
  },

  async register(data) {
    if (!svuAuth || !svuFirestore) {
      return { ok: false, error: "خدمة المصادقة غير متصلة حالياً." };
    }

    const check = await this.validateBeforeRegister(data);
    if (!check.ok) return check;

    const cleanStudentId = String(data.studentId || "").trim();
    const cleanPhone = String(data.phone || "").trim();
    const cleanEmail = String(data.email || "")
      .trim()
      .toLowerCase();
    const canonicalEmail = normalizeEmailForDuplicateCheck(cleanEmail);

    let referredByStudentId = "";
    let referredByCode = String(data.referredByCode || data.referralCode || "")
      .trim()
      .toUpperCase();
    if (referredByCode) {
      try {
        const refKey = _makeLoginIndexKey("ref", referredByCode);
        const refDoc = await svuFirestore
          .collection("login_index")
          .doc(refKey)
          .get();
        if (refDoc.exists) {
          const refData = refDoc.data() || {};
          const inviterEmail = normalizeEmailForDuplicateCheck(
            refData.email || "",
          );
          if (refData.studentAccountId && inviterEmail !== canonicalEmail) {
            referredByStudentId = refData.studentAccountId;
          } else {
            referredByCode = "";
          }
        } else {
          referredByCode = "";
        }
      } catch (e) {
        referredByCode = "";
      }
    }

    try {
      const cred = await svuAuth.createUserWithEmailAndPassword(
        cleanEmail,
        data.password,
      );
      const uid = cred.user.uid;

      const newStudent = {
        id: uid,
        authUid: uid,
        fullName: String(data.fullName || "").trim(),
        studentId: cleanStudentId,
        phone: cleanPhone,
        email: cleanEmail,
        emailCanonical: canonicalEmail,
        emailVerified: Boolean(data.emailVerified),
        program: data.program,
        avatarType: "preset",
        avatarValue: "grad_navy",
        allowDeposit: false,
        depositPercent: 50,
        personalDiscountType: "fixed",
        personalDiscountValue: 0,
        personalDiscountNote: "",
        referralCode: generateStudentReferralCode(cleanStudentId),
        referredByCode: referredByCode,
        referredByStudentId: referredByStudentId,
        referralRewardGranted: false,
        walletBalance: 0,
        walletHistory: [],
        freeUrgentTokens: 0,
        completedCourses: {},
        electiveGroups: {},
        enrolledCourses: [],
        examReminders: [],
        sessionSchedules: [],
        projectTaskBoards: [],
        preferredTimezone: "auto",
        privacyMode: false,
        studyMinutesTotal: 0,
        partnerPrivacy: "platform",
        preferredTheme: "default",
        lastWheelSpinAt: "",
        status: "active",
        createdAt: new Date().toISOString(),
      };

      _lastLocalStudentsWrite = Date.now();
      await svuFirestore.collection("students").doc(uid).set(newStudent);
      await _syncStudentLoginIndex(newStudent);

      _currentStudentRecord = newStudent;
      _studentsCache = [newStudent];
      await SVU_CLOUD.bindAuthDataStreams(cred.user, true);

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
          progName +
          (referredByCode ? " • عبر كود دعوة: " + referredByCode : ""),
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
      console.error("Register Firebase Auth error:", err);
      return { ok: false, error: _translateFirebaseAuthError(err) };
    }
  },

  async _resolveStudentEmail(identifier) {
    const cleanId = String(identifier || "").trim();
    if (!cleanId) return null;

    if (cleanId.includes("@")) {
      const canonical = normalizeEmailForDuplicateCheck(cleanId);
      const indexed = await _lookupLoginIndexEmail("em", canonical);
      return indexed || cleanId.toLowerCase();
    }

    const bySid = await _lookupLoginIndexEmail("sid", cleanId);
    if (bySid) return bySid;

    const byPhone = await _lookupLoginIndexEmail("ph", cleanId);
    if (byPhone) return byPhone;

    return null;
  },

  async login(identifier, password) {
    if (!svuAuth || !svuFirestore) {
      return { ok: false, error: "خدمة المصادقة غير متصلة حالياً." };
    }

    const rawId = String(identifier || "").trim();
    const pass = String(password || "");
    if (!rawId || !pass) {
      return {
        ok: false,
        error: "يرجى إدخال بيانات الدخول وكلمة المرور.",
      };
    }

    const resolvedEmail = await this._resolveStudentEmail(rawId);
    if (!resolvedEmail) {
      return {
        ok: false,
        error:
          "الرقم الجامعي / الواتساب / البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      };
    }

    try {
      const cred = await svuAuth.signInWithEmailAndPassword(
        resolvedEmail,
        pass,
      );
      await SVU_CLOUD.bindAuthDataStreams(cred.user, true);

      const stu = this.getCurrentStudent();
      if (!stu) {
        await svuAuth.signOut();
        return {
          ok: false,
          error:
            "لم يتم العثور على ملف طالب مرتبط بهذا الحساب. يرجى التواصل مع الدعم.",
        };
      }
      if (stu.status === "suspended") {
        await svuAuth.signOut();
        return {
          ok: false,
          error:
            "تم تجميد هذا الحساب من قبل إدارة المنصة. يرجى التواصل معنا عبر واتساب.",
        };
      }

      return { ok: true, student: stu };
    } catch (err) {
      console.error("Student Firebase Auth login error:", err);
      return { ok: false, error: _translateFirebaseAuthError(err) };
    }
  },

  async sendPasswordResetLink(identifier) {
    if (!svuAuth) {
      return { ok: false, error: "خدمة المصادقة غير متصلة حالياً." };
    }
    const cleanId = String(identifier || "").trim();
    if (!cleanId) {
      return {
        ok: false,
        error: "يرجى إدخال البريد الإلكتروني أو الرقم الجامعي أو رقم الواتساب.",
      };
    }

    const email = await this._resolveStudentEmail(cleanId);
    if (!email) {
      return {
        ok: false,
        noEmail: true,
        error:
          "لم يتم العثور على بريد إلكتروني مرتبط بهذه البيانات. يمكنك التواصل مع الدعم عبر واتساب.",
      };
    }

    try {
      await svuAuth.sendPasswordResetEmail(email);
      return { ok: true, email: email };
    } catch (err) {
      return { ok: false, error: _translateFirebaseAuthError(err) };
    }
  },

  async logout() {
    _currentStudentRecord = null;
    if (svuAuth) {
      try {
        await svuAuth.signOut();
      } catch (e) {}
    }
    SVU_CLOUD.unbindProtectedStreams();
  },

  getCurrentStudent() {
    if (!svuAuth || !svuAuth.currentUser) return null;
    if (SVU_ADMIN_AUTH.getCurrentAdmin()) return null;

    const uid = svuAuth.currentUser.uid;
    const stu =
      (_currentStudentRecord && _currentStudentRecord.authUid === uid
        ? _currentStudentRecord
        : _studentsCache.find(function (s) {
            return s.authUid === uid || s.id === uid;
          })) || null;

    if (!stu || stu.status === "suspended") return null;
    return stu;
  },

  async patchStudentFields(accountId, fieldsObj) {
    const idx = _studentsCache.findIndex(function (s) {
      return s.id === accountId;
    });
    const current =
      idx !== -1
        ? _studentsCache[idx]
        : _currentStudentRecord && _currentStudentRecord.id === accountId
          ? _currentStudentRecord
          : null;
    if (!current) return { ok: false, error: "الحساب غير موجود." };

    const updates = Object.assign({}, fieldsObj, {
      updatedAt: new Date().toISOString(),
    });
    delete updates.password;

    try {
      _lastLocalStudentsWrite = Date.now();
      if (svuFirestore) {
        await svuFirestore
          .collection("students")
          .doc(accountId)
          .update(updates);
      }
      const merged = Object.assign({}, current, updates);
      if (idx !== -1) _studentsCache[idx] = merged;
      if (_currentStudentRecord && _currentStudentRecord.id === accountId) {
        _currentStudentRecord = merged;
      }
      window.dispatchEvent(
        new CustomEvent("svu:students-updated", { detail: { isLocal: true } }),
      );
      return { ok: true, student: merged };
    } catch (err) {
      console.error("Patch student fields error:", err);
      return { ok: false, error: "تعذر حفظ البيانات على السيرفر." };
    }
  },

  async updateStudentCompletedCourses(accountId, programKey, codesArr) {
    const stu = this.getStudentById(accountId);
    if (!stu || !programKey) return { ok: false };
    const targetProgram =
      stu.program && SVU_PROGRAMS[stu.program] ? stu.program : programKey;
    const existingMap =
      stu.completedCourses &&
      typeof stu.completedCourses === "object" &&
      !Array.isArray(stu.completedCourses)
        ? Object.assign({}, stu.completedCourses)
        : {};
    existingMap[targetProgram] = Array.from(
      new Set(
        (codesArr || [])
          .map(function (c) {
            return String(c || "")
              .trim()
              .toUpperCase();
          })
          .filter(Boolean),
      ),
    );
    return this.patchStudentFields(accountId, {
      completedCourses: existingMap,
    });
  },

  async updateStudentEnrolledCourses(accountId, codesArr) {
    const stu = this.getStudentById(accountId);
    if (!stu) return { ok: false };
    const cleanList = Array.from(
      new Set(
        (codesArr || [])
          .map(function (c) {
            return String(c || "")
              .trim()
              .toUpperCase();
          })
          .filter(Boolean),
      ),
    );
    return this.patchStudentFields(accountId, {
      enrolledCourses: cleanList,
    });
  },

  async updateStudentElectiveGroup(accountId, programKey, groupName) {
    const stu = this.getStudentById(accountId);
    if (!stu || !programKey) return { ok: false };
    const targetProgram =
      stu.program && SVU_PROGRAMS[stu.program] ? stu.program : programKey;
    const existingMap =
      stu.electiveGroups &&
      typeof stu.electiveGroups === "object" &&
      !Array.isArray(stu.electiveGroups)
        ? Object.assign({}, stu.electiveGroups)
        : {};
    existingMap[targetProgram] = String(groupName || "").trim();
    return this.patchStudentFields(accountId, {
      electiveGroups: existingMap,
    });
  },

  /* --- دوال حفظ أدوات الطالب v3.0 (الجدول + مقسّم المشاريع + التوقيت + الخصوصية) --- */
  async updateStudentSchedules(accountId, schedulesArr) {
    const clean = Array.isArray(schedulesArr) ? schedulesArr.slice(0, 60) : [];
    return this.patchStudentFields(accountId, { sessionSchedules: clean });
  },

  async updateStudentProjectBoards(accountId, boardsArr) {
    const clean = Array.isArray(boardsArr) ? boardsArr.slice(0, 20) : [];
    return this.patchStudentFields(accountId, { projectTaskBoards: clean });
  },

  async updateStudentTimezone(accountId, tzValue) {
    const cleanTz = String(tzValue || "auto").trim();
    return this.patchStudentFields(accountId, { preferredTimezone: cleanTz });
  },

  async updateStudentPrivacyMode(accountId, isPrivate) {
    return this.patchStudentFields(accountId, {
      privacyMode: Boolean(isPrivate),
    });
  },

  async addStudyMinutes(accountId, minutes) {
    const stu = this.getStudentById(accountId);
    if (!stu) return { ok: false };
    if (
      typeof SVU_V2_MANAGER !== "undefined" &&
      typeof SVU_V2_MANAGER.logStudySession === "function"
    ) {
      return SVU_V2_MANAGER.logStudySession(stu, minutes);
    }
    const nextTotal =
      Math.max(0, Number(stu.studyMinutesTotal || 0)) +
      Math.max(1, Math.round(Number(minutes || 0)));
    return this.patchStudentFields(accountId, { studyMinutesTotal: nextTotal });
  },

  async adjustStudentWallet(accountId, deltaAmount, reason, meta) {
    const stu = this.getStudentById(accountId);
    if (!stu) return { ok: false, error: "الحساب غير موجود." };

    const delta = Math.round(Number(deltaAmount || 0));
    if (delta === 0) return { ok: false, error: "المبلغ يجب أن يكون غير صفر." };

    const extra = meta || {};
    const existingHist = Array.isArray(stu.walletHistory)
      ? stu.walletHistory
      : [];

    if (delta < 0 && extra.orderId) {
      const alreadyDebited = existingHist.some(function (h) {
        return h && h.orderId === extra.orderId && Number(h.amount || 0) < 0;
      });
      if (alreadyDebited) {
        return { ok: true, student: stu, duplicateSkipped: true };
      }
    }

    const currentBal = Math.max(0, Number(stu.walletBalance || 0));
    const nextBal = Math.max(0, currentBal + delta);
    const actor = SVU_ADMIN_AUTH.getCurrentAdmin();

    const entry = {
      id: "WAL-" + Date.now().toString(36),
      type: extra.type || (delta > 0 ? "credit" : "debit"),
      amount: delta,
      balanceBefore: currentBal,
      balanceAfter: nextBal,
      reason: String(reason || (delta > 0 ? "إضافة رصيد" : "خصم رصيد")).trim(),
      orderId: extra.orderId || "",
      byName: extra.byName || (actor ? actor.name : "النظام التلقائي"),
      at: new Date().toISOString(),
    };

    const nextHistory = [entry].concat(existingHist.slice(0, 79));

    const res = await this.patchStudentFields(accountId, {
      walletBalance: nextBal,
      walletHistory: nextHistory,
    });

    if (res.ok && extra.notifyStudent !== false && actor) {
      SVU_NOTIFICATIONS.sendToStudents({
        targetType: "student",
        targetValue: accountId,
        category: "wallet",
        title: delta > 0 ? "تم إضافة رصيد إلى محفظتك" : "حركة خصم من محفظتك",
        message:
          entry.reason +
          " (" +
          (delta > 0 ? "+" : "") +
          formatPrice(delta) +
          ") • رصيدك الحالي: " +
          formatPrice(nextBal),
        url: "profile.html",
      });
    }

    return res;
  },

  async grantReferralRewardIfEligible(studentAccountId, order) {
    if (!SVU_FEATURES.isEnabled("referralProgram")) return false;
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return false;
    if (!studentAccountId || !order || order.status !== "done") return false;

    const fin = getOrderFinancials(order);
    if (!fin.isFullyPaid || fin.remainingAmount > 0) return false;

    const actualCashPaid = Math.max(
      0,
      fin.paidAmount - Math.max(0, Number(order.walletUsed || 0)),
    );
    const minReq = Number(SVU_CONFIG.referralMinOrderAmount || 0);
    if (actualCashPaid <= 0 || (minReq > 0 && actualCashPaid < minReq)) {
      return false;
    }

    const invited = this.getStudentById(studentAccountId);
    if (
      !invited ||
      !invited.referredByStudentId ||
      invited.referralRewardGranted ||
      _referralGrantLocks[invited.id]
    ) {
      return false;
    }

    const inviter = this.getStudentById(invited.referredByStudentId);
    if (
      !inviter ||
      inviter.id === invited.id ||
      inviter.status === "suspended"
    ) {
      return false;
    }

    const rewardVal = Number(SVU_CONFIG.referralRewardValue || 0);
    if (rewardVal <= 0) return false;

    _referralGrantLocks[invited.id] = true;
    try {
      let amountToGrant = rewardVal;
      if (SVU_CONFIG.referralRewardType === "percent") {
        amountToGrant = Math.round(
          (actualCashPaid * Math.min(100, rewardVal)) / 100,
        );
      }
      if (amountToGrant <= 0) return false;

      await this.patchStudentFields(invited.id, {
        referralRewardGranted: true,
        referralRewardOrderId: order.id || "",
        referralRewardGrantedAt: new Date().toISOString(),
      });

      if (SVU_CONFIG.referralRewardMode === "coupon") {
        await this.patchStudentFields(inviter.id, {
          personalDiscountType:
            SVU_CONFIG.referralRewardType === "percent" ? "percent" : "fixed",
          personalDiscountValue:
            Number(inviter.personalDiscountValue || 0) + rewardVal,
          personalDiscountNote: "مكافأة دعوة صديق (" + invited.fullName + ")",
        });
        SVU_NOTIFICATIONS.sendToStudents({
          targetType: "student",
          targetValue: inviter.id,
          category: "referral",
          title: "مبارك! حصلت على مكافأة دعوة صديق",
          message:
            "استلم صديقك " +
            invited.fullName +
            " أول طلب مكتمل له عبر كود دعوتك، وتم تفعيل حسم تلقائي لحسابك في طلبك القادم!",
          url: "profile.html",
        });
      } else {
        await this.adjustStudentWallet(
          inviter.id,
          amountToGrant,
          "مكافأة دعوة صديق (" +
            invited.fullName +
            " — بعد تسليم الطلب " +
            (order.id || "") +
            ")",
          {
            type: "referral",
            orderId: order.id || "",
            byName: "نظام الدعوات التلقائي",
          },
        );
      }

      SVU_NOTIFICATIONS.addAdminLog({
        category: "referral_reward",
        title: "صرف مكافأة دعوة للطالب " + inviter.fullName,
        message:
          "حصل الداعي " +
          inviter.fullName +
          " على مكافأة دعوة (" +
          formatPrice(amountToGrant) +
          ") بعد التسليم والسداد الكامل لأول طلب لصديقه " +
          invited.fullName +
          " (" +
          order.id +
          ")",
        studentAccountId: inviter.id,
        studentId: inviter.studentId,
        studentName: inviter.fullName,
        orderId: order.id || "",
      });

      return true;
    } finally {
      delete _referralGrantLocks[invited.id];
    }
  },

  async updateProfile(accountId, data) {
    const current = this.getStudentById(accountId);
    if (!current) return { ok: false, error: "الحساب غير موجود." };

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

    if (cleanPhone !== current.phone) {
      const phKey = _makeLoginIndexKey("ph", cleanPhone);
      if (svuFirestore && phKey) {
        try {
          const phDoc = await svuFirestore
            .collection("login_index")
            .doc(phKey)
            .get();
          if (
            phDoc.exists &&
            phDoc.data().studentAccountId &&
            phDoc.data().studentAccountId !== accountId
          ) {
            return {
              ok: false,
              error: "رقم الواتساب هذا مرتبط بحساب آخر مسبقاً.",
            };
          }
        } catch (e) {}
      }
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

    if (newPassword) {
      if (!currentPassword) {
        return { ok: false, error: "يرجى إدخال كلمة المرور الحالية أولاً." };
      }
      if (newPassword.length < 6) {
        return {
          ok: false,
          error:
            "يجب أن تتكون كلمة المرور الجديدة من 6 أحرف أو أرقام على الأقل.",
        };
      }
      if (!svuAuth || !svuAuth.currentUser) {
        return { ok: false, error: "يرجى إعادة تسجيل الدخول أولاً." };
      }
      try {
        const authCred = firebase.auth.EmailAuthProvider.credential(
          svuAuth.currentUser.email,
          currentPassword,
        );
        await svuAuth.currentUser.reauthenticateWithCredential(authCred);
        await svuAuth.currentUser.updatePassword(newPassword);
        changes.push({
          field: "كلمة المرور",
          from: "••••••",
          to: "تم التغيير عبر Firebase Auth",
        });
      } catch (authErr) {
        return { ok: false, error: _translateFirebaseAuthError(authErr) };
      }
    }

    const res = await this.patchStudentFields(accountId, updates);
    if (!res.ok) return res;

    if (cleanPhone !== current.phone) {
      await _syncStudentLoginIndex(res.student);
    }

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

    return res;
  },

  async updateStudentPrivileges(accountId, privData) {
    if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) {
      return { ok: false, error: "ليس لديك صلاحية تعديل امتيازات الطلاب." };
    }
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

    return this.patchStudentFields(accountId, {
      allowDeposit: allowDeposit,
      depositPercent: depositPercent,
      personalDiscountType: personalDiscountType,
      personalDiscountValue: personalDiscountValue,
      personalDiscountNote: personalDiscountNote,
    });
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

  async deleteStudent(accountId) {
    if (!SVU_ADMIN_AUTH.hasPermission("manageStudents")) {
      return { ok: false, error: "ليس لديك صلاحية حذف حسابات الطلاب." };
    }
    _lastLocalStudentsWrite = Date.now();
    if (svuFirestore) {
      try {
        await svuFirestore.collection("students").doc(accountId).delete();
        _studentsCache = _studentsCache.filter(function (s) {
          return s.id !== accountId;
        });
        return { ok: true };
      } catch (err) {
        console.error("Delete student blocked:", err);
        return {
          ok: false,
          error:
            "حذف حسابات الطلاب مقفول أمنياً في قواعد Firestore — استخدم «تجميد الحساب» بدلاً من الحذف.",
        };
      }
    }
    return { ok: false, error: "لا يوجد اتصال بقاعدة البيانات." };
  },
};

/* === نهاية الجزء 3 من 4 لملف data.js === */
/* =========================================================
   الجزء 4 من 4: إدارة الطلبات المحصّنة (SVU_DB + الطلبات اليدوية)
   + محرك v2.0 + محرك v3.0 الشامل (بصمة الإشعار، الصيانة المتعددة، القاموس،
   عروض الأسعار، آلة الزمن والتراجع، التحليلات، الربح الصافي، ومنظّف التخزين)
   + الترحيل + النسخ الاحتياطي + حاسبة السعر + أدوات الواجهة
   ========================================================= */

function _generateGuestToken() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out + Date.now().toString(36).slice(-3).toUpperCase();
}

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

  async syncGuestTrackFromOrder(order) {
    if (!svuFirestore || !order || !order.guestToken) return;
    const fin = getOrderFinancials(order);
    const srvName =
      order.customServiceTitle ||
      (SVU_SERVICES[order.service]
        ? SVU_SERVICES[order.service].name
        : order.service || "خدمة أكاديمية");
    const progName = SVU_PROGRAMS[order.program]
      ? SVU_PROGRAMS[order.program].name
      : order.program || "";
    const firstName =
      String(order.studentName || "طالب")
        .trim()
        .split(/\s+/)[0] || "طالب";

    const payload = {
      token: order.guestToken,
      orderId: order.id,
      studentFirstName: firstName,
      programName: progName,
      serviceName: srvName,
      courseCode: order.courseCode || "",
      deadline: order.deadline || "",
      status: order.status || "pending",
      progressPercent: Number(order.progressPercent || 0),
      progressNote: order.progressNote || "",
      price: fin.totalPrice,
      paidAmount: fin.paidAmount,
      remainingAmount: fin.remainingAmount,
      isDownloadLocked: fin.isDownloadLocked,
      solutionFileName: fin.isDownloadLocked
        ? ""
        : order.solutionFileName || "",
      solutionLink: fin.isDownloadLocked ? "" : order.solutionLink || "",
      brandName: SVU_CONFIG.brandName || "المرشد الأكاديمي A+",
      whatsappNumber: SVU_CONFIG.whatsappNumber || "",
      updatedAt: new Date().toISOString(),
    };
    if (order.rating) {
      payload.rating = Number(order.rating);
      payload.ratingComment = order.ratingComment || "";
      payload.ratedAt = order.ratedAt || "";
    }
    try {
      await svuFirestore
        .collection("guest_tracks")
        .doc(order.guestToken)
        .set(payload, { merge: true });
    } catch (err) {
      console.warn("Guest track sync skipped:", err && err.code);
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
    const walletUsed = Math.max(0, Number(orderData.walletUsed || 0));
    const rawPaid = Math.max(0, Number(orderData.paidAmount || 0));
    const initialPaid = Math.min(totalPrice, Math.max(rawPaid, walletUsed));

    const currentUid =
      (svuAuth && svuAuth.currentUser && svuAuth.currentUser.uid) || "";
    const resolvedStudentAuthUid = orderData.isManualOrder
      ? orderData.studentAuthUid || ""
      : orderData.studentAuthUid ||
        (SVU_AUTH.getCurrentStudent() &&
          SVU_AUTH.getCurrentStudent().authUid) ||
        (orderData.studentAccountId &&
        SVU_AUTH.getStudentById(orderData.studentAccountId)
          ? SVU_AUTH.getStudentById(orderData.studentAccountId).authUid || ""
          : "") ||
        (!SVU_ADMIN_AUTH.getCurrentAdmin() ? currentUid : "");

    const newOrder = Object.assign(
      {
        id: newId,
        studentAuthUid: resolvedStudentAuthUid,
        isManualOrder: false,
        guestToken: "",
        customServiceTitle: "",
        receiptHash: "",
        qualityChecks: [],
        quoteId: "",
        netProfitSnapshot: null,
        paymentPlan: isDeposit ? "deposit" : "full",
        depositPercent: depPct,
        depositExpected: depExpected,
        paidAmount: initialPaid,
        paymentStatus:
          initialPaid >= totalPrice && totalPrice > 0
            ? "paid"
            : initialPaid > 0
              ? "partial"
              : "unpaid",
        walletUsed: walletUsed,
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
        loyaltyDiscountApplied: 0,
        bundleId: "",
        bundleTitle: "",
        isGroupOrder: false,
        groupOrderId: "",
        groupCode: "",
        groupMemberIds: [],
        groupMemberUids: [],
        groupMembersSummary: [],
        briefDetails: [],
        progressPercent: 0,
        progressNote: "",
        teaserImage: "",
        teaserNote: "",
        chatEnabled: true,
        chatMessages: [],
        reviewPublicConsent: true,
        reviewApproved: !SVU_CONFIG.reviewsRequireAdminApproval,
        exchangeRateAtOrder: SVU_CONFIG.exchangeRateEnabled
          ? Number(SVU_CONFIG.usdToSypRate || 0)
          : 0,
        internalNotes: [],
      },
      orderData,
      {
        id: newId,
        studentAuthUid: resolvedStudentAuthUid,
        price: totalPrice,
        paidAmount: initialPaid,
        status: orderData.status || "pending",
        solutionFileName: orderData.solutionFileName || "",
        solutionLink: orderData.solutionLink || "",
        assignedAdminId: orderData.assignedAdminId || "",
        assignedAdminName: orderData.assignedAdminName || "",
        history: [
          {
            action: orderData.isManualOrder
              ? "تم إدراج طلب يدوي / واتساب من لوحة التحكم"
              : orderData.isGroupOrder
                ? "تم اعتماد طلب شلّة جماعي (" + (orderData.groupCode || "") + ")"
                : isDeposit
                  ? "تم إنشاء الطلب بنظام الدفع الجزئي (عربون " + depPct + "%)"
                  : "تم إنشاء الطلب من قبل الطالب",
            byName: orderData.isManualOrder
              ? (SVU_ADMIN_AUTH.getCurrentAdmin() &&
                  SVU_ADMIN_AUTH.getCurrentAdmin().name) ||
                "الإدارة"
              : orderData.studentName || "طالب",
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

    if (newOrder.guestToken) {
      await this.syncGuestTrackFromOrder(newOrder);
    }

    if (walletUsed > 0 && newOrder.studentAccountId) {
      await SVU_AUTH.adjustStudentWallet(
        newOrder.studentAccountId,
        -walletUsed,
        "استخدام رصيد المحفظة في الطلب " + newOrder.id,
        { type: "order_pay", orderId: newOrder.id, notifyStudent: false },
      );
    }

    const srvName =
      newOrder.customServiceTitle ||
      (SVU_SERVICES[newOrder.service]
        ? SVU_SERVICES[newOrder.service].name
        : newOrder.service);
    const extraChanges = [];
    if (newOrder.couponCode) {
      extraChanges.push({
        field: "كود حسم مستخدم",
        from: newOrder.couponCode,
        to: "-" + formatPrice(newOrder.couponDiscount || 0),
      });
    }
    if (walletUsed > 0) {
      extraChanges.push({
        field: "دفع من المحفظة",
        from: "—",
        to: formatPrice(walletUsed),
      });
    }

    SVU_NOTIFICATIONS.addAdminLog({
      category: newOrder.isManualOrder ? "manual_order" : "order_created",
      title:
        (newOrder.isManualOrder
          ? "طلب يدوي "
          : newOrder.isGroupOrder
            ? "طلب شلّة "
            : "طلب جديد ") +
        newOrder.id +
        " — " +
        newOrder.studentName,
      message:
        srvName +
        " (" +
        (newOrder.courseCode || "-") +
        ") • التكلفة: " +
        formatPrice(newOrder.price) +
        (isDeposit ? " • نظام عربون " + depPct + "%" : ""),
      changes: extraChanges,
      studentAccountId: newOrder.studentAccountId || "",
      studentId: newOrder.studentId || "",
      studentName: newOrder.studentName || "",
      orderId: newOrder.id,
    });

    return newOrder;
  },

  /* --- إنشاء طلب يدوي لطلاب خارج التطبيق (واتساب / شخصي) مع رابط متابعة وتقييم --- */
  async createManualOrder(data) {
    const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
    if (!admin) {
      return { ok: false, error: "يجب تسجيل الدخول كمشرف أو مالك أولاً." };
    }
    const studentName = String(data.studentName || "").trim();
    const phone = String(data.phone || "").trim();
    const courseCode = String(data.courseCode || "").trim();
    const price = Math.max(0, Number(data.price || 0));

    if (!studentName || !courseCode) {
      return {
        ok: false,
        error: "يرجى إدخال اسم الطالب واسم أو رمز المادة على الأقل.",
      };
    }

    const token = _generateGuestToken();
    const paidAmount = Math.min(price, Math.max(0, Number(data.paidAmount || 0)));
    const isDeposit = paidAmount > 0 && paidAmount < price;
    const depPct =
      isDeposit && price > 0 ? Math.round((paidAmount / price) * 100) : 100;

    let assignedId = String(data.assignedAdminId || "").trim();
    let assignedName = "";
    if (assignedId) {
      const foundAdm = SVU_ADMIN_AUTH.getAdmins().find(function (a) {
        return a.id === assignedId;
      });
      assignedName = foundAdm ? foundAdm.name : "";
    }

    const initialStatus =
      data.status ||
      (paidAmount > 0 ? "paid" : "pending");

    const created = await this.createOrder({
      isManualOrder: true,
      guestToken: token,
      studentAccountId: "",
      studentAuthUid: "",
      studentName: studentName,
      studentId: String(data.studentId || "خارج التطبيق").trim(),
      phone: phone,
      email: "",
      program: data.program || "other",
      service: data.service || "assignment",
      customServiceTitle: String(data.customServiceTitle || "").trim(),
      courseCode: courseCode,
      details: String(data.details || "").trim(),
      deadline: data.deadline || "",
      paymentMethod: data.paymentMethod || "chamcash",
      paymentRef: String(data.paymentRef || "دفع شخصي / واتساب").trim(),
      receiptImage: data.receiptImage || "",
      receiptHash: data.receiptHash || "",
      taskFileName: "تم الاستلام عبر واتساب / مباشر",
      price: price,
      paidAmount: paidAmount,
      paymentPlan: isDeposit ? "deposit" : "full",
      depositPercent: depPct,
      status: initialStatus,
      assignedAdminId: assignedId,
      assignedAdminName: assignedName,
      policyAgreed: true,
    });

    const baseUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, "");
    const trackUrl = baseUrl + "track.html?t=" + encodeURIComponent(token);

    if (typeof SVU_V3_MANAGER !== "undefined") {
      SVU_V3_MANAGER.logAuditAction({
        action: "إضافة طلب يدوي " + created.id + " (" + studentName + ")",
        collection: "orders",
        docId: created.id,
        beforeData: null,
        afterData: {
          price: created.price,
          status: created.status,
          assignedAdminName: assignedName,
        },
      }).catch(function () {});
    }

    return { ok: true, order: created, trackUrl: trackUrl, token: token };
  },

  getOrdersByStudent(student) {
    if (!student) return [];
    const cleanStuId = String(student.studentId || "")
      .trim()
      .toLowerCase();
    const stuUid = student.authUid || student.id || "";
    return this.getOrders().filter(function (o) {
      const isDirect =
        o.studentAccountId === student.id ||
        (stuUid && o.studentAuthUid === stuUid) ||
        String(o.studentId || "")
          .trim()
          .toLowerCase() === cleanStuId;
      const isGroupMember =
        (Array.isArray(o.groupMemberIds) &&
          o.groupMemberIds.includes(student.id)) ||
        (stuUid &&
          Array.isArray(o.groupMemberUids) &&
          o.groupMemberUids.includes(stuUid));
      return isDirect || isGroupMember;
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

  canStudentEditOrder(order) {
    if (!order) return false;
    return order.status === "pending" && Number(order.paidAmount || 0) === 0;
  },

  editOrderByStudent(orderId, patch, student) {
    const order = this.getOrderById(orderId);
    if (!order) return { ok: false, error: "الطلب غير موجود." };
    if (!this.canStudentEditOrder(order)) {
      return {
        ok: false,
        error:
          "لا يمكن تعديل تفاصيل الطلب بعد تأكيد الدفع أو بدء الإنجاز — يمكنك إرسال استفسار للمشرف.",
      };
    }

    const allowed = {};
    if (typeof patch.courseCode === "string" && patch.courseCode.trim()) {
      allowed.courseCode = patch.courseCode.trim();
    }
    if (typeof patch.deadline === "string" && patch.deadline.trim()) {
      allowed.deadline = patch.deadline.trim();
    }
    if (typeof patch.notes === "string") {
      allowed.notes = patch.notes.trim();
    }
    if (typeof patch.details === "string") {
      allowed.details = patch.details.trim();
    }
    if (Array.isArray(patch.briefDetails)) {
      allowed.briefDetails = patch.briefDetails;
    }

    const updated = this.updateOrder(
      orderId,
      allowed,
      "قام الطالب بتعديل تفاصيل الطلب قبل بدء الإنجاز",
      {
        name: (student ? student.fullName : order.studentName) + " (الطالب)",
        username: student ? student.studentId : order.studentId,
      },
    );

    SVU_NOTIFICATIONS.addAdminLog({
      category: "order_edited",
      title: "تعديل تفاصيل الطلب " + orderId,
      message:
        "قام الطالب " +
        order.studentName +
        " بتعديل تفاصيل طلبه وهو قيد المراجعة.",
      studentAccountId: order.studentAccountId || "",
      studentId: order.studentId || "",
      studentName: order.studentName || "",
      orderId: orderId,
    });

    return { ok: true, order: updated };
  },

  addOrderChatMessage(orderId, text, senderType, customSender) {
    const clean = String(text || "").trim();
    if (!clean) return { ok: false, error: "يرجى كتابة الرسالة أولاً." };

    const order = this.getOrderById(orderId);
    if (!order) return { ok: false, error: "الطلب غير موجود." };

    if (!SVU_FEATURES.isEnabled("orderChat")) {
      return {
        ok: false,
        error: "المحادثة الداخلية متوقفة حالياً من الإدارة.",
      };
    }

    if (senderType === "student") {
      if (order.status === "done" || order.status === "cancelled") {
        return {
          ok: false,
          error: "تم إغلاق محادثة هذا الطلب تلقائياً بعد انتهاء الخدمة.",
        };
      }
      if (order.chatEnabled === false) {
        return {
          ok: false,
          error: "المحادثة لهذا الطلب موقوفة مؤقتاً من قبل المشرف.",
        };
      }
    }

    const admin =
      senderType === "admin" ? SVU_ADMIN_AUTH.getCurrentAdmin() : null;
    const senderName =
      senderType === "admin"
        ? admin
          ? admin.name
          : "المشرف"
        : customSender && customSender.fullName
          ? customSender.fullName
          : order.studentName || "الطالب";

    const msgObj = {
      id: "MSG-" + Date.now().toString(36),
      senderType: senderType === "admin" ? "admin" : "student",
      senderId:
        senderType === "admin"
          ? admin
            ? admin.id
            : ""
          : customSender
            ? customSender.id
            : order.studentAccountId || "",
      senderName: senderName,
      text: clean.slice(0, 800),
      at: new Date().toISOString(),
    };

    const existing = Array.isArray(order.chatMessages)
      ? order.chatMessages.slice(-79)
      : [];
    const nextList = existing.concat([msgObj]);

    this.updateOrder(orderId, { chatMessages: nextList });

    if (senderType === "student") {
      SVU_NOTIFICATIONS.addAdminLog({
        category: "order_chat",
        title: "رسالة / استفسار على الطلب " + orderId,
        message: senderName + ": " + clean.slice(0, 120),
        studentAccountId: order.studentAccountId || "",
        studentId: order.studentId || "",
        studentName: order.studentName || "",
        orderId: orderId,
      });
    } else if (order.studentAccountId) {
      SVU_NOTIFICATIONS.sendToStudents({
        targetType: "student",
        targetValue: order.studentAccountId,
        category: "order_chat",
        title: "رد جديد من المشرف على طلبك " + orderId,
        message: senderName + ": " + clean.slice(0, 120),
        orderId: orderId,
        url: "student-dashboard.html",
      });
    }

    return { ok: true, message: msgObj };
  },

  toggleOrderChat(orderId, enabled) {
    return this.updateOrder(
      orderId,
      { chatEnabled: Boolean(enabled) },
      enabled
        ? "تفعيل المحادثة الداخلية للطلب"
        : "إيقاف المحادثة الداخلية للطلب",
    );
  },

  updateOrderProgress(orderId, percent, note) {
    const pct = Math.min(100, Math.max(0, Math.round(Number(percent || 0))));
    const cleanNote = String(note || "").trim();
    const order = this.getOrderById(orderId);
    if (!order) return null;

    const updated = this.updateOrder(
      orderId,
      { progressPercent: pct, progressNote: cleanNote },
      "تحديث نسبة الإنجاز إلى " +
        pct +
        "%" +
        (cleanNote ? " — " + cleanNote : ""),
    );

    if (order.studentAccountId) {
      SVU_NOTIFICATIONS.sendToStudents({
        targetType: "student",
        targetValue: order.studentAccountId,
        category: "order_status",
        title: "تقدّم العمل على طلبك " + orderId + " (" + pct + "%)",
        message:
          cleanNote ||
          "وصل إنجاز طلبك (" + (order.courseCode || "") + ") إلى " + pct + "%.",
        orderId: orderId,
        url: "student-dashboard.html",
      });
    }
    return updated;
  },

  setDepositTeaser(orderId, teaserImage, teaserNote) {
    return this.updateOrder(
      orderId,
      {
        teaserImage: teaserImage || "",
        teaserNote: String(teaserNote || "").trim(),
      },
      "إرفاق معاينة مموّهة للحل قبل سداد المتبقي",
    );
  },

  getPublicReviews() {
    if (!SVU_FEATURES.isEnabled("autoReviews")) return [];
    const minStars = Number(SVU_CONFIG.reviewsMinStars || 4);
    const needApproval = Boolean(SVU_CONFIG.reviewsRequireAdminApproval);
    const maxCount = Math.max(1, Number(SVU_CONFIG.reviewsMaxCount || 8));

    return this.getOrders()
      .filter(function (o) {
        if (!o || !o.rating || Number(o.rating) < minStars) return false;
        if (o.reviewPublicConsent === false) return false;
        if (needApproval && o.reviewApproved !== true) return false;
        return Boolean(String(o.ratingComment || "").trim());
      })
      .slice(0, maxCount)
      .map(function (o) {
        const srvName =
          o.customServiceTitle ||
          (SVU_SERVICES[o.service]
            ? SVU_SERVICES[o.service].name
            : o.service || "خدمة أكاديمية");
        const progName = SVU_PROGRAMS[o.program]
          ? SVU_PROGRAMS[o.program].name
          : "";
        return {
          orderId: o.id,
          displayName: formatReviewerDisplayName(o.studentName, o.program),
          programName: progName,
          serviceName: srvName,
          rating: Number(o.rating),
          comment: String(o.ratingComment || "").trim(),
          createdAt: o.ratedAt || o.createdAt,
        };
      });
  },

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

    if (finalUpdates.status === "done") {
      finalUpdates.chatEnabled = false;
      finalUpdates.progressPercent = 100;
    } else if (finalUpdates.status === "cancelled") {
      finalUpdates.chatEnabled = false;
    }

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
            "تعذر حفظ التعديل على السيرفر. تأكد من الصلاحيات وحجم الملف والإنترنت.",
            "danger",
          );
        });
    }

    if (oldOrder) {
      const mergedAfter = Object.assign({}, oldOrder, finalUpdates);
      const finAfter = getOrderFinancials(mergedAfter);

      // مزامنة تلقائية لصفحة متابعة الضيف إذا كان الطلب يدوياً
      if (mergedAfter.guestToken) {
        this.syncGuestTrackFromOrder(mergedAfter).catch(function () {});
      }

      // تسجيل تلقائي في آلة الزمن (Audit Trail) للتعديلات الإدارية الحساسة (السعر، المدفوع، الحالة، الإسناد)
      if (!customActor && SVU_ADMIN_AUTH.getCurrentAdmin() && typeof SVU_V3_MANAGER !== "undefined") {
        const sensitiveKeys = ["price", "paidAmount", "status", "assignedAdminId", "unlockDownloadOverride"];
        const touched = sensitiveKeys.filter(function (k) {
          return typeof finalUpdates[k] !== "undefined" && finalUpdates[k] !== oldOrder[k];
        });
        if (touched.length > 0 && !updates._skipAudit) {
          const beforeSnap = {};
          const afterSnap = {};
          touched.forEach(function (k) {
            beforeSnap[k] = typeof oldOrder[k] === "undefined" ? null : oldOrder[k];
            afterSnap[k] = finalUpdates[k];
          });
          if (touched.includes("assignedAdminId")) {
            beforeSnap.assignedAdminName = oldOrder.assignedAdminName || "";
            afterSnap.assignedAdminName = finalUpdates.assignedAdminName || "";
          }
          SVU_V3_MANAGER.logAuditAction({
            action: historyAction || "تعديل بيانات الطلب " + orderId,
            collection: "orders",
            docId: orderId,
            beforeData: beforeSnap,
            afterData: afterSnap,
          }).catch(function () {});
        }
      }

      if (
        mergedAfter.status === "done" &&
        finAfter.isFullyPaid &&
        finAfter.remainingAmount === 0 &&
        oldOrder.studentAccountId
      ) {
        SVU_AUTH.grantReferralRewardIfEligible(
          oldOrder.studentAccountId,
          mergedAfter,
        ).catch(function () {});
      }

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

      if (
        finalUpdates.status &&
        finalUpdates.status !== oldOrder.status &&
        !customActor
      ) {
        const stInfo = SVU_STATUSES[finalUpdates.status];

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

        const targets = [];
        if (oldOrder.studentAccountId) targets.push(oldOrder.studentAccountId);
        if (Array.isArray(oldOrder.groupMemberIds)) {
          oldOrder.groupMemberIds.forEach(function (mid) {
            if (mid && !targets.includes(mid)) targets.push(mid);
          });
        }

        targets.forEach(function (targetStuId) {
          SVU_NOTIFICATIONS.sendToStudents({
            targetType: "student",
            targetValue: targetStuId,
            category: "order_status",
            title: "تحديث طلبك " + orderId,
            message: stuMsg,
            orderId: orderId,
            url: "student-dashboard.html",
          });
        });
      }
    }

    return index !== -1 ? _ordersCache[index] : null;
  },

  async deleteOrder(orderId) {
    _lastLocalOrdersWrite = Date.now();
    if (!svuFirestore) {
      return { ok: false, error: "قاعدة البيانات غير متصلة حالياً." };
    }
    try {
      await svuFirestore.collection("orders").doc(orderId).delete();
      delete _prevOrdersStatusMap[orderId];
      _ordersCache = _ordersCache.filter(function (o) {
        return o.id !== orderId;
      });
      return { ok: true };
    } catch (err) {
      console.error("Delete order blocked:", err);
      return {
        ok: false,
        error:
          "حذف الطلبات ممنوع أمنياً من قواعد Firestore لحماية السجلات المالية.",
      };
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
      return {
        ok: false,
        error:
          "تم منع حذف الطلبات من قواعد Firestore المحصّنة. يمكنك الحذف يدوياً من لوحة Firebase Console عند الضرورة.",
      };
    }
  },
};

/* =========================================================
   محرك بيانات وميزات v2.0 الشامل (SVU_V2_MANAGER)
   ========================================================= */
const SVU_V2_MANAGER = {
  getContent() {
    return _v2ContentCache;
  },

  async saveContent(patch) {
    _v2ContentCache = Object.assign({}, _v2ContentCache, patch, {
      updatedAt: new Date().toISOString(),
    });
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("v2_content")
        .set(_v2ContentCache);
    }
    window.dispatchEvent(new CustomEvent("svu:v2-content-updated"));
    return _v2ContentCache;
  },

  getExamsData() {
    return _v2ExamsCache;
  },

  async saveExamsData(nextData) {
    _v2ExamsCache = {
      settings: Object.assign(
        {},
        _v2ExamsCache.settings,
        nextData.settings || {},
      ),
      exams: Array.isArray(nextData.exams)
        ? nextData.exams
        : _v2ExamsCache.exams,
      updatedAt: new Date().toISOString(),
    };
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("v2_exams")
        .set(_v2ExamsCache);
    }
    window.dispatchEvent(new CustomEvent("svu:v2-exams-updated"));
    return _v2ExamsCache;
  },

  getPortfolio() {
    return _v2PortfolioCache;
  },

  async savePortfolio(items) {
    const clean = Array.isArray(items) ? items.slice(0, 75) : [];
    _v2PortfolioCache = clean;
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("v2_portfolio")
        .set({
          items: clean,
          updatedAt: new Date().toISOString(),
        });
    }
    window.dispatchEvent(new CustomEvent("svu:v2-portfolio-updated"));
    return clean;
  },

  getCommunity() {
    return _v2CommunityCache;
  },

  async saveCommunity(patch) {
    _v2CommunityCache = Object.assign({}, _v2CommunityCache, patch, {
      updatedAt: new Date().toISOString(),
    });
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("v2_community")
        .set(_v2CommunityCache);
    }
    window.dispatchEvent(new CustomEvent("svu:v2-community-updated"));
    return _v2CommunityCache;
  },

  getActivePartnerPosts(programFilter) {
    const expiryDays = Math.max(
      1,
      Number(SVU_CONFIG.partnerPostExpiryDays || 14),
    );
    const cutoff = Date.now() - expiryDays * 24 * 60 * 60 * 1000;
    return (_v2CommunityCache.partnerPosts || []).filter(function (p) {
      if (!p || p.status === "closed") return false;
      const ts = new Date(p.createdAt || 0).getTime();
      if (ts && ts < cutoff) return false;
      if (programFilter && p.program !== programFilter) return false;
      return true;
    });
  },

  async createPartnerPost(data, student) {
    if (!student) return { ok: false, error: "يرجى تسجيل الدخول أولاً." };
    const courseCode = String(data.courseCode || "").trim();
    const courseName = String(data.courseName || courseCode).trim();
    if (!courseCode) return { ok: false, error: "يرجى اختيار المادة." };

    const privacyMode = ["platform", "email", "phone"].includes(
      data.privacyMode,
    )
      ? data.privacyMode
      : student.partnerPrivacy || "platform";

    const post = {
      id: "PRT-" + Date.now().toString(36),
      studentAccountId: student.id,
      studentId: student.studentId,
      studentName: student.fullName,
      avatarType: student.avatarType || "preset",
      avatarValue: student.avatarValue || "grad_navy",
      program: student.program,
      courseCode: courseCode,
      courseName: courseName,
      workType: String(data.workType || "وظيفة جماعية"),
      neededCount: Math.max(1, Math.min(6, Number(data.neededCount || 1))),
      note: String(data.note || "")
        .trim()
        .slice(0, 300),
      privacyMode: privacyMode,
      contactEmail: privacyMode === "email" ? student.email || "" : "",
      contactPhone: privacyMode === "phone" ? student.phone || "" : "",
      requests: [],
      status: "open",
      createdAt: new Date().toISOString(),
    };

    const nextPosts = [post]
      .concat(_v2CommunityCache.partnerPosts || [])
      .slice(0, 120);
    await this.saveCommunity({ partnerPosts: nextPosts });

    if (SVU_CONFIG.partnerNotifySameCourseAll) {
      const progName = SVU_PROGRAMS[student.program]
        ? SVU_PROGRAMS[student.program].name
        : student.program;
      SVU_NOTIFICATIONS.sendToStudents({
        targetType: "program",
        targetValue: student.program,
        excludeStudentId: student.id,
        category: "partner_match",
        title: "مطلوب شريك لمادة " + courseName + " (" + courseCode + ")",
        message:
          "زميل لك في " +
          progName +
          " يبحث عن شريك (" +
          post.workType +
          ") لمادة " +
          courseName +
          " — ادخل إلى ساحة «دوّر على شريك» للتواصل!",
        url: "student-dashboard.html",
        createdBy: "ساحة الشركاء التلقائية",
      });
    }

    return { ok: true, post: post };
  },

  async sendPartnerRequest(postId, message, student) {
    if (!student) return { ok: false, error: "يرجى تسجيل الدخول أولاً." };
    const list = JSON.parse(
      JSON.stringify(_v2CommunityCache.partnerPosts || []),
    );
    const idx = list.findIndex(function (p) {
      return p.id === postId;
    });
    if (idx === -1) return { ok: false, error: "الإعلان غير موجود." };
    if (list[idx].studentAccountId === student.id) {
      return { ok: false, error: "لا يمكنك إرسال طلب شراكة لإعلانك الخاص." };
    }

    const reqs = Array.isArray(list[idx].requests) ? list[idx].requests : [];
    if (
      reqs.some(function (r) {
        return r.fromStudentAccountId === student.id;
      })
    ) {
      return { ok: false, error: "لقد أرسلت طلب شراكة لهذا الإعلان مسبقاً." };
    }

    reqs.push({
      id: "PREQ-" + Date.now().toString(36),
      fromStudentAccountId: student.id,
      fromStudentName: student.fullName,
      fromProgram: student.program,
      contactHint:
        student.partnerPrivacy === "phone"
          ? "واتساب: " + (student.phone || "")
          : student.partnerPrivacy === "email"
            ? "بريد: " + (student.email || "")
            : "تواصل عبر المنصة",
      message: String(message || "أرغب بالانضمام كشريك في هذه المادة")
        .trim()
        .slice(0, 250),
      status: "pending",
      createdAt: new Date().toISOString(),
    });
    list[idx].requests = reqs;
    await this.saveCommunity({ partnerPosts: list });

    SVU_NOTIFICATIONS.sendToStudents({
      targetType: "student",
      targetValue: list[idx].studentAccountId,
      category: "partner_match",
      title: "طلب شراكة جديد لمادة " + list[idx].courseCode,
      message:
        "أرسل لك الطالب " +
        student.fullName +
        " طلب شراكة على إعلانك لمادة " +
        list[idx].courseName +
        ".",
      url: "student-dashboard.html",
      createdBy: "ساحة الشركاء",
    });

    return { ok: true };
  },

  async deletePartnerPost(postId) {
    const nextPosts = (_v2CommunityCache.partnerPosts || []).filter(
      function (p) {
        return p.id !== postId;
      },
    );
    await this.saveCommunity({ partnerPosts: nextPosts });
    return { ok: true };
  },

  getGroupOrderDiscount(membersCount) {
    const count = Math.max(1, Number(membersCount || 1));
    const tiers = (SVU_CONFIG.groupOrderTiers || [])
      .slice()
      .sort(function (a, b) {
        return Number(b.members || 0) - Number(a.members || 0);
      });
    for (let i = 0; i < tiers.length; i++) {
      if (count >= Number(tiers[i].members || 0)) {
        return Number(tiers[i].discountPercent || 0);
      }
    }
    return 0;
  },

  async createGroupOrder(data, creatorStudent) {
    if (!creatorStudent)
      return { ok: false, error: "يرجى تسجيل الدخول أولاً." };
    const allowedGroupServices = Array.isArray(
      SVU_CONFIG.groupOrderAllowedServices,
    )
      ? SVU_CONFIG.groupOrderAllowedServices
      : [];
    if (!allowedGroupServices.includes(data.service)) {
      return {
        ok: false,
        error: "هذه الخدمة غير مفعّلة ضمن نظام طلب الشلّة حالياً.",
      };
    }
    const targetMembers = Math.max(
      2,
      Math.min(10, Number(data.targetMembers || 2)),
    );
    const calc = calculateOrderPrice(
      creatorStudent.program,
      data.service,
      data.deadline,
      { student: creatorStudent },
    );
    const discountPct = this.getGroupOrderDiscount(targetMembers);
    const baseTotal = calc.finalPrice;
    const discountedTotal = Math.max(
      0,
      Math.round(baseTotal * (1 - discountPct / 100)),
    );
    const perMemberPrice = Math.ceil(discountedTotal / targetMembers);
    const expiryHrs = Math.max(
      1,
      Number(SVU_CONFIG.groupOrderExpiryHours || 48),
    );
    const expiresAt = new Date(
      Date.now() + expiryHrs * 3600 * 1000,
    ).toISOString();
    const code = "GRP-" + Math.floor(1000 + Math.random() * 9000);
    const singlePayer = Boolean(
      data.singlePayer && SVU_CONFIG.groupOrderAllowSinglePayer,
    );

    const groupObj = {
      id: "GORD-" + Date.now().toString(36),
      code: code,
      title: String(
        data.title || "طلب شلّة — " + (data.courseCode || ""),
      ).trim(),
      creatorAccountId: creatorStudent.id,
      creatorAuthUid: creatorStudent.authUid || creatorStudent.id,
      creatorName: creatorStudent.fullName,
      creatorStudentId: creatorStudent.studentId,
      program: creatorStudent.program,
      service: data.service,
      courseCode: String(data.courseCode || "").trim(),
      deadline: data.deadline || "",
      notes: String(data.notes || "").trim(),
      targetMembers: targetMembers,
      discountPercent: discountPct,
      totalPrice: discountedTotal,
      perMemberPrice: perMemberPrice,
      singlePayer: singlePayer,
      members: [
        {
          studentAccountId: creatorStudent.id,
          authUid: creatorStudent.authUid || creatorStudent.id,
          studentId: creatorStudent.studentId,
          studentName: creatorStudent.fullName,
          paymentMethod: data.paymentMethod || "chamcash",
          paymentRef: String(data.paymentRef || "").trim(),
          receiptImage: data.receiptImage || "",
          paidStatus: data.paymentRef ? "submitted" : "unpaid",
          amountPaid: 0,
          expectedAmount: singlePayer ? discountedTotal : perMemberPrice,
          joinedAt: new Date().toISOString(),
        },
      ],
      linkedOrderId: "",
      status: "collecting",
      expiresAt: expiresAt,
      createdAt: new Date().toISOString(),
    };

    const nextGroups = [groupObj]
      .concat(_v2CommunityCache.groupOrders || [])
      .slice(0, 80);
    await this.saveCommunity({ groupOrders: nextGroups });

    SVU_NOTIFICATIONS.addAdminLog({
      category: "group_order",
      title: "غرفة طلب شلّة جديدة " + code + " (" + targetMembers + " طلاب)",
      message:
        "أنشأ الطالب " +
        creatorStudent.fullName +
        " طلب شلّة لمادة " +
        groupObj.courseCode +
        " • الإجمالي بعد خصم " +
        discountPct +
        "%: " +
        formatPrice(discountedTotal),
      studentAccountId: creatorStudent.id,
      studentId: creatorStudent.studentId,
      studentName: creatorStudent.fullName,
    });

    return { ok: true, group: groupObj };
  },

  async joinGroupOrder(code, paymentData, student) {
    if (!student) return { ok: false, error: "يرجى تسجيل الدخول أولاً." };
    const cleanCode = String(code || "")
      .trim()
      .toUpperCase();
    const list = JSON.parse(
      JSON.stringify(_v2CommunityCache.groupOrders || []),
    );
    const idx = list.findIndex(function (g) {
      return String(g.code || "").toUpperCase() === cleanCode;
    });
    if (idx === -1) return { ok: false, error: "كود الشلّة غير صحيح." };
    const grp = list[idx];
    if (grp.status !== "collecting") {
      return { ok: false, error: "هذه الغرفة لم تعد تستقبل أعضاء جدد." };
    }

    const existingIdx = grp.members.findIndex(function (m) {
      return m.studentAccountId === student.id;
    });

    if (existingIdx !== -1) {
      grp.members[existingIdx].paymentMethod =
        paymentData.paymentMethod || grp.members[existingIdx].paymentMethod;
      grp.members[existingIdx].paymentRef = String(
        paymentData.paymentRef || "",
      ).trim();
      grp.members[existingIdx].receiptImage =
        paymentData.receiptImage || grp.members[existingIdx].receiptImage;
      grp.members[existingIdx].paidStatus = "submitted";
    } else {
      if (grp.members.length >= grp.targetMembers) {
        return { ok: false, error: "اكتمل العدد المطلوب في هذه الشلّة." };
      }
      grp.members.push({
        studentAccountId: student.id,
        authUid: student.authUid || student.id,
        studentId: student.studentId,
        studentName: student.fullName,
        paymentMethod: paymentData.paymentMethod || "chamcash",
        paymentRef: String(paymentData.paymentRef || "").trim(),
        receiptImage: paymentData.receiptImage || "",
        paidStatus: grp.singlePayer
          ? "confirmed"
          : paymentData.paymentRef
            ? "submitted"
            : "unpaid",
        amountPaid: 0,
        expectedAmount: grp.singlePayer ? 0 : grp.perMemberPrice,
        joinedAt: new Date().toISOString(),
      });
    }

    await this.saveCommunity({ groupOrders: list });
    return { ok: true, group: grp };
  },

  async confirmGroupMemberPayment(groupId, memberStudentAccountId) {
    const list = JSON.parse(
      JSON.stringify(_v2CommunityCache.groupOrders || []),
    );
    const idx = list.findIndex(function (g) {
      return g.id === groupId;
    });
    if (idx === -1) return { ok: false, error: "الغرفة غير موجودة." };
    const grp = list[idx];
    const mIdx = grp.members.findIndex(function (m) {
      return m.studentAccountId === memberStudentAccountId;
    });
    if (mIdx === -1) return { ok: false, error: "العضو غير موجود." };

    grp.members[mIdx].paidStatus = "confirmed";
    const fallbackShare = Math.round(
      Number(grp.totalPrice || 0) / Math.max(1, Number(grp.targetMembers || 2)),
    );
    grp.members[mIdx].amountPaid = Number(
      grp.members[mIdx].expectedAmount || grp.perMemberPrice || fallbackShare,
    );

    const allConfirmed = grp.singlePayer
      ? grp.members[0].paidStatus === "confirmed" &&
        grp.members.length >= grp.targetMembers
      : grp.members.length >= grp.targetMembers &&
        grp.members.every(function (m) {
          return m.paidStatus === "confirmed";
        });

    if (allConfirmed && !grp.linkedOrderId) {
      const creatorStu = SVU_AUTH.getStudentById(grp.creatorAccountId);
      const memberUids = grp.members
        .map(function (m) {
          const s = SVU_AUTH.getStudentById(m.studentAccountId);
          return (s && s.authUid) || m.authUid || m.studentAccountId;
        })
        .filter(Boolean);

      const created = await SVU_DB.createOrder({
        studentAccountId: grp.creatorAccountId,
        studentAuthUid:
          (creatorStu && creatorStu.authUid) ||
          grp.creatorAuthUid ||
          grp.creatorAccountId,
        studentName: grp.creatorName + " (شلّة " + grp.code + ")",
        studentId: grp.creatorStudentId,
        program: grp.program,
        service: grp.service,
        courseCode: grp.courseCode,
        deadline: grp.deadline,
        notes:
          "[طلب شلّة جماعي " +
          grp.code +
          " — " +
          grp.members.length +
          " طلاب]\n" +
          (grp.notes || ""),
        price: grp.totalPrice,
        paidAmount: grp.totalPrice,
        status: "paid",
        paymentMethod: grp.members[0].paymentMethod || "chamcash",
        paymentRef: "GROUP-" + grp.code,
        isGroupOrder: true,
        groupOrderId: grp.id,
        groupCode: grp.code,
        groupMemberIds: grp.members.map(function (m) {
          return m.studentAccountId;
        }),
        groupMemberUids: memberUids,
        groupMembersSummary: grp.members.map(function (m) {
          return {
            name: m.studentName,
            studentId: m.studentId,
            paid: m.amountPaid,
          };
        }),
      });
      grp.linkedOrderId = created.id;
      grp.status = "activated";
    }

    await this.saveCommunity({ groupOrders: list });
    return { ok: true, group: grp, activated: grp.status === "activated" };
  },

  async cancelGroupOrderAndRefund(groupId) {
    const list = JSON.parse(
      JSON.stringify(_v2CommunityCache.groupOrders || []),
    );
    const idx = list.findIndex(function (g) {
      return g.id === groupId;
    });
    if (idx === -1) return { ok: false, error: "الغرفة غير موجودة." };
    const grp = list[idx];
    if (grp.status === "activated") {
      return { ok: false, error: "تم اعتماد هذه الشلّة بالفعل كطلب شغّال." };
    }

    for (let i = 0; i < grp.members.length; i++) {
      const m = grp.members[i];
      if (m.paidStatus === "confirmed" && Number(m.amountPaid || 0) > 0) {
        await SVU_AUTH.adjustStudentWallet(
          m.studentAccountId,
          Number(m.amountPaid),
          "استرداد تلقائي من غرفة شلّة غير مكتملة (" + grp.code + ")",
          { type: "refund", byName: "نظام الشلّة التلقائي" },
        );
      }
    }

    grp.status = "cancelled";
    await this.saveCommunity({ groupOrders: list });
    return { ok: true };
  },

  async votePoll(pollId, optionId, student) {
    if (!student)
      return { ok: false, error: "سجّل الدخول أولاً للمشاركة بالتصويت." };
    const polls = JSON.parse(JSON.stringify(_v2CommunityCache.polls || []));
    const idx = polls.findIndex(function (p) {
      return p.id === pollId;
    });
    if (idx === -1) return { ok: false, error: "التصويت غير موجود." };
    const voted = Array.isArray(polls[idx].votedStudentIds)
      ? polls[idx].votedStudentIds
      : [];
    if (voted.includes(student.id)) {
      return { ok: false, error: "لقد شاركت في هذا التصويت مسبقاً." };
    }
    const opt = (polls[idx].options || []).find(function (o) {
      return o.id === optionId;
    });
    if (!opt) return { ok: false, error: "الخيار غير صالح." };

    opt.votes = Number(opt.votes || 0) + 1;
    voted.push(student.id);
    polls[idx].votedStudentIds = voted;
    await this.saveCommunity({ polls: polls });
    return { ok: true, poll: polls[idx] };
  },

  async bookConsultation(data, student) {
    if (!student) return { ok: false, error: "يرجى تسجيل الدخول أولاً." };
    const item = {
      id: "CNS-" + Date.now().toString(36),
      studentAccountId: student.id,
      studentId: student.studentId,
      studentName: student.fullName,
      program: student.program,
      topic: String(data.topic || "استشارة أكاديمية").trim(),
      slotLabel: String(data.slotLabel || "").trim(),
      notes: String(data.notes || "")
        .trim()
        .slice(0, 400),
      status: "pending",
      assignedAdminId: "",
      assignedAdminName: "",
      messages: [],
      createdAt: new Date().toISOString(),
    };

    const next = [item]
      .concat(_v2CommunityCache.consultations || [])
      .slice(0, 100);
    await this.saveCommunity({ consultations: next });

    SVU_NOTIFICATIONS.addAdminLog({
      category: "consultation",
      title: "طلب حجز استشارة من " + student.fullName,
      message: "الموضوع: " + item.topic + " • الموعد: " + item.slotLabel,
      studentAccountId: student.id,
      studentId: student.studentId,
      studentName: student.fullName,
    });
    return { ok: true, consultation: item };
  },

  async updateConsultationStatus(consultId, status) {
    const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
    const list = JSON.parse(
      JSON.stringify(_v2CommunityCache.consultations || []),
    );
    const idx = list.findIndex(function (c) {
      return c.id === consultId;
    });
    if (idx === -1) return { ok: false };

    list[idx].status = status;
    if (admin) {
      list[idx].assignedAdminId = admin.id;
      list[idx].assignedAdminName = admin.name;
    }
    await this.saveCommunity({ consultations: list });

    SVU_NOTIFICATIONS.sendToStudents({
      targetType: "student",
      targetValue: list[idx].studentAccountId,
      category: "consultation",
      title:
        status === "approved"
          ? "تمت الموافقة على موعد استشارتك!"
          : status === "completed"
            ? "تم إنهاء جلسة الاستشارة"
            : "تحديث حالة طلب الاستشارة",
      message:
        status === "approved"
          ? "يمكنك الآن الدخول إلى محادثة الاستشارة (" +
            list[idx].topic +
            ") في موعدها: " +
            list[idx].slotLabel
          : "حالة طلب الاستشارة (" + list[idx].topic + "): " + status,
      url: "profile.html",
    });
    return { ok: true, consultation: list[idx] };
  },

  async addConsultationMessage(consultId, text, senderType, student) {
    const clean = String(text || "").trim();
    if (!clean) return { ok: false };
    const list = JSON.parse(
      JSON.stringify(_v2CommunityCache.consultations || []),
    );
    const idx = list.findIndex(function (c) {
      return c.id === consultId;
    });
    if (idx === -1) return { ok: false };
    if (list[idx].status !== "approved" && senderType === "student") {
      return {
        ok: false,
        error: "المحادثة تُفتح فور موافقة المشرف على الموعد.",
      };
    }
    const admin =
      senderType === "admin" ? SVU_ADMIN_AUTH.getCurrentAdmin() : null;
    list[idx].messages = (list[idx].messages || []).concat([
      {
        id: "CMSG-" + Date.now().toString(36),
        senderType: senderType,
        senderName:
          senderType === "admin"
            ? admin
              ? admin.name
              : "المشرف"
            : student
              ? student.fullName
              : list[idx].studentName,
        text: clean.slice(0, 600),
        at: new Date().toISOString(),
      },
    ]);
    await this.saveCommunity({ consultations: list });
    return { ok: true };
  },

  async logStudySession(student, minutes) {
    if (!student) return { ok: false };
    const mins = Math.max(1, Math.min(240, Math.round(Number(minutes || 25))));
    const nextTotal =
      Math.max(0, Number(student.studyMinutesTotal || 0)) + mins;
    await SVU_AUTH.patchStudentFields(student.id, {
      studyMinutesTotal: nextTotal,
    });

    const d = new Date();
    const weekKey =
      d.getFullYear() +
      "-W" +
      Math.ceil((d.getDate() + 6) / 7) +
      "-M" +
      (d.getMonth() + 1);
    const board = JSON.parse(
      JSON.stringify(_v2CommunityCache.studyBoard || []),
    );
    const idx = board.findIndex(function (b) {
      return b.studentAccountId === student.id && b.weekKey === weekKey;
    });
    if (idx !== -1) {
      board[idx].minutes = Number(board[idx].minutes || 0) + mins;
      board[idx].sessions = Number(board[idx].sessions || 0) + 1;
      board[idx].updatedAt = new Date().toISOString();
    } else {
      board.push({
        studentAccountId: student.id,
        studentName: formatReviewerDisplayName(
          student.fullName,
          student.program,
        ),
        program: student.program,
        weekKey: weekKey,
        minutes: mins,
        sessions: 1,
        updatedAt: new Date().toISOString(),
      });
    }
    board.sort(function (a, b) {
      return Number(b.minutes || 0) - Number(a.minutes || 0);
    });
    await this.saveCommunity({ studyBoard: board.slice(0, 40) });
    return { ok: true, totalMinutes: nextTotal };
  },
};

/* =========================================================
   محرك بيانات وميزات v3.0 الاحترافي (SVU_V3_MANAGER)
   - الصيانة الانتقائية المتعددة - القاموس الأوفلاين - بصمة الإشعارات المكرّرة
   - عروض الأسعار الخاصة - آلة الزمن والتراجع - تحليلات التسرّب والبحث
   - هامش الربح الصافي - مزامنة تقييمات الضيوف - مراقب التخزين
   ========================================================= */
const SVU_V3_MANAGER = {
  /* --- 1. الصيانة الانتقائية المتعددة --- */
  getMaintenance() {
    return Object.assign({}, DEFAULT_V3_MAINTENANCE, _v3MaintenanceCache, {
      services: Array.isArray(_v3MaintenanceCache.services)
        ? _v3MaintenanceCache.services
        : [],
      sections: Array.isArray(_v3MaintenanceCache.sections)
        ? _v3MaintenanceCache.sections
        : [],
    });
  },

  isServiceInMaintenance(serviceKey) {
    const m = this.getMaintenance();
    return Boolean(
      m.enabled && serviceKey && m.services.includes(String(serviceKey)),
    );
  },

  isSectionInMaintenance(sectionKey) {
    const m = this.getMaintenance();
    return Boolean(
      m.enabled && sectionKey && m.sections.includes(String(sectionKey)),
    );
  },

  async saveMaintenance(nextData) {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) {
      return { ok: false, error: "صلاحية محصورة بالإدارة فقط." };
    }
    const beforeSnap = this.getMaintenance();
    const merged = {
      enabled: Boolean(nextData.enabled),
      services: Array.isArray(nextData.services)
        ? Array.from(new Set(nextData.services.filter(Boolean)))
        : [],
      sections: Array.isArray(nextData.sections)
        ? Array.from(new Set(nextData.sections.filter(Boolean)))
        : [],
      message:
        String(nextData.message || DEFAULT_V3_MAINTENANCE.message).trim() ||
        DEFAULT_V3_MAINTENANCE.message,
      eta: String(nextData.eta || "").trim(),
      updatedAt: new Date().toISOString(),
    };
    _v3MaintenanceCache = merged;
    try {
      localStorage.setItem(SVU_V3_MAINTENANCE_CACHE_KEY, JSON.stringify(merged));
    } catch (e) {}
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("v3_maintenance")
        .set(merged);
    }
    window.dispatchEvent(new CustomEvent("svu:v3-maintenance-updated"));
    if (!nextData._skipAudit) {
      this.logAuditAction({
        action: merged.enabled
          ? "تفعيل/تحديث وضع الصيانة الانتقائية (" +
            merged.services.length +
            " خدمات، " +
            merged.sections.length +
            " أقسام)"
          : "إيقاف وضع الصيانة الانتقائية",
        collection: "payment_settings",
        docId: "v3_maintenance",
        beforeData: beforeSnap,
        afterData: merged,
      }).catch(function () {});
    }
    return { ok: true, maintenance: merged };
  },

  /* --- 2. القاموس السياقي الأوفلاين --- */
  getGlossary() {
    return Array.isArray(_v3GlossaryCache) && _v3GlossaryCache.length > 0
      ? _v3GlossaryCache
      : DEFAULT_V3_GLOSSARY;
  },

  async saveGlossary(termsList) {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) {
      return { ok: false, error: "صلاحية محصورة بالإدارة فقط." };
    }
    const clean = (Array.isArray(termsList) ? termsList : [])
      .filter(function (t) {
        return t && String(t.term || "").trim();
      })
      .slice(0, 400);
    _v3GlossaryCache = clean;
    try {
      localStorage.setItem(SVU_V3_GLOSSARY_CACHE_KEY, JSON.stringify(clean));
    } catch (e) {}
    if (svuFirestore) {
      await svuFirestore
        .collection("payment_settings")
        .doc("v3_glossary")
        .set({ terms: clean, updatedAt: new Date().toISOString() });
    }
    window.dispatchEvent(new CustomEvent("svu:v3-glossary-updated"));
    return { ok: true, terms: clean };
  },

  async saveGlossaryTerm(termObj) {
    const term = String(termObj.term || "").trim();
    const ar = String(termObj.ar || "").trim();
    if (!term || !ar) {
      return { ok: false, error: "أدخل المصطلح الإنكليزي وترجمته العربية." };
    }
    const list = JSON.parse(JSON.stringify(this.getGlossary()));
    const record = {
      id: termObj.id || "gls_" + Date.now().toString(36),
      term: term,
      ar: ar,
      program: termObj.program || "other",
      explanation: String(termObj.explanation || "").trim(),
      example: String(termObj.example || "").trim(),
    };
    const idx = list.findIndex(function (x) {
      return x.id === record.id;
    });
    if (idx !== -1) list[idx] = record;
    else list.unshift(record);
    return this.saveGlossary(list);
  },

  async deleteGlossaryTerm(termId) {
    const list = this.getGlossary().filter(function (x) {
      return x.id !== termId;
    });
    return this.saveGlossary(list);
  },

  /* --- 3. فاحص الإشعارات المكرّرة ببصمة الصورة (Perceptual dHash) + رقم الحوالة --- */
  computeImageHash(dataUrl) {
    return new Promise(function (resolve) {
      if (!dataUrl || typeof dataUrl !== "string") return resolve("");
      const img = new Image();
      img.onload = function () {
        try {
          const w = 9;
          const h = 8;
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          const pixels = ctx.getImageData(0, 0, w, h).data;
          let bits = "";
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w - 1; x++) {
              const i1 = (y * w + x) * 4;
              const i2 = (y * w + (x + 1)) * 4;
              const g1 =
                pixels[i1] * 0.299 + pixels[i1 + 1] * 0.587 + pixels[i1 + 2] * 0.114;
              const g2 =
                pixels[i2] * 0.299 + pixels[i2 + 1] * 0.587 + pixels[i2 + 2] * 0.114;
              bits += g1 > g2 ? "1" : "0";
            }
          }
          let hex = "";
          for (let i = 0; i < bits.length; i += 4) {
            hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
          }
          resolve(hex);
        } catch (e) {
          resolve("");
        }
      };
      img.onerror = function () {
        resolve("");
      };
      img.src = dataUrl;
    });
  },

  hammingDistanceHex(h1, h2) {
    if (!h1 || !h2 || h1.length !== h2.length) return 999;
    let dist = 0;
    for (let i = 0; i < h1.length; i++) {
      let x = parseInt(h1[i], 16) ^ parseInt(h2[i], 16);
      while (x > 0) {
        dist += x & 1;
        x >>= 1;
      }
    }
    return dist;
  },

  findDuplicateReceipt(paymentRef, receiptHash, excludeOrderId) {
    const cleanRef = String(paymentRef || "")
      .trim()
      .toLowerCase()
      .replace(/[\s-]/g, "");
    const ignoredRefs = ["", "دفعكاملمنالمحفظة", "دفعشخصي/واتساب", "نقدي"];
    const refCheckable = cleanRef.length >= 4 && !ignoredRefs.includes(cleanRef);

    const matches = [];
    const orders = SVU_DB.getOrders();

    orders.forEach(function (o) {
      if (!o || o.id === excludeOrderId) return;
      const reasons = [];

      if (refCheckable) {
        const oRef = String(o.paymentRef || "")
          .trim()
          .toLowerCase()
          .replace(/[\s-]/g, "");
        const oRef2 = String(o.secondPaymentRef || "")
          .trim()
          .toLowerCase()
          .replace(/[\s-]/g, "");
        if (oRef === cleanRef || oRef2 === cleanRef) {
          reasons.push("تطابق رقم الإشعار / الحوالة");
        }
      }

      if (receiptHash && o.receiptHash) {
        const dist = SVU_V3_MANAGER.hammingDistanceHex(
          receiptHash,
          o.receiptHash,
        );
        if (dist <= 6) {
          reasons.push(
            dist === 0
              ? "تطابق تام لبصمة صورة الإشعار (100%)"
              : "تشابه عالٍ جداً لصورة الإشعار",
          );
        }
      }

      if (reasons.length > 0) {
        matches.push({ order: o, reasons: reasons });
      }
    });

    return matches;
  },

  /* --- 4. روابط عروض الأسعار الخاصة للمشاريع (Custom Quotes) --- */
  getQuotes() {
    return _customQuotesCache;
  },

  async createQuote(data) {
    const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
    if (!admin) return { ok: false, error: "صلاحية محصورة بالإدارة." };
    const price = Math.max(0, Number(data.customPrice || 0));
    if (price <= 0) return { ok: false, error: "أدخل سعراً أكبر من صفر." };

    const id =
      "QT-" +
      Math.random().toString(36).slice(2, 6).toUpperCase() +
      Date.now().toString(36).slice(-3).toUpperCase();
    const validHours = Math.max(1, Number(data.validHours || 48));
    const expiresAt = new Date(
      Date.now() + validHours * 3600 * 1000,
    ).toISOString();

    const quote = {
      id: id,
      studentName: String(data.studentName || "").trim(),
      program: data.program || "",
      serviceKey: data.serviceKey || "project",
      serviceTitle: String(
        data.serviceTitle ||
          (SVU_SERVICES[data.serviceKey] && SVU_SERVICES[data.serviceKey].name) ||
          "عرض سعر خاص",
      ).trim(),
      courseCode: String(data.courseCode || "").trim(),
      customPrice: price,
      depositPercent: Math.min(100, Math.max(10, Number(data.depositPercent || 100))),
      allowDeposit: Boolean(Number(data.depositPercent || 100) < 100),
      note: String(data.note || "").trim(),
      status: "active",
      expiresAt: expiresAt,
      createdBy: admin.name,
      createdAt: new Date().toISOString(),
    };

    if (svuFirestore) {
      await svuFirestore.collection("custom_quotes").doc(id).set(quote);
    }
    _customQuotesCache = [quote].concat(_customQuotesCache);
    window.dispatchEvent(new CustomEvent("svu:v3-quotes-updated"));

    const baseUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, "");
    const quoteUrl = baseUrl + "order-request.html?quote=" + encodeURIComponent(id);
    return { ok: true, quote: quote, url: quoteUrl };
  },

  async getQuoteById(quoteId) {
    const cleanId = String(quoteId || "").trim().toUpperCase();
    if (!cleanId) return null;
    const local = _customQuotesCache.find(function (q) {
      return q.id === cleanId;
    });
    if (local) return local;
    if (!svuFirestore) return null;
    try {
      const doc = await svuFirestore.collection("custom_quotes").doc(cleanId).get();
      return doc.exists ? Object.assign({ id: doc.id }, doc.data()) : null;
    } catch (e) {
      return null;
    }
  },

  async markQuoteUsed(quoteId, orderId, student) {
    if (!svuFirestore || !quoteId) return;
    try {
      await svuFirestore
        .collection("custom_quotes")
        .doc(quoteId)
        .update({
          status: "used",
          usedAt: new Date().toISOString(),
          usedByStudentId: (student && student.studentId) || "",
          usedByAuthUid:
            (svuAuth && svuAuth.currentUser && svuAuth.currentUser.uid) || "",
          orderId: orderId || "",
        });
    } catch (e) {}
  },

  async deleteQuote(quoteId) {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin() || !svuFirestore) return { ok: false };
    await svuFirestore.collection("custom_quotes").doc(quoteId).delete();
    _customQuotesCache = _customQuotesCache.filter(function (q) {
      return q.id !== quoteId;
    });
    window.dispatchEvent(new CustomEvent("svu:v3-quotes-updated"));
    return { ok: true };
  },

  /* --- 5. آلة الزمن وسجل التراجع بضغطة زر (Audit Trail & 1-Click Undo) --- */
  getAuditLogs() {
    return _adminAuditLogsCache;
  },

  async logAuditAction(entry) {
    const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
    if (!admin || !svuFirestore) return null;
    const id =
      "AUD-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 5);
    const docData = {
      id: id,
      action: String(entry.action || "تعديل إداري"),
      collection: String(entry.collection || ""),
      docId: String(entry.docId || ""),
      beforeData: entry.beforeData || null,
      afterData: entry.afterData || null,
      adminId: admin.id,
      adminName: admin.name,
      reverted: false,
      revertedAt: "",
      revertedBy: "",
      createdAt: new Date().toISOString(),
    };
    try {
      await svuFirestore.collection("admin_audit_logs").doc(id).set(docData);
    } catch (e) {}
    return docData;
  },

  async undoAuditLog(logId) {
    const admin = SVU_ADMIN_AUTH.getCurrentAdmin();
    if (!SVU_ADMIN_AUTH.isOwner(admin)) {
      return { ok: false, error: "ميزة التراجع بضغطة زر محصورة بالمالك فقط." };
    }
    const log = _adminAuditLogsCache.find(function (l) {
      return l.id === logId;
    });
    if (!log) return { ok: false, error: "السجل غير موجود." };
    if (log.reverted) return { ok: false, error: "تم التراجع عن هذا الإجراء مسبقاً." };
    if (!log.beforeData || !log.collection || !log.docId) {
      return { ok: false, error: "لا توجد نسخة سابقة قابلة للاستعادة لهذا الإجراء." };
    }

    try {
      const cleanRestore = Object.assign({}, log.beforeData);
      if (log.collection === "orders") {
        SVU_DB.updateOrder(
          log.docId,
          Object.assign({}, cleanRestore, { _skipAudit: true }),
          "تراجع فوري (آلة الزمن) عن: " + log.action,
        );
      } else if (log.collection === "students") {
        await SVU_AUTH.patchStudentFields(log.docId, cleanRestore);
      } else if (
        log.collection === "payment_settings" &&
        log.docId === "v3_maintenance"
      ) {
        await this.saveMaintenance(
          Object.assign({}, cleanRestore, { _skipAudit: true }),
        );
      } else if (svuFirestore) {
        await svuFirestore
          .collection(log.collection)
          .doc(log.docId)
          .set(cleanRestore, { merge: true });
      }

      await svuFirestore
        .collection("admin_audit_logs")
        .doc(logId)
        .update({
          reverted: true,
          revertedAt: new Date().toISOString(),
          revertedBy: admin.name,
        });
      return { ok: true };
    } catch (err) {
      console.error("Undo audit error:", err);
      return { ok: false, error: "تعذر تنفيذ التراجع على قاعدة البيانات." };
    }
  },

  /* --- 6. رادار التسرّب (Drop-off) وكلمات البحث بلا نتائج --- */
  getInsights() {
    return _platformInsightsCache;
  },

  async recordDropOff(serviceKey, eventType) {
    if (!svuFirestore || !serviceKey || !navigator.onLine) return;
    const cleanKey = String(serviceKey).replace(/[^a-zA-Z0-9_-]/g, "");
    if (!cleanKey) return;
    const field = eventType === "submitted" ? "submitted" : "selected";
    try {
      const ref = svuFirestore.collection("platform_insights").doc("drop_off");
      const patch = { updatedAt: new Date().toISOString() };
      patch["s_" + cleanKey + "_" + field] =
        firebase.firestore.FieldValue.increment(1);
      await ref.set(patch, { merge: true });
    } catch (e) {}
  },

  async recordUnansweredQuery(queryText, source) {
    if (!svuFirestore || !navigator.onLine) return;
    const clean = String(queryText || "")
      .trim()
      .slice(0, 60);
    if (clean.length < 2) return;
    const slug =
      "q_" +
      encodeURIComponent(clean.toLowerCase())
        .replace(/%/g, "_")
        .slice(0, 48);
    try {
      const ref = svuFirestore
        .collection("platform_insights")
        .doc("unanswered_queries");
      const patch = { updatedAt: new Date().toISOString() };
      patch[slug] = {
        term: clean,
        source: String(source || "glossary"),
        at: new Date().toISOString(),
      };
      await ref.set(patch, { merge: true });
    } catch (e) {}
  },

  async clearInsights(docName) {
    if (!SVU_ADMIN_AUTH.isOwner() || !svuFirestore) return { ok: false };
    const target =
      docName === "unanswered_queries" ? "unanswered_queries" : "drop_off";
    await svuFirestore
      .collection("platform_insights")
      .doc(target)
      .set({ updatedAt: new Date().toISOString() });
    return { ok: true };
  },

  /* --- 7. مزامنة تقييمات الضيوف (من guest_tracks إلى orders تلقائياً للإدارة) --- */
  async syncGuestRatingsIntoOrders() {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin() || !svuFirestore) return 0;
    try {
      const snap = await svuFirestore
        .collection("guest_tracks")
        .where("rating", ">", 0)
        .get();
      let synced = 0;
      snap.forEach(function (doc) {
        const g = doc.data() || {};
        if (!g.orderId || !g.rating) return;
        const ord = SVU_DB.getOrderById(g.orderId);
        if (ord && !ord.rating) {
          SVU_DB.updateOrder(
            ord.id,
            {
              rating: Number(g.rating),
              ratingComment: g.ratingComment || "",
              ratedAt: g.ratedAt || new Date().toISOString(),
              _skipAudit: true,
            },
            "وصول تقييم الطالب عبر رابط المتابعة (" + g.rating + "/5 نجوم)",
            { name: (ord.studentName || "طالب") + " (رابط متابعة)", username: "guest" },
          );
          synced += 1;
        }
      });
      return synced;
    } catch (e) {
      return 0;
    }
  },

  /* --- 8. حاسبة هامش الربح الصافي السرية للمالك --- */
  calculateOrderNetProfit(params) {
    const price = Math.max(0, Number(params.price || 0));
    const discount =
      Math.max(0, Number(params.couponDiscount || 0)) +
      Math.max(0, Number(params.personalDiscount || 0)) +
      Math.max(0, Number(params.loyaltyDiscount || 0));
    const extraCost = Math.max(0, Number(params.extraCost || 0));

    let commission = 0;
    if (typeof params.manualCommission === "number") {
      commission = Math.max(0, params.manualCommission);
    } else if (params.assignedAdminId) {
      const adm = SVU_ADMIN_AUTH.getAdmins().find(function (a) {
        return a.id === params.assignedAdminId;
      });
      if (adm && Number(adm.commissionValue || 0) > 0) {
        commission =
          adm.commissionType === "fixed"
            ? Number(adm.commissionValue)
            : Math.round((price * Number(adm.commissionValue)) / 100);
      }
    }

    const netSyp = price - commission - extraCost;
    const netUsd = SVU_CONFIG.exchangeRateEnabled
      ? convertSypToUsd(Math.max(0, netSyp), params.exchangeRate)
      : 0;
    const marginPct = price > 0 ? Math.round((netSyp / price) * 100) : 0;

    return {
      grossPrice: price,
      discountsGiven: discount,
      adminCommission: commission,
      extraCost: extraCost,
      netProfitSyp: netSyp,
      netProfitUsd: netUsd,
      marginPercent: marginPct,
    };
  },

  /* --- 9. مراقب صحة Firebase ومنظّف الإشعارات القديمة + تذكير النسخ الاحتياطي --- */
  getSecurityMeta() {
    return Object.assign({}, _adminSecurityCache);
  },

  async markBackupDone() {
    const nowIso = new Date().toISOString();
    _adminSecurityCache.lastBackupAt = nowIso;
    if (svuFirestore && SVU_ADMIN_AUTH.getCurrentAdmin()) {
      await svuFirestore
        .collection("payment_settings")
        .doc("admin_security")
        .set({ lastBackupAt: nowIso }, { merge: true });
    }
    window.dispatchEvent(new CustomEvent("svu:v3-security-updated"));
  },

  estimateStorageStats() {
    const orders = SVU_DB.getOrders();
    const students = SVU_AUTH.getStudents();
    let receiptImagesCount = 0;
    let receiptBytes = 0;
    let teaserBytes = 0;
    let oldDoneReceiptsCount = 0;
    const cutoffMs = Date.now() - 180 * 24 * 60 * 60 * 1000;

    orders.forEach(function (o) {
      if (o.receiptImage) {
        receiptImagesCount += 1;
        receiptBytes += String(o.receiptImage).length;
        if (
          (o.status === "done" || o.status === "cancelled") &&
          new Date(o.createdAt || 0).getTime() < cutoffMs
        ) {
          oldDoneReceiptsCount += 1;
        }
      }
      if (o.secondPaymentImage) {
        receiptImagesCount += 1;
        receiptBytes += String(o.secondPaymentImage).length;
      }
      if (o.teaserImage) {
        teaserBytes += String(o.teaserImage).length;
      }
    });

    const approxOrdersKb = Math.round(
      JSON.stringify(orders).length / 1024,
    );
    const approxStudentsKb = Math.round(
      JSON.stringify(students).length / 1024,
    );
    const lastBackupAt = _adminSecurityCache.lastBackupAt || "";
    const daysSinceBackup = lastBackupAt
      ? Math.floor((Date.now() - new Date(lastBackupAt).getTime()) / 86400000)
      : 999;

    return {
      ordersCount: orders.length,
      studentsCount: students.length,
      receiptImagesCount: receiptImagesCount,
      receiptMb: Number((receiptBytes / (1024 * 1024)).toFixed(2)),
      teaserMb: Number((teaserBytes / (1024 * 1024)).toFixed(2)),
      totalApproxMb: Number(
        ((approxOrdersKb + approxStudentsKb) / 1024).toFixed(2),
      ),
      oldDoneReceiptsCount: oldDoneReceiptsCount,
      lastBackupAt: lastBackupAt,
      daysSinceBackup: daysSinceBackup,
      backupOverdue: daysSinceBackup >= 7,
    };
  },

  async cleanOldReceiptImages(olderThanDays) {
    if (!SVU_ADMIN_AUTH.isFounder() || !svuFirestore) {
      return { ok: false, error: "هذه العملية محصورة بالمالك المؤسّس فقط." };
    }
    const days = Math.max(30, Number(olderThanDays || 180));
    const cutoffMs = Date.now() - days * 86400000;
    const targets = SVU_DB.getOrders().filter(function (o) {
      return (
        (o.status === "done" || o.status === "cancelled") &&
        (o.receiptImage || o.secondPaymentImage || o.teaserImage) &&
        new Date(o.createdAt || 0).getTime() < cutoffMs
      );
    });

    let cleaned = 0;
    for (let i = 0; i < targets.length; i++) {
      await svuFirestore.collection("orders").doc(targets[i].id).update({
        receiptImage: "",
        secondPaymentImage: "",
        teaserImage: "",
      });
      cleaned += 1;
    }

    const nowIso = new Date().toISOString();
    _adminSecurityCache.lastStorageCleanAt = nowIso;
    await svuFirestore
      .collection("payment_settings")
      .doc("admin_security")
      .set({ lastStorageCleanAt: nowIso }, { merge: true });

    return { ok: true, cleanedCount: cleaned };
  },
};

/* =========================================================
   أداة الترحيل الانتقائية والتحصين إلى Firebase Auth (SVU_AUTH_MIGRATION)
   ========================================================= */
const SVU_AUTH_MIGRATION = {
  _openStudentSelectionDialog(studentsList, ordersList) {
    return new Promise(function (resolve) {
      let modalEl = document.getElementById("svuSelectiveMigrationModal");
      if (modalEl) modalEl.remove();

      const esc = function (str) {
        return String(str || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      };

      const rowsHtml = studentsList
        .map(function (stu) {
          const orderCount = ordersList.filter(function (o) {
            return (
              o.studentAccountId === stu.id ||
              (o.studentId &&
                stu.studentId &&
                String(o.studentId).trim().toLowerCase() ===
                  String(stu.studentId).trim().toLowerCase())
            );
          }).length;
          const hasEmail = Boolean(
            stu.email && String(stu.email).includes("@"),
          );
          const alreadyMigrated = Boolean(
            stu.authUid && stu.id === stu.authUid,
          );
          const defaultChecked = hasEmail;

          const statusBadge = alreadyMigrated
            ? '<span class="badge bg-success rounded-pill">مرحّل مسبقاً ✓</span>'
            : hasEmail
              ? '<span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill">جاهز للترحيل</span>'
              : '<span class="badge bg-danger bg-opacity-10 text-danger rounded-pill">بدون بريد إلكتروني</span>';

          return (
            '<label class="list-group-item d-flex align-items-start gap-3 py-3" style="cursor:pointer;">' +
            '<input class="form-check-input mt-1 svu-mig-stu-chk" type="checkbox" value="' +
            esc(stu.id) +
            '" ' +
            (defaultChecked ? "checked" : "") +
            (!hasEmail ? " disabled" : "") +
            " />" +
            '<div class="flex-grow-1">' +
            '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
            '<div class="fw-bold">' +
            esc(stu.fullName || "بدون اسم") +
            ' <span class="text-muted small">(' +
            esc(stu.studentId || "-") +
            ")</span></div>" +
            statusBadge +
            "</div>" +
            '<div class="small text-muted mt-1">' +
            '<span dir="ltr">' +
            esc(stu.email || "لا يوجد بريد") +
            "</span>" +
            " • الطلبات المرتبطة: <strong>" +
            orderCount +
            "</strong>" +
            (stu.phone
              ? ' • <span dir="ltr">' + esc(stu.phone) + "</span>"
              : "") +
            "</div></div></label>"
          );
        })
        .join("");

      modalEl = document.createElement("div");
      modalEl.id = "svuSelectiveMigrationModal";
      modalEl.className = "modal fade";
      modalEl.tabIndex = -1;
      modalEl.setAttribute("data-bs-backdrop", "static");
      modalEl.innerHTML =
        '<div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">' +
        '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
        '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-people-fill text-warning me-2"></i>اختيار الطلاب المراد ترحيلهم إلى Firebase Auth (' +
        studentsList.length +
        " حساب)</h6>" +
        '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
        "</div>" +
        '<div class="modal-body p-4">' +
        '<p class="small text-muted mb-3">حدّد الطلاب الحقيقيين الذين تريد إنشاء حسابات <strong>Firebase Auth</strong> لهم بنفس بريدهم وكلمة مرورهم الحالية وربط طلباتهم بها:</p>' +
        '<div class="d-flex gap-2 mb-2">' +
        '<button type="button" id="migSelectAllBtn" class="btn btn-sm btn-outline-primary">تحديد الكل</button>' +
        '<button type="button" id="migDeselectAllBtn" class="btn btn-sm btn-outline-secondary">إلغاء تحديد الكل</button>' +
        "</div>" +
        '<div class="list-group rounded-3 mb-3">' +
        (rowsHtml ||
          '<div class="p-4 text-center text-muted small">لا يوجد طلاب في قاعدة البيانات حالياً.</div>') +
        "</div>" +
        '<div class="form-check p-3 bg-danger bg-opacity-10 border border-danger border-opacity-25 rounded-3 small">' +
        '<input class="form-check-input" type="checkbox" id="migDeleteUnselectedChk" />' +
        '<label class="form-check-label fw-bold text-danger" for="migDeleteUnselectedChk">' +
        "حذف الحسابات غير المحدّدة (التجريبية) من قاعدة البيانات تلقائياً قبل قفل القواعد" +
        "</label>" +
        '<div class="text-muted mt-1" style="font-size:0.75rem;">اتركه غير مفعّل إن كنت تفضّل الإبقاء عليها مؤقتاً دون ترحيل.</div>' +
        "</div>" +
        "</div>" +
        '<div class="modal-footer border-top py-3">' +
        '<button type="button" id="migCancelBtn" class="btn btn-light border btn-sm px-3" data-bs-dismiss="modal">إلغاء</button>' +
        '<button type="button" id="migStartBtn" class="btn btn-primary fw-bold btn-sm px-4"><i class="bi bi-shield-check me-1"></i> بدء ترحيل المختارين وتحصين القاعدة</button>' +
        "</div></div></div>";

      document.body.appendChild(modalEl);
      const modal = new bootstrap.Modal(modalEl);
      let settled = false;

      document
        .getElementById("migSelectAllBtn")
        .addEventListener("click", function () {
          modalEl
            .querySelectorAll(".svu-mig-stu-chk:not(:disabled)")
            .forEach(function (c) {
              c.checked = true;
            });
        });

      document
        .getElementById("migDeselectAllBtn")
        .addEventListener("click", function () {
          modalEl.querySelectorAll(".svu-mig-stu-chk").forEach(function (c) {
            c.checked = false;
          });
        });

      document
        .getElementById("migStartBtn")
        .addEventListener("click", function () {
          const selectedIds = Array.from(
            modalEl.querySelectorAll(".svu-mig-stu-chk:checked"),
          ).map(function (c) {
            return c.value;
          });
          const deleteUnselected = Boolean(
            document.getElementById("migDeleteUnselectedChk").checked,
          );
          settled = true;
          modal.hide();
          resolve({
            confirmed: true,
            selectedIds: selectedIds,
            deleteUnselected: deleteUnselected,
          });
        });

      modalEl.addEventListener("hidden.bs.modal", function () {
        if (!settled) {
          settled = true;
          resolve({
            confirmed: false,
            selectedIds: [],
            deleteUnselected: false,
          });
        }
        setTimeout(function () {
          modalEl.remove();
        }, 300);
      });

      modal.show();
    });
  },

  async runFullMigration(logFn) {
    const log = typeof logFn === "function" ? logFn : function () {};

    if (!SVU_ADMIN_AUTH.isFounder() || !svuAuth || !svuAuth.currentUser) {
      return {
        ok: false,
        error: "يجب تسجيل الدخول بحساب المالك المؤسّس عبر Firebase Auth أولاً.",
      };
    }
    if (!svuFirestore) {
      return { ok: false, error: "قاعدة البيانات غير متصلة حالياً." };
    }

    const founderUid = svuAuth.currentUser.uid;
    log(
      "المالك المؤسّس المتصل: " +
        svuAuth.currentUser.email +
        " (" +
        founderUid +
        ")",
    );

    const studentsSnap = await svuFirestore.collection("students").get();
    const ordersSnap = await svuFirestore.collection("orders").get();
    const allStudents = [];
    const allOrders = [];
    studentsSnap.forEach(function (d) {
      allStudents.push(Object.assign({ id: d.id }, d.data()));
    });
    ordersSnap.forEach(function (d) {
      allOrders.push(Object.assign({ id: d.id }, d.data()));
    });

    log(
      "تم العثور على " +
        allStudents.length +
        " حساب طالب و" +
        allOrders.length +
        " طلب.",
    );

    const choice = await this._openStudentSelectionDialog(
      allStudents,
      allOrders,
    );
    if (!choice.confirmed) {
      log("تم إلغاء عملية الترحيل بناءً على طلبك.");
      return { ok: false, error: "تم إلغاء العملية." };
    }

    const secAuth = _getSecondaryAuth();
    let migratedCount = 0;
    let ordersLinked = 0;
    let deletedUnselected = 0;

    for (let i = 0; i < allStudents.length; i++) {
      const stu = allStudents[i];
      const oldDocId = stu.id;

      if (!choice.selectedIds.includes(oldDocId)) {
        if (choice.deleteUnselected) {
          try {
            await svuFirestore.collection("students").doc(oldDocId).delete();
            deletedUnselected += 1;
            log("تم حذف الحساب غير المحدّد: " + (stu.fullName || oldDocId));
          } catch (delErr) {
            log("تعذر حذف " + oldDocId + ": " + delErr.message);
          }
        } else {
          log("تخطّي الطالب (غير محدد): " + (stu.fullName || oldDocId));
        }
        continue;
      }

      const cleanEmail = String(stu.email || "")
        .trim()
        .toLowerCase();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        log("تخطّي " + stu.fullName + " لعدم وجود بريد إلكتروني صالح.");
        continue;
      }

      let uid = stu.authUid || "";

      if (!uid) {
        const rawPass = String(stu.password || "");
        const usablePass =
          rawPass.length >= 6 ? rawPass : rawPass.padEnd(6, "0");

        try {
          const cred = await secAuth.createUserWithEmailAndPassword(
            cleanEmail,
            usablePass,
          );
          uid = cred.user.uid;
          await secAuth.signOut();
          log(
            "✓ تم إنشاء حساب Firebase Auth للطالب: " +
              stu.fullName +
              " (" +
              cleanEmail +
              ")",
          );
        } catch (authErr) {
          if (authErr && authErr.code === "auth/email-already-in-use") {
            try {
              const existCred = await secAuth.signInWithEmailAndPassword(
                cleanEmail,
                usablePass,
              );
              uid = existCred.user.uid;
              await secAuth.signOut();
              log(
                "✓ تم ربط حساب Firebase Auth الموجود مسبقاً للطالب: " +
                  stu.fullName,
              );
            } catch (signErr) {
              log(
                "⚠ البريد " +
                  cleanEmail +
                  " موجود مسبقاً في Auth بكلمة مرور مختلفة — تخطّي (" +
                  signErr.code +
                  ")",
              );
              continue;
            }
          } else {
            log(
              "✗ تعذر إنشاء حساب لـ " +
                stu.fullName +
                ": " +
                (authErr && authErr.message),
            );
            continue;
          }
        }
      }

      const cleanStudentDoc = Object.assign({}, stu, {
        id: uid,
        authUid: uid,
        legacyId: stu.legacyId || oldDocId,
        email: cleanEmail,
        emailCanonical: normalizeEmailForDuplicateCheck(cleanEmail),
        referralCode:
          stu.referralCode || generateStudentReferralCode(stu.studentId),
        migratedToAuthAt: new Date().toISOString(),
      });
      delete cleanStudentDoc.password;

      await svuFirestore.collection("students").doc(uid).set(cleanStudentDoc);

      if (oldDocId !== uid) {
        try {
          await svuFirestore.collection("students").doc(oldDocId).delete();
        } catch (e) {}
      }

      await _syncStudentLoginIndex(cleanStudentDoc);
      migratedCount += 1;

      const stuOrders = allOrders.filter(function (o) {
        return (
          o.studentAccountId === oldDocId ||
          o.studentAccountId === uid ||
          (o.studentId &&
            stu.studentId &&
            String(o.studentId).trim().toLowerCase() ===
              String(stu.studentId).trim().toLowerCase())
        );
      });

      for (let j = 0; j < stuOrders.length; j++) {
        const ord = stuOrders[j];
        const ordPatch = {
          studentAccountId: uid,
          studentAuthUid: uid,
        };
        if (
          Array.isArray(ord.groupMemberIds) &&
          ord.groupMemberIds.includes(oldDocId)
        ) {
          ordPatch.groupMemberIds = ord.groupMemberIds.map(function (mid) {
            return mid === oldDocId ? uid : mid;
          });
          const nextUids = Array.isArray(ord.groupMemberUids)
            ? ord.groupMemberUids.slice()
            : [];
          if (!nextUids.includes(uid)) nextUids.push(uid);
          ordPatch.groupMemberUids = nextUids;
        }
        await svuFirestore.collection("orders").doc(ord.id).update(ordPatch);
        ordersLinked += 1;
      }

      log(
        "  ↳ تم ترحيل ملف " +
          stu.fullName +
          " وحذف كلمة المرور النصية وربط " +
          stuOrders.length +
          " طلب.",
      );
    }

    try {
      await svuFirestore
        .collection("payment_settings")
        .doc("catalog")
        .update({ admins: firebase.firestore.FieldValue.delete() });
      log("✓ تم فصل وحذف مصفوفة admins من مستند catalog العام نهائياً.");
    } catch (catErr) {
      log("معلومة: مستند catalog نظيف بالفعل من مصفوفة admins.");
    }

    try {
      const founderEmail = String(
        svuAuth.currentUser.email || "",
      ).toLowerCase();
      const founderUser =
        (SVU_ADMIN_AUTH.getCurrentAdmin() &&
          SVU_ADMIN_AUTH.getCurrentAdmin().username) ||
        founderEmail.split("@")[0];
      await svuFirestore.collection("admins").doc(founderUid).set(
        {
          id: founderUid,
          authUid: founderUid,
          email: founderEmail,
          username: founderUser,
          isFounder: true,
          isOwner: true,
          active: true,
        },
        { merge: true },
      );
      await _writeLoginIndexEntry(
        _makeLoginIndexKey("adm", founderUser),
        founderEmail,
        { role: "admin" },
      );
      log("✓ تم توثيق حساب المالك المؤسّس وحمايته في admins/" + founderUid);
    } catch (e) {}

    return {
      ok: true,
      migratedCount: migratedCount,
      ordersLinked: ordersLinked,
      deletedUnselected: deletedUnselected,
    };
  },
};

/* =========================================================
   النسخ الاحتياطي والاستعادة الكاملة (حصري للمالك المؤسّس - SVU_BACKUP v3)
   ========================================================= */
const SVU_BACKUP = {
  buildBackupObject() {
    return {
      schemaVersion: "svu-backup-v3",
      exportedAt: new Date().toISOString(),
      exportedBy: SVU_ADMIN_AUTH.getCurrentAdmin()
        ? SVU_ADMIN_AUTH.getCurrentAdmin().name
        : "Owner",
      catalog: SVU_CATALOG.getSnapshot(),
      admins: JSON.parse(JSON.stringify(_adminsCache)),
      paymentSettings: SVU_PAYMENT_SETTINGS.get(),
      appStats: SVU_APP_STATS.get(),
      students: JSON.parse(JSON.stringify(_studentsCache)),
      orders: JSON.parse(JSON.stringify(_ordersCache)),
      adminNotifications: JSON.parse(JSON.stringify(_adminNotificationsCache)),
      studentNotifications: JSON.parse(
        JSON.stringify(_studentNotificationsCache),
      ),
      v2Content: JSON.parse(JSON.stringify(_v2ContentCache)),
      v2Exams: JSON.parse(JSON.stringify(_v2ExamsCache)),
      v2Portfolio: JSON.parse(JSON.stringify(_v2PortfolioCache)),
      v2Community: JSON.parse(JSON.stringify(_v2CommunityCache)),
      v3Glossary: JSON.parse(JSON.stringify(_v3GlossaryCache)),
      v3Maintenance: JSON.parse(JSON.stringify(_v3MaintenanceCache)),
      customQuotes: JSON.parse(JSON.stringify(_customQuotesCache)),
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
    SVU_V3_MANAGER.markBackupDone().catch(function () {});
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
    if (
      !parsed ||
      !["svu-backup-v1", "svu-backup-v2", "svu-backup-v3"].includes(
        parsed.schemaVersion,
      )
    ) {
      return {
        ok: false,
        error: "ملف النسخة الاحتياطية غير صالح أو بصيغة غير مدعومة.",
      };
    }
    if (!svuFirestore) {
      return { ok: false, error: "لا يوجد اتصال بقاعدة البيانات حالياً." };
    }

    try {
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
      if (Array.isArray(parsed.students)) {
        await Promise.all(
          parsed.students.map(function (stu) {
            if (!stu || !stu.id) return Promise.resolve();
            const copy = Object.assign({}, stu);
            delete copy.password;
            return svuFirestore.collection("students").doc(stu.id).set(copy);
          }),
        );
      }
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
      if (parsed.v2Content) await SVU_V2_MANAGER.saveContent(parsed.v2Content);
      if (parsed.v2Exams) await SVU_V2_MANAGER.saveExamsData(parsed.v2Exams);
      if (Array.isArray(parsed.v2Portfolio)) {
        await SVU_V2_MANAGER.savePortfolio(parsed.v2Portfolio);
      }
      if (parsed.v2Community) {
        await SVU_V2_MANAGER.saveCommunity(parsed.v2Community);
      }
      if (Array.isArray(parsed.v3Glossary)) {
        await SVU_V3_MANAGER.saveGlossary(parsed.v3Glossary);
      }
      if (parsed.v3Maintenance) {
        await SVU_V3_MANAGER.saveMaintenance(
          Object.assign({}, parsed.v3Maintenance, { _skipAudit: true }),
        );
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
   حاسبة السعر التلقائية (الحسم العام + الفرع + الطالب + رتبة الولاء + الكوبون + المحفظة)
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
      loyaltyDiscount: 0,
      couponDiscount: 0,
      couponCode: "",
      couponLabel: "",
      discount: 0,
      walletUsed: 0,
      finalPrice: 0,
      payableNow: 0,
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
      isUrgent = true;
      urgentFee = opts.useFreeUrgent ? 0 : configuredUrgentFee;
    }
  }

  const grossBeforeDiscounts = basePrice + urgentFee;
  const student = opts.student || null;

  let personalDiscount = 0;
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

  let loyaltyDiscount = 0;
  let loyaltyTierName = "";
  if (
    student &&
    SVU_FEATURES.isEnabled("loyaltyRanks") &&
    SVU_CONFIG.loyaltyDiscountsEnabled === true
  ) {
    const rank = getStudentLoyaltyRank(student);
    if (rank && rank.tier && Number(rank.tier.discountPercent || 0) > 0) {
      loyaltyTierName = rank.tier.name;
      loyaltyDiscount = Math.round(
        (grossBeforeDiscounts * Number(rank.tier.discountPercent)) / 100,
      );
    }
  }

  const subtotalBeforeCoupon = Math.max(
    0,
    grossBeforeDiscounts -
      programDiscount -
      globalDiscount -
      personalDiscount -
      loyaltyDiscount,
  );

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
    programDiscount +
    globalDiscount +
    personalDiscount +
    loyaltyDiscount +
    couponDiscount;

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
  if (loyaltyDiscount > 0 && loyaltyTierName) {
    notes.push("خصم رتبة الولاء (" + loyaltyTierName + ")");
  }
  if (couponDiscount > 0 && couponLabel) {
    notes.push(couponLabel);
  }

  const offerNote =
    notes.join(" • ") || (totalDiscount > 0 ? "حسم مفعّل من إدارة المنصة" : "");

  const finalPrice = Math.max(0, grossBeforeDiscounts - totalDiscount);

  let walletUsed = 0;
  if (
    opts.useWallet &&
    student &&
    SVU_FEATURES.isEnabled("studentWallet") &&
    Number(student.walletBalance || 0) > 0
  ) {
    walletUsed = Math.min(finalPrice, Number(student.walletBalance || 0));
  }

  const payableNow = Math.max(0, finalPrice - walletUsed);
  const usdEquivalent = SVU_CONFIG.exchangeRateEnabled
    ? convertSypToUsd(payableNow)
    : 0;

  return {
    basePrice: basePrice,
    urgentFee: urgentFee,
    programDiscount: programDiscount,
    globalDiscount: globalDiscount,
    personalDiscount: personalDiscount,
    loyaltyDiscount: loyaltyDiscount,
    couponDiscount: couponDiscount,
    couponCode: couponCode,
    couponLabel: couponLabel,
    discount: totalDiscount,
    walletUsed: walletUsed,
    finalPrice: finalPrice,
    payableNow: payableNow,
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
   شريط مراقبة الاتصال بالإنترنت والشبكات الضعيفة 3G (Offline & 3G Banner)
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
      "<span>تعمل الآن بدون إنترنت — بياناتك وأدواتك الأكاديمية متاحة، وستتم المزامنة تلقائياً عند العودة</span>";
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
   محرك الصوت والنغمات والتنبيه اللحظي داخل التطبيق (Web Audio API)
   ========================================================= */
let _svuAudioCtx = null;
let _svuLastAlertStamp = 0;

function _getSvuAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!_svuAudioCtx) {
    _svuAudioCtx = new AudioCtx();
  }
  if (_svuAudioCtx.state === "suspended") {
    _svuAudioCtx.resume().catch(function () {});
  }
  return _svuAudioCtx;
}

function _unlockSvuAudio() {
  try {
    const ctx = _getSvuAudioCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(function () {});
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch (e) {}
}

["pointerdown", "touchstart", "click", "keydown"].forEach(function (evtName) {
  window.addEventListener(evtName, _unlockSvuAudio, {
    once: true,
    passive: true,
  });
});

const SVU_SOUND_ALERTS = {
  KEY: "svu_sound_alerts_v1",
  isEnabled() {
    try {
      return localStorage.getItem(this.KEY) !== "0";
    } catch (e) {
      return true;
    }
  },
  setEnabled(val) {
    try {
      localStorage.setItem(this.KEY, val ? "1" : "0");
    } catch (e) {}
  },
  enableAndTest() {
    this.setEnabled(true);
    _unlockSvuAudio();
    svuVibrate([60, 40, 90]);
    playNotificationSound("notif", true);
  },
};

function playNotificationSound(type, forcePlay) {
  if (!forcePlay && !SVU_SOUND_ALERTS.isEnabled()) return;
  const soundType = type || "status";
  try {
    const ctx = _getSvuAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime + 0.02;

    const playNote = function (freq, startOffset, duration, volume, wave) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave || "triangle";
      osc.frequency.setValueAtTime(freq, now + startOffset);

      const peak = typeof volume === "number" ? volume : 0.32;
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(peak, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + startOffset + duration,
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (soundType === "order") {
      playNote(880, 0.0, 0.14, 0.36, "triangle");
      playNote(1174.66, 0.13, 0.16, 0.36, "triangle");
      playNote(1318.51, 0.27, 0.24, 0.38, "sine");
      playNote(880, 0.55, 0.14, 0.34, "triangle");
      playNote(1318.51, 0.69, 0.28, 0.38, "sine");
    } else if (soundType === "notif" || soundType === "status") {
      playNote(659.25, 0.0, 0.16, 0.34, "triangle");
      playNote(987.77, 0.12, 0.26, 0.36, "sine");
      playNote(1318.51, 0.24, 0.32, 0.24, "sine");
    } else if (soundType === "success") {
      playNote(523.25, 0.0, 0.14, 0.32, "triangle");
      playNote(659.25, 0.11, 0.14, 0.34, "triangle");
      playNote(783.99, 0.22, 0.16, 0.36, "sine");
      playNote(1046.5, 0.34, 0.32, 0.36, "sine");
    } else if (soundType === "error") {
      playNote(280, 0.0, 0.18, 0.3, "sawtooth");
      playNote(210, 0.16, 0.24, 0.28, "sawtooth");
    }
  } catch (e) {}
}

function _initRealtimeInAppAlerts() {
  if (window._svuRealtimeAlertsBound) return;
  window._svuRealtimeAlertsBound = true;

  window.addEventListener("svu:student-notifications-updated", function (e) {
    const added = (e && e.detail && e.detail.added) || [];
    if (!added.length) return;
    const stu = SVU_AUTH.getCurrentStudent();
    if (!stu) return;

    const myNotifs = SVU_NOTIFICATIONS.getNotificationsForStudent(stu);
    const mineNew = added.filter(function (n) {
      return myNotifs.some(function (m) {
        return m.id === n.id;
      });
    });
    if (!mineNew.length) return;

    const latest = mineNew[0];
    if (Date.now() - _svuLastAlertStamp > 1200) {
      _svuLastAlertStamp = Date.now();
      svuVibrate([90, 50, 120]);
      playNotificationSound("notif");
      showToast(latest.message || "", "info", latest.title || "إشعار جديد");
      SVU_PUSH.sendSystemNotification(
        latest.title || "إشعار جديد",
        latest.message || "",
        latest.url || "./student-dashboard.html",
        false,
      );
    }
  });

  window.addEventListener("svu:orders-updated", function (e) {
    const d = (e && e.detail) || {};
    if (d.isLocal) return;

    const adm = SVU_ADMIN_AUTH.getCurrentAdmin();
    if (adm && Array.isArray(d.addedOrders) && d.addedOrders.length > 0) {
      const ord = d.addedOrders[0];
      _svuLastAlertStamp = Date.now();
      svuVibrate([130, 70, 130, 70, 180]);
      playNotificationSound("order");
      showToast(
        "طلب جديد " + ord.id + " من " + (ord.studentName || "طالب"),
        "warning",
        "وصل طلب جديد!",
      );
      SVU_PUSH.sendSystemNotification(
        "وصل طلب جديد " + ord.id,
        (ord.studentName || "") + " — " + (ord.courseCode || ""),
        "./admin.html",
        true,
      );
      return;
    }

    const stu = SVU_AUTH.getCurrentStudent();
    if (stu && Array.isArray(d.statusChanges) && d.statusChanges.length > 0) {
      const ch = d.statusChanges[0];
      if (Date.now() - _svuLastAlertStamp > 1200) {
        _svuLastAlertStamp = Date.now();
        showStatusPopupNotification(ch.newStatus, ch.order.id);
      }
    }
  });
}

_initRealtimeInAppAlerts();

/* =========================================================
   نظام الإشعارات الداخلية المنبثقة (Toast)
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

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initNetworkStatusBanner);
} else {
  initNetworkStatusBanner();
}

SVU_CLOUD.ready = SVU_CLOUD.init();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker
      .register("./sw.js")
      .then(function (reg) {
        if (reg && reg.waiting) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }
      })
      .catch(function (err) {
        console.log("PWA ServiceWorker skipped:", err);
      });
  });
}

/* =========================================================
   إدارة زر الرجوع وإيماءة السحب على الموبايل وتطبيق الـ APK
   ========================================================= */
(function initSvuMobileBackHandler() {
  const isMobileOrApp =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    /Android|iPhone|iPad|Mobile|wv/i.test(navigator.userAgent);
  if (!isMobileOrApp) return;

  const path = (location.pathname || "").toLowerCase();
  const isHomePage =
    path === "/" ||
    path.endsWith("/index.html") ||
    path.endsWith("/academic-advisor-a/") ||
    path.endsWith("/academic-advisor-a");

  let _closingViaBack = false;
  let _ignoreNextPop = false;
  let _lastBackPressAt = 0;
  let _guardReady = false;

  const ensureHomeGuard = () => {
    if (!isHomePage) return;
    if (history.state?.svuGuard || history.state?.svuOverlay) return;
    try {
      if (!history.state?.svuBase) {
        history.replaceState({ svuBase: true }, "", location.href);
      }
      history.pushState({ svuGuard: true }, "", location.href);
      _guardReady = true;
    } catch {}
  };

  const ensureSubpageGuard = () => {
    if (isHomePage) return;
    if (history.length <= 1 && !history.state?.svuSubGuard) {
      try {
        history.replaceState({ svuSubBase: true }, "", location.href);
        history.pushState({ svuSubGuard: true }, "", location.href);
      } catch {}
    }
  };

  const pushOverlayState = (tag) => {
    try {
      history.pushState({ svuOverlay: tag || "modal" }, "", location.href);
    } catch {}
  };

  const popOverlayStateIfManual = (tag) => {
    if (_closingViaBack) {
      _closingViaBack = false;
      return;
    }
    if (
      history.state?.svuOverlay &&
      (!tag || history.state.svuOverlay === tag)
    ) {
      _ignoreNextPop = true;
      history.back();
    }
  };

  ensureHomeGuard();
  ensureSubpageGuard();
  const armOnce = () => {
    if (!_guardReady) ensureHomeGuard();
    window.removeEventListener("pointerdown", armOnce);
  };
  window.addEventListener("pointerdown", armOnce, { passive: true });

  document.addEventListener("shown.bs.modal", () => pushOverlayState("modal"));
  document.addEventListener("hidden.bs.modal", () =>
    popOverlayStateIfManual("modal"),
  );
  document.addEventListener("shown.bs.offcanvas", () =>
    pushOverlayState("offcanvas"),
  );
  document.addEventListener("hidden.bs.offcanvas", () =>
    popOverlayStateIfManual("offcanvas"),
  );

  const watchSmartBot = () => {
    const botPanel = document.getElementById("svuSmartBotPanel");
    if (!botPanel || botPanel.dataset.backWatched) return;
    botPanel.dataset.backWatched = "1";
    let wasOpen = !botPanel.classList.contains("d-none");

    new MutationObserver(() => {
      const isOpen = !botPanel.classList.contains("d-none");
      if (isOpen && !wasOpen) {
        pushOverlayState("bot");
      } else if (!isOpen && wasOpen) {
        popOverlayStateIfManual("bot");
      }
      wasOpen = isOpen;
    }).observe(botPanel, { attributes: true, attributeFilter: ["class"] });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watchSmartBot);
  } else {
    watchSmartBot();
  }

  window.addEventListener("popstate", (e) => {
    if (_ignoreNextPop) {
      _ignoreNextPop = false;
      return;
    }

    const botPanel = document.getElementById("svuSmartBotPanel");
    if (botPanel && !botPanel.classList.contains("d-none")) {
      _closingViaBack = true;
      botPanel.classList.add("d-none");
      return;
    }

    const openModals = document.querySelectorAll(".modal.show");
    if (openModals.length > 0 && window.bootstrap?.Modal) {
      const topModal = openModals[openModals.length - 1];
      _closingViaBack = true;
      window.bootstrap.Modal.getInstance(topModal)?.hide();
      return;
    }

    const openOffcanvas = document.querySelectorAll(".offcanvas.show");
    if (openOffcanvas.length > 0 && window.bootstrap?.Offcanvas) {
      const topOff = openOffcanvas[openOffcanvas.length - 1];
      _closingViaBack = true;
      window.bootstrap.Offcanvas.getInstance(topOff)?.hide();
      return;
    }

    if (!isHomePage && e.state?.svuSubBase) {
      location.replace("index.html");
      return;
    }

    if (isHomePage && e.state?.svuBase) {
      const now = Date.now();
      if (now - _lastBackPressAt < 2200) {
        history.back();
        return;
      }
      _lastBackPressAt = now;
      if (typeof svuVibrate === "function") svuVibrate(20);
      if (typeof showToast === "function") {
        showToast("اضغط رجوع مرة أخرى للخروج من التطبيق", "info");
      }
      try {
        history.pushState({ svuGuard: true }, "", location.href);
      } catch {}
    }
  });
})();
/* === نهاية ملف assets/js/data.js (الإصدار v3.0 المحصّن الكامل) === */