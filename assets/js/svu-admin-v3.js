/* =========================================================
   منصة المرشد الأكاديمي (SVU) - محرّك لوحة التحكم الاحترافي v3.0
   (assets/js/svu-admin-v3.js) — الجزء 1 من 4
   يشمل: البنية المشتركة + التنسيقات + القفل السريع PIN +
   إضافة الطلب اليدوي والرابط السحري + بوابة فحص الجودة الإجبارية
   ========================================================= */

const SVU_ADMIN_V3 = (window.SVU_ADMIN_V3 = window.SVU_ADMIN_V3 || {});

(function initAdminV3Part1(V3) {
  "use strict";

  const PIN_LOCKED_SESSION_KEY = "svu_admin_pin_locked_v3";

  const U = {
    esc(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    },

    admin() {
      return typeof SVU_ADMIN_AUTH !== "undefined" &&
        SVU_ADMIN_AUTH.getCurrentAdmin
        ? SVU_ADMIN_AUTH.getCurrentAdmin()
        : null;
    },

    isOwner() {
      return typeof SVU_ADMIN_AUTH !== "undefined" && SVU_ADMIN_AUTH.isOwner();
    },

    isFounder() {
      return (
        typeof SVU_ADMIN_AUTH !== "undefined" && SVU_ADMIN_AUTH.isFounder()
      );
    },

    hasPerm(key) {
      return (
        typeof SVU_ADMIN_AUTH !== "undefined" &&
        SVU_ADMIN_AUTH.hasPermission(key)
      );
    },

    isFeatureOn(key) {
      if (typeof SVU_FEATURES !== "undefined" && SVU_FEATURES.isEnabled) {
        return SVU_FEATURES.isEnabled(key);
      }
      return true;
    },

    fmtSyp(n) {
      if (typeof formatPrice === "function") return formatPrice(n);
      const cur =
        (typeof SVU_CONFIG !== "undefined" && SVU_CONFIG.currency) || "ل.س";
      return Number(n || 0).toLocaleString("en-US") + " " + cur;
    },

    fmtDual(n) {
      if (typeof formatDualPriceHtml === "function") {
        return formatDualPriceHtml(n);
      }
      return this.fmtSyp(n);
    },

    fmtDate(iso) {
      if (typeof formatArabicDate === "function") return formatArabicDate(iso);
      return iso || "—";
    },

    fmtDateTime(iso) {
      if (typeof formatArabicDateTime === "function") {
        return formatArabicDateTime(iso);
      }
      return iso || "—";
    },

    toast(msg, type, title) {
      if (typeof showToast === "function") {
        showToast(msg, type || "info", title);
      }
    },

    copy(text, msg) {
      if (typeof svuCopyText === "function") {
        svuCopyText(text, msg || "تم النسخ بنجاح!");
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(String(text || "")).catch(function () {});
      }
    },

    readImageFile(file) {
      return new Promise(function (resolve) {
        if (!file) return resolve("");
        const reader = new FileReader();
        reader.onload = function (ev) {
          const raw = (ev && ev.target && ev.target.result) || "";
          if (!raw) return resolve("");
          const img = new Image();
          img.onload = function () {
            try {
              const maxDim = 920;
              let w = img.width;
              let h = img.height;
              if (w > maxDim || h > maxDim) {
                const ratio = Math.min(maxDim / w, maxDim / h);
                w = Math.round(w * ratio);
                h = Math.round(h * ratio);
              }
              const c = document.createElement("canvas");
              c.width = w;
              c.height = h;
              c.getContext("2d").drawImage(img, 0, 0, w, h);
              resolve(c.toDataURL("image/jpeg", 0.78));
            } catch (e) {
              resolve(raw);
            }
          };
          img.onerror = function () {
            resolve(raw);
          };
          img.src = raw;
        };
        reader.onerror = function () {
          resolve("");
        };
        reader.readAsDataURL(file);
      });
    },

    ensureModal(id, contentHtml, sizeClass) {
      let el = document.getElementById(id);
      if (!el) {
        el = document.createElement("div");
        el.id = id;
        el.className = "modal fade";
        el.tabIndex = -1;
        el.innerHTML =
          '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable ' +
          (sizeClass || "modal-lg") +
          '">' +
          '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
          contentHtml +
          "</div></div>";
        document.body.appendChild(el);
      }
      return el;
    },

    serviceName(orderOrKey) {
      if (orderOrKey && typeof orderOrKey === "object") {
        if (orderOrKey.customServiceTitle) return orderOrKey.customServiceTitle;
        orderOrKey = orderOrKey.service;
      }
      return typeof SVU_SERVICES !== "undefined" && SVU_SERVICES[orderOrKey]
        ? SVU_SERVICES[orderOrKey].name
        : orderOrKey || "خدمة أكاديمية";
    },

    programName(key) {
      return typeof SVU_PROGRAMS !== "undefined" && SVU_PROGRAMS[key]
        ? SVU_PROGRAMS[key].name
        : key || "—";
    },
  };

  V3._util = U;

  /* =========================================================
     1. تنسيقات مركز التحكم v3.0 (متوافقة مع الوضع النهاري والليلي)
     ========================================================= */
  function injectAdminV3Styles() {
    if (document.getElementById("svuAdminV3Styles")) return;
    const style = document.createElement("style");
    style.id = "svuAdminV3Styles";
    style.textContent = `
      .adm-v3-card {
        background-color: var(--surface, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 16px;
        padding: 16px;
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
      }

      body.dark-mode .adm-v3-card {
        background-color: var(--surface, #111c2e);
        border-color: #293852;
      }

      .adm-v3-soft-box {
        background-color: var(--surface-alt, #f8fafc);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 13px;
        padding: 12px 14px;
      }

      body.dark-mode .adm-v3-soft-box {
        background-color: var(--surface-alt, #18263d);
        border-color: #334155;
      }

      /* شاشة القفل السريع PIN */
      .adm-pin-overlay {
        position: fixed;
        inset: 0;
        z-index: 10050;
        background: rgba(11, 25, 44, 0.92);
        backdrop-filter: blur(12px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }

      .adm-pin-card {
        width: min(380px, 100%);
        background: linear-gradient(155deg, #0f2942 0%, #163a5f 100%);
        border: 1.5px solid rgba(245, 158, 11, 0.45);
        border-radius: 22px;
        padding: 28px 24px;
        color: #ffffff;
        text-align: center;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
      }

      /* خريطة الضغط الحرارية 14 يوم */
      .adm-heatmap-grid {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        gap: 8px;
      }

      @media (max-width: 767.98px) {
        .adm-heatmap-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      .adm-heat-cell {
        border-radius: 13px;
        padding: 10px 8px;
        text-align: center;
        border: 1px solid transparent;
        cursor: pointer;
        transition: transform 0.15s ease;
      }

      .adm-heat-cell:hover {
        transform: translateY(-2px);
      }

      .adm-heat-calm {
        background: rgba(22, 163, 74, 0.1);
        border-color: rgba(22, 163, 74, 0.3);
      }

      .adm-heat-busy {
        background: rgba(245, 158, 11, 0.15);
        border-color: rgba(245, 158, 11, 0.45);
      }

      .adm-heat-red {
        background: rgba(220, 38, 38, 0.16);
        border-color: rgba(220, 38, 38, 0.5);
      }

      /* إطار الموبايل الحي */
      .adm-sandbox-phone {
        width: 340px;
        max-width: 100%;
        height: 640px;
        border-radius: 34px;
        border: 10px solid #0f172a;
        background: #0f172a;
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.35);
        overflow: hidden;
        position: relative;
        margin: 0 auto;
      }

      .adm-sandbox-notch {
        position: absolute;
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 120px;
        height: 18px;
        background: #0f172a;
        border-bottom-left-radius: 12px;
        border-bottom-right-radius: 12px;
        z-index: 5;
      }

      .adm-sandbox-phone iframe {
        width: 100%;
        height: 100%;
        border: 0;
        background: #ffffff;
      }

      /* أزرار شريط الوصول السريع v3.0 */
      .adm-v3-quickbar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }

      .adm-v3-tile-btn {
        background-color: var(--surface, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 14px;
        padding: 12px;
        text-align: right;
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        gap: 6px;
        color: var(--text-dark, #0f172a);
        transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
      }

      .adm-v3-tile-btn:hover {
        transform: translateY(-2px);
        border-color: #f59e0b;
        box-shadow: 0 8px 20px rgba(15, 41, 66, 0.08);
      }

      body.dark-mode .adm-v3-tile-btn {
        background-color: var(--surface, #111c2e);
        border-color: #293852;
        color: #f1f5f9;
      }

      .adm-v3-badge-dot {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.1rem;
        color: #ffffff;
        flex-shrink: 0;
      }
    `;
    document.head.appendChild(style);
  }

  /* =========================================================
     2. القفل السريع للوحة برمز PIN (Alt + L)
     ========================================================= */
  const PinLock = {
    hasPin(admObj) {
      const adm = admObj || U.admin();
      if (!adm) return false;
      if (adm.quickPinHash) return true;
      try {
        return Boolean(localStorage.getItem("svu_admin_pin_hash_" + adm.id));
      } catch (e) {
        return false;
      }
    },

    lockScreen() {
      const adm = U.admin();
      if (!adm) return;
      if (!this.hasPin(adm)) {
        this.openSetupModal(true);
        return;
      }

      try {
        sessionStorage.setItem(PIN_LOCKED_SESSION_KEY, "1");
      } catch (e) {}

      if (document.getElementById("admQuickPinOverlay")) return;
      const overlay = document.createElement("div");
      overlay.id = "admQuickPinOverlay";
      overlay.className = "adm-pin-overlay";
      overlay.innerHTML =
        '<div class="adm-pin-card">' +
        '<div class="mx-auto mb-3 rounded-4 d-flex align-items-center justify-content-center" style="width:64px;height:64px;background:rgba(245,158,11,0.18);border:1.5px solid #f59e0b;color:#f59e0b;font-size:1.8rem;">' +
        '<i class="bi bi-shield-lock-fill"></i></div>' +
        '<h5 class="fw-bold mb-1">اللوحة مقفولة مؤقتاً</h5>' +
        '<div class="small opacity-75 mb-3">' +
        U.esc(adm.name) +
        " — أدخل رمز PIN لمتابعة عملك</div>" +
        '<form id="admPinUnlockForm">' +
        '<input type="password" inputmode="numeric" maxlength="6" id="admPinUnlockInput" class="form-control form-control-lg text-center fw-bold mb-2" dir="ltr" placeholder="••••" autocomplete="off" required />' +
        '<div id="admPinUnlockErr" class="small text-warning fw-bold mb-2 d-none"></div>' +
        '<div class="d-grid gap-2 mt-3">' +
        '<button type="submit" class="btn btn-warning text-dark fw-bold py-2 rounded-3"><i class="bi bi-unlock-fill me-1"></i>فتح اللوحة</button>' +
        '<button type="button" id="admPinForceLogoutBtn" class="btn btn-link text-light opacity-75 btn-sm text-decoration-none">نسيت الرمز؟ تسجيل الخروج الكامل</button>' +
        "</div></form></div>";

      document.body.appendChild(overlay);
      const inp = document.getElementById("admPinUnlockInput");
      setTimeout(function () {
        inp?.focus();
      }, 100);

      document
        .getElementById("admPinUnlockForm")
        ?.addEventListener("submit", async function (e) {
          e.preventDefault();
          const errEl = document.getElementById("admPinUnlockErr");
          errEl.classList.add("d-none");
          const val = (inp?.value || "").trim();
          const ok = await SVU_ADMIN_AUTH.verifyMyQuickPin(val);
          if (ok) {
            try {
              sessionStorage.removeItem(PIN_LOCKED_SESSION_KEY);
            } catch (err) {}
            overlay.remove();
            if (typeof playNotificationSound === "function") {
              playNotificationSound("success");
            }
          } else {
            errEl.textContent = "رمز PIN غير صحيح، حاول مجدداً.";
            errEl.classList.remove("d-none");
            if (inp) {
              inp.value = "";
              inp.focus();
            }
            if (typeof playNotificationSound === "function") {
              playNotificationSound("error");
            }
          }
        });

      document
        .getElementById("admPinForceLogoutBtn")
        ?.addEventListener("click", async function () {
          try {
            sessionStorage.removeItem(PIN_LOCKED_SESSION_KEY);
          } catch (err) {}
          await SVU_ADMIN_AUTH.logout();
          window.location.reload();
        });
    },

    openSetupModal(lockAfterSave) {
      const adm = U.admin();
      if (!adm) return;
      const alreadyHas = this.hasPin(adm);

      const modalEl = U.ensureModal(
        "admV3PinSetupModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-key-fill text-warning me-2"></i>إعداد القفل السريع برمز PIN</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-4">' +
          '<p class="small text-muted mb-3">يسمح لك رمز PIN بقفل شاشة لوحة التحكم فوراً عبر زر القفل أو اختصار <code>Alt + L</code> عند ابتعادك عن اللابتوب دون فقدان عملك.</p>' +
          '<form id="admV3PinSetupForm">' +
          '<div class="mb-3">' +
          '<label class="form-label small fw-bold">رمز PIN الجديد (4 إلى 6 أرقام)</label>' +
          '<input type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" id="admPinNewInput" class="form-control text-center fw-bold" dir="ltr" placeholder="مثال: 2026" required />' +
          "</div>" +
          '<div class="mb-3">' +
          '<label class="form-label small fw-bold">تأكيد رمز PIN</label>' +
          '<input type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" id="admPinConfirmInput" class="form-control text-center fw-bold" dir="ltr" placeholder="أعد إدخال الرمز" required />' +
          "</div>" +
          '<div class="d-grid gap-2">' +
          '<button type="submit" class="btn btn-primary fw-bold rounded-3">حفظ رمز القفل السريع</button>' +
          '<button type="button" id="admPinDisableBtn" class="btn btn-outline-danger btn-sm fw-semibold rounded-3 d-none">إلغاء القفل السريع من حسابي</button>' +
          "</div></form></div>",
        "modal-sm",
      );

      const disableBtn = document.getElementById("admPinDisableBtn");
      if (disableBtn) disableBtn.classList.toggle("d-none", !alreadyHas);

      const form = document.getElementById("admV3PinSetupForm");
      form.onsubmit = async function (e) {
        e.preventDefault();
        const p1 = (
          document.getElementById("admPinNewInput")?.value || ""
        ).trim();
        const p2 = (
          document.getElementById("admPinConfirmInput")?.value || ""
        ).trim();
        if (!/^\d{4,6}$/.test(p1)) {
          return U.toast("أدخل من 4 إلى 6 أرقام فقط.", "warning");
        }
        if (p1 !== p2) {
          return U.toast("رمزا PIN غير متطابقين.", "danger");
        }
        const res = await SVU_ADMIN_AUTH.setMyQuickPin(p1);
        if (!res.ok) return U.toast(res.error || "تعذر الحفظ.", "danger");
        bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        form.reset();
        U.toast(
          "تم حفظ رمز القفل السريع بنجاح (اختصار القفل: Alt + L).",
          "success",
        );
        if (lockAfterSave) {
          setTimeout(function () {
            PinLock.lockScreen();
          }, 220);
        }
      };

      if (disableBtn) {
        disableBtn.onclick = async function () {
          await SVU_ADMIN_AUTH.clearMyQuickPin();
          bootstrap.Modal.getOrCreateInstance(modalEl).hide();
          U.toast("تم تعطيل رمز القفل السريع لحسابك.", "info");
        };
      }

      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },

    initShortcut() {
      if (window._admV3PinKeyBound) return;
      window._admV3PinKeyBound = true;
      document.addEventListener("keydown", function (e) {
        if (!U.admin() || !U.isFeatureOn("adminPinLock")) return;
        if (e.altKey && (e.key === "l" || e.key === "L" || e.code === "KeyL")) {
          e.preventDefault();
          PinLock.lockScreen();
        }
      });

      // إعادة القفل تلقائياً إذا كانت الجلسة مقفولة قبل تحديث الصفحة
      try {
        if (
          sessionStorage.getItem(PIN_LOCKED_SESSION_KEY) === "1" &&
          U.admin()
        ) {
          setTimeout(function () {
            PinLock.lockScreen();
          }, 300);
        }
      } catch (e) {}
    },
  };

  V3.pinLock = PinLock;

  /* =========================================================
     3. إضافة طلب يدوي / واتساب لطلاب خارج التطبيق + الرابط السحري
     ========================================================= */
  const ManualOrder = {
    openModal() {
      if (!U.admin()) return;

      const progOpts = Object.entries(SVU_PROGRAMS || {})
        .map(function (e) {
          return (
            '<option value="' +
            U.esc(e[0]) +
            '">' +
            U.esc(e[1].name) +
            "</option>"
          );
        })
        .join("");

      const srvOpts = Object.entries(SVU_SERVICES || {})
        .map(function (e) {
          return (
            '<option value="' +
            U.esc(e[0]) +
            '" data-price="' +
            Number(e[1].basePrice || 0) +
            '">' +
            U.esc(e[1].name) +
            " (" +
            U.fmtSyp(e[1].basePrice) +
            ")</option>"
          );
        })
        .join("");

      const payOpts = Object.entries(SVU_PAYMENT_METHODS || {})
        .map(function (e) {
          return (
            '<option value="' +
            U.esc(e[0]) +
            '">' +
            U.esc(e[1].name) +
            "</option>"
          );
        })
        .join("");

      const adminsOpts = ['<option value="">— بدون إسناد حالياً —</option>']
        .concat(
          SVU_ADMIN_AUTH.getActiveAdmins().map(function (a) {
            return (
              '<option value="' +
              U.esc(a.id) +
              '">' +
              U.esc(a.name) +
              (a.isFounder ? " (المالك)" : "") +
              "</option>"
            );
          }),
        )
        .join("");

      const modalEl = U.ensureModal(
        "admV3ManualOrderModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-whatsapp text-warning me-2"></i>إضافة طلب يدوي / واتساب (لطلاب خارج التطبيق)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div id="moFormWrap">' +
          '<div class="alert alert-info border-0 rounded-3 py-2 px-3 small mb-3">' +
          '<i class="bi bi-magic me-1"></i>يدخل هذا الطلب تلقائياً في <strong>الإيرادات، الكانبان، العمولات، والتقارير</strong>، ويولّد رابط متابعة وتقييم فوري يفتحه الطالب بدون حساب أو تطبيق.' +
          "</div>" +
          '<form id="admV3ManualOrderForm">' +
          '<div class="row g-2 mb-3">' +
          '<div class="col-md-6">' +
          '<label class="form-label small fw-bold mb-1">اسم الطالب *</label>' +
          '<input type="text" id="moStudentName" class="form-control form-control-sm" placeholder="مثال: أبو محمد / سارة العلي" required />' +
          "</div>" +
          '<div class="col-md-6">' +
          '<label class="form-label small fw-bold mb-1">رقم الواتساب</label>' +
          '<input type="tel" id="moStudentPhone" class="form-control form-control-sm" dir="ltr" placeholder="9639xxxxxxxx" />' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">الرقم الجامعي (اختياري)</label>' +
          '<input type="text" id="moStudentId" class="form-control form-control-sm" dir="ltr" placeholder="خارج التطبيق" />' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">الفرع الدراسي</label>' +
          '<select id="moProgram" class="form-select form-select-sm"></select>' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">المادة / الرمز *</label>' +
          '<input type="text" id="moCourse" class="form-control form-control-sm" placeholder="مثال: BWP401" required />' +
          "</div>" +
          '<div class="col-md-6">' +
          '<label class="form-label small fw-bold mb-1">الخدمة</label>' +
          '<select id="moService" class="form-select form-select-sm"></select>' +
          "</div>" +
          '<div class="col-md-6">' +
          '<label class="form-label small fw-bold mb-1">عنوان مخصّص للخدمة (اختياري)</label>' +
          '<input type="text" id="moCustomServiceTitle" class="form-control form-control-sm" placeholder="اتركه فارغاً لاستخدام اسم الخدمة" />' +
          "</div>" +
          '<div class="col-6 col-md-4">' +
          '<label class="form-label small fw-bold mb-1">التكلفة الإجمالية (ل.س) *</label>' +
          '<input type="number" id="moPrice" class="form-control form-control-sm fw-bold" dir="ltr" min="0" step="5000" required />' +
          "</div>" +
          '<div class="col-6 col-md-4">' +
          '<label class="form-label small fw-bold mb-1">المبلغ المدفوع الآن (ل.س)</label>' +
          '<input type="number" id="moPaidAmount" class="form-control form-control-sm fw-bold text-success" dir="ltr" min="0" step="5000" value="0" />' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">موعد التسليم</label>' +
          '<input type="date" id="moDeadline" class="form-control form-control-sm" />' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">طريقة الدفع</label>' +
          '<select id="moPayMethod" class="form-select form-select-sm"></select>' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">رقم الإشعار / الحوالة</label>' +
          '<input type="text" id="moPayRef" class="form-control form-control-sm" placeholder="دفع شخصي / رقم الإشعار" />' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">الحالة المبدئية</label>' +
          '<select id="moStatus" class="form-select form-select-sm">' +
          '<option value="pending">استلمنا الطلب</option>' +
          '<option value="paid" selected>تم توثيق الدفع</option>' +
          '<option value="progress">قيد الإنجاز</option>' +
          "</select></div>" +
          '<div class="col-md-6">' +
          '<label class="form-label small fw-bold mb-1">إسناد إلى مشرف / لنفسي</label>' +
          '<select id="moAssignAdmin" class="form-select form-select-sm"></select>' +
          '<div id="moSmartAssignHint" class="small text-primary mt-1"></div>' +
          "</div>" +
          '<div class="col-md-6">' +
          '<label class="form-label small fw-bold mb-1">صورة إشعار الدفع (اختياري — تُفحص تلقائياً)</label>' +
          '<input type="file" id="moReceiptFile" class="form-control form-control-sm" accept="image/*" />' +
          "</div>" +
          '<div class="col-12"><div id="moDupWarnBox" class="alert alert-danger py-2 px-3 small mb-0 d-none"></div></div>' +
          '<div class="col-12">' +
          '<label class="form-label small fw-bold mb-1">تفاصيل وملاحظات</label>' +
          '<textarea id="moDetails" class="form-control form-control-sm" rows="2" placeholder="أي تفاصيل متفق عليها مع الطالب عبر واتساب..."></textarea>' +
          "</div></div>" +
          '<div id="moProfitPreviewBox" class="adm-v3-soft-box small mb-3 d-none"></div>' +
          '<div class="d-grid">' +
          '<button type="submit" id="moSubmitBtn" class="btn btn-primary fw-bold py-2 rounded-3">' +
          '<i class="bi bi-check2-circle me-1"></i>حفظ الطلب وتوليد رابط المتابعة والتقييم' +
          "</button></div></form></div>" +
          '<div id="moSuccessWrap" class="text-center py-2 d-none">' +
          '<div class="mx-auto mb-3 rounded-circle bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center" style="width:64px;height:64px;font-size:2rem;">' +
          '<i class="bi bi-check-circle-fill"></i></div>' +
          '<h5 class="fw-bold mb-1">تمت إضافة الطلب اليدوي بنجاح! <span id="moResOrderId" class="text-primary"></span></h5>' +
          '<p class="small text-muted mb-3">أرسل هذا الرابط السحري للطالب على واتساب ليتابع حالة طلبه خطوة بخطوة ويقيّم الخدمة عند الاكتمال بدون الحاجة لتنزيل التطبيق:</p>' +
          '<div class="input-group input-group-sm mb-3">' +
          '<input type="text" id="moResTrackUrl" class="form-control fw-bold" dir="ltr" readonly />' +
          '<button type="button" id="moCopyTrackUrlBtn" class="btn btn-primary fw-bold px-3"><i class="bi bi-copy me-1"></i>نسخ</button>' +
          "</div>" +
          '<div class="d-grid gap-2">' +
          '<a id="moSendWaTrackBtn" href="#" target="_blank" rel="noopener" class="btn btn-success fw-bold py-2 rounded-3"><i class="bi bi-whatsapp me-1"></i>إرسال رابط المتابعة للطالب عبر واتساب</a>' +
          '<button type="button" id="moAddAnotherBtn" class="btn btn-outline-secondary btn-sm fw-semibold rounded-3">إضافة طلب يدوي آخر</button>' +
          "</div></div></div>",
        "modal-lg",
      );

      // تعبئة القوائم المحدّثة دائماً
      document.getElementById("moProgram").innerHTML = progOpts;
      document.getElementById("moService").innerHTML = srvOpts;
      document.getElementById("moPayMethod").innerHTML =
        payOpts + '<option value="cash">دفع نقدي مباشر</option>';
      document.getElementById("moAssignAdmin").innerHTML = adminsOpts;

      document.getElementById("moFormWrap").classList.remove("d-none");
      document.getElementById("moSuccessWrap").classList.add("d-none");
      document.getElementById("moDupWarnBox").classList.add("d-none");

      const srvSel = document.getElementById("moService");
      const progSel = document.getElementById("moProgram");
      const priceIn = document.getElementById("moPrice");
      const assignSel = document.getElementById("moAssignAdmin");
      const payRefIn = document.getElementById("moPayRef");
      const receiptIn = document.getElementById("moReceiptFile");

      let uploadedReceiptDataUrl = "";
      let uploadedReceiptHash = "";

      const syncPriceFromService = function () {
        const opt = srvSel.options[srvSel.selectedIndex];
        if (opt && opt.dataset.price) {
          priceIn.value = opt.dataset.price;
        }
        updateSmartHintAndProfit();
      };

      const updateSmartHintAndProfit = function () {
        // 1. ترشيح أفضل مشرف من الموزّع الذكي
        const hintEl = document.getElementById("moSmartAssignHint");
        if (hintEl && SVU_ADMIN_AUTH.suggestBestAdminsForOrder) {
          const ranked = SVU_ADMIN_AUTH.suggestBestAdminsForOrder({
            program: progSel.value,
            service: srvSel.value,
          });
          if (ranked.length > 0) {
            const best = ranked[0];
            hintEl.innerHTML =
              '<i class="bi bi-stars text-warning me-1"></i>ترشيح الموزّع الذكي: ' +
              '<button type="button" class="btn btn-link btn-sm p-0 fw-bold text-decoration-none" id="moPickBestAdmBtn">' +
              U.esc(best.admin.name) +
              "</button> (" +
              best.activeCount +
              "/" +
              best.maxActiveOrders +
              " نشط" +
              (best.specialtyMatch ? " • مطابق للاختصاص" : "") +
              ")";
            document
              .getElementById("moPickBestAdmBtn")
              ?.addEventListener("click", function () {
                assignSel.value = best.admin.id;
                updateSmartHintAndProfit();
              });
          }
        }

        // 2. بطاقة هامش الربح الصافي السرية للمالك فقط
        const profBox = document.getElementById("moProfitPreviewBox");
        if (profBox && U.isOwner() && typeof SVU_V3_MANAGER !== "undefined") {
          const price = Number(priceIn.value || 0);
          if (price > 0) {
            const calc = SVU_V3_MANAGER.calculateOrderNetProfit({
              price: price,
              assignedAdminId: assignSel.value,
            });
            profBox.classList.remove("d-none");
            profBox.innerHTML =
              '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
              '<span><i class="bi bi-lock-fill text-warning me-1"></i><strong>الربح الصافي التقديري (للمالك):</strong> ' +
              '<span class="text-success fw-bold">' +
              U.fmtSyp(calc.netProfitSyp) +
              "</span>" +
              (calc.netProfitUsd > 0
                ? ' <span class="badge bg-success ms-1" dir="ltr">≈ ' +
                  formatUsdPrice(calc.netProfitUsd) +
                  "</span>"
                : "") +
              "</span>" +
              '<span class="text-muted">عمولة المشرف: ' +
              U.fmtSyp(calc.adminCommission) +
              " • الهامش: <strong>" +
              calc.marginPercent +
              "%</strong></span></div>";
          } else {
            profBox.classList.add("d-none");
          }
        }
      };

      const checkLiveDuplicate = function () {
        const warnBox = document.getElementById("moDupWarnBox");
        if (!warnBox || typeof SVU_V3_MANAGER === "undefined") return;
        const matches = SVU_V3_MANAGER.findDuplicateReceipt(
          payRefIn.value,
          uploadedReceiptHash,
        );
        if (matches.length > 0) {
          warnBox.innerHTML =
            '<i class="bi bi-shield-exclamation me-1"></i><strong>تحذير تكرار إشعار!</strong> مطابق للطلب <strong>' +
            U.esc(matches[0].order.id) +
            "</strong> (" +
            U.esc(matches[0].order.studentName) +
            ") — " +
            U.esc(matches[0].reasons.join(" + "));
          warnBox.classList.remove("d-none");
        } else {
          warnBox.classList.add("d-none");
        }
      };

      srvSel.onchange = syncPriceFromService;
      progSel.onchange = updateSmartHintAndProfit;
      priceIn.oninput = updateSmartHintAndProfit;
      assignSel.onchange = updateSmartHintAndProfit;
      payRefIn.oninput = checkLiveDuplicate;

      receiptIn.onchange = async function () {
        const file = receiptIn.files && receiptIn.files[0];
        uploadedReceiptDataUrl = file ? await U.readImageFile(file) : "";
        uploadedReceiptHash =
          uploadedReceiptDataUrl && SVU_V3_MANAGER.computeImageHash
            ? await SVU_V3_MANAGER.computeImageHash(uploadedReceiptDataUrl)
            : "";
        checkLiveDuplicate();
      };

      syncPriceFromService();

      const form = document.getElementById("admV3ManualOrderForm");
      form.onsubmit = async function (e) {
        e.preventDefault();
        const btn = document.getElementById("moSubmitBtn");
        const origHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-1"></span>جاري إنشاء الطلب والرابط السحري...';

        try {
          const res = await SVU_DB.createManualOrder({
            studentName: document.getElementById("moStudentName").value,
            phone: document.getElementById("moStudentPhone").value,
            studentId: document.getElementById("moStudentId").value,
            program: progSel.value,
            service: srvSel.value,
            customServiceTitle: document.getElementById("moCustomServiceTitle")
              .value,
            courseCode: document.getElementById("moCourse").value,
            price: Number(priceIn.value || 0),
            paidAmount: Number(
              document.getElementById("moPaidAmount").value || 0,
            ),
            deadline: document.getElementById("moDeadline").value,
            paymentMethod: document.getElementById("moPayMethod").value,
            paymentRef: payRefIn.value,
            status: document.getElementById("moStatus").value,
            assignedAdminId: assignSel.value,
            details: document.getElementById("moDetails").value,
            receiptImage: uploadedReceiptDataUrl,
            receiptHash: uploadedReceiptHash,
          });

          if (!res || !res.ok) {
            U.toast((res && res.error) || "تعذر إنشاء الطلب اليدوي.", "danger");
            return;
          }

          document.getElementById("moFormWrap").classList.add("d-none");
          document.getElementById("moSuccessWrap").classList.remove("d-none");
          document.getElementById("moResOrderId").textContent = res.order.id;
          document.getElementById("moResTrackUrl").value = res.trackUrl;

          document.getElementById("moCopyTrackUrlBtn").onclick = function () {
            U.copy(res.trackUrl, "تم نسخ رابط المتابعة المباشر!");
          };

          const rawPhone = String(res.order.phone || "").replace(/[^\d]/g, "");
          const cleanWa =
            rawPhone.startsWith("09") && rawPhone.length === 10
              ? "963" + rawPhone.slice(1)
              : rawPhone;
          const waText =
            "مرحباً " +
            res.order.studentName +
            " 🌷\nتم تثبيت طلبك رقم *" +
            res.order.id +
            "* لمادة (" +
            res.order.courseCode +
            ") في منصة *" +
            (SVU_CONFIG.brandName || "المرشد الأكاديمي A+") +
            "*.\n\nيمكنك متابعة حالة إنجاز طلبك خطوة بخطوة وتقييم الخدمة لاحقاً مباشرة عبر هذا الرابط (بدون حساب أو تنزيل تطبيق):\n" +
            res.trackUrl;

          document.getElementById("moSendWaTrackBtn").href = cleanWa
            ? "https://wa.me/" + cleanWa + "?text=" + encodeURIComponent(waText)
            : "https://wa.me/?text=" + encodeURIComponent(waText);

          document.getElementById("moAddAnotherBtn").onclick = function () {
            form.reset();
            uploadedReceiptDataUrl = "";
            uploadedReceiptHash = "";
            document.getElementById("moFormWrap").classList.remove("d-none");
            document.getElementById("moSuccessWrap").classList.add("d-none");
            syncPriceFromService();
          };

          if (typeof playNotificationSound === "function") {
            playNotificationSound("success");
          }
          U.toast(
            "تم إدراج الطلب اليدوي " + res.order.id + " بنجاح!",
            "success",
          );
        } finally {
          btn.disabled = false;
          btn.innerHTML = origHtml;
        }
      };

      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },

    getTrackLinkForOrder(order) {
      if (!order || !order.guestToken) return "";
      const base =
        window.location.origin + window.location.pathname.replace(/[^/]*$/, "");
      return base + "track.html?t=" + encodeURIComponent(order.guestToken);
    },
  };

  V3.manualOrder = ManualOrder;
  V3.openManualOrderModal = function () {
    ManualOrder.openModal();
  };

  /* =========================================================
     4. بوابة فحص الجودة الإجبارية للمشرف قبل تسليم الحل (Quality Gate)
     ========================================================= */
  const QUALITY_CHECKLISTS = {
    assignment: [
      "تم التأكد من كتابة الاسم الكامل والرقم الجامعي الصحيح للطالب على الغلاف",
      "تم فحص صيغة الملف والتأكد من فتحه بدون أخطاء أو تشوّه بالخطوط العربية",
      "تم التأكد من مطابقة الحل لجميع مطالب ملف الوظيفة وشروط التوثيق",
      "تم التحقق من خلوّ الحل من الانتحال العلمي أو تشابه القوالب",
    ],
    project: [
      "تم التحقق من عمل المشروع البرمجي/العملي بالكامل بدون أخطاء تشغيل",
      "تمت مراجعة ملف التقرير والتوثيق وترقيم الفهارس والمراجع",
      "تمت مطابقة بيانات الطالب (الاسم، الرقم الجامعي، الفرع، اسم المشرف)",
      "تمت مراجعة ملف العرض التقديمي أو ملفات التسليم المضغوطة",
    ],
    arcgis: [
      "تم التأكد من صحة نظام الإحداثيات والإسقاط الجغرافي (Projection)",
      "تم تضمين عناصر الخريطة الأساسية (مفتاح الخريطة، مقياس الرسم، سهم الشمال)",
      "تم تصدير الخرائط بدقة عالية والتحقق من ملفات المشروع المرفقة",
    ],
    default: [
      "تمت مطابقة بيانات الطالب والرقم الجامعي والمادة بدقة",
      "تمت مراجعة ملف التسليم النهائي والتأكد من سلامة الرابط والفتح",
      "تم تنفيذ جميع الملاحظات الإضافية المطلوبة من الطالب",
    ],
  };

  const QualityGate = {
    getChecklistForService(serviceKey) {
      return QUALITY_CHECKLISTS[serviceKey] || QUALITY_CHECKLISTS.default;
    },

    openGateModal(order, onApproved) {
      const checks = this.getChecklistForService(order && order.service);
      const modalEl = U.ensureModal(
        "admV3QualityGateModal",
        '<div class="modal-header bg-success text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-patch-check-fill text-warning me-2"></i>بوابة فحص الجودة الإجبارية قبل التسليم</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div id="qgOrderSummary" class="adm-v3-soft-box small mb-3"></div>' +
          '<p class="small text-muted mb-2">أكّد البنود التالية قبل تحويل الطلب إلى <strong>«جاهز للتحميل والاستلام»</strong>:</p>' +
          '<div id="qgCheckboxesList" class="d-flex flex-column gap-2 mb-3"></div>' +
          '<div class="d-grid gap-2">' +
          '<button type="button" id="qgApproveBtn" class="btn btn-success fw-bold py-2 rounded-3" disabled>' +
          '<i class="bi bi-check2-all me-1"></i>تأكيد الجودة واعتماد تسليم الطلب' +
          "</button></div></div>",
        "modal-md",
      );

      document.getElementById("qgOrderSummary").innerHTML =
        "<strong>الطلب " +
        U.esc(order.id) +
        "</strong> — " +
        U.esc(order.studentName) +
        " (" +
        U.esc(order.courseCode || "-") +
        ") • " +
        U.esc(U.serviceName(order));

      const listEl = document.getElementById("qgCheckboxesList");
      const approveBtn = document.getElementById("qgApproveBtn");
      approveBtn.disabled = true;

      listEl.innerHTML = checks
        .map(function (txt, idx) {
          return (
            '<label class="d-flex align-items-start gap-2 p-2 px-3 border rounded-3 small" style="cursor:pointer;">' +
            '<input type="checkbox" class="form-check-input mt-1 qg-item-chk" value="' +
            idx +
            '" />' +
            "<span>" +
            U.esc(txt) +
            "</span></label>"
          );
        })
        .join("");

      const allChks = Array.from(listEl.querySelectorAll(".qg-item-chk"));
      allChks.forEach(function (chk) {
        chk.addEventListener("change", function () {
          const allChecked = allChks.every(function (c) {
            return c.checked;
          });
          approveBtn.disabled = !allChecked;
        });
      });

      approveBtn.onclick = function () {
        bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        if (typeof onApproved === "function") {
          onApproved(checks.slice());
        }
      };

      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },

    // ربط بوابة الجودة تلقائياً عند محاولة تحويل أي طلب إلى "done" من لوحة التحكم
    hookOrderCompletionGate() {
      if (
        typeof SVU_DB === "undefined" ||
        typeof SVU_DB.updateOrder !== "function" ||
        SVU_DB._v3QualityGateHooked
      ) {
        return;
      }
      SVU_DB._v3QualityGateHooked = true;
      const origUpdate = SVU_DB.updateOrder.bind(SVU_DB);

      SVU_DB.updateOrder = function (
        orderId,
        updates,
        historyAction,
        customActor,
      ) {
        const isAdminActor = !customActor && Boolean(U.admin());
        const ord = SVU_DB.getOrderById(orderId);
        const transitioningToDone =
          isAdminActor &&
          U.isFeatureOn("adminQualityGate") &&
          updates &&
          updates.status === "done" &&
          ord &&
          ord.status !== "done" &&
          !updates._qualityApproved &&
          !updates._skipAudit;

        if (transitioningToDone) {
          QualityGate.openGateModal(ord, function (checkedList) {
            const approvedUpdates = Object.assign({}, updates, {
              qualityChecks: checkedList,
              qualityVerifiedBy: (U.admin() && U.admin().name) || "المشرف",
              qualityVerifiedAt: new Date().toISOString(),
              _qualityApproved: true,
            });
            origUpdate(
              orderId,
              approvedUpdates,
              historyAction || "اعتماد فحص الجودة وتسليم الطلب",
              customActor,
            );
            U.toast(
              "تم اجتياز بوابة الجودة بنجاح واعتماد تسليم الطلب " +
                orderId +
                "!",
              "success",
            );
          });
          return ord;
        }

        const cleanUpdates = Object.assign({}, updates);
        delete cleanUpdates._qualityApproved;
        return origUpdate(orderId, cleanUpdates, historyAction, customActor);
      };
    },
  };

  V3.qualityGate = QualityGate;

  injectAdminV3Styles();
  document.addEventListener("DOMContentLoaded", function () {
    QualityGate.hookOrderCompletionGate();
    PinLock.initShortcut();
  });
})(SVU_ADMIN_V3);

/* === نهاية الجزء 1 من 4 لملف assets/js/svu-admin-v3.js === */
/* =========================================================
   منصة المرشد الأكاديمي (SVU) - محرّك لوحة التحكم الاحترافي v3.0
   (assets/js/svu-admin-v3.js) — الجزء 2 من 4
   يشمل: فاحص الإشعارات المكرّرة + خريطة الضغط لـ 14 يوماً +
   حاسبة هامش الربح الصافي + الموزّع الذكي + متوقّع السيولة ومواسم الأفرع
   ========================================================= */

(function initAdminV3Part2(V3) {
  "use strict";

  const U = V3._util;

  function toLocalIsoDate(dateObj) {
    const d = dateObj ? new Date(dateObj) : new Date();
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  }

  /* =========================================================
     5. فاحص الإشعارات المكرّرة والمزوّرة ببصمة الصورة (Fraud & Duplicate Guard)
     ========================================================= */
  const FraudGuard = {
    scanAllOrders() {
      if (
        typeof SVU_DB === "undefined" ||
        typeof SVU_V3_MANAGER === "undefined"
      ) {
        return [];
      }
      const orders = SVU_DB.getOrders();
      const seenPairs = {};
      const flagged = [];

      orders.forEach(function (ord) {
        if (!ord || ord.status === "cancelled") return;
        const matches = SVU_V3_MANAGER.findDuplicateReceipt(
          ord.paymentRef,
          ord.receiptHash,
          ord.id,
        );
        matches.forEach(function (m) {
          const pairKey = [ord.id, m.order.id].sort().join("::");
          if (seenPairs[pairKey]) return;
          seenPairs[pairKey] = true;
          flagged.push({
            newer:
              new Date(ord.createdAt || 0) >= new Date(m.order.createdAt || 0)
                ? ord
                : m.order,
            older:
              new Date(ord.createdAt || 0) >= new Date(m.order.createdAt || 0)
                ? m.order
                : ord,
            reasons: m.reasons,
          });
        });
      });

      return flagged;
    },

    async backfillMissingHashes(progressCb) {
      if (
        typeof SVU_DB === "undefined" ||
        typeof SVU_V3_MANAGER === "undefined"
      ) {
        return 0;
      }
      const targets = SVU_DB.getOrders().filter(function (o) {
        return o && o.receiptImage && !o.receiptHash;
      });
      let updated = 0;
      for (let i = 0; i < targets.length; i++) {
        const o = targets[i];
        const hash = await SVU_V3_MANAGER.computeImageHash(o.receiptImage);
        if (hash) {
          SVU_DB.updateOrder(
            o.id,
            { receiptHash: hash, _skipAudit: true },
            null,
          );
          updated += 1;
        }
        if (typeof progressCb === "function") {
          progressCb(i + 1, targets.length);
        }
      }
      return updated;
    },

    openModal() {
      if (!U.admin() || !U.isFeatureOn("adminFraudGuard")) return;

      const modalEl = U.ensureModal(
        "admV3FraudGuardModal",
        '<div class="modal-header bg-danger text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-shield-exclamation text-warning me-2"></i>فاحص الإشعارات المكرّرة والمزوّرة (بصمة الصورة + رقم الحوالة)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
          '<div id="fgSummaryText" class="small fw-bold"></div>' +
          '<button type="button" id="fgIndexOldBtn" class="btn btn-sm btn-outline-primary fw-bold rounded-3">' +
          '<i class="bi bi-fingerprint me-1"></i>فهرسة بصمات الإشعارات القديمة' +
          "</button></div>" +
          '<div id="fgResultsList" class="d-flex flex-column gap-3"></div>' +
          "</div>",
        "modal-lg",
      );

      const renderScan = function () {
        const flagged = FraudGuard.scanAllOrders();
        const missingHashes = SVU_DB.getOrders().filter(function (o) {
          return o && o.receiptImage && !o.receiptHash;
        }).length;

        const sumEl = document.getElementById("fgSummaryText");
        const listEl = document.getElementById("fgResultsList");
        const idxBtn = document.getElementById("fgIndexOldBtn");

        if (idxBtn) {
          idxBtn.classList.toggle("d-none", missingHashes === 0);
          idxBtn.innerHTML =
            '<i class="bi bi-fingerprint me-1"></i>فهرسة ' +
            missingHashes +
            " إشعار قديم بدون بصمة";
        }

        if (sumEl) {
          sumEl.innerHTML =
            flagged.length > 0
              ? '<span class="text-danger"><i class="bi bi-exclamation-triangle-fill me-1"></i>تم رصد ' +
                flagged.length +
                " حالة تطابق/تكرار تحتاج تدقيقك</span>"
              : '<span class="text-success"><i class="bi bi-patch-check-fill me-1"></i>الأرشيف نظيف — لا توجد إشعارات أو أرقام حوالات مكرّرة!</span>';
        }

        if (!listEl) return;
        if (flagged.length === 0) {
          listEl.innerHTML =
            '<div class="text-center py-4 adm-v3-soft-box">' +
            '<i class="bi bi-shield-check display-4 text-success d-block mb-2"></i>' +
            '<div class="fw-bold mb-1">جميع إشعارات الدفع فريدة وسليمة</div>' +
            '<div class="small text-muted">يقارن النظام كل إشعار جديد برقم الحوالة وبصمة الصورة الرقمية (dHash) ضد كامل الأرشيف تلقائياً.</div>' +
            "</div>";
          return;
        }

        listEl.innerHTML = flagged
          .map(function (pair) {
            const n = pair.newer;
            const o = pair.older;
            return (
              '<div class="border border-danger border-opacity-50 rounded-4 p-3 bg-danger bg-opacity-10">' +
              '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
              '<span class="badge bg-danger rounded-pill px-3 py-1">' +
              U.esc(pair.reasons.join(" • ")) +
              "</span>" +
              '<span class="small text-muted">مقارنة الطلب الأحدث مع الطلب الأصلي</span>' +
              "</div>" +
              '<div class="row g-2">' +
              '<div class="col-md-6">' +
              '<div class="adm-v3-card p-2 px-3 h-100">' +
              '<div class="small fw-bold text-danger mb-1">الطلب الأحدث: ' +
              U.esc(n.id) +
              "</div>" +
              '<div class="small">الطالب: <strong>' +
              U.esc(n.studentName) +
              "</strong></div>" +
              '<div class="small text-muted">الحوالة: <strong dir="ltr">' +
              U.esc(n.paymentRef || "—") +
              "</strong> • " +
              U.fmtSyp(n.price) +
              "</div>" +
              '<div class="text-muted" style="font-size:0.72rem;">' +
              U.fmtDateTime(n.createdAt) +
              "</div>" +
              (n.receiptImage
                ? '<img src="' +
                  n.receiptImage +
                  '" alt="إشعار" class="img-thumbnail mt-2" style="max-height:110px;cursor:pointer;" onclick="window.open(this.src)" />'
                : "") +
              "</div></div>" +
              '<div class="col-md-6">' +
              '<div class="adm-v3-card p-2 px-3 h-100">' +
              '<div class="small fw-bold text-primary mb-1">الطلب الأصلي: ' +
              U.esc(o.id) +
              "</div>" +
              '<div class="small">الطالب: <strong>' +
              U.esc(o.studentName) +
              "</strong></div>" +
              '<div class="small text-muted">الحوالة: <strong dir="ltr">' +
              U.esc(o.paymentRef || "—") +
              "</strong> • " +
              U.fmtSyp(o.price) +
              "</div>" +
              '<div class="text-muted" style="font-size:0.72rem;">' +
              U.fmtDateTime(o.createdAt) +
              "</div>" +
              (o.receiptImage
                ? '<img src="' +
                  o.receiptImage +
                  '" alt="إشعار أصلي" class="img-thumbnail mt-2" style="max-height:110px;cursor:pointer;" onclick="window.open(this.src)" />'
                : "") +
              "</div></div></div></div>"
            );
          })
          .join("");
      };

      const idxBtn = document.getElementById("fgIndexOldBtn");
      if (idxBtn) {
        idxBtn.onclick = async function () {
          idxBtn.disabled = true;
          const cnt = await FraudGuard.backfillMissingHashes(
            function (cur, tot) {
              idxBtn.textContent = "جاري الفهرسة (" + cur + "/" + tot + ")...";
            },
          );
          idxBtn.disabled = false;
          U.toast("تمت فهرسة بصمة " + cnt + " إشعار قديم بنجاح!", "success");
          renderScan();
        };
      }

      renderScan();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.fraudGuard = FraudGuard;

  /* =========================================================
     6. رادار الاكتظاظ والتأخير التنبؤي لـ 14 يوماً (Workload Heatmap)
     ========================================================= */
  const WorkloadHeatmap = {
    build14Days() {
      const orders = SVU_DB.getOrders().filter(function (o) {
        return o && o.status !== "done" && o.status !== "cancelled";
      });
      const activeAdmins = SVU_ADMIN_AUTH.getActiveAdmins();
      const totalDailyCap = Math.max(
        2,
        activeAdmins.reduce(function (sum, a) {
          return (
            sum + Math.max(1, Math.round(Number(a.maxActiveOrders || 5) / 2))
          );
        }, 0),
      );

      const dayNames = [
        "أحد",
        "إثنين",
        "ثلاثاء",
        "أربعاء",
        "خميس",
        "جمعة",
        "سبت",
      ];
      const days = [];
      const base = new Date();
      base.setHours(12, 0, 0, 0);

      for (let i = 0; i < 14; i++) {
        const d = new Date(base.getTime() + i * 86400000);
        const iso = toLocalIsoDate(d);
        const dayOrders = orders.filter(function (o) {
          return String(o.deadline || "").slice(0, 10) === iso;
        });
        const ratio = dayOrders.length / totalDailyCap;
        const level =
          dayOrders.length >= totalDailyCap + 2 || ratio >= 1.15
            ? "red"
            : dayOrders.length >= Math.max(2, Math.ceil(totalDailyCap * 0.65))
              ? "busy"
              : "calm";

        days.push({
          iso: iso,
          dayName: i === 0 ? "اليوم" : i === 1 ? "غداً" : dayNames[d.getDay()],
          shortDate: d.getDate() + "/" + (d.getMonth() + 1),
          orders: dayOrders,
          count: dayOrders.length,
          capacity: totalDailyCap,
          level: level,
        });
      }

      const overdueOrders = orders.filter(function (o) {
        return (
          o.deadline && String(o.deadline).slice(0, 10) < toLocalIsoDate(base)
        );
      });

      return {
        days: days,
        overdueOrders: overdueOrders,
        activeAdminsCount: activeAdmins.length,
        totalDailyCap: totalDailyCap,
      };
    },

    openModal() {
      if (!U.admin() || !U.isFeatureOn("adminWorkloadHeatmap")) return;

      const modalEl = U.ensureModal(
        "admV3HeatmapModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-calendar3-range-fill text-warning me-2"></i>رادار الاكتظاظ والتأخير التنبؤي (14 يوماً قادمة)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div id="hmAlertBanner" class="mb-3"></div>' +
          '<div id="hmGridWrap" class="adm-heatmap-grid mb-3"></div>' +
          '<div id="hmDayDetailsWrap" class="adm-v3-soft-box small mb-3">اضغط على أي يوم في التقويم الحراري لعرض التسليمات المجدولة فيه.</div>' +
          '<div id="hmQuickActionWrap" class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top"></div>' +
          "</div>",
        "modal-lg",
      );

      const render = function () {
        const data = WorkloadHeatmap.build14Days();
        const redDays = data.days.filter(function (d) {
          return d.level === "red";
        });

        const alertEl = document.getElementById("hmAlertBanner");
        if (alertEl) {
          let html = "";
          if (data.overdueOrders.length > 0) {
            html +=
              '<div class="alert alert-danger py-2 px-3 small mb-2">' +
              '<i class="bi bi-alarm-fill me-1"></i>يوجد <strong>' +
              data.overdueOrders.length +
              "</strong> طلب نشط تجاوز موعد تسليمه المطلوب!</div>";
          }
          if (redDays.length > 0) {
            html +=
              '<div class="alert alert-warning py-2 px-3 small mb-0">' +
              '<i class="bi bi-fire text-danger me-1"></i><strong>تنبيه ضغط أحمر:</strong> ' +
              redDays
                .map(function (r) {
                  return (
                    r.dayName + " (" + r.shortDate + "): " + r.count + " تسليم"
                  );
                })
                .join(" • ") +
              " — مقابل طاقة يومية تقديرية (" +
              data.totalDailyCap +
              " لـ " +
              data.activeAdminsCount +
              " مشرفين).</div>";
          } else {
            html +=
              '<div class="alert alert-success py-2 px-3 small mb-0">' +
              '<i class="bi bi-check-circle-fill me-1"></i>الضغط خلال الـ 14 يوماً القادمة متوازن ضمن طاقة الفريق (' +
              data.activeAdminsCount +
              " مشرفين متاحين).</div>";
          }
          alertEl.innerHTML = html;
        }

        const gridEl = document.getElementById("hmGridWrap");
        if (gridEl) {
          gridEl.innerHTML = data.days
            .map(function (d, idx) {
              const cls =
                d.level === "red"
                  ? "adm-heat-red"
                  : d.level === "busy"
                    ? "adm-heat-busy"
                    : "adm-heat-calm";
              const badgeCls =
                d.level === "red"
                  ? "bg-danger"
                  : d.level === "busy"
                    ? "bg-warning text-dark"
                    : "bg-success";
              return (
                '<div class="adm-heat-cell ' +
                cls +
                '" data-day-idx="' +
                idx +
                '">' +
                '<div class="fw-bold" style="font-size:0.78rem;">' +
                U.esc(d.dayName) +
                "</div>" +
                '<div class="text-muted" style="font-size:0.7rem;">' +
                U.esc(d.shortDate) +
                "</div>" +
                '<span class="badge ' +
                badgeCls +
                ' rounded-pill mt-2">' +
                d.count +
                " تسليم</span></div>"
              );
            })
            .join("");

          gridEl.querySelectorAll(".adm-heat-cell").forEach(function (cell) {
            cell.addEventListener("click", function () {
              const day = data.days[Number(cell.dataset.dayIdx)];
              const detEl = document.getElementById("hmDayDetailsWrap");
              if (!day || !detEl) return;
              if (day.orders.length === 0) {
                detEl.innerHTML =
                  "<strong>" +
                  U.esc(day.dayName + " (" + day.iso + ")") +
                  ":</strong> لا توجد تسليمات مجدولة في هذا اليوم.";
                return;
              }
              detEl.innerHTML =
                '<div class="fw-bold text-primary mb-2">تسليمات ' +
                U.esc(day.dayName + " (" + day.iso + ")") +
                " (" +
                day.count +
                "):</div>" +
                day.orders
                  .map(function (o) {
                    return (
                      '<div class="d-flex flex-wrap justify-content-between gap-2 py-1 border-bottom">' +
                      "<span><strong>" +
                      U.esc(o.id) +
                      "</strong> — " +
                      U.esc(o.studentName) +
                      " (" +
                      U.esc(o.courseCode || "-") +
                      ")</span>" +
                      '<span class="text-muted">المشرف: <strong>' +
                      U.esc(o.assignedAdminName || "غير مسند") +
                      "</strong></span></div>"
                    );
                  })
                  .join("");
            });
          });
        }

        const actEl = document.getElementById("hmQuickActionWrap");
        if (actEl) {
          const busyOn = Boolean(SVU_CONFIG.busyModeEnabled);
          actEl.innerHTML =
            '<div class="small text-muted">وضع الضغط العالي حالياً: <strong class="' +
            (busyOn ? "text-danger" : "text-success") +
            '">' +
            (busyOn ? "مفعّل (تظهر رسالة الضغط للطلاب)" : "متوقف (عادي)") +
            "</strong></div>" +
            (U.isOwner() || U.hasPerm("manageCatalog")
              ? '<button type="button" id="hmToggleBusyBtn" class="btn btn-sm ' +
                (busyOn ? "btn-outline-success" : "btn-danger") +
                ' fw-bold rounded-3">' +
                '<i class="bi bi-lightning-charge-fill me-1"></i>' +
                (busyOn
                  ? "إيقاف وضع الضغط العالي"
                  : "تفعيل وضع الضغط العالي الآن") +
                "</button>"
              : "");

          document
            .getElementById("hmToggleBusyBtn")
            ?.addEventListener("click", async function () {
              SVU_CONFIG.busyModeEnabled = !SVU_CONFIG.busyModeEnabled;
              await SVU_CATALOG.saveAll();
              U.toast(
                SVU_CONFIG.busyModeEnabled
                  ? "تم تفعيل بانر الضغط العالي للطلاب بنجاح!"
                  : "تم إيقاف بانر الضغط العالي.",
                "info",
              );
              render();
            });
        }
      };

      render();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.workloadHeatmap = WorkloadHeatmap;

  /* =========================================================
     7. حاسبة هامش الربح الصافي السرية للمالك (Net Profit Calculator)
     ========================================================= */
  const NetProfitCalc = {
    openModal(prefillOrderId) {
      if (!U.isOwner()) {
        return U.toast(
          "حاسبة الربح الصافي محصورة بمالك المنصة فقط.",
          "warning",
        );
      }

      const orders = SVU_DB.getOrders().slice(0, 60);
      const orderOpts = [
        '<option value="">— تسعير مشروع جديد / مخصّص —</option>',
      ]
        .concat(
          orders.map(function (o) {
            return (
              '<option value="' +
              U.esc(o.id) +
              '">' +
              U.esc(o.id) +
              " — " +
              U.esc(o.studentName) +
              " (" +
              U.fmtSyp(o.price) +
              ")</option>"
            );
          }),
        )
        .join("");

      const adminOpts = [
        '<option value="">— بدون عمولة (تنفيذ شخصي للمالك) —</option>',
      ]
        .concat(
          SVU_ADMIN_AUTH.getAdmins().map(function (a) {
            const cLabel =
              a.commissionType === "fixed"
                ? U.fmtSyp(a.commissionValue)
                : Number(a.commissionValue || 0) + "%";
            return (
              '<option value="' +
              U.esc(a.id) +
              '">' +
              U.esc(a.name) +
              " (عمولة: " +
              cLabel +
              ")</option>"
            );
          }),
        )
        .join("");

      const modalEl = U.ensureModal(
        "admV3NetProfitModal",
        '<div class="modal-header bg-dark text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-lock-fill text-warning me-2"></i>حاسبة هامش الربح الصافي (سرّية للمالك فقط)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div class="mb-3">' +
          '<label class="form-label small fw-bold mb-1">استيراد بيانات طلب حالي (اختياري):</label>' +
          '<select id="npOrderPick" class="form-select form-select-sm"></select>' +
          "</div>" +
          '<div class="row g-2 mb-3">' +
          '<div class="col-6">' +
          '<label class="form-label small fw-bold mb-1">السعر المقترح / الصافي للطالب (ل.س)</label>' +
          '<input type="number" id="npPriceIn" class="form-control form-control-sm fw-bold" dir="ltr" min="0" step="5000" value="300000" />' +
          "</div>" +
          '<div class="col-6">' +
          '<label class="form-label small fw-bold mb-1">المشرف المنفّذ (تُحسب عمولته تلقائياً)</label>' +
          '<select id="npAdminPick" class="form-select form-select-sm"></select>' +
          "</div>" +
          '<div class="col-6">' +
          '<label class="form-label small fw-bold mb-1">تكاليف إضافية / تحويل / مصاريف (ل.س)</label>' +
          '<input type="number" id="npExtraCostIn" class="form-control form-control-sm" dir="ltr" min="0" step="5000" value="0" />' +
          "</div>" +
          '<div class="col-6">' +
          '<label class="form-label small fw-bold mb-1">سعر صرف الدولار المعتمد (ل.س)</label>' +
          '<input type="number" id="npExRateIn" class="form-control form-control-sm" dir="ltr" min="1" step="100" />' +
          "</div></div>" +
          '<div id="npResultCard" class="p-3 rounded-4 border border-success bg-success bg-opacity-10 text-center"></div>' +
          "</div>",
        "modal-md",
      );

      const ordSel = document.getElementById("npOrderPick");
      const admSel = document.getElementById("npAdminPick");
      const priceIn = document.getElementById("npPriceIn");
      const extraIn = document.getElementById("npExtraCostIn");
      const rateIn = document.getElementById("npExRateIn");

      ordSel.innerHTML = orderOpts;
      admSel.innerHTML = adminOpts;
      rateIn.value = Number(SVU_CONFIG.usdToSypRate || 11500);

      const compute = function () {
        const res = SVU_V3_MANAGER.calculateOrderNetProfit({
          price: Number(priceIn.value || 0),
          assignedAdminId: admSel.value,
          extraCost: Number(extraIn.value || 0),
          exchangeRate: Number(
            rateIn.value || SVU_CONFIG.usdToSypRate || 11500,
          ),
        });
        const card = document.getElementById("npResultCard");
        if (!card) return;
        const isPos = res.netProfitSyp >= 0;
        card.className =
          "p-3 rounded-4 border text-center " +
          (isPos
            ? "border-success bg-success bg-opacity-10"
            : "border-danger bg-danger bg-opacity-10");
        card.innerHTML =
          '<div class="small text-muted mb-1">صافي الربح الحقيقي لصندوق المنصة:</div>' +
          '<div class="fs-3 fw-bold ' +
          (isPos ? "text-success" : "text-danger") +
          '">' +
          U.fmtSyp(res.netProfitSyp) +
          "</div>" +
          (res.netProfitUsd > 0
            ? '<div class="badge bg-success fs-6 mt-1 mb-2" dir="ltr">≈ ' +
              formatUsdPrice(res.netProfitUsd) +
              "</div>"
            : "") +
          '<div class="row g-2 mt-2 pt-2 border-top small">' +
          '<div class="col-4"><span class="text-muted d-block">عمولة المشرف</span><strong>' +
          U.fmtSyp(res.adminCommission) +
          "</strong></div>" +
          '<div class="col-4"><span class="text-muted d-block">مصاريف إضافية</span><strong>' +
          U.fmtSyp(res.extraCost) +
          "</strong></div>" +
          '<div class="col-4"><span class="text-muted d-block">هامش الربح</span><strong class="text-primary">' +
          res.marginPercent +
          "%</strong></div></div>";
      };

      const loadOrder = function (oid) {
        const o = SVU_DB.getOrderById(oid);
        if (!o) return compute();
        priceIn.value = Number(o.price || 0);
        admSel.value = o.assignedAdminId || "";
        compute();
      };

      ordSel.onchange = function () {
        loadOrder(ordSel.value);
      };
      admSel.onchange = compute;
      priceIn.oninput = compute;
      extraIn.oninput = compute;
      rateIn.oninput = compute;

      if (prefillOrderId) {
        ordSel.value = prefillOrderId;
        loadOrder(prefillOrderId);
      } else {
        compute();
      }

      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.netProfit = NetProfitCalc;

  /* =========================================================
     8. الموزّع الذكي للطلبات على المشرفين (Smart Auto-Dispatcher)
     ========================================================= */
  const SmartDispatcher = {
    openModal() {
      if (!U.isOwner() && !U.hasPerm("assignOrders")) {
        return U.toast("صلاحية توزيع الطلبات غير مفعّلة لحسابك.", "warning");
      }

      const modalEl = U.ensureModal(
        "admV3DispatcherModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-diagram-3-fill text-warning me-2"></i>الموزّع الذكي للطلبات واختصاصات الفريق</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<ul class="nav nav-pills nav-fill gap-2 mb-3">' +
          '<li class="nav-item"><button type="button" class="nav-link active fw-bold small" id="sdTabQueueBtn">طلبات بانتظار الإسناد</button></li>' +
          '<li class="nav-item"><button type="button" class="nav-link fw-bold small" id="sdTabSpecsBtn">اختصاصات وحدود المشرفين</button></li>' +
          "</ul>" +
          '<div id="sdQueuePane"></div>' +
          '<div id="sdSpecsPane" class="d-none"></div>' +
          "</div>",
        "modal-lg",
      );

      const renderQueue = function () {
        const pane = document.getElementById("sdQueuePane");
        if (!pane) return;
        const unassigned = SVU_DB.getOrders().filter(function (o) {
          return (
            o &&
            !o.assignedAdminId &&
            o.status !== "done" &&
            o.status !== "cancelled"
          );
        });

        if (unassigned.length === 0) {
          pane.innerHTML =
            '<div class="text-center py-4 adm-v3-soft-box">' +
            '<i class="bi bi-check2-circle display-5 text-success d-block mb-2"></i>' +
            '<div class="fw-bold">ممتاز! جميع الطلبات النشطة مسندة حالياً للمشرفين.</div></div>';
          return;
        }

        pane.innerHTML = unassigned
          .map(function (o) {
            const suggestions = SVU_ADMIN_AUTH.suggestBestAdminsForOrder(o);
            const best = suggestions[0];
            const bestChips = suggestions
              .slice(0, 3)
              .map(function (s, idx) {
                return (
                  '<button type="button" class="btn btn-sm ' +
                  (idx === 0 ? "btn-success fw-bold" : "btn-outline-primary") +
                  ' rounded-3 sd-quick-assign-btn" data-oid="' +
                  U.esc(o.id) +
                  '" data-aid="' +
                  U.esc(s.admin.id) +
                  '" data-aname="' +
                  U.esc(s.admin.name) +
                  '">' +
                  (idx === 0 ? '<i class="bi bi-stars me-1"></i>' : "") +
                  U.esc(s.admin.name) +
                  " (" +
                  s.activeCount +
                  "/" +
                  s.maxActiveOrders +
                  (s.specialtyMatch ? " • اختصاص" : "") +
                  ")</button>"
                );
              })
              .join("");

            return (
              '<div class="adm-v3-soft-box mb-2">' +
              '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
              "<div><strong>" +
              U.esc(o.id) +
              "</strong> — " +
              U.esc(o.studentName) +
              ' <span class="badge bg-primary bg-opacity-10 text-primary ms-1">' +
              U.esc(U.programName(o.program)) +
              "</span></div>" +
              '<span class="small text-muted">' +
              U.esc(U.serviceName(o)) +
              " • " +
              U.esc(o.courseCode || "-") +
              "</span></div>" +
              '<div class="small text-muted mb-2">ترشيح الموزّع الذكي (اضغط للإسناد الفوري):</div>' +
              '<div class="d-flex flex-wrap gap-2">' +
              (best
                ? bestChips
                : '<span class="small text-danger">لا يوجد مشرفون نشطون</span>') +
              "</div></div>"
            );
          })
          .join("");

        pane.querySelectorAll(".sd-quick-assign-btn").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const oid = btn.dataset.oid;
            const aid = btn.dataset.aid;
            const aname = btn.dataset.aname;
            SVU_DB.updateOrder(
              oid,
              { assignedAdminId: aid, assignedAdminName: aname },
              "إسناد ذكي للطلب إلى المشرف: " + aname,
            );
            U.toast(
              "تم إسناد الطلب " + oid + " إلى " + aname + " بنجاح!",
              "success",
            );
            renderQueue();
          });
        });
      };

      const renderSpecs = function () {
        const pane = document.getElementById("sdSpecsPane");
        if (!pane) return;
        const admins = SVU_ADMIN_AUTH.getAdmins();
        const tagOptions = [].concat(
          Object.entries(SVU_PROGRAMS || {}).map(function (e) {
            return { key: e[0], label: e[1].name };
          }),
          Object.entries(SVU_SERVICES || {}).map(function (e) {
            return { key: e[0], label: e[1].name };
          }),
        );

        pane.innerHTML = admins
          .map(function (adm) {
            const curSpecs = adm.specialties || [];
            const checksHtml = tagOptions
              .map(function (t) {
                const checked = curSpecs.includes(t.key) ? "checked" : "";
                return (
                  '<label class="badge bg-light text-dark border p-2 d-inline-flex align-items-center gap-1" style="cursor:pointer;">' +
                  '<input type="checkbox" class="form-check-input m-0 sd-spec-chk" value="' +
                  U.esc(t.key) +
                  '" ' +
                  checked +
                  " />" +
                  "<span>" +
                  U.esc(t.label) +
                  "</span></label>"
                );
              })
              .join("");

            return (
              '<div class="adm-v3-soft-box mb-3" data-admin-block="' +
              U.esc(adm.id) +
              '">' +
              '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
              '<div class="fw-bold">' +
              U.esc(adm.name) +
              (adm.active === false
                ? ' <span class="badge bg-secondary">موقوف</span>'
                : "") +
              "</div>" +
              '<div class="d-flex align-items-center gap-2 small">' +
              '<label class="text-muted">الحد الأقصى للطلبات النشطة:</label>' +
              '<input type="number" class="form-control form-control-sm text-center fw-bold sd-max-in" style="width:72px;" min="1" max="50" value="' +
              Number(adm.maxActiveOrders || 5) +
              '" />' +
              "</div></div>" +
              '<div class="d-flex flex-wrap gap-1 mb-2">' +
              checksHtml +
              "</div>" +
              (U.isOwner()
                ? '<button type="button" class="btn btn-sm btn-primary fw-bold rounded-3 sd-save-spec-btn" data-aid="' +
                  U.esc(adm.id) +
                  '"><i class="bi bi-save me-1"></i>حفظ إعدادات المشرف</button>'
                : "") +
              "</div>"
            );
          })
          .join("");

        pane.querySelectorAll(".sd-save-spec-btn").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            const aid = btn.dataset.aid;
            const block = pane.querySelector(
              '[data-admin-block="' + aid + '"]',
            );
            const specs = Array.from(
              block.querySelectorAll(".sd-spec-chk:checked"),
            ).map(function (c) {
              return c.value;
            });
            const maxCap = Number(
              block.querySelector(".sd-max-in")?.value || 5,
            );
            const res = await SVU_ADMIN_AUTH.updateAdminDispatchProfile(
              aid,
              specs,
              maxCap,
            );
            if (!res.ok) return U.toast(res.error || "تعذر الحفظ.", "danger");
            U.toast("تم تحديث اختصاصات وطاقة المشرف بنجاح!", "success");
          });
        });
      };

      const qBtn = document.getElementById("sdTabQueueBtn");
      const sBtn = document.getElementById("sdTabSpecsBtn");
      const qPane = document.getElementById("sdQueuePane");
      const sPane = document.getElementById("sdSpecsPane");

      qBtn.onclick = function () {
        qBtn.classList.add("active");
        sBtn.classList.remove("active");
        qPane.classList.remove("d-none");
        sPane.classList.add("d-none");
        renderQueue();
      };
      sBtn.onclick = function () {
        sBtn.classList.add("active");
        qBtn.classList.remove("active");
        sPane.classList.remove("d-none");
        qPane.classList.add("d-none");
        renderSpecs();
      };

      qBtn.click();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.dispatcher = SmartDispatcher;

  /* =========================================================
     9. متوقّع التدفق النقدي القادم ومواسم الأفرع (Cashflow Forecaster)
     ========================================================= */
  const CashflowForecaster = {
    analyze() {
      const orders = SVU_DB.getOrders();
      const nowMs = Date.now();
      let week7 = 0;
      let week14 = 0;
      let totalRemaining = 0;
      const upcomingList = [];
      const branchMap = {};

      orders.forEach(function (o) {
        if (!o || o.status === "cancelled") return;
        const pKey = o.program || "other";
        if (!branchMap[pKey]) {
          branchMap[pKey] = {
            key: pKey,
            name: U.programName(pKey),
            orders: 0,
            revenue: 0,
          };
        }
        branchMap[pKey].orders += 1;
        branchMap[pKey].revenue += Number(o.price || 0);

        const fin = getOrderFinancials(o);
        if (fin.remainingAmount > 0) {
          totalRemaining += fin.remainingAmount;
          const dueMs = o.deadline
            ? new Date(o.deadline + "T23:59:59").getTime()
            : nowMs + 7 * 86400000;
          const diffDays = Math.ceil((dueMs - nowMs) / 86400000);
          if (diffDays <= 7) week7 += fin.remainingAmount;
          if (diffDays <= 14) week14 += fin.remainingAmount;
          upcomingList.push({
            order: o,
            remaining: fin.remainingAmount,
            diffDays: diffDays,
          });
        }
      });

      upcomingList.sort(function (a, b) {
        return a.diffDays - b.diffDays;
      });
      const branches = Object.values(branchMap).sort(function (a, b) {
        return b.revenue - a.revenue;
      });

      return {
        week7: week7,
        week14: week14,
        totalRemaining: totalRemaining,
        upcomingList: upcomingList,
        branches: branches,
      };
    },

    openModal() {
      if (!U.isOwner() && !U.hasPerm("viewRevenue")) {
        return U.toast("صلاحية التقارير المالية غير مفعّلة لحسابك.", "warning");
      }

      const modalEl = U.ensureModal(
        "admV3CashflowModal",
        '<div class="modal-header bg-success text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-cash-stack text-warning me-2"></i>متوقّع التدفق النقدي القادم ومواسم الأفرع</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div id="cfSummaryCards" class="row g-2 mb-3"></div>' +
          '<h6 class="fw-bold small text-primary mb-2"><i class="bi bi-hourglass-split me-1"></i>الدفعات الثانية المتبقية قيد التحصيل:</h6>' +
          '<div id="cfUpcomingList" class="d-flex flex-column gap-2 mb-4" style="max-height:220px;overflow-y:auto;"></div>' +
          '<h6 class="fw-bold small text-primary mb-2"><i class="bi bi-mortarboard-fill me-1"></i>نشاط وإيرادات الأفرع الدراسية:</h6>' +
          '<div id="cfBranchBars" class="d-flex flex-column gap-2"></div>' +
          "</div>",
        "modal-lg",
      );

      const data = this.analyze();
      document.getElementById("cfSummaryCards").innerHTML =
        '<div class="col-md-4"><div class="adm-v3-soft-box text-center h-100">' +
        '<div class="small text-muted mb-1">متوقع خلال 7 أيام</div>' +
        '<div class="fw-bold fs-5 text-success">' +
        U.fmtDual(data.week7) +
        "</div></div></div>" +
        '<div class="col-md-4"><div class="adm-v3-soft-box text-center h-100">' +
        '<div class="small text-muted mb-1">متوقع خلال 14 يوماً</div>' +
        '<div class="fw-bold fs-5 text-primary">' +
        U.fmtDual(data.week14) +
        "</div></div></div>" +
        '<div class="col-md-4"><div class="adm-v3-soft-box text-center h-100">' +
        '<div class="small text-muted mb-1">إجمالي الدفعات المتبقية</div>' +
        '<div class="fw-bold fs-5 text-warning">' +
        U.fmtDual(data.totalRemaining) +
        "</div></div></div>";

      const upEl = document.getElementById("cfUpcomingList");
      if (data.upcomingList.length === 0) {
        upEl.innerHTML =
          '<div class="text-center text-muted small py-3 adm-v3-soft-box">لا توجد دفعات ثانية متبقية حالياً — جميع الطلبات مسدّدة بالكامل.</div>';
      } else {
        upEl.innerHTML = data.upcomingList
          .map(function (it) {
            const o = it.order;
            const dueLbl =
              it.diffDays < 0
                ? "مستحق الآن"
                : it.diffDays === 0
                  ? "اليوم"
                  : "خلال " + it.diffDays + " يوم";
            return (
              '<div class="adm-v3-soft-box py-2 d-flex flex-wrap justify-content-between align-items-center gap-2 small">' +
              "<div><strong>" +
              U.esc(o.id) +
              "</strong> — " +
              U.esc(o.studentName) +
              ' <span class="text-muted">(' +
              U.esc(o.courseCode || "-") +
              ")</span></div>" +
              '<div class="d-flex align-items-center gap-2">' +
              '<span class="badge bg-warning text-dark rounded-pill">' +
              dueLbl +
              "</span>" +
              '<strong class="text-success">' +
              U.fmtSyp(it.remaining) +
              "</strong></div></div>"
            );
          })
          .join("");
      }

      const maxRev = Math.max(
        1,
        data.branches.length ? data.branches[0].revenue : 1,
      );
      document.getElementById("cfBranchBars").innerHTML = data.branches.length
        ? data.branches
            .map(function (b) {
              const pct = Math.round((b.revenue / maxRev) * 100);
              return (
                '<div class="adm-v3-soft-box py-2 small">' +
                '<div class="d-flex justify-content-between fw-bold mb-1">' +
                "<span>" +
                U.esc(b.name) +
                ' <span class="text-muted">(' +
                b.orders +
                " طلب)</span></span>" +
                '<span class="text-primary">' +
                U.fmtSyp(b.revenue) +
                "</span></div>" +
                '<div class="progress rounded-pill" style="height:7px;">' +
                '<div class="progress-bar bg-primary" style="width:' +
                pct +
                '%;"></div></div></div>'
              );
            })
            .join("")
        : '<div class="text-muted small text-center py-2">لا توجد بيانات كافية بعد.</div>';

      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.cashflow = CashflowForecaster;
})(SVU_ADMIN_V3);

/* === نهاية الجزء 2 من 4 لملف assets/js/svu-admin-v3.js === */
/* =========================================================
   منصة المرشد الأكاديمي (SVU) - محرّك لوحة التحكم الاحترافي v3.0
   (assets/js/svu-admin-v3.js) — الجزء 3 من 4
   يشمل: رادار تحليل التسرّب (Drop-off) + رادار استرجاع عملاء الـ VIP +
   مُنشئ روابط عروض الأسعار الخاصة + مولّد بوستات وستوريات العروض (Canvas)
   ========================================================= */

(function initAdminV3Part3(V3) {
  "use strict";

  const U = V3._util;

  /* =========================================================
     10. رادار تحليل التسرّب في صفحة الطلب (Drop-off Radar)
     ========================================================= */
  const DropOffRadar = {
    parseStats() {
      if (typeof SVU_V3_MANAGER === "undefined") return [];
      const raw = (SVU_V3_MANAGER.getInsights() || {}).dropOff || {};
      const map = {};

      Object.keys(raw).forEach(function (k) {
        const m = k.match(/^s_(.+)_(selected|submitted)$/);
        if (!m) return;
        const srvKey = m[1];
        const kind = m[2];
        if (!map[srvKey]) {
          map[srvKey] = {
            key: srvKey,
            name: U.serviceName(srvKey),
            selected: 0,
            submitted: 0,
          };
        }
        map[srvKey][kind] = Math.max(0, Number(raw[k] || 0));
      });

      return Object.values(map)
        .map(function (row) {
          const sel = Math.max(row.selected, row.submitted);
          const convPct = sel > 0 ? Math.round((row.submitted / sel) * 100) : 0;
          const dropPct = Math.max(0, 100 - convPct);
          return Object.assign({}, row, {
            selected: sel,
            conversionPct: convPct,
            dropOffPct: dropPct,
          });
        })
        .sort(function (a, b) {
          return b.selected - a.selected;
        });
    },

    openModal() {
      if (!U.admin() || !U.isFeatureOn("adminDropOffRadar")) return;

      const modalEl = U.ensureModal(
        "admV3DropOffModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-funnel-fill text-warning me-2"></i>رادار تحليل التسرّب ونسبة التحويل (Drop-off)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<p class="small text-muted mb-3">يقيس عدد الطلاب الذين اختاروا الخدمة في حاسبة الأسعار مقابل من أكملوا تثبيت الطلب فعلياً؛ ارتفاع التسرّب في خدمة معيّنة قد يعني أن سعرها أو شروطها بحاجة لمراجعة.</p>' +
          '<div id="doStatsList" class="d-flex flex-column gap-2 mb-3"></div>' +
          '<div id="doOwnerFooter" class="text-end"></div>' +
          "</div>",
        "modal-lg",
      );

      const render = function () {
        const rows = DropOffRadar.parseStats();
        const listEl = document.getElementById("doStatsList");
        const footEl = document.getElementById("doOwnerFooter");

        if (!rows.length) {
          listEl.innerHTML =
            '<div class="text-center py-4 adm-v3-soft-box text-muted small">' +
            '<i class="bi bi-bar-chart display-5 opacity-25 d-block mb-2"></i>' +
            "لا توجد إحصائيات تسرّب مسجّلة بعد — تبدأ بالتسجيل تلقائياً فور تصفح الطلاب لصفحة الطلب." +
            "</div>";
        } else {
          listEl.innerHTML = rows
            .map(function (r) {
              const barCls =
                r.conversionPct >= 50
                  ? "bg-success"
                  : r.conversionPct >= 25
                    ? "bg-warning"
                    : "bg-danger";
              return (
                '<div class="adm-v3-soft-box">' +
                '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
                '<div class="fw-bold small">' +
                U.esc(r.name) +
                "</div>" +
                '<div class="d-flex align-items-center gap-2 small">' +
                '<span class="badge bg-secondary">اختيارات: ' +
                r.selected +
                "</span>" +
                '<span class="badge bg-success">طلبات مؤكدة: ' +
                r.submitted +
                "</span>" +
                '<span class="badge ' +
                barCls +
                '">تحويل: ' +
                r.conversionPct +
                "%</span></div></div>" +
                '<div class="progress rounded-pill" style="height:8px;">' +
                '<div class="progress-bar ' +
                barCls +
                '" style="width:' +
                r.conversionPct +
                '%;"></div></div>' +
                '<div class="small text-muted mt-1" style="font-size:0.74rem;">نسبة التسرّب قبل الإرسال: <strong>' +
                r.dropOffPct +
                "%</strong></div></div>"
              );
            })
            .join("");
        }

        if (footEl) {
          footEl.innerHTML =
            U.isOwner() && rows.length > 0
              ? '<button type="button" id="doResetBtn" class="btn btn-sm btn-outline-danger fw-bold rounded-3"><i class="bi bi-arrow-counterclockwise me-1"></i>تصفير عدّادات التسرّب</button>'
              : "";
          document
            .getElementById("doResetBtn")
            ?.addEventListener("click", async function () {
              const ok =
                typeof svuConfirm === "function"
                  ? await svuConfirm({
                      title: "تصفير إحصائيات التسرّب",
                      message:
                        "هل تريد بدء عدّاد جديد لتحليل التسرّب من الصفر؟",
                      confirmText: "نعم، تصفير",
                      variant: "warning",
                    })
                  : true;
              if (!ok) return;
              await SVU_V3_MANAGER.clearInsights("drop_off");
              U.toast("تم تصفير عدّادات التسرّب بنجاح.", "info");
              render();
            });
        }
      };

      render();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.dropOff = DropOffRadar;

  /* =========================================================
     11. رادار استرجاع عملاء الـ VIP (VIP Win-Back Radar)
     ========================================================= */
  const WinBackRadar = {
    findDormantVip(minInactiveDays) {
      const daysLimit = Math.max(7, Number(minInactiveDays || 30));
      const cutoffMs = Date.now() - daysLimit * 86400000;
      const students = SVU_AUTH.getStudents();
      const orders = SVU_DB.getOrders();
      const list = [];

      students.forEach(function (stu) {
        if (!stu || stu.status === "suspended") return;
        const myOrders = orders.filter(function (o) {
          return (
            o &&
            o.status !== "cancelled" &&
            (o.studentAccountId === stu.id ||
              (o.studentId && o.studentId === stu.studentId))
          );
        });
        if (myOrders.length === 0) return;

        myOrders.sort(function (a, b) {
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        });
        const lastOrder = myOrders[0];
        const lastMs = new Date(lastOrder.createdAt || 0).getTime();
        if (!lastMs || lastMs > cutoffMs) return;

        const totalSpent = myOrders.reduce(function (s, o) {
          return s + Number(o.price || 0);
        }, 0);
        const daysAgo = Math.floor((Date.now() - lastMs) / 86400000);

        list.push({
          student: stu,
          ordersCount: myOrders.length,
          totalSpent: totalSpent,
          lastOrder: lastOrder,
          daysAgo: daysAgo,
        });
      });

      return list.sort(function (a, b) {
        return b.totalSpent - a.totalSpent;
      });
    },

    openModal() {
      if (!U.admin() || !U.isFeatureOn("adminWinBackRadar")) return;

      const modalEl = U.ensureModal(
        "admV3WinBackModal",
        '<div class="modal-header bg-warning text-dark border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-arrow-repeat me-2"></i>رادار استرجاع عملاء الـ VIP الغائبين</h6>' +
          '<button type="button" class="btn-close" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div class="row g-2 align-items-end mb-3">' +
          '<div class="col-6 col-md-4">' +
          '<label class="form-label small fw-bold mb-1">فترة الغياب</label>' +
          '<select id="wbDaysSelect" class="form-select form-select-sm">' +
          '<option value="30" selected>أكثر من 30 يوماً</option>' +
          '<option value="60">أكثر من 60 يوماً</option>' +
          '<option value="90">أكثر من 90 يوماً</option>' +
          "</select></div>" +
          '<div class="col-6 col-md-8">' +
          '<label class="form-label small fw-bold mb-1">إرفاق كود حسم اختياري برسالة الواتساب</label>' +
          '<input type="text" id="wbCouponInput" class="form-control form-control-sm text-uppercase" dir="ltr" placeholder="مثال: VIP10 (اختياري)" />' +
          "</div></div>" +
          '<div id="wbListWrap" class="d-flex flex-column gap-2"></div>' +
          "</div>",
        "modal-lg",
      );

      const daysSel = document.getElementById("wbDaysSelect");
      const cpnIn = document.getElementById("wbCouponInput");

      const render = function () {
        const items = WinBackRadar.findDormantVip(Number(daysSel.value || 30));
        const listEl = document.getElementById("wbListWrap");
        if (!listEl) return;

        if (!items.length) {
          listEl.innerHTML =
            '<div class="text-center py-4 adm-v3-soft-box text-muted small">' +
            '<i class="bi bi-emoji-smile display-5 text-success opacity-50 d-block mb-2"></i>' +
            "ممتاز! لا يوجد عملاء غائبون ضمن هذه المدة حالياً." +
            "</div>";
          return;
        }

        const brand = SVU_CONFIG.brandName || "المرشد الأكاديمي A+";
        const cpn = String(cpnIn.value || "")
          .trim()
          .toUpperCase();

        listEl.innerHTML = items
          .map(function (it) {
            const stu = it.student;
            const rawPhone = String(stu.phone || "").replace(/[^\d]/g, "");
            const waPhone =
              rawPhone.startsWith("09") && rawPhone.length === 10
                ? "963" + rawPhone.slice(1)
                : rawPhone;
            const msg =
              "مرحباً " +
              (stu.fullName || "طالبنا العزيز") +
              " 🌷\nنتمنى لك كل التوفيق في فصلك الحالي بالجامعة الافتراضية! افتقدناك في منصة *" +
              brand +
              "*، ونحن جاهزون لمساعدتك بأي وظيفة أو مشروع قادم." +
              (cpn ? "\n🎁 خصّصنا لك كود حسم ترحيبي: *" + cpn + "*" : "") +
              "\nبانتظارك دائماً!";
            const waHref = waPhone
              ? "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg)
              : "https://wa.me/?text=" + encodeURIComponent(msg);

            return (
              '<div class="adm-v3-soft-box d-flex flex-wrap justify-content-between align-items-center gap-2">' +
              "<div>" +
              '<div class="fw-bold small">' +
              U.esc(stu.fullName) +
              ' <span class="badge bg-primary bg-opacity-10 text-primary ms-1">' +
              it.ordersCount +
              " طلب</span></div>" +
              '<div class="text-muted" style="font-size:0.75rem;">' +
              U.esc(U.programName(stu.program)) +
              " • إجمالي التعامل: <strong>" +
              U.fmtSyp(it.totalSpent) +
              "</strong> • آخر طلب منذ <strong>" +
              it.daysAgo +
              " يوم</strong></div></div>" +
              '<a href="' +
              waHref +
              '" target="_blank" rel="noopener" class="btn btn-sm btn-success fw-bold rounded-3">' +
              '<i class="bi bi-whatsapp me-1"></i>رسالة استرجاع</a></div>'
            );
          })
          .join("");
      };

      daysSel.onchange = render;
      cpnIn.oninput = render;
      render();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.winBack = WinBackRadar;

  /* =========================================================
     12. مُنشئ روابط «عرض السعر الخاص» للمشاريع (Custom Quote Link)
     ========================================================= */
  const CustomQuotes = {
    openModal() {
      if (!U.admin() || !U.isFeatureOn("adminCustomQuotes")) return;

      const srvOpts = Object.entries(SVU_SERVICES || {})
        .map(function (e) {
          return (
            '<option value="' +
            U.esc(e[0]) +
            '">' +
            U.esc(e[1].name) +
            "</option>"
          );
        })
        .join("");

      const modalEl = U.ensureModal(
        "admV3QuotesModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-link-45deg text-warning me-2"></i>مُنشئ روابط «عرض السعر الخاص» للمشاريع</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<form id="admV3CreateQuoteForm" class="adm-v3-soft-box mb-3">' +
          '<div class="fw-bold small text-primary mb-2"><i class="bi bi-plus-circle-fill text-warning me-1"></i>إنشاء رابط عرض سعر خاص جديد:</div>' +
          '<div class="row g-2">' +
          '<div class="col-md-4">' +
          '<label class="form-label small mb-1">اسم الطالب (اختياري)</label>' +
          '<input type="text" id="cqStuName" class="form-control form-control-sm" placeholder="مثال: أحمد" />' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small mb-1">تصنيف الخدمة</label>' +
          '<select id="cqSrvKey" class="form-select form-select-sm"></select>' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small mb-1">عنوان العرض للطالب *</label>' +
          '<input type="text" id="cqSrvTitle" class="form-control form-control-sm" placeholder="مثال: مشروع تخرج متجر إلكتروني" required />' +
          "</div>" +
          '<div class="col-6 col-md-4">' +
          '<label class="form-label small mb-1">المادة / الرمز</label>' +
          '<input type="text" id="cqCourse" class="form-control form-control-sm" placeholder="IPI201" />' +
          "</div>" +
          '<div class="col-6 col-md-4">' +
          '<label class="form-label small mb-1">السعر المتفق عليه (ل.س) *</label>' +
          '<input type="number" id="cqPrice" class="form-control form-control-sm fw-bold" dir="ltr" min="5000" step="5000" required />' +
          "</div>" +
          '<div class="col-6 col-md-2">' +
          '<label class="form-label small mb-1">العربون %</label>' +
          '<input type="number" id="cqDepositPct" class="form-control form-control-sm text-center fw-bold" dir="ltr" min="10" max="100" value="50" />' +
          "</div>" +
          '<div class="col-6 col-md-2">' +
          '<label class="form-label small mb-1">الصلاحية (ساعة)</label>' +
          '<input type="number" id="cqValidHrs" class="form-control form-control-sm text-center" dir="ltr" min="1" max="720" value="48" />' +
          "</div>" +
          '<div class="col-12">' +
          '<input type="text" id="cqNote" class="form-control form-control-sm" placeholder="ملاحظة تظهر للطالب داخل بطاقة العرض (اختياري)..." />' +
          "</div></div>" +
          '<div class="d-grid mt-3">' +
          '<button type="submit" id="cqSubmitBtn" class="btn btn-primary btn-sm fw-bold rounded-3">توليد رابط العرض ونسخه</button>' +
          "</div></form>" +
          '<div id="cqListWrap" class="d-flex flex-column gap-2"></div>' +
          "</div>",
        "modal-lg",
      );

      document.getElementById("cqSrvKey").innerHTML = srvOpts;

      const renderList = function () {
        const listEl = document.getElementById("cqListWrap");
        if (!listEl) return;
        const quotes = SVU_V3_MANAGER.getQuotes();
        if (!quotes.length) {
          listEl.innerHTML =
            '<div class="text-center text-muted small py-3 adm-v3-soft-box">لم تنشئ أي رابط عرض سعر خاص بعد.</div>';
          return;
        }
        const base =
          window.location.origin +
          window.location.pathname.replace(/[^/]*$/, "");

        listEl.innerHTML = quotes
          .map(function (q) {
            const isExpired =
              q.expiresAt && new Date(q.expiresAt).getTime() < Date.now();
            const statusBadge =
              q.status === "used"
                ? '<span class="badge bg-success">مُستخدم ✓</span>'
                : isExpired
                  ? '<span class="badge bg-secondary">منتهي</span>'
                  : '<span class="badge bg-warning text-dark">نشط</span>';
            const url =
              base + "order-request.html?quote=" + encodeURIComponent(q.id);
            const waTxt =
              "مرحباً" +
              (q.studentName ? " " + q.studentName : "") +
              " 🌷\nجهّزنا لك رابط عرض السعر الخاص لـ *" +
              q.serviceTitle +
              "* بتكلفة *" +
              U.fmtSyp(q.customPrice) +
              "*:\n" +
              url;

            return (
              '<div class="adm-v3-soft-box d-flex flex-wrap justify-content-between align-items-center gap-2 small">' +
              "<div>" +
              '<div class="fw-bold">' +
              U.esc(q.serviceTitle) +
              " " +
              statusBadge +
              ' <span class="text-muted" dir="ltr">(' +
              U.esc(q.id) +
              ")</span></div>" +
              '<div class="text-muted" style="font-size:0.75rem;">' +
              (q.studentName ? "الطالب: " + U.esc(q.studentName) + " • " : "") +
              "السعر: <strong>" +
              U.fmtSyp(q.customPrice) +
              "</strong> • عربون: " +
              Number(q.depositPercent || 100) +
              "% • ينتهي: " +
              U.fmtDateTime(q.expiresAt) +
              "</div></div>" +
              '<div class="d-flex gap-1">' +
              '<button type="button" class="btn btn-sm btn-outline-primary py-0 px-2 cq-copy-btn" data-url="' +
              U.esc(url) +
              '" title="نسخ الرابط"><i class="bi bi-copy"></i></button>' +
              '<a href="https://wa.me/?text=' +
              encodeURIComponent(waTxt) +
              '" target="_blank" rel="noopener" class="btn btn-sm btn-success py-0 px-2" title="إرسال واتساب"><i class="bi bi-whatsapp"></i></a>' +
              '<button type="button" class="btn btn-sm btn-outline-danger py-0 px-2 cq-del-btn" data-id="' +
              U.esc(q.id) +
              '" title="حذف"><i class="bi bi-trash3"></i></button>' +
              "</div></div>"
            );
          })
          .join("");

        listEl.querySelectorAll(".cq-copy-btn").forEach(function (b) {
          b.addEventListener("click", function () {
            U.copy(b.dataset.url, "تم نسخ رابط عرض السعر الخاص!");
          });
        });
        listEl.querySelectorAll(".cq-del-btn").forEach(function (b) {
          b.addEventListener("click", async function () {
            await SVU_V3_MANAGER.deleteQuote(b.dataset.id);
            renderList();
          });
        });
      };

      const form = document.getElementById("admV3CreateQuoteForm");
      form.onsubmit = async function (e) {
        e.preventDefault();
        const btn = document.getElementById("cqSubmitBtn");
        btn.disabled = true;
        try {
          const res = await SVU_V3_MANAGER.createQuote({
            studentName: document.getElementById("cqStuName").value,
            serviceKey: document.getElementById("cqSrvKey").value,
            serviceTitle: document.getElementById("cqSrvTitle").value,
            courseCode: document.getElementById("cqCourse").value,
            customPrice: Number(document.getElementById("cqPrice").value || 0),
            depositPercent: Number(
              document.getElementById("cqDepositPct").value || 100,
            ),
            validHours: Number(
              document.getElementById("cqValidHrs").value || 48,
            ),
            note: document.getElementById("cqNote").value,
          });
          if (!res.ok)
            return U.toast(res.error || "تعذر إنشاء العرض.", "danger");
          form.reset();
          U.copy(
            res.url,
            "تم إنشاء ونسخ رابط عرض السعر الخاص (" + res.quote.id + ")!",
          );
          renderList();
        } finally {
          btn.disabled = false;
        }
      };

      renderList();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.customQuotes = CustomQuotes;

  /* =========================================================
     13. مولّد بوستات وستوريات العروض بضغطة زر (Promo Card Generator)
     ========================================================= */
  const PromoGenerator = {
    drawCard(canvas, opts) {
      const isStory = opts.format === "story";
      const W = 1080;
      const H = isStory ? 1920 : 1080;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      const palettes = {
        navy_gold: ["#081424", "#0f2942", "#1e40af", "#f59e0b"],
        emerald: ["#042f2e", "#065f46", "#0f766e", "#fbbf24"],
        royal: ["#1e1b4b", "#3b0764", "#6d28d9", "#fde047"],
      };
      const pal = palettes[opts.theme] || palettes.navy_gold;

      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, pal[0]);
      grad.addColorStop(0.55, pal[1]);
      grad.addColorStop(1, pal[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // إضاءات دائرية ناعمة
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = pal[3];
      ctx.beginPath();
      ctx.arc(W - 140, 180, 260, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(160, H - 200, 280, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // إطار ذهبي أنيق
      ctx.strokeStyle = "rgba(245, 158, 11, 0.5)";
      ctx.lineWidth = 6;
      ctx.strokeRect(42, 42, W - 84, H - 84);

      const brand = SVU_CONFIG.brandName || "المرشد الأكاديمي A+";
      ctx.direction = "rtl";
      ctx.textAlign = "center";

      const topY = isStory ? 260 : 145;

      // شارة A+ العلوية
      ctx.fillStyle = pal[3];
      ctx.font = "bold 44px Tahoma, Arial, sans-serif";
      ctx.fillText("★  " + brand + "  ★", W / 2, topY);

      if (opts.badge) {
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.fillRect(W / 2 - 260, topY + 42, 520, 62);
        ctx.fillStyle = "#fde68a";
        ctx.font = "bold 30px Tahoma, Arial, sans-serif";
        ctx.fillText(opts.badge.slice(0, 34), W / 2, topY + 84);
      }

      // دالة التفاف النص العربي تلقائياً
      const drawWrapped = function (
        text,
        x,
        startY,
        maxWidth,
        lineH,
        font,
        color,
      ) {
        ctx.font = font;
        ctx.fillStyle = color;
        const words = String(text || "").split(/\s+/);
        let line = "";
        let y = startY;
        for (let i = 0; i < words.length; i++) {
          const test = line ? line + " " + words[i] : words[i];
          if (ctx.measureText(test).width > maxWidth && line) {
            ctx.fillText(line, x, y);
            line = words[i];
            y += lineH;
          } else {
            line = test;
          }
        }
        if (line) {
          ctx.fillText(line, x, y);
          y += lineH;
        }
        return y;
      };

      const midY = isStory ? 620 : 380;
      let nextY = drawWrapped(
        opts.headline || "عرض خاص لطلاب الجامعة الافتراضية",
        W / 2,
        midY,
        W - 180,
        82,
        "bold 62px Tahoma, Arial, sans-serif",
        "#ffffff",
      );

      if (opts.body) {
        nextY = drawWrapped(
          opts.body,
          W / 2,
          nextY + 36,
          W - 200,
          56,
          "36px Tahoma, Arial, sans-serif",
          "#e2e8f0",
        );
      }

      if (opts.highlightBox) {
        const boxY = Math.min(H - 340, nextY + 55);
        ctx.fillStyle = "rgba(245, 158, 11, 0.2)";
        ctx.fillRect(150, boxY, W - 300, 130);
        ctx.strokeStyle = pal[3];
        ctx.lineWidth = 4;
        ctx.strokeRect(150, boxY, W - 300, 130);
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 54px Tahoma, Arial, sans-serif";
        ctx.fillText(opts.highlightBox.slice(0, 26), W / 2, boxY + 84);
      }

      // التذييل
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "bold 30px Tahoma, Arial, sans-serif";
      ctx.fillText(
        opts.footer || "خدمات طلاب الجامعة الافتراضية السورية (SVU)",
        W / 2,
        H - 125,
      );
      if (SVU_CONFIG.whatsappNumber) {
        ctx.fillStyle = pal[3];
        ctx.font = "bold 28px Arial, sans-serif";
        ctx.fillText("WhatsApp: " + SVU_CONFIG.whatsappNumber, W / 2, H - 78);
      }
    },

    openModal() {
      if (!U.admin() || !U.isFeatureOn("adminPromoGenerator")) return;

      const modalEl = U.ensureModal(
        "admV3PromoModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-magic text-warning me-2"></i>مولّد بوستات وستوريات العروض (A+ Studio)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div class="row g-3 align-items-start">' +
          '<div class="col-md-6">' +
          '<div class="mb-2">' +
          '<label class="form-label small fw-bold mb-1">استيراد سريع من بيانات المنصة:</label>' +
          '<select id="pgPresetSelect" class="form-select form-select-sm"></select>' +
          "</div>" +
          '<div class="row g-2 mb-2">' +
          '<div class="col-6">' +
          '<label class="form-label small fw-bold mb-1">المقاس</label>' +
          '<select id="pgFormat" class="form-select form-select-sm">' +
          '<option value="post">Post مربع (1:1)</option>' +
          '<option value="story">Story عمودي (9:16)</option>' +
          "</select></div>" +
          '<div class="col-6">' +
          '<label class="form-label small fw-bold mb-1">الألوان</label>' +
          '<select id="pgTheme" class="form-select form-select-sm">' +
          '<option value="navy_gold">كحلي وذهبي (A+)</option>' +
          '<option value="emerald">زمردي أنيق</option>' +
          '<option value="royal">ملكي بنفسجي</option>' +
          "</select></div></div>" +
          '<div class="mb-2">' +
          '<label class="form-label small fw-bold mb-1">الشارة العلوية</label>' +
          '<input type="text" id="pgBadge" class="form-control form-control-sm" value="عرض خاص لفترة محدودة" />' +
          "</div>" +
          '<div class="mb-2">' +
          '<label class="form-label small fw-bold mb-1">العنوان الرئيسي</label>' +
          '<input type="text" id="pgHeadline" class="form-control form-control-sm" value="خصم خاص لطلاب الجامعة الافتراضية!" />' +
          "</div>" +
          '<div class="mb-2">' +
          '<label class="form-label small fw-bold mb-1">النص التفصيلي</label>' +
          '<textarea id="pgBody" class="form-control form-control-sm" rows="3">وظائف فصلية، حلقات بحث، ومشاريع تخرج بإشراف مختصين وجودة أكاديمية عالية.</textarea>' +
          "</div>" +
          '<div class="mb-3">' +
          '<label class="form-label small fw-bold mb-1">صندوق الإبراز (كود الحسم / السعر / التقييم)</label>' +
          '<input type="text" id="pgHighlight" class="form-control form-control-sm fw-bold" value="كود الحسم: SVU10" />' +
          "</div>" +
          '<div class="d-grid">' +
          '<button type="button" id="pgDownloadBtn" class="btn btn-warning text-dark fw-bold py-2 rounded-3">' +
          '<i class="bi bi-download me-1"></i>تحميل الصورة بدقة عالية (PNG)</button>' +
          "</div></div>" +
          '<div class="col-md-6 text-center">' +
          '<div class="small text-muted mb-1">معاينة فورية:</div>' +
          '<canvas id="pgPreviewCanvas" class="img-fluid rounded-4 shadow border" style="max-height:460px;"></canvas>' +
          "</div></div></div>",
        "modal-xl",
      );

      // بناء قائمة الاستيراد السريع من الكوبونات النشطة وتقييمات 5 نجوم
      const presets = [{ id: "custom", label: "— تصميم حر مخصّص —" }];
      (SVU_COUPONS || []).forEach(function (c) {
        if (c.active === false) return;
        presets.push({
          id: "cpn_" + c.id,
          label: "كوبون: " + c.code,
          badge: "كود حسم فعّال الآن",
          headline:
            "وفّر " +
            (c.type === "percent" ? c.value + "%" : U.fmtSyp(c.value)) +
            " على طلبك القادم!",
          body:
            c.note ||
            "استخدم كود الحسم داخل تطبيق المرشد الأكاديمي A+ عند تثبيت طلبك.",
          highlight: "الكود: " + c.code,
        });
      });
      SVU_DB.getOrders()
        .filter(function (o) {
          return (
            Number(o.rating || 0) >= 5 && String(o.ratingComment || "").trim()
          );
        })
        .slice(0, 6)
        .forEach(function (o) {
          presets.push({
            id: "rev_" + o.id,
            label: "تقييم 5★ — " + o.studentName,
            badge: "★★★★★ تقييم موثّق من طلابنا",
            headline: "رأي أحد طلابنا في " + U.serviceName(o),
            body: '"' + String(o.ratingComment).slice(0, 140) + '"',
            highlight: "ثقتكم سرّ تميّزنا A+",
          });
        });

      const presetSel = document.getElementById("pgPresetSelect");
      presetSel.innerHTML = presets
        .map(function (p) {
          return (
            '<option value="' +
            U.esc(p.id) +
            '">' +
            U.esc(p.label) +
            "</option>"
          );
        })
        .join("");

      const canvas = document.getElementById("pgPreviewCanvas");
      const redraw = function () {
        PromoGenerator.drawCard(canvas, {
          format: document.getElementById("pgFormat").value,
          theme: document.getElementById("pgTheme").value,
          badge: document.getElementById("pgBadge").value,
          headline: document.getElementById("pgHeadline").value,
          body: document.getElementById("pgBody").value,
          highlightBox: document.getElementById("pgHighlight").value,
        });
      };

      presetSel.onchange = function () {
        const p = presets.find(function (x) {
          return x.id === presetSel.value;
        });
        if (p && p.id !== "custom") {
          document.getElementById("pgBadge").value = p.badge || "";
          document.getElementById("pgHeadline").value = p.headline || "";
          document.getElementById("pgBody").value = p.body || "";
          document.getElementById("pgHighlight").value = p.highlight || "";
          redraw();
        }
      };

      [
        "pgFormat",
        "pgTheme",
        "pgBadge",
        "pgHeadline",
        "pgBody",
        "pgHighlight",
      ].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) {
          el.oninput = redraw;
          el.onchange = redraw;
        }
      });

      document.getElementById("pgDownloadBtn").onclick = function () {
        redraw();
        const fmt = document.getElementById("pgFormat").value;
        const a = document.createElement("a");
        a.download = "SVU_APlus_Promo_" + fmt + "_" + Date.now() + ".png";
        a.href = canvas.toDataURL("image/png");
        document.body.appendChild(a);
        a.click();
        a.remove();
        U.toast("تم تحميل التصميم الإعلاني بدقة عالية بنجاح!", "success");
      };

      redraw();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.promoGenerator = PromoGenerator;
})(SVU_ADMIN_V3);

/* === نهاية الجزء 3 من 4 لملف assets/js/svu-admin-v3.js === */
/* =========================================================
   منصة المرشد الأكاديمي (SVU) - محرّك لوحة التحكم الاحترافي v3.0
   (assets/js/svu-admin-v3.js) — الجزء 4 من 4 (الأخير)
   يشمل: آلة الزمن والتراجع بضغطة زر + مفتاح الصيانة الانتقائي المتعدد +
   المعاينة الحية للموبايل + منظّف التخزين وتذكير النسخ +
   رادار البحث بلا نتائج وإدارة القاموس + مركز القيادة والربط التلقائي
   ========================================================= */

(function initAdminV3Part4(V3) {
  "use strict";

  const U = V3._util;

  /* =========================================================
     14. آلة الزمن وسجل التعديلات مع التراجع بضغطة زر (Audit & Undo)
     ========================================================= */
  const AuditTimeMachine = {
    openModal() {
      if (!U.admin() || !U.isFeatureOn("adminAuditUndo")) return;

      const modalEl = U.ensureModal(
        "admV3AuditModal",
        '<div class="modal-header bg-dark text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-clock-history text-warning me-2"></i>آلة الزمن وسجل التعديلات الإدارية (Audit & Undo)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<p class="small text-muted mb-3">يُسجَّل هنا تلقائياً كل تعديل حساس على الأسعار أو الدفعات أو الحالات أو الصيانة. يمكن للمالك التراجع عن أي خطأ بضغطة زر واحدة.</p>' +
          '<div id="audLogsList" class="d-flex flex-column gap-2"></div>' +
          "</div>",
        "modal-lg",
      );

      const render = function () {
        const listEl = document.getElementById("audLogsList");
        if (!listEl || typeof SVU_V3_MANAGER === "undefined") return;
        const logs = SVU_V3_MANAGER.getAuditLogs();

        if (!logs.length) {
          listEl.innerHTML =
            '<div class="text-center py-4 adm-v3-soft-box text-muted small">' +
            '<i class="bi bi-clock-history display-5 opacity-25 d-block mb-2"></i>' +
            "لا توجد تعديلات مسجّلة في آلة الزمن بعد." +
            "</div>";
          return;
        }

        const formatDiffSummary = function (beforeObj, afterObj) {
          if (!beforeObj && !afterObj) return "";
          const keys = Array.from(
            new Set(
              Object.keys(beforeObj || {}).concat(Object.keys(afterObj || {})),
            ),
          ).slice(0, 4);
          return keys
            .map(function (k) {
              const bVal =
                beforeObj &&
                typeof beforeObj[k] !== "undefined" &&
                beforeObj[k] !== null
                  ? String(beforeObj[k])
                  : "—";
              const aVal =
                afterObj &&
                typeof afterObj[k] !== "undefined" &&
                afterObj[k] !== null
                  ? String(afterObj[k])
                  : "—";
              return (
                '<span class="badge bg-light text-dark border me-1">' +
                U.esc(k) +
                ": " +
                U.esc(bVal.slice(0, 24)) +
                " ← " +
                U.esc(aVal.slice(0, 24)) +
                "</span>"
              );
            })
            .join("");
        };

        listEl.innerHTML = logs
          .map(function (log) {
            const canUndo =
              U.isOwner() &&
              !log.reverted &&
              log.beforeData &&
              log.collection &&
              log.docId;

            return (
              '<div class="adm-v3-soft-box">' +
              '<div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-1">' +
              "<div>" +
              '<div class="fw-bold small">' +
              U.esc(log.action) +
              (log.reverted
                ? ' <span class="badge bg-secondary ms-1">تم التراجع عنه ✓</span>'
                : "") +
              "</div>" +
              '<div class="text-muted" style="font-size:0.74rem;">بواسطة: <strong>' +
              U.esc(log.adminName || "مشرف") +
              "</strong> • " +
              U.fmtDateTime(log.createdAt) +
              (log.docId ? " • المستند: " + U.esc(log.docId) : "") +
              "</div></div>" +
              (canUndo
                ? '<button type="button" class="btn btn-sm btn-outline-warning text-dark fw-bold rounded-3 aud-undo-btn" data-id="' +
                  U.esc(log.id) +
                  '"><i class="bi bi-arrow-counterclockwise me-1"></i>تراجع فوري</button>'
                : "") +
              "</div>" +
              '<div class="mt-1">' +
              formatDiffSummary(log.beforeData, log.afterData) +
              "</div>" +
              (log.reverted && log.revertedBy
                ? '<div class="small text-success mt-1" style="font-size:0.72rem;">تراجع عنه ' +
                  U.esc(log.revertedBy) +
                  " بتاريخ " +
                  U.fmtDateTime(log.revertedAt) +
                  "</div>"
                : "") +
              "</div>"
            );
          })
          .join("");

        listEl.querySelectorAll(".aud-undo-btn").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            const ok =
              typeof svuConfirm === "function"
                ? await svuConfirm({
                    title: "تأكيد التراجع (آلة الزمن)",
                    message:
                      "هل تريد استعادة القيم السابقة والتراجع عن هذا التعديل فوراً؟",
                    confirmText: "نعم، استعادة",
                    variant: "warning",
                  })
                : true;
            if (!ok) return;
            btn.disabled = true;
            const res = await SVU_V3_MANAGER.undoAuditLog(btn.dataset.id);
            if (!res.ok) {
              U.toast(res.error || "تعذر التراجع.", "danger");
              btn.disabled = false;
              return;
            }
            U.toast("تم التراجع بنجاح واستعادة الحالة السابقة!", "success");
            render();
          });
        });
      };

      render();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.audit = AuditTimeMachine;

  /* =========================================================
     15. مفتاح الصيانة الانتقائي المتعدد (Multi-Service & Multi-Section)
     ========================================================= */
  const MaintenanceSwitch = {
    openModal() {
      if (!U.isOwner() && !U.hasPerm("manageCatalog")) {
        return U.toast("صلاحية إدارة وضع الصيانة محصورة بالإدارة.", "warning");
      }

      const modalEl = U.ensureModal(
        "admV3MaintenanceModal",
        '<div class="modal-header bg-warning text-dark border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-cone-striped me-2"></i>مفتاح الصيانة الانتقائي المتعدد (خدمات وأقسام متعددة)</h6>' +
          '<button type="button" class="btn-close" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<form id="admV3MaintForm">' +
          '<div class="adm-v3-soft-box mb-3 d-flex align-items-center justify-content-between gap-2">' +
          "<div>" +
          '<div class="fw-bold small">تفعيل وضع الصيانة للعناصر المحددة أدناه</div>' +
          '<div class="text-muted" style="font-size:0.74rem;">عند التفعيل، تتوقف الخدمات والأقسام المختارة فقط وتظهر للطلاب رسالة التحديث بأناقة دون تعطيل بقية المنصة.</div>' +
          "</div>" +
          '<div class="form-check form-switch m-0">' +
          '<input class="form-check-input" type="checkbox" role="switch" id="mntEnabledSwitch" style="width:3rem;height:1.5rem;cursor:pointer;" />' +
          "</div></div>" +
          '<div class="mb-3">' +
          '<div class="d-flex justify-content-between align-items-center mb-2">' +
          '<label class="form-label small fw-bold text-primary mb-0"><i class="bi bi-grid-1x2-fill me-1"></i>الخدمات المطلوب إيقافها مؤقتاً (اختر واحدة أو أكثر):</label>' +
          '<div class="d-flex gap-1">' +
          '<button type="button" id="mntSrvAllBtn" class="btn btn-outline-primary btn-sm py-0 px-2" style="font-size:0.72rem;">تحديد الكل</button>' +
          '<button type="button" id="mntSrvNoneBtn" class="btn btn-outline-secondary btn-sm py-0 px-2" style="font-size:0.72rem;">إلغاء الكل</button>' +
          "</div></div>" +
          '<div id="mntServicesGrid" class="row g-2"></div>' +
          "</div>" +
          '<div class="mb-3">' +
          '<div class="d-flex justify-content-between align-items-center mb-2">' +
          '<label class="form-label small fw-bold text-primary mb-0"><i class="bi bi-tools me-1"></i>الأقسام والأدوات المطلوب صيانتها (اختر واحداً أو أكثر):</label>' +
          '<div class="d-flex gap-1">' +
          '<button type="button" id="mntSecAllBtn" class="btn btn-outline-primary btn-sm py-0 px-2" style="font-size:0.72rem;">تحديد الكل</button>' +
          '<button type="button" id="mntSecNoneBtn" class="btn btn-outline-secondary btn-sm py-0 px-2" style="font-size:0.72rem;">إلغاء الكل</button>' +
          "</div></div>" +
          '<div id="mntSectionsGrid" class="row g-2"></div>' +
          "</div>" +
          '<div class="row g-2 mb-3">' +
          '<div class="col-md-8">' +
          '<label class="form-label small fw-bold mb-1">رسالة الصيانة التي تظهر للطلاب</label>' +
          '<textarea id="mntMessageIn" class="form-control form-control-sm" rows="2" required></textarea>' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">العودة المتوقعة (اختياري)</label>' +
          '<input type="text" id="mntEtaIn" class="form-control form-control-sm" placeholder="مثال: اليوم الساعة 10 مساءً" />' +
          "</div></div>" +
          '<div class="d-grid">' +
          '<button type="submit" id="mntSaveBtn" class="btn btn-warning text-dark fw-bold py-2 rounded-3">' +
          '<i class="bi bi-save-fill me-1"></i>حفظ وتطبيق إعدادات الصيانة فوراً' +
          "</button></div></form></div>",
        "modal-lg",
      );

      const cur = SVU_V3_MANAGER.getMaintenance();
      document.getElementById("mntEnabledSwitch").checked = Boolean(
        cur.enabled,
      );
      document.getElementById("mntMessageIn").value = cur.message || "";
      document.getElementById("mntEtaIn").value = cur.eta || "";

      const srvGrid = document.getElementById("mntServicesGrid");
      srvGrid.innerHTML = Object.entries(SVU_SERVICES || {})
        .map(function (entry) {
          const k = entry[0];
          const s = entry[1];
          const checked = cur.services.includes(k) ? "checked" : "";
          return (
            '<div class="col-sm-6">' +
            '<label class="adm-v3-soft-box py-2 px-3 d-flex align-items-center gap-2 mb-0 h-100" style="cursor:pointer;">' +
            '<input type="checkbox" class="form-check-input m-0 mnt-srv-chk" value="' +
            U.esc(k) +
            '" ' +
            checked +
            " />" +
            '<i class="bi ' +
            U.esc((s && s.icon) || "bi-briefcase") +
            ' text-primary"></i>' +
            '<span class="small fw-semibold">' +
            U.esc((s && s.name) || k) +
            "</span></label></div>"
          );
        })
        .join("");

      const secGrid = document.getElementById("mntSectionsGrid");
      const secList =
        typeof SVU_MAINTENANCE_SECTIONS !== "undefined"
          ? SVU_MAINTENANCE_SECTIONS
          : [];
      secGrid.innerHTML = secList
        .map(function (sec) {
          const checked = cur.sections.includes(sec.key) ? "checked" : "";
          return (
            '<div class="col-sm-6">' +
            '<label class="adm-v3-soft-box py-2 px-3 d-flex align-items-center gap-2 mb-0 h-100" style="cursor:pointer;">' +
            '<input type="checkbox" class="form-check-input m-0 mnt-sec-chk" value="' +
            U.esc(sec.key) +
            '" ' +
            checked +
            " />" +
            '<i class="bi ' +
            U.esc(sec.icon || "bi-sliders") +
            ' text-warning"></i>' +
            '<span class="small fw-semibold">' +
            U.esc(sec.label) +
            "</span></label></div>"
          );
        })
        .join("");

      document.getElementById("mntSrvAllBtn").onclick = function () {
        srvGrid.querySelectorAll(".mnt-srv-chk").forEach(function (c) {
          c.checked = true;
        });
      };
      document.getElementById("mntSrvNoneBtn").onclick = function () {
        srvGrid.querySelectorAll(".mnt-srv-chk").forEach(function (c) {
          c.checked = false;
        });
      };
      document.getElementById("mntSecAllBtn").onclick = function () {
        secGrid.querySelectorAll(".mnt-sec-chk").forEach(function (c) {
          c.checked = true;
        });
      };
      document.getElementById("mntSecNoneBtn").onclick = function () {
        secGrid.querySelectorAll(".mnt-sec-chk").forEach(function (c) {
          c.checked = false;
        });
      };

      const form = document.getElementById("admV3MaintForm");
      form.onsubmit = async function (e) {
        e.preventDefault();
        const btn = document.getElementById("mntSaveBtn");
        btn.disabled = true;
        try {
          const services = Array.from(
            srvGrid.querySelectorAll(".mnt-srv-chk:checked"),
          ).map(function (c) {
            return c.value;
          });
          const sections = Array.from(
            secGrid.querySelectorAll(".mnt-sec-chk:checked"),
          ).map(function (c) {
            return c.value;
          });
          const enabled = document.getElementById("mntEnabledSwitch").checked;
          if (enabled && services.length === 0 && sections.length === 0) {
            U.toast(
              "حدّد خدمة واحدة أو قسماً واحداً على الأقل لتفعيل الصيانة الانتقائية.",
              "warning",
            );
            return;
          }

          const res = await SVU_V3_MANAGER.saveMaintenance({
            enabled: enabled,
            services: services,
            sections: sections,
            message: document.getElementById("mntMessageIn").value,
            eta: document.getElementById("mntEtaIn").value,
          });
          if (!res.ok) return U.toast(res.error || "تعذر الحفظ.", "danger");

          bootstrap.Modal.getOrCreateInstance(modalEl).hide();
          U.toast(
            enabled
              ? "تم تفعيل الصيانة على " +
                  services.length +
                  " خدمة و" +
                  sections.length +
                  " قسم بنجاح!"
              : "تم إيقاف وضع الصيانة وعادت جميع الأقسام للعمل.",
            "success",
          );
          V3.hub.refreshAll();
        } finally {
          btn.disabled = false;
        }
      };

      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.maintenanceSwitch = MaintenanceSwitch;

  /* =========================================================
     16. المعاينة الحية لموبايل الطالب (Live Sandbox Mobile Preview)
     ========================================================= */
  const LiveSandboxPreview = {
    openModal(defaultPage) {
      if (!U.admin() || !U.isFeatureOn("adminLivePreview")) return;

      const modalEl = U.ensureModal(
        "admV3SandboxModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-phone-fill text-warning me-2"></i>المعاينة الحية لموبايل الطالب (Live Sandbox)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 text-center">' +
          '<div class="d-flex flex-wrap justify-content-center align-items-center gap-2 mb-3">' +
          '<select id="sbPageSelect" class="form-select form-select-sm" style="max-width:240px;">' +
          '<option value="index.html">الصفحة الرئيسية (index.html)</option>' +
          '<option value="order-request.html">صفحة الطلب (order-request.html)</option>' +
          '<option value="student-dashboard.html">متابعة طلباتي (student-dashboard.html)</option>' +
          '<option value="profile.html">حسابي (profile.html)</option>' +
          '<option value="track.html">متابعة الطلب اليدوي (track.html)</option>' +
          '<option value="download.html">صفحة التنزيل (download.html)</option>' +
          "</select>" +
          '<button type="button" id="sbReloadBtn" class="btn btn-sm btn-outline-primary fw-bold rounded-3"><i class="bi bi-arrow-clockwise me-1"></i>تحديث المعاينة</button>' +
          '<a id="sbOpenTabBtn" href="index.html" target="_blank" rel="noopener" class="btn btn-sm btn-outline-secondary rounded-3"><i class="bi bi-box-arrow-up-left me-1"></i>فتح بنافذة جديدة</a>' +
          "</div>" +
          '<div class="adm-sandbox-phone">' +
          '<div class="adm-sandbox-notch"></div>' +
          '<iframe id="sbPhoneIframe" title="معاينة موبايل الطالب"></iframe>' +
          "</div></div>",
        "modal-md",
      );

      const sel = document.getElementById("sbPageSelect");
      const frame = document.getElementById("sbPhoneIframe");
      const openBtn = document.getElementById("sbOpenTabBtn");

      const loadPage = function (pageUrl) {
        const clean = pageUrl || sel.value || "index.html";
        if (openBtn) openBtn.href = clean;
        if (frame) {
          frame.src =
            clean +
            (clean.includes("?") ? "&" : "?") +
            "_preview=" +
            Date.now();
        }
      };

      if (defaultPage) sel.value = defaultPage;
      sel.onchange = function () {
        loadPage(sel.value);
      };
      document.getElementById("sbReloadBtn").onclick = function () {
        loadPage(sel.value);
      };

      loadPage(sel.value);
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.sandbox = LiveSandboxPreview;

  /* =========================================================
     17. مراقب صحة Firebase ومنظّف التخزين وتذكير النسخ (Storage Guard)
     ========================================================= */
  const StorageGuard = {
    openModal() {
      if (!U.isOwner()) {
        return U.toast(
          "مراقب التخزين والنسخ الاحتياطي محصور بالمالك فقط.",
          "warning",
        );
      }

      const modalEl = U.ensureModal(
        "admV3StorageModal",
        '<div class="modal-header bg-dark text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-hdd-stack-fill text-warning me-2"></i>مراقب صحة Firebase ومنظّف التخزين والنسخ الاحتياطي</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div id="sgBackupBanner" class="mb-3"></div>' +
          '<div id="sgStatsGrid" class="row g-2 mb-3"></div>' +
          '<div class="adm-v3-soft-box mb-3">' +
          '<div class="fw-bold small text-primary mb-2"><i class="bi bi-cloud-download-fill me-1"></i>النسخ الاحتياطي الكامل الشامل (v3.0 JSON)</div>' +
          '<p class="small text-muted mb-2">يحفظ كل الطلبات، الطلاب، الكتالوج، الكوبونات، القاموس، وعروض الأسعار بملف آمن على جهازك ويلغي تنبيه النسخ لأسبوع.</p>' +
          '<button type="button" id="sgDownloadBackupBtn" class="btn btn-primary btn-sm fw-bold rounded-3"><i class="bi bi-download me-1"></i>تحميل نسخة احتياطية كاملة الآن</button>' +
          "</div>" +
          '<div class="adm-v3-soft-box">' +
          '<div class="fw-bold small text-danger mb-2"><i class="bi bi-stars me-1"></i>منظّف صور الإشعارات القديمة (توفير مساحة Firebase)</div>' +
          '<p class="small text-muted mb-2">يحذف صور الإشعارات فقط من الطلبات <strong>المكتملة أو الملغاة</strong> الأقدم من المدة المختارة — مع بقاء كل الأرقام والسجلات المالية سليمة 100%.</p>' +
          '<div class="d-flex flex-wrap align-items-center gap-2">' +
          '<select id="sgCleanDaysSel" class="form-select form-select-sm" style="max-width:200px;">' +
          '<option value="90">الأقدم من 90 يوماً</option>' +
          '<option value="180" selected>الأقدم من 180 يوماً (6 أشهر)</option>' +
          '<option value="365">الأقدم من سنة كاملة</option>' +
          "</select>" +
          '<button type="button" id="sgCleanNowBtn" class="btn btn-outline-danger btn-sm fw-bold rounded-3"><i class="bi bi-trash3 me-1"></i>تنظيف الصور القديمة الآن</button>' +
          "</div></div></div>",
        "modal-lg",
      );

      const render = function () {
        const st = SVU_V3_MANAGER.estimateStorageStats();
        const bannerEl = document.getElementById("sgBackupBanner");
        if (bannerEl) {
          bannerEl.innerHTML = st.backupOverdue
            ? '<div class="alert alert-warning border-0 rounded-3 py-2 px-3 small mb-0">' +
              '<i class="bi bi-exclamation-triangle-fill text-danger me-1"></i><strong>تذكير أمني:</strong> ' +
              (st.lastBackupAt
                ? "مضى " + st.daysSinceBackup + " يوماً منذ آخر نسخة احتياطية!"
                : "لم يتم أخذ نسخة احتياطية كاملة بعد — يُنصح بأخذ نسخة أسبوعياً.") +
              "</div>"
            : '<div class="alert alert-success border-0 rounded-3 py-2 px-3 small mb-0">' +
              '<i class="bi bi-shield-check me-1"></i>آخر نسخة احتياطية: <strong>' +
              U.fmtDateTime(st.lastBackupAt) +
              "</strong> (منذ " +
              st.daysSinceBackup +
              " يوم).</div>";
        }

        document.getElementById("sgStatsGrid").innerHTML =
          '<div class="col-6 col-md-3"><div class="adm-v3-soft-box text-center h-100">' +
          '<div class="fw-bold fs-5 text-primary">' +
          st.totalApproxMb +
          ' MB</div><div class="small text-muted">الحجم التقريبي</div></div></div>' +
          '<div class="col-6 col-md-3"><div class="adm-v3-soft-box text-center h-100">' +
          '<div class="fw-bold fs-5 text-warning">' +
          st.receiptImagesCount +
          '</div><div class="small text-muted">صور الإشعارات</div></div></div>' +
          '<div class="col-6 col-md-3"><div class="adm-v3-soft-box text-center h-100">' +
          '<div class="fw-bold fs-5 text-danger">' +
          st.receiptMb +
          ' MB</div><div class="small text-muted">مساحة الصور</div></div></div>' +
          '<div class="col-6 col-md-3"><div class="adm-v3-soft-box text-center h-100">' +
          '<div class="fw-bold fs-5 text-success">' +
          st.oldDoneReceiptsCount +
          '</div><div class="small text-muted">صور قديمة (+6 أشهر)</div></div></div>';
      };

      document.getElementById("sgDownloadBackupBtn").onclick = function () {
        if (typeof SVU_BACKUP !== "undefined") {
          const res = SVU_BACKUP.downloadBackupJson();
          if (res && res.ok) {
            U.toast("تم تحميل النسخة الاحتياطية الكاملة بنجاح!", "success");
            setTimeout(render, 300);
          } else {
            U.toast((res && res.error) || "تعذر التصدير.", "danger");
          }
        }
      };

      document.getElementById("sgCleanNowBtn").onclick = async function () {
        if (!U.isFounder()) {
          return U.toast("تنظيف التخزين محصور بالمالك المؤسّس فقط.", "warning");
        }
        const days = Number(
          document.getElementById("sgCleanDaysSel").value || 180,
        );
        const ok =
          typeof svuConfirm === "function"
            ? await svuConfirm({
                title: "تنظيف صور الإشعارات القديمة",
                message:
                  "سيتم إزالة صور الإشعارات من الطلبات المكتملة/الملغاة الأقدم من " +
                  days +
                  " يوماً (ستبقى جميع المبالغ والبيانات كما هي). هل أنت متأكد؟",
                confirmText: "نعم، تنظيف",
                variant: "danger",
              })
            : true;
        if (!ok) return;
        const btn = this;
        btn.disabled = true;
        try {
          const res = await SVU_V3_MANAGER.cleanOldReceiptImages(days);
          if (!res.ok) return U.toast(res.error || "تعذر التنظيف.", "danger");
          U.toast(
            "تم تنظيف صور " +
              res.cleanedCount +
              " طلب قديم وتحرير المساحة بنجاح!",
            "success",
          );
          render();
        } finally {
          btn.disabled = false;
        }
      };

      render();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.storageGuard = StorageGuard;

  /* =========================================================
     18. رادار البحث بلا نتائج + إدارة القاموس السياقي الأوفلاين
     ========================================================= */
  const GlossaryManager = {
    getUnansweredList() {
      if (typeof SVU_V3_MANAGER === "undefined") return [];
      const raw = (SVU_V3_MANAGER.getInsights() || {}).unansweredQueries || {};
      const out = [];
      Object.entries(raw).forEach(function (entry) {
        const key = entry[0];
        const val = entry[1];
        if (key === "updatedAt" || key === "items") return;
        if (val && typeof val === "object" && val.term) {
          out.push(Object.assign({ slug: key }, val));
        }
      });
      return out.sort(function (a, b) {
        return new Date(b.at || 0) - new Date(a.at || 0);
      });
    },

    openModal(initialTab) {
      if (!U.admin()) return;

      const progOpts = Object.entries(SVU_PROGRAMS || {})
        .map(function (e) {
          return (
            '<option value="' +
            U.esc(e[0]) +
            '">' +
            U.esc(e[1].name) +
            "</option>"
          );
        })
        .join("");

      const modalEl = U.ensureModal(
        "admV3GlossaryModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-translate text-warning me-2"></i>رادار البحث بلا نتائج + إدارة القاموس السياقي</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<ul class="nav nav-pills nav-fill gap-2 mb-3">' +
          '<li class="nav-item"><button type="button" class="nav-link active fw-bold small" id="gmTabQueriesBtn">كلمات البحث بلا نتائج</button></li>' +
          '<li class="nav-item"><button type="button" class="nav-link fw-bold small" id="gmTabTermsBtn">إدارة مصطلحات القاموس</button></li>' +
          "</ul>" +
          '<div id="gmQueriesPane"></div>' +
          '<div id="gmTermsPane" class="d-none">' +
          '<form id="gmAddTermForm" class="adm-v3-soft-box mb-3">' +
          '<input type="hidden" id="gmTermId" />' +
          '<div class="row g-2">' +
          '<div class="col-md-5">' +
          '<label class="form-label small fw-bold mb-1">المصطلح الإنكليزي *</label>' +
          '<input type="text" id="gmTermEn" class="form-control form-control-sm" dir="ltr" placeholder="e.g. Normalization" required />' +
          "</div>" +
          '<div class="col-md-4">' +
          '<label class="form-label small fw-bold mb-1">الترجمة العربية *</label>' +
          '<input type="text" id="gmTermAr" class="form-control form-control-sm" placeholder="تطبيع قواعد البيانات" required />' +
          "</div>" +
          '<div class="col-md-3">' +
          '<label class="form-label small fw-bold mb-1">الفرع</label>' +
          '<select id="gmTermProg" class="form-select form-select-sm"></select>' +
          "</div>" +
          '<div class="col-md-6">' +
          '<label class="form-label small fw-bold mb-1">الشرح المختصر</label>' +
          '<input type="text" id="gmTermExp" class="form-control form-control-sm" placeholder="شرح واضح ومباشر للمصطلح..." />' +
          "</div>" +
          '<div class="col-md-6">' +
          '<label class="form-label small fw-bold mb-1">مثال امتحاني / عملي</label>' +
          '<input type="text" id="gmTermEx" class="form-control form-control-sm" placeholder="كيف يرد في الوظائف أو الامتحان..." />' +
          "</div></div>" +
          '<div class="d-flex gap-2 mt-2">' +
          '<button type="submit" class="btn btn-primary btn-sm fw-bold px-3">حفظ المصطلح في القاموس</button>' +
          '<button type="button" id="gmResetTermBtn" class="btn btn-light border btn-sm">تفريغ</button>' +
          "</div></form>" +
          '<div id="gmTermsList" class="d-flex flex-column gap-2" style="max-height:300px;overflow-y:auto;"></div>' +
          "</div></div>",
        "modal-lg",
      );

      document.getElementById("gmTermProg").innerHTML = progOpts;

      const qBtn = document.getElementById("gmTabQueriesBtn");
      const tBtn = document.getElementById("gmTabTermsBtn");
      const qPane = document.getElementById("gmQueriesPane");
      const tPane = document.getElementById("gmTermsPane");

      const renderQueries = function () {
        const items = GlossaryManager.getUnansweredList();
        if (!items.length) {
          qPane.innerHTML =
            '<div class="text-center py-4 adm-v3-soft-box text-muted small">' +
            '<i class="bi bi-search display-5 opacity-25 d-block mb-2"></i>' +
            "لا توجد كلمات بحث بلا نتائج حالياً — كل ما بحث عنه الطلاب وجدوه!" +
            "</div>";
          return;
        }
        qPane.innerHTML =
          '<div class="d-flex justify-content-between align-items-center mb-2 small">' +
          '<span class="text-muted">اضغط «إضافة للقاموس» بجانب أي مصطلح لإضافته فوراً لطلابك:</span>' +
          (U.isOwner()
            ? '<button type="button" id="gmClearQueriesBtn" class="btn btn-sm btn-outline-danger py-0 px-2">مسح السجل</button>'
            : "") +
          "</div>" +
          items
            .map(function (it) {
              return (
                '<div class="adm-v3-soft-box mb-2 d-flex flex-wrap justify-content-between align-items-center gap-2 small">' +
                '<div><strong class="text-primary">' +
                U.esc(it.term) +
                '</strong> <span class="badge bg-light text-dark border ms-1">' +
                U.esc(it.source || "glossary") +
                '</span><div class="text-muted" style="font-size:0.72rem;">' +
                U.fmtDateTime(it.at) +
                "</div></div>" +
                '<button type="button" class="btn btn-sm btn-success fw-bold rounded-3 gm-turn-term-btn" data-term="' +
                U.esc(it.term) +
                '"><i class="bi bi-plus-circle me-1"></i>إضافة للقاموس</button></div>'
              );
            })
            .join("");

        qPane.querySelectorAll(".gm-turn-term-btn").forEach(function (b) {
          b.addEventListener("click", function () {
            document.getElementById("gmTermId").value = "";
            document.getElementById("gmTermEn").value = b.dataset.term || "";
            tBtn.click();
            document.getElementById("gmTermAr")?.focus();
          });
        });

        document
          .getElementById("gmClearQueriesBtn")
          ?.addEventListener("click", async function () {
            await SVU_V3_MANAGER.clearInsights("unanswered_queries");
            U.toast("تم مسح سجل الكلمات بلا نتائج.", "info");
            renderQueries();
          });
      };

      const renderTerms = function () {
        const listEl = document.getElementById("gmTermsList");
        const terms = SVU_V3_MANAGER.getGlossary();
        listEl.innerHTML = terms
          .map(function (t) {
            return (
              '<div class="adm-v3-soft-box py-2 d-flex flex-wrap justify-content-between align-items-center gap-2 small">' +
              '<div><strong dir="ltr" class="text-primary">' +
              U.esc(t.term) +
              "</strong> — <strong>" +
              U.esc(t.ar) +
              '</strong> <span class="badge bg-primary bg-opacity-10 text-primary ms-1">' +
              U.esc(U.programName(t.program)) +
              "</span></div>" +
              '<div class="d-flex gap-1">' +
              '<button type="button" class="btn btn-sm btn-outline-primary py-0 px-2 gm-edit-btn" data-id="' +
              U.esc(t.id) +
              '"><i class="bi bi-pencil"></i></button>' +
              '<button type="button" class="btn btn-sm btn-outline-danger py-0 px-2 gm-del-btn" data-id="' +
              U.esc(t.id) +
              '"><i class="bi bi-trash3"></i></button>' +
              "</div></div>"
            );
          })
          .join("");

        listEl.querySelectorAll(".gm-edit-btn").forEach(function (b) {
          b.addEventListener("click", function () {
            const target = terms.find(function (x) {
              return x.id === b.dataset.id;
            });
            if (!target) return;
            document.getElementById("gmTermId").value = target.id;
            document.getElementById("gmTermEn").value = target.term || "";
            document.getElementById("gmTermAr").value = target.ar || "";
            document.getElementById("gmTermProg").value =
              target.program || "other";
            document.getElementById("gmTermExp").value =
              target.explanation || "";
            document.getElementById("gmTermEx").value = target.example || "";
          });
        });

        listEl.querySelectorAll(".gm-del-btn").forEach(function (b) {
          b.addEventListener("click", async function () {
            await SVU_V3_MANAGER.deleteGlossaryTerm(b.dataset.id);
            U.toast("تم حذف المصطلح من القاموس.", "info");
            renderTerms();
          });
        });
      };

      const form = document.getElementById("gmAddTermForm");
      form.onsubmit = async function (e) {
        e.preventDefault();
        const res = await SVU_V3_MANAGER.saveGlossaryTerm({
          id: document.getElementById("gmTermId").value || undefined,
          term: document.getElementById("gmTermEn").value,
          ar: document.getElementById("gmTermAr").value,
          program: document.getElementById("gmTermProg").value,
          explanation: document.getElementById("gmTermExp").value,
          example: document.getElementById("gmTermEx").value,
        });
        if (!res.ok) return U.toast(res.error || "تعذر الحفظ.", "danger");
        form.reset();
        document.getElementById("gmTermId").value = "";
        U.toast("تم حفظ المصطلح ومزامنته للطلاب أوفلاين بنجاح!", "success");
        renderTerms();
      };

      document.getElementById("gmResetTermBtn").onclick = function () {
        form.reset();
        document.getElementById("gmTermId").value = "";
      };

      qBtn.onclick = function () {
        qBtn.classList.add("active");
        tBtn.classList.remove("active");
        qPane.classList.remove("d-none");
        tPane.classList.add("d-none");
        renderQueries();
      };
      tBtn.onclick = function () {
        tBtn.classList.add("active");
        qBtn.classList.remove("active");
        tPane.classList.remove("d-none");
        qPane.classList.add("d-none");
        renderTerms();
      };

      if (initialTab === "terms") tBtn.click();
      else qBtn.click();

      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },
  };

  V3.glossaryManager = GlossaryManager;

  /* =========================================================
     19. مركز القيادة الموحّد v3.0 (Command Hub + شريط الوصول السريع + مزامنة الضيوف)
     ========================================================= */
  let _lastGuestSyncAt = 0;

  const CommandHub = {
    getToolsList() {
      const fraudCount = V3.fraudGuard
        ? V3.fraudGuard.scanAllOrders().length
        : 0;
      const unassignedCount =
        typeof SVU_DB !== "undefined"
          ? SVU_DB.getOrders().filter(function (o) {
              return (
                o &&
                !o.assignedAdminId &&
                o.status !== "done" &&
                o.status !== "cancelled"
              );
            }).length
          : 0;
      const maint =
        typeof SVU_V3_MANAGER !== "undefined"
          ? SVU_V3_MANAGER.getMaintenance()
          : { enabled: false, services: [], sections: [] };
      const missedCount = GlossaryManager.getUnansweredList().length;
      const storage =
        typeof SVU_V3_MANAGER !== "undefined" && U.isOwner()
          ? SVU_V3_MANAGER.estimateStorageStats()
          : null;

      return [
        {
          id: "manual_order",
          title: "إضافة طلب يدوي / واتساب",
          desc: "إدراج طلب لطالب خارج التطبيق + رابط متابعة وتقييم بدون حساب",
          icon: "bi-whatsapp",
          color: "#16a34a",
          badge: "جديد",
          badgeCls: "bg-success",
          show: U.isFeatureOn("adminManualOrders"),
          action: "SVU_ADMIN_V3.manualOrder.openModal()",
        },
        {
          id: "maintenance",
          title: "مفتاح الصيانة المتعدد",
          desc: "إيقاف خدمة أو عدة خدمات وأقسام مؤقتاً للتحديث",
          icon: "bi-cone-striped",
          color: "#d97706",
          badge: maint.enabled
            ? "مفعّل (" + (maint.services.length + maint.sections.length) + ")"
            : "متوقف",
          badgeCls: maint.enabled ? "bg-danger" : "bg-secondary",
          show: U.isOwner() || U.hasPerm("manageCatalog"),
          action: "SVU_ADMIN_V3.maintenanceSwitch.openModal()",
        },
        {
          id: "fraud_guard",
          title: "فاحص الإشعارات المكرّرة",
          desc: "كشف تكرار صور الإشعارات ببصمة dHash وأرقام الحوالات",
          icon: "bi-shield-exclamation",
          color: "#dc2626",
          badge: fraudCount > 0 ? fraudCount + " تنبيه!" : "نظيف ✓",
          badgeCls: fraudCount > 0 ? "bg-danger" : "bg-success",
          show: U.isFeatureOn("adminFraudGuard"),
          action: "SVU_ADMIN_V3.fraudGuard.openModal()",
        },
        {
          id: "heatmap",
          title: "خريطة الضغط (14 يوماً)",
          desc: "توقّع أيام الاكتظاظ قبل حدوثها وتفعيل الضغط العالي",
          icon: "bi-calendar3-range-fill",
          color: "#0284c7",
          badge: "تنبؤي",
          badgeCls: "bg-primary",
          show: U.isFeatureOn("adminWorkloadHeatmap"),
          action: "SVU_ADMIN_V3.workloadHeatmap.openModal()",
        },
        {
          id: "dispatcher",
          title: "الموزّع الذكي للمشرفين",
          desc: "ترشيح أفضل مشرف متاح حسب الاختصاص والضغط والتقييم",
          icon: "bi-diagram-3-fill",
          color: "#4f46e5",
          badge: unassignedCount > 0 ? unassignedCount + " بانتظار" : "موزّع ✓",
          badgeCls: unassignedCount > 0 ? "bg-warning text-dark" : "bg-success",
          show: U.isOwner() || U.hasPerm("assignOrders"),
          action: "SVU_ADMIN_V3.dispatcher.openModal()",
        },
        {
          id: "quotes",
          title: "روابط عرض السعر الخاص",
          desc: "توليد رابط بسعر وعربون مخصّص للمشاريع والطلبات الخاصة",
          icon: "bi-link-45deg",
          color: "#0f766e",
          badge: "مبيعات",
          badgeCls: "bg-info text-dark",
          show: U.isFeatureOn("adminCustomQuotes"),
          action: "SVU_ADMIN_V3.customQuotes.openModal()",
        },
        {
          id: "net_profit",
          title: "حاسبة الربح الصافي السرية",
          desc: "حساب صافي الربح بعد عمولة المشرف والمصاريف بالسوري والدولار",
          icon: "bi-lock-fill",
          color: "#0f2942",
          badge: "للمالك",
          badgeCls: "bg-dark",
          show: U.isOwner(),
          action: "SVU_ADMIN_V3.netProfit.openModal()",
        },
        {
          id: "cashflow",
          title: "متوقّع السيولة ومواسم الأفرع",
          desc: "التدفق النقدي القادم من الدفعات الثانية ونشاط كل فرع",
          icon: "bi-cash-stack",
          color: "#15803d",
          badge: "مالي",
          badgeCls: "bg-success",
          show: U.isOwner() || U.hasPerm("viewRevenue"),
          action: "SVU_ADMIN_V3.cashflow.openModal()",
        },
        {
          id: "dropoff",
          title: "تحليل التسرّب (Drop-off)",
          desc: "نسبة التحويل بين من حسب السعر ومن أكمل إرسال الطلب",
          icon: "bi-funnel-fill",
          color: "#7c3aed",
          badge: "تحليلات",
          badgeCls: "bg-primary",
          show: U.isFeatureOn("adminDropOffRadar"),
          action: "SVU_ADMIN_V3.dropOff.openModal()",
        },
        {
          id: "winback",
          title: "رادار استرجاع الـ VIP",
          desc: "عملاء مميزون غائبون منذ +30 يوماً مع رسالة واتساب جاهزة",
          icon: "bi-arrow-repeat",
          color: "#ea580c",
          badge: "ولاء",
          badgeCls: "bg-warning text-dark",
          show: U.isFeatureOn("adminWinBackRadar"),
          action: "SVU_ADMIN_V3.winBack.openModal()",
        },
        {
          id: "promo",
          title: "مولّد بوستات وستوريات A+",
          desc: "تصميم بوست أو ستوري عالي الدقة من أي كوبون أو تقييم 5★",
          icon: "bi-magic",
          color: "#be123c",
          badge: "استوديو",
          badgeCls: "bg-danger",
          show: U.isFeatureOn("adminPromoGenerator"),
          action: "SVU_ADMIN_V3.promoGenerator.openModal()",
        },
        {
          id: "audit",
          title: "آلة الزمن والتراجع (Undo)",
          desc: "سجل التعديلات الحساسة واستعادة الحالة السابقة بضغطة زر",
          icon: "bi-clock-history",
          color: "#334155",
          badge: "أمان",
          badgeCls: "bg-dark",
          show: U.isFeatureOn("adminAuditUndo"),
          action: "SVU_ADMIN_V3.audit.openModal()",
        },
        {
          id: "glossary",
          title: "رادار البحث والقاموس",
          desc: "مصطلحات بحث عنها الطلاب بلا نتائج + تعديل القاموس الأوفلاين",
          icon: "bi-translate",
          color: "#0d9488",
          badge: missedCount > 0 ? missedCount + " جديد" : "محدّث",
          badgeCls: missedCount > 0 ? "bg-warning text-dark" : "bg-success",
          show: U.isFeatureOn("adminUnansweredQueries"),
          action: "SVU_ADMIN_V3.glossaryManager.openModal()",
        },
        {
          id: "sandbox",
          title: "معاينة موبايل الطالب",
          desc: "اختبار صفحات التطبيق مباشرة داخل إطار هاتف تفاعلي",
          icon: "bi-phone-fill",
          color: "#1d4ed8",
          badge: "حي",
          badgeCls: "bg-primary",
          show: U.isFeatureOn("adminLivePreview"),
          action: "SVU_ADMIN_V3.sandbox.openModal()",
        },
        {
          id: "storage",
          title: "منظّف التخزين والنسخ",
          desc: "حجم صور الإشعارات، تنظيف الأرشيف القديم، وتذكير النسخ",
          icon: "bi-hdd-stack-fill",
          color: "#475569",
          badge: storage && storage.backupOverdue ? "نسخ متأخر!" : "سليم ✓",
          badgeCls:
            storage && storage.backupOverdue ? "bg-danger" : "bg-success",
          show: U.isOwner(),
          action: "SVU_ADMIN_V3.storageGuard.openModal()",
        },
        {
          id: "pin_setup",
          title: "القفل السريع برمز PIN",
          desc: "ضبط أو تغيير رمز القفل السريع للوحة (اختصار Alt + L)",
          icon: "bi-key-fill",
          color: "#b45309",
          badge: V3.pinLock.hasPin() ? "مفعّل ✓" : "غير مضبوط",
          badgeCls: V3.pinLock.hasPin() ? "bg-success" : "bg-secondary",
          show: U.isFeatureOn("adminPinLock"),
          action: "SVU_ADMIN_V3.pinLock.openSetupModal(false)",
        },
      ].filter(function (t) {
        return t.show;
      });
    },

    buildGridHtml() {
      const tools = this.getToolsList();
      return (
        '<div class="row g-2 g-md-3">' +
        tools
          .map(function (t) {
            return (
              '<div class="col-6 col-md-4 col-xl-3">' +
              '<button type="button" class="adm-v3-tile-btn" onclick="' +
              t.action +
              '">' +
              '<div class="d-flex align-items-center justify-content-between gap-2 w-100">' +
              '<span class="adm-v3-badge-dot" style="background:' +
              t.color +
              ';"><i class="bi ' +
              t.icon +
              '"></i></span>' +
              '<span class="badge ' +
              t.badgeCls +
              ' rounded-pill" style="font-size:0.66rem;">' +
              U.esc(t.badge) +
              "</span></div>" +
              '<div class="fw-bold small">' +
              U.esc(t.title) +
              "</div>" +
              '<div class="text-muted" style="font-size:0.73rem;line-height:1.38;">' +
              U.esc(t.desc) +
              "</div></button></div>"
            );
          })
          .join("") +
        "</div>"
      );
    },

    renderHubInto(containerId) {
      const host = document.getElementById(containerId);
      if (!host || !U.admin()) return;
      host.innerHTML = this.buildGridHtml();
    },

    openHubModal() {
      if (!U.admin()) return;
      const modalEl = U.ensureModal(
        "admV3HubModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-stars text-warning me-2"></i>مركز أدوات الإدارة المتقدّمة (الإصدار v3.0)</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div id="admV3HubModalBody" class="modal-body p-3 p-md-4"></div>',
        "modal-xl",
      );
      document.getElementById("admV3HubModalBody").innerHTML =
        this.buildGridHtml();
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    },

    renderQuickBar(containerId) {
      const bar = document.getElementById(containerId);
      if (!bar || !U.admin()) return;
      const maint = SVU_V3_MANAGER.getMaintenance();
      const fraudCount = V3.fraudGuard
        ? V3.fraudGuard.scanAllOrders().length
        : 0;

      bar.innerHTML =
        '<div class="adm-v3-quickbar">' +
        '<button type="button" class="btn btn-success btn-sm fw-bold rounded-3" onclick="SVU_ADMIN_V3.manualOrder.openModal()">' +
        '<i class="bi bi-whatsapp me-1"></i>+ إضافة طلب يدوي</button>' +
        '<button type="button" class="btn btn-primary btn-sm fw-bold rounded-3" onclick="SVU_ADMIN_V3.hub.openHubModal()">' +
        '<i class="bi bi-grid-3x3-gap-fill text-warning me-1"></i>أدوات v3.0 المتقدّمة</button>' +
        (U.isOwner() || U.hasPerm("manageCatalog")
          ? '<button type="button" class="btn btn-sm fw-bold rounded-3 ' +
            (maint.enabled ? "btn-danger" : "btn-outline-warning text-dark") +
            '" onclick="SVU_ADMIN_V3.maintenanceSwitch.openModal()">' +
            '<i class="bi bi-cone-striped me-1"></i>' +
            (maint.enabled ? "الصيانة مفعّلة!" : "مفتاح الصيانة") +
            "</button>"
          : "") +
        (fraudCount > 0
          ? '<button type="button" class="btn btn-danger btn-sm fw-bold rounded-3" onclick="SVU_ADMIN_V3.fraudGuard.openModal()">' +
            '<i class="bi bi-shield-exclamation me-1"></i>تكرار إشعار (' +
            fraudCount +
            ")</button>"
          : "") +
        '<button type="button" class="btn btn-outline-dark btn-sm fw-bold rounded-3" onclick="SVU_ADMIN_V3.pinLock.lockScreen()" title="قفل الشاشة السريع (Alt + L)">' +
        '<i class="bi bi-shield-lock-fill me-1"></i>قفل سريع</button>' +
        "</div>";
    },

    // مزامنة تقييمات الطلبات اليدوية (من guest_tracks إلى orders) بصمت وبأمان
    async syncGuestRatingsSilently() {
      if (!U.admin() || typeof SVU_V3_MANAGER === "undefined") return;
      if (Date.now() - _lastGuestSyncAt < 30000) return;
      _lastGuestSyncAt = Date.now();
      const count = await SVU_V3_MANAGER.syncGuestRatingsIntoOrders();
      if (count > 0) {
        U.toast(
          "تمت مزامنة " +
            count +
            " تقييم جديد وصل عبر روابط المتابعة المباشرة!",
          "success",
        );
      }
    },

    refreshAll() {
      if (!U.admin()) return;
      this.renderHubInto("adminV3HubContainer");
      this.renderQuickBar("adminV3QuickBar");
      this.syncGuestRatingsSilently().catch(function () {});
    },
  };

  V3.hub = CommandHub;

  // دوال مساعدة جاهزة لاستدعائها من جدول الطلبات في admin.js للطلبات اليدوية
  V3.copyOrderGuestTrackUrl = function (orderId) {
    const o = SVU_DB.getOrderById(orderId);
    const url = V3.manualOrder.getTrackLinkForOrder(o);
    if (!url) return U.toast("لا يوجد رابط متابعة لهذا الطلب.", "info");
    U.copy(url, "تم نسخ رابط المتابعة والتقييم للطالب!");
  };

  V3.sendOrderGuestTrackWhatsApp = function (orderId) {
    const o = SVU_DB.getOrderById(orderId);
    const url = V3.manualOrder.getTrackLinkForOrder(o);
    if (!url) return;
    const rawPhone = String(o.phone || "").replace(/[^\d]/g, "");
    const cleanWa =
      rawPhone.startsWith("09") && rawPhone.length === 10
        ? "963" + rawPhone.slice(1)
        : rawPhone;
    const msg =
      "مرحباً " +
      (o.studentName || "") +
      " 🌷\nتابع حالة طلبك رقم *" +
      o.id +
      "* (" +
      (o.courseCode || "") +
      ") وقُم بتقييم الخدمة عند الاكتمال مباشرة عبر هذا الرابط:\n" +
      url;
    window.open(
      (cleanWa ? "https://wa.me/" + cleanWa : "https://wa.me/") +
        "?text=" +
        encodeURIComponent(msg),
      "_blank",
    );
  };

  // الربط التلقائي مع أحداث لوحة التحكم
  document.addEventListener("DOMContentLoaded", function () {
    setTimeout(function () {
      CommandHub.refreshAll();
    }, 600);
  });

  [
    "svu:auth-state-ready",
    "svu:orders-updated",
    "svu:students-updated",
    "svu:catalog-updated",
    "svu:v3-maintenance-updated",
    "svu:v3-audit-updated",
    "svu:v3-quotes-updated",
    "svu:v3-insights-updated",
    "svu:v3-security-updated",
  ].forEach(function (evtName) {
    window.addEventListener(evtName, function () {
      setTimeout(function () {
        CommandHub.refreshAll();
      }, 120);
    });
  });
})(SVU_ADMIN_V3);

/* === نهاية ملف assets/js/svu-admin-v3.js (الإصدار v3.0 الكامل) === */
