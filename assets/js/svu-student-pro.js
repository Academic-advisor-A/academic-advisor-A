/* =========================================================
   منصة المرشد الأكاديمي (SVU) - أدوات الطالب الاحترافية v3.0
   (assets/js/svu-student-pro.js) — الجزء 1 من 3
   يشمل: التنسيقات المشتركة + درع الخصوصية السريع +
   حارس الصيانة الانتقائية المتعددة + مُزامن التوقيت التلقائي
   ========================================================= */

const SVU_STUDENT_PRO = (window.SVU_STUDENT_PRO = window.SVU_STUDENT_PRO || {});

(function initSvuStudentProCore(PRO) {
  "use strict";

  const PRIVACY_LOCAL_KEY = "svu_privacy_mode_v1";
  const TZ_LOCAL_KEY = "svu_preferred_tz_v1";
  const UNI_UTC_OFFSET_MIN = 180; // التوقيت المعتمد للجامعة (UTC+3 ثابت)

  const U = {
    esc(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    },

    isFeatureOn(key) {
      if (typeof SVU_FEATURES !== "undefined" && SVU_FEATURES.isEnabled) {
        return SVU_FEATURES.isEnabled(key);
      }
      return true;
    },

    getStudent() {
      return typeof SVU_AUTH !== "undefined" && SVU_AUTH.getCurrentStudent
        ? SVU_AUTH.getCurrentStudent()
        : null;
    },

    storageKey(prefix) {
      const stu = this.getStudent();
      return prefix + "_" + (stu && stu.id ? stu.id : "guest");
    },

    loadLocal(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },

    saveLocal(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch (e) {}
    },

    toast(msg, type, title) {
      if (typeof showToast === "function") {
        showToast(msg, type || "info", title);
      }
    },

    vibrate(pattern) {
      if (typeof svuVibrate === "function") svuVibrate(pattern || 20);
    },

    ensureModal(id, innerHtml, sizeClass) {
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
          innerHtml +
          "</div></div>";
        document.body.appendChild(el);
      }
      return el;
    },
  };

  PRO._util = U;

  /* =========================================================
     1. حقن التنسيقات المشتركة لأدوات v3.0 (نهاري + ليلي)
     ========================================================= */
  function injectStyles() {
    if (document.getElementById("svuStudentProV3Styles")) return;
    const style = document.createElement("style");
    style.id = "svuStudentProV3Styles";
    style.textContent = `
      /* درع الخصوصية السريع */
      body.svu-privacy-active .svu-privacy-blur,
      body.svu-privacy-active #calcFinalPrice,
      body.svu-privacy-active #calcBasePrice,
      body.svu-privacy-active #calcUsdPrice,
      body.svu-privacy-active #calcDepositNowSyp,
      body.svu-privacy-active #calcDepositLaterSyp,
      body.svu-privacy-active #orderWalletAvailText,
      body.svu-privacy-active #profileEmail,
      body.svu-privacy-active #profilePhone,
      body.svu-privacy-active #bannerStudentId,
      body.svu-privacy-active #dashStudentMeta,
      body.svu-privacy-active #floatFinalPrice,
      body.svu-privacy-active .svu-price-chip,
      body.svu-privacy-active .svu-order-card-head .fw-bold,
      body.svu-privacy-active .svu-order-card-body strong.text-primary {
        filter: blur(7px) !important;
        transition: filter 0.2s ease;
        user-select: none;
      }

      body.svu-privacy-active .svu-privacy-blur:hover,
      body.svu-privacy-active #calcFinalPrice:hover,
      body.svu-privacy-active #profileEmail:hover,
      body.svu-privacy-active #profilePhone:hover,
      body.svu-privacy-active .svu-order-card-body strong.text-primary:hover {
        filter: blur(0) !important;
      }

      .svu-privacy-btn.is-active {
        background-color: #f59e0b !important;
        color: #0f172a !important;
        border-color: #f59e0b !important;
      }

      /* بطاقات وأدوات v3.0 */
      .svu-v3-panel {
        background-color: var(--surface-alt, #f8fafc);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 14px;
        padding: 14px;
      }

      body.dark-mode .svu-v3-panel {
        background-color: var(--surface-alt, #18263d);
        border-color: #334155;
      }

      .svu-v3-clock-card {
        background: linear-gradient(135deg, #0f2942 0%, #1e56a0 100%);
        color: #ffffff;
        border-radius: 16px;
        padding: 16px;
      }

      .svu-v3-clock-box {
        background: rgba(255, 255, 255, 0.12);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 12px;
        padding: 12px;
        text-align: center;
      }

      .svu-conflict-alert {
        background-color: rgba(220, 38, 38, 0.1);
        border: 1px solid rgba(220, 38, 38, 0.35);
        color: #b91c1c;
        border-radius: 12px;
        padding: 10px 14px;
      }

      body.dark-mode .svu-conflict-alert {
        background-color: rgba(239, 68, 68, 0.16);
        color: #fca5a5;
      }

      .svu-glossary-item {
        background-color: var(--surface, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 14px;
        padding: 13px 15px;
        transition: border-color 0.15s ease, transform 0.15s ease;
      }

      .svu-glossary-item:hover {
        border-color: #f59e0b;
      }

      body.dark-mode .svu-glossary-item {
        background-color: var(--surface, #111c2e);
        border-color: #293852;
      }

      .svu-maint-card {
        background: linear-gradient(
          135deg,
          rgba(245, 158, 11, 0.12),
          rgba(15, 41, 66, 0.08)
        );
        border: 1.5px solid rgba(245, 158, 11, 0.45);
        border-radius: 18px;
        padding: 24px 20px;
        text-align: center;
      }

      .svu-service-maint-badge {
        position: absolute;
        top: 10px;
        left: 10px;
        z-index: 3;
        font-size: 0.7rem;
        padding: 4px 9px;
      }

      .svu-task-chip-done {
        text-decoration: line-through;
        opacity: 0.65;
      }
    `;
    document.head.appendChild(style);
  }

  /* =========================================================
     2. درع الخصوصية السريع بلمسة واحدة (Privacy Blur Shield)
     ========================================================= */
  const PrivacyShield = {
    isEnabled() {
      try {
        return localStorage.getItem(PRIVACY_LOCAL_KEY) === "1";
      } catch (e) {
        return false;
      }
    },

    syncButtons() {
      const active = document.body.classList.contains("svu-privacy-active");
      document.querySelectorAll(".svu-privacy-btn").forEach(function (btn) {
        btn.classList.toggle("is-active", active);
        btn.title = active
          ? "درع الخصوصية مفعّل (اضغط لإظهار البيانات)"
          : "تفعيل درع الخصوصية السريع (تمويه الأرقام والبيانات)";
        const icon = btn.querySelector("i");
        if (icon) {
          icon.className = active ? "bi bi-eye-slash-fill" : "bi bi-eye-fill";
        }
      });
    },

    apply(enabled, persistToCloud) {
      const state = Boolean(enabled);
      document.body.classList.toggle("svu-privacy-active", state);
      try {
        localStorage.setItem(PRIVACY_LOCAL_KEY, state ? "1" : "0");
      } catch (e) {}
      this.syncButtons();

      if (persistToCloud) {
        const stu = U.getStudent();
        if (stu && typeof SVU_AUTH.updateStudentPrivacyMode === "function") {
          SVU_AUTH.updateStudentPrivacyMode(stu.id, state).catch(
            function () {},
          );
        }
      }
    },

    toggle() {
      if (!U.isFeatureOn("privacyShield")) return;
      U.vibrate(20);
      const next = !document.body.classList.contains("svu-privacy-active");
      this.apply(next, true);
      U.toast(
        next
          ? "تم تفعيل درع الخصوصية — تم تمويه الأرقام والبيانات الحساسة (مرّر على أي رقم لرؤيته مؤقتاً)."
          : "تم إيقاف درع الخصوصية وإظهار البيانات بشكل طبيعي.",
        next ? "warning" : "info",
      );
    },

    mountButtons() {
      if (!U.isFeatureOn("privacyShield")) return;
      if (document.body?.getAttribute("data-svu-page") === "admin") return;

      // زر الترويسة للموبايل
      const mobileActions = document.querySelector(
        ".svu-app-header .svu-header-actions",
      );
      if (mobileActions && !mobileActions.querySelector(".svu-privacy-btn")) {
        const mBtn = document.createElement("button");
        mBtn.type = "button";
        mBtn.className = "svu-icon-btn svu-privacy-btn";
        mBtn.setAttribute("aria-label", "درع الخصوصية السريع");
        mBtn.innerHTML = '<i class="bi bi-eye-fill"></i>';
        mBtn.addEventListener("click", function () {
          PrivacyShield.toggle();
        });
        mobileActions.prepend(mBtn);
      }

      // زر الهيدر للابتوب
      const navArea = document.getElementById("navAuthArea");
      if (navArea && !navArea.querySelector(".svu-privacy-btn")) {
        const dBtn = document.createElement("button");
        dBtn.type = "button";
        dBtn.className =
          "btn btn-outline-light px-2 py-1 d-flex align-items-center justify-content-center svu-privacy-btn";
        dBtn.style.cssText = "width:38px;height:38px;";
        dBtn.setAttribute("aria-label", "درع الخصوصية السريع");
        dBtn.innerHTML = '<i class="bi bi-eye-fill"></i>';
        dBtn.addEventListener("click", function () {
          PrivacyShield.toggle();
        });
        navArea.prepend(dBtn);
      }

      this.syncButtons();
    },

    init() {
      if (document.body?.getAttribute("data-svu-page") === "admin") return;
      const stu = U.getStudent();
      const saved =
        this.isEnabled() || Boolean(stu && stu.privacyMode === true);
      if (saved) this.apply(true, false);
      this.mountButtons();

      if (!window._svuPrivacyKeyBound) {
        window._svuPrivacyKeyBound = true;
        document.addEventListener("keydown", function (e) {
          if (
            e.altKey &&
            (e.key === "p" || e.key === "P" || e.code === "KeyP")
          ) {
            e.preventDefault();
            PrivacyShield.toggle();
          }
        });
      }
    },
  };

  PRO.privacy = PrivacyShield;
  PRO.togglePrivacyShield = function () {
    PrivacyShield.toggle();
  };

  /* =========================================================
     3. حارس الصيانة الانتقائية المتعددة (Granular Maintenance Guard)
     ========================================================= */
  const MaintenanceGuard = {
    getState() {
      if (
        typeof SVU_V3_MANAGER !== "undefined" &&
        SVU_V3_MANAGER.getMaintenance
      ) {
        return SVU_V3_MANAGER.getMaintenance();
      }
      return {
        enabled: false,
        services: [],
        sections: [],
        message: "",
        eta: "",
      };
    },

    isSectionBlocked(sectionKey) {
      const m = this.getState();
      return Boolean(m.enabled && m.sections.includes(sectionKey));
    },

    isServiceBlocked(serviceKey) {
      const m = this.getState();
      return Boolean(m.enabled && m.services.includes(serviceKey));
    },

    showBlockedModal(targetLabel) {
      const m = this.getState();
      const modalEl = U.ensureModal(
        "svuV3MaintenanceModal",
        '<div class="modal-header bg-warning text-dark border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-tools me-2"></i>تحديث وصيانة مؤقتة</h6>' +
          '<button type="button" class="btn-close" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-4 text-center">' +
          '<div class="mx-auto mb-3 rounded-4 d-flex align-items-center justify-content-center" style="width:68px;height:68px;background:rgba(245,158,11,0.16);color:#d97706;">' +
          '<i class="bi bi-cone-striped fs-1"></i></div>' +
          '<h5 id="svuMaintModalTitle" class="fw-bold mb-2"></h5>' +
          '<p id="svuMaintModalMsg" class="small text-muted mb-3"></p>' +
          '<div id="svuMaintModalEta" class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-3 py-2 mb-3 d-none"></div>' +
          '<div class="d-grid"><button type="button" class="btn btn-primary fw-bold rounded-3" data-bs-dismiss="modal">حسناً، فهمت</button></div>' +
          "</div>",
        "modal-sm",
      );

      document.getElementById("svuMaintModalTitle").textContent = targetLabel
        ? "«" + targetLabel + "» قيد التحديث حالياً"
        : "هذا القسم قيد التحديث حالياً";
      document.getElementById("svuMaintModalMsg").textContent =
        m.message ||
        "نقوم حالياً بتطوير وتحسين هذا القسم — سيعود للعمل خلال وقت قصير.";
      const etaEl = document.getElementById("svuMaintModalEta");
      if (m.eta) {
        etaEl.innerHTML =
          '<i class="bi bi-clock-history me-1"></i>العودة المتوقعة: ' +
          U.esc(m.eta);
        etaEl.classList.remove("d-none");
      } else {
        etaEl.classList.add("d-none");
      }

      if (window.bootstrap && bootstrap.Modal) {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
      }
    },

    guardSection(sectionKey, label) {
      if (this.isSectionBlocked(sectionKey)) {
        this.showBlockedModal(label);
        return false;
      }
      return true;
    },

    applyPageGuards() {
      if (document.body?.getAttribute("data-svu-page") === "admin") return;
      const m = this.getState();

      // 1) حماية صفحة تقديم الطلبات بالكامل أو خدمات محددة داخلها
      const orderForm = document.getElementById("orderRequestForm");
      if (orderForm) {
        let fullNotice = document.getElementById("svuOrderPageMaintNotice");
        if (m.enabled && m.sections.includes("order_page")) {
          orderForm.classList.add("d-none");
          if (!fullNotice) {
            fullNotice = document.createElement("div");
            fullNotice.id = "svuOrderPageMaintNotice";
            fullNotice.className = "svu-maint-card mb-4";
            orderForm.parentElement.prepend(fullNotice);
          }
          fullNotice.innerHTML =
            '<i class="bi bi-cone-striped text-warning display-4 d-block mb-2"></i>' +
            '<h5 class="fw-bold mb-2">صفحة تقديم الطلبات قيد الصيانة والتحديث حالياً</h5>' +
            '<p class="small text-muted mb-2">' +
            U.esc(m.message) +
            "</p>" +
            (m.eta
              ? '<div class="badge bg-primary rounded-pill px-3 py-2 mb-3"><i class="bi bi-clock me-1"></i>العودة المتوقعة: ' +
                U.esc(m.eta) +
                "</div>"
              : "") +
            '<div><a href="index.html" class="btn btn-outline-primary btn-sm fw-bold rounded-3 px-4">العودة للصفحة الرئيسية</a></div>';
        } else {
          orderForm.classList.remove("d-none");
          if (fullNotice) fullNotice.remove();
        }

        // تعطيل الخدمات المحددة بالصيانة داخل قائمة #serviceSelect فقط
        const srvSel = document.getElementById("serviceSelect");
        if (srvSel) {
          Array.from(srvSel.options).forEach(function (opt) {
            if (!opt.value) return;
            const origText = opt.dataset.origLabel || opt.textContent;
            opt.dataset.origLabel = origText;
            const blocked = m.enabled && m.services.includes(opt.value);
            opt.disabled = blocked;
            opt.textContent = blocked
              ? origText + " — [قيد الصيانة]"
              : origText;
          });
          if (srvSel.value && m.enabled && m.services.includes(srvSel.value)) {
            const blockedLabel =
              (typeof SVU_SERVICES !== "undefined" &&
                SVU_SERVICES[srvSel.value] &&
                SVU_SERVICES[srvSel.value].name) ||
              "هذه الخدمة";
            srvSel.value = "";
            srvSel.dispatchEvent(new Event("change", { bubbles: true }));
            this.showBlockedModal(blockedLabel);
          }
        }
      }

      // 2) وسم بطاقات الخدمات في الصفحة الرئيسية التي تخضع للصيانة
      const homeGrid = document.getElementById("homeServicesGrid");
      if (homeGrid) {
        homeGrid
          .querySelectorAll('a[href*="order-request.html?service="]')
          .forEach(function (link) {
            try {
              const u = new URL(
                link.getAttribute("href"),
                window.location.href,
              );
              const srvKey = u.searchParams.get("service");
              const isBlocked =
                m.enabled &&
                (m.sections.includes("order_page") ||
                  (srvKey && m.services.includes(srvKey)));
              const host = link.closest(".service-card") || link;
              host.style.position = "relative";
              const oldBadge = host.querySelector(".svu-service-maint-badge");
              if (oldBadge) oldBadge.remove();

              if (isBlocked) {
                link.dataset.svuMaintBlocked =
                  (typeof SVU_SERVICES !== "undefined" &&
                    SVU_SERVICES[srvKey] &&
                    SVU_SERVICES[srvKey].name) ||
                  "الخدمة";
                const b = document.createElement("span");
                b.className =
                  "badge bg-warning text-dark rounded-pill svu-service-maint-badge shadow-sm";
                b.innerHTML = '<i class="bi bi-tools me-1"></i>قيد الصيانة';
                host.appendChild(b);
              } else {
                delete link.dataset.svuMaintBlocked;
              }
            } catch (e) {}
          });
      }
    },

    bindGlobalInterceptor() {
      if (window._svuMaintClickBound) return;
      window._svuMaintClickBound = true;
      document.addEventListener(
        "click",
        function (e) {
          const blockedLink = e.target.closest("[data-svu-maint-blocked]");
          if (blockedLink) {
            e.preventDefault();
            e.stopPropagation();
            MaintenanceGuard.showBlockedModal(
              blockedLink.dataset.svuMaintBlocked,
            );
            return;
          }
          const secEl = e.target.closest("[data-svu-maint-section]");
          if (secEl) {
            const secKey = secEl.getAttribute("data-svu-maint-section");
            const secLabel = secEl.getAttribute("data-svu-maint-label") || "";
            if (MaintenanceGuard.isSectionBlocked(secKey)) {
              e.preventDefault();
              e.stopPropagation();
              MaintenanceGuard.showBlockedModal(secLabel);
            }
          }
        },
        true,
      );
    },
  };

  PRO.maintenance = MaintenanceGuard;

  /* =========================================================
     4. مُزامن التوقيت التلقائي لطلاب الاغتراب والمقيمين (UTC+3)
     يقرأ توقيت الجهاز تلقائياً + اختيار الدولة (بدون ذكر أي اسم مدينة محظور)
     ========================================================= */
  const TIMEZONE_PRESETS = [
    { id: "auto", label: "تلقائي (توقيت جهازي الحالي)" },
    { id: "Etc/GMT-3", label: "التوقيت المعتمد للجامعة (UTC+3)" },
    {
      id: "Asia/Riyadh",
      label: "السعودية / قطر / الكويت / البحرين / العراق / الأردن",
    },
    { id: "Asia/Dubai", label: "الإمارات / سلطنة عُمان (UTC+4)" },
    { id: "Africa/Cairo", label: "مصر" },
    { id: "Asia/Beirut", label: "لبنان" },
    { id: "Europe/Istanbul", label: "تركيا (UTC+3)" },
    {
      id: "Europe/Berlin",
      label: "ألمانيا / النمسا / فرنسا / هولندا / السويد",
    },
    { id: "Europe/London", label: "بريطانيا (المملكة المتحدة)" },
    { id: "America/New_York", label: "شرق أمريكا وكندا (EST / EDT)" },
    { id: "America/Los_Angeles", label: "غرب أمريكا وكندا (PST / PDT)" },
    { id: "Australia/Sydney", label: "أستراليا (الشرق)" },
  ];

  let _tzClockInterval = null;

  const TimezoneSync = {
    getDeviceTimeZone() {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "Etc/GMT-3";
      } catch (e) {
        return "Etc/GMT-3";
      }
    },

    getSelectedPreference() {
      const stu = U.getStudent();
      if (stu && stu.preferredTimezone) return stu.preferredTimezone;
      try {
        return localStorage.getItem(TZ_LOCAL_KEY) || "auto";
      } catch (e) {
        return "auto";
      }
    },

    getEffectiveTimeZone() {
      const pref = this.getSelectedPreference();
      return pref === "auto" ? this.getDeviceTimeZone() : pref;
    },

    getEffectiveLabel() {
      const pref = this.getSelectedPreference();
      if (pref === "auto") {
        const devTz = this.getDeviceTimeZone();
        const off = this.getOffsetMinutes(devTz, new Date());
        return "توقيت جهازك (" + this.formatUtcOffset(off) + ")";
      }
      const found = TIMEZONE_PRESETS.find(function (p) {
        return p.id === pref;
      });
      return found ? found.label : pref;
    },

    formatUtcOffset(offsetMinutes) {
      const sign = offsetMinutes >= 0 ? "+" : "-";
      const abs = Math.abs(Math.round(offsetMinutes));
      const h = Math.floor(abs / 60);
      const m = abs % 60;
      return "UTC" + sign + h + (m ? ":" + String(m).padStart(2, "0") : "");
    },

    // حساب فرق المنطقة الزمنية بالدقائق عن UTC بدقة (يدعم التوقيت الصيفي والشتوي تلقائياً)
    getOffsetMinutes(ianaTz, dateObj) {
      const ref = dateObj || new Date();
      if (ianaTz === "Etc/GMT-3") return UNI_UTC_OFFSET_MIN;
      try {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone: ianaTz,
          hour12: false,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }).formatToParts(ref);
        const map = {};
        parts.forEach(function (p) {
          map[p.type] = p.value;
        });
        const h = Number(map.hour) === 24 ? 0 : Number(map.hour);
        const asUtc = Date.UTC(
          Number(map.year),
          Number(map.month) - 1,
          Number(map.day),
          h,
          Number(map.minute),
          Number(map.second),
        );
        return Math.round((asUtc - ref.getTime()) / 60000);
      } catch (e) {
        return -ref.getTimezoneOffset();
      }
    },

    formatClockForOffset(offsetMinutes, dateObj) {
      const now = dateObj || new Date();
      const shifted = new Date(now.getTime() + offsetMinutes * 60000);
      const hh = shifted.getUTCHours();
      const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
      const ss = String(shifted.getUTCSeconds()).padStart(2, "0");
      const period = hh >= 12 ? "م" : "ص";
      const h12 = hh % 12 || 12;
      return String(h12).padStart(2, "0") + ":" + mm + ":" + ss + " " + period;
    },

    // تحويل وقت بصيغة HH:MM من التوقيت المعتمد للجامعة (UTC+3) إلى توقيت الطالب المحلي
    convertUniTimeToLocal(hhmm, isoDateOptional) {
      const clean = String(hhmm || "").trim();
      const match = clean.match(/^(\d{1,2}):(\d{2})$/);
      if (!match) return null;

      const uH = Math.min(23, Math.max(0, Number(match[1])));
      const uM = Math.min(59, Math.max(0, Number(match[2])));

      let refDate = new Date();
      if (isoDateOptional && /^\d{4}-\d{2}-\d{2}$/.test(isoDateOptional)) {
        const dp = isoDateOptional.split("-");
        refDate = new Date(
          Date.UTC(Number(dp[0]), Number(dp[1]) - 1, Number(dp[2]), uH - 3, uM),
        );
      }

      const targetTz = this.getEffectiveTimeZone();
      const localOff = this.getOffsetMinutes(targetTz, refDate);
      const diffMin = localOff - UNI_UTC_OFFSET_MIN;

      const totalUniMin = uH * 60 + uM;
      const rawLocalMin = totalUniMin + diffMin;
      let dayShift = 0;
      let normMin = rawLocalMin;
      if (normMin < 0) {
        dayShift = -1;
        normMin += 1440;
      } else if (normMin >= 1440) {
        dayShift = 1;
        normMin -= 1440;
      }

      const lH = Math.floor(normMin / 60);
      const lM = normMin % 60;
      const fmt12 = function (h, m) {
        const p = h >= 12 ? "مساءً" : "صباحاً";
        const h12 = h % 12 || 12;
        return (
          String(h12).padStart(2, "0") +
          ":" +
          String(m).padStart(2, "0") +
          " " +
          p
        );
      };

      const diffHrs = diffMin / 60;
      const diffText =
        diffMin === 0
          ? "مطابق تماماً لتوقيت الجامعة (فرق 0 ساعة)"
          : (diffMin > 0
              ? "متقدّم عن توقيت الجامعة بـ "
              : "متأخّر عن توقيت الجامعة بـ ") +
            Math.abs(diffHrs) +
            " ساعة";

      return {
        uni24: String(uH).padStart(2, "0") + ":" + String(uM).padStart(2, "0"),
        uni12: fmt12(uH, uM),
        local24:
          String(lH).padStart(2, "0") + ":" + String(lM).padStart(2, "0"),
        local12: fmt12(lH, lM),
        dayShift: dayShift,
        dayShiftLabel:
          dayShift === 1
            ? "اليوم التالي (+1 يوم)"
            : dayShift === -1
              ? "اليوم السابق (-1 يوم)"
              : "نفس اليوم",
        diffMin: diffMin,
        diffText: diffText,
        isSameAsUni: diffMin === 0,
        localOffsetText: this.formatUtcOffset(localOff),
        zoneLabel: this.getEffectiveLabel(),
      };
    },

    async savePreference(tzId) {
      const clean = String(tzId || "auto").trim();
      try {
        localStorage.setItem(TZ_LOCAL_KEY, clean);
      } catch (e) {}
      const stu = U.getStudent();
      if (stu && typeof SVU_AUTH.updateStudentTimezone === "function") {
        await SVU_AUTH.updateStudentTimezone(stu.id, clean).catch(
          function () {},
        );
      }
      window.dispatchEvent(new CustomEvent("svu:v3-timezone-updated"));
    },

    openModal() {
      if (!U.isFeatureOn("timezoneSync")) {
        return U.toast("أداة مزامنة التوقيت غير مفعّلة حالياً.", "info");
      }

      const optsHtml = TIMEZONE_PRESETS.map(function (p) {
        return (
          '<option value="' + U.esc(p.id) + '">' + U.esc(p.label) + "</option>"
        );
      }).join("");

      const modalEl = U.ensureModal(
        "svuV3TimezoneModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-globe-central-south-asia text-warning me-2"></i>مُزامن التوقيت الجامعي التلقائي</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div class="svu-v3-clock-card mb-3">' +
          '<div class="row g-2">' +
          '<div class="col-6"><div class="svu-v3-clock-box">' +
          '<div class="small opacity-75 mb-1">التوقيت المعتمد للجامعة</div>' +
          '<div id="tzUniLiveClock" class="fw-bold fs-5 text-warning" dir="ltr">--:--:--</div>' +
          '<div class="opacity-75" style="font-size:0.7rem;" dir="ltr">UTC+3</div>' +
          "</div></div>" +
          '<div class="col-6"><div class="svu-v3-clock-box">' +
          '<div id="tzLocalLiveTitle" class="small opacity-75 mb-1 text-truncate">توقيتك المحلي</div>' +
          '<div id="tzLocalLiveClock" class="fw-bold fs-5 text-white" dir="ltr">--:--:--</div>' +
          '<div id="tzLocalLiveOff" class="opacity-75" style="font-size:0.7rem;" dir="ltr">---</div>' +
          "</div></div>" +
          "</div>" +
          '<div id="tzDiffSummaryBadge" class="text-center small mt-2 fw-semibold text-warning"></div>' +
          "</div>" +
          '<div class="svu-v3-panel mb-3">' +
          '<label for="tzCountrySelect" class="form-label small fw-bold mb-1"><i class="bi bi-geo-alt-fill text-primary me-1"></i>مكان إقامتك الحالي (أو التلقائي حسب الجهاز):</label>' +
          '<select id="tzCountrySelect" class="form-select form-select-sm mb-2">' +
          optsHtml +
          "</select>" +
          '<div class="small text-muted">يقرأ النظام توقيت جهازك تلقائياً ويحوّل مواعيد الجلسات والامتحانات في المنصة إلى وقتك المحلي بدقة.</div>' +
          "</div>" +
          '<div class="svu-v3-panel">' +
          '<div class="fw-bold small text-primary mb-2"><i class="bi bi-arrow-left-right text-warning me-1"></i>محوّل موعد امتحان أو جلسة فوري:</div>' +
          '<div class="row g-2 align-items-end mb-3">' +
          '<div class="col-6">' +
          '<label for="tzConvDateInput" class="form-label small mb-1">التاريخ (اختياري)</label>' +
          '<input type="date" id="tzConvDateInput" class="form-control form-control-sm" />' +
          "</div>" +
          '<div class="col-6">' +
          '<label for="tzConvTimeInput" class="form-label small mb-1">الوقت بتوقيت الجامعة (UTC+3)</label>' +
          '<input type="time" id="tzConvTimeInput" class="form-control form-control-sm" value="20:00" />' +
          "</div>" +
          "</div>" +
          '<div id="tzConvResultBox" class="p-3 rounded-3 border bg-success bg-opacity-10 border-success border-opacity-25 text-center"></div>' +
          "</div>" +
          "</div>",
        "modal-md",
      );

      const sel = document.getElementById("tzCountrySelect");
      const dateIn = document.getElementById("tzConvDateInput");
      const timeIn = document.getElementById("tzConvTimeInput");

      const refreshView = function () {
        const now = new Date();
        const effTz = TimezoneSync.getEffectiveTimeZone();
        const localOff = TimezoneSync.getOffsetMinutes(effTz, now);

        const uniClock = document.getElementById("tzUniLiveClock");
        const locClock = document.getElementById("tzLocalLiveClock");
        const locTitle = document.getElementById("tzLocalLiveTitle");
        const locOffEl = document.getElementById("tzLocalLiveOff");
        const diffBadge = document.getElementById("tzDiffSummaryBadge");

        if (uniClock) {
          uniClock.textContent = TimezoneSync.formatClockForOffset(
            UNI_UTC_OFFSET_MIN,
            now,
          );
        }
        if (locClock) {
          locClock.textContent = TimezoneSync.formatClockForOffset(
            localOff,
            now,
          );
        }
        if (locTitle) locTitle.textContent = TimezoneSync.getEffectiveLabel();
        if (locOffEl) {
          locOffEl.textContent = TimezoneSync.formatUtcOffset(localOff);
        }

        const conv = TimezoneSync.convertUniTimeToLocal(
          timeIn ? timeIn.value : "20:00",
          dateIn ? dateIn.value : "",
        );
        if (conv) {
          if (diffBadge) diffBadge.textContent = conv.diffText;
          const resBox = document.getElementById("tzConvResultBox");
          if (resBox) {
            resBox.innerHTML =
              '<div class="small text-muted mb-1">موعدك المحلي الفعلي (' +
              U.esc(conv.zoneLabel) +
              "):</div>" +
              '<div class="fw-bold fs-4 text-success">' +
              U.esc(conv.local12) +
              "</div>" +
              '<div class="small fw-semibold mt-1">' +
              '<span class="badge bg-secondary me-1">' +
              U.esc(conv.dayShiftLabel) +
              "</span>" +
              '<span class="text-muted">المقابل الجامعي: ' +
              U.esc(conv.uni12) +
              " (UTC+3)</span>" +
              "</div>";
          }
        }
      };

      if (sel && !sel.dataset.bound) {
        sel.dataset.bound = "1";
        sel.addEventListener("change", async function () {
          U.vibrate(15);
          await TimezoneSync.savePreference(sel.value);
          refreshView();
          U.toast("تم تحديث منطقتك الزمنية بنجاح!", "success");
        });
        dateIn?.addEventListener("change", refreshView);
        timeIn?.addEventListener("input", refreshView);
        modalEl.addEventListener("hidden.bs.modal", function () {
          if (_tzClockInterval) {
            clearInterval(_tzClockInterval);
            _tzClockInterval = null;
          }
        });
      }

      if (sel) sel.value = this.getSelectedPreference();
      if (dateIn && !dateIn.value) {
        dateIn.value = new Date().toISOString().split("T")[0];
      }

      refreshView();
      if (_tzClockInterval) clearInterval(_tzClockInterval);
      _tzClockInterval = setInterval(refreshView, 1000);

      if (window.bootstrap && bootstrap.Modal) {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
      }
    },
  };

  PRO.timezone = TimezoneSync;
  PRO.openTimezoneSyncModal = function () {
    TimezoneSync.openModal();
  };

  // تفعيل التنسيقات ومراقبة الصيانة فور التحميل
  injectStyles();
  MaintenanceGuard.bindGlobalInterceptor();
})(SVU_STUDENT_PRO);

/* === نهاية الجزء 1 من 3 لملف assets/js/svu-student-pro.js === */
/* =========================================================
   منصة المرشد الأكاديمي (SVU) - أدوات الطالب الاحترافية v3.0
   (assets/js/svu-student-pro.js) — الجزء 2 من 3
   يشمل: رادار تعارض الجلسات والامتحانات + مولّد خلفية قفل الموبايل
   + مقسّم مهام المشاريع الجماعية وكاشف الإنجاز
   ========================================================= */

(function initSvuStudentProPart2(PRO) {
  "use strict";

  const U = PRO._util;
  const SCHEDULE_LOCAL_PREFIX = "svu_v3_schedules";
  const BOARDS_LOCAL_PREFIX = "svu_v3_project_boards";

  const WEEKDAYS_AR = [
    { id: "sat", label: "السبت", order: 0 },
    { id: "sun", label: "الأحد", order: 1 },
    { id: "mon", label: "الاثنين", order: 2 },
    { id: "tue", label: "الثلاثاء", order: 3 },
    { id: "wed", label: "الأربعاء", order: 4 },
    { id: "thu", label: "الخميس", order: 5 },
    { id: "fri", label: "الجمعة", order: 6 },
  ];

  function timeToMin(hhmm) {
    const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return -1;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function formatTime12Ar(hhmm) {
    const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return hhmm || "";
    const h = Number(m[1]);
    const min = m[2];
    const p = h >= 12 ? "م" : "ص";
    const h12 = h % 12 || 12;
    return String(h12).padStart(2, "0") + ":" + min + " " + p;
  }

  function getDayLabel(dayId) {
    const d = WEEKDAYS_AR.find(function (x) {
      return x.id === dayId;
    });
    return d ? d.label : dayId;
  }

  /* =========================================================
     5. رادار تعارض الجلسات والامتحانات + مولّد خلفية قفل الموبايل
     ========================================================= */
  const SessionRadar = {
    getItems() {
      const stu = U.getStudent();
      const localList = U.loadLocal(U.storageKey(SCHEDULE_LOCAL_PREFIX), []);
      if (
        stu &&
        Array.isArray(stu.sessionSchedules) &&
        stu.sessionSchedules.length > 0
      ) {
        return stu.sessionSchedules.slice();
      }
      return Array.isArray(localList) ? localList : [];
    },

    async saveItems(list) {
      const clean = Array.isArray(list) ? list.slice(0, 60) : [];
      U.saveLocal(U.storageKey(SCHEDULE_LOCAL_PREFIX), clean);
      const stu = U.getStudent();
      if (stu && typeof SVU_AUTH.updateStudentSchedules === "function") {
        await SVU_AUTH.updateStudentSchedules(stu.id, clean).catch(
          function () {},
        );
      }
    },

    analyzeConflicts(items) {
      const conflicts = [];
      const warnings = [];
      const sessions = items.filter(function (x) {
        return x.kind === "session";
      });
      const exams = items.filter(function (x) {
        return x.kind === "exam";
      });

      // أ) كشف تعارض وقت جلستين في نفس اليوم
      for (let i = 0; i < sessions.length; i++) {
        for (let j = i + 1; j < sessions.length; j++) {
          const a = sessions[i];
          const b = sessions[j];
          if (a.day !== b.day) continue;
          const a1 = timeToMin(a.startTime);
          const a2 = timeToMin(a.endTime);
          const b1 = timeToMin(b.startTime);
          const b2 = timeToMin(b.endTime);
          if (a1 >= 0 && a2 > a1 && b1 >= 0 && b2 > b1 && a1 < b2 && b1 < a2) {
            conflicts.push(
              "تعارض جلسات يوم " +
                getDayLabel(a.day) +
                ": «" +
                a.title +
                "» (" +
                formatTime12Ar(a.startTime) +
                ") مع «" +
                b.title +
                "» (" +
                formatTime12Ar(b.startTime) +
                ").",
            );
          }
        }
      }

      // ب) كشف تعارض الامتحانات (نفس اليوم أو يومين متتاليين)
      for (let i = 0; i < exams.length; i++) {
        for (let j = i + 1; j < exams.length; j++) {
          const a = exams[i];
          const b = exams[j];
          if (!a.examDate || !b.examDate) continue;

          if (a.examDate === b.examDate) {
            const a1 = timeToMin(a.startTime);
            const a2 = timeToMin(a.endTime);
            const b1 = timeToMin(b.startTime);
            const b2 = timeToMin(b.endTime);
            const timeOverlap =
              a1 >= 0 && a2 > a1 && b1 >= 0 && b2 > b1 && a1 < b2 && b1 < a2;
            conflicts.push(
              (timeOverlap
                ? "تعارض زمني مباشر بين امتحانَين"
                : "امتحانان في نفس اليوم") +
                " (" +
                a.examDate +
                "): «" +
                a.title +
                "» و«" +
                b.title +
                "».",
            );
          } else {
            const da = new Date(a.examDate + "T00:00:00").getTime();
            const db = new Date(b.examDate + "T00:00:00").getTime();
            const diffDays = Math.round(Math.abs(da - db) / 86400000);
            if (diffDays === 1) {
              warnings.push(
                "ضغط امتحاني (يومان متتاليان): «" +
                  a.title +
                  "» (" +
                  a.examDate +
                  ") و«" +
                  b.title +
                  "» (" +
                  b.examDate +
                  ") — خصّص لهما مراجعة مبكرة.",
              );
            }
          }
        }
      }

      return { conflicts: conflicts, warnings: warnings };
    },

    generateLockscreenWallpaper(items, themeMode) {
      if (!items || items.length === 0) {
        U.toast(
          "أضف جلسة أو امتحاناً واحداً على الأقل لتوليد خلفية الجدول.",
          "warning",
        );
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");

      const isLight = themeMode === "light";
      const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
      if (isLight) {
        grad.addColorStop(0, "#f8fafc");
        grad.addColorStop(0.55, "#e0f2fe");
        grad.addColorStop(1, "#fef3c7");
      } else {
        grad.addColorStop(0, "#081424");
        grad.addColorStop(0.5, "#0f2942");
        grad.addColorStop(1, "#163a5f");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1920);

      // دوائر إضاءة زخرفية ناعمة بالخلفية
      ctx.save();
      ctx.globalAlpha = isLight ? 0.16 : 0.12;
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(920, 260, 240, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(140, 1660, 280, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const textMain = isLight ? "#0f172a" : "#ffffff";
      const textMuted = isLight ? "#475569" : "#cbd5e1";
      const cardBg = isLight
        ? "rgba(255,255,255,0.86)"
        : "rgba(255,255,255,0.09)";
      const cardBorder = isLight
        ? "rgba(15,41,66,0.14)"
        : "rgba(245,158,11,0.34)";

      const drawRoundRect = function (x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      };

      // ترك مسافة علوية مريحة (420px) لساعة وتاريخ شاشة قفل الموبايل
      ctx.direction = "rtl";
      ctx.textAlign = "center";

      const stu = U.getStudent();
      const brandName =
        (typeof SVU_CONFIG !== "undefined" && SVU_CONFIG.brandName) ||
        "المرشد الأكاديمي A+";

      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 46px Tahoma, Arial, sans-serif";
      ctx.fillText("جدولي الدراسي والامتحاني", 540, 460);

      ctx.fillStyle = textMuted;
      ctx.font = "28px Tahoma, Arial, sans-serif";
      const subLine = stu
        ? stu.fullName + " • التوقيت المعتمد (UTC+3)"
        : "الجامعة الافتراضية السورية • التوقيت المعتمد (UTC+3)";
      ctx.fillText(subLine.slice(0, 46), 540, 512);

      // خط ذهبي فاصل
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(360, 536, 360, 5);

      const sessions = items
        .filter(function (x) {
          return x.kind === "session";
        })
        .sort(function (a, b) {
          const da = WEEKDAYS_AR.findIndex(function (w) {
            return w.id === a.day;
          });
          const db = WEEKDAYS_AR.findIndex(function (w) {
            return w.id === b.day;
          });
          if (da !== db) return da - db;
          return timeToMin(a.startTime) - timeToMin(b.startTime);
        });

      const exams = items
        .filter(function (x) {
          return x.kind === "exam";
        })
        .sort(function (a, b) {
          return String(a.examDate || "").localeCompare(
            String(b.examDate || ""),
          );
        });

      let y = 585;
      const maxY = 1740;

      const drawSection = function (secTitle, list, isExam) {
        if (!list.length || y > maxY - 120) return;
        ctx.textAlign = "right";
        ctx.fillStyle = isExam ? "#f59e0b" : "#38bdf8";
        ctx.font = "bold 34px Tahoma, Arial, sans-serif";
        ctx.fillText(secTitle, 995, y);
        y += 28;

        for (let i = 0; i < list.length; i++) {
          if (y + 106 > maxY) break;
          const it = list[i];
          drawRoundRect(80, y, 920, 96, 22);
          ctx.fillStyle = cardBg;
          ctx.fill();
          ctx.strokeStyle = cardBorder;
          ctx.lineWidth = 2;
          ctx.stroke();

          // شريط جانبي ملون
          drawRoundRect(986, y + 14, 14, 68, 7);
          ctx.fillStyle = isExam ? "#f59e0b" : "#0ea5e9";
          ctx.fill();

          // اسم المادة والصف
          ctx.textAlign = "right";
          ctx.fillStyle = textMain;
          ctx.font = "bold 31px Tahoma, Arial, sans-serif";
          const titleTxt =
            String(it.title || "") +
            (it.section ? " (" + it.section + ")" : "");
          ctx.fillText(titleTxt.slice(0, 32), 960, y + 44);

          // اليوم أو التاريخ
          ctx.fillStyle = textMuted;
          ctx.font = "24px Tahoma, Arial, sans-serif";
          const dateMeta = isExam
            ? "التاريخ: " + (it.examDate || "غير محدد")
            : "كل يوم " + getDayLabel(it.day);
          ctx.fillText(dateMeta, 960, y + 80);

          // الوقت (مع توقيت الطالب المحلي إن اختلف عن UTC+3)
          const conv =
            PRO.timezone && PRO.timezone.convertUniTimeToLocal
              ? PRO.timezone.convertUniTimeToLocal(it.startTime, it.examDate)
              : null;
          ctx.textAlign = "left";
          ctx.fillStyle = "#f59e0b";
          ctx.font = "bold 28px Tahoma, Arial, sans-serif";
          const timeRange =
            formatTime12Ar(it.startTime) +
            (it.endTime ? " - " + formatTime12Ar(it.endTime) : "");
          ctx.fillText(timeRange, 110, y + 46);

          if (conv && !conv.isSameAsUni) {
            ctx.fillStyle = "#22c55e";
            ctx.font = "bold 22px Tahoma, Arial, sans-serif";
            ctx.fillText("محلياً: " + conv.local12, 110, y + 80);
          }

          y += 114;
        }
        y += 22;
      };

      drawSection("📅 الجلسات الأسبوعية", sessions, false);
      drawSection("📝 مواعيد الامتحانات", exams, true);

      // تذييل أنيق بشعار المنصة
      drawRoundRect(260, 1795, 560, 74, 37);
      ctx.fillStyle = isLight ? "#0f2942" : "rgba(245,158,11,0.16)";
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 26px Tahoma, Arial, sans-serif";
      ctx.fillText("صُنع عبر منصة " + brandName, 540, 1842);

      const link = document.createElement("a");
      link.download = "SVU_Lockscreen_Schedule.png";
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();

      U.vibrate([25, 20, 40]);
      if (typeof playNotificationSound === "function") {
        playNotificationSound("success");
      }
      U.toast(
        "تم حفظ صورة جدولك بدقة عالية! يمكنك تعيينها مباشرة كخلفية لشاشة القفل.",
        "success",
      );
    },

    openModal() {
      if (!U.isFeatureOn("sessionRadar")) {
        return U.toast("رادار الجلسات غير مفعّل حالياً.", "info");
      }
      if (
        !PRO.maintenance.guardSection("session_radar", "رادار تعارض الجلسات")
      ) {
        return;
      }

      const daysOpts = WEEKDAYS_AR.map(function (d) {
        return '<option value="' + d.id + '">' + d.label + "</option>";
      }).join("");

      const modalEl = U.ensureModal(
        "svuV3SessionRadarModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-calendar2-week-fill text-warning me-2"></i>رادار تعارض الجلسات وخلفية قفل الموبايل</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div id="srConflictsArea" class="mb-3"></div>' +
          '<form id="srAddItemForm" class="svu-v3-panel mb-3">' +
          '<div class="fw-bold small text-primary mb-2"><i class="bi bi-plus-circle-fill text-warning me-1"></i>إضافة جلسة محاضرة أو موعد امتحان:</div>' +
          '<div class="row g-2">' +
          '<div class="col-sm-4">' +
          '<label class="form-label small mb-1">النوع</label>' +
          '<select id="srKindSelect" class="form-select form-select-sm">' +
          '<option value="session">جلسة أسبوعية</option>' +
          '<option value="exam">موعد امتحان</option>' +
          "</select></div>" +
          '<div class="col-sm-5">' +
          '<label class="form-label small mb-1">المادة / الرمز *</label>' +
          '<input type="text" id="srTitleInput" class="form-control form-control-sm" placeholder="مثال: IPG203 - برمجة 2" required />' +
          "</div>" +
          '<div class="col-sm-3">' +
          '<label class="form-label small mb-1">الصف / القاعة</label>' +
          '<input type="text" id="srSectionInput" class="form-control form-control-sm" placeholder="C1" />' +
          "</div>" +
          '<div class="col-sm-4" id="srDayWrap">' +
          '<label class="form-label small mb-1">اليوم</label>' +
          '<select id="srDaySelect" class="form-select form-select-sm">' +
          daysOpts +
          "</select></div>" +
          '<div class="col-sm-4 d-none" id="srDateWrap">' +
          '<label class="form-label small mb-1">تاريخ الامتحان</label>' +
          '<input type="date" id="srDateInput" class="form-control form-control-sm" />' +
          "</div>" +
          '<div class="col-6 col-sm-4">' +
          '<label class="form-label small mb-1">من (توقيت الجامعة)</label>' +
          '<input type="time" id="srStartTime" class="form-control form-control-sm" value="18:00" required />' +
          "</div>" +
          '<div class="col-6 col-sm-4">' +
          '<label class="form-label small mb-1">إلى</label>' +
          '<input type="time" id="srEndTime" class="form-control form-control-sm" value="20:00" required />' +
          "</div>" +
          "</div>" +
          '<div class="d-grid mt-3"><button type="submit" class="btn btn-primary btn-sm fw-bold rounded-3"><i class="bi bi-plus-lg me-1"></i>إضافة للجدول وفحص التعارض</button></div>' +
          "</form>" +
          '<div id="srItemsList" class="d-flex flex-column gap-2 mb-3"></div>' +
          '<div class="svu-v3-panel">' +
          '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
          '<div class="small"><strong class="d-block"><i class="bi bi-phone-fill text-warning me-1"></i>تصدير كخلفية شاشة قفل للموبايل (1080×1920)</strong>' +
          '<span class="text-muted" style="font-size:0.75rem;">مصمّمة بمساحة فارغة بالأعلى لساعة هاتفك + توقيتك المحلي</span></div>' +
          '<div class="d-flex gap-2">' +
          '<button type="button" id="srExportDarkBtn" class="btn btn-dark btn-sm fw-bold rounded-3"><i class="bi bi-moon-stars me-1"></i>خلفية داكنة</button>' +
          '<button type="button" id="srExportLightBtn" class="btn btn-outline-primary btn-sm fw-bold rounded-3"><i class="bi bi-sun me-1"></i>خلفية فاتحة</button>' +
          "</div></div></div>" +
          "</div>",
        "modal-lg",
      );

      const renderList = function () {
        const items = SessionRadar.getItems();
        const analysis = SessionRadar.analyzeConflicts(items);
        const confArea = document.getElementById("srConflictsArea");
        const listEl = document.getElementById("srItemsList");

        if (confArea) {
          let html = "";
          if (analysis.conflicts.length > 0) {
            html +=
              '<div class="svu-conflict-alert small mb-2">' +
              '<div class="fw-bold mb-1"><i class="bi bi-exclamation-octagon-fill me-1"></i>تم اكتشاف ' +
              analysis.conflicts.length +
              " تعارض زمني:</div>" +
              '<ul class="mb-0 ps-3">' +
              analysis.conflicts
                .map(function (c) {
                  return "<li>" + U.esc(c) + "</li>";
                })
                .join("") +
              "</ul></div>";
          }
          if (analysis.warnings.length > 0) {
            html +=
              '<div class="alert alert-warning border-0 rounded-3 py-2 px-3 small mb-0">' +
              '<div class="fw-bold mb-1"><i class="bi bi-lightning-charge-fill me-1"></i>تنبيه ضغط امتحاني:</div>' +
              '<ul class="mb-0 ps-3">' +
              analysis.warnings
                .map(function (w) {
                  return "<li>" + U.esc(w) + "</li>";
                })
                .join("") +
              "</ul></div>";
          }
          if (
            items.length > 0 &&
            analysis.conflicts.length === 0 &&
            analysis.warnings.length === 0
          ) {
            html =
              '<div class="alert alert-success border-0 rounded-3 py-2 px-3 small mb-0">' +
              '<i class="bi bi-check-circle-fill me-1"></i><strong>جدولك مثالي!</strong> لا يوجد أي تعارض في أوقات الجلسات أو الامتحانات.' +
              "</div>";
          }
          confArea.innerHTML = html;
        }

        if (!listEl) return;
        if (items.length === 0) {
          listEl.innerHTML =
            '<div class="text-center text-muted small py-4 border rounded-3">' +
            '<i class="bi bi-calendar2-plus fs-2 d-block opacity-25 mb-1"></i>' +
            "لم تضف أي جلسات أو امتحانات بعد. أضف موادك بالأعلى وسيفحص الرادار التعارضات فوراً." +
            "</div>";
          return;
        }

        listEl.innerHTML = items
          .map(function (it) {
            const isExam = it.kind === "exam";
            const conv =
              PRO.timezone && PRO.timezone.convertUniTimeToLocal
                ? PRO.timezone.convertUniTimeToLocal(it.startTime, it.examDate)
                : null;
            const localBadge =
              conv && !conv.isSameAsUni
                ? '<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 ms-1">محلياً: ' +
                  U.esc(conv.local12) +
                  "</span>"
                : "";
            return (
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 border rounded-3">' +
              '<div class="d-flex align-items-center gap-2 min-w-0">' +
              '<span class="badge ' +
              (isExam ? "bg-warning text-dark" : "bg-primary") +
              ' rounded-pill">' +
              (isExam ? "امتحان" : "جلسة") +
              "</span>" +
              "<div>" +
              '<div class="fw-bold small">' +
              U.esc(it.title) +
              (it.section
                ? ' <span class="text-muted">(' + U.esc(it.section) + ")</span>"
                : "") +
              "</div>" +
              '<div class="text-muted" style="font-size:0.76rem;">' +
              (isExam
                ? '<i class="bi bi-calendar-event me-1"></i>' +
                  U.esc(it.examDate)
                : '<i class="bi bi-repeat me-1"></i>كل ' +
                  getDayLabel(it.day)) +
              " • " +
              formatTime12Ar(it.startTime) +
              (it.endTime ? " ← " + formatTime12Ar(it.endTime) : "") +
              " (UTC+3) " +
              localBadge +
              "</div></div></div>" +
              '<button type="button" class="btn btn-sm btn-outline-danger rounded-3 py-0 px-2 sr-del-btn" data-id="' +
              U.esc(it.id) +
              '" title="حذف"><i class="bi bi-trash3"></i></button>' +
              "</div>"
            );
          })
          .join("");

        listEl.querySelectorAll(".sr-del-btn").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            const next = SessionRadar.getItems().filter(function (x) {
              return x.id !== btn.dataset.id;
            });
            await SessionRadar.saveItems(next);
            renderList();
          });
        });
      };

      const form = document.getElementById("srAddItemForm");
      if (form && !form.dataset.bound) {
        form.dataset.bound = "1";
        const kindSel = document.getElementById("srKindSelect");
        const dayWrap = document.getElementById("srDayWrap");
        const dateWrap = document.getElementById("srDateWrap");
        const dateIn = document.getElementById("srDateInput");

        const syncKindUi = function () {
          const isExam = kindSel.value === "exam";
          dayWrap.classList.toggle("d-none", isExam);
          dateWrap.classList.toggle("d-none", !isExam);
          if (dateIn) dateIn.required = isExam;
        };
        kindSel.addEventListener("change", syncKindUi);
        syncKindUi();

        form.addEventListener("submit", async function (e) {
          e.preventDefault();
          const kind = kindSel.value;
          const title = document.getElementById("srTitleInput").value.trim();
          const section = document
            .getElementById("srSectionInput")
            .value.trim();
          const day = document.getElementById("srDaySelect").value;
          const examDate = dateIn.value;
          const startTime = document.getElementById("srStartTime").value;
          const endTime = document.getElementById("srEndTime").value;

          if (!title || !startTime) return;
          if (endTime && timeToMin(endTime) <= timeToMin(startTime)) {
            return U.toast(
              "وقت الانتهاء يجب أن يكون بعد وقت البداية.",
              "warning",
            );
          }

          const list = SessionRadar.getItems();
          list.push({
            id: "SR-" + Date.now().toString(36),
            kind: kind,
            title: title,
            section: section,
            day: kind === "session" ? day : "",
            examDate: kind === "exam" ? examDate : "",
            startTime: startTime,
            endTime: endTime,
          });

          await SessionRadar.saveItems(list);
          document.getElementById("srTitleInput").value = "";
          document.getElementById("srSectionInput").value = "";
          U.vibrate(20);
          renderList();
        });

        document
          .getElementById("srExportDarkBtn")
          ?.addEventListener("click", function () {
            SessionRadar.generateLockscreenWallpaper(
              SessionRadar.getItems(),
              "dark",
            );
          });
        document
          .getElementById("srExportLightBtn")
          ?.addEventListener("click", function () {
            SessionRadar.generateLockscreenWallpaper(
              SessionRadar.getItems(),
              "light",
            );
          });
      }

      renderList();
      if (window.bootstrap && bootstrap.Modal) {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
      }
    },
  };

  PRO.sessionRadar = SessionRadar;
  PRO.openSessionRadarModal = function () {
    SessionRadar.openModal();
  };

  /* =========================================================
     6. مقسّم مهام المشاريع الجماعية وكاشف الإنجاز (Fairness Tracker)
     ========================================================= */
  const ProjectSplitter = {
    activeBoardId: "",

    getBoards() {
      const stu = U.getStudent();
      const localList = U.loadLocal(U.storageKey(BOARDS_LOCAL_PREFIX), []);
      if (
        stu &&
        Array.isArray(stu.projectTaskBoards) &&
        stu.projectTaskBoards.length > 0
      ) {
        return stu.projectTaskBoards.slice();
      }
      return Array.isArray(localList) ? localList : [];
    },

    async saveBoards(boards) {
      const clean = Array.isArray(boards) ? boards.slice(0, 20) : [];
      U.saveLocal(U.storageKey(BOARDS_LOCAL_PREFIX), clean);
      const stu = U.getStudent();
      if (stu && typeof SVU_AUTH.updateStudentProjectBoards === "function") {
        await SVU_AUTH.updateStudentProjectBoards(stu.id, clean).catch(
          function () {},
        );
      }
    },

    computeMemberStats(board) {
      const members = Array.isArray(board.members) ? board.members : [];
      const tasks = Array.isArray(board.tasks) ? board.tasks : [];

      const perMember = members.map(function (name) {
        const mine = tasks.filter(function (t) {
          return t.assignee === name;
        });
        const done = mine.filter(function (t) {
          return t.done;
        }).length;
        const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
        return {
          name: name,
          total: mine.length,
          done: done,
          pct: pct,
        };
      });

      const totalTasks = tasks.length;
      const doneTasks = tasks.filter(function (t) {
        return t.done;
      }).length;
      const overallPct = totalTasks
        ? Math.round((doneTasks / totalTasks) * 100)
        : 0;

      return {
        perMember: perMember,
        totalTasks: totalTasks,
        doneTasks: doneTasks,
        overallPct: overallPct,
      };
    },

    buildShareReport(board) {
      const st = this.computeMemberStats(board);
      const lines = [
        "📊 تقرير تقدّم العمل الجماعي: " + board.title,
        "• الإنجاز الكلي للمشروع: " +
          st.overallPct +
          "% (" +
          st.doneTasks +
          "/" +
          st.totalTasks +
          " مهمة)",
        "━━━━━━━━━━━━━━",
        "👥 إنجاز الأعضاء:",
      ];

      st.perMember.forEach(function (m) {
        const icon =
          m.pct === 100 && m.total > 0 ? "✅" : m.pct >= 50 ? "🟡" : "🔴";
        lines.push(
          icon +
            " " +
            m.name +
            ": " +
            m.pct +
            "% (" +
            m.done +
            "/" +
            m.total +
            " مهام)",
        );
      });

      const pendingTasks = (board.tasks || []).filter(function (t) {
        return !t.done;
      });
      if (pendingTasks.length > 0) {
        lines.push("━━━━━━━━━━━━━━");
        lines.push("⏳ المهام المتبقية:");
        pendingTasks.slice(0, 8).forEach(function (t) {
          lines.push(
            "• " +
              t.title +
              " — [" +
              t.assignee +
              "]" +
              (t.due ? " (التسليم: " + t.due + ")" : ""),
          );
        });
      }

      lines.push(
        "\n— عبر أداة تقسيم المشاريع في " +
          ((typeof SVU_CONFIG !== "undefined" && SVU_CONFIG.brandName) ||
            "المرشد الأكاديمي A+"),
      );
      return lines.join("\n");
    },

    openModal() {
      if (!U.isFeatureOn("projectSplitter")) {
        return U.toast(
          "أداة مقسّم المشاريع الجماعية غير مفعّلة حالياً.",
          "info",
        );
      }
      if (
        !PRO.maintenance.guardSection(
          "project_splitter",
          "مقسّم مهام المشاريع الجماعية",
        )
      ) {
        return;
      }

      const modalEl = U.ensureModal(
        "svuV3ProjectSplitterModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-kanban-fill text-warning me-2"></i>مقسّم مهام المشاريع الجماعية وكاشف الإنجاز</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">' +
          '<div class="d-flex align-items-center gap-2 flex-grow-1" style="min-width:200px;">' +
          '<select id="psBoardSelect" class="form-select form-select-sm fw-bold"></select>' +
          '<button type="button" id="psDeleteBoardBtn" class="btn btn-sm btn-outline-danger flex-shrink-0 d-none" title="حذف المشروع الحالي"><i class="bi bi-trash3"></i></button>' +
          "</div>" +
          '<button type="button" id="psToggleNewBoardBtn" class="btn btn-sm btn-warning text-dark fw-bold rounded-3"><i class="bi bi-plus-circle-fill me-1"></i>مشروع جماعي جديد</button>' +
          "</div>" +
          '<form id="psCreateBoardForm" class="svu-v3-panel mb-3 d-none">' +
          '<div class="fw-bold small text-primary mb-2">إنشاء لوحة مشروع / وظيفة مشتركة جديدة:</div>' +
          '<div class="row g-2">' +
          '<div class="col-md-6">' +
          '<label class="form-label small mb-1">اسم المشروع أو الوظيفة *</label>' +
          '<input type="text" id="psNewBoardTitle" class="form-control form-control-sm" placeholder="مثال: وظيفة برمجة الويب BWP401" required />' +
          "</div>" +
          '<div class="col-md-6">' +
          '<label class="form-label small mb-1">أسماء الأعضاء (افصل بينها بفاصلة ،) *</label>' +
          '<input type="text" id="psNewBoardMembers" class="form-control form-control-sm" placeholder="مثال: سلمان، أحمد، سارة" required />' +
          "</div></div>" +
          '<div class="d-flex gap-2 mt-2">' +
          '<button type="submit" class="btn btn-primary btn-sm fw-bold px-3">حفظ وبدء التقسيم</button>' +
          '<button type="button" id="psCancelNewBoardBtn" class="btn btn-light border btn-sm">إلغاء</button>' +
          "</div></form>" +
          '<div id="psWorkspaceArea"></div>' +
          "</div>",
        "modal-lg",
      );

      const renderAll = function () {
        const boards = ProjectSplitter.getBoards();
        const sel = document.getElementById("psBoardSelect");
        const delBtn = document.getElementById("psDeleteBoardBtn");
        const workspace = document.getElementById("psWorkspaceArea");

        if (!boards.length) {
          ProjectSplitter.activeBoardId = "";
          if (sel) {
            sel.innerHTML = '<option value="">— لا توجد مشاريع بعد —</option>';
          }
          delBtn?.classList.add("d-none");
          document
            .getElementById("psCreateBoardForm")
            ?.classList.remove("d-none");
          if (workspace) {
            workspace.innerHTML =
              '<div class="text-center text-muted small py-4">' +
              '<i class="bi bi-people-fill display-5 opacity-25 d-block mb-2"></i>' +
              "أنشئ مشروعك الجماعي الأول بالأعلى، أضف أسماء زملائك ووزّع المهام بينهم لمتابعة الإنجاز بعدالة ووضوح." +
              "</div>";
          }
          return;
        }

        if (
          !ProjectSplitter.activeBoardId ||
          !boards.some(function (b) {
            return b.id === ProjectSplitter.activeBoardId;
          })
        ) {
          ProjectSplitter.activeBoardId = boards[0].id;
        }

        if (sel) {
          sel.innerHTML = boards
            .map(function (b) {
              return (
                '<option value="' +
                U.esc(b.id) +
                '"' +
                (b.id === ProjectSplitter.activeBoardId ? " selected" : "") +
                ">" +
                U.esc(b.title) +
                "</option>"
              );
            })
            .join("");
        }
        delBtn?.classList.remove("d-none");

        const board = boards.find(function (b) {
          return b.id === ProjectSplitter.activeBoardId;
        });
        if (!board || !workspace) return;

        const stats = ProjectSplitter.computeMemberStats(board);
        const membersBarsHtml = stats.perMember
          .map(function (m) {
            const barCls =
              m.pct === 100 && m.total > 0
                ? "bg-success"
                : m.pct >= 50
                  ? "bg-warning"
                  : "bg-primary";
            return (
              '<div class="col-sm-6">' +
              '<div class="p-2 px-3 border rounded-3">' +
              '<div class="d-flex justify-content-between small fw-bold mb-1">' +
              '<span><i class="bi bi-person-fill text-primary me-1"></i>' +
              U.esc(m.name) +
              "</span>" +
              "<span>" +
              m.pct +
              "% (" +
              m.done +
              "/" +
              m.total +
              ")</span>" +
              "</div>" +
              '<div class="progress rounded-pill" style="height:7px;">' +
              '<div class="progress-bar ' +
              barCls +
              '" style="width:' +
              m.pct +
              '%;"></div></div></div></div>'
            );
          })
          .join("");

        const memberOpts = (board.members || [])
          .map(function (m) {
            return '<option value="' + U.esc(m) + '">' + U.esc(m) + "</option>";
          })
          .join("");

        const tasksHtml = (board.tasks || []).length
          ? (board.tasks || [])
              .map(function (t) {
                return (
                  '<div class="d-flex align-items-center justify-content-between gap-2 p-2 px-3 border rounded-3">' +
                  '<label class="d-flex align-items-center gap-2 mb-0 flex-grow-1" style="cursor:pointer;">' +
                  '<input type="checkbox" class="form-check-input ps-task-toggle" data-tid="' +
                  U.esc(t.id) +
                  '" ' +
                  (t.done ? "checked" : "") +
                  " />" +
                  '<div class="small ' +
                  (t.done ? "svu-task-chip-done" : "") +
                  '">' +
                  '<div class="fw-bold">' +
                  U.esc(t.title) +
                  "</div>" +
                  '<div class="text-muted" style="font-size:0.74rem;">المسؤول: <strong>' +
                  U.esc(t.assignee) +
                  "</strong>" +
                  (t.due ? " • الموعد: " + U.esc(t.due) : "") +
                  "</div></div></label>" +
                  '<button type="button" class="btn btn-sm btn-link text-danger p-1 ps-task-del" data-tid="' +
                  U.esc(t.id) +
                  '" title="حذف المهمة"><i class="bi bi-x-lg"></i></button>' +
                  "</div>"
                );
              })
              .join("")
          : '<div class="text-center text-muted small py-3 border rounded-3">أضف بنود ومهام الوظيفة بالأسفل ووزّعها على الأعضاء.</div>';

        workspace.innerHTML =
          '<div class="svu-v3-panel mb-3">' +
          '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">' +
          '<div class="fw-bold small"><i class="bi bi-graph-up-arrow text-success me-1"></i>الإنجاز الكلي: <span class="text-primary">' +
          stats.overallPct +
          "%</span> (" +
          stats.doneTasks +
          "/" +
          stats.totalTasks +
          ")</div>" +
          '<div class="d-flex gap-2">' +
          '<button type="button" id="psCopyReportBtn" class="btn btn-sm btn-outline-primary fw-bold rounded-3"><i class="bi bi-copy me-1"></i>نسخ التقرير</button>' +
          '<button type="button" id="psWaReportBtn" class="btn btn-sm btn-success fw-bold rounded-3"><i class="bi bi-whatsapp me-1"></i>مشاركة واتساب</button>' +
          "</div></div>" +
          '<div class="progress rounded-pill mb-3" style="height:10px;"><div class="progress-bar bg-success progress-bar-striped" style="width:' +
          stats.overallPct +
          '%;"></div></div>' +
          '<div class="row g-2">' +
          membersBarsHtml +
          "</div></div>" +
          '<form id="psAddTaskForm" class="svu-v3-panel mb-3">' +
          '<div class="row g-2 align-items-end">' +
          '<div class="col-md-5">' +
          '<label class="form-label small mb-1">بند / مهمة جديدة *</label>' +
          '<input type="text" id="psTaskTitleIn" class="form-control form-control-sm" placeholder="مثال: تصميم قاعدة البيانات" required />' +
          "</div>" +
          '<div class="col-6 col-md-3">' +
          '<label class="form-label small mb-1">المسؤول</label>' +
          '<select id="psTaskAssigneeIn" class="form-select form-select-sm">' +
          memberOpts +
          "</select></div>" +
          '<div class="col-6 col-md-2">' +
          '<label class="form-label small mb-1">موعد</label>' +
          '<input type="date" id="psTaskDueIn" class="form-control form-control-sm" />' +
          "</div>" +
          '<div class="col-md-2 d-grid">' +
          '<button type="submit" class="btn btn-primary btn-sm fw-bold">إضافة</button>' +
          "</div></div></form>" +
          '<div class="d-flex flex-column gap-2">' +
          tasksHtml +
          "</div>";

        document
          .getElementById("psAddTaskForm")
          ?.addEventListener("submit", async function (e) {
            e.preventDefault();
            const tTitle = document
              .getElementById("psTaskTitleIn")
              .value.trim();
            const assignee = document.getElementById("psTaskAssigneeIn").value;
            const due = document.getElementById("psTaskDueIn").value;
            if (!tTitle) return;

            const all = ProjectSplitter.getBoards();
            const idx = all.findIndex(function (x) {
              return x.id === board.id;
            });
            if (idx === -1) return;
            all[idx].tasks = (all[idx].tasks || []).concat([
              {
                id: "TSK-" + Date.now().toString(36),
                title: tTitle,
                assignee: assignee,
                due: due,
                done: false,
              },
            ]);
            await ProjectSplitter.saveBoards(all);
            U.vibrate(15);
            renderAll();
          });

        workspace.querySelectorAll(".ps-task-toggle").forEach(function (chk) {
          chk.addEventListener("change", async function () {
            const all = ProjectSplitter.getBoards();
            const bIdx = all.findIndex(function (x) {
              return x.id === board.id;
            });
            if (bIdx === -1) return;
            const t = (all[bIdx].tasks || []).find(function (item) {
              return item.id === chk.dataset.tid;
            });
            if (t) t.done = chk.checked;
            await ProjectSplitter.saveBoards(all);
            U.vibrate(15);
            renderAll();
          });
        });

        workspace.querySelectorAll(".ps-task-del").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            const all = ProjectSplitter.getBoards();
            const bIdx = all.findIndex(function (x) {
              return x.id === board.id;
            });
            if (bIdx === -1) return;
            all[bIdx].tasks = (all[bIdx].tasks || []).filter(function (item) {
              return item.id !== btn.dataset.tid;
            });
            await ProjectSplitter.saveBoards(all);
            renderAll();
          });
        });

        document
          .getElementById("psCopyReportBtn")
          ?.addEventListener("click", function () {
            const report = ProjectSplitter.buildShareReport(board);
            if (typeof svuCopyText === "function") {
              svuCopyText(report, "تم نسخ تقرير إنجاز المشروع بنجاح!");
            }
          });

        document
          .getElementById("psWaReportBtn")
          ?.addEventListener("click", function () {
            const report = ProjectSplitter.buildShareReport(board);
            window.open(
              "https://wa.me/?text=" + encodeURIComponent(report),
              "_blank",
            );
          });
      };

      const createForm = document.getElementById("psCreateBoardForm");
      if (createForm && !createForm.dataset.bound) {
        createForm.dataset.bound = "1";

        document
          .getElementById("psToggleNewBoardBtn")
          ?.addEventListener("click", function () {
            createForm.classList.toggle("d-none");
            const stu = U.getStudent();
            const memIn = document.getElementById("psNewBoardMembers");
            if (memIn && !memIn.value && stu && stu.fullName) {
              memIn.value = stu.fullName.split(" ")[0] + "، ";
            }
          });

        document
          .getElementById("psCancelNewBoardBtn")
          ?.addEventListener("click", function () {
            createForm.classList.add("d-none");
          });

        document
          .getElementById("psBoardSelect")
          ?.addEventListener("change", function (e) {
            ProjectSplitter.activeBoardId = e.target.value;
            renderAll();
          });

        document
          .getElementById("psDeleteBoardBtn")
          ?.addEventListener("click", async function () {
            if (!ProjectSplitter.activeBoardId) return;
            const ok =
              typeof svuConfirm === "function"
                ? await svuConfirm({
                    title: "حذف لوحة المشروع",
                    message: "هل تريد حذف هذا المشروع الجماعي وجميع مهامه؟",
                    confirmText: "نعم، حذف",
                    variant: "danger",
                  })
                : true;
            if (!ok) return;
            const next = ProjectSplitter.getBoards().filter(function (b) {
              return b.id !== ProjectSplitter.activeBoardId;
            });
            ProjectSplitter.activeBoardId = next[0] ? next[0].id : "";
            await ProjectSplitter.saveBoards(next);
            renderAll();
          });

        createForm.addEventListener("submit", async function (e) {
          e.preventDefault();
          const title = document.getElementById("psNewBoardTitle").value.trim();
          const rawMembers = document
            .getElementById("psNewBoardMembers")
            .value.trim();
          const members = Array.from(
            new Set(
              rawMembers
                .split(/[,،\n]+/)
                .map(function (s) {
                  return s.trim();
                })
                .filter(Boolean),
            ),
          ).slice(0, 8);

          if (!title || members.length < 2) {
            return U.toast(
              "أدخل اسم المشروع واسمَين على الأقل مفصولين بفاصلة.",
              "warning",
            );
          }

          const newBoard = {
            id: "BRD-" + Date.now().toString(36),
            title: title,
            members: members,
            tasks: [],
            createdAt: new Date().toISOString(),
          };
          const all = [newBoard].concat(ProjectSplitter.getBoards());
          ProjectSplitter.activeBoardId = newBoard.id;
          await ProjectSplitter.saveBoards(all);
          document.getElementById("psNewBoardTitle").value = "";
          document.getElementById("psNewBoardMembers").value = "";
          createForm.classList.add("d-none");
          U.toast("تم إنشاء لوحة المشروع الجماعي بنجاح!", "success");
          renderAll();
        });
      }

      renderAll();
      if (window.bootstrap && bootstrap.Modal) {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
      }
    },
  };

  PRO.projectSplitter = ProjectSplitter;
  PRO.openProjectSplitterModal = function () {
    ProjectSplitter.openModal();
  };
})(SVU_STUDENT_PRO);

/* === نهاية الجزء 2 من 3 لملف assets/js/svu-student-pro.js === */
/* =========================================================
   منصة المرشد الأكاديمي (SVU) - أدوات الطالب الاحترافية v3.0
   (assets/js/svu-student-pro.js) — الجزء 3 من 3
   يشمل: القاموس السياقي الأوفلاين + تسجيل الكلمات بلا نتائج +
   محسّن 3G الذكي + بطاقات أدوات v3.0 + التهيئة الشاملة
   ========================================================= */

(function initSvuStudentProPart3(PRO) {
  "use strict";

  const U = PRO._util;
  const _loggedMissQueries = {};
  let _missLogTimer = null;

  /* =========================================================
     7. القاموس السياقي الفوري الأوفلاين لمصطلحات الافتراضية
     ========================================================= */
  const SvuGlossary = {
    getTerms() {
      if (
        typeof SVU_V3_MANAGER !== "undefined" &&
        typeof SVU_V3_MANAGER.getGlossary === "function"
      ) {
        return SVU_V3_MANAGER.getGlossary();
      }
      return typeof DEFAULT_V3_GLOSSARY !== "undefined"
        ? DEFAULT_V3_GLOSSARY
        : [];
    },

    getProgramLabel(progKey) {
      if (
        typeof SVU_PROGRAMS !== "undefined" &&
        SVU_PROGRAMS[progKey] &&
        SVU_PROGRAMS[progKey].name
      ) {
        return SVU_PROGRAMS[progKey].name;
      }
      const fallback = {
        tic: "تقاني الحاسوب (TIC)",
        ite: "هندسة المعلوماتية (ITE)",
        ba: "الإدارة (BA)",
        law: "الحقوق (BL)",
        media: "الإعلام (BMC)",
        educ: "التأهيل التربوي (EDUC)",
        tourism: "السياحة (BTHM)",
        other: "عام / مشترك",
      };
      return fallback[progKey] || "عام";
    },

    scheduleLogUnanswered(rawQuery) {
      const clean = String(rawQuery || "").trim();
      if (clean.length < 3) return;
      const norm = clean.toLowerCase();
      if (_loggedMissQueries[norm]) return;

      clearTimeout(_missLogTimer);
      _missLogTimer = setTimeout(function () {
        if (_loggedMissQueries[norm]) return;
        _loggedMissQueries[norm] = true;
        if (
          typeof SVU_V3_MANAGER !== "undefined" &&
          typeof SVU_V3_MANAGER.recordUnansweredQuery === "function"
        ) {
          SVU_V3_MANAGER.recordUnansweredQuery(clean, "glossary").catch(
            function () {},
          );
        }
      }, 1200);
    },

    openModal(initialQuery) {
      if (!U.isFeatureOn("svuGlossary")) {
        return U.toast("القاموس السياقي غير مفعّل حالياً.", "info");
      }
      if (
        !PRO.maintenance.guardSection(
          "glossary",
          "القاموس السياقي لمصطلحات الافتراضية",
        )
      ) {
        return;
      }

      const progOptions = ['<option value="all">جميع الأفرع</option>'];
      if (typeof SVU_PROGRAMS !== "undefined") {
        Object.entries(SVU_PROGRAMS).forEach(function (entry) {
          progOptions.push(
            '<option value="' +
              U.esc(entry[0]) +
              '">' +
              U.esc(entry[1].name) +
              "</option>",
          );
        });
      }

      const modalEl = U.ensureModal(
        "svuV3GlossaryModal",
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
          '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-translate text-warning me-2"></i>القاموس السياقي لمصطلحات الجامعة الافتراضية</h6>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
          "</div>" +
          '<div class="modal-body p-3 p-md-4">' +
          '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">' +
          '<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-3 py-1"><i class="bi bi-wifi-off me-1"></i>يعمل أوفلاين بدون إنترنت</span>' +
          '<span id="glsCountBadge" class="small text-muted fw-semibold">0 مصطلح</span>' +
          "</div>" +
          '<div class="row g-2 mb-3">' +
          '<div class="col-md-7">' +
          '<div class="input-group input-group-sm">' +
          '<span class="input-group-text"><i class="bi bi-search text-primary"></i></span>' +
          '<input type="search" id="glsSearchInput" class="form-control" placeholder="ابحث بالمصطلح الإنكليزي أو العربي (مثال: Deadlock، SWOT...)" />' +
          "</div></div>" +
          '<div class="col-md-5">' +
          '<select id="glsProgramFilter" class="form-select form-select-sm">' +
          progOptions.join("") +
          "</select></div>" +
          "</div>" +
          '<div id="glsResultsList" class="d-flex flex-column gap-2"></div>' +
          "</div>",
        "modal-lg",
      );

      const searchIn = document.getElementById("glsSearchInput");
      const progSel = document.getElementById("glsProgramFilter");

      const renderResults = function () {
        const listEl = document.getElementById("glsResultsList");
        const countEl = document.getElementById("glsCountBadge");
        if (!listEl) return;

        const q = String(searchIn ? searchIn.value : "")
          .trim()
          .toLowerCase();
        const prog = progSel ? progSel.value : "all";
        const allTerms = SvuGlossary.getTerms();

        const filtered = allTerms.filter(function (item) {
          if (
            prog !== "all" &&
            item.program !== prog &&
            item.program !== "other"
          ) {
            return false;
          }
          if (!q) return true;
          const hay = (
            String(item.term || "") +
            " " +
            String(item.ar || "") +
            " " +
            String(item.explanation || "") +
            " " +
            String(item.example || "")
          ).toLowerCase();
          return hay.includes(q);
        });

        if (countEl) {
          countEl.textContent =
            filtered.length + " من " + allTerms.length + " مصطلح";
        }

        if (filtered.length === 0) {
          SvuGlossary.scheduleLogUnanswered(searchIn ? searchIn.value : "");
          listEl.innerHTML =
            '<div class="text-center py-4 px-3 svu-v3-panel">' +
            '<i class="bi bi-journal-x display-5 text-warning opacity-75 d-block mb-2"></i>' +
            '<div class="fw-bold mb-1">لم نجد هذا المصطلح في القاموس بعد</div>' +
            '<p class="small text-muted mb-3">تم تسجيل بحثك تلقائياً لدى فريقنا الأكاديمي لإضافته للقاموس قريباً.</p>' +
            '<button type="button" id="glsSuggestNowBtn" class="btn btn-sm btn-outline-primary fw-bold rounded-3">' +
            '<i class="bi bi-send-plus me-1"></i>تأكيد طلب إضافة «' +
            U.esc(searchIn ? searchIn.value.trim() : "") +
            "»</button></div>";

          document
            .getElementById("glsSuggestNowBtn")
            ?.addEventListener("click", function () {
              const txt = (searchIn ? searchIn.value : "").trim();
              if (
                txt &&
                typeof SVU_V3_MANAGER !== "undefined" &&
                SVU_V3_MANAGER.recordUnansweredQuery
              ) {
                SVU_V3_MANAGER.recordUnansweredQuery(txt, "glossary_request");
              }
              U.toast("وصل اقتراحك للفريق وسيُضاف للقاموس قريباً!", "success");
              this.disabled = true;
              this.textContent = "تم إرسال الاقتراح ✓";
            });
          return;
        }

        listEl.innerHTML = filtered
          .map(function (item) {
            return (
              '<div class="svu-glossary-item">' +
              '<div class="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-1">' +
              "<div>" +
              '<div class="fw-bold text-primary" dir="ltr" style="font-size:0.96rem;">' +
              U.esc(item.term) +
              "</div>" +
              '<div class="fw-bold small">' +
              U.esc(item.ar) +
              "</div></div>" +
              '<div class="d-flex align-items-center gap-1">' +
              '<span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill" style="font-size:0.7rem;">' +
              U.esc(SvuGlossary.getProgramLabel(item.program)) +
              "</span>" +
              '<button type="button" class="btn btn-sm btn-link text-muted p-1 gls-copy-btn" data-id="' +
              U.esc(item.id) +
              '" title="نسخ المصطلح والشرح"><i class="bi bi-copy"></i></button>' +
              "</div></div>" +
              (item.explanation
                ? '<p class="small text-muted mb-2">' +
                  U.esc(item.explanation) +
                  "</p>"
                : "") +
              (item.example
                ? '<div class="p-2 px-3 rounded-3 bg-warning bg-opacity-10 border border-warning border-opacity-25 small">' +
                  '<strong class="text-warning-emphasis"><i class="bi bi-lightbulb-fill text-warning me-1"></i>مثال امتحاني:</strong> ' +
                  U.esc(item.example) +
                  "</div>"
                : "") +
              "</div>"
            );
          })
          .join("");

        listEl.querySelectorAll(".gls-copy-btn").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const target = allTerms.find(function (t) {
              return t.id === btn.dataset.id;
            });
            if (!target) return;
            const text =
              target.term +
              " — " +
              target.ar +
              (target.explanation ? "\nالشرح: " + target.explanation : "") +
              (target.example ? "\nمثال: " + target.example : "");
            if (typeof svuCopyText === "function") {
              svuCopyText(text, "تم نسخ المصطلح والشرح بنجاح!");
            }
          });
        });
      };

      if (searchIn && !searchIn.dataset.bound) {
        searchIn.dataset.bound = "1";
        searchIn.addEventListener("input", renderResults);
        progSel?.addEventListener("change", renderResults);
        window.addEventListener("svu:v3-glossary-updated", function () {
          if (modalEl.classList.contains("show")) renderResults();
        });
      }

      const stu = U.getStudent();
      if (progSel && !progSel.dataset.userPicked) {
        progSel.value =
          stu &&
          stu.program &&
          typeof SVU_PROGRAMS !== "undefined" &&
          SVU_PROGRAMS[stu.program]
            ? stu.program
            : "all";
      }
      if (searchIn && typeof initialQuery === "string") {
        searchIn.value = initialQuery;
      }

      renderResults();
      if (window.bootstrap && bootstrap.Modal) {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
        setTimeout(function () {
          searchIn?.focus();
        }, 260);
      }
    },
  };

  PRO.glossary = SvuGlossary;
  PRO.openGlossaryModal = function (q) {
    SvuGlossary.openModal(q);
  };

  /* =========================================================
     8. بطاقات أدوات v3.0 الجاهزة للعرض داخل الصفحات + شريط التوقيت المصغّر
     ========================================================= */
  function renderV3ToolsIntoSlot(containerId) {
    const host = document.getElementById(containerId);
    if (!host) return;

    const cards = [
      {
        feature: "sessionRadar",
        maintKey: "session_radar",
        title: "رادار الجلسات وخلفية الجدول",
        desc: "كشف تعارض المحاضرات والامتحانات + توليد خلفية شاشة قفل للموبايل",
        icon: "bi-calendar2-week-fill",
        color: "#0ea5e9",
        badge: "جديد",
        action: "SVU_STUDENT_PRO.openSessionRadarModal()",
      },
      {
        feature: "projectSplitter",
        maintKey: "project_splitter",
        title: "مقسّم المشاريع الجماعية",
        desc: "توزيع مهام الوظائف المشتركة وكشف نسبة إنجاز كل عضو بتقرير فوري",
        icon: "bi-kanban-fill",
        color: "#8b5cf6",
        badge: "جديد",
        action: "SVU_STUDENT_PRO.openProjectSplitterModal()",
      },
      {
        feature: "svuGlossary",
        maintKey: "glossary",
        title: "القاموس السياقي الأوفلاين",
        desc: "مصطلحات الجامعة الافتراضية بالإنكليزية والعربية مع أمثلة امتحانية",
        icon: "bi-translate",
        color: "#10b981",
        badge: "أوفلاين",
        action: "SVU_STUDENT_PRO.openGlossaryModal()",
      },
      {
        feature: "timezoneSync",
        maintKey: "",
        title: "مُزامن التوقيت الجامعي",
        desc: "تحويل فوري بين توقيت الجامعة (UTC+3) وتوقيت جهازك أو بلد إقامتك",
        icon: "bi-globe-central-south-asia",
        color: "#f59e0b",
        badge: "تلقائي",
        action: "SVU_STUDENT_PRO.openTimezoneSyncModal()",
      },
    ].filter(function (c) {
      return U.isFeatureOn(c.feature);
    });

    if (cards.length === 0) {
      host.innerHTML = "";
      host.classList.add("d-none");
      return;
    }

    host.classList.remove("d-none");
    host.innerHTML = cards
      .map(function (c) {
        const isMaint =
          c.maintKey && PRO.maintenance.isSectionBlocked(c.maintKey);
        return (
          '<div class="col-6 col-lg-3">' +
          '<button type="button" onclick="' +
          c.action +
          '" class="w-100 h-100 text-start border rounded-4 p-3 svu-v3-panel position-relative d-flex flex-column gap-2" style="cursor:pointer;transition:transform 0.16s ease;">' +
          '<div class="d-flex align-items-center justify-content-between gap-2 w-100">' +
          '<span class="d-inline-flex align-items-center justify-content-center rounded-3 text-white flex-shrink-0" style="width:40px;height:40px;background:' +
          c.color +
          ';font-size:1.15rem;"><i class="bi ' +
          c.icon +
          '"></i></span>' +
          '<span class="badge ' +
          (isMaint
            ? "bg-warning text-dark"
            : "bg-primary bg-opacity-10 text-primary") +
          ' rounded-pill" style="font-size:0.68rem;">' +
          (isMaint ? "قيد الصيانة" : c.badge) +
          "</span></div>" +
          '<div class="fw-bold small">' +
          U.esc(c.title) +
          "</div>" +
          '<div class="text-muted" style="font-size:0.74rem;line-height:1.4;">' +
          U.esc(c.desc) +
          "</div></button></div>"
        );
      })
      .join("");
  }

  function renderTimezoneMiniBar() {
    const slot = document.getElementById("svuV3TzMiniBar");
    if (!slot || !U.isFeatureOn("timezoneSync")) return;

    const conv = PRO.timezone.convertUniTimeToLocal("20:00");
    if (!conv) return;

    slot.classList.remove("d-none");
    slot.innerHTML =
      '<div class="svu-v3-panel py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2 small">' +
      '<div class="d-flex align-items-center gap-2">' +
      '<i class="bi bi-clock-history text-warning fs-5"></i>' +
      "<div><strong>توقيتك المزامن:</strong> " +
      U.esc(conv.zoneLabel) +
      ' <span class="badge bg-primary bg-opacity-10 text-primary ms-1">' +
      U.esc(conv.diffText) +
      "</span></div></div>" +
      '<button type="button" class="btn btn-sm btn-outline-primary fw-bold rounded-3" onclick="SVU_STUDENT_PRO.openTimezoneSyncModal()">' +
      '<i class="bi bi-sliders me-1"></i>محوّل وتغيير البلد</button></div>';
  }

  /* =========================================================
     9. تحسين ذكي للصور على شبكات 3G بدون إخفائها أو تعطيل المؤثرات
     ========================================================= */
  function enhanceImagesFor3G() {
    document.querySelectorAll("img").forEach(function (img) {
      if (!img.hasAttribute("loading")) {
        img.setAttribute("loading", "lazy");
      }
      if (!img.hasAttribute("decoding")) {
        img.setAttribute("decoding", "async");
      }
    });
  }

  /* =========================================================
     10. التهيئة الشاملة وربط أحداث المنصة
     ========================================================= */
  function syncAllStudentPro() {
    if (document.body?.getAttribute("data-svu-page") === "admin") return;
    PRO.privacy.init();
    PRO.maintenance.applyPageGuards();
    renderV3ToolsIntoSlot("svuV3ToolsRow");
    renderTimezoneMiniBar();
    enhanceImagesFor3G();
  }

  PRO.renderToolsInto = renderV3ToolsIntoSlot;
  PRO.syncAll = syncAllStudentPro;

  // دوال مختصرة عامة لسهولة استدعائها من أي زر HTML
  window.openSvuSessionRadar = PRO.openSessionRadarModal;
  window.openSvuProjectSplitter = PRO.openProjectSplitterModal;
  window.openSvuGlossary = PRO.openGlossaryModal;
  window.openSvuTimezoneSync = PRO.openTimezoneSyncModal;
  window.toggleSvuPrivacyShield = PRO.togglePrivacyShield;

  document.addEventListener("DOMContentLoaded", function () {
    syncAllStudentPro();
    setTimeout(syncAllStudentPro, 500);
  });

  [
    "svu:auth-state-ready",
    "svu:students-updated",
    "svu:catalog-updated",
    "svu:v3-maintenance-updated",
    "svu:v3-glossary-updated",
    "svu:v3-timezone-updated",
    "svu:orders-updated",
  ].forEach(function (evtName) {
    window.addEventListener(evtName, function () {
      setTimeout(syncAllStudentPro, 60);
    });
  });
})(SVU_STUDENT_PRO);

/* === نهاية ملف assets/js/svu-student-pro.js (الإصدار v3.0 الكامل) === */
