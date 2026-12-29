/* =========================================================
   منصة المرشد الأكاديمي A+ (SVU) — محرك الأدوات الأكاديمية والتفاعل
   الملف: assets/js/svu-tools.js (v2.4 — شجرة المسار التفاعلية + موادي هالفصل)
   الجزء 1 من 4: التهيئة + المزامنة + قسم «موادي هالفصل» + أقسام الرئيسية
   ========================================================= */

(function () {
  "use strict";

  let _toolHostModal = null;
  let _homeZoomModal = null;
  let _activeTimerInterval = null;
  let _examTimerInterval = null;
  let _activeModalCleanups = [];

  // حالة مزامنة خريطة الخطة الدراسية لمنع التضارب بين النقرات السريعة والأجهزة المتعددة
  const _planWorkingSet = {};
  const _planDebounceTimers = {};
  const _planInFlight = {};
  const _planNeedsResave = {};
  const _planDirtyUntil = {};

  // حالة مزامنة المجموعة الاختيارية المختارة لكل فرع
  const _planGroupWorking = {};
  const _planGroupInFlight = {};
  const _planGroupNeedsResave = {};
  const _planGroupDirtyUntil = {};

  // حالة مزامنة «موادي هالفصل» (enrolledCourses)
  const _enrolledWorkingSet = {};
  const _enrolledDebounceTimers = {};
  const _enrolledInFlight = {};
  const _enrolledNeedsResave = {};
  const _enrolledDirtyUntil = {};

  /* =========================================================
     أدوات مساعدة مشتركة
     ========================================================= */
  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const escJs = (s) =>
    String(s || "")
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'");

  const normCode = (s) =>
    String(s || "")
      .trim()
      .toUpperCase();

  function sanitizeCodesList(arr) {
    return Array.from(
      new Set((Array.isArray(arr) ? arr : []).map(normCode).filter(Boolean)),
    );
  }

  function isFeat(key) {
    if (typeof SVU_FEATURES !== "undefined" && SVU_FEATURES.isEnabled) {
      return SVU_FEATURES.isEnabled(key);
    }
    return true;
  }

  function getStudent() {
    return typeof SVU_AUTH !== "undefined"
      ? SVU_AUTH.getCurrentStudent()
      : null;
  }

  function runModalCleanups() {
    if (_examTimerInterval) {
      clearInterval(_examTimerInterval);
      _examTimerInterval = null;
    }
    if (_activeTimerInterval) {
      clearInterval(_activeTimerInterval);
      _activeTimerInterval = null;
    }
    while (_activeModalCleanups.length > 0) {
      const fn = _activeModalCleanups.pop();
      try {
        fn();
      } catch {}
    }
  }

  function registerModalCleanup(fn) {
    if (typeof fn === "function") _activeModalCleanups.push(fn);
  }

  function ensureToolModal() {
    if (_toolHostModal) return _toolHostModal;
    const el = document.getElementById("svuToolHostModal");
    if (!el) return null;
    _toolHostModal = new bootstrap.Modal(el);
    // منع تحذير Chrome (Blocked aria-hidden on focused descendant)
    el.addEventListener("hide.bs.modal", () => {
      if (document.activeElement && el.contains(document.activeElement)) {
        document.activeElement.blur();
      }
    });
    el.addEventListener("hidden.bs.modal", runModalCleanups);
    return _toolHostModal;
  }

  function openToolModal(titleHtml, bodyHtml, sizeClass) {
    runModalCleanups();
    const modal = ensureToolModal();
    const titleEl = document.getElementById("svuToolHostTitle");
    const bodyEl = document.getElementById("svuToolHostBody");
    const dlg = document.getElementById("svuToolHostDialog");
    if (!modal || !titleEl || !bodyEl) return;

    if (dlg) {
      dlg.className =
        "modal-dialog modal-dialog-centered modal-dialog-scrollable " +
        (sizeClass || "modal-lg");
    }
    titleEl.innerHTML = titleHtml;
    bodyEl.innerHTML = bodyHtml;
    modal.show();
  }

  function openHomeZoomImage(src, caption) {
    const el = document.getElementById("homeImageZoomModal");
    const img = document.getElementById("homeZoomImg");
    const cap = document.getElementById("homeZoomCaption");
    if (!el || !img || !src) return;
    if (!_homeZoomModal) {
      _homeZoomModal = new bootstrap.Modal(el);
      el.addEventListener("hide.bs.modal", () => {
        if (document.activeElement && el.contains(document.activeElement)) {
          document.activeElement.blur();
        }
      });
    }
    img.src = src;
    if (cap) cap.textContent = caption || "معاينة نموذج العمل";
    _homeZoomModal.show();
  }

  /* =========================================================
     مزامنة وبناء بطاقات «موادي هالفصل» (My Semester Hub)
     ========================================================= */
  function getEnrolledStorageKey(stu) {
    return "svu_enrolled_courses_v1_" + (stu ? stu.id : "guest");
  }

  function loadEnrolledCourses(forceFromCloud) {
    const stu = getStudent();
    if (!stu) return [];
    const uid = stu.id;

    const isDirty =
      !forceFromCloud &&
      Array.isArray(_enrolledWorkingSet[uid]) &&
      (Date.now() < (_enrolledDirtyUntil[uid] || 0) ||
        _enrolledInFlight[uid] ||
        Boolean(_enrolledDebounceTimers[uid]));

    if (isDirty) {
      return _enrolledWorkingSet[uid].slice();
    }

    if (Array.isArray(stu.enrolledCourses)) {
      const fromCloud = sanitizeCodesList(stu.enrolledCourses);
      _enrolledWorkingSet[uid] = fromCloud.slice();
      try {
        localStorage.setItem(
          getEnrolledStorageKey(stu),
          JSON.stringify(fromCloud),
        );
      } catch {}
      return fromCloud;
    }

    try {
      const raw = localStorage.getItem(getEnrolledStorageKey(stu));
      const parsed = raw ? JSON.parse(raw) : [];
      const fromLocal = sanitizeCodesList(parsed);
      _enrolledWorkingSet[uid] = fromLocal.slice();
      return fromLocal;
    } catch {
      _enrolledWorkingSet[uid] = [];
      return [];
    }
  }

  async function flushEnrolledCloudSave(uid) {
    const stu = getStudent();
    if (
      !stu ||
      stu.id !== uid ||
      typeof SVU_AUTH === "undefined" ||
      typeof SVU_AUTH.updateStudentEnrolledCourses !== "function"
    ) {
      return;
    }

    if (_enrolledInFlight[uid]) {
      _enrolledNeedsResave[uid] = true;
      return;
    }

    _enrolledInFlight[uid] = true;
    _enrolledNeedsResave[uid] = false;
    const payload = sanitizeCodesList(_enrolledWorkingSet[uid] || []);

    try {
      await SVU_AUTH.updateStudentEnrolledCourses(uid, payload);
      _enrolledDirtyUntil[uid] = Date.now() + 900;
    } catch (err) {
      console.error("Enrolled courses sync failed:", err);
    } finally {
      _enrolledInFlight[uid] = false;
      if (_enrolledNeedsResave[uid]) {
        _enrolledNeedsResave[uid] = false;
        flushEnrolledCloudSave(uid);
      }
    }
  }

  function saveEnrolledCourses(codesArr, immediate) {
    const stu = getStudent();
    if (!stu) return;
    const uid = stu.id;
    const clean = sanitizeCodesList(codesArr);

    _enrolledWorkingSet[uid] = clean.slice();
    _enrolledDirtyUntil[uid] = Date.now() + 2500;
    stu.enrolledCourses = clean.slice();

    try {
      localStorage.setItem(getEnrolledStorageKey(stu), JSON.stringify(clean));
    } catch {}

    if (_enrolledDebounceTimers[uid]) {
      clearTimeout(_enrolledDebounceTimers[uid]);
      _enrolledDebounceTimers[uid] = null;
    }

    if (immediate) {
      flushEnrolledCloudSave(uid);
    } else {
      _enrolledDebounceTimers[uid] = setTimeout(() => {
        _enrolledDebounceTimers[uid] = null;
        flushEnrolledCloudSave(uid);
      }, 280);
    }
  }

  function getProgramPlanCourses(progKey) {
    const content =
      typeof SVU_V2_MANAGER !== "undefined" ? SVU_V2_MANAGER.getContent() : {};
    return Array.isArray(content.studyPlans?.[progKey])
      ? content.studyPlans[progKey]
      : [];
  }

  function buildSemesterCourseCardHtml(courseObj, options) {
    const opts = options || {};
    const code = normCode(courseObj.code);
    const name = courseObj.name || code;
    const yearLabels = {
      1: "السنة 1",
      2: "السنة 2",
      3: "السنة 3",
      4: "السنة 4",
      5: "السنة 5",
      6: "مشروع التخرج",
    };
    const yearBadge = courseObj.level
      ? yearLabels[Number(courseObj.level)] || "السنة " + courseObj.level
      : "مادة فصلية";

    const hasMockExam =
      isFeat("mockExam") &&
      typeof SVU_V2_MANAGER !== "undefined" &&
      (SVU_V2_MANAGER.getExamsData()?.exams || []).some(
        (ex) =>
          ex.active !== false &&
          normCode(ex.courseCode) === code &&
          Array.isArray(ex.questions) &&
          ex.questions.length > 0,
      );

    return `
      <div class="svu-sem-course-card">
        <div>
          <div class="d-flex justify-content-between align-items-center gap-1 mb-1">
            <span class="badge bg-primary" dir="ltr">${esc(code)}</span>
            <div class="d-flex align-items-center gap-1">
              <span class="badge bg-light text-muted border" style="font-size:0.65rem;">${esc(yearBadge)}</span>
              ${
                opts.showRemove
                  ? `<button type="button" class="btn btn-link btn-sm text-danger p-0 ms-1" title="إزالة من موادي هالفصل"
                      onclick="window.SVU_TOOLS && window.SVU_TOOLS.toggleEnrolledCourseQuick('${escJs(code)}')">
                      <i class="bi bi-x-circle"></i>
                    </button>`
                  : ""
              }
            </div>
          </div>
          <div class="fw-bold small lh-sm">${esc(name)}</div>
        </div>

        <div class="svu-sem-action-chips">
          ${
            isFeat("passCalculator")
              ? `<button type="button" class="svu-sem-chip-btn" onclick="window.SVU_TOOLS && window.SVU_TOOLS.openPassCalculator()">
                  <i class="bi bi-calculator-fill text-success"></i> حاسبة
                </button>`
              : ""
          }
          <a href="order-request.html?service=assignment&course=${encodeURIComponent(code)}" class="svu-sem-chip-btn">
            <i class="bi bi-send-check-fill text-warning"></i> وظيفة
          </a>
          ${
            isFeat("partnerFinder")
              ? `<button type="button" class="svu-sem-chip-btn" onclick="window.SVU_TOOLS && window.SVU_TOOLS.openPartnerFinder('${escJs(code)}')">
                  <i class="bi bi-people-fill text-info"></i> شريك
                </button>`
              : ""
          }
          ${
            isFeat("studyRoom")
              ? `<button type="button" class="svu-sem-chip-btn" onclick="window.SVU_TOOLS && window.SVU_TOOLS.openStudyRoom()">
                  <i class="bi bi-stopwatch-fill text-primary"></i> تركيز
                </button>`
              : ""
          }
          ${
            hasMockExam
              ? `<button type="button" class="svu-sem-chip-btn" onclick="window.SVU_TOOLS && window.SVU_TOOLS.openMockExam()">
                  <i class="bi bi-patch-question-fill text-warning"></i> اختبار
                </button>`
              : ""
          }
        </div>
      </div>`;
  }

  function renderHomeSemesterHub() {
    const grid = document.getElementById("homeToolsHubGrid");
    if (!grid) return;

    let hubEl = document.getElementById("homeMySemesterHubWrap");
    const stu = getStudent();

    if (!stu || !isFeat("studyPlanMap")) {
      if (hubEl) hubEl.remove();
      return;
    }

    if (!hubEl) {
      hubEl = document.createElement("div");
      hubEl.id = "homeMySemesterHubWrap";
      hubEl.className = "svu-semester-hub";
      grid.parentElement.insertBefore(hubEl, grid);
    }

    const progKey =
      (stu.program && SVU_PROGRAMS[stu.program] && stu.program) ||
      Object.keys(SVU_PROGRAMS || {})[0] ||
      "tic";
    const planCourses = getProgramPlanCourses(progKey);
    const enrolledCodes = loadEnrolledCourses(false);

    if (enrolledCodes.length === 0) {
      hubEl.innerHTML = `
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div class="d-flex align-items-center gap-2">
            <span class="d-inline-flex align-items-center justify-content-center rounded-3 bg-primary bg-opacity-10 text-primary" style="width:40px;height:40px;flex-shrink:0;">
              <i class="bi bi-journal-bookmark-fill fs-5"></i>
            </span>
            <div class="lh-sm">
              <div class="fw-bold small">مساحة «موادي هالفصل» المخصّصة لك</div>
              <div class="text-muted" style="font-size:0.75rem;">
                حدّد المواد التي نزّلتها هذا الفصل لتصل بسرعة لحاسبتها ووظائفها وشركائها من مكان واحد.
              </div>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm fw-bold rounded-3 px-3"
            onclick="window.SVU_TOOLS && window.SVU_TOOLS.openMySemesterHub()">
            <i class="bi bi-plus-circle-fill me-1"></i> اختيار موادي هالفصل
          </button>
        </div>`;
      return;
    }

    const resolvedCourses = enrolledCodes.map((code) => {
      const match = planCourses.find((c) => normCode(c.code) === code);
      return match || { code, name: code, level: 0 };
    });

    hubEl.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div class="d-flex align-items-center gap-2">
          <i class="bi bi-journal-bookmark-fill text-warning fs-5"></i>
          <div>
            <div class="fw-bold small">
              موادي هالفصل
              <span class="badge bg-primary rounded-pill ms-1">${resolvedCourses.length}</span>
            </div>
            <div class="text-muted" style="font-size:0.73rem;">وصول فوري لأدوات ووظائف كل مادة نزّلتها هذا الفصل</div>
          </div>
        </div>
        <div class="d-flex gap-1">
          <button type="button" class="btn btn-outline-primary btn-sm fw-semibold rounded-3"
            onclick="window.SVU_TOOLS && window.SVU_TOOLS.openMySemesterHub()">
            <i class="bi bi-sliders me-1"></i> إدارة المواد
          </button>
          <button type="button" class="btn btn-outline-secondary btn-sm rounded-3"
            onclick="window.SVU_TOOLS && window.SVU_TOOLS.openStudyPlanMap()">
            <i class="bi bi-diagram-3-fill"></i>
          </button>
        </div>
      </div>
      <div class="svu-sem-courses-grid">
        ${resolvedCourses.map((c) => buildSemesterCourseCardHtml(c, { showRemove: true })).join("")}
      </div>`;
  }

  /* =========================================================
1. عرض أقسام الصفحة الرئيسية الديناميكية (حسب لوحة التحكم)
     ========================================================= */
  function renderNewsTicker() {
    const bar = document.getElementById("homeNewsTickerBar");
    const track = document.getElementById("homeNewsTickerTrack");
    if (!bar || !track || typeof SVU_CONFIG === "undefined") return;

    const items = Array.isArray(SVU_CONFIG.newsTickerItems)
      ? SVU_CONFIG.newsTickerItems.filter((x) => String(x || "").trim())
      : [];
    const show = isFeat("newsTicker") && items.length > 0;
    bar.classList.toggle("d-none", !show);
    if (!show) return;

    const speed = Math.max(8, Number(SVU_CONFIG.newsTickerSpeed || 28));
    track.style.setProperty("--svu-marquee-speed", speed + "s");
    const joined = items
      .map(
        (txt) =>
          `<span class="mx-4"><i class="bi bi-stars text-warning me-1"></i>${esc(txt)}</span>`,
      )
      .join("");
    track.innerHTML = joined + joined;
  }

  function renderBusyBanner() {
    const bar = document.getElementById("homeBusyModeBanner");
    if (!bar || typeof SVU_CONFIG === "undefined") return;
    const active = Boolean(SVU_CONFIG.busyModeEnabled);
    bar.classList.toggle("d-none", !active);
    if (!active) return;

    const t = document.getElementById("homeBusyModeTitle");
    const m = document.getElementById("homeBusyModeMsg");
    if (t)
      t.textContent = SVU_CONFIG.busyModeTitle || "ضغط طلبات مرتفع حالياً:";
    if (m) m.textContent = SVU_CONFIG.busyModeMessage || "";
  }

  function renderPulseAndCapacity() {
    const sec = document.getElementById("homePulseAndCapacitySection");
    const pulseCol = document.getElementById("homeSemesterPulseCol");
    const capCol = document.getElementById("homeCapacityCol");
    if (!sec || typeof SVU_CONFIG === "undefined") return;

    const showPulse = isFeat("semesterPulse");
    const showCap = isFeat("capacityBar");
    sec.classList.toggle("d-none", !showPulse && !showCap);
    if (!showPulse && !showCap) return;

    if (pulseCol) {
      pulseCol.classList.toggle("d-none", !showPulse);
      pulseCol.className = showCap ? "col-lg-7" : "col-12";
    }
    if (capCol) {
      capCol.classList.toggle("d-none", !showCap);
      capCol.className = showPulse ? "col-lg-5" : "col-12";
    }

    // الخط الزمني الحي للفصل الدراسي
    if (showPulse) {
      const stage = Math.min(
        4,
        Math.max(1, Number(SVU_CONFIG.semesterStage || 2)),
      );
      const stages = [
        { num: 1, label: "التسجيل والمفاضلة" },
        { num: 2, label: "فترة الوظائف" },
        { num: 3, label: "الامتحانات" },
        { num: 4, label: "النتائج" },
      ];
      const grid = document.getElementById("homePulseStepsGrid");
      if (grid) {
        grid.innerHTML = stages
          .map((st) => {
            const cls =
              st.num < stage ? "is-done" : st.num === stage ? "is-active" : "";
            const ic =
              st.num < stage
                ? '<i class="bi bi-check-circle-fill me-1"></i>'
                : st.num === stage
                  ? '<i class="bi bi-lightning-fill me-1"></i>'
                  : "";
            return `<div class="svu-pulse-step ${cls}">${ic}${esc(st.label)}</div>`;
          })
          .join("");
      }

      const cdBadge = document.getElementById("homePulseCountdownBadge");
      const evtTitle = String(SVU_CONFIG.semesterNextEventTitle || "").trim();
      const evtDate = String(SVU_CONFIG.semesterNextEventDate || "").trim();
      if (cdBadge) {
        if (evtTitle && evtDate && typeof getDaysRemaining === "function") {
          const days = getDaysRemaining(evtDate);
          const dTxt =
            days > 0
              ? `متبقي ${days} يوم`
              : days === 0
                ? "اليوم!"
                : "انتهى الموعد";
          cdBadge.textContent = `${evtTitle}: ${dTxt}`;
          cdBadge.classList.remove("d-none");
        } else {
          cdBadge.classList.add("d-none");
        }
      }
    }

    // عدّاد المقاعد الحي
    if (showCap) {
      const total = Math.max(1, Number(SVU_CONFIG.capacityTotal || 15));
      const rem = Math.min(
        total,
        Math.max(0, Number(SVU_CONFIG.capacityRemaining ?? 0)),
      );
      const used = total - rem;
      const usedPct = Math.round((used / total) * 100);

      const lblEl = document.getElementById("homeCapacityLabel");
      const bdgEl = document.getElementById("homeCapacityBadge");
      const barEl = document.getElementById("homeCapacityBarFill");
      if (lblEl && SVU_CONFIG.capacityLabel) {
        lblEl.textContent = SVU_CONFIG.capacityLabel;
      }
      if (bdgEl) {
        bdgEl.textContent =
          rem > 0 ? `متبقي ${rem} من ${total}` : "مكتمل حالياً";
        bdgEl.className =
          "badge rounded-pill px-2 py-1 " +
          (rem === 0 ? "bg-secondary" : rem <= 3 ? "bg-danger" : "bg-success");
      }
      if (barEl) {
        barEl.style.width = usedPct + "%";
        barEl.setAttribute("aria-valuenow", String(usedPct));
        barEl.className =
          "progress-bar progress-bar-striped progress-bar-animated " +
          (usedPct >= 80
            ? "bg-danger"
            : usedPct >= 50
              ? "bg-warning"
              : "bg-success");
      }
    }
  }

  function renderToolsHub() {
    const grid = document.getElementById("homeToolsHubGrid");
    const sec = document.getElementById("academic-tools");
    if (!grid || !sec) return;

    const toolsList = [
      {
        feat: "studyPlanMap",
        title: "موادي هالفصل",
        desc: "بطاقات سريعة للمواد التي نزّلتها هذا الفصل للوصول لأدواتها ووظائفها فوراً.",
        icon: "bi-journal-bookmark-fill",
        bg: "rgba(2, 132, 199, 0.14)",
        col: "#0284c7",
        badge: "مخصّص",
        action: "openMySemesterHub",
      },
      {
        feat: "studyPlanMap",
        title: "شجرة الخطة الدراسية",
        desc: "مسار تفاعلي بأسهم يضوّي متطلبات كل مادة والمواد التي تفتحها لك للتخرج.",
        icon: "bi-diagram-3-fill",
        bg: "rgba(99, 102, 241, 0.14)",
        col: "#4f46e5",
        badge: "شجرة مسار",
        action: "openStudyPlanMap",
      },
      {
        feat: "passCalculator",
        title: "حاسبة العلامة والنجاح",
        desc: "احسب علامتك النهائية (0.25 وظيفة + 0.75 امتحان) وكم تحتاج للنجاح.",
        icon: "bi-calculator-fill",
        bg: "rgba(22, 163, 74, 0.14)",
        col: "#16a34a",
        badge: "تفاعلي",
        action: "openPassCalculator",
      },
      {
        feat: "mofadalaRadar",
        title: "رادار المفاضلة والرسوم",
        desc: "اكتشف الفروع المناسبة لشهادتك ومعدلك مع تقدير الرسوم الفصلية.",
        icon: "bi-radar",
        bg: "rgba(14, 165, 233, 0.14)",
        col: "#0284c7",
        badge:
          typeof SVU_CONFIG !== "undefined" && SVU_CONFIG.mofadalaActiveNow
            ? "مفتوح الآن"
            : "تقديري",
        action: "openMofadalaRadar",
      },
      {
        feat: "mockExam",
        title: "محاكي الامتحان الرسمي",
        desc: "اختبارات مؤتمتة بمؤقت وتصحيح فوري وشرح للإجابات قبل الامتحان.",
        icon: "bi-patch-question-fill",
        bg: "rgba(245, 158, 11, 0.16)",
        col: "#d97706",
        badge: "تجريبي",
        action: "openMockExam",
      },
      {
        feat: "pdfTools",
        title: "دمج الصور إلى PDF",
        desc: "حوّل صور دفاترك أو وظائفك لملف PDF مرتّب مباشرة على جهازك.",
        icon: "bi-file-earmark-pdf-fill",
        bg: "rgba(220, 38, 38, 0.14)",
        col: "#dc2626",
        badge: "سريع",
        action: "openPdfMerger",
      },
      {
        feat: "studyRoom",
        title: "غرفة الدراسة والتركيز",
        desc: "مؤقت Pomodoro ذكي لحفظ ساعات دراستك والمنافسة على لوحة الشرف.",
        icon: "bi-stopwatch-fill",
        bg: "rgba(139, 92, 246, 0.14)",
        col: "#7c3aed",
        badge: "Pomodoro",
        action: "openStudyRoom",
      },
      {
        feat: "partnerFinder",
        title: "ساحة «دوّر على شريك»",
        desc: "ابحث عن شريك جاد لوظيفة جماعية أو مشروع تخرج بنفس مادتك وفرعك.",
        icon: "bi-people-fill",
        bg: "rgba(20, 184, 166, 0.14)",
        col: "#0d9488",
        badge: "مجتمع",
        action: "openPartnerFinder",
      },
      {
        feat: "groupOrders",
        title: "كروب الشلّة (خصم جماعي)",
        desc: "أنشئ غرفة لرفاقك واطلبوا معاً بخصم يصل حتى 20% لكل شخص.",
        icon: "bi-ticket-perforated-fill",
        bg: "rgba(234, 88, 12, 0.14)",
        col: "#ea580c",
        badge: "توفير",
        action: "openGroupOrdersHub",
      },
      {
        feat: "quickLinks",
        title: "الإسعاف السريع لـ SVU",
        desc: "روابط رسمية مباشرة لـ SVUIS والمودل والامتحانات وحل المشاكل الشائعة.",
        icon: "bi-bandaid-fill",
        bg: "rgba(239, 68, 68, 0.12)",
        col: "#b91c1c",
        badge: "روابط",
        action: "openQuickLinks",
      },
    ];

    const visible = toolsList.filter((t) => isFeat(t.feat));
    sec.classList.toggle("d-none", visible.length === 0);
    if (visible.length === 0) return;

    grid.innerHTML = visible
      .map(
        (t) => `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="svu-tool-card svu-spotlight-card svu-snow-edge" role="button" tabindex="0"
          onclick="window.SVU_TOOLS && window.SVU_TOOLS.${t.action}()"
          onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.SVU_TOOLS&&window.SVU_TOOLS.${t.action}();}">
          <div class="d-flex align-items-center justify-content-between gap-2">
            <span class="svu-tool-icon" style="background:${t.bg};color:${t.col};">
              <i class="bi ${t.icon}"></i>
            </span>
            <span class="badge bg-light text-dark border rounded-pill" style="font-size:0.66rem;">${esc(t.badge)}</span>
          </div>
          <div class="fw-bold small mt-1">${esc(t.title)}</div>
          <div class="text-muted" style="font-size:0.75rem;line-height:1.5;">${esc(t.desc)}</div>
        </div>
      </div>`,
      )
      .join("");

    renderHomeSemesterHub();
  }

  function renderBundlesSection() {
    const sec = document.getElementById("homeBundlesSection");
    const grid = document.getElementById("homeBundlesGrid");
    if (!sec || !grid || typeof SVU_V2_MANAGER === "undefined") return;

    const bundles = (SVU_V2_MANAGER.getContent().bundles || []).filter(
      (b) => b.active !== false,
    );
    const show = isFeat("bundles") && bundles.length > 0;
    sec.classList.toggle("d-none", !show);
    if (!show) return;

    grid.innerHTML = bundles
      .map(
        (b) => `
      <div class="col-md-6 col-lg-4">
        <div class="svu-bundle-card svu-spotlight-card d-flex flex-column justify-content-between gap-2">
          <div>
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="badge bg-success rounded-pill px-3 py-1">توفير ${Number(b.discountPercent || 0)}%</span>
              <span class="fw-bold text-primary">${formatDualPriceHtml(b.bundlePrice || 0)}</span>
            </div>
            <h6 class="fw-bold mb-1">${esc(b.title)}</h6>
            <p class="text-muted small mb-0">${esc(b.desc || "باقة توفيرية متكاملة لطلاب الجامعة الافتراضية.")}</p>
          </div>
          <a href="order-request.html?bundle=${encodeURIComponent(b.id)}" class="btn btn-accent btn-sm fw-bold rounded-3 mt-2">
            <i class="bi bi-bag-check-fill me-1"></i> اطلب هذه الباقة الآن
          </a>
        </div>
      </div>`,
      )
      .join("");
  }

  function renderPortfolioSection() {
    const sec = document.getElementById("homePortfolioSection");
    const grid = document.getElementById("homePortfolioGrid");
    if (!sec || !grid || typeof SVU_V2_MANAGER === "undefined") return;

    const items = (SVU_V2_MANAGER.getPortfolio() || [])
      .filter((x) => x.active !== false)
      .slice(0, 6);
    const show = isFeat("portfolio") && items.length > 0;
    sec.classList.toggle("d-none", !show);
    if (!show) return;

    grid.innerHTML = items
      .map(
        (item, idx) => `
      <div class="col-sm-6 col-lg-4">
        <div class="svu-portfolio-card">
          <img src="${esc(item.image)}" alt="${esc(item.title)}" data-portfolio-idx="${idx}" />
          <div class="p-3">
            <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
              <h6 class="fw-bold small mb-0">${esc(item.title)}</h6>
              ${item.badge ? `<span class="badge bg-warning text-dark" style="font-size:0.68rem;">${esc(item.badge)}</span>` : ""}
            </div>
            ${item.desc ? `<p class="text-muted mb-0" style="font-size:0.76rem;">${esc(item.desc)}</p>` : ""}
          </div>
        </div>
      </div>`,
      )
      .join("");

    grid.querySelectorAll("[data-portfolio-idx]").forEach((imgEl) => {
      imgEl.addEventListener("click", () => {
        const it = items[Number(imgEl.getAttribute("data-portfolio-idx"))];
        if (it) openHomeZoomImage(it.image, it.title);
      });
    });
  }

  function renderReviewsAndPollsSection() {
    const sec = document.getElementById("homeReviewsAndPollsSection");
    const revWrap = document.getElementById("homeReviewsWrap");
    const revGrid = document.getElementById("homeReviewsGrid");
    const pollWrap = document.getElementById("homePollsWrap");
    const pollGrid = document.getElementById("homePollsGrid");
    if (!sec) return;

    // 1. التقييمات المعتمدة
    let showReviews = false;
    if (
      isFeat("autoReviews") &&
      revWrap &&
      revGrid &&
      typeof SVU_DB !== "undefined"
    ) {
      const minStars = Number(SVU_CONFIG.reviewsMinStars || 4);
      const reqApprove = SVU_CONFIG.reviewsRequireAdminApproval !== false;
      const reviews = SVU_DB.getOrders()
        .filter((o) => {
          if (!o.rating || Number(o.rating) < minStars) return false;
          if (!String(o.ratingComment || "").trim()) return false;
          if (reqApprove && !o.reviewApproved) return false;
          return true;
        })
        .slice(0, 6);

      showReviews = reviews.length > 0;
      revWrap.classList.toggle("d-none", !showReviews);
      if (showReviews) {
        revGrid.innerHTML = reviews
          .map((o) => {
            const stars = "★".repeat(
              Math.min(5, Math.max(1, Number(o.rating || 5))),
            );
            const reviewer =
              typeof formatReviewerDisplayName === "function"
                ? formatReviewerDisplayName(o.studentName, o.program)
                : "طالب SVU";
            const srv = SVU_SERVICES[o.service]?.name || "";
            return `
              <div class="col-md-6 col-lg-4">
                <div class="svu-review-card svu-spotlight-card">
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="text-warning fw-bold">${stars}</span>
                    <span class="badge bg-light text-muted border" style="font-size:0.68rem;">${esc(srv)}</span>
                  </div>
                  <p class="small mb-2" style="line-height:1.65;">"${esc(o.ratingComment)}"</p>
                  <div class="text-muted fw-semibold" style="font-size:0.75rem;">
                    <i class="bi bi-person-check-fill text-primary me-1"></i>${esc(reviewer)}
                  </div>
                </div>
              </div>`;
          })
          .join("");
      }
    }

    // 2. التصويتات الأسبوعية الحية
    let showPolls = false;
    if (
      isFeat("livePolls") &&
      pollWrap &&
      pollGrid &&
      typeof SVU_V2_MANAGER !== "undefined"
    ) {
      const polls = (SVU_V2_MANAGER.getCommunity().polls || []).filter(
        (p) => p.active !== false,
      );
      showPolls = polls.length > 0;
      pollWrap.classList.toggle("d-none", !showPolls);

      if (showPolls) {
        const stu = getStudent();
        let guestVid = "";
        try {
          guestVid = localStorage.getItem("svu_guest_vid") || "";
        } catch {}
        const voterKey = stu ? stu.id : guestVid ? "guest_" + guestVid : "";
        pollGrid.innerHTML = polls
          .slice(0, 2)
          .map((p) => {
            const totalVotes = (p.options || []).reduce(
              (acc, op) => acc + Number(op.votes || 0),
              0,
            );
            const hasVoted =
              Array.isArray(p.votedStudentIds) &&
              voterKey &&
              p.votedStudentIds.includes(voterKey);

            const optsHtml = (p.options || [])
              .map((op) => {
                const pct =
                  totalVotes > 0
                    ? Math.round((Number(op.votes || 0) / totalVotes) * 100)
                    : 0;
                return `
                  <button type="button" class="btn btn-light border w-100 text-start mb-2 p-2 rounded-3 position-relative overflow-hidden"
                    ${hasVoted ? "disabled" : `onclick="window.SVU_TOOLS && window.SVU_TOOLS.votePoll('${escJs(p.id)}','${escJs(op.id)}')"`}>
                    <div class="position-absolute top-0 bottom-0 end-0 bg-primary bg-opacity-10" style="width:${hasVoted ? pct : 0}%;transition:width 0.45s ease;"></div>
                    <div class="d-flex justify-content-between align-items-center position-relative small fw-semibold">
                      <span>${esc(op.text)}</span>
                      ${hasVoted ? `<span class="badge bg-primary rounded-pill">${pct}%</span>` : '<i class="bi bi-check2-circle text-muted"></i>'}
                    </div>
                  </button>`;
              })
              .join("");

            return `
              <div class="col-lg-6">
                <div class="svu-poll-card">
                  <div class="fw-bold small mb-2">
                    <i class="bi bi-question-diamond-fill text-warning me-1"></i>${esc(p.question)}
                  </div>
                  ${optsHtml}
                  <div class="text-muted" style="font-size:0.72rem;">
                    إجمالي الأصوات: <strong>${totalVotes}</strong> ${hasVoted ? "• شكراً لمشاركتك!" : "• اضغط لاختيار إجابتك"}
                  </div>
                </div>
              </div>`;
          })
          .join("");
      }
    }

    sec.classList.toggle("d-none", !showReviews && !showPolls);
  }

  function syncHomeFeatureButtons() {
    const showSearch = isFeat("unifiedSearch");
    ["mobileUnifiedSearchBtn", "desktopUnifiedSearchBtn"].forEach((id) => {
      document.getElementById(id)?.classList.toggle("d-none", !showSearch);
    });

    const showThemes = isFeat("customThemes");
    ["mobileThemePaletteBtn", "desktopThemePaletteBtn"].forEach((id) => {
      document.getElementById(id)?.classList.toggle("d-none", !showThemes);
    });

    const showQuiz = isFeat("serviceQuiz");
    ["mobileQuizBtn", "desktopQuizBtn"].forEach((id) => {
      document.getElementById(id)?.classList.toggle("d-none", !showQuiz);
    });

    const showBot = isFeat("smartBot");
    document
      .getElementById("svuSmartBotFab")
      ?.classList.toggle("d-none", !showBot);
  }

  function renderHomeV2Sections() {
    renderNewsTicker();
    renderBusyBanner();
    renderPulseAndCapacity();
    renderToolsHub();
    renderBundlesSection();
    renderPortfolioSection();
    renderReviewsAndPollsSection();
    syncHomeFeatureButtons();
    if (window.SVU_EFFECTS?.initScrollReveal) {
      window.SVU_EFFECTS.initScrollReveal();
    }
  }
  /* === نهاية الجزء 1 من 4 لملف svu-tools.js === */
  /* =========================================================
2. الأداة 1: حاسبة العلامة النهائية والنجاح (SVU)
        المعادلة المعتمدة: (الوظيفة * 0.25) + (الامتحان * 0.75) = العلامة النهائية
     ========================================================= */
  function openPassCalculator() {
    const bodyHtml = `
      <div class="mb-3">
        <ul class="nav nav-pills nav-fill gap-2 p-1 bg-light rounded-3 border" role="tablist">
          <li class="nav-item">
            <button class="nav-link active fw-bold small" data-bs-toggle="pill" data-bs-target="#calcTabFinal" type="button">
              <i class="bi bi-award-fill me-1"></i> احسب علامتك النهائية
            </button>
          </li>
          <li class="nav-item">
            <button class="nav-link fw-bold small" data-bs-toggle="pill" data-bs-target="#calcTabNeeded" type="button">
              <i class="bi bi-bullseye me-1"></i> كم أحتاج بالامتحان للنجاح؟
            </button>
          </li>
        </ul>
      </div>

      <div class="alert alert-light border small py-2 px-3 mb-3 text-center">
        المعادلة الرسمية في SVU:
        <strong class="text-primary" dir="ltr">(الوظيفة × 0.25) + (الامتحان × 0.75) = العلامة النهائية</strong>
      </div>

      <div class="mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2 small">
        <span class="fw-semibold text-muted">علامة النجاح المطلوبة:</span>
        <div class="btn-group btn-group-sm" role="group">
          <input type="radio" class="btn-check" name="svuPassThreshold" id="passTh60" value="60" checked />
          <label class="btn btn-outline-primary fw-bold" for="passTh60">60% (إجازات ومعاهد)</label>
          <input type="radio" class="btn-check" name="svuPassThreshold" id="passTh70" value="70" />
          <label class="btn btn-outline-primary fw-bold" for="passTh70">70% (ماجستير)</label>
        </div>
      </div>

      <div class="tab-content">
        <!-- وضع 1: حساب العلامة النهائية مع الاحتفال بالترفيع -->
        <div class="tab-pane fade show active" id="calcTabFinal">
          <div class="row g-3 mb-3">
            <div class="col-sm-6">
              <label for="calcAssignInput" class="form-label small fw-bold">علامة الوظيفة (من 100)</label>
              <input type="number" id="calcAssignInput" class="form-control form-control-lg fw-bold text-primary" min="0" max="100" step="0.5" placeholder="مثال: 85" />
            </div>
            <div class="col-sm-6">
              <label for="calcExamInput" class="form-label small fw-bold">علامة الامتحان النهائي (من 100)</label>
              <input type="number" id="calcExamInput" class="form-control form-control-lg fw-bold text-success" min="0" max="100" step="0.5" placeholder="مثال: 68" />
            </div>
          </div>
          <div class="d-grid mb-3">
            <button type="button" id="btnRunFinalGradeCalc" class="btn btn-accent btn-lg fw-bold rounded-3">
              <i class="bi bi-calculator-fill me-1"></i> احسب النتيجة الآن
            </button>
          </div>
          <div id="calcFinalResultBox"></div>
        </div>

        <!-- وضع 2: كم أحتاج بالامتحان للنجاح أو لهدف محدد -->
        <div class="tab-pane fade" id="calcTabNeeded">
          <div class="row g-3 mb-3">
            <div class="col-sm-6">
              <label for="calcNeedAssignInput" class="form-label small fw-bold">علامة وظيفتك الحالية (من 100)</label>
              <input type="number" id="calcNeedAssignInput" class="form-control form-control-lg fw-bold text-primary" min="0" max="100" step="0.5" placeholder="مثال: 90" />
            </div>
            <div class="col-sm-6">
              <label for="calcNeedTargetInput" class="form-label small fw-bold">المجموع النهائي المطلوب (افتراضي: النجاح)</label>
              <input type="number" id="calcNeedTargetInput" class="form-control form-control-lg fw-bold text-warning" min="50" max="100" step="1" value="60" />
            </div>
          </div>
          <div class="d-grid mb-3">
            <button type="button" id="btnRunNeedExamCalc" class="btn btn-primary btn-lg fw-bold rounded-3">
              <i class="bi bi-bullseye me-1"></i> احسب العلامة المطلوبة بالامتحان
            </button>
          </div>
          <div id="calcNeededResultBox"></div>
        </div>
      </div>`;

    openToolModal(
      '<i class="bi bi-calculator-fill text-warning me-2"></i> حاسبة العلامة النهائية والنجاح (SVU)',
      bodyHtml,
    );

    const getPassMark = () =>
      Number(
        document.querySelector('input[name="svuPassThreshold"]:checked')
          ?.value || 60,
      );

    document.querySelectorAll('input[name="svuPassThreshold"]').forEach((r) => {
      r.addEventListener("change", () => {
        const targetEl = document.getElementById("calcNeedTargetInput");
        if (targetEl && (targetEl.value === "60" || targetEl.value === "70")) {
          targetEl.value = String(getPassMark());
        }
      });
    });

    document
      .getElementById("btnRunFinalGradeCalc")
      ?.addEventListener("click", () => {
        const a = Number(document.getElementById("calcAssignInput")?.value);
        const e = Number(document.getElementById("calcExamInput")?.value);
        const box = document.getElementById("calcFinalResultBox");
        if (!box) return;

        if (
          document.getElementById("calcAssignInput")?.value === "" ||
          document.getElementById("calcExamInput")?.value === "" ||
          isNaN(a) ||
          isNaN(e) ||
          a < 0 ||
          a > 100 ||
          e < 0 ||
          e > 100
        ) {
          box.innerHTML =
            '<div class="alert alert-warning small rounded-3">يرجى إدخال علامتي الوظيفة والامتحان بين 0 و 100.</div>';
          return;
        }

        const passMark = getPassMark();
        const assignPart = a * 0.25;
        const examPart = e * 0.75;
        const finalExact = assignPart + examPart;
        const finalRounded = Math.round(finalExact * 100) / 100;
        const passed = finalRounded >= passMark;

        let gradeTag = "راسب";
        if (passed) {
          if (finalRounded >= 90) gradeTag = "امتياز مرتفع (A+)";
          else if (finalRounded >= 80) gradeTag = "امتياز (A)";
          else if (finalRounded >= 70) gradeTag = "جيد جداً (B)";
          else gradeTag = "جيد / ناجح (C)";
        }

        if (passed) {
          box.innerHTML = `
            <div class="svu-pass-celebrate text-center">
              <div class="fs-2 mb-1">🎉🎓✨</div>
              <h5 class="fw-bold text-success mb-1">مبروك! هي المادة ترفّعت بنجاح!</h5>
              <div class="display-5 fw-bold text-primary my-2">${finalRounded} / 100</div>
              <span class="badge bg-success rounded-pill px-3 py-2 mb-3">${esc(gradeTag)}</span>
              <div class="row g-2 small text-muted">
                <div class="col-6"><div class="p-2 bg-white rounded-3 border">حصة الوظيفة (25%): <strong class="text-primary">${assignPart.toFixed(2)}</strong></div></div>
                <div class="col-6"><div class="p-2 bg-white rounded-3 border">حصة الامتحان (75%): <strong class="text-success">${examPart.toFixed(2)}</strong></div></div>
              </div>
            </div>`;
          if (typeof svuVibrate === "function") svuVibrate([35, 25, 55]);
          if (typeof playNotificationSound === "function") {
            playNotificationSound("success");
          }
          if (window.SVU_EFFECTS?.launchConfetti) {
            window.SVU_EFFECTS.launchConfetti({ count: 85 });
          }
        } else {
          const neededInExam =
            Math.ceil(((passMark - assignPart) / 0.75) * 10) / 10;
          const missing = (passMark - finalRounded).toFixed(2);
          box.innerHTML = `
            <div class="alert alert-danger rounded-4 border-0 text-center p-3">
              <div class="fw-bold fs-5 mb-1">العلامة النهائية: ${finalRounded} / 100</div>
              <div class="small mb-2">للأسف ناقصك <strong>${missing}</strong> علامة للوصول لحد النجاح (${passMark}%).</div>
              <div class="small bg-white text-dark rounded-3 p-2 border">
                حصة الوظيفة: <strong>${assignPart.toFixed(2)}</strong> • حصة الامتحان: <strong>${examPart.toFixed(2)}</strong>
                ${neededInExam <= 100 ? `<br>بوظيفتك الحالية كنت تحتاج <strong>${Math.max(0, neededInExam)}</strong> بالامتحان للترفيع.` : ""}
              </div>
              <a href="order-request.html" class="btn btn-outline-danger btn-sm fw-bold mt-3 rounded-3">
                اضمن علامة وظيفة عالية بالمرة القادمة مع فريق A+
              </a>
            </div>`;
          if (typeof playNotificationSound === "function") {
            playNotificationSound("error");
          }
        }
      });

    document
      .getElementById("btnRunNeedExamCalc")
      ?.addEventListener("click", () => {
        const aRaw = document.getElementById("calcNeedAssignInput")?.value;
        const target = Number(
          document.getElementById("calcNeedTargetInput")?.value ||
            getPassMark(),
        );
        const box = document.getElementById("calcNeededResultBox");
        if (!box) return;

        const a = Number(aRaw);
        if (aRaw === "" || isNaN(a) || a < 0 || a > 100) {
          box.innerHTML =
            '<div class="alert alert-warning small rounded-3">أدخل علامة وظيفتك بين 0 و 100.</div>';
          return;
        }

        const res =
          typeof calculatePassNeededGrade === "function"
            ? calculatePassNeededGrade(a, target)
            : {
                assignmentContribution: Math.round(a * 0.25 * 100) / 100,
                neededExam: Math.max(
                  0,
                  Math.ceil(((target - a * 0.25) / 0.75) * 10) / 10,
                ),
                isPossible: (target - a * 0.25) / 0.75 <= 100,
              };

        if (!res.isPossible) {
          box.innerHTML = `
            <div class="alert alert-danger rounded-4 text-center small">
              علامة الوظيفة (${a}) تعطي <strong>${res.assignmentContribution}</strong> نقطة، وبالتالي لا يمكن الوصول لمجموع ${target}% حتى مع علامة 100 بالامتحان.
            </div>`;
        } else {
          box.innerHTML = `
            <div class="p-3 bg-light border border-primary border-opacity-25 rounded-4 text-center">
              <div class="small text-muted mb-1">حصة وظيفتك المضمونة (25%): <strong class="text-primary">${res.assignmentContribution}</strong></div>
              <div class="fw-bold fs-5 text-primary mb-1">
                تحتاج بالامتحان النهائي إلى: <span class="text-success fs-3">${res.neededExam}</span> / 100
              </div>
              <div class="small text-muted">لتحقيق مجموع نهائي قدره <strong>${target}%</strong> بنجاح.</div>
            </div>`;
          if (typeof playNotificationSound === "function") {
            playNotificationSound("status");
          }
        }
      });
  }

  /* =========================================================
3. الأداة 2: رادار المفاضلة والرسوم التفاعلي (مربوط بقواعد لوحة التحكم)
     ========================================================= */
  function openMofadalaRadar() {
    const isOpenNow = Boolean(SVU_CONFIG.mofadalaActiveNow);
    const bannerHtml = isOpenNow
      ? `<div class="alert alert-success border-0 rounded-4 small mb-3">
          <i class="bi bi-broadcast text-success me-1"></i>
          <strong>التسجيل على المفاضلة مفتوح حالياً!</strong>
          <div class="mt-1">${esc(SVU_CONFIG.mofadalaOpenNote || "يمكنك فحص أهليتك التقديرية والتقديم معنا مباشرة.")}</div>
        </div>`
      : `<div class="alert alert-warning border-0 rounded-4 small mb-3">
          <i class="bi bi-info-circle-fill me-1"></i>
          <strong>تنبيه:</strong> ${esc(SVU_CONFIG.mofadalaClosedMessage || "المفاضلة غير مفتوحة حالياً — النتائج أدناه استرشادية بناءً على آخر مفاضلة معتمدة.")}
        </div>`;

    const bodyHtml = `
      ${bannerHtml}
      <div class="row g-2 align-items-end p-3 bg-light rounded-4 border mb-3">
        <div class="col-md-5">
          <label for="radarCertSelect" class="form-label small fw-bold mb-1">نوع شهادتك</label>
          <select id="radarCertSelect" class="form-select">
            <option value="علمي">بكالوريا علمي</option>
            <option value="أدبي">بكالوريا أدبي</option>
            <option value="مهني معلوماتية">ثانوية مهنية / معلوماتية</option>
            <option value="تجاري">ثانوية تجارية</option>
            <option value="معهد تقاني">خريج معهد تقاني</option>
            <option value="إجازة جامعية">إجازة جامعية (لدبلوم التأهيل/الماجستير)</option>
          </select>
        </div>
        <div class="col-md-4">
          <label for="radarAvgInput" class="form-label small fw-bold mb-1">معدلك المئوي (%)</label>
          <input type="number" id="radarAvgInput" class="form-control fw-bold text-primary" min="40" max="100" step="0.1" placeholder="مثال: 65.5" />
        </div>
        <div class="col-md-3 d-grid">
          <button type="button" id="btnRunMofadalaRadar" class="btn btn-accent fw-bold rounded-3">
            <i class="bi bi-radar me-1"></i> افحص الآن
          </button>
        </div>
      </div>
      <div id="radarResultsWrap">
        <div class="text-center text-muted small py-3">اختر شهادتك وأدخل معدلك المئوي ثم اضغط «افحص الآن».</div>
      </div>`;

    openToolModal(
      '<i class="bi bi-radar text-warning me-2"></i> رادار المفاضلة والرسوم التفاعلي (SVU)',
      bodyHtml,
    );

    const runCheck = () => {
      const cert = document.getElementById("radarCertSelect")?.value || "علمي";
      const avgRaw = document.getElementById("radarAvgInput")?.value;
      const avg = Number(avgRaw);
      const wrap = document.getElementById("radarResultsWrap");
      if (!wrap) return;

      if (avgRaw === "" || isNaN(avg) || avg < 40 || avg > 100) {
        wrap.innerHTML =
          '<div class="alert alert-warning small rounded-3">يرجى إدخال معدل صحيح بين 40% و 100%.</div>';
        return;
      }

      const rules =
        typeof SVU_V2_MANAGER !== "undefined"
          ? SVU_V2_MANAGER.getContent().mofadalaRules || []
          : [];
      if (rules.length === 0) {
        wrap.innerHTML =
          '<div class="alert alert-light border small text-center">لم تتم إضافة قواعد مفاضلة بعد من لوحة التحكم.</div>';
        return;
      }

      const evaluated = rules.map((r) => {
        const certs = Array.isArray(r.certTypes) ? r.certTypes : [];
        const certOk = certs.includes(cert);
        const minAvg = Number(r.minAvg || 50);
        let status = "ineligible";
        let reason = "";
        if (!certOk) {
          reason = `يتطلب إحدى الشهادات: ${certs.join("، ")}`;
        } else if (avg >= minAvg) {
          status = "eligible";
          reason = `معدلك (${avg}%) يحقق الحد الأدنى (${minAvg}%)`;
        } else if (avg >= minAvg - 3) {
          status = "borderline";
          reason = `قريب جداً من الحد الأدنى (${minAvg}%) — يُنصح بمراجعة تفاصيل المفاضلة الرسمية`;
        } else {
          reason = `الحد الأدنى التقديري المطلوب هو ${minAvg}%`;
        }
        return { rule: r, status, reason };
      });

      const orderWeight = { eligible: 1, borderline: 2, ineligible: 3 };
      evaluated.sort((a, b) => orderWeight[a.status] - orderWeight[b.status]);

      wrap.innerHTML =
        evaluated
          .map(({ rule, status, reason }) => {
            const pName =
              SVU_PROGRAMS[rule.programKey]?.name || rule.programKey;
            const badge =
              status === "eligible"
                ? '<span class="badge bg-success rounded-pill px-3">مؤهل مبدئياً ✓</span>'
                : status === "borderline"
                  ? '<span class="badge bg-warning text-dark rounded-pill px-3">على الحافة — راجع الشروط</span>'
                  : '<span class="badge bg-secondary rounded-pill px-3">غير مطابق</span>';

            return `
              <div class="p-3 border rounded-4 mb-2 ${status === "eligible" ? "border-success bg-success bg-opacity-10" : "bg-light"}">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                  <div class="fw-bold">${esc(pName)}</div>
                  ${badge}
                </div>
                <div class="small text-muted mb-2">${esc(reason)}</div>
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 small">
                  <span>الرسوم الفصلية التقديرية: <strong class="text-primary">${formatDualPriceHtml(rule.estSemesterSyp || 0)}</strong></span>
                  ${
                    status !== "ineligible"
                      ? `<a href="order-request.html?service=registration&program=${encodeURIComponent(rule.programKey)}" class="btn btn-sm btn-primary rounded-3 fw-semibold">اطلب مساعدة بالتسجيل</a>`
                      : ""
                  }
                </div>
                ${rule.note ? `<div class="text-muted mt-1" style="font-size:0.74rem;"><i class="bi bi-info-circle me-1"></i>${esc(rule.note)}</div>` : ""}
              </div>`;
          })
          .join("") +
        '<div class="text-muted text-center mt-2" style="font-size:0.74rem;">* التقدير استرشادي بناءً على البيانات المدخلة من إدارة المنصة، والقبول النهائي يخضع لإعلان الجامعة الافتراضية الرسمي.</div>';
    };

    document
      .getElementById("btnRunMofadalaRadar")
      ?.addEventListener("click", runCheck);
  }

  /* =========================================================
3.5 نافذة «موادي هالفصل» (My Semester Hub) + التبديل السريع
     ========================================================= */
  function toggleEnrolledCourseQuick(rawCode) {
    const stu = getStudent();
    if (!stu) return;
    const code = normCode(rawCode);
    if (!code) return;

    const set = new Set(loadEnrolledCourses(false));
    const existed = set.has(code);
    if (existed) set.delete(code);
    else set.add(code);

    saveEnrolledCourses(Array.from(set), false);
    if (typeof svuVibrate === "function") svuVibrate(15);
    renderHomeSemesterHub();

    if (typeof showToast === "function") {
      showToast(
        existed
          ? `تمت إزالة ${code} من قائمة «موادي هالفصل».`
          : `تمت إضافة ${code} إلى قائمة «موادي هالفصل»!`,
        existed ? "info" : "success",
      );
    }
  }

  function openMySemesterHub() {
    const stu = getStudent();
    if (!stu) {
      openToolModal(
        '<i class="bi bi-journal-bookmark-fill text-warning me-2"></i> موادي هالفصل',
        `<div class="text-center py-4 px-2">
          <div class="mx-auto mb-3 rounded-4 d-flex align-items-center justify-content-center" style="width:68px;height:68px;background:rgba(2,132,199,0.14);">
            <i class="bi bi-person-lock fs-1 text-primary"></i>
          </div>
          <h6 class="fw-bold mb-2">سجّل دخولك لتخصيص «موادي هالفصل»</h6>
          <p class="text-muted small mb-4">
            اختر المواد التي نزّلتها هذا الفصل لتظهر لك ببطاقات تفاعلية سريعة بالصفحة الرئيسية وتُحفظ تلقائياً في حسابك.
          </p>
          <div class="d-grid d-sm-flex justify-content-center gap-2">
            <a href="auth.html?redirect=index.html" class="btn btn-accent fw-bold px-4 rounded-3">
              <i class="bi bi-box-arrow-in-left me-1"></i> تسجيل الدخول
            </a>
            <a href="auth.html?tab=register&redirect=index.html" class="btn btn-outline-primary fw-semibold px-4 rounded-3">
              <i class="bi bi-person-plus-fill me-1"></i> إنشاء حساب جديد
            </a>
          </div>
        </div>`,
        "modal-md",
      );
      return;
    }

    const progKey =
      (stu.program && SVU_PROGRAMS[stu.program] && stu.program) ||
      Object.keys(SVU_PROGRAMS || {})[0] ||
      "tic";
    const progName = SVU_PROGRAMS[progKey]?.name || progKey;

    const bodyHtml = `
      <div class="p-3 bg-light rounded-4 border mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div class="small text-muted fw-semibold">الفرع الدراسي: <strong class="text-primary">${esc(progName)}</strong></div>
          <div class="text-muted" style="font-size:0.74rem;">اختر المواد التي تدرسها هذا الفصل من خطتك أو أضف رمز مادة يدوياً.</div>
        </div>
        <button type="button" id="semOpenTreeBtn" class="btn btn-outline-primary btn-sm fw-bold rounded-3">
          <i class="bi bi-diagram-3-fill me-1"></i> عرض شجرة الخطة
        </button>
      </div>

      <div class="mb-3">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h6 class="fw-bold small text-primary mb-0">
            <i class="bi bi-bookmark-check-fill text-warning me-1"></i> موادي المختارة هذا الفصل (<span id="semModalCount">0</span>)
          </h6>
          <button type="button" id="semClearAllBtn" class="btn btn-link btn-sm text-danger text-decoration-none p-0 small">مسح الكل</button>
        </div>
        <div id="semSelectedCardsWrap" class="svu-sem-courses-grid"></div>
      </div>

      <hr class="my-3" />

      <form id="semManualAddForm" class="input-group input-group-sm mb-3">
        <input type="text" id="semManualCodeInput" class="form-control text-uppercase fw-bold" dir="ltr" placeholder="إضافة رمز مادة يدوياً (مثال: IPG203)..." />
        <button type="submit" class="btn btn-primary fw-bold px-3">
          <i class="bi bi-plus-lg me-1"></i> إضافة
        </button>
      </form>

      <div class="mb-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span class="fw-bold small text-muted">اختر من مواد خطة فرعك:</span>
        <input type="text" id="semPickerSearch" class="form-control form-control-sm" style="max-width:220px;" placeholder="بحث بالرمز أو الاسم..." />
      </div>
      <div id="semPlanPickerWrap" class="row g-2" style="max-height:280px;overflow-y:auto;"></div>`;

    openToolModal(
      '<i class="bi bi-journal-bookmark-fill text-warning me-2"></i> إدارة «موادي هالفصل»',
      bodyHtml,
      "modal-lg",
    );

    const renderSemModal = () => {
      const planCourses = getProgramPlanCourses(progKey);
      const completedSet = new Set(loadCompletedCourses(progKey, false));
      const enrolledList = loadEnrolledCourses(false);
      const enrolledSet = new Set(enrolledList);

      const cntEl = document.getElementById("semModalCount");
      if (cntEl) cntEl.textContent = String(enrolledList.length);

      const selWrap = document.getElementById("semSelectedCardsWrap");
      if (selWrap) {
        if (enrolledList.length === 0) {
          selWrap.innerHTML =
            '<div class="p-3 bg-light border rounded-3 text-center text-muted small" style="grid-column:1/-1;">لم تضف أي مادة لهذا الفصل بعد — اختر موادك من القائمة أدناه.</div>';
        } else {
          const resolved = enrolledList.map((code) => {
            const match = planCourses.find((c) => normCode(c.code) === code);
            return match || { code, name: code, level: 0 };
          });
          selWrap.innerHTML = resolved
            .map((c) => buildSemesterCourseCardHtml(c, { showRemove: false }))
            .join("");
        }
      }

      const pickWrap = document.getElementById("semPlanPickerWrap");
      if (!pickWrap) return;

      const q = (document.getElementById("semPickerSearch")?.value || "")
        .trim()
        .toLowerCase();

      const filtered = planCourses.filter((c) => {
        if (!q) return true;
        return `${c.code} ${c.name}`.toLowerCase().includes(q);
      });

      if (filtered.length === 0) {
        pickWrap.innerHTML =
          '<div class="col-12 text-center text-muted small py-3">لا توجد مواد مطابقة في خطة الفرع — يمكنك إضافة الرمز يدوياً بالأعلى.</div>';
        return;
      }

      pickWrap.innerHTML = filtered
        .map((c) => {
          const code = normCode(c.code);
          const isEnr = enrolledSet.has(code);
          const isDone = completedSet.has(code);
          return `
            <div class="col-sm-6 col-md-4">
              <button type="button" class="btn w-100 text-start p-2 px-3 rounded-3 border d-flex align-items-center justify-content-between gap-2 ${
                isEnr
                  ? "border-primary bg-primary bg-opacity-10 fw-bold"
                  : isDone
                    ? "bg-success bg-opacity-10 border-success border-opacity-25 opacity-75"
                    : "bg-light"
              }" data-sem-toggle="${esc(code)}">
                <div class="text-truncate">
                  <div class="d-flex align-items-center gap-1">
                    <span class="badge ${isEnr ? "bg-primary" : isDone ? "bg-success" : "bg-secondary"}" dir="ltr">${esc(code)}</span>
                    ${isDone ? '<span class="badge bg-success bg-opacity-25 text-success" style="font-size:0.62rem;">منجزة</span>' : ""}
                  </div>
                  <div class="small text-truncate mt-1">${esc(c.name)}</div>
                </div>
                <i class="bi ${isEnr ? "bi-bookmark-check-fill text-primary fs-5" : "bi-plus-circle text-muted"}"></i>
              </button>
            </div>`;
        })
        .join("");

      pickWrap.querySelectorAll("[data-sem-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const code = btn.getAttribute("data-sem-toggle");
          const next = new Set(loadEnrolledCourses(false));
          if (next.has(code)) next.delete(code);
          else next.add(code);
          saveEnrolledCourses(Array.from(next), false);
          if (typeof svuVibrate === "function") svuVibrate(14);
          renderSemModal();
          renderHomeSemesterHub();
        });
      });
    };

    document
      .getElementById("semPickerSearch")
      ?.addEventListener("input", renderSemModal);

    document
      .getElementById("semManualAddForm")
      ?.addEventListener("submit", (e) => {
        e.preventDefault();
        const inp = document.getElementById("semManualCodeInput");
        const code = normCode(inp?.value);
        if (!code) return;
        const next = new Set(loadEnrolledCourses(false));
        next.add(code);
        saveEnrolledCourses(Array.from(next), false);
        if (inp) inp.value = "";
        if (typeof svuVibrate === "function") svuVibrate(16);
        renderSemModal();
        renderHomeSemesterHub();
      });

    document.getElementById("semClearAllBtn")?.addEventListener("click", () => {
      saveEnrolledCourses([], true);
      renderSemModal();
      renderHomeSemesterHub();
    });

    document
      .getElementById("semOpenTreeBtn")
      ?.addEventListener("click", openStudyPlanMap);

    renderSemModal();
  }

  /* =========================================================
4. الأداة 3: شجرة المسار التفاعلية للخطة الدراسية (Interactive Skill Tree)
        (خطوط ربط SVG + إضاءة المتطلبات والمواد المفتوحة + المجموعات الاختيارية + مزامنة لحظية)
     ========================================================= */
  function getPlanStorageKey(progKey) {
    const stu = getStudent();
    return "svu_completed_courses_" + (stu ? stu.id : "guest") + "_" + progKey;
  }

  function getPlanGroupStorageKey(progKey) {
    const stu = getStudent();
    return "svu_elective_group_" + (stu ? stu.id : "guest") + "_" + progKey;
  }

  function setPlanSyncBadge(state, text) {
    const el = document.getElementById("toolPlanSyncBadge");
    if (!el) return;
    if (state === "saving") {
      el.className = "badge bg-warning text-dark rounded-pill";
      el.innerHTML =
        '<span class="spinner-border spinner-border-sm me-1" style="width:0.65rem;height:0.65rem;"></span>' +
        esc(text || "جاري المزامنة...");
    } else if (state === "error") {
      el.className = "badge bg-danger rounded-pill";
      el.innerHTML =
        '<i class="bi bi-cloud-slash-fill me-1"></i>' +
        esc(text || "حفظ محلي فقط — تحقق من الاتصال");
    } else {
      el.className =
        "badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill";
      el.innerHTML =
        '<i class="bi bi-cloud-check-fill me-1"></i>' +
        esc(text || "مزامَن مع حسابك ✓");
    }
  }

  function loadCompletedCourses(progKey, forceFromCloud) {
    const stu = getStudent();
    const isDirty =
      !forceFromCloud &&
      Array.isArray(_planWorkingSet[progKey]) &&
      (Date.now() < (_planDirtyUntil[progKey] || 0) ||
        _planInFlight[progKey] ||
        Boolean(_planDebounceTimers[progKey]));

    if (isDirty) {
      return _planWorkingSet[progKey].slice();
    }

    if (
      stu &&
      stu.completedCourses &&
      Array.isArray(stu.completedCourses[progKey])
    ) {
      const fromCloud = sanitizeCodesList(stu.completedCourses[progKey]);
      _planWorkingSet[progKey] = fromCloud.slice();
      try {
        localStorage.setItem(
          getPlanStorageKey(progKey),
          JSON.stringify(fromCloud),
        );
      } catch {}
      return fromCloud;
    }

    try {
      const raw = localStorage.getItem(getPlanStorageKey(progKey));
      const parsed = raw ? JSON.parse(raw) : [];
      const fromLocal = sanitizeCodesList(parsed);
      _planWorkingSet[progKey] = fromLocal.slice();
      return fromLocal;
    } catch {
      _planWorkingSet[progKey] = [];
      return [];
    }
  }

  async function flushPlanCloudSave(progKey) {
    const stu = getStudent();
    if (
      !stu ||
      typeof SVU_AUTH === "undefined" ||
      typeof SVU_AUTH.updateStudentCompletedCourses !== "function"
    ) {
      return;
    }

    if (_planInFlight[progKey]) {
      _planNeedsResave[progKey] = true;
      return;
    }

    _planInFlight[progKey] = true;
    _planNeedsResave[progKey] = false;
    const payload = sanitizeCodesList(_planWorkingSet[progKey] || []);
    setPlanSyncBadge("saving", "جاري الحفظ السحابي...");

    try {
      const res = await SVU_AUTH.updateStudentCompletedCourses(
        stu.id,
        progKey,
        payload,
      );
      if (res === false || (res && res.ok === false)) {
        setPlanSyncBadge("error", "تعذّر الحفظ السحابي");
      } else {
        _planDirtyUntil[progKey] = Date.now() + 900;
        setPlanSyncBadge("synced", "تمت المزامنة السحابية ✓");
      }
    } catch (err) {
      console.error("Study plan cloud sync failed:", err);
      setPlanSyncBadge("error", "تعذّر الحفظ السحابي");
    } finally {
      _planInFlight[progKey] = false;
      if (_planNeedsResave[progKey]) {
        _planNeedsResave[progKey] = false;
        flushPlanCloudSave(progKey);
      }
    }
  }

  function saveCompletedCourses(progKey, codesArr, immediate) {
    const clean = sanitizeCodesList(codesArr);
    _planWorkingSet[progKey] = clean.slice();
    _planDirtyUntil[progKey] = Date.now() + 2500;

    try {
      localStorage.setItem(getPlanStorageKey(progKey), JSON.stringify(clean));
    } catch {}

    const stu = getStudent();
    if (stu) {
      if (!stu.completedCourses || typeof stu.completedCourses !== "object") {
        stu.completedCourses = {};
      }
      stu.completedCourses[progKey] = clean.slice();
    }

    setPlanSyncBadge("saving", "جاري الحفظ...");

    if (_planDebounceTimers[progKey]) {
      clearTimeout(_planDebounceTimers[progKey]);
      _planDebounceTimers[progKey] = null;
    }

    if (immediate) {
      flushPlanCloudSave(progKey);
    } else {
      _planDebounceTimers[progKey] = setTimeout(() => {
        _planDebounceTimers[progKey] = null;
        flushPlanCloudSave(progKey);
      }, 320);
    }
  }

  function loadSelectedElectiveGroup(progKey, forceFromCloud) {
    const stu = getStudent();
    const isDirty =
      !forceFromCloud &&
      typeof _planGroupWorking[progKey] === "string" &&
      (Date.now() < (_planGroupDirtyUntil[progKey] || 0) ||
        _planGroupInFlight[progKey]);

    if (isDirty) {
      return _planGroupWorking[progKey];
    }

    if (
      stu &&
      stu.electiveGroups &&
      typeof stu.electiveGroups === "object" &&
      typeof stu.electiveGroups[progKey] === "string"
    ) {
      const fromCloud = stu.electiveGroups[progKey].trim();
      _planGroupWorking[progKey] = fromCloud;
      try {
        localStorage.setItem(getPlanGroupStorageKey(progKey), fromCloud);
      } catch {}
      return fromCloud;
    }

    try {
      const localVal = String(
        localStorage.getItem(getPlanGroupStorageKey(progKey)) || "",
      ).trim();
      _planGroupWorking[progKey] = localVal;
      return localVal;
    } catch {
      _planGroupWorking[progKey] = "";
      return "";
    }
  }

  async function flushPlanGroupCloudSave(progKey) {
    const stu = getStudent();
    if (
      !stu ||
      typeof SVU_AUTH === "undefined" ||
      typeof SVU_AUTH.updateStudentElectiveGroup !== "function"
    ) {
      return;
    }

    if (_planGroupInFlight[progKey]) {
      _planGroupNeedsResave[progKey] = true;
      return;
    }

    _planGroupInFlight[progKey] = true;
    _planGroupNeedsResave[progKey] = false;
    const val = String(_planGroupWorking[progKey] || "").trim();
    setPlanSyncBadge("saving", "جاري حفظ المجموعة...");

    try {
      const res = await SVU_AUTH.updateStudentElectiveGroup(
        stu.id,
        progKey,
        val,
      );
      if (res === false || (res && res.ok === false)) {
        setPlanSyncBadge("error", "تعذّر حفظ المجموعة سحابياً");
      } else {
        _planGroupDirtyUntil[progKey] = Date.now() + 900;
        setPlanSyncBadge("synced", "تم حفظ المجموعة سحابياً ✓");
      }
    } catch (err) {
      console.error("Elective group cloud sync failed:", err);
      setPlanSyncBadge("error", "تعذّر حفظ المجموعة سحابياً");
    } finally {
      _planGroupInFlight[progKey] = false;
      if (_planGroupNeedsResave[progKey]) {
        _planGroupNeedsResave[progKey] = false;
        flushPlanGroupCloudSave(progKey);
      }
    }
  }

  function saveSelectedElectiveGroup(progKey, groupName) {
    const clean = String(groupName || "").trim();
    _planGroupWorking[progKey] = clean;
    _planGroupDirtyUntil[progKey] = Date.now() + 2500;

    try {
      localStorage.setItem(getPlanGroupStorageKey(progKey), clean);
    } catch {}

    const stu = getStudent();
    if (stu) {
      if (!stu.electiveGroups || typeof stu.electiveGroups !== "object") {
        stu.electiveGroups = {};
      }
      stu.electiveGroups[progKey] = clean;
    }

    flushPlanGroupCloudSave(progKey);
  }

  function openStudyPlanMap() {
    const stu = getStudent();
    if (!stu) {
      openToolModal(
        '<i class="bi bi-diagram-3-fill text-warning me-2"></i> شجرة الخطة الدراسية التفاعلية',
        `<div class="text-center py-4 px-2">
          <div class="mx-auto mb-3 rounded-4 d-flex align-items-center justify-content-center" style="width:68px;height:68px;background:rgba(99,102,241,0.12);">
            <i class="bi bi-person-lock fs-1 text-primary"></i>
          </div>
          <h6 class="fw-bold mb-2">هذه الأداة مخصّصة للطلاب المسجّلين فقط</h6>
          <p class="text-muted small mb-4">
            سجّل دخولك بحسابك الطلابي لتظهر لك شجرة مواد فرعك الدراسي تلقائياً ويُحفظ تقدّمك نحو التخرج.
          </p>
          <div class="d-grid d-sm-flex justify-content-center gap-2">
            <a href="auth.html?redirect=index.html" class="btn btn-accent fw-bold px-4 rounded-3">
              <i class="bi bi-box-arrow-in-left me-1"></i> تسجيل الدخول
            </a>
            <a href="auth.html?tab=register&redirect=index.html" class="btn btn-outline-primary fw-semibold px-4 rounded-3">
              <i class="bi bi-person-plus-fill me-1"></i> إنشاء حساب جديد
            </a>
          </div>
        </div>`,
        "modal-md",
      );
      return;
    }

    const progEntries = Object.entries(SVU_PROGRAMS || {});
    const lockedProg =
      (stu.program && SVU_PROGRAMS[stu.program] && stu.program) ||
      (progEntries[0] ? progEntries[0][0] : "tic");
    const lockedProgName = SVU_PROGRAMS[lockedProg]?.name || lockedProg;

    // رفع أي تقدم محلي غير مرفوع للسحابة تلقائياً
    const hasCloudPlan = Boolean(
      stu.completedCourses && Array.isArray(stu.completedCourses[lockedProg]),
    );
    const initialCodes = loadCompletedCourses(lockedProg, true);
    if (!hasCloudPlan && initialCodes.length > 0) {
      saveCompletedCourses(lockedProg, initialCodes, true);
    }

    const hasCloudGroup = Boolean(
      stu.electiveGroups && typeof stu.electiveGroups[lockedProg] === "string",
    );
    const initialGroup = loadSelectedElectiveGroup(lockedProg, true);
    if (!hasCloudGroup && initialGroup) {
      saveSelectedElectiveGroup(lockedProg, initialGroup);
    }

    let selectedTreeCode = "";

    const bodyHtml = `
      <div class="row g-2 align-items-center p-3 bg-light rounded-4 border mb-3">
        <div class="col-md-7">
          <div class="small text-muted fw-semibold mb-1 d-flex flex-wrap align-items-center gap-2">
            <span><i class="bi bi-lock-fill text-primary me-1"></i> فرعك الدراسي المثبّت في حسابك</span>
            <span id="toolPlanSyncBadge" class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill">
              <i class="bi bi-cloud-check-fill me-1"></i> مزامَن مع حسابك ✓
            </span>
          </div>
          <div class="fw-bold text-primary">${esc(lockedProgName)}</div>
        </div>
        <div class="col-md-5 d-flex flex-wrap justify-content-md-end gap-2">
          <button type="button" id="toolPlanOpenSemBtn" class="btn btn-outline-primary btn-sm fw-bold rounded-3">
            <i class="bi bi-journal-bookmark-fill me-1"></i> موادي هالفصل
          </button>
          <button type="button" id="toolPlanResetBtn" class="btn btn-outline-danger btn-sm rounded-3">
            <i class="bi bi-arrow-counterclockwise me-1"></i> تصفير
          </button>
        </div>
      </div>

      <!-- القائمة المنسدلة للمجموعات الاختيارية (تظهر تلقائياً فقط للفروع التي فيها مواد اختيارية) -->
      <div id="toolPlanElectiveBox" class="p-3 rounded-4 border border-warning border-opacity-50 bg-warning bg-opacity-10 mb-3 d-none">
        <div class="row g-2 align-items-center">
          <div class="col-md-7">
            <label for="toolPlanElectiveSelect" class="form-label fw-bold small mb-1 text-dark">
              <i class="bi bi-ui-checks-grid text-warning me-1"></i> اختر مجموعتك الاختيارية (تُعرض مواد مجموعتك فقط)
            </label>
            <div id="toolPlanElectiveHint" class="text-muted" style="font-size:0.75rem;">
              اختر مجموعتك لتظهر لك موادها الاختيارية وتُحتسب نسبة التخرج بدقة على موادك فقط.
            </div>
          </div>
          <div class="col-md-5">
            <select id="toolPlanElectiveSelect" class="form-select form-select-sm fw-bold"></select>
          </div>
        </div>
      </div>

      <div id="toolPlanProgressBox" class="p-3 rounded-4 border bg-white mb-3"></div>

      <!-- شريط مفتاح الألوان وتلميح الاستخدام -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 small">
        <div class="d-flex flex-wrap gap-2">
          <span class="badge bg-success rounded-pill px-2 py-1"><i class="bi bi-check-circle-fill me-1"></i> منجزة</span>
          <span class="badge bg-info text-dark rounded-pill px-2 py-1"><i class="bi bi-bookmark-fill me-1"></i> منزّلها هالفصل</span>
          <span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-2 py-1"><i class="bi bi-unlock-fill me-1"></i> متاحة</span>
          <span class="badge bg-secondary bg-opacity-10 text-secondary border rounded-pill px-2 py-1"><i class="bi bi-lock-fill me-1"></i> مغلقة</span>
        </div>
        <span class="text-muted" style="font-size:0.73rem;">
          <i class="bi bi-hand-index-thumb text-warning me-1"></i>اضغط على أي مادة لإضاءة مسار متطلباتها والمواد التي تفتحها
        </span>
      </div>

      <!-- شريط معاينة المادة المختارة في الشجرة -->
      <div id="toolTreeInspectorBox" class="svu-tree-inspector d-none"></div>

      <!-- شجرة المسار التفاعلية مع طبقة خطوط الربط SVG -->
      <div id="toolPlanSkillTreeWrap" class="svu-skill-tree-wrap">
        <svg id="toolPlanTreeSvg" class="svu-tree-svg-layer" aria-hidden="true"></svg>
        <div id="toolPlanLevelsWrap" class="d-flex flex-column"></div>
      </div>`;

    openToolModal(
      '<i class="bi bi-diagram-3-fill text-warning me-2"></i> شجرة المسار التفاعلية للخطة الدراسية',
      bodyHtml,
      "modal-xl",
    );

    const drawTreeConnections = (
      courses,
      activeCode,
      prereqSet,
      unlocksSet,
    ) => {
      const treeWrap = document.getElementById("toolPlanSkillTreeWrap");
      const svg = document.getElementById("toolPlanTreeSvg");
      if (!treeWrap || !svg) return;

      const wrapRect = treeWrap.getBoundingClientRect();
      if (wrapRect.width < 10 || wrapRect.height < 10) return;

      svg.setAttribute("width", String(Math.ceil(wrapRect.width)));
      svg.setAttribute("height", String(Math.ceil(wrapRect.height)));
      svg.setAttribute(
        "viewBox",
        `0 0 ${Math.ceil(wrapRect.width)} ${Math.ceil(wrapRect.height)}`,
      );

      const nodeMap = {};
      treeWrap.querySelectorAll("[data-tree-code]").forEach((el) => {
        const code = el.getAttribute("data-tree-code");
        const r = el.getBoundingClientRect();
        nodeMap[code] = {
          cx: r.left - wrapRect.left + r.width / 2,
          top: r.top - wrapRect.top,
          bottom: r.bottom - wrapRect.top,
          cy: r.top - wrapRect.top + r.height / 2,
        };
      });

      const paths = [];
      courses.forEach((c) => {
        const toCode = normCode(c.code);
        const toPos = nodeMap[toCode];
        if (!toPos) return;
        const prereqs = Array.isArray(c.prereqs)
          ? c.prereqs.map(normCode).filter(Boolean)
          : [];

        prereqs.forEach((fromCode) => {
          const fromPos = nodeMap[fromCode];
          if (!fromPos) return;

          const isPrereqEdge =
            activeCode && toCode === activeCode && prereqSet.has(fromCode);
          const isUnlocksEdge =
            activeCode && fromCode === activeCode && unlocksSet.has(toCode);
          const cls = isPrereqEdge
            ? "svu-tree-edge is-prereq"
            : isUnlocksEdge
              ? "svu-tree-edge is-unlocks"
              : activeCode
                ? "svu-tree-edge is-dimmed"
                : "svu-tree-edge";

          const x1 = fromPos.cx;
          const y1 = fromPos.bottom;
          const x2 = toPos.cx;
          const y2 = toPos.top;
          const midY = y1 + (y2 - y1) * 0.5;
          const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

          paths.push(`<path class="${cls}" d="${d}" />`);
        });
      });

      svg.innerHTML = paths.join("");
    };

    const renderPlan = (fromCloudEvent) => {
      const progKey = lockedProg;
      const allCourses = getProgramPlanCourses(progKey);
      const progBox = document.getElementById("toolPlanProgressBox");
      const wrap = document.getElementById("toolPlanLevelsWrap");
      const inspector = document.getElementById("toolTreeInspectorBox");
      const electiveBox = document.getElementById("toolPlanElectiveBox");
      const electiveSel = document.getElementById("toolPlanElectiveSelect");
      const electiveHint = document.getElementById("toolPlanElectiveHint");
      if (!progBox || !wrap) return;

      if (allCourses.length === 0) {
        electiveBox?.classList.add("d-none");
        inspector?.classList.add("d-none");
        progBox.innerHTML = "";
        progBox.classList.add("d-none");
        wrap.innerHTML =
          '<div class="alert alert-light border text-center small py-4">لم تتم إضافة مواد الخطة الدراسية لهذا الفرع بعد من لوحة التحكم.</div>';
        return;
      }

      // اكتشاف المجموعات الاختيارية في الفرع تلقائياً
      const groupCounts = {};
      allCourses.forEach((c) => {
        const g = String(c.electiveGroup || "").trim();
        if (g) groupCounts[g] = (groupCounts[g] || 0) + 1;
      });
      const availableGroups = Object.keys(groupCounts).sort((a, b) =>
        a.localeCompare(b, "ar"),
      );

      let selectedGroup = "";
      if (availableGroups.length > 0 && electiveBox && electiveSel) {
        electiveBox.classList.remove("d-none");
        const savedGroup = loadSelectedElectiveGroup(progKey, false);
        selectedGroup = availableGroups.includes(savedGroup) ? savedGroup : "";

        electiveSel.innerHTML =
          '<option value="">— اختر مجموعتك الاختيارية —</option>' +
          availableGroups
            .map(
              (g) =>
                `<option value="${esc(g)}" ${selectedGroup === g ? "selected" : ""}>${esc(g)} (${groupCounts[g]} مواد اختيارية)</option>`,
            )
            .join("");

        if (electiveHint) {
          electiveHint.innerHTML = selectedGroup
            ? `يتم الآن عرض المواد الإجبارية بالإضافة إلى <strong>${groupCounts[selectedGroup]}</strong> مواد من <strong>${esc(selectedGroup)}</strong> فقط.`
            : "لم تختر مجموعتك الاختيارية بعد — اخترها من القائمة لتظهر موادها ضمن شجرتك.";
        }
      } else {
        electiveBox?.classList.add("d-none");
      }

      // تصفية المواد المعروضة: الإجبارية دائماً + مواد المجموعة المختارة فقط
      const courses = allCourses.filter((c) => {
        const g = String(c.electiveGroup || "").trim();
        if (!g) return true;
        return selectedGroup && g === selectedGroup;
      });

      progBox.classList.remove("d-none");
      const completedSet = new Set(loadCompletedCourses(progKey, false));
      const enrolledSet = new Set(loadEnrolledCourses(false));
      const getCourseKey = (c, idx) =>
        normCode(c.code) || normCode(c.name) || "COURSE_" + idx;

      const courseByCode = {};
      const unlocksMap = {};
      courses.forEach((c, idx) => {
        const code = getCourseKey(c, idx);
        courseByCode[code] = c;
        if (!unlocksMap[code]) unlocksMap[code] = [];
      });
      courses.forEach((c, idx) => {
        const code = getCourseKey(c, idx);
        const prereqs = Array.isArray(c.prereqs)
          ? c.prereqs.map(normCode).filter(Boolean)
          : [];
        prereqs.forEach((pr) => {
          if (!unlocksMap[pr]) unlocksMap[pr] = [];
          unlocksMap[pr].push(code);
        });
      });

      if (selectedTreeCode && !courseByCode[selectedTreeCode]) {
        selectedTreeCode = "";
      }

      const activeCourse = selectedTreeCode
        ? courseByCode[selectedTreeCode]
        : null;
      const activePrereqSet = new Set(
        activeCourse && Array.isArray(activeCourse.prereqs)
          ? activeCourse.prereqs.map(normCode).filter(Boolean)
          : [],
      );
      const activeUnlocksSet = new Set(
        selectedTreeCode ? unlocksMap[selectedTreeCode] || [] : [],
      );

      // شريط المعاينة للمادة المختارة
      if (inspector) {
        if (activeCourse) {
          const isDoneAct = completedSet.has(selectedTreeCode);
          const isEnrAct = enrolledSet.has(selectedTreeCode);
          const prereqNames = Array.from(activePrereqSet).map((code) =>
            courseByCode[code] ? `${code} (${courseByCode[code].name})` : code,
          );
          const unlocksNames = Array.from(activeUnlocksSet).map((code) =>
            courseByCode[code] ? `${code} (${courseByCode[code].name})` : code,
          );

          inspector.classList.remove("d-none");
          inspector.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
              <div>
                <span class="badge bg-warning text-dark me-1" dir="ltr">${esc(selectedTreeCode)}</span>
                <strong class="small">${esc(activeCourse.name)}</strong>
              </div>
              <button type="button" id="treeClearSelectBtn" class="btn btn-sm btn-outline-light py-0 px-2" style="font-size:0.72rem;">
                إلغاء التحديد ✕
              </button>
            </div>
            <div class="row g-2 small mb-2" style="font-size:0.76rem;">
              <div class="col-md-6">
                <span class="text-warning fw-bold"><i class="bi bi-arrow-up-circle me-1"></i>متطلباتها القبلية:</span>
                <span class="opacity-90">${prereqNames.length ? esc(prereqNames.join(" • ")) : "لا توجد (مفتوحة مباشرة)"}</span>
              </div>
              <div class="col-md-6">
                <span class="text-info fw-bold"><i class="bi bi-arrow-down-circle me-1"></i>المواد التي تفتحها:</span>
                <span class="opacity-90">${unlocksNames.length ? esc(unlocksNames.join(" • ")) : "مادة نهائية (لا تفتح مواد بعدها)"}</span>
              </div>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <button type="button" id="treeInspectDoneBtn" class="btn btn-sm ${isDoneAct ? "btn-success" : "btn-outline-light"} fw-bold rounded-3">
                <i class="bi ${isDoneAct ? "bi-check-circle-fill" : "bi-circle"} me-1"></i>
                ${isDoneAct ? "مُعلّمة كمنجزة ✓" : "تعليم كمنجزة"}
              </button>
              <button type="button" id="treeInspectEnrollBtn" class="btn btn-sm ${isEnrAct ? "btn-info text-dark" : "btn-outline-warning"} fw-bold rounded-3">
                <i class="bi ${isEnrAct ? "bi-bookmark-check-fill" : "bi-bookmark-plus"} me-1"></i>
                ${isEnrAct ? "ضمن «موادي هالفصل» 📌" : "أضفها لـ «موادي هالفصل»"}
              </button>
              <a href="order-request.html?service=assignment&course=${encodeURIComponent(selectedTreeCode)}" class="btn btn-sm btn-warning text-dark fw-bold rounded-3">
                <i class="bi bi-send-check-fill me-1"></i> اطلب وظيفتها
              </a>
            </div>`;
        } else {
          inspector.classList.add("d-none");
          inspector.innerHTML = "";
        }
      }

      // شريط التقدّم العام
      const doneCount = courses.filter((c, idx) =>
        completedSet.has(getCourseKey(c, idx)),
      ).length;
      const totalCount = courses.length;
      const pct =
        totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
      const remaining = totalCount - doneCount;

      const unlockedCount = courses.filter((c, idx) => {
        const code = getCourseKey(c, idx);
        if (completedSet.has(code)) return false;
        const prereqs = Array.isArray(c.prereqs) ? c.prereqs : [];
        return prereqs.every((pr) => completedSet.has(normCode(pr)));
      }).length;

      progBox.innerHTML = `
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div class="fw-bold small">
            نسبة إنجاز الخطة: <span class="text-success fs-6">${pct}%</span>
            <span class="text-muted">(${doneCount} منجز من أصل ${totalCount} مادة${selectedGroup ? " — شامل " + esc(selectedGroup) : ""})</span>
          </div>
          <div class="d-flex flex-wrap gap-2 small">
            <span class="badge bg-info text-dark">منزّلها هالفصل: ${enrolledSet.size}</span>
            <span class="badge bg-primary bg-opacity-10 text-primary">مفتوح لك: ${unlockedCount}</span>
            <span class="badge bg-warning text-dark">متبقي للتخرج: ${remaining}</span>
          </div>
        </div>
        <div class="progress rounded-pill" style="height:12px;">
          <div class="progress-bar bg-success progress-bar-striped ${pct < 100 ? "progress-bar-animated" : ""}" style="width:${pct}%"></div>
        </div>`;

      const byLevel = {};
      courses.forEach((c, idx) => {
        const lvl = Number(c.level || 1);
        if (!byLevel[lvl]) byLevel[lvl] = [];
        byLevel[lvl].push({ course: c, key: getCourseKey(c, idx) });
      });

      const yearLabels = {
        1: "السنة الأولى",
        2: "السنة الثانية",
        3: "السنة الثالثة",
        4: "السنة الرابعة",
        5: "السنة الخامسة",
        6: "مشروع التخرج",
      };

      wrap.innerHTML = Object.keys(byLevel)
        .map(Number)
        .sort((a, b) => a - b)
        .map((lvl) => {
          const nodesHtml = byLevel[lvl]
            .map(({ course: c, key: code }) => {
              const prereqs = Array.isArray(c.prereqs)
                ? c.prereqs.map(normCode).filter(Boolean)
                : [];
              const unlocksCount = (unlocksMap[code] || []).length;
              const isDone = completedSet.has(code);
              const isEnr = enrolledSet.has(code);
              const missingPrereqs = prereqs.filter(
                (pr) => !completedSet.has(pr),
              );
              const isLocked = !isDone && missingPrereqs.length > 0;
              const grpName = String(c.electiveGroup || "").trim();

              const clsList = ["svu-tree-node"];
              if (isDone) clsList.push("is-completed");
              else if (isEnr) clsList.push("is-enrolled");
              else if (isLocked) clsList.push("is-locked");

              if (selectedTreeCode) {
                if (code === selectedTreeCode) clsList.push("is-selected");
                else if (activePrereqSet.has(code)) {
                  clsList.push("is-prereq-highlight");
                } else if (activeUnlocksSet.has(code)) {
                  clsList.push("is-unlocks-highlight");
                } else {
                  clsList.push("is-dimmed");
                }
              }

              const statusHint = isDone
                ? "منجزة ✓"
                : isEnr
                  ? "منزّلها هالفصل 📌"
                  : isLocked
                    ? "تحتاج: " + missingPrereqs.join("، ")
                    : unlocksCount > 0
                      ? `متاحة • تفتح ${unlocksCount} مادة`
                      : "متاحة للتسجيل";

              return `
                <div class="${clsList.join(" ")}" role="button" tabindex="0" data-tree-code="${esc(code)}">
                  <div class="d-flex justify-content-between align-items-center gap-1 mb-1">
                    <span class="badge ${isDone ? "bg-success" : isEnr ? "bg-info text-dark" : isLocked ? "bg-secondary" : "bg-primary"}" dir="ltr">${esc(c.code || code)}</span>
                    <button type="button" class="btn btn-sm p-0 border-0 bg-transparent tree-quick-done-btn"
                      data-quick-done="${esc(code)}" title="${isDone ? "إلغاء الإنجاز" : "تعليم كمنجزة فوراً"}">
                      <i class="bi ${isDone ? "bi-check-circle-fill text-success" : isLocked ? "bi-lock-fill text-secondary" : "bi-check-circle text-muted"} fs-6"></i>
                    </button>
                  </div>
                  <div class="fw-bold small lh-sm mb-1">${esc(c.name)}</div>
                  <div class="d-flex flex-wrap align-items-center justify-content-between gap-1">
                    <span class="${isDone ? "text-success" : isEnr ? "text-info-emphasis fw-semibold" : isLocked ? "text-danger" : "text-muted"}" style="font-size:0.69rem;">
                      ${esc(statusHint)}
                    </span>
                    ${grpName ? `<span class="badge bg-warning bg-opacity-25 text-dark" style="font-size:0.6rem;">${esc(grpName)}</span>` : ""}
                  </div>
                </div>`;
            })
            .join("");

          return `
            <div class="svu-tree-level">
              <div class="svu-tree-level-head">
                <i class="bi bi-diagram-3-fill"></i>
                <span>${esc(yearLabels[lvl] || "السنة " + lvl)}</span>
              </div>
              <div class="svu-tree-nodes-grid">${nodesHtml}</div>
            </div>`;
        })
        .join("");

      const toggleDoneCourse = (code) => {
        if (!code) return;
        const cur = new Set(loadCompletedCourses(progKey, false));
        const wasDone = cur.has(code);
        if (wasDone) cur.delete(code);
        else cur.add(code);

        saveCompletedCourses(progKey, Array.from(cur), false);
        if (typeof svuVibrate === "function") svuVibrate(15);
        renderPlan(false);

        const doneNowCount = courses.filter((c, idx) =>
          cur.has(getCourseKey(c, idx)),
        ).length;
        if (!wasDone && doneNowCount === totalCount && totalCount > 0) {
          if (window.SVU_EFFECTS?.launchConfetti) {
            window.SVU_EFFECTS.launchConfetti({ count: 90 });
          }
          if (typeof playNotificationSound === "function") {
            playNotificationSound("success");
          }
        }
      };

      const toggleEnrolledFromTree = (code) => {
        if (!code) return;
        const cur = new Set(loadEnrolledCourses(false));
        if (cur.has(code)) cur.delete(code);
        else cur.add(code);
        saveEnrolledCourses(Array.from(cur), false);
        if (typeof svuVibrate === "function") svuVibrate(15);
        renderPlan(false);
        renderHomeSemesterHub();
      };

      wrap.querySelectorAll(".tree-quick-done-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleDoneCourse(btn.getAttribute("data-quick-done"));
        });
      });

      wrap.querySelectorAll("[data-tree-code]").forEach((nodeEl) => {
        const pickNode = () => {
          const code = nodeEl.getAttribute("data-tree-code");
          selectedTreeCode = selectedTreeCode === code ? "" : code;
          if (typeof svuVibrate === "function") svuVibrate(10);
          renderPlan(false);
        };
        nodeEl.addEventListener("click", pickNode);
        nodeEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pickNode();
          }
        });
      });

      document
        .getElementById("treeClearSelectBtn")
        ?.addEventListener("click", () => {
          selectedTreeCode = "";
          renderPlan(false);
        });
      document
        .getElementById("treeInspectDoneBtn")
        ?.addEventListener("click", () => toggleDoneCourse(selectedTreeCode));
      document
        .getElementById("treeInspectEnrollBtn")
        ?.addEventListener("click", () =>
          toggleEnrolledFromTree(selectedTreeCode),
        );

      // رسم خطوط الربط SVG بعد استقرار تخطيط الشبكة
      requestAnimationFrame(() => {
        drawTreeConnections(
          courses,
          selectedTreeCode,
          activePrereqSet,
          activeUnlocksSet,
        );
      });
      setTimeout(() => {
        drawTreeConnections(
          courses,
          selectedTreeCode,
          activePrereqSet,
          activeUnlocksSet,
        );
      }, 280);

      if (
        fromCloudEvent &&
        !_planInFlight[progKey] &&
        !_planDebounceTimers[progKey] &&
        !_planGroupInFlight[progKey]
      ) {
        setPlanSyncBadge("synced", "تم التحديث من السحابة ✓");
      }
    };

    const onResizeRedraw = () => renderPlan(false);
    window.addEventListener("resize", onResizeRedraw);

    document
      .getElementById("toolPlanOpenSemBtn")
      ?.addEventListener("click", openMySemesterHub);

    document
      .getElementById("toolPlanElectiveSelect")
      ?.addEventListener("change", (e) => {
        const chosenGroup = e.target.value || "";
        saveSelectedElectiveGroup(lockedProg, chosenGroup);
        if (typeof svuVibrate === "function") svuVibrate(18);
        renderPlan(false);
        if (typeof showToast === "function") {
          showToast(
            chosenGroup
              ? `تم اختيار ${chosenGroup} وتحديث شجرة موادك!`
              : "تم عرض المواد الإجبارية فقط.",
            "info",
          );
        }
      });

    document
      .getElementById("toolPlanResetBtn")
      ?.addEventListener("click", () => {
        saveCompletedCourses(lockedProg, [], true);
        renderPlan(false);
        if (typeof showToast === "function") {
          showToast("تم تصفير تحديد المواد ومزامنته مع حسابك.", "info");
        }
      });

    const onRemoteStudentSync = () => {
      if (
        Date.now() < (_planDirtyUntil[lockedProg] || 0) ||
        Date.now() < (_planGroupDirtyUntil[lockedProg] || 0) ||
        _planInFlight[lockedProg] ||
        _planGroupInFlight[lockedProg] ||
        _planDebounceTimers[lockedProg]
      ) {
        return;
      }
      renderPlan(true);
    };
    window.addEventListener("svu:students-updated", onRemoteStudentSync);
    window.addEventListener("svu:v2-content-updated", onRemoteStudentSync);
    registerModalCleanup(() => {
      window.removeEventListener("resize", onResizeRedraw);
      window.removeEventListener("svu:students-updated", onRemoteStudentSync);
      window.removeEventListener("svu:v2-content-updated", onRemoteStudentSync);
      if (_planDebounceTimers[lockedProg]) {
        clearTimeout(_planDebounceTimers[lockedProg]);
        _planDebounceTimers[lockedProg] = null;
        flushPlanCloudSave(lockedProg);
      }
    });

    renderPlan(false);
  }
  /* === نهاية الجزء 2 من 4 لملف svu-tools.js === */
  /* =========================================================
5. الأداة 4: محاكي الامتحان الرسمي (Mock Exam Simulator)
     ========================================================= */
  function openMockExam() {
    const data =
      typeof SVU_V2_MANAGER !== "undefined"
        ? SVU_V2_MANAGER.getExamsData()
        : {};
    const settings = data.settings || {};
    const exams = (Array.isArray(data.exams) ? data.exams : []).filter(
      (ex) =>
        ex.active !== false &&
        Array.isArray(ex.questions) &&
        ex.questions.length > 0,
    );

    if (exams.length === 0) {
      openToolModal(
        '<i class="bi bi-patch-question-fill text-warning me-2"></i> محاكي الامتحان الرسمي (SVU)',
        `<div class="text-center py-4">
          <i class="bi bi-journal-x display-4 text-muted opacity-50 d-block mb-2"></i>
          <h6 class="fw-bold mb-1">لا توجد نماذج امتحانية جاهزة حالياً</h6>
          <p class="text-muted small mb-0">يتم تحديث بنوك الأسئلة وإضافة اختبارات تجريبية جديدة باستمرار من قِبل الإدارة.</p>
        </div>`,
      );
      return;
    }

    const bodyHtml = `
      <div id="mockExamLobby">
        ${
          settings.welcomeNote
            ? `<div class="alert alert-info border-0 rounded-4 small mb-3"><i class="bi bi-info-circle-fill me-1"></i>${esc(settings.welcomeNote)}</div>`
            : ""
        }
        <div class="row g-2 mb-3">
          ${exams
            .map(
              (ex) => `
            <div class="col-md-6">
              <div class="p-3 bg-light border rounded-4 h-100 d-flex flex-column justify-content-between gap-2">
                <div>
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="badge bg-dark" dir="ltr">${esc(ex.courseCode)}</span>
                    <span class="badge bg-primary bg-opacity-10 text-primary">${ex.questions.length} سؤال • ${ex.durationMin || settings.defaultDurationMin || 30} د</span>
                  </div>
                  <div class="fw-bold small">${esc(ex.title)}</div>
                  <div class="text-muted" style="font-size:0.74rem;">${esc(SVU_PROGRAMS[ex.programKey]?.name || ex.programKey || "")}</div>
                </div>
                <button type="button" class="btn btn-accent btn-sm fw-bold rounded-3 w-100" data-start-exam="${esc(ex.id)}">
                  <i class="bi bi-play-fill me-1"></i> ابدأ الامتحان الآن
                </button>
              </div>
            </div>`,
            )
            .join("")}
        </div>
      </div>

      <div id="mockExamRunner" class="d-none"></div>
      <div id="mockExamResult" class="d-none"></div>`;

    openToolModal(
      '<i class="bi bi-patch-question-fill text-warning me-2"></i> محاكي الامتحان الرسمي (SVU)',
      bodyHtml,
    );

    const startExamSession = (exam) => {
      const lobby = document.getElementById("mockExamLobby");
      const runner = document.getElementById("mockExamRunner");
      const result = document.getElementById("mockExamResult");
      if (!runner || !lobby || !result) return;

      lobby.classList.add("d-none");
      result.classList.add("d-none");
      runner.classList.remove("d-none");

      let questions = exam.questions.slice();
      if (settings.shuffleQuestions !== false) {
        for (let i = questions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [questions[i], questions[j]] = [questions[j], questions[i]];
        }
      }
      const maxQ = Number(settings.defaultQuestionsCount || questions.length);
      if (maxQ > 0 && questions.length > maxQ) {
        questions = questions.slice(0, maxQ);
      }

      const answers = {};
      let currentIdx = 0;
      let secsLeft =
        Math.max(
          1,
          Number(exam.durationMin || settings.defaultDurationMin || 30),
        ) * 60;

      const formatSecs = (s) => {
        const m = Math.floor(s / 60);
        const r = s % 60;
        return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
      };

      const finishExam = () => {
        if (_examTimerInterval) {
          clearInterval(_examTimerInterval);
          _examTimerInterval = null;
        }
        runner.classList.add("d-none");
        result.classList.remove("d-none");

        let correctCount = 0;
        questions.forEach((q, idx) => {
          if (Number(answers[idx]) === Number(q.correctIndex)) {
            correctCount += 1;
          }
        });

        const scorePct = Math.round((correctCount / questions.length) * 100);
        const passScore = Number(
          exam.passingScore || settings.passingScore || 60,
        );
        const passed = scorePct >= passScore;

        if (passed && window.SVU_EFFECTS?.launchConfetti) {
          window.SVU_EFFECTS.launchConfetti({ count: 80 });
        }
        if (typeof playNotificationSound === "function") {
          playNotificationSound(passed ? "success" : "error");
        }

        const reviewHtml =
          settings.showExplanations !== false
            ? questions
                .map((q, idx) => {
                  const chosen = answers[idx];
                  const ok = Number(chosen) === Number(q.correctIndex);
                  const correctTxt = q.options?.[Number(q.correctIndex)] || "";
                  const chosenTxt =
                    typeof chosen === "number"
                      ? q.options?.[chosen] || "لم يُجب"
                      : "لم يُجب";
                  return `
                    <div class="p-2 px-3 rounded-3 border mb-2 small ${ok ? "border-success bg-success bg-opacity-10" : "border-danger bg-danger bg-opacity-10"}">
                      <div class="fw-bold mb-1">${idx + 1}. ${esc(q.text)}</div>
                      <div>إجابتك: <strong>${esc(chosenTxt)}</strong> ${ok ? "✓" : "✗"}</div>
                      ${!ok ? `<div class="text-success fw-bold">الإجابة الصحيحة: ${esc(correctTxt)}</div>` : ""}
                      ${q.explanation ? `<div class="text-muted mt-1" style="font-size:0.75rem;">الشرح: ${esc(q.explanation)}</div>` : ""}
                    </div>`;
                })
                .join("")
            : "";

        result.innerHTML = `
          <div class="${passed ? "svu-pass-celebrate" : "alert alert-danger rounded-4 border-0"} text-center mb-3">
            <h5 class="fw-bold mb-1">${passed ? "مبروك! اجتزت الامتحان التجريبي بنجاح 🎉" : "لم تصل لعلامة النجاح بعد — حاول مجدداً!"}</h5>
            <div class="display-5 fw-bold my-2">${scorePct}%</div>
            <div class="small">أجبت بشكل صحيح على <strong>${correctCount}</strong> من أصل <strong>${questions.length}</strong> سؤال (علامة النجاح: ${passScore}%)</div>
          </div>
          ${reviewHtml ? `<div class="mb-3"><div class="fw-bold small text-primary mb-2">مراجعة الإجابات والتصحيح:</div>${reviewHtml}</div>` : ""}
          <div class="d-flex flex-wrap gap-2 justify-content-center">
            <button type="button" id="btnExamRetry" class="btn btn-primary btn-sm fw-bold px-4 rounded-3">إعادة المحاولة</button>
            <button type="button" id="btnExamBackLobby" class="btn btn-outline-secondary btn-sm px-4 rounded-3">اختبار آخر</button>
          </div>`;

        document
          .getElementById("btnExamRetry")
          ?.addEventListener("click", () => startExamSession(exam));
        document
          .getElementById("btnExamBackLobby")
          ?.addEventListener("click", () => {
            result.classList.add("d-none");
            lobby.classList.remove("d-none");
          });
      };

      const renderQuestion = () => {
        const q = questions[currentIdx];
        const letters = ["A", "B", "C", "D"];
        const chosen = answers[currentIdx];

        runner.innerHTML = `
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-2 px-3 bg-light rounded-3 border mb-3 small">
            <span class="fw-bold text-primary">${esc(exam.courseCode)} — سؤال ${currentIdx + 1} من ${questions.length}</span>
            <span id="mockExamClock" class="badge bg-danger fs-6 px-3 py-1" dir="ltr">${formatSecs(secsLeft)}</span>
          </div>
          <div class="p-3 border rounded-4 bg-white mb-3">
            <h6 class="fw-bold mb-3 lh-base">${esc(q.text)}</h6>
            <div class="d-flex flex-column gap-2">
              ${(q.options || [])
                .map(
                  (opt, oi) => `
                <button type="button" class="btn text-start p-2 px-3 rounded-3 border ${chosen === oi ? "btn-primary fw-bold" : "btn-light"}" data-pick-opt="${oi}">
                  <span class="badge ${chosen === oi ? "bg-warning text-dark" : "bg-secondary"} me-2">${letters[oi] || oi + 1}</span>
                  ${esc(opt)}
                </button>`,
                )
                .join("")}
            </div>
          </div>
          <div class="d-flex justify-content-between align-items-center gap-2">
            <button type="button" id="btnExamPrev" class="btn btn-outline-secondary btn-sm rounded-3" ${currentIdx === 0 ? "disabled" : ""}>
              <i class="bi bi-arrow-right me-1"></i> السابق
            </button>
            <div class="d-flex gap-2">
              ${
                currentIdx < questions.length - 1
                  ? '<button type="button" id="btnExamNext" class="btn btn-primary btn-sm fw-bold px-4 rounded-3">التالي <i class="bi bi-arrow-left ms-1"></i></button>'
                  : ""
              }
              <button type="button" id="btnExamSubmit" class="btn btn-success btn-sm fw-bold px-4 rounded-3">
                <i class="bi bi-check2-circle me-1"></i> تسليم وتصحيح
              </button>
            </div>
          </div>`;

        runner.querySelectorAll("[data-pick-opt]").forEach((btn) => {
          btn.addEventListener("click", () => {
            answers[currentIdx] = Number(btn.getAttribute("data-pick-opt"));
            renderQuestion();
          });
        });

        document
          .getElementById("btnExamPrev")
          ?.addEventListener("click", () => {
            if (currentIdx > 0) {
              currentIdx -= 1;
              renderQuestion();
            }
          });
        document
          .getElementById("btnExamNext")
          ?.addEventListener("click", () => {
            if (currentIdx < questions.length - 1) {
              currentIdx += 1;
              renderQuestion();
            }
          });
        document
          .getElementById("btnExamSubmit")
          ?.addEventListener("click", finishExam);
      };

      if (_examTimerInterval) clearInterval(_examTimerInterval);
      _examTimerInterval = setInterval(() => {
        secsLeft -= 1;
        const clk = document.getElementById("mockExamClock");
        if (clk) clk.textContent = formatSecs(Math.max(0, secsLeft));
        if (secsLeft <= 0) finishExam();
      }, 1000);

      renderQuestion();
    };

    document.querySelectorAll("[data-start-exam]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = exams.find(
          (x) => x.id === btn.getAttribute("data-start-exam"),
        );
        if (ex) startExamSession(ex);
      });
    });
  }

  /* =========================================================
6. الأداة 5: دمج الصور إلى ملف PDF مباشرة على جهاز الطالب
     ========================================================= */
  function openPdfMerger() {
    let selectedImages = [];

    const bodyHtml = `
      <div class="alert alert-light border rounded-4 small mb-3">
        <i class="bi bi-shield-lock-fill text-success me-1"></i>
        تعمل الأداة بالكامل على جهازك بدون رفع ملفاتك للإنترنت — مثالية لتحويل صور الوظائف أو الدفاتر لملف PDF جاهز للرفع على المودل.
      </div>
      <div class="row g-2 align-items-end mb-3">
        <div class="col-md-7">
          <label for="pdfMergerFileInput" class="form-label small fw-bold mb-1">اختر الصور (يمكنك اختيار عدة صور معاً)</label>
          <input type="file" id="pdfMergerFileInput" class="form-control" accept="image/*" multiple />
        </div>
        <div class="col-md-5">
          <label for="pdfOutputNameInput" class="form-label small fw-bold mb-1">اسم ملف الـ PDF الناتج</label>
          <input type="text" id="pdfOutputNameInput" class="form-control" dir="ltr" value="SVU_Assignment.pdf" />
        </div>
      </div>

      <div id="pdfImagesPreviewList" class="d-flex flex-column gap-2 mb-3" style="max-height:260px;overflow-y:auto;">
        <div class="text-center text-muted small py-4 bg-light rounded-4 border">لم تختر أي صور بعد.</div>
      </div>

      <div class="d-grid">
        <button type="button" id="btnGenerateMergedPdf" class="btn btn-danger btn-lg fw-bold rounded-3" disabled>
          <i class="bi bi-file-earmark-pdf-fill me-1"></i> دمج وتحميل ملف PDF الآن
        </button>
      </div>`;

    openToolModal(
      '<i class="bi bi-file-earmark-pdf-fill text-warning me-2"></i> أداة دمج الصور إلى ملف PDF',
      bodyHtml,
    );

    const renderList = () => {
      const listEl = document.getElementById("pdfImagesPreviewList");
      const genBtn = document.getElementById("btnGenerateMergedPdf");
      if (!listEl || !genBtn) return;

      genBtn.disabled = selectedImages.length === 0;
      if (selectedImages.length === 0) {
        listEl.innerHTML =
          '<div class="text-center text-muted small py-4 bg-light rounded-4 border">لم تختر أي صور بعد.</div>';
        return;
      }

      listEl.innerHTML = selectedImages
        .map(
          (img, idx) => `
        <div class="p-2 bg-light border rounded-3 d-flex align-items-center justify-content-between gap-2">
          <div class="d-flex align-items-center gap-2 text-truncate">
            <span class="badge bg-dark">${idx + 1}</span>
            <img src="${img.dataUrl}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:8px;" />
            <span class="small fw-semibold text-truncate">${esc(img.name)}</span>
          </div>
          <div class="d-flex gap-1 flex-shrink-0">
            <button type="button" class="btn btn-sm btn-outline-secondary pdf-mv-up" data-idx="${idx}" ${idx === 0 ? "disabled" : ""}><i class="bi bi-arrow-up"></i></button>
            <button type="button" class="btn btn-sm btn-outline-secondary pdf-mv-dn" data-idx="${idx}" ${idx === selectedImages.length - 1 ? "disabled" : ""}><i class="bi bi-arrow-down"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger pdf-rm" data-idx="${idx}"><i class="bi bi-trash"></i></button>
          </div>
        </div>`,
        )
        .join("");

      listEl.querySelectorAll(".pdf-mv-up").forEach((b) => {
        b.addEventListener("click", () => {
          const i = Number(b.dataset.idx);
          if (i > 0) {
            [selectedImages[i - 1], selectedImages[i]] = [
              selectedImages[i],
              selectedImages[i - 1],
            ];
            renderList();
          }
        });
      });
      listEl.querySelectorAll(".pdf-mv-dn").forEach((b) => {
        b.addEventListener("click", () => {
          const i = Number(b.dataset.idx);
          if (i < selectedImages.length - 1) {
            [selectedImages[i + 1], selectedImages[i]] = [
              selectedImages[i],
              selectedImages[i + 1],
            ];
            renderList();
          }
        });
      });
      listEl.querySelectorAll(".pdf-rm").forEach((b) => {
        b.addEventListener("click", () => {
          selectedImages.splice(Number(b.dataset.idx), 1);
          renderList();
        });
      });
    };

    const readImageFile = (file) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = (ev) => {
          const im = new Image();
          im.onerror = reject;
          im.onload = () => {
            const maxW = 1240;
            let w = im.width;
            let h = im.height;
            if (w > maxW) {
              h = Math.round((h * maxW) / w);
              w = maxW;
            }
            const c = document.createElement("canvas");
            c.width = w;
            c.height = h;
            c.getContext("2d").drawImage(im, 0, 0, w, h);
            resolve({
              name: file.name,
              dataUrl: c.toDataURL("image/jpeg", 0.82),
              width: w,
              height: h,
            });
          };
          im.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });

    document
      .getElementById("pdfMergerFileInput")
      ?.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = "";
        for (const f of files) {
          try {
            selectedImages.push(await readImageFile(f));
          } catch {}
        }
        renderList();
      });

    document
      .getElementById("btnGenerateMergedPdf")
      ?.addEventListener("click", () => {
        if (!window.jspdf || !window.jspdf.jsPDF) {
          return (
            typeof showToast === "function" &&
            showToast(
              "مكتبة توليد PDF غير محمّلة حالياً، تحقق من الإنترنت.",
              "warning",
            )
          );
        }
        if (selectedImages.length === 0) return;

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ unit: "mm", format: "a4" });
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const margin = 10;

        selectedImages.forEach((im, idx) => {
          if (idx > 0) doc.addPage();
          const availW = pageW - margin * 2;
          const availH = pageH - margin * 2;
          const ratio = Math.min(availW / im.width, availH / im.height);
          const drawW = im.width * ratio;
          const drawH = im.height * ratio;
          const x = (pageW - drawW) / 2;
          const y = (pageH - drawH) / 2;
          doc.addImage(im.dataUrl, "JPEG", x, y, drawW, drawH);
        });

        let outName =
          document.getElementById("pdfOutputNameInput")?.value.trim() ||
          "SVU_Assignment.pdf";
        if (!outName.toLowerCase().endsWith(".pdf")) outName += ".pdf";
        doc.save(outName);

        if (typeof playNotificationSound === "function") {
          playNotificationSound("success");
        }
        if (typeof showToast === "function") {
          showToast(`تم إنشاء وتحميل ملف ${outName} بنجاح!`, "success");
        }
      });
  }

  /* =========================================================
7. الأداة 6: غرفة الدراسة والتركيز (Pomodoro + لوحة الشرف)
     ========================================================= */
  function getLocalStudyMins() {
    try {
      return Number(localStorage.getItem("svu_study_minutes_local") || 0);
    } catch {
      return 0;
    }
  }

  async function addStudyMinutes(mins) {
    const clean = Math.max(1, Math.round(Number(mins || 0)));
    try {
      localStorage.setItem(
        "svu_study_minutes_local",
        String(getLocalStudyMins() + clean),
      );
    } catch {}

    const stu = getStudent();
    if (
      stu &&
      typeof SVU_AUTH !== "undefined" &&
      typeof SVU_AUTH.addStudyMinutes === "function"
    ) {
      await SVU_AUTH.addStudyMinutes(stu.id, clean);
    }
  }

  function openStudyRoom() {
    let selectedMins = 25;
    let remainingSecs = selectedMins * 60;
    let running = false;

    const stu = getStudent();
    const myTotalMins =
      (stu && Number(stu.studyMinutesTotal || 0)) || getLocalStudyMins();

    const buildLeaderboardHtml = () => {
      if (typeof SVU_AUTH === "undefined") return "";
      const top = SVU_AUTH.getStudents()
        .filter((s) => Number(s.studyMinutesTotal || 0) > 0)
        .sort(
          (a, b) =>
            Number(b.studyMinutesTotal || 0) - Number(a.studyMinutesTotal || 0),
        )
        .slice(0, 5);
      if (top.length === 0) {
        return '<div class="text-muted small text-center py-2">أكمل أول جلسة تركيز لتتصدر لوحة الشرف!</div>';
      }
      return top
        .map(
          (s, i) => `
          <div class="d-flex justify-content-between align-items-center py-1 border-bottom small">
            <div><span class="badge ${i === 0 ? "bg-warning text-dark" : "bg-light text-dark border"} me-1">#${i + 1}</span> <strong>${esc(s.fullName)}</strong></div>
            <span class="fw-bold text-primary">${(Number(s.studyMinutesTotal || 0) / 60).toFixed(1)} ساعة</span>
          </div>`,
        )
        .join("");
    };

    const bodyHtml = `
      <div class="text-center p-4 rounded-4 border bg-light mb-3">
        <div class="d-flex justify-content-center gap-2 mb-3">
          <button type="button" class="btn btn-sm btn-primary fw-bold rounded-pill px-3 study-preset-btn" data-mins="25">بومودورو 25 د</button>
          <button type="button" class="btn btn-sm btn-outline-primary fw-bold rounded-pill px-3 study-preset-btn" data-mins="50">جلسة عميقة 50 د</button>
          <button type="button" class="btn btn-sm btn-outline-success fw-bold rounded-pill px-3 study-preset-btn" data-mins="5">استراحة 5 د</button>
        </div>

        <div id="studyRoomClock" class="display-2 fw-bold text-primary my-2" dir="ltr">25:00</div>
        <div id="studyRoomStatus" class="small text-muted mb-3">اضغط «ابدأ التركيز» وتُحتسب الدقائق تلقائياً عند انتهاء الجلسة.</div>

        <div class="d-flex justify-content-center gap-2">
          <button type="button" id="btnStudyStartPause" class="btn btn-accent btn-lg fw-bold px-4 rounded-3">
            <i class="bi bi-play-fill me-1"></i> ابدأ التركيز
          </button>
          <button type="button" id="btnStudyReset" class="btn btn-outline-secondary btn-lg rounded-3">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-md-5">
          <div class="p-3 bg-white border rounded-4 text-center h-100 d-flex flex-column justify-content-center">
            <div class="text-muted small mb-1">رصيد تركيزك الكلي</div>
            <div id="studyMyTotalDisplay" class="fs-4 fw-bold text-success">${(myTotalMins / 60).toFixed(1)} ساعة</div>
            <div class="text-muted" style="font-size:0.74rem;">(${myTotalMins} دقيقة منجزة)</div>
          </div>
        </div>
        <div class="col-md-7">
          <div class="p-3 bg-white border rounded-4 h-100">
            <div class="fw-bold small text-primary mb-2">
              <i class="bi bi-trophy-fill text-warning me-1"></i> لوحة شرف أكثر الطلاب التزاماً
            </div>
            <div id="studyLeaderboardBox">${buildLeaderboardHtml()}</div>
          </div>
        </div>
      </div>`;

    openToolModal(
      '<i class="bi bi-stopwatch-fill text-warning me-2"></i> غرفة الدراسة والتركيز (Pomodoro)',
      bodyHtml,
    );

    const fmt = (s) =>
      String(Math.floor(s / 60)).padStart(2, "0") +
      ":" +
      String(s % 60).padStart(2, "0");

    const syncClock = () => {
      const el = document.getElementById("studyRoomClock");
      if (el) el.textContent = fmt(Math.max(0, remainingSecs));
    };

    const stopInterval = () => {
      if (_activeTimerInterval) {
        clearInterval(_activeTimerInterval);
        _activeTimerInterval = null;
      }
      running = false;
      const btn = document.getElementById("btnStudyStartPause");
      if (btn) {
        btn.innerHTML = '<i class="bi bi-play-fill me-1"></i> متابعة التركيز';
      }
    };

    document.querySelectorAll(".study-preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopInterval();
        selectedMins = Number(btn.getAttribute("data-mins") || 25);
        remainingSecs = selectedMins * 60;
        syncClock();
        document.querySelectorAll(".study-preset-btn").forEach((b) => {
          b.classList.remove("btn-primary");
          b.classList.add("btn-outline-primary");
        });
        btn.classList.remove("btn-outline-primary");
        btn.classList.add("btn-primary");
        const startBtn = document.getElementById("btnStudyStartPause");
        if (startBtn) {
          startBtn.innerHTML =
            '<i class="bi bi-play-fill me-1"></i> ابدأ التركيز';
        }
      });
    });

    document
      .getElementById("btnStudyStartPause")
      ?.addEventListener("click", () => {
        if (running) {
          stopInterval();
          return;
        }
        running = true;
        const btn = document.getElementById("btnStudyStartPause");
        if (btn) {
          btn.innerHTML = '<i class="bi bi-pause-fill me-1"></i> إيقاف مؤقت';
        }

        _activeTimerInterval = setInterval(async () => {
          remainingSecs -= 1;
          syncClock();
          if (remainingSecs <= 0) {
            stopInterval();
            if (selectedMins >= 10) {
              await addStudyMinutes(selectedMins);
              const updatedStu = getStudent();
              const tot =
                (updatedStu && Number(updatedStu.studyMinutesTotal || 0)) ||
                getLocalStudyMins();
              const totEl = document.getElementById("studyMyTotalDisplay");
              if (totEl) totEl.textContent = (tot / 60).toFixed(1) + " ساعة";
              const lb = document.getElementById("studyLeaderboardBox");
              if (lb) lb.innerHTML = buildLeaderboardHtml();
            }
            if (window.SVU_EFFECTS?.launchConfetti) {
              window.SVU_EFFECTS.launchConfetti({ count: 60 });
            }
            if (typeof playNotificationSound === "function") {
              playNotificationSound("success");
            }
            if (typeof showToast === "function") {
              showToast(
                `أحسنت! أنهيت جلسة ${selectedMins} دقيقة بنجاح.`,
                "success",
              );
            }
            remainingSecs = selectedMins * 60;
            syncClock();
          }
        }, 1000);
      });

    document.getElementById("btnStudyReset")?.addEventListener("click", () => {
      stopInterval();
      remainingSecs = selectedMins * 60;
      syncClock();
      const startBtn = document.getElementById("btnStudyStartPause");
      if (startBtn) {
        startBtn.innerHTML =
          '<i class="bi bi-play-fill me-1"></i> ابدأ التركيز';
      }
    });
  }

  function compressSmallReceipt(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const maxW = 600;
          let w = img.width;
          let h = img.height;
          if (w > maxW) {
            h = Math.round((h * maxW) / w);
            w = maxW;
          }
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          c.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL("image/jpeg", 0.72));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }
  /* === نهاية الجزء 3 من 4 لملف svu-tools.js === */
  /* =========================================================
8. الأداة 7: ساحة «دوّر على شريك» (Partner Finder)
     ========================================================= */
  function openPartnerFinder(prefillCourse) {
    const stu = getStudent();
    if (!stu) {
      openToolModal(
        '<i class="bi bi-people-fill text-warning me-2"></i> ساحة «دوّر على شريك» (SVU)',
        `<div class="text-center py-4 px-2">
          <div class="mx-auto mb-3 rounded-4 d-flex align-items-center justify-content-center" style="width:68px;height:68px;background:rgba(20,184,166,0.14);">
            <i class="bi bi-person-lock fs-1 text-primary"></i>
          </div>
          <h6 class="fw-bold mb-2">ساحة الشركاء متاحة للطلاب المسجّلين فقط</h6>
          <p class="text-muted small mb-4">
            سجّل دخولك بحسابك الطلابي لتصفّح شركاء فرعك الدراسي أو نشر إعلان بحث عن شريك لوظائفك ومشاريعك.
          </p>
          <div class="d-grid d-sm-flex justify-content-center gap-2">
            <a href="auth.html?redirect=index.html" class="btn btn-accent fw-bold px-4 rounded-3">
              <i class="bi bi-box-arrow-in-left me-1"></i> تسجيل الدخول
            </a>
            <a href="auth.html?tab=register&redirect=index.html" class="btn btn-outline-primary fw-semibold px-4 rounded-3">
              <i class="bi bi-person-plus-fill me-1"></i> إنشاء حساب جديد
            </a>
          </div>
        </div>`,
        "modal-md",
      );
      return;
    }

    const cleanPrefill =
      typeof prefillCourse === "string" ? normCode(prefillCourse) : "";
    const lockedProg =
      (stu.program && SVU_PROGRAMS[stu.program] && stu.program) ||
      Object.keys(SVU_PROGRAMS || {})[0] ||
      "tic";
    const lockedProgName = SVU_PROGRAMS[lockedProg]?.name || lockedProg;

    const bodyHtml = `
      <div class="mb-3">
        <ul class="nav nav-pills nav-fill gap-2 p-1 bg-light rounded-3 border" role="tablist">
          <li class="nav-item">
            <button class="nav-link active fw-bold small" data-bs-toggle="pill" data-bs-target="#pfTabBrowse" type="button">
              <i class="bi bi-search me-1"></i> تصفّح الشركاء المتاحين
            </button>
          </li>
          <li class="nav-item">
            <button class="nav-link fw-bold small" data-bs-toggle="pill" data-bs-target="#pfTabPost" type="button">
              <i class="bi bi-plus-circle-fill me-1"></i> انشر إعلان بحث عن شريك
            </button>
          </li>
        </ul>
      </div>

      <div class="tab-content">
        <!-- تبويب 1: تصفح الإعلانات (مقيّد بفرع الطالب فقط) -->
        <div class="tab-pane fade show active" id="pfTabBrowse">
          <div class="row g-2 mb-3 align-items-center">
            <div class="col-md-5">
              <div class="form-control form-control-sm bg-light fw-bold text-primary d-flex align-items-center gap-1" title="فرعك الدراسي المثبّت">
                <i class="bi bi-lock-fill flex-shrink-0"></i>
                <span class="text-truncate">${esc(lockedProgName)}</span>
              </div>
            </div>
            <div class="col-md-7">
              <input type="text" id="pfFilterQuery" class="form-control form-control-sm" value="${esc(cleanPrefill)}" placeholder="ابحث برمز المادة (مثال: IPG203) أو نوع الوظيفة..." />
            </div>
          </div>
          <div id="pfPostsListWrap" class="d-flex flex-column gap-2" style="max-height:360px;overflow-y:auto;"></div>
        </div>

        <!-- تبويب 2: نشر إعلان جديد (مقيّد بفرع الطالب فقط) -->
        <div class="tab-pane fade" id="pfTabPost">
          <form id="pfCreateForm" class="p-3 bg-light rounded-4 border">
            <div class="row g-2 mb-2">
              <div class="col-md-6">
                <label class="form-label small fw-bold mb-1">الفرع الدراسي المثبّت</label>
                <input type="text" class="form-control form-control-sm fw-bold bg-white text-primary" value="${esc(lockedProgName)}" readonly disabled />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-bold mb-1">رمز المادة <span class="text-danger">*</span></label>
                <input type="text" id="pfNewCourse" class="form-control form-control-sm text-uppercase" dir="ltr" value="${esc(cleanPrefill)}" placeholder="مثال: IWB101" required />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-bold mb-1">نوع العمل المطلوب</label>
                <select id="pfNewWorkType" class="form-select form-select-sm">
                  <option value="وظيفة فصلية مشتركة">وظيفة فصلية مشتركة</option>
                  <option value="حلقة بحث جماعية">حلقة بحث جماعية</option>
                  <option value="مشروع تخرج">مشروع تخرج</option>
                  <option value="شريك مذاكرة وامتحانات">شريك مذاكرة وامتحانات</option>
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-bold mb-1">خصوصية التواصل</label>
                <select id="pfNewPrivacy" class="form-select form-select-sm">
                  <option value="request_only">طلب داخلي أولاً (إخفاء رقمي حتى أوافق)</option>
                  <option value="whatsapp_direct">إظهار زر واتساب مباشر لزملائي</option>
                </select>
              </div>
              <div class="col-12">
                <label class="form-label small fw-bold mb-1">تفاصيل إضافية (اختياري)</label>
                <textarea id="pfNewNote" class="form-control form-control-sm" rows="2" placeholder="مثال: أبحث عن شريك جاد لتقسيم العمل وإنهاء الوظيفة قبل الموعد..."></textarea>
              </div>
            </div>
            <div class="d-grid mt-3">
              <button type="submit" id="pfCreateSubmitBtn" class="btn btn-accent fw-bold rounded-3">
                <i class="bi bi-megaphone-fill me-1"></i> نشر الإعلان في الساحة
              </button>
            </div>
          </form>
        </div>
      </div>`;

    openToolModal(
      '<i class="bi bi-people-fill text-warning me-2"></i> ساحة «دوّر على شريك» (SVU)',
      bodyHtml,
    );

    const renderPosts = () => {
      const listEl = document.getElementById("pfPostsListWrap");
      if (!listEl || typeof SVU_V2_MANAGER === "undefined") return;

      const q = (document.getElementById("pfFilterQuery")?.value || "")
        .trim()
        .toLowerCase();
      const expiryDays = Number(SVU_CONFIG.partnerPostExpiryDays || 14);
      const cutoff = Date.now() - expiryDays * 24 * 60 * 60 * 1000;

      const posts = (SVU_V2_MANAGER.getCommunity().partnerPosts || []).filter(
        (p) => {
          const ts = new Date(p.createdAt || 0).getTime();
          if (ts && ts < cutoff) return false;
          if (p.program !== lockedProg) return false;
          if (q) {
            const hay =
              `${p.courseCode} ${p.workType} ${p.note} ${p.studentName}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        },
      );

      if (posts.length === 0) {
        listEl.innerHTML =
          '<div class="text-center text-muted small py-4 bg-light rounded-4 border">لا توجد إعلانات مطابقة حالياً — كن أول من ينشر إعلاناً!</div>';
        return;
      }

      listEl.innerHTML = posts
        .map((p) => {
          const pName = SVU_PROGRAMS[p.program]?.name || p.program || "";
          const isMine = stu && p.studentAccountId === stu.id;
          const alreadyReq =
            stu &&
            Array.isArray(p.requests) &&
            p.requests.some((r) => r.studentAccountId === stu.id);
          const cleanWa = String(p.phone || "").replace(/[^\d]/g, "");
          const waPhone =
            cleanWa.startsWith("09") && cleanWa.length === 10
              ? "963" + cleanWa.slice(1)
              : cleanWa;
          const waMsg = encodeURIComponent(
            `مرحباً ${p.studentName}، شفت إعلانك بساحة الشركاء في منصة المرشد الأكاديمي بخصوص مادة ${p.courseCode}.`,
          );

          let actionHtml = "";
          if (isMine) {
            const reqs = Array.isArray(p.requests) ? p.requests : [];
            actionHtml = `
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2 pt-2 border-top">
                <span class="badge bg-info bg-opacity-10 text-info">إعلانك • ${reqs.length} طلب انضمام</span>
                <button type="button" class="btn btn-sm btn-outline-danger py-0" data-pf-del="${esc(p.id)}">حذف إعلاني</button>
              </div>
              ${
                reqs.length > 0
                  ? `<div class="mt-2 p-2 bg-white border rounded-3 small">
                      <div class="fw-bold text-primary mb-1" style="font-size:0.74rem;">المهتمون بالشراكة معك:</div>
                      ${reqs
                        .map((r) => {
                          const rDigits = String(r.phone || "").replace(
                            /[^\d]/g,
                            "",
                          );
                          const rWa =
                            rDigits.startsWith("09") && rDigits.length === 10
                              ? "963" + rDigits.slice(1)
                              : rDigits;
                          return `<div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                            <span><strong>${esc(r.studentName)}</strong> (${esc(r.studentId || "")})</span>
                            ${rWa ? `<a href="https://wa.me/${rWa}" target="_blank" rel="noopener" class="btn btn-sm btn-success py-0 px-2" style="font-size:0.72rem;"><i class="bi bi-whatsapp me-1"></i>تواصل</a>` : ""}
                          </div>`;
                        })
                        .join("")}
                    </div>`
                  : ""
              }`;
          } else if (p.privacyMode === "whatsapp_direct" && waPhone) {
            actionHtml = `
              <div class="mt-2 pt-2 border-top text-end">
                <a href="https://wa.me/${waPhone}?text=${waMsg}" target="_blank" rel="noopener" class="btn btn-sm btn-success fw-bold rounded-3">
                  <i class="bi bi-whatsapp me-1"></i> تواصل مباشرة عبر واتساب
                </a>
              </div>`;
          } else {
            actionHtml = `
              <div class="mt-2 pt-2 border-top text-end">
                <button type="button" class="btn btn-sm ${alreadyReq ? "btn-secondary" : "btn-primary"} fw-bold rounded-3"
                  data-pf-join="${esc(p.id)}" ${alreadyReq ? "disabled" : ""}>
                  <i class="bi ${alreadyReq ? "bi-check2-all" : "bi-person-plus-fill"} me-1"></i>
                  ${alreadyReq ? "تم إرسال طلبك ✓" : "إرسال طلب شراكة"}
                </button>
              </div>`;
          }

          return `
            <div class="p-3 bg-light border rounded-4 small">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                <div>
                  <span class="badge bg-primary me-1" dir="ltr">${esc(p.courseCode)}</span>
                  <strong>${esc(p.workType)}</strong>
                </div>
                <span class="text-muted" style="font-size:0.72rem;">${typeof formatArabicDate === "function" ? formatArabicDate(p.createdAt) : ""}</span>
              </div>
              <div class="text-muted mb-1" style="font-size:0.76rem;">
                <i class="bi bi-person-fill me-1"></i>${esc(p.studentName)} • ${esc(pName)}
              </div>
              ${p.note ? `<div class="mt-1">${esc(p.note)}</div>` : ""}
              ${actionHtml}
            </div>`;
        })
        .join("");

      listEl.querySelectorAll("[data-pf-del]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          const id = btn.getAttribute("data-pf-del");
          try {
            if (typeof SVU_V2_MANAGER.deletePartnerPost === "function") {
              await SVU_V2_MANAGER.deletePartnerPost(id);
            } else {
              const next = (
                SVU_V2_MANAGER.getCommunity().partnerPosts || []
              ).filter((x) => x.id !== id);
              await SVU_V2_MANAGER.saveCommunity({ partnerPosts: next });
            }
            if (typeof showToast === "function") {
              showToast("تم حذف إعلانك من الساحة.", "info");
            }
          } finally {
            renderPosts();
          }
        });
      });

      listEl.querySelectorAll("[data-pf-join]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!stu) {
            return (
              typeof showToast === "function" &&
              showToast("سجّل دخولك أولاً لإرسال طلب شراكة.", "warning")
            );
          }
          btn.disabled = true;
          try {
            const postId = btn.getAttribute("data-pf-join");
            const postsAll = JSON.parse(
              JSON.stringify(SVU_V2_MANAGER.getCommunity().partnerPosts || []),
            );
            const target = postsAll.find((x) => x.id === postId);
            if (!target) return;
            if (!Array.isArray(target.requests)) target.requests = [];
            if (!target.requests.some((r) => r.studentAccountId === stu.id)) {
              target.requests.push({
                studentAccountId: stu.id,
                studentName: stu.fullName,
                studentId: stu.studentId,
                phone: stu.phone || "",
                at: new Date().toISOString(),
              });
              await SVU_V2_MANAGER.saveCommunity({ partnerPosts: postsAll });
              if (
                target.studentAccountId &&
                typeof SVU_NOTIFICATIONS !== "undefined"
              ) {
                SVU_NOTIFICATIONS.sendToStudents({
                  targetType: "student",
                  targetValue: target.studentAccountId,
                  category: "partner",
                  title: `طلب شراكة جديد لمادة ${target.courseCode}`,
                  message: `أبدى زميلك ${stu.fullName} اهتمامه بالشراكة معك — افتح ساحة «دوّر على شريك» للتواصل معه.`,
                  url: "index.html#academic-tools",
                });
              }
            }
            if (typeof playNotificationSound === "function") {
              playNotificationSound("success");
            }
            if (typeof showToast === "function") {
              showToast("تم إرسال طلب الشراكة وإشعار زميلك بنجاح!", "success");
            }
          } finally {
            renderPosts();
          }
        });
      });
    };

    document
      .getElementById("pfFilterQuery")
      ?.addEventListener("input", renderPosts);

    document
      .getElementById("pfCreateForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!stu) return;
        const submitBtn = document.getElementById("pfCreateSubmitBtn");
        const courseCode = normCode(
          document.getElementById("pfNewCourse")?.value,
        );
        const workType =
          document.getElementById("pfNewWorkType")?.value ||
          "وظيفة فصلية مشتركة";
        const privacyMode =
          document.getElementById("pfNewPrivacy")?.value || "request_only";
        const note = document.getElementById("pfNewNote")?.value.trim() || "";
        if (!courseCode) return;

        if (submitBtn) submitBtn.disabled = true;
        try {
          const postsAll = JSON.parse(
            JSON.stringify(SVU_V2_MANAGER.getCommunity().partnerPosts || []),
          );
          postsAll.unshift({
            id: "PRT-" + Date.now().toString(36),
            studentAccountId: stu.id,
            studentName: stu.fullName,
            studentId: stu.studentId,
            phone: stu.phone || "",
            program: lockedProg,
            courseCode,
            workType,
            privacyMode,
            note,
            requests: [],
            createdAt: new Date().toISOString(),
          });
          await SVU_V2_MANAGER.saveCommunity({ partnerPosts: postsAll });

          if (
            SVU_CONFIG.partnerNotifySameCourseAll !== false &&
            typeof SVU_NOTIFICATIONS !== "undefined"
          ) {
            SVU_NOTIFICATIONS.sendToStudents({
              targetType: "program",
              targetValue: lockedProg,
              category: "partner",
              title: `زميل يبحث عن شريك لمادة ${courseCode}`,
              message: `${workType} — افتح ساحة «دوّر على شريك» إذا كنت تدرس نفس المادة!`,
              url: "index.html#academic-tools",
            });
          }

          e.target.reset();
          if (typeof playNotificationSound === "function") {
            playNotificationSound("success");
          }
          if (typeof showToast === "function") {
            showToast(
              "تم نشر إعلانك في ساحة «دوّر على شريك» بنجاح!",
              "success",
            );
          }
          document.querySelector('[data-bs-target="#pfTabBrowse"]')?.click();
          renderPosts();
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });

    window.addEventListener("svu:v2-community-updated", renderPosts);
    registerModalCleanup(() => {
      window.removeEventListener("svu:v2-community-updated", renderPosts);
    });

    renderPosts();
  }

  /* =========================================================
9. الأداة 8: نظام «كروب الشلّة» والطلبات الجماعية (Group Orders)
     ========================================================= */
  function openGroupOrdersHub() {
    const stu = getStudent();
    const allowedKeys = Array.isArray(SVU_CONFIG.groupOrderAllowedServices)
      ? SVU_CONFIG.groupOrderAllowedServices
      : Object.keys(SVU_SERVICES || {});
    const allowedServices = Object.entries(SVU_SERVICES || {}).filter(
      ([k, s]) => s.active !== false && allowedKeys.includes(k),
    );
    const tiers =
      Array.isArray(SVU_CONFIG.groupOrderTiers) &&
      SVU_CONFIG.groupOrderTiers.length
        ? SVU_CONFIG.groupOrderTiers
        : [
            { members: 2, discountPercent: 10 },
            { members: 3, discountPercent: 15 },
            { members: 5, discountPercent: 20 },
          ];
    const todayIso = new Date().toISOString().split("T")[0];

    const bodyHtml = `
      <div class="alert alert-warning border-0 rounded-4 small mb-3">
        <i class="bi bi-people-fill me-1"></i>
        <strong>كيف يعمل «طلب الشلّة»؟</strong> أنشئ غرفة وشارك كودها مع رفاقك — كلما زاد العدد زاد الخصم تلقائياً (حتى <strong>${Math.max(...tiers.map((t) => Number(t.discountPercent || 0)))}%</strong>)، ويبدأ العمل فور تأكيد دفع الجميع!
      </div>

      ${
        !stu
          ? `<div class="alert alert-light border rounded-4 text-center small py-4">
              <i class="bi bi-person-lock fs-3 text-primary d-block mb-2"></i>
              يرجى <a href="auth.html" class="fw-bold">تسجيل الدخول</a> لإنشاء غرفة شلّة أو الانضمام لغرفة رفاقك.
            </div>`
          : `
        <ul class="nav nav-pills nav-fill gap-2 p-1 bg-light rounded-3 border mb-3" role="tablist">
          <li class="nav-item">
            <button class="nav-link active fw-bold small" data-bs-toggle="pill" data-bs-target="#grpTabMyRooms" type="button">
              <i class="bi bi-door-open-fill me-1"></i> غرفي والانضمام بكود
            </button>
          </li>
          <li class="nav-item">
            <button class="nav-link fw-bold small" data-bs-toggle="pill" data-bs-target="#grpTabCreate" type="button">
              <i class="bi bi-plus-circle-fill me-1"></i> إنشاء غرفة شلّة جديدة
            </button>
          </li>
        </ul>

        <div class="tab-content">
          <!-- تبويب 1: الانضمام بكود + غرفي -->
          <div class="tab-pane fade show active" id="grpTabMyRooms">
            <div class="input-group mb-3">
              <input type="text" id="grpJoinCodeInput" class="form-control fw-bold text-uppercase" dir="ltr" placeholder="أدخل كود غرفة الشلّة (مثال: GRP-4821)" />
              <button type="button" id="btnJoinGroupRoom" class="btn btn-primary fw-bold px-4">انضمام للغرفة</button>
            </div>
            <div id="grpMyRoomsWrap" class="d-flex flex-column gap-3"></div>
          </div>

          <!-- تبويب 2: إنشاء غرفة شلّة جديدة -->
          <div class="tab-pane fade" id="grpTabCreate">
            <form id="grpCreateForm" class="p-3 bg-light rounded-4 border">
              <div class="row g-2 mb-3">
                <div class="col-md-6">
                  <label class="form-label small fw-bold mb-1">الخدمة المطلوبة</label>
                  <select id="grpSrvSelect" class="form-select form-select-sm fw-bold">
                    ${allowedServices.map(([k, s]) => `<option value="${esc(k)}">${esc(s.name)} (${formatPrice(s.basePrice)})</option>`).join("")}
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold mb-1">عدد أفراد الشلّة والخصم</label>
                  <select id="grpTierSelect" class="form-select form-select-sm fw-bold text-success">
                    ${tiers.map((t) => `<option value="${t.members}" data-disc="${t.discountPercent}">${t.members} طلاب — خصم ${t.discountPercent}% لكل فرد</option>`).join("")}
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold mb-1">رمز المادة <span class="text-danger">*</span></label>
                  <input type="text" id="grpCourseInput" class="form-control form-control-sm text-uppercase" dir="ltr" placeholder="مثال: IPG204" required />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold mb-1">موعد التسليم المطلوب <span class="text-danger">*</span></label>
                  <input type="date" id="grpDeadlineInput" class="form-control form-control-sm" min="${todayIso}" required />
                </div>
                <div class="col-12">
                  <div id="grpPricePreviewBox" class="p-2 px-3 bg-white border rounded-3 small"></div>
                </div>
              </div>
              <div class="d-grid">
                <button type="submit" id="grpCreateSubmitBtn" class="btn btn-accent fw-bold rounded-3">
                  <i class="bi bi-people-fill me-1"></i> إنشاء الغرفة وتوليد كود الدعوة
                </button>
              </div>
            </form>
          </div>
        </div>`
      }`;

    openToolModal(
      '<i class="bi bi-people-fill text-warning me-2"></i> كروب الشلّة (خصومات جماعية)',
      bodyHtml,
    );

    if (!stu) return;

    const updateCreatePreview = () => {
      const srvKey = document.getElementById("grpSrvSelect")?.value;
      const tierEl = document.getElementById("grpTierSelect");
      const members = Number(tierEl?.value || 2);
      const disc = Number(
        tierEl?.selectedOptions?.[0]?.getAttribute("data-disc") || 10,
      );
      const base = Number(SVU_SERVICES[srvKey]?.basePrice || 0);
      const afterDiscPerPerson = Math.max(
        0,
        Math.round(base * (1 - disc / 100)),
      );
      const totalAll = afterDiscPerPerson * members;
      const box = document.getElementById("grpPricePreviewBox");
      if (box) {
        box.innerHTML = `حصة كل طالب بعد خصم <strong>${disc}%</strong>: <strong class="text-success">${formatPrice(afterDiscPerPerson)}</strong> • إجمالي الغرفة (${members} طلاب): <strong class="text-primary">${formatPrice(totalAll)}</strong>`;
      }
    };

    document
      .getElementById("grpSrvSelect")
      ?.addEventListener("change", updateCreatePreview);
    document
      .getElementById("grpTierSelect")
      ?.addEventListener("change", updateCreatePreview);
    updateCreatePreview();

    const renderMyRooms = () => {
      const wrap = document.getElementById("grpMyRoomsWrap");
      if (!wrap || typeof SVU_V2_MANAGER === "undefined") return;
      const rooms = (SVU_V2_MANAGER.getCommunity().groupOrders || []).filter(
        (g) =>
          g.creatorAccountId === stu.id ||
          (g.members || []).some((m) => m.studentAccountId === stu.id),
      );

      if (rooms.length === 0) {
        wrap.innerHTML =
          '<div class="text-center text-muted small py-4 bg-light rounded-4 border">لم تنضم لأي غرفة شلّة بعد — أدخل كود رفيقك أعلاه أو أنشئ غرفة جديدة.</div>';
        return;
      }

      wrap.innerHTML = rooms
        .map((g) => {
          const me = (g.members || []).find(
            (m) => m.studentAccountId === stu.id,
          );
          const share = Math.round(
            Number(g.totalPrice || 0) /
              Math.max(1, Number(g.targetMembers || 2)),
          );
          const stLbl =
            g.status === "activated"
              ? `تم تفعيل الطلب (${g.linkedOrderId || ""})`
              : g.status === "cancelled"
                ? "ملغية (مسترد للمحفظة)"
                : "بانتظار اكتمال الدفع";
          const stCls =
            g.status === "activated"
              ? "bg-success"
              : g.status === "cancelled"
                ? "bg-danger"
                : "bg-warning text-dark";

          const membersHtml = (g.members || [])
            .map((m) => {
              const b =
                m.paidStatus === "confirmed"
                  ? '<span class="badge bg-success">مؤكد ✓</span>'
                  : m.paidStatus === "submitted"
                    ? '<span class="badge bg-warning text-dark">قيد المراجعة</span>'
                    : '<span class="badge bg-secondary">بانتظار الدفع</span>';
              return `<div class="d-flex justify-content-between align-items-center py-1 border-bottom small"><span>${esc(m.studentName)}</span>${b}</div>`;
            })
            .join("");

          const payBoxHtml =
            g.status === "collecting" && me && me.paidStatus === "unpaid"
              ? `<div class="mt-2 p-2 bg-white border rounded-3">
                  <div class="small fw-bold text-primary mb-1">سدّد حصتك (${formatPrice(share)}) عبر شام كاش أو الهرم وأدخل رقم الإشعار:</div>
                  <div class="row g-1">
                    <div class="col-sm-6"><input type="text" id="grpPayRef_${esc(g.id)}" class="form-control form-control-sm" dir="ltr" placeholder="رقم الحوالة / الإشعار" /></div>
                    <div class="col-sm-6"><input type="file" id="grpPayImg_${esc(g.id)}" class="form-control form-control-sm" accept="image/*" /></div>
                    <div class="col-12 d-grid mt-1">
                      <button type="button" class="btn btn-success btn-sm fw-bold rounded-3" data-grp-submit-pay="${esc(g.id)}">
                        <i class="bi bi-send-check me-1"></i> إرسال إشعار دفعتي للمراجعة
                      </button>
                    </div>
                  </div>
                </div>`
              : "";

          return `
            <div class="p-3 bg-light border rounded-4 small">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div class="d-flex align-items-center gap-2">
                  <span class="badge bg-dark fs-6" dir="ltr">${esc(g.code)}</span>
                  <button type="button" class="btn btn-sm btn-outline-primary py-0" onclick="svuCopyText('${escJs(g.code)}','تم نسخ كود الشلّة!')">نسخ الكود</button>
                </div>
                <span class="badge ${stCls} rounded-pill">${esc(stLbl)}</span>
              </div>
              <div class="fw-bold mb-1">${esc(g.title || g.courseCode)}</div>
              <div class="text-muted mb-2" style="font-size:0.76rem;">
                الأعضاء: <strong>${(g.members || []).length}/${g.targetMembers}</strong> • خصم <strong>${g.discountPercent}%</strong> • حصة الفرد: <strong class="text-success">${formatPrice(share)}</strong>
              </div>
              ${membersHtml}
              ${payBoxHtml}
            </div>`;
        })
        .join("");

      wrap.querySelectorAll("[data-grp-submit-pay]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const gid = btn.getAttribute("data-grp-submit-pay");
          const ref = document.getElementById("grpPayRef_" + gid)?.value.trim();
          const file = document.getElementById("grpPayImg_" + gid)?.files?.[0];
          if (!ref && !file) {
            return (
              typeof showToast === "function" &&
              showToast("أدخل رقم الإشعار أو أرفق صورته أولاً.", "warning")
            );
          }
          btn.disabled = true;
          try {
            let receiptImage = "";
            if (file) {
              try {
                receiptImage = await compressSmallReceipt(file);
              } catch {}
            }
            const groups = JSON.parse(
              JSON.stringify(SVU_V2_MANAGER.getCommunity().groupOrders || []),
            );
            const grp = groups.find((x) => x.id === gid);
            const mem = grp?.members?.find(
              (m) => m.studentAccountId === stu.id,
            );
            if (!mem) return;
            mem.paidStatus = "submitted";
            mem.paymentRef = ref || "-";
            mem.receiptImage = receiptImage;
            mem.paidAt = new Date().toISOString();
            await SVU_V2_MANAGER.saveCommunity({ groupOrders: groups });
            if (typeof SVU_NOTIFICATIONS !== "undefined") {
              SVU_NOTIFICATIONS.addAdminLog({
                category: "group_order",
                title: `دفعة عضو بغرفة الشلّة ${grp.code}`,
                message: `أرسل الطالب ${stu.fullName} إشعار حصته (${ref || "صورة مرفقة"}).`,
                studentAccountId: stu.id,
              });
            }
            if (typeof playNotificationSound === "function") {
              playNotificationSound("success");
            }
            if (typeof showToast === "function") {
              showToast("تم إرسال إشعار حصتك للمراجعة بنجاح!", "success");
            }
          } finally {
            renderMyRooms();
          }
        });
      });
    };

    document
      .getElementById("btnJoinGroupRoom")
      ?.addEventListener("click", async (e) => {
        const joinBtn = e.currentTarget;
        const code = normCode(
          document.getElementById("grpJoinCodeInput")?.value,
        );
        if (!code) {
          return (
            typeof showToast === "function" &&
            showToast("أدخل كود الغرفة أولاً.", "warning")
          );
        }
        joinBtn.disabled = true;
        try {
          const groups = JSON.parse(
            JSON.stringify(SVU_V2_MANAGER.getCommunity().groupOrders || []),
          );
          const grp = groups.find((g) => normCode(g.code) === code);
          if (!grp) {
            return (
              typeof showToast === "function" &&
              showToast("لم يتم العثور على غرفة بهذا الكود.", "danger")
            );
          }
          if (grp.status !== "collecting") {
            return (
              typeof showToast === "function" &&
              showToast("هذه الغرفة لم تعد تستقبل أعضاء جدد.", "warning")
            );
          }
          if ((grp.members || []).some((m) => m.studentAccountId === stu.id)) {
            return (
              typeof showToast === "function" &&
              showToast("أنت منضم بالفعل لهذه الغرفة!", "info")
            );
          }
          if ((grp.members || []).length >= Number(grp.targetMembers || 2)) {
            return (
              typeof showToast === "function" &&
              showToast("اكتمل العدد المطلوب في هذه الغرفة.", "warning")
            );
          }
          grp.members.push({
            studentAccountId: stu.id,
            authUid: stu.authUid || "",
            studentName: stu.fullName,
            studentId: stu.studentId,
            phone: stu.phone || "",
            paidStatus: "unpaid",
            paymentRef: "",
            receiptImage: "",
          });
          await SVU_V2_MANAGER.saveCommunity({ groupOrders: groups });
          const inp = document.getElementById("grpJoinCodeInput");
          if (inp) inp.value = "";
          if (typeof playNotificationSound === "function") {
            playNotificationSound("success");
          }
          if (typeof showToast === "function") {
            showToast(`تم انضمامك لغرفة الشلّة ${grp.code} بنجاح!`, "success");
          }
          renderMyRooms();
        } finally {
          joinBtn.disabled = false;
        }
      });

    document
      .getElementById("grpCreateForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById("grpCreateSubmitBtn");
        const srvKey = document.getElementById("grpSrvSelect")?.value;
        const tierEl = document.getElementById("grpTierSelect");
        const targetMembers = Number(tierEl?.value || 2);
        const discountPercent = Number(
          tierEl?.selectedOptions?.[0]?.getAttribute("data-disc") || 10,
        );
        const courseCode = normCode(
          document.getElementById("grpCourseInput")?.value,
        );
        const deadline = document.getElementById("grpDeadlineInput")?.value;
        if (!srvKey || !courseCode || !deadline) return;

        if (submitBtn) submitBtn.disabled = true;
        try {
          const base = Number(SVU_SERVICES[srvKey]?.basePrice || 0);
          const perPerson = Math.max(
            0,
            Math.round(base * (1 - discountPercent / 100)),
          );
          const totalPrice = perPerson * targetMembers;
          const code = "GRP-" + Math.floor(1000 + Math.random() * 9000);

          const groups = JSON.parse(
            JSON.stringify(SVU_V2_MANAGER.getCommunity().groupOrders || []),
          );
          groups.unshift({
            id: "GORD-" + Date.now().toString(36),
            code,
            title: `${courseCode} — ${SVU_SERVICES[srvKey]?.name || srvKey}`,
            service: srvKey,
            program: stu.program || "tic",
            courseCode,
            deadline,
            targetMembers,
            discountPercent,
            totalPrice,
            status: "collecting",
            creatorAccountId: stu.id,
            creatorName: stu.fullName,
            members: [
              {
                studentAccountId: stu.id,
                authUid: stu.authUid || "",
                studentName: stu.fullName,
                studentId: stu.studentId,
                phone: stu.phone || "",
                paidStatus: "unpaid",
                paymentRef: "",
                receiptImage: "",
              },
            ],
            createdAt: new Date().toISOString(),
          });
          await SVU_V2_MANAGER.saveCommunity({ groupOrders: groups });

          if (typeof SVU_NOTIFICATIONS !== "undefined") {
            SVU_NOTIFICATIONS.addAdminLog({
              category: "group_order",
              title: `تم إنشاء غرفة شلّة جديدة (${code})`,
              message: `أنشأ الطالب ${stu.fullName} غرفة لـ ${targetMembers} طلاب لمادة ${courseCode}.`,
              studentAccountId: stu.id,
            });
          }

          e.target.reset();
          updateCreatePreview();
          if (typeof playNotificationSound === "function") {
            playNotificationSound("success");
          }
          if (typeof showToast === "function") {
            showToast(`تم إنشاء الغرفة بنجاح! الكود: ${code}`, "success");
          }
          document.querySelector('[data-bs-target="#grpTabMyRooms"]')?.click();
          renderMyRooms();
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });

    window.addEventListener("svu:v2-community-updated", renderMyRooms);
    registerModalCleanup(() => {
      window.removeEventListener("svu:v2-community-updated", renderMyRooms);
    });

    renderMyRooms();
  }

  /* =========================================================
10. الأداة 9: الإسعاف السريع لطلاب الجامعة الافتراضية
     ========================================================= */
  function openQuickLinks() {
    const links =
      typeof SVU_V2_MANAGER !== "undefined"
        ? SVU_V2_MANAGER.getContent().quickLinks || []
        : [];
    const bodyHtml =
      links.length === 0
        ? '<div class="text-center text-muted small py-4">لا توجد روابط مضافة حالياً.</div>'
        : `<div class="row g-2">
            ${links
              .map(
                (l) => `
              <div class="col-md-6">
                <a href="${esc(l.url)}" target="_blank" rel="noopener"
                  class="p-3 bg-light border rounded-4 text-decoration-none text-body d-flex align-items-center justify-content-between gap-2 h-100">
                  <div>
                    <div class="fw-bold small text-primary">
                      <i class="bi ${esc(l.icon || "bi-link-45deg")} me-1"></i>${esc(l.title)}
                    </div>
                    ${l.desc ? `<div class="text-muted mt-1" style="font-size:0.75rem;">${esc(l.desc)}</div>` : ""}
                  </div>
                  <i class="bi bi-box-arrow-up-left text-muted flex-shrink-0"></i>
                </a>
              </div>`,
              )
              .join("")}
          </div>`;

    openToolModal(
      '<i class="bi bi-bandaid-fill text-warning me-2"></i> الإسعاف السريع وروابط الجامعة الافتراضية',
      bodyHtml,
    );
  }

  /* =========================================================
11. مرشد اختيار الخدمة (30 ثانية) + جولة الضيف + البحث الموحّد + الثيمات
     ========================================================= */
  function openServiceQuiz() {
    const bodyHtml = `
      <div class="p-3 bg-light rounded-4 border mb-3">
        <div class="mb-3">
          <label class="form-label small fw-bold">1. ما الذي تحتاجه حالياً؟</label>
          <select id="quizGoalSel" class="form-select">
            <option value="assignment">حل وظيفة فصلية أو تطبيق عملي</option>
            <option value="research">حلقة بحث أو مشروع تخرج متكامل</option>
            <option value="gis">خريطة أو تحليل مكاني عبر ArcGIS</option>
            <option value="full">متابعة فصلية شاملة لكل موادي (A to Z)</option>
            <option value="registration">استشارة تسجيل أو مفاضلة أو تثبيت مواد</option>
          </select>
        </div>
        <div class="mb-3">
          <label class="form-label small fw-bold">2. هل الطلب لك وحدك أم مع مجموعة (شلّة)؟</label>
          <select id="quizGroupSel" class="form-select">
            <option value="solo">طلب فردي لي وحدي</option>
            <option value="group">نحن شلّة (طالبان أو أكثر) ونريد خصماً جماعياً</option>
          </select>
        </div>
        <div class="d-grid">
          <button type="button" id="btnRunServiceQuiz" class="btn btn-accent fw-bold rounded-3">
            <i class="bi bi-magic me-1"></i> اقترح لي الخيار الأنسب الآن
          </button>
        </div>
      </div>
      <div id="quizResultWrap"></div>`;

    openToolModal(
      '<i class="bi bi-compass-fill text-warning me-2"></i> مرشد اختيار الخدمة في 30 ثانية',
      bodyHtml,
      "modal-md",
    );

    document
      .getElementById("btnRunServiceQuiz")
      ?.addEventListener("click", () => {
        const goal = document.getElementById("quizGoalSel")?.value;
        const grp = document.getElementById("quizGroupSel")?.value;
        const wrap = document.getElementById("quizResultWrap");
        if (!wrap) return;

        if (grp === "group" && isFeat("groupOrders")) {
          wrap.innerHTML = `
            <div class="p-3 bg-success bg-opacity-10 border border-success rounded-4 text-center">
              <div class="fw-bold text-success mb-1">الخيار الأوفر لك: نظام «كروب الشلّة»!</div>
              <div class="small text-muted mb-3">أنشئ غرفة لرفاقك واحصلوا على خصم جماعي تلقائي يبدأ من 10% حتى 20%.</div>
              <button type="button" class="btn btn-success btn-sm fw-bold px-4 rounded-3" onclick="window.SVU_TOOLS.openGroupOrdersHub()">
                افتح كروب الشلّة الآن
              </button>
            </div>`;
          return;
        }

        const keys = Object.keys(SVU_SERVICES || {});
        let matchedKey = keys.find((k) => k === goal) || keys[0] || "";
        const kwMap = {
          gis: /gis|خرائط|خريطة/i,
          research: /بحث|تخرج|مشروع/i,
          full: /شامل|متابعة|a to z/i,
          registration: /تسجيل|مفاضلة|إرشاد/i,
          assignment: /وظيف|برمج/i,
        };
        if (kwMap[goal]) {
          const found = keys.find((k) =>
            kwMap[goal].test(SVU_SERVICES[k]?.name || ""),
          );
          if (found) matchedKey = found;
        }
        const srv = SVU_SERVICES[matchedKey];
        wrap.innerHTML = `
          <div class="p-3 bg-primary bg-opacity-10 border border-primary rounded-4 text-center">
            <div class="small text-muted mb-1">الخدمة الأنسب لك هي:</div>
            <h6 class="fw-bold text-primary mb-1">${esc(srv ? srv.name : "تقديم طلب خدمة")}</h6>
            ${srv ? `<div class="small fw-bold text-success mb-3">ابتداءً من ${formatDualPriceHtml(srv.basePrice)}</div>` : ""}
            <a href="order-request.html${matchedKey ? "?service=" + encodeURIComponent(matchedKey) : ""}" class="btn btn-accent fw-bold px-4 rounded-3">
              انتقل لتقديم الطلب الآن <i class="bi bi-arrow-left ms-1"></i>
            </a>
          </div>`;
      });
  }

  function openGuestPreview() {
    const bodyHtml = `
      <div class="row g-3 mb-3">
        <div class="col-md-6">
          <div class="p-3 bg-light border rounded-4 h-100">
            <div class="fw-bold text-primary small mb-1"><i class="bi bi-activity me-1"></i> متابعة حيّة لكل طلب</div>
            <div class="small text-muted">تتابع نسبة إنجاز عملك (25% ← 50% ← 75% ← 100%) مع شات مباشر مع المشرف وإشعارات فورية.</div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="p-3 bg-light border rounded-4 h-100">
            <div class="fw-bold text-success small mb-1"><i class="bi bi-wallet2 me-1"></i> محفظة ورتب ولاء VIP</div>
            <div class="small text-muted">كل طلب يرفع رتبتك ويعطيك خصماً دائماً تلقائياً، إضافة لمكافآت دعوة الأصدقاء وعجلة الحظ.</div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="p-3 bg-light border rounded-4 h-100">
            <div class="fw-bold text-warning-emphasis small mb-1"><i class="bi bi-tools me-1"></i> أدوات مجانية بالكامل</div>
            <div class="small text-muted">موادي هالفصل، حاسبة النجاح، شجرة الخطة الدراسية، محاكي الامتحان، دمج PDF، وغرفة التركيز بدون أي رسوم.</div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="p-3 bg-light border rounded-4 h-100">
            <div class="fw-bold text-info small mb-1"><i class="bi bi-shield-check me-1"></i> خصوصية وأمان كامل</div>
            <div class="small text-muted">ملفاتك وإشعاراتك محفوظة بحسابك الشخصي، مع فواتير رسمية وتحميل مباشر للحلول.</div>
          </div>
        </div>
      </div>
      <div class="d-flex flex-wrap justify-content-center gap-2">
        <a href="auth.html" class="btn btn-accent fw-bold px-4 rounded-3">
          <i class="bi bi-person-plus-fill me-1"></i> أنشئ حسابك المجاني الآن
        </a>
        <button type="button" class="btn btn-outline-primary rounded-3" onclick="window.SVU_TOOLS.openPassCalculator()">
          جرّب حاسبة العلامة الآن
        </button>
      </div>`;

    openToolModal(
      '<i class="bi bi-eye-fill text-warning me-2"></i> جولة سريعة داخل منصة المرشد الأكاديمي A+',
      bodyHtml,
    );
  }

  function openUnifiedSearch() {
    const bodyHtml = `
      <div class="input-group mb-3">
        <span class="input-group-text bg-light"><i class="bi bi-search text-primary"></i></span>
        <input type="text" id="uniSearchInput" class="form-control fw-semibold" placeholder="ابحث عن خدمة، أداة أكاديمية، سؤال شائع، أو رابط..." autocomplete="off" />
      </div>
      <div id="uniSearchResults" class="d-flex flex-column gap-2" style="max-height:360px;overflow-y:auto;"></div>`;

    openToolModal(
      '<i class="bi bi-search text-warning me-2"></i> البحث السريع الموحّد في المنصة',
      bodyHtml,
    );

    const runSearch = (rawQ) => {
      const box = document.getElementById("uniSearchResults");
      if (!box) return;
      const q = String(rawQ || "")
        .trim()
        .toLowerCase();
      const results = [];

      const quickTools = [
        {
          feat: "studyPlanMap",
          title: "موادي هالفصل (لوحة موادي السريعة)",
          fn: "openMySemesterHub",
        },
        {
          feat: "studyPlanMap",
          title: "شجرة المسار والخطة الدراسية",
          fn: "openStudyPlanMap",
        },
        {
          feat: "passCalculator",
          title: "حاسبة العلامة النهائية والنجاح",
          fn: "openPassCalculator",
        },
        {
          feat: "mofadalaRadar",
          title: "رادار المفاضلة والرسوم",
          fn: "openMofadalaRadar",
        },
        {
          feat: "mockExam",
          title: "محاكي الامتحان الرسمي",
          fn: "openMockExam",
        },
        { feat: "pdfTools", title: "دمج الصور إلى PDF", fn: "openPdfMerger" },
        {
          feat: "studyRoom",
          title: "غرفة الدراسة والتركيز",
          fn: "openStudyRoom",
        },
        {
          feat: "partnerFinder",
          title: "ساحة دوّر على شريك",
          fn: "openPartnerFinder",
        },
        {
          feat: "groupOrders",
          title: "كروب الشلّة والخصم الجماعي",
          fn: "openGroupOrdersHub",
        },
        {
          feat: "quickLinks",
          title: "الإسعاف السريع لـ SVU",
          fn: "openQuickLinks",
        },
      ];
      quickTools.forEach((t) => {
        if (!isFeat(t.feat)) return;
        if (!q || t.title.toLowerCase().includes(q)) {
          results.push({
            badge: "أداة",
            title: t.title,
            sub: "فتح الأداة التفاعلية فوراً",
            onClick: () => window.SVU_TOOLS[t.fn](),
          });
        }
      });

      Object.entries(SVU_SERVICES || {}).forEach(([k, s]) => {
        if (s.active === false) return;
        const hay = `${s.name} ${s.description || ""}`.toLowerCase();
        if (!q || hay.includes(q)) {
          results.push({
            badge: "خدمة",
            title: s.name,
            sub: formatPrice(s.basePrice),
            href: "order-request.html?service=" + encodeURIComponent(k),
          });
        }
      });

      if (typeof SVU_FAQS !== "undefined" && Array.isArray(SVU_FAQS)) {
        SVU_FAQS.forEach((f) => {
          const hay = `${f.question} ${f.answer}`.toLowerCase();
          if (q && hay.includes(q)) {
            results.push({
              badge: "سؤال شائع",
              title: f.question,
              sub:
                f.answer.slice(0, 110) + (f.answer.length > 110 ? "..." : ""),
              href: "#faq",
            });
          }
        });
      }

      if (results.length === 0) {
        box.innerHTML =
          '<div class="text-center text-muted small py-4">لا توجد نتائج مطابقة لبحثك.</div>';
        return;
      }

      box.innerHTML = results
        .slice(0, 14)
        .map((r, idx) =>
          r.href
            ? `<a href="${esc(r.href)}" class="p-2 px-3 bg-light border rounded-3 text-decoration-none text-body d-flex justify-content-between align-items-center gap-2 small" onclick="bootstrap.Modal.getInstance(document.getElementById('svuToolHostModal'))?.hide()">
                <div><span class="badge bg-primary me-1">${esc(r.badge)}</span><strong>${esc(r.title)}</strong><div class="text-muted" style="font-size:0.74rem;">${esc(r.sub)}</div></div>
                <i class="bi bi-arrow-left text-muted"></i>
              </a>`
            : `<button type="button" class="btn btn-light border text-start p-2 px-3 rounded-3 d-flex justify-content-between align-items-center gap-2 small" data-uni-idx="${idx}">
                <div><span class="badge bg-warning text-dark me-1">${esc(r.badge)}</span><strong>${esc(r.title)}</strong><div class="text-muted" style="font-size:0.74rem;">${esc(r.sub)}</div></div>
                <i class="bi bi-box-arrow-in-up-left text-primary"></i>
              </button>`,
        )
        .join("");

      box.querySelectorAll("[data-uni-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = results[Number(btn.getAttribute("data-uni-idx"))];
          item?.onClick?.();
        });
      });
    };

    const inp = document.getElementById("uniSearchInput");
    inp?.addEventListener("input", () => runSearch(inp.value));
    runSearch("");
    setTimeout(() => inp?.focus(), 200);
  }

  function openThemePicker() {
    if (
      window.SVU_EFFECTS &&
      typeof window.SVU_EFFECTS.openThemePicker === "function"
    ) {
      window.SVU_EFFECTS.openThemePicker();
      return;
    }

    const current = window.SVU_EFFECTS?.getTheme
      ? window.SVU_EFFECTS.getTheme()
      : "default";
    const themes = [
      {
        id: "default",
        name: "الكحلي والذهبي (الرسمي)",
        c1: "#0f2942",
        c2: "#f59e0b",
      },
      {
        id: "emerald",
        name: "الزمردي الأكاديمي",
        c1: "#0c5947",
        c2: "#10b981",
      },
      { id: "royal", name: "البنفسجي الملكي", c1: "#451a6e", c2: "#9333ea" },
      {
        id: "warm_read",
        name: "وضع القراءة الدافئ",
        c1: "#5c2812",
        c2: "#d97706",
      },
      {
        id: "midnight",
        name: "الليلي العميق (السماوي)",
        c1: "#13233b",
        c2: "#0ea5e9",
      },
    ];

    const bodyHtml = `
      <div class="small text-muted mb-3">اختر طابع الألوان المفضّل لديك — يُحفظ تلقائياً على جهازك:</div>
      <div class="d-flex flex-column gap-2">
        ${themes
          .map(
            (t) => `
          <div class="svu-theme-swatch ${current === t.id ? "is-active" : ""}" data-pick-theme="${t.id}">
            <div class="d-flex align-items-center gap-2">
              <span style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,${t.c1},${t.c2});display:inline-block;"></span>
              <span class="fw-bold small">${esc(t.name)}</span>
            </div>
            ${current === t.id ? '<i class="bi bi-check-circle-fill text-success"></i>' : ""}
          </div>`,
          )
          .join("")}
      </div>`;

    openToolModal(
      '<i class="bi bi-palette-fill text-warning me-2"></i> تخصيص ألوان المنصة',
      bodyHtml,
      "modal-sm",
    );

    document.querySelectorAll("[data-pick-theme]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.getAttribute("data-pick-theme");
        window.SVU_EFFECTS?.applyTheme?.(id, true);
        if (typeof showToast === "function") {
          showToast("تم تطبيق طابع الألوان الجديد بنجاح!", "success");
        }
        bootstrap.Modal.getInstance(
          document.getElementById("svuToolHostModal"),
        )?.hide();
      });
    });
  }

  /* =========================================================
12. التصويت الأسبوعي الحي + المساعد الذكي العائم (Smart Bot)
     ========================================================= */
  async function votePoll(pollId, optionId) {
    if (typeof SVU_V2_MANAGER === "undefined") return;
    const stu = getStudent();
    let voterKey = stu ? stu.id : "";
    if (!voterKey) {
      try {
        voterKey = localStorage.getItem("svu_guest_vid");
        if (!voterKey) {
          voterKey = "g_" + Math.random().toString(36).slice(2, 10);
          localStorage.setItem("svu_guest_vid", voterKey);
        }
        voterKey = "guest_" + voterKey;
      } catch {
        voterKey = "guest_tmp";
      }
    }

    const polls = JSON.parse(
      JSON.stringify(SVU_V2_MANAGER.getCommunity().polls || []),
    );
    const poll = polls.find((p) => p.id === pollId);
    if (!poll) return;
    if (!Array.isArray(poll.votedStudentIds)) poll.votedStudentIds = [];
    if (poll.votedStudentIds.includes(voterKey)) return;

    const opt = (poll.options || []).find((o) => o.id === optionId);
    if (!opt) return;
    opt.votes = Number(opt.votes || 0) + 1;
    poll.votedStudentIds.push(voterKey);

    await SVU_V2_MANAGER.saveCommunity({ polls });
    if (typeof playNotificationSound === "function") {
      playNotificationSound("success");
    }
    if (typeof showToast === "function") {
      showToast("تم تسجيل صوتك بنجاح! شكراً لمشاركتك.", "success");
    }
    renderReviewsAndPollsSection();
  }

  const SVU_AI_WORKER_URL = "https://svu-ai-bot.salman-abohasan10.workers.dev/";

  function formatBotReplyHtml(rawText) {
    return esc(rawText)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/^\s*[\*\-]\s+/gm, "• ")
      .replace(/\n/g, "<br>");
  }

  function initSmartBot() {
    const fab = document.getElementById("svuSmartBotFab");
    const panel = document.getElementById("svuSmartBotPanel");
    const closeBtn = document.getElementById("svuSmartBotCloseBtn");
    const body = document.getElementById("svuSmartBotBody");
    if (!fab || !panel || !body) return;

    let uiReady = false;
    let isSending = false;
    let chatHistory = [];

    const appendBubble = (role, text, isHtml) => {
      const box = document.getElementById("svuBotMessagesBox");
      if (!box) return null;

      const isUser = role === "user";
      const wrap = document.createElement("div");
      wrap.className =
        "d-flex mb-2 " +
        (isUser ? "justify-content-start" : "justify-content-end");

      const bubble = document.createElement("div");
      bubble.className = isUser
        ? "p-2 px-3 rounded-3 small bg-primary text-white"
        : "p-2 px-3 rounded-3 small bg-light border text-body";
      bubble.style.maxWidth = "88%";
      bubble.style.lineHeight = "1.6";
      bubble.innerHTML = isHtml ? text : formatBotReplyHtml(text);

      wrap.appendChild(bubble);
      box.appendChild(wrap);
      box.scrollTop = box.scrollHeight;
      return wrap;
    };

    const sendToGemini = async (rawQuestion) => {
      const question = String(rawQuestion || "").trim();
      if (!question || isSending) return;

      const inputEl = document.getElementById("svuBotChatInput");
      const sendBtn = document.getElementById("svuBotChatSendBtn");
      if (inputEl) inputEl.value = "";

      appendBubble("user", question, false);

      isSending = true;
      if (sendBtn) sendBtn.disabled = true;
      if (inputEl) inputEl.disabled = true;

      const typingEl = appendBubble(
        "model",
        '<span class="spinner-border spinner-border-sm text-primary me-1" style="width:0.75rem;height:0.75rem;"></span> جاري التفكير...',
        true,
      );

      try {
        const stu = getStudent();
        const progName =
          stu && stu.program
            ? SVU_PROGRAMS[stu.program]?.name || stu.program
            : "";

        const res = await fetch(SVU_AI_WORKER_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: question,
            studentProgram: progName,
            history: chatHistory.slice(-6),
          }),
        });

        const data = await res.json().catch(() => null);
        typingEl?.remove();

        if (res.ok && data && data.ok && data.reply) {
          appendBubble("model", data.reply, false);
          chatHistory.push(
            { role: "user", text: question },
            { role: "model", text: data.reply },
          );
          if (chatHistory.length > 10) chatHistory = chatHistory.slice(-10);
          if (typeof playNotificationSound === "function") {
            playNotificationSound("status");
          }
        } else {
          appendBubble(
            "model",
            (data && data.error) ||
              "تعذر الاتصال بالمساعد الذكي حالياً، حاول مرة أخرى بعد قليل.",
            false,
          );
        }
      } catch {
        typingEl?.remove();
        appendBubble(
          "model",
          "تعذر الاتصال بالسيرفر، تأكد من اتصالك بالإنترنت وحاول مجدداً.",
          false,
        );
      } finally {
        isSending = false;
        if (sendBtn) sendBtn.disabled = false;
        if (inputEl) {
          inputEl.disabled = false;
          inputEl.focus();
        }
      }
    };

    const renderBotContent = () => {
      if (uiReady) return;
      uiReady = true;

      const faqs =
        typeof SVU_V2_MANAGER !== "undefined"
          ? SVU_V2_MANAGER.getContent().smartBotFaqs || []
          : [];
      const waNum = String(
        (typeof SVU_CONFIG !== "undefined" && SVU_CONFIG.whatsappNumber) ||
          "963936460067",
      ).replace(/[^\d]/g, "");
      const stu = getStudent();
      const firstName = stu?.fullName ? stu.fullName.split(" ")[0] : "";

      body.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill" style="font-size:0.7rem;">
            <i class="bi bi-stars me-1"></i> مدعوم بالذكاء الاصطناعي
          </span>
          <button type="button" id="svuBotResetChatBtn" class="btn btn-link btn-sm text-muted text-decoration-none p-0" style="font-size:0.74rem;">
            <i class="bi bi-arrow-counterclockwise me-1"></i>محادثة جديدة
          </button>
        </div>

        <div id="svuBotMessagesBox" class="p-2 bg-white border rounded-3 mb-2" style="height:230px;overflow-y:auto;"></div>

        ${
          faqs.length > 0
            ? `<div class="d-flex flex-wrap gap-1 mb-2" id="svuBotQuickFaqs">
                ${faqs
                  .slice(0, 4)
                  .map(
                    (f, idx) => `
                  <button type="button" class="btn btn-light border btn-sm rounded-pill py-0 px-2 text-truncate" style="font-size:0.71rem;max-width:100%;" data-bot-q="${idx}">
                    ${esc(f.q)}
                  </button>`,
                  )
                  .join("")}
              </div>`
            : ""
        }

        <form id="svuBotChatForm" class="input-group input-group-sm mb-2">
          <input type="text" id="svuBotChatInput" class="form-control" maxlength="650"
            placeholder="اسألني عن SVU أو خدمات المنصة..." autocomplete="off" />
          <button type="submit" id="svuBotChatSendBtn" class="btn btn-primary fw-bold px-3">
            <i class="bi bi-send-fill"></i>
          </button>
        </form>

        <div class="d-flex gap-1">
          <button type="button" class="btn btn-accent btn-sm fw-bold rounded-3 flex-grow-1" style="font-size:0.74rem;"
            onclick="document.getElementById('svuSmartBotPanel').classList.add('d-none'); window.SVU_TOOLS.openPassCalculator()">
            <i class="bi bi-calculator me-1"></i> حاسبة النجاح
          </button>
          <a href="https://wa.me/${waNum}" data-wa-text="مرحباً، لدي استفسار عبر المساعد الذكي في منصة المرشد الأكاديمي A+" target="_blank" rel="noopener"
            class="btn btn-outline-success btn-sm fw-bold rounded-3 flex-grow-1 svu-wa-link" style="font-size:0.74rem;">
            <i class="bi bi-whatsapp me-1"></i> مشرف بشري
          </a>
        </div>`;

      const showWelcome = () => {
        const box = document.getElementById("svuBotMessagesBox");
        if (box) box.innerHTML = "";
        chatHistory = [];
        appendBubble(
          "model",
          `أهلاً بك${firstName ? " يا " + firstName : ""}! أنا **المرشد الذكي** لمنصة A+. اسألني أي شيء عن الجامعة الافتراضية أو خدمات المنصة.`,
          false,
        );
      };

      showWelcome();

      body.querySelectorAll("[data-bot-q]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = faqs[Number(btn.getAttribute("data-bot-q"))];
          if (!item) return;
          appendBubble("user", item.q, false);
          appendBubble("model", item.a, false);
        });
      });

      document
        .getElementById("svuBotChatForm")
        ?.addEventListener("submit", (e) => {
          e.preventDefault();
          const val = document.getElementById("svuBotChatInput")?.value;
          sendToGemini(val);
        });

      document
        .getElementById("svuBotResetChatBtn")
        ?.addEventListener("click", () => {
          if (!isSending) showWelcome();
        });
    };

    fab.addEventListener("click", () => {
      const opening = panel.classList.contains("d-none");
      panel.classList.toggle("d-none");
      if (opening) {
        renderBotContent();
        setTimeout(
          () => document.getElementById("svuBotChatInput")?.focus(),
          120,
        );
      }
    });

    closeBtn?.addEventListener("click", () => panel.classList.add("d-none"));
  }

  /* =========================================================
13. التهيئة التلقائية وتصدير الواجهة SVU_TOOLS
     ========================================================= */
  window.SVU_TOOLS = {
    renderHomeV2Sections,
    renderHomeSemesterHub,
    openMySemesterHub,
    toggleEnrolledCourseQuick,
    openPassCalculator,
    openMofadalaRadar,
    openStudyPlanMap,
    openMockExam,
    openPdfMerger,
    openStudyRoom,
    openPartnerFinder,
    openGroupOrdersHub,
    openQuickLinks,
    openServiceQuiz,
    openGuestPreview,
    openUnifiedSearch,
    openThemePicker,
    openZoomImage: openHomeZoomImage,
    votePoll,
  };

  async function bootTools() {
    initSmartBot();
    if (typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready) {
      await SVU_CLOUD.ready;
    }
    renderHomeV2Sections();

    [
      "svu:catalog-updated",
      "svu:v2-content-updated",
      "svu:v2-exams-updated",
      "svu:v2-portfolio-updated",
      "svu:v2-community-updated",
      "svu:orders-updated",
      "svu:students-updated",
      "svu:auth-state-ready",
    ].forEach((evt) => {
      window.addEventListener(evt, renderHomeV2Sections);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootTools);
  } else {
    bootTools();
  }
})();
/* === نهاية ملف assets/js/svu-tools.js (v2.4 الكامل) === */
