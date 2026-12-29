/* =========================================================
   منصة المرشد الأكاديمي A+ (SVU) — محرك الأجواء والثيمات الشاملة
   الملف: assets/js/svu-effects.js (v2.4.1 - شجرة رأس السنة داخل بانر التهنئة)
   ========================================================= */

(function () {
  "use strict";

  const REDUCED_MOTION_KEY = "svu_user_reduced_motion_v1";
  const THEME_STORAGE_KEY = "svu_user_theme_v1";
  const ADMIN_THEME_STORAGE_KEY = "svu_admin_theme_v1";

  const FALLBACK_THEMES = [
    {
      id: "default",
      label: "الكحلي والذهبي (الرسمي)",
      primary: "#0f2942",
      accent: "#f59e0b",
    },
    {
      id: "emerald",
      label: "الزمردي الأكاديمي",
      primary: "#0c5947",
      accent: "#10b981",
    },
    {
      id: "royal",
      label: "البنفسجي الملكي",
      primary: "#451a6e",
      accent: "#9333ea",
    },
    {
      id: "warm_read",
      label: "وضع القراءة الدافئ",
      primary: "#5c2812",
      accent: "#d97706",
    },
    {
      id: "midnight",
      label: "الليلي العميق (السماوي)",
      primary: "#13233b",
      accent: "#0ea5e9",
    },
  ];

  let _seasonCanvas = null;
  let _seasonCtx = null;
  let _seasonRaf = null;
  let _particles = [];
  let _currentSeason = "none";
  let _currentIntensity = "medium";
  let _mouseX = 0.5;
  let _mouseY = 0.5;
  let _confettiRaf = null;
  let _revealObserver = null;
  let _listenersBound = false;
  let _skyClockInterval = null;

  /* =========================================================
1. اكتشاف الصفحة الحالية والتحقق من إعدادات لوحة التحكم
     ========================================================= */
  function detectPageKey() {
    const attr = document.body && document.body.getAttribute("data-svu-page");
    if (attr) return attr;
    const p = String(window.location.pathname || "").toLowerCase();
    if (p.includes("admin")) return "admin";
    if (p.includes("download")) return "download";
    if (
      p.includes("student") ||
      p.includes("order") ||
      p.includes("auth") ||
      p.includes("tools") ||
      p.includes("profile")
    ) {
      return "student";
    }
    return "home";
  }

  function isAdminContext() {
    return (
      detectPageKey() === "admin" ||
      Boolean(document.getElementById("adminLockScreen"))
    );
  }

  function isFeatureOn(key) {
    if (typeof SVU_FEATURES !== "undefined" && SVU_FEATURES.isEnabled) {
      return SVU_FEATURES.isEnabled(key);
    }
    return true;
  }

  function isUserReducedMotion() {
    try {
      return localStorage.getItem(REDUCED_MOTION_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function setUserReducedMotion(paused) {
    try {
      localStorage.setItem(REDUCED_MOTION_KEY, paused ? "1" : "0");
    } catch (e) {}
    document.body.classList.toggle("svu-reduced-motion", Boolean(paused));
    updateMotionToggleBtn();
    if (paused) {
      stopSeasonLoop();
    } else {
      syncSeasonFromConfig();
    }
  }

  function shouldRunSeasonOnThisPage() {
    if (!isFeatureOn("seasonsEngine")) return false;
    if (typeof SVU_CONFIG === "undefined") return false;
    const effect = SVU_CONFIG.seasonEffect || "none";
    if (effect === "none") return false;
    const pageKey = detectPageKey();
    const applyMap = SVU_CONFIG.seasonApplyTo || {};
    if (typeof applyMap[pageKey] === "boolean") {
      return applyMap[pageKey];
    }
    return true;
  }

  /* =========================================================
2. زر «تخفيف الحركة» للمستخدم بالزاوية
     ========================================================= */
  function ensureMotionToggleBtn() {
    let btn = document.getElementById("svuMotionToggleBtn");
    if (btn) return btn;
    btn = document.createElement("button");
    btn.id = "svuMotionToggleBtn";
    btn.type = "button";
    btn.setAttribute("aria-label", "تفعيل أو إيقاف المؤثرات البصرية");
    btn.addEventListener("click", function () {
      const nextPaused = !isUserReducedMotion();
      setUserReducedMotion(nextPaused);
      if (typeof showToast === "function") {
        showToast(
          nextPaused
            ? "تم إيقاف المؤثرات البصرية لوضع هادئ وموفّر للبطارية."
            : "تم إعادة تشغيل الأجواء التفاعلية بنجاح!",
          "info",
        );
      }
    });
    document.body.appendChild(btn);
    return btn;
  }

  function updateMotionToggleBtn() {
    const activeSeason = shouldRunSeasonOnThisPage();
    const existing = document.getElementById("svuMotionToggleBtn");
    if (!activeSeason) {
      if (existing) existing.style.display = "none";
      return;
    }
    const btn = existing || ensureMotionToggleBtn();
    btn.style.display = "inline-flex";
    const paused = isUserReducedMotion();
    btn.classList.toggle("is-paused", paused);
    btn.title = paused
      ? "تشغيل المؤثرات والأجواء التفاعلية"
      : "تخفيف الحركة وإيقاف المؤثرات";
    btn.innerHTML = paused
      ? '<i class="bi bi-pause-circle"></i>'
      : _currentSeason === "new_year"
        ? '<i class="bi bi-stars"></i>'
        : '<i class="bi bi-snow2"></i>';
  }

  /* =========================================================
3. محرك الأجواء والمواسم الحيّة (10 أنماط شاملة موسم رأس السنة)
     ========================================================= */
  function ensureSeasonCanvas() {
    if (_seasonCanvas && document.body.contains(_seasonCanvas)) {
      return _seasonCanvas;
    }
    _seasonCanvas = document.createElement("canvas");
    _seasonCanvas.id = "svuSeasonCanvas";
    document.body.appendChild(_seasonCanvas);
    _seasonCtx = _seasonCanvas.getContext("2d");
    resizeSeasonCanvas();
    return _seasonCanvas;
  }

  function resizeSeasonCanvas() {
    if (!_seasonCanvas) return;
    _seasonCanvas.width = window.innerWidth;
    _seasonCanvas.height = window.innerHeight;
  }

  function getFestiveYearNumber() {
    const now = new Date();
    return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
  }

  function ensureBannerTreeStyles() {
    if (document.getElementById("svuBannerTreeInlineStyle")) return;
    const st = document.createElement("style");
    st.id = "svuBannerTreeInlineStyle";
    st.textContent =
      ".svu-sky-banner.has-ny-tree{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;}" +
      ".svu-sky-banner.has-ny-tree .svu-sky-main-group{flex:1 1 0;min-width:0;}" +
      ".svu-ny-tree-in-banner{position:relative;z-index:2;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;user-select:none;padding:2px 4px;border-radius:14px;transition:transform 0.22s cubic-bezier(0.22,1,0.36,1),filter 0.22s ease;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.35));}" +
      ".svu-ny-tree-in-banner:hover{transform:translateY(-2px) scale(1.05);}" +
      ".svu-ny-tree-in-banner:active,.svu-ny-tree-in-banner.is-sparkling{transform:scale(1.12);filter:drop-shadow(0 0 14px rgba(253,224,71,0.75));}" +
      ".svu-ny-tree-in-banner svg{width:54px;height:62px;display:block;overflow:visible;}" +
      ".svu-ny-tree-in-banner .svu-ny-tree-badge{margin-top:-4px;font-size:0.62rem;font-weight:800;line-height:1.2;padding:2px 8px;border-radius:999px;background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fef08a;border:1px solid rgba(253,224,71,0.65);box-shadow:0 2px 6px rgba(0,0,0,0.28);white-space:nowrap;}" +
      "@media (max-width:767.98px){.svu-sky-banner.has-ny-tree .svu-sky-clock-wrap{order:3;margin-inline:auto;}}" +
      "@media (min-width:768px){.svu-ny-tree-in-banner svg{width:60px;height:68px;}.svu-sky-banner.has-ny-tree .svu-sky-clock-wrap{order:2;}.svu-sky-banner.has-ny-tree .svu-ny-tree-in-banner{order:3;}}";
    document.head.appendChild(st);
  }

  function createBannerNewYearTreeEl() {
    ensureBannerTreeStyles();
    const yearNum = getFestiveYearNumber();
    const widget = document.createElement("div");
    widget.className = "svu-ny-tree-in-banner";
    widget.setAttribute("role", "button");
    widget.setAttribute("tabindex", "0");
    widget.setAttribute("title", "اضغط للاحتفال بالعام الجديد " + yearNum);
    widget.setAttribute("aria-label", "شجرة رأس السنة التفاعلية");

    widget.innerHTML =
      '<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      "  <defs>" +
      '    <linearGradient id="svuTreeGrad1" x1="0" y1="0" x2="0" y2="1">' +
      '      <stop offset="0%" stop-color="#22c55e" />' +
      '      <stop offset="100%" stop-color="#14532d" />' +
      "    </linearGradient>" +
      '    <linearGradient id="svuTreeGrad2" x1="0" y1="0" x2="0" y2="1">' +
      '      <stop offset="0%" stop-color="#16a34a" />' +
      '      <stop offset="100%" stop-color="#052e16" />' +
      "    </linearGradient>" +
      '    <linearGradient id="svuStarGrad" x1="0" y1="0" x2="1" y2="1">' +
      '      <stop offset="0%" stop-color="#fef08a" />' +
      '      <stop offset="100%" stop-color="#f59e0b" />' +
      "    </linearGradient>" +
      "  </defs>" +
      // جذع الشجرة
      '  <rect x="43" y="96" width="14" height="16" rx="3" fill="#78350f" />' +
      '  <rect x="45" y="96" width="4" height="16" rx="2" fill="#92400e" opacity="0.6" />' +
      // الطبقة السفلية
      '  <path d="M50 56 L14 98 Q50 104 86 98 Z" fill="url(#svuTreeGrad2)" />' +
      '  <path d="M22 92 Q50 97 78 92" fill="none" stroke="rgba(224,242,254,0.55)" stroke-width="2.2" stroke-linecap="round" />' +
      // الطبقة الوسطى
      '  <path d="M50 38 L21 75 Q50 81 79 75 Z" fill="url(#svuTreeGrad1)" />' +
      '  <path d="M28 70 Q50 75 72 70" fill="none" stroke="rgba(253,224,71,0.55)" stroke-width="1.8" stroke-dasharray="3 4" stroke-linecap="round" />' +
      // الطبقة العلوية
      '  <path d="M50 20 L29 52 Q50 57 71 52 Z" fill="url(#svuTreeGrad1)" />' +
      '  <path d="M35 47 Q50 51 65 47" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.8" stroke-linecap="round" />' +
      // نجمة القمة
      '  <polygon class="svu-ny-star" points="50,5 53.2,12 60.8,12.8 55,17.6 56.7,25 50,21 43.3,25 45,17.6 39.2,12.8 46.8,12" fill="url(#svuStarGrad)" />' +
      // أضواء الزينة المتلألئة
      '  <circle class="svu-ny-bulb b1" cx="44" cy="40" r="2.8" fill="#ef4444" style="color:#ef4444" />' +
      '  <circle class="svu-ny-bulb b2" cx="57" cy="44" r="2.6" fill="#fde047" style="color:#fde047" />' +
      '  <circle class="svu-ny-bulb b3" cx="37" cy="63" r="3" fill="#38bdf8" style="color:#38bdf8" />' +
      '  <circle class="svu-ny-bulb b4" cx="51" cy="60" r="2.8" fill="#f59e0b" style="color:#f59e0b" />' +
      '  <circle class="svu-ny-bulb b1" cx="63" cy="66" r="2.9" fill="#ef4444" style="color:#ef4444" />' +
      '  <circle class="svu-ny-bulb b2" cx="30" cy="86" r="3.1" fill="#fde047" style="color:#fde047" />' +
      '  <circle class="svu-ny-bulb b3" cx="46" cy="83" r="3.1" fill="#ec4899" style="color:#ec4899" />' +
      '  <circle class="svu-ny-bulb b4" cx="60" cy="88" r="3" fill="#38bdf8" style="color:#38bdf8" />' +
      '  <circle class="svu-ny-bulb b1" cx="72" cy="84" r="2.8" fill="#22c55e" style="color:#22c55e" />' +
      // هدايا صغيرة أسفل الشجرة
      '  <rect x="24" y="102" width="14" height="10" rx="2" fill="#dc2626" />' +
      '  <rect x="30" y="102" width="2.5" height="10" fill="#fde047" />' +
      '  <rect x="62" y="103" width="13" height="9" rx="2" fill="#2563eb" />' +
      '  <rect x="67.5" y="103" width="2.5" height="9" fill="#f59e0b" />' +
      "</svg>" +
      '<span class="svu-ny-tree-badge">' +
      yearNum +
      " ✨</span>";

    const celebrateTree = function () {
      widget.classList.add("is-sparkling");
      setTimeout(function () {
        widget.classList.remove("is-sparkling");
      }, 420);

      const rect = widget.getBoundingClientRect();
      launchConfetti({
        count: 68,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        colors: ["#fde047", "#ef4444", "#22c55e", "#38bdf8", "#ffffff"],
      });

      if (typeof svuVibrate === "function") svuVibrate([18, 28, 18]);
      if (typeof showToast === "function") {
        showToast(
          "كل عام وأنت بألف خير! نتمنى لك عام " +
            yearNum +
            " مليئاً بالتفوق والنجاح في SVU 🎄✨",
          "success",
          "عام جديد سعيد",
        );
      }
    };

    widget.addEventListener("click", celebrateTree);
    widget.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        celebrateTree();
      }
    });

    return widget;
  }

  function renderNewYearTreeWidget(season) {
    // إزالة أي شجرة عائمة قديمة بالزاوية نهائياً
    const legacyFloating = document.getElementById("svuNewYearTreeWidget");
    if (legacyFloating) legacyFloating.remove();

    const banners = document.querySelectorAll(".svu-sky-banner");
    const shouldShow = season === "new_year" && !isUserReducedMotion();

    banners.forEach(function (banner) {
      const existing = banner.querySelector(".svu-ny-tree-in-banner");
      if (!shouldShow) {
        if (existing) existing.remove();
        banner.classList.remove("has-ny-tree");
        return;
      }

      banner.classList.add("has-ny-tree");
      if (!existing) {
        const treeEl = createBannerNewYearTreeEl();
        const clockWrap = banner.querySelector(".svu-sky-clock-wrap");
        if (clockWrap) {
          banner.insertBefore(treeEl, clockWrap);
        } else {
          banner.appendChild(treeEl);
        }
      }
    });
  }

  function renderSeasonTopDecor(season) {
    let wrap = document.getElementById("svuSeasonDecorTop");

    if (season === "new_year" && !isUserReducedMotion()) {
      if (!wrap) {
        wrap = document.createElement("div");
        wrap.id = "svuSeasonDecorTop";
        document.body.appendChild(wrap);
      }
      const dotsCount = window.innerWidth < 600 ? 10 : 20;
      let dotsHtml = "";
      for (let i = 0; i < dotsCount; i++) {
        dotsHtml += '<span class="svu-ny-light-dot"></span>';
      }
      wrap.innerHTML = '<div class="svu-ny-garland">' + dotsHtml + "</div>";
      return;
    }

    const decorMap = {
      ramadan: [
        "bi-moon-stars-fill",
        "bi-lamp-fill",
        "bi-stars",
        "bi-lamp-fill",
        "bi-moon-stars-fill",
      ],
      christmas: [
        "bi-tree-fill",
        "bi-snow2",
        "bi-star-fill",
        "bi-snow2",
        "bi-tree-fill",
      ],
      eid: [
        "bi-balloon-heart-fill",
        "bi-stars",
        "bi-gift-fill",
        "bi-stars",
        "bi-balloon-heart-fill",
      ],
      graduation: [
        "bi-mortarboard-fill",
        "bi-award-fill",
        "bi-mortarboard-fill",
        "bi-stars",
        "bi-mortarboard-fill",
      ],
    };

    const icons = decorMap[season];
    if (!icons || isUserReducedMotion()) {
      if (wrap) wrap.remove();
      return;
    }

    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "svuSeasonDecorTop";
      document.body.appendChild(wrap);
    }

    const isMobile = window.innerWidth < 600;
    const shown = isMobile ? icons.slice(0, 3) : icons;
    wrap.innerHTML = shown
      .map(function (ic, i) {
        const stringH = 14 + (i % 2) * 14;
        return (
          '<div class="svu-decor-hang">' +
          '<span class="svu-decor-string" style="height:' +
          stringH +
          'px;"></span>' +
          '<i class="bi ' +
          ic +
          ' svu-decor-icon"></i>' +
          "</div>"
        );
      })
      .join("");
  }

  function getParticleCount(season, intensity) {
    const isMobile = window.innerWidth < 768;
    const mult = intensity === "high" ? 1.45 : intensity === "low" ? 0.55 : 1.0;
    const baseMap = {
      snow: isMobile ? 28 : 54,
      christmas: isMobile ? 28 : 52,
      new_year: isMobile ? 28 : 54,
      ramadan: isMobile ? 22 : 42,
      graduation: isMobile ? 26 : 48,
      tech: isMobile ? 22 : 44,
      autumn: isMobile ? 18 : 34,
      mofadala: isMobile ? 24 : 46,
      eid: isMobile ? 24 : 45,
    };
    return Math.max(10, Math.round((baseMap[season] || 36) * mult));
  }

  function createParticle(season, w, h, randomY) {
    const depth = 0.45 + Math.random() * 0.85;
    const base = {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -25 - Math.random() * 60,
      depth: depth,
      r: (1.8 + Math.random() * 3.4) * depth,
      vx: (Math.random() - 0.5) * 0.65,
      vy: (0.6 + Math.random() * 1.25) * depth,
      alpha: 0.45 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.03,
      color: "#ffffff",
      shape: "circle",
    };

    if (season === "snow") {
      base.color = "#ffffff";
      base.shape = "snow";
      base.r = (9 + Math.random() * 11) * depth;
      base.rotSpeed = (Math.random() - 0.5) * 0.025;
    } else if (season === "christmas") {
      const palette = ["#ffffff", "#ffffff", "#fde047", "#ef4444", "#22c55e"];
      base.color = palette[Math.floor(Math.random() * palette.length)];
      base.shape = base.color === "#ffffff" ? "snow" : "spark";
      if (base.shape === "snow") {
        base.r = (9 + Math.random() * 11) * depth;
        base.rotSpeed = (Math.random() - 0.5) * 0.025;
      }
    } else if (season === "new_year") {
      const roll = Math.random();
      if (roll < 0.46) {
        base.color = "#ffffff";
        base.shape = "snow";
        base.r = (8 + Math.random() * 10) * depth;
        base.vy = (0.48 + Math.random() * 0.95) * depth;
        base.rotSpeed = (Math.random() - 0.5) * 0.022;
      } else if (roll < 0.8) {
        const starPalette = ["#fde047", "#f59e0b", "#38bdf8", "#fef08a"];
        base.color =
          starPalette[Math.floor(Math.random() * starPalette.length)];
        base.shape = "star";
        base.r = 2.4 + Math.random() * 3.2;
        base.vy = (0.35 + Math.random() * 0.7) * depth;
      } else {
        const festPalette = ["#ef4444", "#22c55e", "#fbbf24"];
        base.color =
          festPalette[Math.floor(Math.random() * festPalette.length)];
        base.shape = "spark";
        base.r = 2.2 + Math.random() * 2.8;
        base.vy = (0.4 + Math.random() * 0.8) * depth;
      }
    } else if (season === "ramadan") {
      base.color = Math.random() > 0.35 ? "#fbbf24" : "#fef08a";
      base.vy = 0.25 + Math.random() * 0.5;
      base.shape = Math.random() > 0.7 ? "star" : "spark";
      base.r = 2 + Math.random() * 3.5;
    } else if (season === "graduation") {
      const palette = ["#f59e0b", "#fbbf24", "#38bdf8", "#f8fafc", "#a855f7"];
      base.color = palette[Math.floor(Math.random() * palette.length)];
      base.shape = "rect";
      base.r = 4 + Math.random() * 4;
    } else if (season === "autumn") {
      const palette = ["#f59e0b", "#ea580c", "#d97706", "#b45309", "#dc2626"];
      base.color = palette[Math.floor(Math.random() * palette.length)];
      base.shape = "leaf";
      base.r = 5 + Math.random() * 4.5;
      base.vy = 0.7 + Math.random() * 1.1;
    } else if (season === "tech") {
      base.color = Math.random() > 0.4 ? "#38bdf8" : "#f59e0b";
      base.vx = (Math.random() - 0.5) * 0.55;
      base.vy = (Math.random() - 0.5) * 0.55;
      base.y = Math.random() * h;
      base.r = 1.8 + Math.random() * 2.2;
      base.shape = "node";
    } else if (season === "mofadala") {
      base.color = Math.random() > 0.45 ? "#fde047" : "#38bdf8";
      base.y = randomY ? Math.random() * h : h + 15;
      base.vy = -(0.45 + Math.random() * 1.0);
      base.shape = "star";
      base.r = 2.2 + Math.random() * 3.2;
    } else if (season === "eid") {
      const palette = ["#f59e0b", "#ec4899", "#22c55e", "#38bdf8", "#a855f7"];
      base.color = palette[Math.floor(Math.random() * palette.length)];
      base.y = randomY ? Math.random() * h : h + 20;
      base.vy = -(0.55 + Math.random() * 1.15);
      base.shape = Math.random() > 0.4 ? "circle" : "star";
      base.r = 3 + Math.random() * 4;
    }

    return base;
  }

  function drawStar(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const a2 = a1 + (2 * Math.PI) / 10;
      ctx.lineTo(x + Math.cos(a1) * r, y + Math.sin(a1) * r);
      ctx.lineTo(x + Math.cos(a2) * (r * 0.45), y + Math.sin(a2) * (r * 0.45));
    }
    ctx.closePath();
    ctx.fill();
  }

  function stepSeasonLoop() {
    if (!_seasonCanvas || !_seasonCtx || document.hidden) {
      _seasonRaf = requestAnimationFrame(stepSeasonLoop);
      return;
    }

    const w = _seasonCanvas.width;
    const h = _seasonCanvas.height;
    const ctx = _seasonCtx;
    ctx.clearRect(0, 0, w, h);

    const wind = (_mouseX - 0.5) * 1.15;

    if (_currentSeason === "tech") {
      ctx.lineWidth = 0.8;
      for (let i = 0; i < _particles.length; i++) {
        for (let j = i + 1; j < _particles.length; j++) {
          const dx = _particles[i].x - _particles[j].x;
          const dy = _particles[i].y - _particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 115) {
            ctx.strokeStyle =
              "rgba(56, 189, 248," + ((1 - dist / 115) * 0.22).toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(_particles[i].x, _particles[i].y);
            ctx.lineTo(_particles[j].x, _particles[j].y);
            ctx.stroke();
          }
        }
      }
    }

    for (let i = 0; i < _particles.length; i++) {
      const p = _particles[i];
      p.phase += 0.02;
      p.rot += p.rotSpeed;

      if (_currentSeason === "tech") {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      } else {
        p.x += p.vx + Math.sin(p.phase) * 0.45 + wind * p.depth * 0.65;
        p.y += p.vy;

        if (p.vy > 0 && p.y > h + 30) {
          _particles[i] = createParticle(_currentSeason, w, h, false);
          continue;
        }
        if (p.vy < 0 && p.y < -30) {
          _particles[i] = createParticle(_currentSeason, w, h, false);
          continue;
        }
        if (p.x > w + 30) p.x = -25;
        if (p.x < -30) p.x = w + 25;
      }

      ctx.save();
      ctx.globalAlpha =
        p.shape === "spark"
          ? p.alpha * (0.55 + 0.45 * Math.sin(p.phase * 2.2))
          : p.alpha;
      ctx.fillStyle = p.color;

      if (p.shape === "snow") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.shadowColor = "rgba(186, 230, 253, 0.85)";
        ctx.shadowBlur = 6;
        ctx.font = Math.round(p.r) + "px 'Segoe UI Symbol', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("❄", 0, 0);
      } else if (p.shape === "rect") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.r / 2, -p.r * 0.35, p.r, p.r * 0.7);
      } else if (p.shape === "leaf") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === "star") {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        drawStar(ctx, p.x, p.y, p.r);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _seasonRaf = requestAnimationFrame(stepSeasonLoop);
  }

  function stopSeasonLoop() {
    if (_seasonRaf) {
      cancelAnimationFrame(_seasonRaf);
      _seasonRaf = null;
    }
    if (_seasonCtx && _seasonCanvas) {
      _seasonCtx.clearRect(0, 0, _seasonCanvas.width, _seasonCanvas.height);
    }
    const decor = document.getElementById("svuSeasonDecorTop");
    if (decor) decor.remove();
    renderNewYearTreeWidget("none");
    document.body.classList.remove("svu-season-snow", "svu-season-new_year");
  }

  function startSeason(season, intensity) {
    stopSeasonLoop();
    _currentSeason = season || "none";
    _currentIntensity = intensity || "medium";

    if (_currentSeason === "none" || isUserReducedMotion()) {
      updateMotionToggleBtn();
      return;
    }

    if (_currentSeason === "snow" || _currentSeason === "christmas") {
      document.body.classList.add("svu-season-snow");
    } else if (_currentSeason === "new_year") {
      document.body.classList.add("svu-season-new_year");
    }

    const canvas = ensureSeasonCanvas();
    renderSeasonTopDecor(_currentSeason);
    renderNewYearTreeWidget(_currentSeason);
    const count = getParticleCount(_currentSeason, _currentIntensity);
    _particles = [];
    for (let i = 0; i < count; i++) {
      _particles.push(
        createParticle(_currentSeason, canvas.width, canvas.height, true),
      );
    }
    updateMotionToggleBtn();
    _seasonRaf = requestAnimationFrame(stepSeasonLoop);
  }

  function syncSeasonFromConfig() {
    document.body.classList.toggle("svu-reduced-motion", isUserReducedMotion());
    if (!shouldRunSeasonOnThisPage()) {
      stopSeasonLoop();
      updateMotionToggleBtn();
      return;
    }
    const effect =
      (typeof SVU_CONFIG !== "undefined" && SVU_CONFIG.seasonEffect) || "none";
    const intensity =
      (typeof SVU_CONFIG !== "undefined" && SVU_CONFIG.seasonIntensity) ||
      "medium";
    startSeason(effect, intensity);
  }

  /* =========================================================
4. محرك قصاصات الاحتفال (Confetti Burst)
     ========================================================= */
  function launchConfetti(options) {
    if (isUserReducedMotion()) return;
    const opts = options || {};
    const count = Math.min(120, Number(opts.count || 65));
    const colors = opts.colors || [
      "#f59e0b",
      "#22c55e",
      "#38bdf8",
      "#ec4899",
      "#a855f7",
      "#fde047",
    ];

    let canvas = document.getElementById("svuConfettiCanvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "svuConfettiCanvas";
      document.body.appendChild(canvas);
    }
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d");

    const originX = typeof opts.x === "number" ? opts.x : canvas.width * 0.5;
    const originY = typeof opts.y === "number" ? opts.y : canvas.height * 0.45;

    const pieces = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8.5;
      pieces.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        w: 5 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        rotV: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
      });
    }

    if (_confettiRaf) cancelAnimationFrame(_confettiRaf);

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.vx *= 0.985;
        p.rot += p.rotV;
        p.life -= 0.014;
        if (p.life <= 0) continue;
        alive++;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive > 0) {
        _confettiRaf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.remove();
        _confettiRaf = null;
      }
    }
    _confettiRaf = requestAnimationFrame(frame);
  }

  /* =========================================================
5. ترويسة السماء المتفاعلة + الساعة الحيّة بالثواني والتاريخ (Sky Header)
     ========================================================= */
  function getSkyState() {
    const mode =
      typeof SVU_CONFIG !== "undefined" && SVU_CONFIG.skyHeaderMode
        ? SVU_CONFIG.skyHeaderMode
        : "auto";

    let key = mode;
    if (key === "auto") {
      if (
        shouldRunSeasonOnThisPage() &&
        typeof SVU_CONFIG !== "undefined" &&
        SVU_CONFIG.seasonEffect === "new_year"
      ) {
        key = "new_year";
      } else {
        const h = new Date().getHours();
        if (h >= 5 && h < 11) key = "morning";
        else if (h >= 11 && h < 17) key = "noon";
        else if (h >= 17 && h < 20) key = "sunset";
        else key = "night";
      }
    }

    const map = {
      morning: {
        cls: "sky-morning",
        icon: "bi-sunrise-fill",
        label: "صباح مشرق وموفّق",
        stars: false,
      },
      noon: {
        cls: "sky-noon",
        icon: "bi-sun-fill",
        label: "يوم دراسي مثمر",
        stars: false,
      },
      sunset: {
        cls: "sky-sunset",
        icon: "bi-sunset-fill",
        label: "مساء هادئ وجميل",
        stars: true,
      },
      night: {
        cls: "sky-night",
        icon: "bi-moon-stars-fill",
        label: "أمسية إنجاز وتركيز",
        stars: true,
      },
      winter: {
        cls: "sky-winter",
        icon: "bi-cloud-snow-fill",
        label: "أجواء شتوية دافئة",
        stars: true,
      },
      summer: {
        cls: "sky-summer",
        icon: "bi-brightness-high-fill",
        label: "أجواء صيفية مشرقة",
        stars: false,
      },
      new_year: {
        cls: "sky-newyear",
        icon: "bi-stars",
        label: "عام " + getFestiveYearNumber() + " سعيد ومليء بالتفوق",
        stars: true,
      },
    };
    return map[key] || map.night;
  }

  function formatSkyClockHtml(now) {
    const d = now || new Date();
    const days = [
      "الأحد",
      "الاثنين",
      "الثلاثاء",
      "الأربعاء",
      "الخميس",
      "الجمعة",
      "السبت",
    ];
    const pad = function (n) {
      return String(n).padStart(2, "0");
    };
    const h24 = d.getHours();
    const period = h24 >= 12 ? "م" : "ص";
    const h12 = h24 % 12 || 12;
    const timeDigits =
      pad(h12) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
    const dateDigits =
      pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear();

    return (
      '<span class="d-inline-flex align-items-center gap-1">' +
      '<i class="bi bi-clock text-warning"></i>' +
      '<span dir="ltr">' +
      timeDigits +
      "</span>" +
      "<span>" +
      period +
      "</span>" +
      "</span>" +
      '<span class="opacity-50">|</span>' +
      '<span class="d-inline-flex align-items-center gap-1">' +
      '<i class="bi bi-calendar3 text-warning"></i>' +
      "<span>" +
      days[d.getDay()] +
      "</span>" +
      '<span dir="ltr">' +
      dateDigits +
      "</span>" +
      "</span>"
    );
  }

  function startSkyLiveClock() {
    if (_skyClockInterval) return;
    _skyClockInterval = setInterval(function () {
      const clocks = document.querySelectorAll(".svu-sky-clock-wrap");
      if (!clocks.length) {
        clearInterval(_skyClockInterval);
        _skyClockInterval = null;
        return;
      }
      const html = formatSkyClockHtml(new Date());
      clocks.forEach(function (c) {
        c.innerHTML = html;
      });
    }, 1000);
  }

  function renderSkyHeader(target, options) {
    const el =
      typeof target === "string" ? document.getElementById(target) : target;
    if (!el) return;

    if (!isFeatureOn("skyHeader")) {
      el.innerHTML = "";
      el.classList.add("d-none");
      return;
    }

    el.classList.remove("d-none");
    const opts = options || {};
    const sky = getSkyState();
    const greeting =
      typeof getTimeGreeting === "function"
        ? getTimeGreeting(opts.name || "")
        : { fullText: opts.title || "أهلاً بك في منصتك" };

    el.innerHTML =
      '<div class="svu-sky-banner ' +
      sky.cls +
      '">' +
      (sky.stars ? '<div class="svu-sky-stars"></div>' : "") +
      '<div class="svu-sky-main-group d-flex align-items-center gap-2 position-relative" style="z-index:2;">' +
      '<span class="svu-sky-orb"><i class="bi ' +
      sky.icon +
      '"></i></span>' +
      '<div class="text-start">' +
      '<div class="fw-bold" style="font-size:0.9rem;">' +
      (opts.title || greeting.fullText) +
      "</div>" +
      '<div style="font-size:0.75rem;opacity:0.88;">' +
      (opts.subtitle || sky.label) +
      "</div></div></div>" +
      '<div class="svu-sky-clock-wrap position-relative" style="z-index:2;">' +
      formatSkyClockHtml(new Date()) +
      "</div></div>";

    const activeSeason =
      shouldRunSeasonOnThisPage() && typeof SVU_CONFIG !== "undefined"
        ? SVU_CONFIG.seasonEffect || _currentSeason
        : "none";
    renderNewYearTreeWidget(activeSeason);

    startSkyLiveClock();
  }

  /* =========================================================
6. نظام الثيمات الشامل (أيقونة ألوان واحدة موحّدة بلا تكرار)
     ========================================================= */
  function getThemesCatalog() {
    if (
      typeof SVU_THEMES_LIST !== "undefined" &&
      Array.isArray(SVU_THEMES_LIST) &&
      SVU_THEMES_LIST.length > 0
    ) {
      return SVU_THEMES_LIST;
    }
    return FALLBACK_THEMES;
  }

  function getActiveThemeStorageKey() {
    return isAdminContext() ? ADMIN_THEME_STORAGE_KEY : THEME_STORAGE_KEY;
  }

  function getTheme() {
    try {
      return localStorage.getItem(getActiveThemeStorageKey()) || "default";
    } catch (e) {
      return "default";
    }
  }

  function updateBrowserThemeColor(themeId) {
    const list = getThemesCatalog();
    const matched =
      list.find(function (t) {
        return t.id === themeId;
      }) || list[0];
    const color = (matched && matched.primary) || "#0f2942";
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", color);
  }

  function applyTheme(themeId, persistRemote) {
    const clean = String(themeId || "default");
    const allowed = isAdminContext() || isFeatureOn("customThemes");

    if (!allowed || clean === "default") {
      document.documentElement.removeAttribute("data-svu-theme");
      if (document.body) document.body.removeAttribute("data-svu-theme");
      updateBrowserThemeColor("default");
    } else {
      document.documentElement.setAttribute("data-svu-theme", clean);
      if (document.body) document.body.setAttribute("data-svu-theme", clean);
      updateBrowserThemeColor(clean);
    }

    try {
      localStorage.setItem(getActiveThemeStorageKey(), clean);
    } catch (e) {}

    if (
      persistRemote &&
      !isAdminContext() &&
      typeof SVU_AUTH !== "undefined" &&
      SVU_AUTH.getCurrentStudent &&
      SVU_AUTH.patchStudentFields
    ) {
      const stu = SVU_AUTH.getCurrentStudent();
      if (stu && stu.preferredTheme !== clean) {
        SVU_AUTH.patchStudentFields(stu.id, { preferredTheme: clean }).catch(
          function () {},
        );
      }
    }

    updateThemePickerTriggers(clean);
    window.dispatchEvent(
      new CustomEvent("svu:theme-changed", { detail: { theme: clean } }),
    );
  }

  function updateThemePickerTriggers(themeId) {
    const list = getThemesCatalog();
    const matched =
      list.find(function (t) {
        return t.id === themeId;
      }) || list[0];
    const accent = (matched && matched.accent) || "#f59e0b";

    document
      .querySelectorAll(".svu-theme-picker-trigger")
      .forEach(function (b) {
        const dot = b.querySelector(".svu-theme-swatch-dot");
        if (dot) dot.style.background = accent;
      });
  }

  function openThemePickerModal() {
    if (!isAdminContext() && !isFeatureOn("customThemes")) return;

    const themes = getThemesCatalog();
    const activeId = getTheme();

    let modalEl = document.getElementById("svuGlobalThemePickerModal");
    if (!modalEl) {
      modalEl = document.createElement("div");
      modalEl.id = "svuGlobalThemePickerModal";
      modalEl.className = "modal fade";
      modalEl.tabIndex = -1;
      modalEl.innerHTML =
        '<div class="modal-dialog modal-dialog-centered modal-sm" style="max-width:420px;">' +
        '<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">' +
        '<div class="modal-header bg-primary text-white border-0 py-3">' +
        '<h6 class="modal-title fw-bold mb-0"><i class="bi bi-palette-fill text-warning me-2"></i>اختر ألوان وثيم المنصة</h6>' +
        '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>' +
        "</div>" +
        '<div class="modal-body p-3">' +
        '<p class="small text-muted mb-3">يغيّر الثيم لون الخلفية، الشريط العلوي والسفلي، الأزرار، والتمويج بالكامل:</p>' +
        '<div id="svuGlobalThemeOptionsList" class="d-grid gap-2"></div>' +
        "</div></div></div>";
      document.body.appendChild(modalEl);
    }

    const listEl = document.getElementById("svuGlobalThemeOptionsList");
    if (listEl) {
      listEl.innerHTML = themes
        .map(function (t) {
          const selected = t.id === activeId;
          return (
            '<button type="button" class="btn text-start p-3 rounded-3 border d-flex align-items-center justify-content-between gap-2 svu-theme-opt-btn ' +
            (selected
              ? "border-2 border-primary bg-primary bg-opacity-10 fw-bold"
              : "bg-light") +
            '" data-theme-id="' +
            t.id +
            '">' +
            '<span class="d-flex align-items-center gap-2">' +
            '<span style="width:28px;height:28px;border-radius:10px;background:linear-gradient(135deg,' +
            t.primary +
            " 50%," +
            t.accent +
            ' 50%);border:2px solid rgba(0,0,0,0.12);flex-shrink:0;"></span>' +
            '<span class="small">' +
            t.label +
            "</span></span>" +
            (selected
              ? '<i class="bi bi-check-circle-fill text-success fs-5"></i>'
              : '<i class="bi bi-circle text-muted opacity-50"></i>') +
            "</button>"
          );
        })
        .join("");

      listEl.querySelectorAll(".svu-theme-opt-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const picked = btn.getAttribute("data-theme-id") || "default";
          applyTheme(picked, true);
          if (typeof svuVibrate === "function") svuVibrate(20);
          if (typeof showToast === "function") {
            const label =
              (
                themes.find(function (x) {
                  return x.id === picked;
                }) || {}
              ).label || "الثيم الجديد";
            showToast("تم تطبيق ثيم «" + label + "» بنجاح!", "success");
          }
          if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
            bootstrap.Modal.getOrCreateInstance(modalEl).hide();
          }
        });
      });
    }

    if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  }

  /* إزالة أي أيقونة ألوان مكرّرة داخل الأشرطة العلوية (مع إبقاء زر الوضع الليلي القمر/الشمس) */
  function removeDuplicatePaletteButtons(rootContainer) {
    if (!rootContainer) return;
    const buttons = rootContainer.querySelectorAll("button, a.btn");
    buttons.forEach(function (el) {
      if (el.classList.contains("svu-theme-picker-trigger")) return;
      if (
        el.id === "svuThemeToggleBtn" ||
        el.classList.contains("student-theme-toggle-btn")
      ) {
        return;
      }
      const hasPaletteIcon = Boolean(
        el.querySelector(
          'i[class*="bi-palette"], i[class*="bi-brush"], .bi-palette, .bi-palette-fill, .bi-palette2',
        ),
      );
      if (hasPaletteIcon) {
        el.remove();
      }
    });
  }

  function injectThemePickerButtons() {
    const allowed = isAdminContext() || isFeatureOn("customThemes");

    removeDuplicatePaletteButtons(document.querySelector(".navbar"));
    removeDuplicatePaletteButtons(document.querySelector(".svu-app-header"));
    removeDuplicatePaletteButtons(document.querySelector(".admin-topbar"));

    if (!allowed) {
      document
        .querySelectorAll(".svu-theme-picker-trigger")
        .forEach(function (el) {
          el.remove();
        });
      return;
    }

    // 1. في شريط الموبايل العلوي
    const mobileActions = document.querySelector(
      ".svu-app-header .svu-header-actions",
    );
    if (
      mobileActions &&
      !mobileActions.querySelector(".svu-theme-picker-trigger")
    ) {
      const mBtn = document.createElement("button");
      mBtn.type = "button";
      mBtn.className =
        "svu-icon-btn svu-theme-picker-trigger position-relative";
      mBtn.title = "تغيير ألوان وثيم المنصة";
      mBtn.innerHTML =
        '<i class="bi bi-palette-fill"></i>' +
        '<span class="svu-theme-swatch-dot" style="position:absolute;bottom:2px;left:2px;width:9px;height:9px;border-width:1px;"></span>';
      mBtn.addEventListener("click", openThemePickerModal);
      mobileActions.prepend(mBtn);
    }

    // 2. في الشريط العلوي للوحة التحكم (سطح المكتب)
    if (isAdminContext()) {
      const refreshBtn = document.getElementById("refreshAdminBtn");
      if (
        refreshBtn &&
        refreshBtn.parentElement &&
        !refreshBtn.parentElement.querySelector(".svu-theme-picker-trigger")
      ) {
        const aBtn = document.createElement("button");
        aBtn.type = "button";
        aBtn.className =
          "btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1 fw-semibold rounded-3 svu-theme-picker-trigger";
        aBtn.title = "تغيير ألوان وثيم لوحة التحكم";
        aBtn.innerHTML =
          '<i class="bi bi-palette-fill"></i><span class="d-none d-xl-inline">الثيم</span><span class="svu-theme-swatch-dot"></span>';
        aBtn.addEventListener("click", openThemePickerModal);
        refreshBtn.parentElement.insertBefore(aBtn, refreshBtn);
      }
    } else {
      // 3. في الناف بار لسطح المكتب (واجهة الطالب)
      const navArea = document.getElementById("navAuthArea");
      if (navArea && !navArea.querySelector(".svu-theme-picker-trigger")) {
        const dBtn = document.createElement("button");
        dBtn.type = "button";
        dBtn.className =
          "btn btn-outline-light px-2 py-1 d-flex align-items-center justify-content-center position-relative svu-theme-picker-trigger";
        dBtn.style.cssText = "width:38px;height:38px;";
        dBtn.title = "تغيير ألوان وثيم المنصة";
        dBtn.innerHTML =
          '<i class="bi bi-palette-fill"></i>' +
          '<span class="svu-theme-swatch-dot" style="position:absolute;bottom:3px;left:3px;width:9px;height:9px;border-width:1px;"></span>';
        dBtn.addEventListener("click", openThemePickerModal);
        navArea.prepend(dBtn);
      }
    }

    updateThemePickerTriggers(getTheme());
  }

  /* =========================================================
7. العدّاد التصاعدي المتدحرج (Rolling Counter Animation)
     ========================================================= */
  function animateCounter(targetEl, endValue, options) {
    const el =
      typeof targetEl === "string"
        ? document.getElementById(targetEl)
        : targetEl;
    if (!el) return;

    const opts = options || {};
    const target = Number(endValue || 0);
    const duration = Number(opts.duration || 900);
    const prefix = opts.prefix || "";
    const suffix = opts.suffix || "";

    const prevRaw = el.getAttribute("data-svu-count-val");
    const startVal = prevRaw !== null ? Number(prevRaw) : 0;
    el.setAttribute("data-svu-count-val", String(target));

    if (isUserReducedMotion() || startVal === target) {
      el.textContent = prefix + target.toLocaleString("en-US") + suffix;
      return;
    }

    const startTime = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(startVal + (target - startVal) * eased);
      el.textContent = prefix + val.toLocaleString("en-US") + suffix;
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = prefix + target.toLocaleString("en-US") + suffix;
      }
    }
    requestAnimationFrame(tick);
  }

  /* =========================================================
8. الميلان ثلاثي الأبعاد (3D Tilt) + لمعة المؤشر + الموجة + الظهور التدريجي
     ========================================================= */
  function bind3DTilt(targetEl, maxDeg) {
    const el =
      typeof targetEl === "string"
        ? document.getElementById(targetEl)
        : targetEl;
    if (!el || el.dataset.svuTiltBound === "1") return;
    el.dataset.svuTiltBound = "1";
    const limit = Number(maxDeg || 10);

    el.addEventListener("mousemove", function (e) {
      if (isUserReducedMotion() || !isFeatureOn("interactiveCards")) return;
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotateY = (x - 0.5) * limit * 2;
      const rotateX = (0.5 - y) * limit * 2;
      el.style.transform =
        "perspective(900px) rotateX(" +
        rotateX.toFixed(2) +
        "deg) rotateY(" +
        rotateY.toFixed(2) +
        "deg) scale3d(1.02,1.02,1.02)";
    });

    el.addEventListener("mouseleave", function () {
      el.style.transform =
        "perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)";
    });
  }

  function initScrollReveal() {
    const items = document.querySelectorAll(".svu-reveal");
    if (!items.length) return;

    if (
      !isFeatureOn("scrollReveal") ||
      isUserReducedMotion() ||
      !("IntersectionObserver" in window)
    ) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    if (!_revealObserver) {
      _revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              _revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 },
      );
    }

    items.forEach(function (el) {
      if (!el.classList.contains("is-visible")) {
        _revealObserver.observe(el);
      }
    });
  }

  function bindGlobalInteractions() {
    if (_listenersBound) return;
    _listenersBound = true;

    window.addEventListener("resize", resizeSeasonCanvas);

    window.addEventListener(
      "mousemove",
      function (e) {
        _mouseX = e.clientX / Math.max(1, window.innerWidth);
        _mouseY = e.clientY / Math.max(1, window.innerHeight);

        if (!isFeatureOn("interactiveCards")) return;
        const card =
          e.target.closest && e.target.closest(".svu-spotlight-card");
        if (card) {
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--svu-mx", e.clientX - rect.left + "px");
          card.style.setProperty("--svu-my", e.clientY - rect.top + "px");
        }
      },
      { passive: true },
    );

    document.addEventListener("click", function (e) {
      if (isUserReducedMotion() || !isFeatureOn("interactiveCards")) return;
      const btn =
        e.target.closest &&
        e.target.closest(".svu-ripple-host, .dl-main-btn, .dl-social-btn");
      if (!btn) return;

      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const wave = document.createElement("span");
      wave.className = "svu-ripple-wave";
      wave.style.width = size + "px";
      wave.style.height = size + "px";
      wave.style.left = e.clientX - rect.left - size / 2 + "px";
      wave.style.top = e.clientY - rect.top - size / 2 + "px";
      btn.appendChild(wave);
      setTimeout(function () {
        wave.remove();
      }, 600);
    });

    window.addEventListener("svu:catalog-updated", function () {
      syncSeasonFromConfig();
      applyTheme(getTheme(), false);
      injectThemePickerButtons();
    });

    ["svu:students-updated", "svu:auth-state-ready"].forEach(function (ev) {
      window.addEventListener(ev, function () {
        setTimeout(injectThemePickerButtons, 80);
      });
    });
  }

  /* =========================================================
9. التهيئة التلقائية وتصدير الواجهة البرمجية SVU_EFFECTS
     ========================================================= */
  function initAll() {
    applyTheme(getTheme(), false);
    bindGlobalInteractions();
    syncSeasonFromConfig();
    injectThemePickerButtons();
    initScrollReveal();
    document.querySelectorAll(".svu-3d-tilt").forEach(function (el) {
      bind3DTilt(el, 10);
    });
    setTimeout(injectThemePickerButtons, 400);
    setTimeout(injectThemePickerButtons, 1200);
    setTimeout(injectThemePickerButtons, 2500);
  }

  window.SVU_EFFECTS = {
    init: initAll,
    syncSeason: syncSeasonFromConfig,
    startSeason: startSeason,
    stopSeason: stopSeasonLoop,
    launchConfetti: launchConfetti,
    renderSkyHeader: renderSkyHeader,
    applyTheme: applyTheme,
    getTheme: getTheme,
    openThemePicker: openThemePickerModal,
    injectThemePickerButtons: injectThemePickerButtons,
    animateCounter: animateCounter,
    bind3DTilt: bind3DTilt,
    initScrollReveal: initScrollReveal,
    isReducedMotion: isUserReducedMotion,
    setReducedMotion: setUserReducedMotion,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
/* =========================================================
   محرك السحب للتحديث التفاعلي المخصص (Custom Pull-to-Refresh A+)
   ========================================================= */
(function initCustomPullToRefresh() {
  if (window._svuPtrBound) return;
  window._svuPtrBound = true;

  const THRESHOLD = 72; // مسافة السحب المطلوبة للتحديث
  let startX = 0;
  let startY = 0;
  let pulling = false;
  let readyTriggered = false;
  let refreshing = false;
  let ptrEl = null;

  function ensurePtrEl() {
    if (ptrEl) return ptrEl;
    ptrEl = document.createElement("div");
    ptrEl.className = "svu-ptr-indicator";
    ptrEl.innerHTML =
      '<span class="svu-ptr-icon-ring"><i class="bi bi-mortarboard-fill"></i></span>' +
      '<span class="svu-ptr-label">اسحب للتحديث...</span>';
    document.body.appendChild(ptrEl);
    return ptrEl;
  }

  function resetPtr() {
    if (!ptrEl) return;
    ptrEl.classList.remove("is-dragging", "is-ready", "is-refreshing");
    ptrEl.style.transform = "translate(-50%, -80px)";
    ptrEl.style.opacity = "0";
  }

  window.addEventListener(
    "touchstart",
    function (e) {
      if (refreshing) return;
      if (window.scrollY > 2 || document.querySelector(".modal.show")) return;
      if (!e.touches || e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      pulling = true;
      readyTriggered = false;
    },
    { passive: true },
  );

  window.addEventListener(
    "touchmove",
    function (e) {
      if (!pulling || refreshing) return;
      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;
      const dx = Math.abs(currentX - startX);
      const delta = currentY - startY;

      // السماح بإيماءة السحب الأفقي للتنقل بين التبويبات دون تداخل
      if (dx > 12 && dx > delta) {
        pulling = false;
        resetPtr();
        return;
      }

      if (delta <= 6 || window.scrollY > 2) {
        if (ptrEl) resetPtr();
        return;
      }

      if (e.cancelable) e.preventDefault();

      const el = ensurePtrEl();
      const ring = el.querySelector(".svu-ptr-icon-ring");
      const label = el.querySelector(".svu-ptr-label");

      const damped = Math.min(110, Math.pow(delta, 0.84));
      const progress = Math.min(1, damped / THRESHOLD);

      el.classList.add("is-dragging");
      el.style.transform = "translate(-50%, " + (damped - 46) + "px)";
      el.style.opacity = String(Math.min(1, progress * 1.25));
      if (ring)
        ring.style.transform = "rotate(" + Math.round(progress * 360) + "deg)";

      if (damped >= THRESHOLD) {
        if (!readyTriggered) {
          readyTriggered = true;
          el.classList.add("is-ready");
          if (label) label.textContent = "أفلت للتحديث الآن ✨";
          if (typeof svuVibrate === "function") svuVibrate(22);
        }
      } else if (readyTriggered) {
        readyTriggered = false;
        el.classList.remove("is-ready");
        if (label) label.textContent = "اسحب للتحديث...";
      }
    },
    { passive: false },
  );

  window.addEventListener(
    "touchend",
    function () {
      if (!pulling || refreshing) return;
      pulling = false;

      if (!readyTriggered) {
        resetPtr();
        return;
      }

      refreshing = true;
      const el = ensurePtrEl();
      const label = el.querySelector(".svu-ptr-label");
      el.classList.remove("is-dragging");
      el.classList.add("is-refreshing");
      el.style.transform = "translate(-50%, 18px)";
      el.style.opacity = "1";
      if (label) label.textContent = "جاري تحديث المنصة...";
      if (typeof svuVibrate === "function") svuVibrate([30, 40, 30]);

      setTimeout(function () {
        window.location.reload();
      }, 420);
    },
    { passive: true },
  );
})();

/* =========================================================
   الحركات التفاعلية الإضافية (شريط التقدّم + الاهتزاز اللمسي + عدّاد الأرقام)
   ========================================================= */
(function initSvuInteractivePolish() {
  if (window._svuInteractivePolishBound) return;
  window._svuInteractivePolishBound = true;

  /* --- 1. شريط التقدّم الذهبي أعلى الشاشة --- */
  function initScrollProgressBar() {
    if (document.getElementById("svuScrollProgressBar")) return;
    const bar = document.createElement("div");
    bar.id = "svuScrollProgressBar";
    bar.className = "svu-scroll-progress";
    document.body.appendChild(bar);

    let ticking = false;
    const updateBar = function () {
      ticking = false;
      const docH =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      const pct =
        docH > 40
          ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100))
          : 0;
      bar.style.width = pct.toFixed(1) + "%";
    };

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateBar);
        }
      },
      { passive: true },
    );
    updateBar();
  }

  /* --- 2. اهتزاز لمسي خفيف لأزرار التنقل السفلي والبطاقات --- */
  function initMicroHaptics() {
    document.addEventListener(
      "click",
      function (e) {
        if (typeof svuVibrate !== "function") return;
        const target = e.target.closest(
          ".svu-bottom-item, .svu-tool-card, .btn-accent",
        );
        if (target) svuVibrate(12);
      },
      { passive: true },
    );
  }

  /* --- 3. عدّاد الأرقام المتصاعد السلس للإحصائيات --- */
  function initAnimatedStatCounters() {
    const ids = [
      "statMyTotal",
      "statMyPending",
      "statMyProgress",
      "statMyDone",
      "profileTotalOrders",
      "profileDoneOrders",
      "gradCompletedCoursesVal",
    ];

    ids.forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;

      const animateTo = function (targetNum) {
        if (el.dataset.svuCountAnim === "1") return;
        const prevNum = Number(el.dataset.svuCountLast || 0);
        if (isNaN(targetNum) || targetNum === prevNum || targetNum <= 0) {
          el.dataset.svuCountLast = String(isNaN(targetNum) ? 0 : targetNum);
          return;
        }

        el.dataset.svuCountAnim = "1";
        el.dataset.svuCountLast = String(targetNum);
        const startTime = performance.now();
        const duration = 420;

        const step = function (now) {
          const progress = Math.min(1, (now - startTime) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.round(prevNum + (targetNum - prevNum) * eased);
          el.textContent = String(current);
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            el.textContent = String(targetNum);
            el.dataset.svuCountAnim = "0";
          }
        };
        requestAnimationFrame(step);
      };

      const checkAndRun = function () {
        if (el.dataset.svuCountAnim === "1") return;
        const raw = (el.textContent || "").trim();
        if (/^\d+$/.test(raw)) animateTo(Number(raw));
      };

      const observer = new MutationObserver(checkAndRun);
      observer.observe(el, {
        childList: true,
        characterData: true,
        subtree: true,
      });

      checkAndRun();
    });
  }

  function bootInteractivePolish() {
    initScrollProgressBar();
    initMicroHaptics();
    initAnimatedStatCounters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootInteractivePolish);
  } else {
    bootInteractivePolish();
  }
})();

/* =========================================================
   حزمة الاحترافية v2.3
   (شيمر التحميل + سحب Bottom Sheet + شاشة الانطلاق + بطاقة التثبيت + تفاعل النسخ)
   ========================================================= */
(function initSvuProUxV23() {
  if (window._svuProUxV23Bound) return;
  window._svuProUxV23Bound = true;

  /* --- 1. شاشة الانطلاق السريعة بشعار A+ (مرة واحدة بالجلسة) --- */
  (function initBrandedSplash() {
    try {
      if (sessionStorage.getItem("svu_splash_shown") === "1") return;
      sessionStorage.setItem("svu_splash_shown", "1");
    } catch (e) {}

    const overlay = document.createElement("div");
    overlay.className = "svu-splash-overlay";
    overlay.innerHTML =
      '<div class="svu-splash-logo">A+</div>' +
      '<div class="svu-splash-title">المرشد الأكاديمي A+</div>' +
      '<div class="svu-splash-sub">منصة خدمات الجامعة الافتراضية SVU</div>';
    document.documentElement.appendChild(overlay);

    let hidden = false;
    const hideSplash = function () {
      if (hidden) return;
      hidden = true;
      overlay.classList.add("is-hiding");
      setTimeout(function () {
        overlay.remove();
      }, 360);
    };

    const minDelay = new Promise(function (r) {
      setTimeout(r, 520);
    });
    const maxTimeout = setTimeout(hideSplash, 1400);

    const cloudReady =
      typeof SVU_CLOUD !== "undefined" && SVU_CLOUD.ready
        ? SVU_CLOUD.ready.catch(function () {})
        : Promise.resolve();

    Promise.all([minDelay, cloudReady]).then(function () {
      clearTimeout(maxTimeout);
      hideSplash();
    });
  })();

  /* --- 2. هياكل التحميل الشيمر (Skeleton Shimmer) --- */
  function injectInitialSkeletons() {
    const buildToolSkeletons = function (count) {
      let html = "";
      for (let i = 0; i < count; i++) {
        html +=
          '<div class="col-6 col-md-4 col-lg-3 svu-skeleton-placeholder">' +
          '  <div class="svu-skel-card d-flex flex-column gap-2">' +
          '    <div class="d-flex justify-content-between align-items-center">' +
          '      <div class="svu-skel-box" style="width:42px;height:42px;border-radius:12px;"></div>' +
          '      <div class="svu-skel-box" style="width:48px;height:18px;border-radius:99px;"></div>' +
          "    </div>" +
          '    <div class="svu-skel-box mt-1" style="width:72%;height:14px;"></div>' +
          '    <div class="svu-skel-box" style="width:95%;height:11px;"></div>' +
          '    <div class="svu-skel-box" style="width:65%;height:11px;"></div>' +
          "  </div>" +
          "</div>";
      }
      return html;
    };

    const buildCardSkeletons = function (count, colClass) {
      let html = "";
      for (let i = 0; i < count; i++) {
        html +=
          '<div class="' +
          colClass +
          ' svu-skeleton-placeholder">' +
          '  <div class="svu-skel-card d-flex flex-column gap-2">' +
          '    <div class="svu-skel-box" style="width:55%;height:16px;"></div>' +
          '    <div class="svu-skel-box" style="width:90%;height:12px;"></div>' +
          '    <div class="svu-skel-box" style="width:75%;height:12px;"></div>' +
          '    <div class="svu-skel-box mt-2" style="width:100%;height:34px;border-radius:10px;"></div>' +
          "  </div>" +
          "</div>";
      }
      return html;
    };

    const targets = [
      { id: "homeToolsHubGrid", html: buildToolSkeletons(4) },
      {
        id: "homeServicesGrid",
        html: buildCardSkeletons(3, "col-md-6 col-lg-4"),
      },
      { id: "studentOrdersContainer", html: buildCardSkeletons(2, "col-md-6") },
    ];

    targets.forEach(function (t) {
      const el = document.getElementById(t.id);
      if (el && el.children.length === 0) {
        el.innerHTML = t.html;
      }
    });
  }

  /* --- 3. إغلاق الـ Bottom Sheet بالسحب لأسفل على الموبايل --- */
  function initBottomSheetSwipeClose() {
    let sheetStartY = 0;
    let activeDialog = null;
    let activeModalEl = null;

    document.addEventListener(
      "touchstart",
      function (e) {
        if (window.innerWidth > 575.98) return;
        const header = e.target.closest(
          ".modal:not(#homeImageZoomModal) .modal-header",
        );
        if (!header || !e.touches || e.touches.length !== 1) return;
        activeModalEl = header.closest(".modal");
        activeDialog = activeModalEl?.querySelector(".modal-dialog");
        if (!activeDialog) return;
        sheetStartY = e.touches[0].clientY;
        activeDialog.style.transition = "none";
      },
      { passive: true },
    );

    document.addEventListener(
      "touchmove",
      function (e) {
        if (!activeDialog || !e.touches || e.touches.length !== 1) return;
        const dy = e.touches[0].clientY - sheetStartY;
        if (dy > 0) {
          activeDialog.style.transform = "translateY(" + dy + "px)";
        }
      },
      { passive: true },
    );

    document.addEventListener(
      "touchend",
      function (e) {
        if (!activeDialog || !activeModalEl) return;
        const endY = e.changedTouches?.[0]?.clientY || sheetStartY;
        const dy = endY - sheetStartY;
        activeDialog.style.transition = "";
        activeDialog.style.transform = "";

        if (dy > 95 && typeof bootstrap !== "undefined") {
          bootstrap.Modal.getInstance(activeModalEl)?.hide();
        }
        activeDialog = null;
        activeModalEl = null;
      },
      { passive: true },
    );
  }

  /* --- 4. بطاقة تثبيت التطبيق الذكية (Android PWA + iOS Safari) --- */
  function initSmartInstallBanner() {
    const DISMISS_KEY = "svu_install_dismissed_at";
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (isStandalone) return;

    try {
      const lastDismiss = Number(localStorage.getItem(DISMISS_KEY) || 0);
      if (lastDismiss && Date.now() - lastDismiss < 5 * 24 * 60 * 60 * 1000) {
        return;
      }
    } catch (e) {}

    let deferredPrompt = null;

    const showBanner = function (mode) {
      if (document.getElementById("svuSmartInstallBanner")) return;
      const box = document.createElement("div");
      box.id = "svuSmartInstallBanner";
      box.className = "svu-install-banner";

      const isIos = mode === "ios";
      box.innerHTML =
        '<div class="d-flex align-items-center gap-3">' +
        '  <div class="svu-app-brand-badge flex-shrink-0" style="width:44px;height:44px;font-size:1.15rem;">A+</div>' +
        '  <div class="flex-grow-1 lh-sm">' +
        '    <div class="fw-bold small mb-1">ثبّت تطبيق المرشد الأكاديمي A+</div>' +
        '    <div style="font-size:0.74rem;color:rgba(255,255,255,0.82);">' +
        (isIos
          ? 'اضغط زر المشاركة <i class="bi bi-box-arrow-up text-warning"></i> ثم اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.'
          : "وصول فوري لطلباتك والأدوات المجانية بحجم خفيف جداً بدون متجر.") +
        "    </div>" +
        "  </div>" +
        '  <button type="button" id="svuInstallDismissBtn" class="btn-close btn-close-white btn-sm flex-shrink-0" aria-label="إغلاق"></button>' +
        "</div>" +
        (!isIos
          ? '<div class="d-flex gap-2 mt-2 pt-2 border-top border-light border-opacity-10">' +
            '  <button type="button" id="svuInstallNowBtn" class="btn btn-warning text-dark btn-sm fw-bold flex-grow-1 rounded-3">' +
            '    <i class="bi bi-download me-1"></i> تثبيت التطبيق الآن' +
            "  </button>" +
            '  <a href="download.html" class="btn btn-outline-light btn-sm rounded-3">نسخة APK</a>' +
            "</div>"
          : "");

      document.body.appendChild(box);

      document
        .getElementById("svuInstallDismissBtn")
        ?.addEventListener("click", function () {
          try {
            localStorage.setItem(DISMISS_KEY, String(Date.now()));
          } catch (e) {}
          box.remove();
        });

      document
        .getElementById("svuInstallNowBtn")
        ?.addEventListener("click", async function () {
          if (!deferredPrompt) return;
          deferredPrompt.prompt();
          try {
            const choice = await deferredPrompt.userChoice;
            if (choice && choice.outcome === "accepted") {
              if (typeof showToast === "function") {
                showToast(
                  "جاري تثبيت تطبيق المرشد الأكاديمي A+ على جهازك!",
                  "success",
                );
              }
            }
          } catch (e) {}
          deferredPrompt = null;
          box.remove();
        });
    };

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredPrompt = e;
      setTimeout(function () {
        if (deferredPrompt) showBanner("android");
      }, 2400);
    });

    const ua = navigator.userAgent || "";
    const isIosSafari =
      /iPhone|iPad|iPod/i.test(ua) &&
      /Safari/i.test(ua) &&
      !/CriOS|FxiOS/i.test(ua);
    if (isIosSafari) {
      setTimeout(function () {
        showBanner("ios");
      }, 3000);
    }
  }

  /* --- 5. تفاعل ذكي وفوري لأزرار النسخ (Micro-Feedback) --- */
  function initCopyButtonMicroFeedback() {
    document.addEventListener("click", function (e) {
      const btn = e.target.closest("button, a.btn");
      if (!btn || btn.dataset.svuCopying === "1") return;

      const onclickAttr = btn.getAttribute("onclick") || "";
      const idStr = (btn.id || "").toLowerCase();
      const txtStr = (btn.textContent || "").trim();
      const isCopyBtn =
        onclickAttr.includes("svuCopyText") ||
        idStr.includes("copy") ||
        btn.hasAttribute("data-copy-text") ||
        /نسخ/.test(txtStr);

      if (!isCopyBtn) return;

      btn.dataset.svuCopying = "1";
      const origHtml = btn.innerHTML;
      btn.classList.add("svu-btn-copied");
      btn.innerHTML = '<i class="bi bi-check-lg me-1"></i> تم النسخ!';
      if (typeof svuVibrate === "function") svuVibrate(18);

      setTimeout(function () {
        btn.classList.remove("svu-btn-copied");
        btn.innerHTML = origHtml;
        btn.dataset.svuCopying = "0";
      }, 1800);
    });
  }

  function bootProUx() {
    injectInitialSkeletons();
    initBottomSheetSwipeClose();
    initSmartInstallBanner();
    initCopyButtonMicroFeedback();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootProUx);
  } else {
    bootProUx();
  }
})();
/* === نهاية ملف svu-effects.js === */
