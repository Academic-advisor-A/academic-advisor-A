# مشروع منصة خدمات الجامعة الافتراضية (SVU Services Platform)

## 1. هيكلية ملفات المشروع (Folder Structure)

```text
virtual-university-services-platform/
│
├── README.md                   # ملف التوثيق وخطة المشروع
├── index.html                  # الصفحة الرئيسية (Landing Page)
│
├── pages/                      # مجلد الصفحات الفرعية
│   ├── order-request.html      # صفحة تقديم الطلب وحاسبة السعر
│   ├── student-dashboard.html  # لوحة متابعة طلبات الطالب
│   └── admin/                  # مجلد خاص بشاشات الأدمن
│       ├── admin-home.html     # إحصائيات الأدمن الرئيسية
│       ├── admin-orders.html   # جدول إدارة الطلبات الواردة
│       └── admin-payments.html # شاشة مراجعة وتأكيد الدفعات
│
└── assets/                     # مجلد الملفات المساعدة
    ├── css/
    │   └── style.css           # ملف التنسيقات المخصص
    ├── js/
    │   ├── main.js             # الأكواد التفاعلية العامة
    │   ├── calculator.js       # كود حاسبة السعر التلقائية والخصومات
    │   └── admin.js            # أكواد التحكم الخاصة بلوحة الأدمن
    └── images/                 # الشعار والصور التوضيحية
```
