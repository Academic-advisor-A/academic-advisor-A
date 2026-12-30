/* =========================================================
   منصة المرشد الأكاديمي A+ (SVU) — المحرك المتقدم للوحة التحكم
   الملف: assets/js/svu-admin-pro.js (v3.0) — الجزء 1 من 4
   يشمل: حلقات الإنجاز + الرسوم البيانية + الكانبان المطوّر v3.0
   (يدوي / مكرّر / عرض خاص / جودة / رابط المتابعة) +
   نسبة الإنجاز + المعاينة المموّهة + الردود السريعة + المحادثة الداخلية
   ========================================================= */

(function () {
  "use strict";

  let _initialized = false;
  let _ordersViewMode = "table"; // table | kanban
  let _draggedOrderId = null;
  let _activeConsultChatId = null;

  let _revChart = null;
  let _progChart = null;
  let _srvChart = null;

  let _cmdModal = null;
  let _weeklyModal = null;
  let _consultChatModal = null;

  // دوال مساعدة محلية آمنة
  const esc = (s) =>
    typeof escapeHtml === "function"
      ? escapeHtml(s)
      : String(s || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");

  const escJs = (s) =>
    typeof escapeJs === "function"
      ? escapeJs(s)
      : String(s || "")
          .replace(/\\/g, "\\\\")
          .replace(/'/g, "\\'");

  const getSrvName = (o) => {
    if (typeof getOrderServiceDisplayName === "function") {
      return getOrderServiceDisplayName(o);
    }
    if (o && o.customServiceTitle && String(o.customServiceTitle).trim()) {
      return String(o.customServiceTitle).trim();
    }
    return (
      (o && SVU_SERVICES[o.service]?.name) ||
      (o && o.service) ||
      "خدمة أكاديمية"
    );
  };

  const getDupMatches = (o) => {
    if (typeof getOrderDuplicateMatches === "function") {
      return getOrderDuplicateMatches(o);
    }
    if (
      !o ||
      o.status === "cancelled" ||
      typeof SVU_V3_MANAGER === "undefined" ||
      typeof SVU_V3_MANAGER.findDuplicateReceipt !== "function"
    ) {
      return [];
    }
    if (
      typeof SVU_FEATURES !== "undefined" &&
      SVU_FEATURES.isEnabled &&
      !SVU_FEATURES.isEnabled("adminFraudGuard")
    ) {
      return [];
    }
    return SVU_V3_MANAGER.findDuplicateReceipt(
      o.paymentRef,
      o.receiptHash,
      o.id,
    );
  };

  /* =========================================================
1. حلقات الإنجاز الدائرية المتحركة (Progress Rings)
     ========================================================= */
  function renderProgressRings() {
    const row = document.getElementById("adminProgressRingsRow");
    if (!row) return;

    const orders = SVU_ADMIN_AUTH.getVisibleOrders().filter(
      (o) => o.status !== "cancelled",
    );
    const totalOrders = orders.length;
    const doneOrders = orders.filter((o) => o.status === "done").length;
    const completionPct =
      totalOrders > 0 ? Math.round((doneOrders / totalOrders) * 100) : 0;

    let totalBilled = 0;
    let totalCollected = 0;
    let ratingSum = 0;
    let ratingCount = 0;

    orders.forEach((o) => {
      const fin = getOrderFinancials(o);
      totalBilled += fin.totalPrice;
      totalCollected += fin.paidAmount;
      if (o.rating) {
        ratingSum += Number(o.rating);
        ratingCount += 1;
      }
    });

    const collectionPct =
      totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;
    const avgRating = ratingCount > 0 ? ratingSum / ratingCount : 0;
    const ratingPct = ratingCount > 0 ? Math.round((avgRating / 5) * 100) : 0;

    const canSeeRevenue = SVU_ADMIN_AUTH.hasPermission("viewRevenue");
    const r = 34;
    const circum = 2 * Math.PI * r;

    const buildRingCard = (title, sub, pct, displayTxt, strokeColor) => {
      const offset = circum - (Math.min(100, Math.max(0, pct)) / 100) * circum;
      return `
        <div class="col-md-4">
          <div class="admin-card svu-spotlight-card p-3 d-flex align-items-center gap-3 h-100">
            <div class="svu-ring-wrap">
              <svg class="svu-ring-svg" viewBox="0 0 82 82">
                <circle class="svu-ring-bg" cx="41" cy="41" r="${r}"></circle>
                <circle class="svu-ring-fg" cx="41" cy="41" r="${r}"
                  stroke="${strokeColor}"
                  stroke-dasharray="${circum.toFixed(1)}"
                  stroke-dashoffset="${offset.toFixed(1)}"></circle>
              </svg>
              <span class="svu-ring-label" style="color:${strokeColor};">${esc(displayTxt)}</span>
            </div>
            <div>
              <div class="fw-bold small mb-1">${esc(title)}</div>
              <div class="text-muted" style="font-size:0.76rem;">${esc(sub)}</div>
            </div>
          </div>
        </div>`;
    };

    const cards = [
      buildRingCard(
        "نسبة إنجاز الطلبات",
        `${doneOrders} مكتمل من أصل ${totalOrders} طلب نشط`,
        completionPct,
        completionPct + "%",
        "#16a34a",
      ),
    ];

    if (canSeeRevenue) {
      cards.push(
        buildRingCard(
          "نسبة التحصيل المالي",
          `محصّل ${formatPrice(totalCollected)} من ${formatPrice(totalBilled)}`,
          collectionPct,
          collectionPct + "%",
          "#0ea5e9",
        ),
      );
    }

    cards.push(
      buildRingCard(
        "رضا وتقييم الطلاب",
        ratingCount > 0
          ? `متوسط ${avgRating.toFixed(1)} / 5 من ${ratingCount} تقييم`
          : "بانتظار أول تقييم من الطلاب",
        ratingPct,
        ratingCount > 0 ? avgRating.toFixed(1) + "★" : "—",
        "#f59e0b",
      ),
    );

    row.innerHTML = cards.join("");
  }

  /* =========================================================
2. لوحة الرسوم البيانية التحليلية (Chart.js)
     ========================================================= */
  function renderAnalyticsCharts() {
    const sec = document.getElementById("adminAnalyticsSection");
    if (!sec) return;

    const showCharts =
      SVU_FEATURES.isEnabled("adminAnalytics") &&
      SVU_ADMIN_AUTH.hasPermission("viewRevenue") &&
      typeof Chart !== "undefined";

    sec.classList.toggle("d-none", !showCharts);
    if (!showCharts) return;

    const orders = SVU_ADMIN_AUTH.getVisibleOrders().filter(
      (o) => o.status !== "cancelled",
    );
    const isDark = document.body.classList.contains("dark-mode");
    const textCol = isDark ? "#cbd5e1" : "#475569";
    const gridCol = isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.07)";

    // --- 1. نمو آخر 6 أشهر (إيرادات + عدد طلبات) ---
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("ar-SY", { month: "short" });
      months.push({ key, label, revenue: 0, count: 0 });
    }

    orders.forEach((o) => {
      const dt = new Date(o.createdAt || 0);
      if (isNaN(dt.getTime())) return;
      const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      const m = months.find((x) => x.key === k);
      if (m) {
        m.count += 1;
        m.revenue += getOrderFinancials(o).paidAmount;
      }
    });

    const revCanvas = document.getElementById("adminRevenueChart");
    if (revCanvas) {
      if (_revChart) _revChart.destroy();
      _revChart = new Chart(revCanvas.getContext("2d"), {
        type: "bar",
        data: {
          labels: months.map((m) => m.label),
          datasets: [
            {
              label: "الإيرادات المحصّلة",
              data: months.map((m) => m.revenue),
              backgroundColor: "rgba(245, 158, 11, 0.72)",
              borderColor: "#f59e0b",
              borderWidth: 1,
              borderRadius: 8,
              yAxisID: "y",
            },
            {
              label: "عدد الطلبات",
              data: months.map((m) => m.count),
              type: "line",
              borderColor: "#0ea5e9",
              backgroundColor: "rgba(14, 165, 233, 0.15)",
              tension: 0.35,
              fill: true,
              yAxisID: "y1",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: textCol, font: { size: 11 } } },
          },
          scales: {
            x: { ticks: { color: textCol }, grid: { display: false } },
            y: {
              position: "right",
              ticks: { color: textCol },
              grid: { color: gridCol },
            },
            y1: {
              position: "left",
              beginAtZero: true,
              ticks: { color: "#0ea5e9", stepSize: 1 },
              grid: { display: false },
            },
          },
        },
      });
    }

    // --- 2. الأفرع الأكثر طلباً (Doughnut) ---
    const progCounts = {};
    orders.forEach((o) => {
      const name = SVU_PROGRAMS[o.program]?.name || o.program || "غير محدد";
      progCounts[name] = (progCounts[name] || 0) + 1;
    });
    const progEntries = Object.entries(progCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const progCanvas = document.getElementById("adminProgramsChart");
    if (progCanvas) {
      if (_progChart) _progChart.destroy();
      _progChart = new Chart(progCanvas.getContext("2d"), {
        type: "doughnut",
        data: {
          labels: progEntries.length
            ? progEntries.map((e) => e[0])
            : ["لا توجد بيانات"],
          datasets: [
            {
              data: progEntries.length ? progEntries.map((e) => e[1]) : [1],
              backgroundColor: [
                "#0f2942",
                "#f59e0b",
                "#0ea5e9",
                "#10b981",
                "#8b5cf6",
                "#ec4899",
              ],
              borderWidth: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: {
              position: "bottom",
              labels: { color: textCol, boxWidth: 10, font: { size: 10 } },
            },
          },
        },
      });
    }

    // --- 3. الخدمات الأعلى إيراداً (Horizontal Bar — يشمل الخدمات المخصّصة) ---
    const srvRev = {};
    orders.forEach((o) => {
      const name = getSrvName(o);
      srvRev[name] = (srvRev[name] || 0) + getOrderFinancials(o).paidAmount;
    });
    const srvEntries = Object.entries(srvRev)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const srvCanvas = document.getElementById("adminServicesChart");
    if (srvCanvas) {
      if (_srvChart) _srvChart.destroy();
      _srvChart = new Chart(srvCanvas.getContext("2d"), {
        type: "bar",
        data: {
          labels: srvEntries.length
            ? srvEntries.map((e) => e[0])
            : ["لا توجد بيانات"],
          datasets: [
            {
              label: "الإيراد المحصّل",
              data: srvEntries.length ? srvEntries.map((e) => e[1]) : [0],
              backgroundColor: [
                "#10b981",
                "#0ea5e9",
                "#f59e0b",
                "#6366f1",
                "#ec4899",
              ],
              borderRadius: 6,
            },
          ],
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: {
              ticks: { color: textCol, font: { size: 10 } },
              grid: { color: gridCol },
            },
            y: {
              ticks: { color: textCol, font: { size: 10 } },
              grid: { display: false },
            },
          },
        },
      });
    }
  }

  /* =========================================================
3. لوحة كانبان للطلبات بالسحب والإفلات (Kanban v3.0)
     ========================================================= */
  function setOrdersViewMode(mode) {
    if (mode === "kanban" && !SVU_FEATURES.isEnabled("adminKanban")) {
      mode = "table";
    }
    _ordersViewMode = mode === "kanban" ? "kanban" : "table";

    const tableWrap = document.getElementById("ordersTableViewWrap");
    const kanbanWrap = document.getElementById("ordersKanbanViewWrap");
    const btnTable = document.getElementById("btnOrdersTableView");
    const btnKanban = document.getElementById("btnOrdersKanbanView");

    tableWrap?.classList.toggle("d-none", _ordersViewMode !== "table");
    kanbanWrap?.classList.toggle("d-none", _ordersViewMode !== "kanban");

    if (btnTable && btnKanban) {
      btnTable.className =
        _ordersViewMode === "table"
          ? "btn btn-primary fw-semibold"
          : "btn btn-outline-primary fw-semibold";
      btnKanban.className =
        _ordersViewMode === "kanban"
          ? "btn btn-primary fw-semibold"
          : "btn btn-outline-primary fw-semibold";
    }

    if (
      _ordersViewMode === "kanban" &&
      typeof window.getFilteredOrdersList === "function"
    ) {
      renderKanbanBoard(window.getFilteredOrdersList());
    }
  }

  function initKanbanHandlers() {
    document
      .getElementById("btnOrdersTableView")
      ?.addEventListener("click", () => setOrdersViewMode("table"));
    document
      .getElementById("btnOrdersKanbanView")
      ?.addEventListener("click", () => setOrdersViewMode("kanban"));

    document.querySelectorAll(".kanban-col").forEach((col) => {
      col.addEventListener("dragover", (e) => {
        if (!SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) return;
        e.preventDefault();
        col.classList.add("is-drag-over");
      });
      col.addEventListener("dragleave", () => {
        col.classList.remove("is-drag-over");
      });
      col.addEventListener("drop", (e) => {
        e.preventDefault();
        col.classList.remove("is-drag-over");
        if (!SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) return;

        const targetStatus = col.getAttribute("data-kanban-status");
        const orderId =
          e.dataTransfer?.getData("text/plain") || _draggedOrderId;
        _draggedOrderId = null;
        if (!orderId || !targetStatus) return;

        const ord = SVU_DB.getOrderById(orderId);
        if (!ord || ord.status === targetStatus) return;
        quickChangeOrderStatus(orderId, targetStatus);
      });
    });
  }

  function renderKanbanBoard(ordersList) {
    const statuses = ["pending", "paid", "progress", "done"];
    const canDrag = SVU_ADMIN_AUTH.hasPermission("manageOrderWork");
    const list = Array.isArray(ordersList)
      ? ordersList
      : typeof window.getFilteredOrdersList === "function"
        ? window.getFilteredOrdersList()
        : SVU_ADMIN_AUTH.getVisibleOrders();

    statuses.forEach((stKey) => {
      const colOrders = list.filter((o) => o.status === stKey);
      const cntEl = document.getElementById("kanbanCount_" + stKey);
      const wrapEl = document.getElementById("kanbanList_" + stKey);
      if (cntEl) cntEl.textContent = String(colOrders.length);
      if (!wrapEl) return;

      if (colOrders.length === 0) {
        wrapEl.innerHTML =
          '<div class="text-center text-muted small py-4 opacity-75">اسحب طلباً هنا</div>';
        return;
      }

      wrapEl.innerHTML = colOrders
        .map((o) => {
          const fin = getOrderFinancials(o);
          const srv = getSrvName(o);
          const days = getDaysRemaining(o.deadline);
          const dupMatches = getDupMatches(o);
          const pct = Number(o.progressPercent || 0);

          const topBadges = [];
          if (o.status !== "done" && days <= 3) {
            topBadges.push(
              `<span class="badge bg-danger" style="font-size:0.65rem;">${days < 0 ? "متأخر" : "عاجل " + days + "ي"}</span>`,
            );
          }
          if (o.isManualOrder || o.guestToken) {
            topBadges.push(
              '<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25" style="font-size:0.64rem;"><i class="bi bi-whatsapp me-1"></i>يدوي</span>',
            );
          }
          if (o.quoteId) {
            topBadges.push(
              '<span class="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25" style="font-size:0.64rem;">عرض خاص</span>',
            );
          }
          if (o.isGroupOrder) {
            topBadges.push(
              '<span class="badge bg-warning text-dark" style="font-size:0.64rem;">شلّة</span>',
            );
          }
          if (o.qualityVerifiedAt) {
            topBadges.push(
              '<span class="badge bg-success bg-opacity-10 text-success" style="font-size:0.64rem;"><i class="bi bi-patch-check-fill me-1"></i>جودة</span>',
            );
          }

          const dupBannerHtml =
            dupMatches.length > 0
              ? `<button type="button" class="btn btn-danger btn-sm w-100 py-0 px-2 mt-1 mb-1 rounded-3 fw-bold" style="font-size:0.68rem;"
                  title="مطابق للطلب ${esc(dupMatches[0].order.id)} (${esc(dupMatches[0].reasons.join(" + "))})"
                  onclick="event.stopPropagation(); window.SVU_ADMIN_V3 && SVU_ADMIN_V3.fraudGuard.openModal()">
                  <i class="bi bi-shield-exclamation me-1"></i>إشعار مكرّر! (${esc(dupMatches[0].order.id)})
                </button>`
              : "";

          const guestCopyBtn = o.guestToken
            ? `<button type="button" class="btn btn-sm btn-outline-success py-0 px-1" style="font-size:0.72rem;" title="نسخ رابط المتابعة والتقييم"
                onclick="event.stopPropagation(); window.SVU_ADMIN_V3 && SVU_ADMIN_V3.copyOrderGuestTrackUrl('${escJs(o.id)}')">
                <i class="bi bi-link-45deg"></i>
              </button>`
            : "";

          const remHint =
            fin.remainingAmount > 0
              ? `<div class="text-danger fw-semibold" style="font-size:0.67rem;">متبقي: ${formatPrice(fin.remainingAmount)}</div>`
              : "";

          return `
            <div class="kanban-card ${dupMatches.length > 0 ? "border-danger border-2" : ""}" draggable="${canDrag ? "true" : "false"}" data-order-id="${esc(o.id)}">
              <div class="d-flex justify-content-between align-items-start gap-1 mb-1">
                <span class="badge bg-primary flex-shrink-0">${esc(o.id)}</span>
                <div class="d-flex flex-wrap justify-content-end gap-1">${topBadges.join("")}</div>
              </div>
              ${dupBannerHtml}
              <div class="fw-bold small mb-1 text-truncate">${esc(o.studentName)}</div>
              <div class="text-muted text-truncate" style="font-size:0.75rem;">${esc(o.courseCode)} • ${esc(srv)}</div>
              ${
                o.assignedAdminName
                  ? `<div class="text-primary mt-1" style="font-size:0.7rem;"><i class="bi bi-person-check me-1"></i>${esc(o.assignedAdminName)}</div>`
                  : ""
              }
              ${
                stKey === "progress" && pct > 0
                  ? `<div class="progress mt-2" style="height:5px;"><div class="progress-bar bg-primary" style="width:${pct}%"></div></div>`
                  : ""
              }
              <div class="d-flex justify-content-between align-items-center mt-2 pt-2 border-top gap-1" style="font-size:0.74rem;">
                <div>
                  <strong class="text-success">${formatPrice(fin.paidAmount)}</strong>
                  ${remHint}
                </div>
                <div class="d-flex align-items-center gap-1 flex-shrink-0">
                  ${guestCopyBtn}
                  <button type="button" class="btn btn-sm btn-outline-primary py-0 px-2" style="font-size:0.72rem;" onclick="openOrderDetailsModal('${escJs(o.id)}')">فتح</button>
                </div>
              </div>
            </div>`;
        })
        .join("");

      wrapEl.querySelectorAll(".kanban-card").forEach((card) => {
        card.addEventListener("dragstart", (e) => {
          _draggedOrderId = card.getAttribute("data-order-id");
          card.classList.add("is-dragging");
          e.dataTransfer?.setData("text/plain", _draggedOrderId || "");
        });
        card.addEventListener("dragend", () => {
          card.classList.remove("is-dragging");
          _draggedOrderId = null;
        });
      });
    });
  }

  /* =========================================================
4. إضافات نافذة تفاصيل الطلب (الإنجاز + المعاينة المموّهة + الردود السريعة + الشات)
     ========================================================= */
  function fillQuickReplyText(templateBody, order) {
    if (!order) return templateBody || "";
    const fin = getOrderFinancials(order);
    const trackUrl =
      order.guestToken && window.SVU_ADMIN_V3?.manualOrder?.getTrackLinkForOrder
        ? window.SVU_ADMIN_V3.manualOrder.getTrackLinkForOrder(order)
        : typeof getPublicPlatformUrl === "function"
          ? getPublicPlatformUrl("student-dashboard.html")
          : "";
    return String(templateBody || "")
      .replace(/\{studentName\}/g, order.studentName || "طالبنا العزيز")
      .replace(/\{orderId\}/g, order.id || "")
      .replace(/\{courseCode\}/g, order.courseCode || "")
      .replace(/\{remaining\}/g, formatPrice(fin.remainingAmount))
      .replace(/\{total\}/g, formatPrice(fin.totalPrice))
      .replace(/\{trackUrl\}/g, trackUrl);
  }

  function createBlurredTeaserImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const maxW = 540;
          let w = img.width;
          let h = img.height;
          if (w > maxW) {
            h = Math.round((h * maxW) / w);
            w = maxW;
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");

          // تمويه تلقائي قوي للمعاينة حتى لا يُنسخ الحل قبل السداد
          ctx.filter = "blur(8px)";
          ctx.drawImage(img, 0, 0, w, h);
          ctx.filter = "none";

          // دمغة مائية احترافية باسم المنصة
          ctx.fillStyle = "rgba(15, 41, 66, 0.35)";
          ctx.fillRect(0, 0, w, h);
          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.rotate(-0.35);
          ctx.font = "bold 26px Tahoma, Arial, sans-serif";
          ctx.fillStyle = "rgba(253, 230, 138, 0.85)";
          ctx.textAlign = "center";
          ctx.fillText(SVU_CONFIG.brandName || "المرشد الأكاديمي A+", 0, 0);
          ctx.font = "bold 15px Tahoma, Arial, sans-serif";
          ctx.fillText("معاينة مموّهة — يُفتح الملف بعد سداد المتبقي", 0, 28);
          ctx.restore();

          resolve(canvas.toDataURL("image/jpeg", 0.68));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderOrderChatStream(order) {
    const stream = document.getElementById("detailOrderChatStream");
    const toggle = document.getElementById("detailChatEnabledToggle");
    if (!stream || !order) return;

    if (toggle) {
      toggle.checked = order.chatEnabled !== false && order.status !== "done";
      toggle.disabled = order.status === "done" || order.status === "cancelled";
    }

    const msgs = Array.isArray(order.chatMessages) ? order.chatMessages : [];
    if (msgs.length === 0) {
      stream.innerHTML =
        '<div class="text-center text-muted small py-3">لا توجد رسائل داخلية لهذا الطلب بعد.</div>';
      return;
    }

    stream.innerHTML = msgs
      .map((m) => {
        const isAdm = m.senderType === "admin";
        return `
          <div class="order-chat-bubble ${isAdm ? "is-admin" : "is-student"}">
            <div class="fw-bold mb-1" style="font-size:0.72rem;opacity:0.85;">
              ${esc(m.senderName || (isAdm ? "المشرف" : "الطالب"))}
            </div>
            <div>${esc(m.text)}</div>
            <div class="mt-1" style="font-size:0.65rem;opacity:0.7;">
              ${formatArabicDateTime(m.at)}
            </div>
          </div>`;
      })
      .join("");
    stream.scrollTop = stream.scrollHeight;
  }

  function syncOrderDetailsExtras(order) {
    if (!order) return;

    // 1. شريط نسبة الإنجاز
    const pctSel = document.getElementById("detailProgressPercentSelect");
    const noteIn = document.getElementById("detailProgressNoteInput");
    if (pctSel) pctSel.value = String(Number(order.progressPercent || 0));
    if (noteIn) noteIn.value = order.progressNote || "";

    // 2. حالة المعاينة المموّهة
    const teaserBadge = document.getElementById("detailTeaserStatusBadge");
    if (teaserBadge) {
      teaserBadge.innerHTML = order.teaserImage
        ? `<span class="text-success fw-bold"><i class="bi bi-check-circle-fill me-1"></i>مرفقة</span> <button type="button" class="btn btn-link btn-sm p-0 ms-1" onclick="openZoomImage('${escJs(order.teaserImage)}')">معاينة</button>`
        : "لا توجد معاينة مرفقة";
    }

    // 3. قوالب الردود السريعة
    const qrBox = document.getElementById("detailQuickRepliesBox");
    const qrSel = document.getElementById("detailQuickReplySelect");
    const qrPrev = document.getElementById("detailQuickReplyPreview");
    const templates = (
      SVU_V2_MANAGER.getContent().quickReplyTemplates || []
    ).slice();
    if (qrBox) {
      qrBox.classList.toggle(
        "d-none",
        !SVU_FEATURES.isEnabled("adminQuickReplies"),
      );
    }
    if (qrSel && qrPrev) {
      qrSel.innerHTML =
        templates.length === 0
          ? '<option value="">لا توجد قوالب</option>'
          : templates
              .map(
                (t, idx) => `<option value="${idx}">${esc(t.title)}</option>`,
              )
              .join("");
      qrPrev.value = templates[0]
        ? fillQuickReplyText(templates[0].body, order)
        : "";
    }

    // 4. المحادثة الداخلية للطلب
    renderOrderChatStream(order);
  }

  function initOrderDetailsExtrasHandlers() {
    // حفظ نسبة الإنجاز
    document
      .getElementById("detailSaveProgressBtn")
      ?.addEventListener("click", () => {
        const orderId = window.getCurrentDetailOrderId?.();
        if (!orderId || !SVU_ADMIN_AUTH.hasPermission("manageOrderWork")) {
          return;
        }
        const pct = Number(
          document.getElementById("detailProgressPercentSelect")?.value || 0,
        );
        const note =
          document.getElementById("detailProgressNoteInput")?.value.trim() ||
          "";
        SVU_DB.updateOrderProgress(orderId, pct, note);
        svuVibrate(20);
        playNotificationSound("success");
        showToast(
          `تم تحديث نسبة إنجاز الطلب ${orderId} إلى ${pct}%!`,
          "success",
        );
        renderOrdersTable();
      });

    // رفع معاينة مموّهة للعربون
    document
      .getElementById("detailTeaserFileInput")
      ?.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        const orderId = window.getCurrentDetailOrderId?.();
        if (!file || !orderId) return;
        try {
          const blurredUrl = await createBlurredTeaserImage(file);
          SVU_DB.setDepositTeaser(
            orderId,
            blurredUrl,
            "معاينة مموّهة للحل — سدّد المتبقي لفتح الملف الكامل فوراً",
          );
          const updated = SVU_DB.getOrderById(orderId);
          syncOrderDetailsExtras(updated);
          playNotificationSound("success");
          showToast("تم تمويه الصورة ورفعها كمعاينة آمنة للطالب!", "success");
        } catch {
          showToast("تعذر معالجة صورة المعاينة.", "warning");
        }
      });

    // تغيير قالب الرد السريع
    document
      .getElementById("detailQuickReplySelect")
      ?.addEventListener("change", (e) => {
        const orderId = window.getCurrentDetailOrderId?.();
        const order = orderId ? SVU_DB.getOrderById(orderId) : null;
        const templates = SVU_V2_MANAGER.getContent().quickReplyTemplates || [];
        const tpl = templates[Number(e.target.value)];
        const prev = document.getElementById("detailQuickReplyPreview");
        if (prev && tpl && order) {
          prev.value = fillQuickReplyText(tpl.body, order);
        }
      });

    // إرسال الرد السريع عبر واتساب / بريد / نسخ
    document
      .getElementById("detailSendQuickWaBtn")
      ?.addEventListener("click", () => {
        const orderId = window.getCurrentDetailOrderId?.();
        const order = orderId ? SVU_DB.getOrderById(orderId) : null;
        const txt =
          document.getElementById("detailQuickReplyPreview")?.value.trim() ||
          "";
        if (!order || !txt) return;
        window.open(
          `https://wa.me/${formatWhatsAppPhone(order.phone)}?text=${encodeURIComponent(txt)}`,
          "_blank",
        );
      });

    document
      .getElementById("detailSendQuickMailBtn")
      ?.addEventListener("click", () => {
        const orderId = window.getCurrentDetailOrderId?.();
        const order = orderId ? SVU_DB.getOrderById(orderId) : null;
        const txt =
          document.getElementById("detailQuickReplyPreview")?.value.trim() ||
          "";
        if (!order || !txt) return;
        const email =
          typeof getStudentEmailForOrder === "function"
            ? getStudentEmailForOrder(order)
            : "";
        if (!email) {
          return showToast(
            "لا يوجد بريد إلكتروني مسجّل لهذا الطالب.",
            "warning",
          );
        }
        openAdminEmailModal({
          email,
          studentName: order.studentName,
          orderId: order.id,
          courseCode: order.courseCode || "",
          defaultSubject: `متابعة طلبك رقم ${order.id} — ${SVU_CONFIG.brandName}`,
          defaultBody: txt,
        });
      });

    document
      .getElementById("detailCopyQuickReplyBtn")
      ?.addEventListener("click", () => {
        const txt =
          document.getElementById("detailQuickReplyPreview")?.value.trim() ||
          "";
        if (txt) svuCopyText(txt, "تم نسخ نص الرد السريع!");
      });

    // تفعيل / إيقاف محادثة الطلب
    document
      .getElementById("detailChatEnabledToggle")
      ?.addEventListener("change", (e) => {
        const orderId = window.getCurrentDetailOrderId?.();
        if (!orderId) return;
        SVU_DB.toggleOrderChat(orderId, e.target.checked);
        showToast(
          e.target.checked
            ? "تم فتح المحادثة الداخلية لهذا الطلب."
            : "تم إيقاف المحادثة الداخلية لهذا الطلب.",
          "info",
        );
      });

    // إرسال رسالة داخل محادثة الطلب
    const sendChat = () => {
      const orderId = window.getCurrentDetailOrderId?.();
      const input = document.getElementById("detailOrderChatInput");
      const txt = input ? input.value.trim() : "";
      if (!orderId || !txt) return;
      const res = SVU_DB.addOrderChatMessage(orderId, txt, "admin");
      if (!res.ok) return showToast(res.error || "تعذر الإرسال.", "warning");
      if (input) input.value = "";
      renderOrderChatStream(SVU_DB.getOrderById(orderId));
      renderOrdersTable();
    };
    document
      .getElementById("detailOrderChatSendBtn")
      ?.addEventListener("click", sendChat);
    document
      .getElementById("detailOrderChatInput")
      ?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          sendChat();
        }
      });
  }
  /* === نهاية الجزء 1 من 4 لملف svu-admin-pro.js === */
  /* =========================================================
     الجزء 2 من 4 (v3.0): مركز التحكم الشامل (شامل مفاتيح v3.0) +
     تحكّم صفحة التنزيل + غرف طلب الشلّة + عمولات ومستحقات المشرفين
     ========================================================= */

  const MASTER_FEATURE_META = [
    // الأدوات الأكاديمية (v2.0 + v3.0 أوفلاين)
    {
      key: "passCalculator",
      label: "حاسبة علامة النجاح (0.25 + 0.75)",
      group: "أدوات",
    },
    {
      key: "studyPlanMap",
      label: "خريطة الخطة الدراسية التفاعلية",
      group: "أدوات",
    },
    { key: "mockExam", label: "محاكي الامتحان الرسمي", group: "أدوات" },
    {
      key: "pdfTools",
      label: "دمج الصور لـ PDF + قسم التنزيلات",
      group: "أدوات",
    },
    { key: "examReminders", label: "منظّم مواعيد الامتحانات", group: "أدوات" },
    { key: "mofadalaRadar", label: "رادار المفاضلة والرسوم", group: "أدوات" },
    { key: "quickLinks", label: "قسم الإسعاف السريع والروابط", group: "أدوات" },
    { key: "partnerFinder", label: "ساحة «دوّر على شريك»", group: "أدوات" },
    {
      key: "studyRoom",
      label: "غرفة الدراسة والتركيز (Pomodoro)",
      group: "أدوات",
    },
    {
      key: "sessionRadar",
      label: "رادار تعارض الجلسات + خلفية القفل (أوفلاين)",
      group: "أدوات v3.0",
    },
    {
      key: "projectSplitter",
      label: "مقسّم المشاريع الجماعية أوفلاين",
      group: "أدوات v3.0",
    },
    {
      key: "offlineGlossary",
      label: "القاموس السياقي الجامعي أوفلاين",
      group: "أدوات v3.0",
    },
    {
      key: "timezoneSync",
      label: "مُزامن التوقيت الجامعي (تلقائي / اختيار البلد)",
      group: "أدوات v3.0",
    },
    {
      key: "privacyShield",
      label: "درع الخصوصية السريع (تمويه الأرقام Alt+P)",
      group: "أدوات v3.0",
    },

    // النمو والولاء والمبيعات
    {
      key: "referralProgram",
      label: "نظام «ادعُ صديقك» (للداعي فقط)",
      group: "نمو",
    },
    { key: "groupOrders", label: "نظام «طلب الشلّة» والكروبات", group: "نمو" },
    { key: "studentWallet", label: "محفظة الطالب الداخلية", group: "نمو" },
    { key: "bundles", label: "حزم وباقات المواد", group: "نمو" },
    { key: "loyaltyRanks", label: "رتب الولاء (VIP Levels)", group: "نمو" },
    { key: "luckyWheel", label: "عجلة الحظ التفاعلية", group: "نمو" },
    { key: "graduationCard", label: "بطاقة «مشواري نحو التخرج»", group: "نمو" },
    { key: "semesterWrapped", label: "ملخص «حصادك الفصلي»", group: "نمو" },
    {
      key: "autoReviews",
      label: "عرض التقييمات تلقائياً بالرئيسية",
      group: "نمو",
    },
    { key: "portfolio", label: "معرض نماذج من أعمالنا", group: "نمو" },
    { key: "capacityBar", label: "عدّاد المقاعد الحي", group: "نمو" },
    { key: "serviceQuiz", label: "مرشد اختيار الخدمة", group: "نمو" },
    { key: "guestPreview", label: "وضع الضيف التجريبي", group: "نمو" },
    { key: "livePolls", label: "التصويتات الأسبوعية الحية", group: "نمو" },
    { key: "semesterPulse", label: "الخط الزمني الحي للفصل", group: "نمو" },

    // تجربة الطلب والتفاعل
    {
      key: "smartBriefBuilder",
      label: "مُنشئ مواصفات الطلب الذكي",
      group: "الطلب",
    },
    {
      key: "liveOrderTracker",
      label: "متتبع الطلب الحي + بطاقة المشرف",
      group: "الطلب",
    },
    { key: "orderChat", label: "المحادثة الداخلية لكل طلب", group: "الطلب" },
    {
      key: "depositTeaser",
      label: "معاينة مموّهة لطلبات العربون",
      group: "الطلب",
    },
    {
      key: "orderEditAndInquiry",
      label: "تعديل قبل الدفع ثم استفسار",
      group: "الطلب",
    },
    {
      key: "invoiceExport",
      label: "فاتورة الخدمة (صورة / PDF)",
      group: "الطلب",
    },
    { key: "consultations", label: "حجز استشارة أو شرح سريع", group: "الطلب" },

    // الحيوية والحركة
    {
      key: "seasonsEngine",
      label: "محرك الأجواء والمواسم الحيّة",
      group: "تفاعل",
    },
    {
      key: "skyHeader",
      label: "ترويسة السماء المتفاعلة مع الوقت",
      group: "تفاعل",
    },
    { key: "customThemes", label: "ثيمات ألوان متعددة للطالب", group: "تفاعل" },
    { key: "smartBot", label: "المساعد الذكي العائم", group: "تفاعل" },
    { key: "unifiedSearch", label: "البحث السريع الموحّد", group: "تفاعل" },
    {
      key: "interactiveCards",
      label: "لمعة البطاقات والموجة 3D",
      group: "تفاعل",
    },
    { key: "animatedIcons", label: "الأيقونات الحية المتحركة", group: "تفاعل" },
    {
      key: "scrollReveal",
      label: "الظهور التدريجي وهياكل التحميل",
      group: "تفاعل",
    },
    { key: "swipeGestures", label: "إيماءات السحب والتحديث", group: "تفاعل" },
    {
      key: "newsTicker",
      label: "شريط الأخبار والعروض المتواصل",
      group: "تفاعل",
    },

    // لوحة التحكم (v2.0 + v3.0)
    { key: "adminKanban", label: "عرض الطلبات بنظام كانبان", group: "الإدارة" },
    {
      key: "adminAnalytics",
      label: "الرسوم البيانية التحليلية",
      group: "الإدارة",
    },
    {
      key: "adminCommissions",
      label: "عمولات ومستحقات المشرفين",
      group: "الإدارة",
    },
    {
      key: "adminQuickReplies",
      label: "قوالب الردود السريعة",
      group: "الإدارة",
    },
    {
      key: "adminWeeklyReport",
      label: "التقرير الأسبوعي الجاهز",
      group: "الإدارة",
    },
    {
      key: "adminCommandPalette",
      label: "البحث الخاطف Ctrl+K",
      group: "الإدارة",
    },
    {
      key: "adminZeroPendingCelebration",
      label: "احتفالية صفر طلبات معلّقة",
      group: "الإدارة",
    },
    {
      key: "adminManualOrders",
      label: "الطلبات اليدوية / واتساب والرابط السحري",
      group: "إدارة v3.0",
    },
    {
      key: "adminQualityGate",
      label: "بوابة فحص الجودة الإجبارية قبل التسليم",
      group: "إدارة v3.0",
    },
    {
      key: "adminFraudGuard",
      label: "فاحص الإشعارات المكرّرة ببصمة الصورة (dHash)",
      group: "إدارة v3.0",
    },
    {
      key: "adminWorkloadHeatmap",
      label: "رادار الاكتظاظ وخريطة الضغط (14 يوماً)",
      group: "إدارة v3.0",
    },
    {
      key: "adminDropOffRadar",
      label: "رادار تحليل التسرّب ونسبة التحويل",
      group: "إدارة v3.0",
    },
    {
      key: "adminWinBackRadar",
      label: "رادار استرجاع عملاء الـ VIP الغائبين",
      group: "إدارة v3.0",
    },
    {
      key: "adminCustomQuotes",
      label: "مُنشئ روابط «عرض السعر الخاص» للمشاريع",
      group: "إدارة v3.0",
    },
    {
      key: "adminPromoGenerator",
      label: "مولّد بوستات وستوريات العروض (A+ Studio)",
      group: "إدارة v3.0",
    },
    {
      key: "adminAuditUndo",
      label: "آلة الزمن والتراجع بضغطة زر (Audit & Undo)",
      group: "إدارة v3.0",
    },
    {
      key: "adminLivePreview",
      label: "المعاينة الحية لموبايل الطالب (Sandbox)",
      group: "إدارة v3.0",
    },
    {
      key: "adminUnansweredQueries",
      label: "رادار كلمات البحث بلا نتائج وإدارة القاموس",
      group: "إدارة v3.0",
    },
    {
      key: "adminPinLock",
      label: "القفل السريع للوحة برمز PIN (Alt+L)",
      group: "إدارة v3.0",
    },
  ];

  let _dlSlidesDraft = [];
  let _wheelSegmentsDraft = [];

  /* =========================================================
5. عرض وحفظ مركز التحكم الشامل (Master Control)
     ========================================================= */
  function renderDownloadSlidesEditor() {
    const wrap = document.getElementById("mcDlSlidesEditorList");
    if (!wrap) return;
    if (_dlSlidesDraft.length === 0) {
      wrap.innerHTML =
        '<div class="text-muted small p-2 bg-light rounded-3 border">لا توجد شرائح حالياً — اضغط «إضافة شريحة عرض».</div>';
      return;
    }

    wrap.innerHTML = _dlSlidesDraft
      .map(
        (s, idx) => `
      <div class="p-2 px-3 bg-light border rounded-3">
        <div class="row g-2 align-items-center">
          <div class="col-md-3">
            <input type="text" class="form-control form-control-sm fw-bold mc-slide-title" data-idx="${idx}" value="${esc(s.title || "")}" placeholder="عنوان الشريحة" />
          </div>
          <div class="col-md-4">
            <input type="text" class="form-control form-control-sm mc-slide-sub" data-idx="${idx}" value="${esc(s.subtitle || "")}" placeholder="وصف مختصر" />
          </div>
          <div class="col-md-3">
            <input type="text" class="form-control form-control-sm mc-slide-img" data-idx="${idx}" dir="ltr" value="${esc(s.image || "")}" placeholder="رابط صورة (اختياري)" />
          </div>
          <div class="col-md-2 d-flex gap-1 justify-content-end">
            <input type="color" class="form-control form-control-color form-control-sm mc-slide-col" data-idx="${idx}" value="${esc(s.color || "#0f2942")}" title="لون الخلفية" />
            <button type="button" class="btn btn-sm btn-outline-danger mc-slide-del" data-idx="${idx}" title="حذف"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      </div>`,
      )
      .join("");

    wrap.querySelectorAll(".mc-slide-title").forEach((el) => {
      el.addEventListener("input", () => {
        _dlSlidesDraft[Number(el.dataset.idx)].title = el.value;
      });
    });
    wrap.querySelectorAll(".mc-slide-sub").forEach((el) => {
      el.addEventListener("input", () => {
        _dlSlidesDraft[Number(el.dataset.idx)].subtitle = el.value;
      });
    });
    wrap.querySelectorAll(".mc-slide-img").forEach((el) => {
      el.addEventListener("input", () => {
        _dlSlidesDraft[Number(el.dataset.idx)].image = el.value.trim();
      });
    });
    wrap.querySelectorAll(".mc-slide-col").forEach((el) => {
      el.addEventListener("input", () => {
        _dlSlidesDraft[Number(el.dataset.idx)].color = el.value;
      });
    });
    wrap.querySelectorAll(".mc-slide-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        _dlSlidesDraft.splice(Number(btn.dataset.idx), 1);
        renderDownloadSlidesEditor();
      });
    });
  }

  function renderWheelSegmentsEditor() {
    const wrap = document.getElementById("mcWheelSegmentsEditor");
    if (!wrap) return;

    wrap.innerHTML = _wheelSegmentsDraft
      .map(
        (seg, idx) => `
      <div class="p-2 px-3 bg-light border rounded-3">
        <div class="row g-2 align-items-center">
          <div class="col-md-3">
            <input type="text" class="form-control form-control-sm fw-bold mc-w-label" data-idx="${idx}" value="${esc(seg.label || "")}" placeholder="نص الجائزة" />
          </div>
          <div class="col-md-3">
            <select class="form-select form-select-sm mc-w-type" data-idx="${idx}">
              <option value="percent_coupon" ${seg.type === "percent_coupon" ? "selected" : ""}>حسم نسبة (%)</option>
              <option value="wallet" ${seg.type === "wallet" ? "selected" : ""}>رصيد بالمحفظة (ل.س)</option>
              <option value="free_urgent" ${seg.type === "free_urgent" ? "selected" : ""}>استعجال مجاني</option>
              <option value="none" ${seg.type === "none" ? "selected" : ""}>حظ أوفر (بدون جائزة)</option>
            </select>
          </div>
          <div class="col-md-2">
            <input type="number" class="form-control form-control-sm mc-w-val" data-idx="${idx}" value="${Number(seg.value || 0)}" min="0" placeholder="القيمة" />
          </div>
          <div class="col-md-2">
            <input type="number" class="form-control form-control-sm mc-w-weight" data-idx="${idx}" value="${Number(seg.weight || 10)}" min="1" max="100" title="نسبة الاحتمال" placeholder="الاحتمال" />
          </div>
          <div class="col-md-2 d-flex justify-content-end">
            <input type="color" class="form-control form-control-color form-control-sm mc-w-col" data-idx="${idx}" value="${esc(seg.color || "#0f2942")}" />
          </div>
        </div>
      </div>`,
      )
      .join("");

    wrap.querySelectorAll(".mc-w-label").forEach((el) => {
      el.addEventListener("input", () => {
        _wheelSegmentsDraft[Number(el.dataset.idx)].label = el.value;
      });
    });
    wrap.querySelectorAll(".mc-w-type").forEach((el) => {
      el.addEventListener("change", () => {
        _wheelSegmentsDraft[Number(el.dataset.idx)].type = el.value;
      });
    });
    wrap.querySelectorAll(".mc-w-val").forEach((el) => {
      el.addEventListener("input", () => {
        _wheelSegmentsDraft[Number(el.dataset.idx)].value = Number(
          el.value || 0,
        );
      });
    });
    wrap.querySelectorAll(".mc-w-weight").forEach((el) => {
      el.addEventListener("input", () => {
        _wheelSegmentsDraft[Number(el.dataset.idx)].weight = Math.max(
          1,
          Number(el.value || 10),
        );
      });
    });
    wrap.querySelectorAll(".mc-w-col").forEach((el) => {
      el.addEventListener("input", () => {
        _wheelSegmentsDraft[Number(el.dataset.idx)].color = el.value;
      });
    });
  }

  function renderMasterControlSection() {
    if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;

    // 1. شبكة مفاتيح الميزات (v2.0 + v3.0)
    const flagsGrid = document.getElementById("masterFeatureFlagsGrid");
    if (flagsGrid) {
      const allFlags = SVU_FEATURES.getAll();
      flagsGrid.innerHTML = MASTER_FEATURE_META.map((item) => {
        const checked = allFlags[item.key] !== false;
        const isV3Group = String(item.group || "").includes("v3.0");
        const groupCls = isV3Group
          ? "bg-warning text-dark"
          : "bg-primary bg-opacity-10 text-primary";
        return `
          <div class="col-sm-6 col-xl-4">
            <div class="feature-flag-card d-flex align-items-center justify-content-between gap-2">
              <div class="lh-sm">
                <div class="fw-bold small">${esc(item.label)}</div>
                <span class="badge ${groupCls} mt-1" style="font-size:0.66rem;">${esc(item.group)}</span>
              </div>
              <div class="form-check form-switch mb-0">
                <input class="form-check-input mc-feature-toggle" type="checkbox" data-fkey="${esc(item.key)}" ${checked ? "checked" : ""} />
              </div>
            </div>
          </div>`;
      }).join("");
    }

    // 2. الأجواء والسماء والأخبار
    setVal("mcSeasonEffectSelect", SVU_CONFIG.seasonEffect || "none");
    setVal("mcSeasonIntensitySelect", SVU_CONFIG.seasonIntensity || "medium");
    setVal("mcSkyHeaderModeSelect", SVU_CONFIG.skyHeaderMode || "auto");
    const appTo = SVU_CONFIG.seasonApplyTo || {};
    const setChk = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(v);
    };
    setChk("mcSeasonPageHome", appTo.home !== false);
    setChk("mcSeasonPageStudent", appTo.student !== false);
    setChk("mcSeasonPageDownload", appTo.download !== false);
    setChk("mcSeasonPageAdmin", appTo.admin !== false);
    setVal("mcTickerSpeedInput", Number(SVU_CONFIG.newsTickerSpeed || 28));
    setVal(
      "mcTickerItemsTextarea",
      Array.isArray(SVU_CONFIG.newsTickerItems)
        ? SVU_CONFIG.newsTickerItems.join("\n")
        : "",
    );

    // 3. صفحة التنزيل (download.html)
    const dl = Object.assign(
      {},
      DEFAULT_SVU_CONFIG.downloadPage,
      SVU_CONFIG.downloadPage || {},
    );
    setVal("mcAppVersionInput", SVU_CONFIG.appVersion || "3.0");
    setVal(
      "mcApkUrlInput",
      SVU_CONFIG.apkDownloadUrl || "Academic-Advisor-A+.apk",
    );
    setVal("mcAppUpdateNoticeInput", SVU_CONFIG.appUpdateNotice || "");
    setVal("mcDlSizeTextInput", dl.apkSizeText || "");
    setVal("mcDlBadgeTextInput", dl.badgeText || "");
    setVal("mcDlHeroTitleInput", dl.heroTitle || "");
    setVal("mcDlHeroSubInput", dl.heroSubtitle || "");
    setVal("mcDlBtnTextInput", dl.downloadBtnText || "");
    setVal("mcDlWebBtnTextInput", dl.webBtnText || "");
    setVal("mcDlTrustTickerInput", dl.trustTickerText || "");
    setVal("mcDlExtraNoteInput", dl.extraNote || "");
    setChk("mcDlShowAurora", dl.showAuroraBg !== false);
    setChk("mcDlShow3DMockup", dl.show3DMockup !== false);
    setChk("mcDlShowCounters", dl.showAnimatedCounters !== false);
    setChk("mcDlShowPulse", dl.showLivePulse !== false);
    setChk("mcDlShowTrust", dl.showTrustTicker !== false);

    _dlSlidesDraft = JSON.parse(
      JSON.stringify(
        Array.isArray(dl.mockupSlides) && dl.mockupSlides.length
          ? dl.mockupSlides
          : DEFAULT_SVU_CONFIG.downloadPage.mockupSlides,
      ),
    );
    renderDownloadSlidesEditor();

    // 4. المقاعد والضغط العالي والفصل والمفاضلة
    setVal("mcCapTotalInput", Number(SVU_CONFIG.capacityTotal || 15));
    setVal("mcCapRemainingInput", Number(SVU_CONFIG.capacityRemaining || 6));
    setVal("mcCapLabelInput", SVU_CONFIG.capacityLabel || "");
    setChk("mcBusyEnabledCheck", Boolean(SVU_CONFIG.busyModeEnabled));
    setChk("mcBusyBlockUrgentCheck", Boolean(SVU_CONFIG.busyModeBlockUrgent));
    setVal("mcBusyTitleInput", SVU_CONFIG.busyModeTitle || "");
    setVal("mcBusyMessageInput", SVU_CONFIG.busyModeMessage || "");
    setVal("mcSemStageSelect", String(SVU_CONFIG.semesterStage || 2));
    setVal("mcSemEventTitleInput", SVU_CONFIG.semesterNextEventTitle || "");
    setVal("mcSemEventDateInput", SVU_CONFIG.semesterNextEventDate || "");
    setChk("mcMofadalaActiveCheck", Boolean(SVU_CONFIG.mofadalaActiveNow));
    setVal("mcMofadalaClosedMsg", SVU_CONFIG.mofadalaClosedMessage || "");
    setVal("mcMofadalaOpenNote", SVU_CONFIG.mofadalaOpenNote || "");

    // 5. النمو والدعوة والشلّة والخصوصية وعجلة الحظ
    setVal("mcRefModeSelect", SVU_CONFIG.referralRewardMode || "wallet");
    setVal("mcRefTypeSelect", SVU_CONFIG.referralRewardType || "fixed");
    setVal("mcRefValInput", Number(SVU_CONFIG.referralRewardValue || 25000));
    setVal(
      "mcRefMinOrderInput",
      Number(SVU_CONFIG.referralMinOrderAmount || 50000),
    );
    setVal(
      "mcGroupExpiryInput",
      Number(SVU_CONFIG.groupOrderExpiryHours || 48),
    );
    setChk(
      "mcGroupSinglePayerCheck",
      SVU_CONFIG.groupOrderAllowSinglePayer !== false,
    );
    setVal("mcRevPrivacySelect", SVU_CONFIG.reviewsPrivacyMode || "short_name");
    setVal("mcRevMinStarsSelect", String(SVU_CONFIG.reviewsMinStars || 4));
    setChk(
      "mcRevRequireApprovalCheck",
      SVU_CONFIG.reviewsRequireAdminApproval !== false,
    );
    setVal(
      "mcPartnerExpiryInput",
      Number(SVU_CONFIG.partnerPostExpiryDays || 14),
    );
    setChk(
      "mcPartnerNotifyAllCheck",
      SVU_CONFIG.partnerNotifySameCourseAll !== false,
    );
    setVal("mcWheelTriggerSelect", SVU_CONFIG.wheelTriggerMode || "both");
    setVal("mcWheelCooldownInput", Number(SVU_CONFIG.wheelCooldownDays || 7));
    setVal("mcWheelTitleInput", SVU_CONFIG.wheelTitle || "");

    _wheelSegmentsDraft = JSON.parse(
      JSON.stringify(
        Array.isArray(SVU_CONFIG.wheelSegments) &&
          SVU_CONFIG.wheelSegments.length
          ? SVU_CONFIG.wheelSegments
          : DEFAULT_SVU_CONFIG.wheelSegments,
      ),
    );
    renderWheelSegmentsEditor();
  }

  function collectMasterFeaturesIntoConfig() {
    if (!SVU_CONFIG.features) SVU_CONFIG.features = {};
    document.querySelectorAll(".mc-feature-toggle").forEach((el) => {
      const k = el.getAttribute("data-fkey");
      if (k) SVU_CONFIG.features[k] = Boolean(el.checked);
    });
  }

  function collectSeasonsIntoConfig() {
    SVU_CONFIG.seasonEffect =
      document.getElementById("mcSeasonEffectSelect")?.value || "none";
    SVU_CONFIG.seasonIntensity =
      document.getElementById("mcSeasonIntensitySelect")?.value || "medium";
    SVU_CONFIG.skyHeaderMode =
      document.getElementById("mcSkyHeaderModeSelect")?.value || "auto";
    SVU_CONFIG.seasonApplyTo = {
      home: Boolean(document.getElementById("mcSeasonPageHome")?.checked),
      student: Boolean(document.getElementById("mcSeasonPageStudent")?.checked),
      download: Boolean(
        document.getElementById("mcSeasonPageDownload")?.checked,
      ),
      admin: Boolean(document.getElementById("mcSeasonPageAdmin")?.checked),
    };
    SVU_CONFIG.newsTickerSpeed = Math.max(
      8,
      Number(document.getElementById("mcTickerSpeedInput")?.value || 28),
    );
    const rawLines =
      document.getElementById("mcTickerItemsTextarea")?.value || "";
    SVU_CONFIG.newsTickerItems = rawLines
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  }

  function collectDownloadPageIntoConfig() {
    SVU_CONFIG.appVersion =
      document.getElementById("mcAppVersionInput")?.value.trim() || "3.0";
    SVU_CONFIG.apkDownloadUrl =
      document.getElementById("mcApkUrlInput")?.value.trim() ||
      "Academic-Advisor-A+.apk";
    SVU_CONFIG.appUpdateNotice =
      document.getElementById("mcAppUpdateNoticeInput")?.value.trim() || "";

    SVU_CONFIG.downloadPage = Object.assign(
      {},
      DEFAULT_SVU_CONFIG.downloadPage,
      SVU_CONFIG.downloadPage || {},
      {
        apkSizeText:
          document.getElementById("mcDlSizeTextInput")?.value.trim() || "",
        badgeText:
          document.getElementById("mcDlBadgeTextInput")?.value.trim() || "",
        heroTitle:
          document.getElementById("mcDlHeroTitleInput")?.value.trim() || "",
        heroSubtitle:
          document.getElementById("mcDlHeroSubInput")?.value.trim() || "",
        downloadBtnText:
          document.getElementById("mcDlBtnTextInput")?.value.trim() || "",
        webBtnText:
          document.getElementById("mcDlWebBtnTextInput")?.value.trim() || "",
        trustTickerText:
          document.getElementById("mcDlTrustTickerInput")?.value.trim() || "",
        extraNote:
          document.getElementById("mcDlExtraNoteInput")?.value.trim() || "",
        showAuroraBg: Boolean(
          document.getElementById("mcDlShowAurora")?.checked,
        ),
        show3DMockup: Boolean(
          document.getElementById("mcDlShow3DMockup")?.checked,
        ),
        showAnimatedCounters: Boolean(
          document.getElementById("mcDlShowCounters")?.checked,
        ),
        showLivePulse: Boolean(
          document.getElementById("mcDlShowPulse")?.checked,
        ),
        showTrustTicker: Boolean(
          document.getElementById("mcDlShowTrust")?.checked,
        ),
        mockupSlides: _dlSlidesDraft.filter((s) => s && s.title),
      },
    );
  }

  function collectOpsIntoConfig() {
    SVU_CONFIG.capacityTotal = Math.max(
      1,
      Number(document.getElementById("mcCapTotalInput")?.value || 15),
    );
    SVU_CONFIG.capacityRemaining = Math.max(
      0,
      Number(document.getElementById("mcCapRemainingInput")?.value || 0),
    );
    SVU_CONFIG.capacityLabel =
      document.getElementById("mcCapLabelInput")?.value.trim() || "";
    SVU_CONFIG.busyModeEnabled = Boolean(
      document.getElementById("mcBusyEnabledCheck")?.checked,
    );
    SVU_CONFIG.busyModeBlockUrgent = Boolean(
      document.getElementById("mcBusyBlockUrgentCheck")?.checked,
    );
    SVU_CONFIG.busyModeTitle =
      document.getElementById("mcBusyTitleInput")?.value.trim() || "";
    SVU_CONFIG.busyModeMessage =
      document.getElementById("mcBusyMessageInput")?.value.trim() || "";
    SVU_CONFIG.semesterStage = Number(
      document.getElementById("mcSemStageSelect")?.value || 2,
    );
    SVU_CONFIG.semesterNextEventTitle =
      document.getElementById("mcSemEventTitleInput")?.value.trim() || "";
    SVU_CONFIG.semesterNextEventDate =
      document.getElementById("mcSemEventDateInput")?.value || "";
    SVU_CONFIG.mofadalaActiveNow = Boolean(
      document.getElementById("mcMofadalaActiveCheck")?.checked,
    );
    SVU_CONFIG.mofadalaClosedMessage =
      document.getElementById("mcMofadalaClosedMsg")?.value.trim() || "";
    SVU_CONFIG.mofadalaOpenNote =
      document.getElementById("mcMofadalaOpenNote")?.value.trim() || "";
  }

  function collectGrowthIntoConfig() {
    SVU_CONFIG.referralRewardMode =
      document.getElementById("mcRefModeSelect")?.value || "wallet";
    SVU_CONFIG.referralRewardType =
      document.getElementById("mcRefTypeSelect")?.value || "fixed";
    SVU_CONFIG.referralRewardValue = Math.max(
      0,
      Number(document.getElementById("mcRefValInput")?.value || 0),
    );
    SVU_CONFIG.referralMinOrderAmount = Math.max(
      0,
      Number(document.getElementById("mcRefMinOrderInput")?.value || 0),
    );
    SVU_CONFIG.groupOrderExpiryHours = Math.max(
      1,
      Number(document.getElementById("mcGroupExpiryInput")?.value || 48),
    );
    SVU_CONFIG.groupOrderAllowSinglePayer = Boolean(
      document.getElementById("mcGroupSinglePayerCheck")?.checked,
    );
    SVU_CONFIG.reviewsPrivacyMode =
      document.getElementById("mcRevPrivacySelect")?.value || "short_name";
    SVU_CONFIG.reviewsMinStars = Number(
      document.getElementById("mcRevMinStarsSelect")?.value || 4,
    );
    SVU_CONFIG.reviewsRequireAdminApproval = Boolean(
      document.getElementById("mcRevRequireApprovalCheck")?.checked,
    );
    SVU_CONFIG.partnerPostExpiryDays = Math.max(
      1,
      Number(document.getElementById("mcPartnerExpiryInput")?.value || 14),
    );
    SVU_CONFIG.partnerNotifySameCourseAll = Boolean(
      document.getElementById("mcPartnerNotifyAllCheck")?.checked,
    );
    SVU_CONFIG.wheelTriggerMode =
      document.getElementById("mcWheelTriggerSelect")?.value || "both";
    SVU_CONFIG.wheelCooldownDays = Math.max(
      1,
      Number(document.getElementById("mcWheelCooldownInput")?.value || 7),
    );
    SVU_CONFIG.wheelTitle =
      document.getElementById("mcWheelTitleInput")?.value.trim() || "";
    SVU_CONFIG.wheelSegments = _wheelSegmentsDraft;

    const loyDiscChk = document.getElementById(
      "mcLoyaltyDiscountsEnabledCheck",
    );
    if (loyDiscChk) {
      SVU_CONFIG.loyaltyDiscountsEnabled = Boolean(loyDiscChk.checked);
    }
    if (document.getElementById("mcLoyName_0")) {
      SVU_CONFIG.loyaltyTiers = (
        SVU_CONFIG.loyaltyTiers || DEFAULT_SVU_CONFIG.loyaltyTiers
      ).map((t, idx) => {
        const name =
          document.getElementById("mcLoyName_" + idx)?.value.trim() || t.name;
        const rawMin = document.getElementById("mcLoyMin_" + idx)?.value;
        const minOrders =
          rawMin === "" || isNaN(Number(rawMin))
            ? 0
            : Math.max(0, Number(rawMin));
        const rawDisc = document.getElementById("mcLoyDisc_" + idx)?.value;
        const discountPercent =
          rawDisc === "" || isNaN(Number(rawDisc))
            ? 0
            : Math.min(50, Math.max(0, Number(rawDisc)));
        return Object.assign({}, t, { name, minOrders, discountPercent });
      });
    }
    if (document.getElementById("mcGrpMem_0")) {
      const grpSrvChks = document.querySelectorAll(".mc-grp-srv-chk");
      if (grpSrvChks.length) {
        SVU_CONFIG.groupOrderAllowedServices = Array.from(grpSrvChks)
          .filter((c) => c.checked)
          .map((c) => c.value);
      }
      SVU_CONFIG.groupOrderTiers = (
        SVU_CONFIG.groupOrderTiers || DEFAULT_SVU_CONFIG.groupOrderTiers
      ).map((g, idx) => {
        const rawMem = document.getElementById("mcGrpMem_" + idx)?.value;
        const members =
          rawMem === "" || isNaN(Number(rawMem))
            ? 2
            : Math.max(2, Number(rawMem));
        const rawDisc = document.getElementById("mcGrpDisc_" + idx)?.value;
        const discountPercent =
          rawDisc === "" || isNaN(Number(rawDisc))
            ? 0
            : Math.min(60, Math.max(0, Number(rawDisc)));
        return {
          members,
          discountPercent,
          label: `${members} طلاب فأكثر (خصم ${discountPercent}%)`,
        };
      });
    }
  }

  function initMasterControlHandlers() {
    const saveNow = async (msg) => {
      if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
      await SVU_CATALOG.saveAll();
      if (window.SVU_EFFECTS?.syncSeason) window.SVU_EFFECTS.syncSeason();
      svuVibrate(25);
      playNotificationSound("success");
      showToast(msg || "تم حفظ التغييرات ونشرها فوراً!", "success");
      renderAllAdminViews();
    };

    document
      .getElementById("mcEnableAllFeaturesBtn")
      ?.addEventListener("click", () => {
        document.querySelectorAll(".mc-feature-toggle").forEach((el) => {
          el.checked = true;
        });
      });

    document
      .getElementById("mcSaveFeaturesBtn")
      ?.addEventListener("click", async () => {
        collectMasterFeaturesIntoConfig();
        await saveNow("تم حفظ مفاتيح تشغيل وإخفاء الميزات بنجاح!");
      });

    document
      .getElementById("mcSeasonsForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        collectSeasonsIntoConfig();
        await saveNow("تم تطبيق الأجواء والمواسم وترويسة السماء فوراً!");
      });

    document
      .getElementById("mcDlAddSlideBtn")
      ?.addEventListener("click", () => {
        _dlSlidesDraft.push({
          title: "ميزة جديدة",
          subtitle: "وصف مختصر يظهر داخل الموكاب",
          icon: "bi-stars",
          color: "#0f2942",
          image: "",
        });
        renderDownloadSlidesEditor();
      });

    document
      .getElementById("mcDownloadPageForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        collectDownloadPageIntoConfig();
        await saveNow("تم تحديث واجهة التنزيل (download.html) بنجاح!");
      });

    document
      .getElementById("mcOpsForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        collectOpsIntoConfig();
        await saveNow("تم حفظ إعدادات المقاعد والضغط العالي والمفاضلة!");
      });

    document
      .getElementById("mcGrowthForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        collectGrowthIntoConfig();
        await saveNow("تم حفظ إعدادات الولاء والدعوة والشلّة وعجلة الحظ!");
      });

    document
      .getElementById("mcQuickSaveAllBtn")
      ?.addEventListener("click", async () => {
        collectMasterFeaturesIntoConfig();
        collectSeasonsIntoConfig();
        collectDownloadPageIntoConfig();
        collectOpsIntoConfig();
        collectGrowthIntoConfig();
        await saveNow("تم حفظ ونشر جميع إعدادات مركز التحكم الشامل!");
      });
  }

  /* =========================================================
6. إدارة غرف «طلب الشلّة» والكروبات الجماعية (مع كشف تكرار رقم الحوالة)
     ========================================================= */
  function renderGroupOrdersAdmin() {
    const wrap = document.getElementById("groupOrdersAdminContainer");
    const cntBadge = document.getElementById("groupOrdersAdminCount");
    if (!wrap) return;

    const groups = (SVU_V2_MANAGER.getCommunity().groupOrders || []).slice();
    if (cntBadge) cntBadge.textContent = `${groups.length} غرفة`;

    if (groups.length === 0) {
      wrap.innerHTML =
        '<div class="col-12"><div class="p-3 bg-light border rounded-4 text-center text-muted small">لا توجد غرف «طلب شلّة» حالياً.</div></div>';
      return;
    }

    wrap.innerHTML = groups
      .map((g) => {
        const stMap = {
          collecting: {
            lbl: "بانتظار اكتمال الدفع",
            cls: "bg-warning text-dark",
          },
          activated: {
            lbl: "مفعّل كطلب " + (g.linkedOrderId || ""),
            cls: "bg-success",
          },
          cancelled: { lbl: "ملغي (مسترد للمحفظة)", cls: "bg-danger" },
        };
        const st = stMap[g.status] || stMap.collecting;
        const confirmedCount = (g.members || []).filter(
          (m) => m.paidStatus === "confirmed",
        ).length;

        const membersHtml = (g.members || [])
          .map((m) => {
            const pBadge =
              m.paidStatus === "confirmed"
                ? '<span class="badge bg-success">مؤكد</span>'
                : m.paidStatus === "submitted"
                  ? '<span class="badge bg-warning text-dark">أرسل إشعار</span>'
                  : '<span class="badge bg-secondary">لم يدفع</span>';
            const confirmBtn =
              g.status === "collecting" && m.paidStatus !== "confirmed"
                ? `<button type="button" class="btn btn-sm btn-success py-0 px-2" style="font-size:0.72rem;" onclick="SVU_ADMIN_PRO.confirmGroupMember('${escJs(g.id)}','${escJs(m.studentAccountId)}')">تأكيد دفعه</button>`
                : "";
            const imgBtn = m.receiptImage
              ? `<button type="button" class="btn btn-link btn-sm p-0" style="font-size:0.72rem;" onclick="openZoomImage('${escJs(m.receiptImage)}')">الإشعار</button>`
              : "";
            const dupRefHits =
              m.paymentRef &&
              typeof SVU_V3_MANAGER !== "undefined" &&
              typeof SVU_V3_MANAGER.findDuplicateReceipt === "function"
                ? SVU_V3_MANAGER.findDuplicateReceipt(
                    m.paymentRef,
                    "",
                    g.linkedOrderId || "",
                  )
                : [];
            const dupChip =
              dupRefHits.length > 0
                ? `<span class="badge bg-danger ms-1" style="font-size:0.65rem;" title="رقم الحوالة مطابق للطلب ${esc(dupRefHits[0].order.id)}"><i class="bi bi-shield-exclamation me-1"></i>مكرّر!</span>`
                : "";

            return `
              <div class="d-flex justify-content-between align-items-center gap-2 py-1 border-bottom small">
                <div>
                  <strong>${esc(m.studentName)}</strong>
                  <span class="text-muted">(${esc(m.studentId)})</span>${dupChip}
                  ${m.paymentRef ? `<div class="text-muted" style="font-size:0.7rem;" dir="ltr">Ref: ${esc(m.paymentRef)}</div>` : ""}
                </div>
                <div class="d-flex align-items-center gap-1">${imgBtn}${pBadge}${confirmBtn}</div>
              </div>`;
          })
          .join("");

        return `
          <div class="col-md-6">
            <div class="admin-card p-3 h-100">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge bg-dark">${esc(g.code)}</span>
                <span class="badge ${st.cls} rounded-pill">${esc(st.lbl)}</span>
              </div>
              <div class="fw-bold small mb-1">${esc(g.title || g.courseCode)}</div>
              <div class="text-muted mb-2" style="font-size:0.76rem;">
                المنشئ: <strong>${esc(g.creatorName)}</strong> • العدد: ${g.members.length}/${g.targetMembers} (دفعوا: ${confirmedCount}) • الإجمالي: <strong class="text-primary">${formatPrice(g.totalPrice)}</strong> (خصم ${g.discountPercent}%)
              </div>
              <div class="mb-2">${membersHtml}</div>
              ${
                g.status === "collecting"
                  ? `<div class="text-end mt-2">
                      <button type="button" class="btn btn-outline-danger btn-sm rounded-3" onclick="SVU_ADMIN_PRO.cancelGroupAndRefund('${escJs(g.id)}')">
                        <i class="bi bi-arrow-counterclockwise me-1"></i> إلغاء الغرفة واسترداد المدفوع لمحفظة كل طالب
                      </button>
                    </div>`
                  : ""
              }
            </div>
          </div>`;
      })
      .join("");
  }

  /* =========================================================
7. جدول عمولات ومستحقات المشرفين
     ========================================================= */
  function renderCommissionsTable() {
    const tbody = document.getElementById("commissionsTableBody");
    if (!tbody || !SVU_ADMIN_AUTH.isOwner()) return;

    const admins = SVU_ADMIN_AUTH.getAdmins().filter(
      (a) => !SVU_ADMIN_AUTH.isFounder(a),
    );
    if (admins.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="7" class="text-center py-4 text-muted">لا يوجد مشرفون مضافون بعد لحساب عمولاتهم.</td></tr>';
      return;
    }

    const activeOrders = SVU_DB.getOrders().filter(
      (o) => o && o.status !== "done" && o.status !== "cancelled",
    );

    tbody.innerHTML = admins
      .map((adm) => {
        const s = SVU_ADMIN_AUTH.getAdminCommissionSummary(adm.id);
        if (!s) return "";
        const ruleTxt =
          s.commissionValue > 0
            ? s.commissionType === "fixed"
              ? `${formatPrice(s.commissionValue)} / طلب`
              : `${s.commissionValue}% من قيمة الطلب`
            : "بدون عمولة";
        const activeLoad = activeOrders.filter(
          (o) => o.assignedAdminId === adm.id,
        ).length;
        const maxCap = Number(adm.maxActiveOrders || 5);

        return `
          <tr>
            <td>
              <div class="fw-bold">${esc(adm.name)}</div>
              <div class="text-muted" style="font-size:0.72rem;">الحمل النشط: ${activeLoad}/${maxCap}</div>
            </td>
            <td class="small">${esc(ruleTxt)}</td>
            <td class="fw-bold text-primary">${s.completedCount}</td>
            <td class="fw-bold text-success">${formatPrice(s.totalEarned)}</td>
            <td class="text-muted">${formatPrice(s.paidTotal)}</td>
            <td class="fw-bold ${s.remainingDue > 0 ? "text-danger" : "text-muted"}">${formatPrice(s.remainingDue)}</td>
            <td>
              <button type="button" class="btn btn-sm btn-outline-success rounded-3" ${s.remainingDue <= 0 ? "disabled" : ""} onclick="SVU_ADMIN_PRO.payoutCommission('${escJs(adm.id)}', ${s.remainingDue})">
                <i class="bi bi-cash-coin me-1"></i> تسليم دفعة
              </button>
            </td>
          </tr>`;
      })
      .join("");
  }
  /* === نهاية الجزء 2 من 4 لملف svu-admin-pro.js === */
  /* =========================================================
     الجزء 3 من 4 (v3.0): إدارة محتوى الأدوات والمجتمع (v2-content) +
     الخطة الدراسية (السنوات + المجموعات الاختيارية + التعديل) +
     البحث الخاطف Ctrl+K (مع أوامر v3.0) + التقرير الأسبوعي المطوّر + التصدير
     ========================================================= */

  const STUDY_YEAR_LABELS = {
    1: "السنة الأولى",
    2: "السنة الثانية",
    3: "السنة الثالثة",
    4: "السنة الرابعة",
    5: "السنة الخامسة",
    6: "مشروع التخرج",
  };

  function getStudyYearLabel(lvl) {
    const n = Number(lvl || 1);
    return STUDY_YEAR_LABELS[n] || `السنة ${n}`;
  }

  function resetPlanCourseForm() {
    setVal("v2PlanEditIndex", "");
    setVal("v2PlanCodeInput", "");
    setVal("v2PlanNameInput", "");
    setVal("v2PlanLevelInput", "1");
    setVal("v2PlanElectiveGroupInput", "");
    setVal("v2PlanPrereqsInput", "");

    const progSel = document.getElementById("v2PlanProgramSelect");
    if (progSel) progSel.disabled = false;

    const titleEl = document.getElementById("v2PlanFormTitle");
    if (titleEl) {
      titleEl.innerHTML =
        '<i class="bi bi-plus-circle me-1"></i> إضافة مادة للخطة الدراسية';
    }
    const submitBtn = document.getElementById("v2PlanSubmitBtn");
    if (submitBtn) {
      submitBtn.innerHTML =
        '<i class="bi bi-plus-lg me-1"></i> إضافة المادة للخطة';
    }
    document.getElementById("v2PlanCancelEditBtn")?.classList.add("d-none");
  }

  /* =========================================================
8. إدارة محتوى الأدوات والمجتمع (v2-content)
     ========================================================= */
  function createWatermarkedPortfolioImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const maxW = 720;
          let w = img.width;
          let h = img.height;
          if (w > maxW) {
            h = Math.round((h * maxW) / w);
            w = maxW;
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);

          // شريط دمغة احترافي أسفل الصورة باسم المنصة
          ctx.fillStyle = "rgba(15, 41, 66, 0.72)";
          ctx.fillRect(0, h - 34, w, 34);
          ctx.font = "bold 14px Tahoma, Arial, sans-serif";
          ctx.fillStyle = "#fde68a";
          ctx.textAlign = "right";
          ctx.fillText(
            (SVU_CONFIG.brandName || "المرشد الأكاديمي A+") +
              " — نموذج من أعمالنا",
            w - 14,
            h - 12,
          );
          resolve(canvas.toDataURL("image/jpeg", 0.76));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderV2ContentSection() {
    if (!SVU_ADMIN_AUTH.hasPermission("manageV2Content")) return;

    const content = SVU_V2_MANAGER.getContent();
    const examsData = SVU_V2_MANAGER.getExamsData();
    const portfolio = SVU_V2_MANAGER.getPortfolio();
    const comm = SVU_V2_MANAGER.getCommunity();

    // --- 1. تعبئة قوائم الأفرع والخدمات ---
    const progOptions = Object.entries(SVU_PROGRAMS)
      .map(([k, p]) => `<option value="${esc(k)}">${esc(p.name)}</option>`)
      .join("");
    ["v2PlanProgramSelect", "v2ExamProgSelect"].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = progOptions;
      if (prev && SVU_PROGRAMS[prev]) sel.value = prev;
    });

    const srvSel = document.getElementById("v2PortServiceSelect");
    if (srvSel) {
      const prevS = srvSel.value;
      srvSel.innerHTML = Object.entries(SVU_SERVICES)
        .map(([k, s]) => `<option value="${esc(k)}">${esc(s.name)}</option>`)
        .join("");
      if (prevS && SVU_SERVICES[prevS]) srvSel.value = prevS;
    }

    // --- 2. جدول مواد الخطة الدراسية للفرع المحدد (السنوات + المجموعات الاختيارية + التعديل) ---
    const selectedProg =
      document.getElementById("v2PlanProgramSelect")?.value ||
      Object.keys(SVU_PROGRAMS)[0] ||
      "tic";
    const planCourses = Array.isArray(content.studyPlans?.[selectedProg])
      ? content.studyPlans[selectedProg]
      : [];

    const groupCounts = {};
    let mandatoryCount = 0;
    planCourses.forEach((c) => {
      const grp = String(c.electiveGroup || "").trim();
      if (grp) {
        groupCounts[grp] = (groupCounts[grp] || 0) + 1;
      } else {
        mandatoryCount += 1;
      }
    });
    const uniqueGroups = Object.keys(groupCounts).sort((a, b) =>
      a.localeCompare(b, "ar"),
    );

    const dlEl = document.getElementById("v2PlanElectiveGroupsList");
    if (dlEl) {
      const defaultGroups = [
        "المجموعة A",
        "المجموعة B",
        "المجموعة C",
        "المجموعة D",
        "المجموعة E",
      ];
      const mergedGroups = Array.from(
        new Set([...defaultGroups, ...uniqueGroups]),
      );
      dlEl.innerHTML = mergedGroups
        .map((g) => `<option value="${esc(g)}"></option>`)
        .join("");
    }

    const filterSel = document.getElementById("v2PlanGroupFilter");
    let activeGroupFilter = "all";
    if (filterSel) {
      const prevFilter = filterSel.value || "all";
      filterSel.innerHTML =
        `<option value="all">جميع المواد (${planCourses.length})</option>` +
        `<option value="mandatory">الإجبارية فقط (${mandatoryCount})</option>` +
        uniqueGroups
          .map(
            (g) =>
              `<option value="${esc(g)}">${esc(g)} (${groupCounts[g]})</option>`,
          )
          .join("");
      if (
        prevFilter === "all" ||
        prevFilter === "mandatory" ||
        uniqueGroups.includes(prevFilter)
      ) {
        filterSel.value = prevFilter;
      } else {
        filterSel.value = "all";
      }
      activeGroupFilter = filterSel.value;
    }

    const filteredRows = planCourses
      .map((c, idx) => ({ course: c, idx }))
      .filter(({ course }) => {
        const grp = String(course.electiveGroup || "").trim();
        if (activeGroupFilter === "mandatory") return !grp;
        if (activeGroupFilter !== "all") return grp === activeGroupFilter;
        return true;
      });

    setText("v2PlanCountBadge", String(filteredRows.length));
    const planBody = document.getElementById("v2PlanTableBody");
    if (planBody) {
      planBody.innerHTML =
        filteredRows.length === 0
          ? '<tr><td colspan="5" class="text-center py-4 text-muted">لا توجد مواد مطابقة لهذا الفرع / الفلتر بعد.</td></tr>'
          : filteredRows
              .map(({ course: c, idx }) => {
                const grp = String(c.electiveGroup || "").trim();
                const grpBadge = grp
                  ? `<span class="badge bg-warning bg-opacity-25 text-dark border border-warning border-opacity-50">${esc(grp)}</span>`
                  : '<span class="badge bg-light text-muted border">إجبارية</span>';
                return `
              <tr>
                <td>
                  <span class="badge bg-primary me-1" dir="ltr">${esc(c.code)}</span>
                  <strong>${esc(c.name)}</strong>
                </td>
                <td class="small text-nowrap">${esc(getStudyYearLabel(c.level))}</td>
                <td class="text-nowrap">${grpBadge}</td>
                <td class="small text-muted" dir="ltr">${(c.prereqs || []).join(", ") || "—"}</td>
                <td class="text-nowrap">
                  <button type="button" class="btn btn-sm btn-outline-primary me-1" title="تعديل المادة"
                    onclick="SVU_ADMIN_PRO.editPlanCourse('${escJs(selectedProg)}', ${idx})">
                    <i class="bi bi-pencil"></i>
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-danger" title="حذف المادة"
                    onclick="SVU_ADMIN_PRO.deletePlanCourse('${escJs(selectedProg)}', ${idx})">
                    <i class="bi bi-trash"></i>
                  </button>
                </td>
              </tr>`;
              })
              .join("");
    }

    // --- 3. محاكي الامتحانات ---
    setVal(
      "v2ExamDefaultDur",
      Number(examsData.settings?.defaultDurationMin || 30),
    );
    setVal(
      "v2ExamPassingScore",
      Number(examsData.settings?.passingScore || 60),
    );
    const examVisChk = document.getElementById("v2ExamSectionVisibleCheck");
    if (examVisChk) examVisChk.checked = SVU_FEATURES.isEnabled("mockExam");

    const exams = Array.isArray(examsData.exams) ? examsData.exams : [];
    const qExamSel = document.getElementById("v2QuestionExamSelect");
    if (qExamSel) {
      const prevEx = qExamSel.value;
      qExamSel.innerHTML =
        exams.length === 0
          ? '<option value="">أنشئ اختباراً أولاً</option>'
          : exams
              .map(
                (ex) =>
                  `<option value="${esc(ex.id)}">${esc(ex.courseCode)} — ${esc(ex.title)} (${(ex.questions || []).length} سؤال)</option>`,
              )
              .join("");
      if (prevEx) qExamSel.value = prevEx;
    }

    const examsWrap = document.getElementById("v2ExamsAdminList");
    if (examsWrap) {
      examsWrap.innerHTML =
        exams.length === 0
          ? '<div class="text-center text-muted small py-4">لا توجد اختبارات تجريبية مضافة بعد.</div>'
          : exams
              .map(
                (ex) => `
              <div class="p-3 bg-light border rounded-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                  <span class="badge bg-dark me-1" dir="ltr">${esc(ex.courseCode)}</span>
                  <strong class="small">${esc(ex.title)}</strong>
                  <div class="text-muted" style="font-size:0.74rem;">
                    الفرع: ${esc(SVU_PROGRAMS[ex.programKey]?.name || ex.programKey)} • المدة: ${ex.durationMin || 30} د • الأسئلة: <strong>${(ex.questions || []).length}</strong>
                  </div>
                </div>
                <div class="d-flex gap-1">
                  <button type="button" class="btn btn-sm ${ex.active !== false ? "btn-outline-warning" : "btn-outline-success"}" onclick="SVU_ADMIN_PRO.toggleExamActive('${escJs(ex.id)}')">${ex.active !== false ? "إخفاء" : "إظهار"}</button>
                  <button type="button" class="btn btn-sm btn-outline-danger" onclick="SVU_ADMIN_PRO.deleteExam('${escJs(ex.id)}')"><i class="bi bi-trash"></i></button>
                </div>
              </div>`,
              )
              .join("");
    }

    // --- 4. معرض نماذج الأعمال ---
    const portVisChk = document.getElementById(
      "v2PortfolioSectionVisibleCheck",
    );
    if (portVisChk) portVisChk.checked = SVU_FEATURES.isEnabled("portfolio");
    const portGrid = document.getElementById("v2PortfolioAdminGrid");
    if (portGrid) {
      portGrid.innerHTML =
        portfolio.length === 0
          ? '<div class="col-12 text-center text-muted small py-4">لم يتم رفع نماذج أعمال بعد.</div>'
          : portfolio
              .map(
                (item) => `
              <div class="col-sm-6">
                <div class="border rounded-3 overflow-hidden bg-light h-100 d-flex flex-column">
                  <img src="${item.image}" alt="${esc(item.title)}" style="height:130px;width:100%;object-fit:cover;cursor:zoom-in;" onclick="openZoomImage(this.src)" />
                  <div class="p-2 flex-grow-1 d-flex flex-column justify-content-between">
                    <div>
                      <div class="fw-bold small">${esc(item.title)}</div>
                      ${item.badge ? `<span class="badge bg-warning text-dark mt-1" style="font-size:0.68rem;">${esc(item.badge)}</span>` : ""}
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-danger mt-2 w-100" onclick="SVU_ADMIN_PRO.deletePortfolioItem('${escJs(item.id)}')"><i class="bi bi-trash me-1"></i>حذف النموذج</button>
                  </div>
                </div>
              </div>`,
              )
              .join("");
    }

    // --- 5. الباقات + الإسعاف السريع + الردود السريعة + أوقات الاستشارات ---
    const bundlesEl = document.getElementById("v2BundlesAdminList");
    if (bundlesEl) {
      const bundles = content.bundles || [];
      bundlesEl.innerHTML =
        bundles.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد باقات مضافة.</div>'
          : bundles
              .map(
                (b) => `
              <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-center gap-2 small">
                <div><strong>${esc(b.title)}</strong> <span class="badge bg-success">-${b.discountPercent}%</span> • <strong class="text-primary">${formatPrice(b.bundlePrice)}</strong></div>
                <button type="button" class="btn btn-sm btn-outline-danger" onclick="SVU_ADMIN_PRO.deleteBundle('${escJs(b.id)}')"><i class="bi bi-trash"></i></button>
              </div>`,
              )
              .join("");
    }

    const qlEl = document.getElementById("v2QuickLinksAdminList");
    if (qlEl) {
      const links = content.quickLinks || [];
      qlEl.innerHTML =
        links.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد روابط.</div>'
          : links
              .map(
                (l) => `
              <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-center gap-2 small">
                <div class="text-truncate"><strong>${esc(l.title)}</strong><div class="text-muted text-truncate" style="font-size:0.72rem;">${esc(l.desc || l.url)}</div></div>
                <button type="button" class="btn btn-sm btn-outline-danger" onclick="SVU_ADMIN_PRO.deleteQuickLink('${escJs(l.id)}')"><i class="bi bi-trash"></i></button>
              </div>`,
              )
              .join("");
    }

    const qrEl = document.getElementById("v2QuickRepliesAdminList");
    if (qrEl) {
      const replies = content.quickReplyTemplates || [];
      qrEl.innerHTML =
        replies.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد قوالب.</div>'
          : replies
              .map(
                (r) => `
              <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-center gap-2 small">
                <div><strong>${esc(r.title)}</strong><div class="text-muted" style="font-size:0.72rem;">${esc(r.body)}</div></div>
                <button type="button" class="btn btn-sm btn-outline-danger" onclick="SVU_ADMIN_PRO.deleteQuickReply('${escJs(r.id)}')"><i class="bi bi-trash"></i></button>
              </div>`,
              )
              .join("");
    }

    const slotsEl = document.getElementById("v2ConsultSlotsAdminList");
    if (slotsEl) {
      const slots = content.consultationSlots || [];
      slotsEl.innerHTML =
        slots.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد أوقات مضافة.</div>'
          : slots
              .map(
                (s) => `
              <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-center gap-2 small">
                <div><i class="bi bi-clock text-primary me-1"></i><strong>${esc(s.day)}</strong> — ${esc(s.time)}</div>
                <button type="button" class="btn btn-sm btn-outline-danger" onclick="SVU_ADMIN_PRO.deleteConsultSlot('${escJs(s.id)}')"><i class="bi bi-trash"></i></button>
              </div>`,
              )
              .join("");
    }

    // --- 6. المجتمع: التصويتات + الاستشارات + ساحة الشريك + الموافقة على التقييمات ---
    const pollsEl = document.getElementById("v2PollsAdminList");
    if (pollsEl) {
      const polls = comm.polls || [];
      pollsEl.innerHTML =
        polls.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد تصويتات منشورة.</div>'
          : polls
              .map((p) => {
                const totalVotes = (p.options || []).reduce(
                  (acc, o) => acc + Number(o.votes || 0),
                  0,
                );
                return `
                  <div class="p-2 px-3 bg-light border rounded-3 small">
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                      <strong>${esc(p.question)}</strong>
                      <div class="d-flex gap-1">
                        <button type="button" class="btn btn-sm ${p.active !== false ? "btn-outline-warning" : "btn-outline-success"} py-0" onclick="SVU_ADMIN_PRO.togglePollActive('${escJs(p.id)}')">${p.active !== false ? "إيقاف" : "تفعيل"}</button>
                        <button type="button" class="btn btn-sm btn-outline-danger py-0" onclick="SVU_ADMIN_PRO.deletePoll('${escJs(p.id)}')"><i class="bi bi-trash"></i></button>
                      </div>
                    </div>
                    <div class="text-muted" style="font-size:0.74rem;">إجمالي الأصوات: <strong>${totalVotes}</strong></div>
                  </div>`;
              })
              .join("");
    }

    const consEl = document.getElementById("v2ConsultationsAdminList");
    if (consEl) {
      const consults = comm.consultations || [];
      consEl.innerHTML =
        consults.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد طلبات استشارة حالياً.</div>'
          : consults
              .slice(0, 25)
              .map(
                (c) => `
              <div class="p-2 px-3 bg-light border rounded-3 small">
                <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                  <strong>${esc(c.studentName)} — ${esc(c.topic)}</strong>
                  <span class="badge ${c.status === "approved" ? "bg-success" : c.status === "completed" ? "bg-secondary" : c.status === "rejected" ? "bg-danger" : "bg-warning text-dark"}">${esc(c.status)}</span>
                </div>
                <div class="text-muted mb-2" style="font-size:0.74rem;">الموعد: ${esc(c.slotLabel)} ${c.notes ? "• " + esc(c.notes) : ""}</div>
                <div class="d-flex flex-wrap gap-1">
                  ${c.status === "pending" ? `<button type="button" class="btn btn-sm btn-success py-0" onclick="SVU_ADMIN_PRO.updateConsultStatus('${escJs(c.id)}','approved')">موافقة وفتح الشات</button><button type="button" class="btn btn-sm btn-outline-danger py-0" onclick="SVU_ADMIN_PRO.updateConsultStatus('${escJs(c.id)}','rejected')">رفض</button>` : ""}
                  ${c.status === "approved" ? `<button type="button" class="btn btn-sm btn-primary py-0" onclick="SVU_ADMIN_PRO.openConsultChat('${escJs(c.id)}')"><i class="bi bi-chat-dots me-1"></i>المحادثة (${(c.messages || []).length})</button><button type="button" class="btn btn-sm btn-outline-secondary py-0" onclick="SVU_ADMIN_PRO.updateConsultStatus('${escJs(c.id)}','completed')">إنهاء</button>` : ""}
                </div>
              </div>`,
              )
              .join("");
    }

    const partEl = document.getElementById("v2PartnersAdminList");
    if (partEl) {
      const posts = comm.partnerPosts || [];
      partEl.innerHTML =
        posts.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد إعلانات في ساحة الشريك حالياً.</div>'
          : posts
              .slice(0, 30)
              .map(
                (p) => `
              <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-center gap-2 small">
                <div>
                  <strong>${esc(p.studentName)}</strong> — <span class="badge bg-primary">${esc(p.courseCode)}</span>
                  <div class="text-muted" style="font-size:0.72rem;">${esc(p.workType)} • خصوصية: ${esc(p.privacyMode)} • طلبات: ${(p.requests || []).length}</div>
                </div>
                <button type="button" class="btn btn-sm btn-outline-danger" onclick="SVU_ADMIN_PRO.deletePartnerPost('${escJs(p.id)}')"><i class="bi bi-trash"></i></button>
              </div>`,
              )
              .join("");
    }

    const revEl = document.getElementById("v2ReviewsApprovalList");
    if (revEl) {
      const ratedOrders = SVU_DB.getOrders().filter(
        (o) => o.rating && String(o.ratingComment || "").trim(),
      );
      revEl.innerHTML =
        ratedOrders.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد تقييمات مكتوبة من الطلاب بعد.</div>'
          : ratedOrders
              .slice(0, 20)
              .map(
                (o) => `
              <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-start gap-2 small">
                <div>
                  <span class="badge bg-warning text-dark me-1">${o.rating}/5 ★</span>
                  <strong>${esc(formatReviewerDisplayName(o.studentName, o.program))}</strong>
                  ${o.isManualOrder ? '<span class="badge bg-success bg-opacity-10 text-success ms-1" style="font-size:0.65rem;">يدوي</span>' : ""}
                  <div class="text-muted mt-1" style="font-size:0.74rem;">"${esc(o.ratingComment)}"</div>
                </div>
                <button type="button" class="btn btn-sm ${o.reviewApproved ? "btn-success" : "btn-outline-primary"} text-nowrap" onclick="SVU_ADMIN_PRO.toggleReviewApprove('${escJs(o.id)}')">
                  ${o.reviewApproved ? "معروض ✓" : "إظهار بالرئيسية"}
                </button>
              </div>`,
              )
              .join("");
    }
  }

  function initV2ContentHandlers() {
    document
      .getElementById("v2PlanProgramSelect")
      ?.addEventListener("change", () => {
        resetPlanCourseForm();
        const filterSel = document.getElementById("v2PlanGroupFilter");
        if (filterSel) filterSel.value = "all";
        renderV2ContentSection();
      });

    document
      .getElementById("v2PlanGroupFilter")
      ?.addEventListener("change", renderV2ContentSection);

    document
      .getElementById("v2PlanCancelEditBtn")
      ?.addEventListener("click", resetPlanCourseForm);

    document
      .getElementById("v2StudyPlanForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const prog = document.getElementById("v2PlanProgramSelect")?.value;
        const editIdxRaw = (
          document.getElementById("v2PlanEditIndex")?.value || ""
        ).trim();
        const code = (document.getElementById("v2PlanCodeInput")?.value || "")
          .trim()
          .toUpperCase();
        const name = (
          document.getElementById("v2PlanNameInput")?.value || ""
        ).trim();
        const level = Math.min(
          6,
          Math.max(
            1,
            Number(document.getElementById("v2PlanLevelInput")?.value || 1),
          ),
        );
        const electiveGroup = (
          document.getElementById("v2PlanElectiveGroupInput")?.value || ""
        ).trim();
        const prereqs = (
          document.getElementById("v2PlanPrereqsInput")?.value || ""
        )
          .split(/[،,]/)
          .map((x) => x.trim().toUpperCase())
          .filter(Boolean);

        if (!prog || !code || !name) return;

        const content = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getContent()));
        if (!content.studyPlans) content.studyPlans = {};
        if (!Array.isArray(content.studyPlans[prog])) {
          content.studyPlans[prog] = [];
        }

        const list = content.studyPlans[prog];
        const isEditing = editIdxRaw !== "" && !isNaN(Number(editIdxRaw));
        const editIdx = isEditing ? Number(editIdxRaw) : -1;

        const dupIdx = list.findIndex(
          (c, i) =>
            String(c.code || "")
              .trim()
              .toUpperCase() === code && i !== editIdx,
        );
        if (dupIdx !== -1) {
          return showToast(
            `المادة ${code} موجودة مسبقاً في هذا الفرع — استخدم زر التعديل بجانبها.`,
            "warning",
          );
        }

        const courseObj = { code, name, level, electiveGroup, prereqs };

        if (isEditing && editIdx >= 0 && editIdx < list.length) {
          list[editIdx] = courseObj;
          await SVU_V2_MANAGER.saveContent({ studyPlans: content.studyPlans });
          resetPlanCourseForm();
          playNotificationSound("success");
          showToast(`تم حفظ تعديلات المادة ${code} بنجاح!`, "success");
        } else {
          list.push(courseObj);
          await SVU_V2_MANAGER.saveContent({ studyPlans: content.studyPlans });
          setVal("v2PlanCodeInput", "");
          setVal("v2PlanNameInput", "");
          setVal("v2PlanPrereqsInput", "");
          document.getElementById("v2PlanCodeInput")?.focus();
          playNotificationSound("success");
          showToast(`تمت إضافة المادة ${code} للخطة الدراسية!`, "success");
        }

        renderV2ContentSection();
      });

    document
      .getElementById("v2SaveExamSettingsBtn")
      ?.addEventListener("click", async () => {
        const dur = Number(
          document.getElementById("v2ExamDefaultDur")?.value || 30,
        );
        const pass = Number(
          document.getElementById("v2ExamPassingScore")?.value || 60,
        );
        const visible = Boolean(
          document.getElementById("v2ExamSectionVisibleCheck")?.checked,
        );
        const cur = SVU_V2_MANAGER.getExamsData();
        await SVU_V2_MANAGER.saveExamsData({
          settings: Object.assign({}, cur.settings, {
            defaultDurationMin: dur,
            passingScore: pass,
          }),
          exams: cur.exams,
        });
        SVU_CONFIG.features.mockExam = visible;
        await SVU_CATALOG.saveAll();
        showToast("تم حفظ إعدادات محاكي الامتحان بنجاح!", "success");
      });

    document
      .getElementById("v2ExamCreateForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const programKey = document.getElementById("v2ExamProgSelect")?.value;
        const courseCode = document
          .getElementById("v2ExamCourseInput")
          ?.value.trim()
          .toUpperCase();
        const title = document.getElementById("v2ExamTitleInput")?.value.trim();
        const durationMin = Number(
          document.getElementById("v2ExamDurInput")?.value || 30,
        );
        if (!courseCode || !title) return;

        const cur = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getExamsData()));
        cur.exams.unshift({
          id: "EXM-" + Date.now().toString(36),
          programKey,
          courseCode,
          title,
          durationMin,
          passingScore: cur.settings?.passingScore || 60,
          active: true,
          questions: [],
        });
        await SVU_V2_MANAGER.saveExamsData(cur);
        e.target.reset();
        showToast("تم إنشاء الاختبار التجريبي بنجاح!", "success");
        renderV2ContentSection();
      });

    document
      .getElementById("v2ExamQuestionForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const examId = document.getElementById("v2QuestionExamSelect")?.value;
        const text = document
          .getElementById("v2QuestionTextInput")
          ?.value.trim();
        const options = [0, 1, 2, 3].map(
          (i) => document.getElementById("v2Opt" + i)?.value.trim() || "",
        );
        const correctIndex = Number(
          document.getElementById("v2CorrectOptSelect")?.value || 0,
        );
        const explanation =
          document.getElementById("v2QuestionExplainInput")?.value.trim() || "";
        if (!examId || !text) {
          return showToast("اختر اختباراً واكتب السؤال.", "warning");
        }

        const cur = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getExamsData()));
        const target = cur.exams.find((x) => x.id === examId);
        if (!target) return;
        if (!Array.isArray(target.questions)) target.questions = [];
        target.questions.push({
          id: "Q-" + Date.now().toString(36),
          text,
          options,
          correctIndex,
          explanation,
        });
        await SVU_V2_MANAGER.saveExamsData(cur);
        e.target.reset();
        setVal("v2QuestionExamSelect", examId);
        showToast("تمت إضافة السؤال لبنك الاختبار!", "success");
        renderV2ContentSection();
      });

    document
      .getElementById("v2PortfolioSectionVisibleCheck")
      ?.addEventListener("change", async (e) => {
        SVU_CONFIG.features.portfolio = Boolean(e.target.checked);
        await SVU_CATALOG.saveAll();
        showToast(
          e.target.checked
            ? "تم إظهار معرض الأعمال للطلاب!"
            : "تم إخفاء معرض الأعمال عن الطلاب.",
          "info",
        );
      });

    document
      .getElementById("v2PortfolioForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const file = document.getElementById("v2PortImageInput")?.files?.[0];
        if (!file) return showToast("اختر صورة للنموذج أولاً.", "warning");
        try {
          const imgUrl = await createWatermarkedPortfolioImage(file);
          const list = SVU_V2_MANAGER.getPortfolio().slice();
          list.unshift({
            id: "PRT-" + Date.now().toString(36),
            title: document.getElementById("v2PortTitleInput")?.value.trim(),
            serviceKey: document.getElementById("v2PortServiceSelect")?.value,
            badge:
              document.getElementById("v2PortBadgeInput")?.value.trim() || "",
            desc:
              document.getElementById("v2PortDescInput")?.value.trim() || "",
            image: imgUrl,
            active: true,
            createdAt: new Date().toISOString(),
          });
          await SVU_V2_MANAGER.savePortfolio(list);
          e.target.reset();
          showToast("تم نشر النموذج في المعرض بدمغة المنصة!", "success");
          renderV2ContentSection();
        } catch {
          showToast("تعذر رفع صورة النموذج.", "danger");
        }
      });

    document
      .getElementById("v2BundleForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const list = (SVU_V2_MANAGER.getContent().bundles || []).slice();
        list.unshift({
          id: "BND-" + Date.now().toString(36),
          title: document.getElementById("v2BundleTitle")?.value.trim(),
          discountPercent: Number(
            document.getElementById("v2BundleDiscount")?.value || 10,
          ),
          bundlePrice: Number(
            document.getElementById("v2BundlePrice")?.value || 0,
          ),
          desc: document.getElementById("v2BundleDesc")?.value.trim() || "",
          active: true,
        });
        await SVU_V2_MANAGER.saveContent({ bundles: list });
        e.target.reset();
        showToast("تمت إضافة الباقة بنجاح!", "success");
        renderV2ContentSection();
      });

    document
      .getElementById("v2QuickLinkForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const list = (SVU_V2_MANAGER.getContent().quickLinks || []).slice();
        list.push({
          id: "QL-" + Date.now().toString(36),
          title: document.getElementById("v2QlTitle")?.value.trim(),
          url: document.getElementById("v2QlUrl")?.value.trim(),
          desc: document.getElementById("v2QlDesc")?.value.trim() || "",
          icon: "bi-link-45deg",
        });
        await SVU_V2_MANAGER.saveContent({ quickLinks: list });
        e.target.reset();
        showToast("تمت إضافة الرابط لقسم الإسعاف السريع!", "success");
        renderV2ContentSection();
      });

    document
      .getElementById("v2QuickReplyForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const list = (
          SVU_V2_MANAGER.getContent().quickReplyTemplates || []
        ).slice();
        list.push({
          id: "QR-" + Date.now().toString(36),
          title: document.getElementById("v2QrTitle")?.value.trim(),
          body: document.getElementById("v2QrBody")?.value.trim(),
          channel: "both",
        });
        await SVU_V2_MANAGER.saveContent({ quickReplyTemplates: list });
        e.target.reset();
        showToast("تم حفظ قالب الرد السريع!", "success");
        renderV2ContentSection();
      });

    document
      .getElementById("v2ConsultSlotForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const list = (
          SVU_V2_MANAGER.getContent().consultationSlots || []
        ).slice();
        list.push({
          id: "SLT-" + Date.now().toString(36),
          day: document.getElementById("v2SlotDay")?.value.trim(),
          time: document.getElementById("v2SlotTime")?.value.trim(),
          active: true,
        });
        await SVU_V2_MANAGER.saveContent({ consultationSlots: list });
        e.target.reset();
        showToast("تمت إضافة موعد الاستشارة!", "success");
        renderV2ContentSection();
      });

    document
      .getElementById("v2PollCreateForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const question = document
          .getElementById("v2PollQuestion")
          ?.value.trim();
        const optsRaw = (document.getElementById("v2PollOptions")?.value || "")
          .split(/[،,]/)
          .map((x) => x.trim())
          .filter(Boolean);
        if (!question || optsRaw.length < 2) {
          return showToast(
            "أدخل سؤالاً وخيارين على الأقل مفصولين بفاصلة.",
            "warning",
          );
        }
        const polls = (SVU_V2_MANAGER.getCommunity().polls || []).slice();
        polls.unshift({
          id: "POL-" + Date.now().toString(36),
          question,
          options: optsRaw.map((text, idx) => ({
            id: "opt_" + idx,
            text,
            votes: 0,
          })),
          votedStudentIds: [],
          active: true,
          createdAt: new Date().toISOString(),
        });
        await SVU_V2_MANAGER.saveCommunity({ polls });
        e.target.reset();
        showToast("تم نشر التصويت الأسبوعي للطلاب!", "success");
        renderV2ContentSection();
      });
  }

  /* =========================================================
9. نافذة البحث والأوامر الخاطفة (Ctrl + K — مع أوامر v3.0)
     ========================================================= */
  function openCommandPalette() {
    if (!SVU_FEATURES.isEnabled("adminCommandPalette")) return;
    if (!_cmdModal) {
      const el = document.getElementById("commandPaletteModal");
      if (el) _cmdModal = new bootstrap.Modal(el);
    }
    const input = document.getElementById("cmdPaletteInput");
    if (input) input.value = "";
    renderCommandPaletteResults("");
    _cmdModal?.show();
    setTimeout(() => input?.focus(), 200);
  }

  function renderCommandPaletteResults(rawQ) {
    const box = document.getElementById("cmdPaletteResults");
    if (!box) return;
    const q = String(rawQ || "")
      .trim()
      .toLowerCase();
    const items = [];

    // 1. أوامر v3.0 السريعة
    if (window.SVU_ADMIN_V3) {
      const v3Actions = [
        {
          label: "إضافة طلب يدوي / واتساب لطلاب خارج التطبيق",
          sub: "أمر سريع v3.0",
          icon: "bi-whatsapp text-success",
          show: SVU_FEATURES.isEnabled("adminManualOrders"),
          run: () => SVU_ADMIN_V3.manualOrder.openModal(),
        },
        {
          label: "فاحص الإشعارات المكرّرة والمزوّرة (بصمة الصورة)",
          sub: "أمر أمان v3.0",
          icon: "bi-shield-exclamation text-danger",
          show: SVU_FEATURES.isEnabled("adminFraudGuard"),
          run: () => SVU_ADMIN_V3.fraudGuard.openModal(),
        },
        {
          label: "مفتاح الصيانة الانتقائي المتعدد",
          sub: "إيقاف خدمات أو أقسام محددة مؤقتاً",
          icon: "bi-cone-striped text-warning",
          show:
            SVU_ADMIN_AUTH.isOwner() ||
            SVU_ADMIN_AUTH.hasPermission("manageCatalog"),
          run: () => SVU_ADMIN_V3.maintenanceSwitch.openModal(),
        },
        {
          label: "روابط عرض السعر الخاص للمشاريع (Quotes)",
          sub: "توليد رابط بسعر وعربون مخصّص",
          icon: "bi-link-45deg text-info",
          show: SVU_FEATURES.isEnabled("adminCustomQuotes"),
          run: () => SVU_ADMIN_V3.customQuotes.openModal(),
        },
        {
          label: "خريطة الضغط التنبؤية (14 يوماً)",
          sub: "توقّع أيام الاكتظاظ",
          icon: "bi-calendar3-range-fill text-primary",
          show: SVU_FEATURES.isEnabled("adminWorkloadHeatmap"),
          run: () => SVU_ADMIN_V3.workloadHeatmap.openModal(),
        },
        {
          label: "حاسبة هامش الربح الصافي السرية",
          sub: "للمالك فقط",
          icon: "bi-lock-fill text-dark",
          show: SVU_ADMIN_AUTH.isOwner(),
          run: () => SVU_ADMIN_V3.netProfit.openModal(),
        },
        {
          label: "آلة الزمن والتراجع الفوري (Audit & Undo)",
          sub: "سجل التعديلات الحساسة",
          icon: "bi-clock-history text-secondary",
          show: SVU_FEATURES.isEnabled("adminAuditUndo"),
          run: () => SVU_ADMIN_V3.audit.openModal(),
        },
        {
          label: "قفل الشاشة السريع برمز PIN (Alt+L)",
          sub: "قفل فوري للوحة التحكم",
          icon: "bi-shield-lock-fill text-warning",
          show: SVU_FEATURES.isEnabled("adminPinLock"),
          run: () => SVU_ADMIN_V3.pinLock.lockScreen(),
        },
      ];

      v3Actions.forEach((act) => {
        if (!act.show) return;
        if (
          !q ||
          act.label.toLowerCase().includes(q) ||
          act.sub.toLowerCase().includes(q)
        ) {
          items.push({
            icon: act.icon,
            title: act.label,
            sub: act.sub,
            action: () => {
              _cmdModal?.hide();
              act.run();
            },
          });
        }
      });
    }

    // 2. أقسام اللوحة
    const sections = [
      {
        label: "مركز أدوات الإدارة المتقدّمة (v3.0)",
        sec: "v3-hub",
        icon: "bi-stars text-warning",
      },
      {
        label: "الإحصائيات العامة والرسوم البيانية",
        sec: "overview",
        icon: "bi-speedometer2",
      },
      {
        label: "إدارة الطلبات والكانبان",
        sec: "orders",
        icon: "bi-kanban-fill",
      },
      {
        label: "مراجعة الدفع وطلبات الشلّة",
        sec: "payments",
        icon: "bi-credit-card-2-front",
      },
      {
        label: "حسابات الطلاب والمحفظة",
        sec: "students",
        icon: "bi-people-fill",
      },
      {
        label: "مركز التحكم الشامل وصفحة التنزيل",
        sec: "master-control",
        icon: "bi-cpu-fill",
      },
      {
        label: "محتوى الأدوات والمجتمع",
        sec: "v2-content",
        icon: "bi-collection-fill",
      },
      {
        label: "الفريق والعمولات والنسخ الاحتياطي",
        sec: "team",
        icon: "bi-shield-lock-fill",
      },
    ];
    sections.forEach((s) => {
      if (!q || s.label.toLowerCase().includes(q)) {
        items.push({
          icon: s.icon,
          title: s.label,
          sub: "انتقال سريع للقسم",
          action: () => {
            _cmdModal?.hide();
            switchAdminSection(s.sec);
          },
        });
      }
    });

    // 3. البحث في الطلبات (شامل اليدوي ورمز التتبع وعرض السعر ورقم الحوالة)
    if (q) {
      SVU_ADMIN_AUTH.getVisibleOrders()
        .filter(
          (o) =>
            String(o.id || "")
              .toLowerCase()
              .includes(q) ||
            String(o.studentName || "")
              .toLowerCase()
              .includes(q) ||
            String(o.courseCode || "")
              .toLowerCase()
              .includes(q) ||
            String(o.paymentRef || "")
              .toLowerCase()
              .includes(q) ||
            String(o.guestToken || "")
              .toLowerCase()
              .includes(q) ||
            String(o.quoteId || "")
              .toLowerCase()
              .includes(q) ||
            String(o.customServiceTitle || "")
              .toLowerCase()
              .includes(q),
        )
        .slice(0, 6)
        .forEach((o) => {
          items.push({
            icon: o.isManualOrder
              ? "bi-whatsapp text-success"
              : "bi-file-earmark-text",
            title: `الطلب ${o.id} — ${o.studentName}${o.isManualOrder ? " (يدوي)" : ""}`,
            sub: `${o.courseCode} • ${formatPrice(o.price)}`,
            action: () => {
              _cmdModal?.hide();
              openOrderDetailsModal(o.id);
            },
          });
        });

      // 4. البحث في الطلاب
      SVU_AUTH.getStudents()
        .filter(
          (s) =>
            String(s.fullName || "")
              .toLowerCase()
              .includes(q) ||
            String(s.studentId || "")
              .toLowerCase()
              .includes(q) ||
            String(s.phone || "").includes(q),
        )
        .slice(0, 5)
        .forEach((s) => {
          items.push({
            icon: "bi-person-vcard-fill",
            title: `الطالب: ${s.fullName}`,
            sub: `${s.studentId} • ${s.phone}`,
            action: () => {
              _cmdModal?.hide();
              openStudentProfileAdminModal(s.id);
            },
          });
        });
    }

    if (items.length === 0) {
      box.innerHTML =
        '<div class="text-center text-muted small py-4">لا توجد نتائج مطابقة.</div>';
      return;
    }

    box.innerHTML = items
      .map(
        (it, idx) => `
      <div class="cmd-k-item" data-cmd-idx="${idx}">
        <div class="d-flex align-items-center gap-2">
          <i class="bi ${esc(it.icon)} text-primary"></i>
          <div>
            <div class="fw-bold small">${esc(it.title)}</div>
            <div class="text-muted" style="font-size:0.73rem;">${esc(it.sub)}</div>
          </div>
        </div>
        <i class="bi bi-arrow-return-left text-muted small"></i>
      </div>`,
      )
      .join("");

    box.querySelectorAll(".cmd-k-item").forEach((el) => {
      el.addEventListener("click", () => {
        const idx = Number(el.getAttribute("data-cmd-idx"));
        items[idx]?.action();
      });
    });
  }

  /* =========================================================
10. التقرير الأسبوعي الجاهز بضغطة زر (محدّث لـ v3.0)
     ========================================================= */
  function openWeeklyReport() {
    if (!_weeklyModal) {
      const el = document.getElementById("weeklyReportModal");
      if (el) _weeklyModal = new bootstrap.Modal(el);
    }
    const body = document.getElementById("weeklyReportBody");
    if (!body) return;

    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weekOrders = SVU_ADMIN_AUTH.getVisibleOrders().filter(
      (o) => new Date(o.createdAt || 0).getTime() >= cutoff,
    );
    const weekStudents = SVU_AUTH.getStudents().filter(
      (s) => new Date(s.createdAt || 0).getTime() >= cutoff,
    );

    let weekCollected = 0;
    let weekDone = 0;
    let weekManual = 0;
    let weekNetProfit = 0;

    weekOrders.forEach((o) => {
      if (o.isManualOrder) weekManual += 1;
      if (o.status !== "cancelled") {
        const fin = getOrderFinancials(o);
        weekCollected += fin.paidAmount;
        if (
          SVU_ADMIN_AUTH.isOwner() &&
          typeof SVU_V3_MANAGER !== "undefined" &&
          typeof SVU_V3_MANAGER.calculateOrderNetProfit === "function"
        ) {
          weekNetProfit += SVU_V3_MANAGER.calculateOrderNetProfit({
            price: fin.paidAmount,
            assignedAdminId: o.assignedAdminId,
          }).netProfitSyp;
        }
      }
      if (o.status === "done") weekDone += 1;
    });

    const dupCount = window.SVU_ADMIN_V3?.fraudGuard
      ? window.SVU_ADMIN_V3.fraudGuard.scanAllOrders().length
      : 0;

    const ownerProfitHtml = SVU_ADMIN_AUTH.isOwner()
      ? `<div class="p-3 bg-success bg-opacity-10 border border-success border-opacity-25 rounded-4 mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2 small">
          <span><i class="bi bi-lock-fill text-success me-1"></i><strong>صافي الربح الأسبوعي التقديري للمالك (بعد العمولات):</strong></span>
          <strong class="text-success fs-6">${formatPrice(weekNetProfit)}</strong>
        </div>`
      : "";

    const dupAlertHtml =
      dupCount > 0
        ? `<div class="alert alert-danger py-2 px-3 small mb-3">
            <i class="bi bi-shield-exclamation me-1"></i>يوجد <strong>${dupCount}</strong> حالة تطابق/تكرار إشعار تحتاج مراجعة في فاحص الإشعارات.
          </div>`
        : "";

    body.innerHTML = `
      <div class="text-center mb-4 pb-3 border-bottom">
        <h5 class="fw-bold text-primary mb-1">${esc(SVU_CONFIG.brandName || "المرشد الأكاديمي A+")}</h5>
        <div class="text-muted small">التقرير الأسبوعي المختصر (آخر 7 أيام — حتى ${formatArabicDate(new Date().toISOString())})</div>
      </div>
      <div class="row g-3 mb-3 text-center">
        <div class="col-6 col-md-3"><div class="p-3 bg-light rounded-4 border"><div class="small text-muted">طلبات الأسبوع</div><div class="fs-4 fw-bold text-primary">${weekOrders.length}</div><div class="text-muted" style="font-size:0.7rem;">منها ${weekManual} يدوي</div></div></div>
        <div class="col-6 col-md-3"><div class="p-3 bg-light rounded-4 border"><div class="small text-muted">المكتملة</div><div class="fs-4 fw-bold text-success">${weekDone}</div></div></div>
        <div class="col-6 col-md-3"><div class="p-3 bg-light rounded-4 border"><div class="small text-muted">طلاب جدد</div><div class="fs-4 fw-bold text-info">${weekStudents.length}</div></div></div>
        <div class="col-6 col-md-3"><div class="p-3 bg-light rounded-4 border"><div class="small text-muted">المحصّل فعلياً</div><div class="fs-6 fw-bold text-success mt-1">${formatPrice(weekCollected)}</div></div></div>
      </div>
      ${ownerProfitHtml}
      ${dupAlertHtml}
      <div class="small text-muted">
        إجمالي الطلاب الكلي بالمنصة: <strong>${SVU_AUTH.getStudents().length}</strong> • إجمالي الطلبات الكلي: <strong>${SVU_DB.getOrders().length}</strong>
      </div>`;

    _weeklyModal?.show();
  }

  /* =========================================================
11. محادثة الاستشارة في لوحة التحكم
     ========================================================= */
  function openConsultChat(consultId) {
    _activeConsultChatId = consultId;
    if (!_consultChatModal) {
      const el = document.getElementById("consultChatAdminModal");
      if (el) _consultChatModal = new bootstrap.Modal(el);
    }
    renderConsultChatStream();
    _consultChatModal?.show();
  }

  function renderConsultChatStream() {
    if (!_activeConsultChatId) return;
    const item = (SVU_V2_MANAGER.getCommunity().consultations || []).find(
      (c) => c.id === _activeConsultChatId,
    );
    if (!item) return;
    setText(
      "consultChatAdminTitle",
      `استشارة: ${item.studentName} (${item.topic})`,
    );
    const stream = document.getElementById("consultChatAdminStream");
    if (!stream) return;
    const msgs = item.messages || [];
    stream.innerHTML =
      msgs.length === 0
        ? '<div class="text-center text-muted small py-3">ابدأ المحادثة مع الطالب هنا.</div>'
        : msgs
            .map(
              (m) => `
            <div class="order-chat-bubble ${m.senderType === "admin" ? "is-admin" : "is-student"}">
              <div class="fw-bold" style="font-size:0.72rem;">${esc(m.senderName)}</div>
              <div>${esc(m.text)}</div>
            </div>`,
            )
            .join("");
    stream.scrollTop = stream.scrollHeight;
  }

  /* =========================================================
12. التهيئة العامة وتصدير SVU_ADMIN_PRO
     ========================================================= */
  function init() {
    if (_initialized) return;
    _initialized = true;

    initKanbanHandlers();
    initOrderDetailsExtrasHandlers();
    initMasterControlHandlers();
    initV2ContentHandlers();

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
        e.preventDefault();
        openCommandPalette();
      }
    });

    document
      .getElementById("cmdPaletteInput")
      ?.addEventListener("input", (e) => {
        renderCommandPaletteResults(e.target.value);
      });

    document
      .getElementById("btnPrintWeeklyReport")
      ?.addEventListener("click", () => window.print());

    const sendConsultMsg = async () => {
      const input = document.getElementById("consultChatAdminInput");
      const txt = input ? input.value.trim() : "";
      if (!_activeConsultChatId || !txt) return;
      await SVU_V2_MANAGER.addConsultationMessage(
        _activeConsultChatId,
        txt,
        "admin",
      );
      if (input) input.value = "";
      renderConsultChatStream();
    };
    document
      .getElementById("consultChatAdminSendBtn")
      ?.addEventListener("click", sendConsultMsg);
    document
      .getElementById("consultChatAdminInput")
      ?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          sendConsultMsg();
        }
      });
  }

  function renderAll() {
    if (!SVU_ADMIN_AUTH.getCurrentAdmin()) return;
    renderProgressRings();
    renderAnalyticsCharts();
    renderGroupOrdersAdmin();
    if (currentActiveSection === "master-control") renderMasterControlSection();
    if (currentActiveSection === "v2-content") renderV2ContentSection();
    if (SVU_ADMIN_AUTH.isOwner()) renderCommissionsTable();
    if (_activeConsultChatId) renderConsultChatStream();
  }

  function onSectionSwitch(sectionName) {
    if (sectionName === "overview") {
      renderProgressRings();
      renderAnalyticsCharts();
    } else if (sectionName === "master-control") {
      renderMasterControlSection();
    } else if (sectionName === "v2-content") {
      renderV2ContentSection();
    } else if (sectionName === "payments") {
      renderGroupOrdersAdmin();
    } else if (sectionName === "team") {
      renderCommissionsTable();
    } else if (sectionName === "orders" && _ordersViewMode === "kanban") {
      renderKanbanBoard();
    }
  }

  window.SVU_ADMIN_PRO = {
    init,
    renderAll,
    onSectionSwitch,
    renderKanbanBoard,
    syncOrderDetailsExtras,
    renderGroupOrdersAdmin,
    renderCommissionsTable,
    openCommandPalette,
    openWeeklyReport,
    openConsultChat,

    async confirmGroupMember(groupId, memberStuId) {
      const res = await SVU_V2_MANAGER.confirmGroupMemberPayment(
        groupId,
        memberStuId,
      );
      if (!res.ok) return showToast(res.error || "تعذر التأكيد.", "danger");
      playNotificationSound("success");
      showToast(
        res.activated
          ? "اكتمل دفع جميع أفراد الشلّة! تم اعتماد الطلب وتحويله للعمل تلقائياً."
          : "تم تأكيد دفعة العضو بنجاح!",
        "success",
      );
      renderAllAdminViews();
    },

    async cancelGroupAndRefund(groupId) {
      const ok = await svuConfirm({
        title: "إلغاء غرفة الشلّة والاسترداد",
        message:
          "سيتم إلغاء الغرفة وإرجاع المبالغ المؤكدة تلقائياً إلى محفظة كل طالب دفع. متابعة؟",
        confirmText: "نعم، إلغاء واسترداد",
        cancelText: "تراجع",
        variant: "danger",
      });
      if (!ok) return;
      const res = await SVU_V2_MANAGER.cancelGroupOrderAndRefund(groupId);
      if (!res.ok) return showToast(res.error || "تعذر الإلغاء.", "danger");
      showToast("تم إلغاء الغرفة واسترداد المبالغ لمحافظ الطلاب!", "warning");
      renderAllAdminViews();
    },

    async payoutCommission(adminId, maxDue) {
      const valStr = await svuPrompt({
        title: "تسجيل دفعة عمولة لمشرف",
        message: `المتبقي المستحق لهذا المشرف: ${formatPrice(maxDue)}`,
        defaultValue: String(maxDue),
        inputType: "number",
        confirmText: "تسجيل الدفعة",
        cancelText: "إلغاء",
      });
      if (!valStr) return;
      const res = await SVU_ADMIN_AUTH.recordCommissionPayout(
        adminId,
        Number(valStr),
      );
      if (!res.ok) return showToast(res.error, "danger");
      playNotificationSound("success");
      showToast("تم تسجيل دفعة العمولة بنجاح!", "success");
      renderCommissionsTable();
    },

    editPlanCourse(progKey, idx) {
      const course = SVU_V2_MANAGER.getContent().studyPlans?.[progKey]?.[idx];
      if (!course) return;

      const progSel = document.getElementById("v2PlanProgramSelect");
      if (progSel) {
        progSel.value = progKey;
        progSel.disabled = true;
      }

      setVal("v2PlanEditIndex", String(idx));
      setVal("v2PlanCodeInput", course.code || "");
      setVal("v2PlanNameInput", course.name || "");
      setVal("v2PlanLevelInput", String(Number(course.level || 1)));
      setVal("v2PlanElectiveGroupInput", course.electiveGroup || "");
      setVal("v2PlanPrereqsInput", (course.prereqs || []).join(", "));

      const titleEl = document.getElementById("v2PlanFormTitle");
      if (titleEl) {
        titleEl.innerHTML = `<i class="bi bi-pencil-square text-warning me-1"></i> تعديل المادة: <span dir="ltr">${esc(course.code)}</span>`;
      }
      const submitBtn = document.getElementById("v2PlanSubmitBtn");
      if (submitBtn) {
        submitBtn.innerHTML =
          '<i class="bi bi-check2-circle me-1"></i> حفظ تعديلات المادة';
      }
      document
        .getElementById("v2PlanCancelEditBtn")
        ?.classList.remove("d-none");

      document
        .getElementById("v2StudyPlanForm")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("v2PlanNameInput")?.focus();
    },

    async deletePlanCourse(progKey, idx) {
      const content = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getContent()));
      if (!Array.isArray(content.studyPlans?.[progKey])) return;
      const targetCode = content.studyPlans[progKey][idx]?.code || "";
      content.studyPlans[progKey].splice(idx, 1);
      await SVU_V2_MANAGER.saveContent({ studyPlans: content.studyPlans });
      resetPlanCourseForm();
      showToast(
        targetCode
          ? `تم حذف المادة ${targetCode} من الخطة.`
          : "تم حذف المادة من الخطة.",
        "warning",
      );
      renderV2ContentSection();
    },

    async toggleExamActive(examId) {
      const cur = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getExamsData()));
      const ex = cur.exams.find((x) => x.id === examId);
      if (!ex) return;
      ex.active = ex.active === false ? true : false;
      await SVU_V2_MANAGER.saveExamsData(cur);
      renderV2ContentSection();
    },

    async deleteExam(examId) {
      const cur = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getExamsData()));
      cur.exams = cur.exams.filter((x) => x.id !== examId);
      await SVU_V2_MANAGER.saveExamsData(cur);
      renderV2ContentSection();
    },

    async deletePortfolioItem(id) {
      const list = SVU_V2_MANAGER.getPortfolio().filter((x) => x.id !== id);
      await SVU_V2_MANAGER.savePortfolio(list);
      renderV2ContentSection();
    },

    async deleteBundle(id) {
      const list = (SVU_V2_MANAGER.getContent().bundles || []).filter(
        (x) => x.id !== id,
      );
      await SVU_V2_MANAGER.saveContent({ bundles: list });
      renderV2ContentSection();
    },

    async deleteQuickLink(id) {
      const list = (SVU_V2_MANAGER.getContent().quickLinks || []).filter(
        (x) => x.id !== id,
      );
      await SVU_V2_MANAGER.saveContent({ quickLinks: list });
      renderV2ContentSection();
    },

    async deleteQuickReply(id) {
      const list = (
        SVU_V2_MANAGER.getContent().quickReplyTemplates || []
      ).filter((x) => x.id !== id);
      await SVU_V2_MANAGER.saveContent({ quickReplyTemplates: list });
      renderV2ContentSection();
    },

    async deleteConsultSlot(id) {
      const list = (SVU_V2_MANAGER.getContent().consultationSlots || []).filter(
        (x) => x.id !== id,
      );
      await SVU_V2_MANAGER.saveContent({ consultationSlots: list });
      renderV2ContentSection();
    },

    async togglePollActive(pollId) {
      const polls = JSON.parse(
        JSON.stringify(SVU_V2_MANAGER.getCommunity().polls || []),
      );
      const p = polls.find((x) => x.id === pollId);
      if (!p) return;
      p.active = p.active === false ? true : false;
      await SVU_V2_MANAGER.saveCommunity({ polls });
      renderV2ContentSection();
    },

    async deletePoll(pollId) {
      const polls = (SVU_V2_MANAGER.getCommunity().polls || []).filter(
        (x) => x.id !== pollId,
      );
      await SVU_V2_MANAGER.saveCommunity({ polls });
      renderV2ContentSection();
    },

    async deletePartnerPost(postId) {
      await SVU_V2_MANAGER.deletePartnerPost(postId);
      renderV2ContentSection();
    },

    async updateConsultStatus(consultId, status) {
      await SVU_V2_MANAGER.updateConsultationStatus(consultId, status);
      showToast("تم تحديث حالة الاستشارة وإشعار الطالب.", "success");
      renderV2ContentSection();
    },

    toggleReviewApprove(orderId) {
      const ord = SVU_DB.getOrderById(orderId);
      if (!ord) return;
      const next = !Boolean(ord.reviewApproved);
      SVU_DB.updateOrder(orderId, { reviewApproved: next });
      showToast(
        next
          ? "تم اعتماد التقييم لعرضه في الرئيسية!"
          : "تم إخفاء التقييم من الرئيسية.",
        "info",
      );
      renderV2ContentSection();
    },
  };
})();
/* === نهاية الجزء 3 من 4 لملف svu-admin-pro.js === */
/* =========================================================
   الجزء 4 من 4 (v3.0): ملحق استكمال لوحة التحكم المتقدّمة
1. محرّر قواعد رادار المفاضلة لكل فرع + استيراد/تصدير JSON
2. محرّر رتب الولاء + شرائح طلب الشلّة + إضافة/حذف شرائح العجلة
3. محرّر بطاقات المزايا الـ 3 لصفحة التنزيل + معاينة الموبايل الحية
4. الإضافة الجماعية السريعة للخطة (السنة + المتطلبات + المجموعة الاختيارية)
5. إعدادات محاكي الامتحان المتقدمة + استعراض وحذف الأسئلة الفردية بأمان
6. محرّر المساعد الذكي العائم + مُنشئ مواصفات الطلب الذكي + ربط قاموس v3.0
   ========================================================= */
(function () {
  "use strict";

  const esc = (s) =>
    typeof escapeHtml === "function"
      ? escapeHtml(s)
      : String(s || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");

  const escJs = (s) =>
    typeof escapeJs === "function"
      ? escapeJs(s)
      : String(s || "")
          .replace(/\\/g, "\\\\")
          .replace(/'/g, "\\'");

  const MOFADALA_CERT_OPTIONS = [
    "علمي",
    "أدبي",
    "مهني معلوماتية",
    "تجاري",
    "معهد تقاني",
    "إجازة جامعية",
  ];

  /* =========================================================
1. محرّر قواعد «رادار المفاضلة» لكل فرع (#pane-mc-ops)
     ========================================================= */
  function ensureMofadalaRulesCard() {
    const pane = document.getElementById("pane-mc-ops");
    if (!pane || document.getElementById("mcMofadalaRulesCard")) return;

    const card = document.createElement("div");
    card.id = "mcMofadalaRulesCard";
    card.className = "admin-card p-3 p-md-4 mt-4";
    card.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
        <div>
          <h6 class="fw-bold text-primary mb-1">
            <i class="bi bi-table me-1"></i> قواعد ومعدلات ورسوم رادار المفاضلة لكل فرع
          </h6>
          <div class="text-muted" style="font-size:0.76rem;">
            عدّل حدود القبول والشهادات والرسوم التقديرية هنا فور صدور أي مفاضلة جديدة (أو استوردها بملف JSON دفعة واحدة).
          </div>
        </div>
        <div class="d-flex flex-wrap gap-1">
          <button type="button" id="mofExportJsonBtn" class="btn btn-outline-primary btn-sm rounded-3">
            <i class="bi bi-download me-1"></i> تصدير JSON
          </button>
          <label for="mofImportJsonInput" class="btn btn-outline-success btn-sm rounded-3 mb-0" style="cursor:pointer;">
            <i class="bi bi-upload me-1"></i> استيراد JSON
          </label>
          <input type="file" id="mofImportJsonInput" accept=".json,application/json" class="d-none" />
        </div>
      </div>

      <form id="mofRuleForm" class="row g-2 align-items-end mb-3 p-3 bg-light rounded-3 border">
        <input type="hidden" id="mofEditId" value="" />
        <div class="col-md-4">
          <label class="form-label small fw-semibold mb-1">الفرع الدراسي</label>
          <select id="mofProgramSelect" class="form-select form-select-sm fw-bold"></select>
        </div>
        <div class="col-6 col-md-3">
          <label class="form-label small fw-semibold mb-1">الحد الأدنى للمعدل (%)</label>
          <input type="number" id="mofMinAvgInput" class="form-control form-control-sm fw-bold text-primary" min="40" max="100" step="0.5" value="55" required />
        </div>
        <div class="col-6 col-md-5">
          <label class="form-label small fw-semibold mb-1">الرسوم التقديرية للفصل (ل.س)</label>
          <input type="number" id="mofFeeInput" class="form-control form-control-sm fw-bold text-success" min="0" step="10000" value="500000" required />
        </div>
        <div class="col-12">
          <label class="form-label small fw-semibold mb-1 d-block">الشهادات المقبولة لهذا الفرع:</label>
          <div class="d-flex flex-wrap gap-3">
            ${MOFADALA_CERT_OPTIONS.map(
              (c, i) => `
              <div class="form-check form-check-inline mb-0">
                <input class="form-check-input mof-cert-chk" type="checkbox" id="mofCert_${i}" value="${esc(c)}" />
                <label class="form-check-label small" for="mofCert_${i}">${esc(c)}</label>
              </div>`,
            ).join("")}
          </div>
        </div>
        <div class="col-md-8">
          <label class="form-label small fw-semibold mb-1">ملاحظة أو شرط إضافي (اختياري)</label>
          <input type="text" id="mofNoteInput" class="form-control form-control-sm" placeholder="مثال: يشترط اجتياز اختبار اللغة أو مقابلة..." />
        </div>
        <div class="col-md-4 d-flex gap-1">
          <button type="submit" class="btn btn-accent btn-sm fw-bold flex-grow-1 rounded-3">
            <i class="bi bi-save me-1"></i> حفظ قاعدة الفرع
          </button>
          <button type="button" id="mofCancelEditBtn" class="btn btn-outline-secondary btn-sm d-none rounded-3">إلغاء</button>
        </div>
      </form>

      <div class="table-responsive">
        <table class="table table-hover table-admin mb-0">
          <thead>
            <tr>
              <th>الفرع</th>
              <th>الشهادات المقبولة</th>
              <th>أقل معدل</th>
              <th>الرسوم التقديرية</th>
              <th>تحكم</th>
            </tr>
          </thead>
          <tbody id="mofRulesTableBody"></tbody>
        </table>
      </div>`;

    pane.appendChild(card);

    // حفظ قاعدة فرع واحد
    document
      .getElementById("mofRuleForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const editId = document.getElementById("mofEditId")?.value.trim();
        const programKey = document.getElementById("mofProgramSelect")?.value;
        const minAvg = Number(
          document.getElementById("mofMinAvgInput")?.value || 50,
        );
        const estSemesterSyp = Number(
          document.getElementById("mofFeeInput")?.value || 0,
        );
        const note =
          document.getElementById("mofNoteInput")?.value.trim() || "";
        const certTypes = Array.from(document.querySelectorAll(".mof-cert-chk"))
          .filter((c) => c.checked)
          .map((c) => c.value);

        if (!programKey) return showToast("اختر الفرع الدراسي.", "warning");
        if (certTypes.length === 0) {
          return showToast("اختر نوع شهادة واحد على الأقل للفرع.", "warning");
        }

        const rules = JSON.parse(
          JSON.stringify(SVU_V2_MANAGER.getContent().mofadalaRules || []),
        );
        const existingIdx = rules.findIndex(
          (r) => (editId && r.id === editId) || r.programKey === programKey,
        );
        const ruleObj = {
          id:
            editId ||
            (existingIdx !== -1 ? rules[existingIdx].id : "mof_" + programKey),
          programKey,
          certTypes,
          minAvg,
          estSemesterSyp,
          note,
        };

        if (existingIdx !== -1) rules[existingIdx] = ruleObj;
        else rules.push(ruleObj);

        await SVU_V2_MANAGER.saveContent({ mofadalaRules: rules });
        resetMofadalaRuleForm();
        playNotificationSound("success");
        showToast("تم حفظ قاعدة المفاضلة للفرع بنجاح!", "success");
        renderMofadalaRulesTable();
      });

    document
      .getElementById("mofCancelEditBtn")
      ?.addEventListener("click", resetMofadalaRuleForm);

    // تصدير JSON
    document
      .getElementById("mofExportJsonBtn")
      ?.addEventListener("click", () => {
        const rules = SVU_V2_MANAGER.getContent().mofadalaRules || [];
        const blob = new Blob([JSON.stringify(rules, null, 2)], {
          type: "application/json;charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SVU_Mofadala_Rules.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("تم تصدير قواعد المفاضلة بصيغة JSON!", "success");
      });

    // استيراد JSON
    document
      .getElementById("mofImportJsonInput")
      ?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try {
          const parsed = JSON.parse(await file.text());
          if (!Array.isArray(parsed)) {
            return showToast("ملف JSON يجب أن يحتوي مصفوفة قواعد.", "danger");
          }
          const clean = parsed
            .filter((r) => r && r.programKey)
            .map((r, i) => ({
              id: r.id || "mof_" + r.programKey + "_" + i,
              programKey: String(r.programKey),
              certTypes: Array.isArray(r.certTypes) ? r.certTypes : ["علمي"],
              minAvg: Number(r.minAvg || 50),
              estSemesterSyp: Number(r.estSemesterSyp || 0),
              note: String(r.note || ""),
            }));
          await SVU_V2_MANAGER.saveContent({ mofadalaRules: clean });
          playNotificationSound("success");
          showToast(
            `تم استيراد ${clean.length} قاعدة مفاضلة بنجاح!`,
            "success",
          );
          renderMofadalaRulesTable();
        } catch {
          showToast("تعذر قراءة ملف JSON — تأكد من سلامة التنسيق.", "danger");
        }
      });
  }

  function resetMofadalaRuleForm() {
    setVal("mofEditId", "");
    setVal("mofMinAvgInput", "55");
    setVal("mofFeeInput", "500000");
    setVal("mofNoteInput", "");
    document
      .querySelectorAll(".mof-cert-chk")
      .forEach((c) => (c.checked = false));
    document.getElementById("mofCancelEditBtn")?.classList.add("d-none");
  }

  function renderMofadalaRulesTable() {
    ensureMofadalaRulesCard();
    const sel = document.getElementById("mofProgramSelect");
    if (sel) {
      const prev = sel.value;
      sel.innerHTML = Object.entries(SVU_PROGRAMS)
        .map(([k, p]) => `<option value="${esc(k)}">${esc(p.name)}</option>`)
        .join("");
      if (prev && SVU_PROGRAMS[prev]) sel.value = prev;
    }

    const tbody = document.getElementById("mofRulesTableBody");
    if (!tbody) return;
    const rules = SVU_V2_MANAGER.getContent().mofadalaRules || [];
    if (rules.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" class="text-center py-4 text-muted">لا توجد قواعد مفاضلة مضافة بعد.</td></tr>';
      return;
    }

    tbody.innerHTML = rules
      .map((r) => {
        const pName = SVU_PROGRAMS[r.programKey]?.name || r.programKey;
        const certs = (r.certTypes || [])
          .map(
            (c) =>
              `<span class="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 me-1">${esc(c)}</span>`,
          )
          .join("");
        return `
          <tr>
            <td><div class="fw-bold small">${esc(pName)}</div>${r.note ? `<div class="text-muted" style="font-size:0.72rem;">${esc(r.note)}</div>` : ""}</td>
            <td>${certs || "—"}</td>
            <td class="fw-bold text-primary">${Number(r.minAvg || 0)}%</td>
            <td class="fw-bold text-success text-nowrap">${formatPrice(r.estSemesterSyp || 0)}</td>
            <td class="text-nowrap">
              <button type="button" class="btn btn-sm btn-outline-primary" onclick="SVU_ADMIN_EXTRAS.editMofRule('${escJs(r.id)}')"><i class="bi bi-pencil"></i></button>
              <button type="button" class="btn btn-sm btn-outline-danger" onclick="SVU_ADMIN_EXTRAS.deleteMofRule('${escJs(r.id)}')"><i class="bi bi-trash"></i></button>
            </td>
          </tr>`;
      })
      .join("");
  }

  /* =========================================================
2. محرّر رتب الولاء + شرائح طلب الشلّة + أزرار العجلة (#pane-mc-growth)
     ========================================================= */
  function ensureGrowthExtraEditors() {
    const pane = document.getElementById("pane-mc-growth");
    if (!pane) return;

    // أ) أزرار إضافة وحذف شريحة في عجلة الحظ
    const wheelWrap = document.getElementById("mcWheelSegmentsEditor");
    if (wheelWrap && !document.getElementById("mcWheelAddDelBar")) {
      const bar = document.createElement("div");
      bar.id = "mcWheelAddDelBar";
      bar.className = "d-flex flex-wrap gap-2 mt-2";
      bar.innerHTML = `
        <button type="button" id="mcWheelAddSegBtn" class="btn btn-outline-primary btn-sm rounded-3">
          <i class="bi bi-plus-circle me-1"></i> إضافة شريحة جائزة للعجلة
        </button>
        <button type="button" id="mcWheelPopSegBtn" class="btn btn-outline-danger btn-sm rounded-3">
          <i class="bi bi-dash-circle me-1"></i> حذف آخر شريحة
        </button>`;
      wheelWrap.insertAdjacentElement("afterend", bar);

      document
        .getElementById("mcWheelAddSegBtn")
        ?.addEventListener("click", async () => {
          const list = Array.isArray(SVU_CONFIG.wheelSegments)
            ? SVU_CONFIG.wheelSegments.slice()
            : [];
          list.push({
            id: "seg_" + Date.now().toString(36),
            label: "جائزة جديدة",
            type: "percent_coupon",
            value: 5,
            color: "#0f766e",
            weight: 10,
          });
          SVU_CONFIG.wheelSegments = list;
          await SVU_CATALOG.saveAll();
          window.SVU_ADMIN_PRO?.onSectionSwitch?.("master-control");
          showToast("تمت إضافة شريحة جديدة لعجلة الحظ!", "success");
        });

      document
        .getElementById("mcWheelPopSegBtn")
        ?.addEventListener("click", async () => {
          const list = Array.isArray(SVU_CONFIG.wheelSegments)
            ? SVU_CONFIG.wheelSegments.slice()
            : [];
          if (list.length <= 2) {
            return showToast(
              "يجب إبقاء شريحتين على الأقل في العجلة.",
              "warning",
            );
          }
          list.pop();
          SVU_CONFIG.wheelSegments = list;
          await SVU_CATALOG.saveAll();
          window.SVU_ADMIN_PRO?.onSectionSwitch?.("master-control");
          showToast("تم حذف آخر شريحة من عجلة الحظ.", "warning");
        });
    }

    // ب) بطاقة تعديل رتب الولاء + شرائح الشلّة والخدمات المسموحة
    if (document.getElementById("mcLoyaltyAndGroupCard")) return;
    const card = document.createElement("div");
    card.id = "mcLoyaltyAndGroupCard";
    card.className = "admin-card p-3 p-md-4 mt-4";
    card.innerHTML = `
      <div class="row g-4">
        <div class="col-lg-6">
          <h6 class="fw-bold text-primary mb-3 pb-2 border-bottom">
            <i class="bi bi-trophy-fill text-warning me-1"></i> تخصيص رتب الولاء (VIP Levels)
          </h6>
          <div class="perm-box mb-3">
            <div class="form-check form-switch mb-1">
              <input class="form-check-input" type="checkbox" id="mcLoyaltyDiscountsEnabledCheck" />
              <label class="form-check-label small fw-bold" for="mcLoyaltyDiscountsEnabledCheck">
                تفعيل خصومات رتب الولاء تلقائياً على الطلبات
              </label>
            </div>
            <div class="text-muted" style="font-size:0.74rem;">
              عند الإيقاف (الافتراضي) تبقى الرتب للتميّز فقط بدون خصم تلقائي على الأسعار؛ فعّله متى شئت.
            </div>
          </div>
          <div id="mcLoyaltyTiersEditor" class="d-flex flex-column gap-2 mb-3"></div>
          <button type="button" id="mcSaveLoyaltyTiersBtn" class="btn btn-primary btn-sm fw-bold rounded-3 px-4">
            <i class="bi bi-save me-1"></i> حفظ رتب الولاء وإعداد الخصم
          </button>
        </div>

        <div class="col-lg-6">
          <h6 class="fw-bold text-success mb-3 pb-2 border-bottom">
            <i class="bi bi-people-fill me-1"></i> شرائح خصم «طلب الشلّة» والخدمات المسموحة
          </h6>
          <div class="mb-3">
            <label class="form-label small fw-semibold d-block mb-1">الخدمات المسموح فيها طلب الشلّة:</label>
            <div id="mcGroupAllowedServicesWrap" class="d-flex flex-wrap gap-2 p-2 bg-light rounded-3 border"></div>
          </div>
          <div id="mcGroupTiersEditor" class="d-flex flex-column gap-2 mb-3"></div>
          <button type="button" id="mcSaveGroupRulesBtn" class="btn btn-success btn-sm fw-bold rounded-3 px-4">
            <i class="bi bi-save me-1"></i> حفظ قواعد طلب الشلّة
          </button>
        </div>
      </div>`;

    pane.appendChild(card);

    document
      .getElementById("mcSaveLoyaltyTiersBtn")
      ?.addEventListener("click", async () => {
        const discountsEnabled = Boolean(
          document.getElementById("mcLoyaltyDiscountsEnabledCheck")?.checked,
        );
        const nextTiers = (
          SVU_CONFIG.loyaltyTiers || DEFAULT_SVU_CONFIG.loyaltyTiers
        ).map((t, idx) => {
          const name =
            document.getElementById("mcLoyName_" + idx)?.value.trim() || t.name;
          const rawMin = document.getElementById("mcLoyMin_" + idx)?.value;
          const minOrders =
            rawMin === "" || isNaN(Number(rawMin))
              ? 0
              : Math.max(0, Number(rawMin));
          const rawDisc = document.getElementById("mcLoyDisc_" + idx)?.value;
          const discountPercent =
            rawDisc === "" || isNaN(Number(rawDisc))
              ? 0
              : Math.min(50, Math.max(0, Number(rawDisc)));
          return Object.assign({}, t, { name, minOrders, discountPercent });
        });
        SVU_CONFIG.loyaltyDiscountsEnabled = discountsEnabled;
        SVU_CONFIG.loyaltyTiers = nextTiers;
        await SVU_CATALOG.saveAll();
        playNotificationSound("success");
        showToast(
          discountsEnabled
            ? "تم حفظ رتب الولاء وتفعيل خصوماتها التلقائية!"
            : "تم حفظ رتب الولاء (خصم الولاء التلقائي متوقف حالياً).",
          "success",
        );
      });

    document
      .getElementById("mcSaveGroupRulesBtn")
      ?.addEventListener("click", async () => {
        const allowed = Array.from(document.querySelectorAll(".mc-grp-srv-chk"))
          .filter((c) => c.checked)
          .map((c) => c.value);

        const nextGroupTiers = (
          SVU_CONFIG.groupOrderTiers || DEFAULT_SVU_CONFIG.groupOrderTiers
        ).map((g, idx) => {
          const rawMem = document.getElementById("mcGrpMem_" + idx)?.value;
          const members =
            rawMem === "" || isNaN(Number(rawMem))
              ? 2
              : Math.max(2, Number(rawMem));
          const rawDisc = document.getElementById("mcGrpDisc_" + idx)?.value;
          const discountPercent =
            rawDisc === "" || isNaN(Number(rawDisc))
              ? 0
              : Math.min(60, Math.max(0, Number(rawDisc)));
          return {
            members,
            discountPercent,
            label: `${members} طلاب فأكثر (خصم ${discountPercent}%)`,
          };
        });

        SVU_CONFIG.groupOrderAllowedServices = allowed;
        SVU_CONFIG.groupOrderTiers = nextGroupTiers;
        await SVU_CATALOG.saveAll();
        playNotificationSound("success");
        showToast("تم حفظ شرائح وخدمات طلب الشلّة بنجاح!", "success");
      });
  }

  function renderGrowthExtraEditors() {
    ensureGrowthExtraEditors();

    const loyDiscChk = document.getElementById(
      "mcLoyaltyDiscountsEnabledCheck",
    );
    if (loyDiscChk) {
      loyDiscChk.checked = Boolean(SVU_CONFIG.loyaltyDiscountsEnabled);
    }

    const loyWrap = document.getElementById("mcLoyaltyTiersEditor");
    if (loyWrap) {
      const tiers = Array.isArray(SVU_CONFIG.loyaltyTiers)
        ? SVU_CONFIG.loyaltyTiers
        : DEFAULT_SVU_CONFIG.loyaltyTiers;
      loyWrap.innerHTML = tiers
        .map(
          (t, idx) => `
        <div class="p-2 bg-light border rounded-3 row g-2 align-items-center mx-0">
          <div class="col-12 col-sm-5">
            <input type="text" id="mcLoyName_${idx}" class="form-control form-control-sm fw-bold" value="${esc(t.name)}" placeholder="اسم الرتبة" />
          </div>
          <div class="col-6 col-sm-4">
            <div class="input-group input-group-sm">
              <span class="input-group-text">طلبات</span>
              <input type="number" id="mcLoyMin_${idx}" class="form-control text-center fw-bold" dir="ltr" min="0" value="${Number(t.minOrders ?? 0)}" />
            </div>
          </div>
          <div class="col-6 col-sm-3">
            <div class="input-group input-group-sm">
              <input type="number" id="mcLoyDisc_${idx}" class="form-control text-center fw-bold text-success" dir="ltr" min="0" max="50" value="${Number(t.discountPercent ?? 0)}" />
              <span class="input-group-text">%</span>
            </div>
          </div>
        </div>`,
        )
        .join("");
    }

    const srvWrap = document.getElementById("mcGroupAllowedServicesWrap");
    if (srvWrap) {
      const allowed = Array.isArray(SVU_CONFIG.groupOrderAllowedServices)
        ? SVU_CONFIG.groupOrderAllowedServices
        : [];
      srvWrap.innerHTML = Object.entries(SVU_SERVICES)
        .map(
          ([k, s]) => `
        <div class="form-check form-check-inline mb-0">
          <input class="form-check-input mc-grp-srv-chk" type="checkbox" id="mcGrpSrv_${esc(k)}" value="${esc(k)}" ${allowed.includes(k) ? "checked" : ""} />
          <label class="form-check-label small" for="mcGrpSrv_${esc(k)}">${esc(s.name)}</label>
        </div>`,
        )
        .join("");
    }

    const grpWrap = document.getElementById("mcGroupTiersEditor");
    if (grpWrap) {
      const tiers = Array.isArray(SVU_CONFIG.groupOrderTiers)
        ? SVU_CONFIG.groupOrderTiers
        : DEFAULT_SVU_CONFIG.groupOrderTiers;
      grpWrap.innerHTML = tiers
        .map(
          (g, idx) => `
        <div class="p-2 bg-light border rounded-3 row g-2 align-items-center mx-0">
          <div class="col-12 col-sm-6">
            <div class="input-group input-group-sm">
              <span class="input-group-text">عدد أفراد الشلّة</span>
              <input type="number" id="mcGrpMem_${idx}" class="form-control text-center fw-bold" dir="ltr" min="2" max="15" value="${Number(g.members ?? 2)}" />
            </div>
          </div>
          <div class="col-12 col-sm-6">
            <div class="input-group input-group-sm">
              <span class="input-group-text">نسبة الخصم</span>
              <input type="number" id="mcGrpDisc_${idx}" class="form-control text-center fw-bold text-success" dir="ltr" min="0" max="60" value="${Number(g.discountPercent ?? 0)}" />
              <span class="input-group-text">%</span>
            </div>
          </div>
        </div>`,
        )
        .join("");
    }
  }

  /* =========================================================
3. محرّر بطاقات المزايا الـ 3 أسفل الموكاب + معاينة الموبايل الحية (#pane-mc-download)
     ========================================================= */
  function ensureDownloadHighlightsCard() {
    const pane = document.getElementById("pane-mc-download");
    if (!pane || document.getElementById("mcDlHighlightsCard")) return;

    const card = document.createElement("div");
    card.id = "mcDlHighlightsCard";
    card.className = "admin-card p-3 p-md-4 mt-4";
    card.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
        <h6 class="fw-bold text-primary mb-0">
          <i class="bi bi-grid-3x3-gap-fill me-1"></i> بطاقات المزايا الـ 3 أسفل الموكاب في صفحة التنزيل
        </h6>
        <button type="button" class="btn btn-outline-primary btn-sm rounded-3 fw-semibold"
          onclick="window.SVU_ADMIN_V3 && SVU_ADMIN_V3.sandbox.openModal('download.html')">
          <i class="bi bi-phone-fill me-1"></i> معاينة حية على الموبايل
        </button>
      </div>
      <div id="mcDlHighlightsEditorWrap" class="row g-2 mb-3"></div>
      <div class="text-end">
        <button type="button" id="mcSaveDlHighlightsBtn" class="btn btn-primary btn-sm fw-bold px-4 rounded-3">
          <i class="bi bi-save me-1"></i> حفظ بطاقات المزايا
        </button>
      </div>`;
    pane.appendChild(card);

    document
      .getElementById("mcSaveDlHighlightsBtn")
      ?.addEventListener("click", async () => {
        const cur = Object.assign(
          {},
          DEFAULT_SVU_CONFIG.downloadPage,
          SVU_CONFIG.downloadPage || {},
        );
        const list = (
          cur.highlights || DEFAULT_SVU_CONFIG.downloadPage.highlights
        ).map((h, idx) => ({
          icon:
            document.getElementById("mcDlHlIcon_" + idx)?.value.trim() ||
            h.icon ||
            "bi-stars",
          title:
            document.getElementById("mcDlHlTitle_" + idx)?.value.trim() ||
            h.title,
          desc:
            document.getElementById("mcDlHlDesc_" + idx)?.value.trim() || "",
        }));
        SVU_CONFIG.downloadPage = Object.assign({}, cur, { highlights: list });
        await SVU_CATALOG.saveAll();
        playNotificationSound("success");
        showToast("تم تحديث بطاقات مزايا صفحة التنزيل بنجاح!", "success");
      });
  }

  function renderDownloadHighlightsEditor() {
    ensureDownloadHighlightsCard();
    const wrap = document.getElementById("mcDlHighlightsEditorWrap");
    if (!wrap) return;
    const dl = Object.assign(
      {},
      DEFAULT_SVU_CONFIG.downloadPage,
      SVU_CONFIG.downloadPage || {},
    );
    const items =
      Array.isArray(dl.highlights) && dl.highlights.length
        ? dl.highlights
        : DEFAULT_SVU_CONFIG.downloadPage.highlights;

    wrap.innerHTML = items
      .map(
        (h, idx) => `
      <div class="col-md-4">
        <div class="p-2 bg-light border rounded-3">
          <div class="small fw-bold text-muted mb-1">بطاقة #${idx + 1}</div>
          <input type="text" id="mcDlHlTitle_${idx}" class="form-control form-control-sm fw-bold mb-1" value="${esc(h.title || "")}" placeholder="العنوان" />
          <input type="text" id="mcDlHlDesc_${idx}" class="form-control form-control-sm mb-1" value="${esc(h.desc || "")}" placeholder="الوصف المختصر" />
          <input type="text" id="mcDlHlIcon_${idx}" class="form-control form-control-sm" dir="ltr" value="${esc(h.icon || "bi-stars")}" placeholder="bi-lightning-charge-fill" />
        </div>
      </div>`,
      )
      .join("");
  }

  /* =========================================================
4. الإضافة الجماعية السريعة لمواد الخطة الدراسية (#pane-v2-plan)
        (تدعم السنة الدراسية + المتطلبات + المجموعة الاختيارية)
     ========================================================= */
  function ensureBulkPlanCard() {
    const pane = document.getElementById("pane-v2-plan");
    if (!pane || document.getElementById("v2BulkPlanCard")) return;

    const card = document.createElement("div");
    card.id = "v2BulkPlanCard";
    card.className = "admin-card p-3 p-md-4 mt-3";
    card.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2 pb-2 border-bottom">
        <div>
          <h6 class="fw-bold text-primary mb-0">
            <i class="bi bi-lightning-charge-fill text-warning me-1"></i> إضافة جماعية سريعة لمواد الفرع المحدد
          </h6>
          <div class="text-muted" style="font-size:0.75rem;">
            اكتب كل مادة في سطر بالصيغة:
            <code dir="ltr">الرمز | اسم المادة | السنة (1-6) | متطلبات (اختياري) | المجموعة الاختيارية (اختياري)</code>
          </div>
        </div>
        <button type="button" id="v2SortPlanBtn" class="btn btn-outline-primary btn-sm rounded-3">
          <i class="bi bi-sort-numeric-down me-1"></i> ترتيب حسب السنة والمجموعة
        </button>
      </div>
      <textarea id="v2BulkPlanTextarea" class="form-control form-control-sm mb-2" rows="4"
        placeholder="IPG101 | مبادئ البرمجة | 1&#10;IPG201 | البرمجة المتقدمة | 2 | IPG101&#10;LAW411 | مادة اختيارية | 4 | | المجموعة A"></textarea>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span class="text-muted" style="font-size:0.74rem;">تُضاف المواد مباشرةً للفرع المختار في القائمة أعلاه (مع تجنب التكرار بالرمز، وترك الخانة 5 فارغة للإجباري).</span>
        <button type="button" id="v2BulkPlanImportBtn" class="btn btn-success btn-sm fw-bold px-4 rounded-3">
          <i class="bi bi-cloud-plus-fill me-1"></i> إضافة جميع السطور دفعة واحدة
        </button>
      </div>`;

    pane.appendChild(card);

    document
      .getElementById("v2BulkPlanImportBtn")
      ?.addEventListener("click", async () => {
        const prog = document.getElementById("v2PlanProgramSelect")?.value;
        const raw = document.getElementById("v2BulkPlanTextarea")?.value || "";
        if (!prog) return showToast("اختر الفرع الدراسي أولاً.", "warning");

        const lines = raw
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length === 0) {
          return showToast("ألصق سطراً واحداً على الأقل لإضافته.", "warning");
        }

        const content = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getContent()));
        if (!content.studyPlans) content.studyPlans = {};
        if (!Array.isArray(content.studyPlans[prog])) {
          content.studyPlans[prog] = [];
        }

        const existingCodes = new Set(
          content.studyPlans[prog].map((c) =>
            String(c.code || "")
              .trim()
              .toUpperCase(),
          ),
        );
        let added = 0;

        lines.forEach((line) => {
          const parts = line.split("|").map((p) => p.trim());
          const code = String(parts[0] || "").toUpperCase();
          const name = String(parts[1] || "").trim();
          const level = Math.min(6, Math.max(1, Number(parts[2] || 1) || 1));
          const prereqs = String(parts[3] || "")
            .split(/[،,]/)
            .map((x) => x.trim().toUpperCase())
            .filter(Boolean);
          const electiveGroup = String(parts[4] || "").trim();

          if (!code || !name || existingCodes.has(code)) return;
          existingCodes.add(code);
          content.studyPlans[prog].push({
            code,
            name,
            level,
            electiveGroup,
            prereqs,
          });
          added += 1;
        });

        if (added === 0) {
          return showToast(
            "لم تُضف مواد جديدة (تأكد من صيغة السطور أو أن الرموز غير مكررة).",
            "warning",
          );
        }

        await SVU_V2_MANAGER.saveContent({ studyPlans: content.studyPlans });
        setVal("v2BulkPlanTextarea", "");
        playNotificationSound("success");
        showToast(`تمت إضافة ${added} مادة إلى خطة الفرع بنجاح!`, "success");
        window.SVU_ADMIN_PRO?.onSectionSwitch?.("v2-content");
      });

    document
      .getElementById("v2SortPlanBtn")
      ?.addEventListener("click", async () => {
        const prog = document.getElementById("v2PlanProgramSelect")?.value;
        if (!prog) return;
        const content = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getContent()));
        const list = content.studyPlans?.[prog];
        if (!Array.isArray(list) || list.length < 2) return;

        list.sort((a, b) => {
          const lvlDiff = Number(a.level || 1) - Number(b.level || 1);
          if (lvlDiff !== 0) return lvlDiff;
          const grpA = String(a.electiveGroup || "").trim();
          const grpB = String(b.electiveGroup || "").trim();
          if (grpA !== grpB) {
            if (!grpA) return -1;
            if (!grpB) return 1;
            return grpA.localeCompare(grpB, "ar");
          }
          return String(a.code || "").localeCompare(String(b.code || ""));
        });
        await SVU_V2_MANAGER.saveContent({ studyPlans: content.studyPlans });
        showToast("تم ترتيب مواد الفرع حسب السنة والمجموعة والرمز!", "info");
        window.SVU_ADMIN_PRO?.onSectionSwitch?.("v2-content");
      });
  }

  /* =========================================================
5. إعدادات محاكي الامتحان المتقدمة + استعراض وحذف الأسئلة الفردية (#pane-v2-exams)
     ========================================================= */
  function ensureExamAdvancedPanels() {
    const pane = document.getElementById("pane-v2-exams");
    if (!pane || document.getElementById("v2ExamAdvancedPanel")) return;

    const wrap = document.createElement("div");
    wrap.id = "v2ExamAdvancedPanel";
    wrap.className = "row g-3 mt-1";
    wrap.innerHTML = `
      <div class="col-lg-5">
        <form id="v2ExamAdvSettingsForm" class="admin-card p-3 h-100">
          <h6 class="fw-bold text-primary mb-3 pb-2 border-bottom">
            <i class="bi bi-sliders2 me-1"></i> إعدادات متقدمة لمحاكي الامتحان
          </h6>
          <div class="mb-2">
            <label for="v2ExamDefQCount" class="form-label small fw-semibold mb-1">عدد الأسئلة المعروضة افتراضياً بالجلسة</label>
            <input type="number" id="v2ExamDefQCount" class="form-control form-control-sm" min="1" max="100" value="15" />
          </div>
          <div class="mb-2">
            <label for="v2ExamWelcomeNote" class="form-label small fw-semibold mb-1">رسالة الترحيب قبل بدء الامتحان</label>
            <textarea id="v2ExamWelcomeNote" class="form-control form-control-sm" rows="2"></textarea>
          </div>
          <div class="form-check form-switch mb-1">
            <input class="form-check-input" type="checkbox" id="v2ExamShuffleCheck" checked />
            <label class="form-check-label small fw-semibold" for="v2ExamShuffleCheck">خلط ترتيب الأسئلة عشوائياً لكل طالب</label>
          </div>
          <div class="form-check form-switch mb-3">
            <input class="form-check-input" type="checkbox" id="v2ExamExplainCheck" checked />
            <label class="form-check-label small fw-semibold" for="v2ExamExplainCheck">إظهار الشرح والتصحيح بعد تسليم الامتحان</label>
          </div>
          <button type="submit" class="btn btn-primary btn-sm fw-bold w-100 rounded-3">
            <i class="bi bi-save me-1"></i> حفظ الإعدادات المتقدمة
          </button>
        </form>
      </div>

      <div class="col-lg-7">
        <div class="admin-card p-3 h-100">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
            <h6 class="fw-bold text-primary mb-0">
              <i class="bi bi-list-ol me-1"></i> معاينة وحذف أسئلة الاختبار
            </h6>
            <select id="v2ExamQuestionsViewerSelect" class="form-select form-select-sm" style="max-width:250px;"></select>
          </div>
          <div id="v2ExamQuestionsListWrap" class="d-flex flex-column gap-2" style="max-height:310px;overflow-y:auto;"></div>
        </div>
      </div>`;

    pane.appendChild(wrap);

    document
      .getElementById("v2ExamQuestionsViewerSelect")
      ?.addEventListener("change", renderSelectedExamQuestions);

    document
      .getElementById("v2ExamAdvSettingsForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const cur = SVU_V2_MANAGER.getExamsData();
        await SVU_V2_MANAGER.saveExamsData({
          settings: Object.assign({}, cur.settings, {
            defaultQuestionsCount: Math.max(
              1,
              Number(document.getElementById("v2ExamDefQCount")?.value || 15),
            ),
            shuffleQuestions: Boolean(
              document.getElementById("v2ExamShuffleCheck")?.checked,
            ),
            showExplanations: Boolean(
              document.getElementById("v2ExamExplainCheck")?.checked,
            ),
            welcomeNote:
              document.getElementById("v2ExamWelcomeNote")?.value.trim() || "",
          }),
          exams: cur.exams,
        });
        playNotificationSound("success");
        showToast("تم حفظ الإعدادات المتقدمة لمحاكي الامتحان!", "success");
      });
  }

  function renderSelectedExamQuestions() {
    const sel = document.getElementById("v2ExamQuestionsViewerSelect");
    const listWrap = document.getElementById("v2ExamQuestionsListWrap");
    if (!sel || !listWrap) return;

    const exams = SVU_V2_MANAGER.getExamsData().exams || [];
    const exam = exams.find((x) => x.id === sel.value) || exams[0];
    if (!exam) {
      listWrap.innerHTML =
        '<div class="text-center text-muted small py-4">أنشئ اختباراً أولاً لعرض أسئلته هنا.</div>';
      return;
    }

    const qs = Array.isArray(exam.questions) ? exam.questions : [];
    if (qs.length === 0) {
      listWrap.innerHTML =
        '<div class="text-center text-muted small py-4">لا توجد أسئلة مضافة لهذا الاختبار بعد.</div>';
      return;
    }

    const letters = ["A", "B", "C", "D"];
    listWrap.innerHTML = qs
      .map((q, idx) => {
        const ansLetter = letters[Number(q.correctIndex || 0)] || "A";
        const ansText =
          Array.isArray(q.options) && q.options[Number(q.correctIndex || 0)]
            ? q.options[Number(q.correctIndex || 0)]
            : "";
        return `
          <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-start gap-2 small">
            <div class="flex-grow-1">
              <div class="fw-bold">${idx + 1}. ${esc(q.text)}</div>
              <div class="text-success mt-1" style="font-size:0.74rem;">
                <i class="bi bi-check-circle-fill me-1"></i> الإجابة (${ansLetter}): <strong>${esc(ansText)}</strong>
              </div>
              ${q.explanation ? `<div class="text-muted mt-1" style="font-size:0.72rem;">الشرح: ${esc(q.explanation)}</div>` : ""}
            </div>
            <button type="button" class="btn btn-sm btn-outline-danger flex-shrink-0" title="حذف هذا السؤال"
              onclick="SVU_ADMIN_EXTRAS.deleteExamQuestion('${escJs(exam.id)}', '${escJs(q.id)}')">
              <i class="bi bi-trash"></i>
            </button>
          </div>`;
      })
      .join("");
  }

  function renderExamAdvancedPanels() {
    ensureExamAdvancedPanels();
    const data = SVU_V2_MANAGER.getExamsData();
    const st = data.settings || {};

    setVal("v2ExamDefQCount", Number(st.defaultQuestionsCount || 15));
    setVal("v2ExamWelcomeNote", st.welcomeNote || "");
    const shuf = document.getElementById("v2ExamShuffleCheck");
    if (shuf) shuf.checked = st.shuffleQuestions !== false;
    const exp = document.getElementById("v2ExamExplainCheck");
    if (exp) exp.checked = st.showExplanations !== false;

    const sel = document.getElementById("v2ExamQuestionsViewerSelect");
    if (sel) {
      const prev = sel.value;
      const exams = Array.isArray(data.exams) ? data.exams : [];
      sel.innerHTML =
        exams.length === 0
          ? '<option value="">لا توجد اختبارات</option>'
          : exams
              .map(
                (ex) =>
                  `<option value="${esc(ex.id)}">${esc(ex.courseCode)} — ${esc(ex.title)} (${(ex.questions || []).length})</option>`,
              )
              .join("");
      if (prev && exams.some((e) => e.id === prev)) sel.value = prev;
    }
    renderSelectedExamQuestions();
  }

  /* =========================================================
6. محرّر المساعد الذكي العائم + مُنشئ مواصفات الطلب الذكي (#pane-v2-extras)
     ========================================================= */
  function ensureBotAndBriefCards() {
    const pane = document.getElementById("pane-v2-extras");
    if (!pane || document.getElementById("v2BotAndBriefRow")) return;

    const row = document.createElement("div");
    row.id = "v2BotAndBriefRow";
    row.className = "row g-3 mt-1";
    row.innerHTML = `
      <!-- محرّر أسئلة وردود المساعد الذكي العائم -->
      <div class="col-lg-6">
        <div class="admin-card p-3 h-100">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
            <h6 class="fw-bold text-primary mb-0">
              <i class="bi bi-robot text-info me-1"></i> ردود المساعد الذكي العائم (Smart Bot)
            </h6>
            <button type="button" class="btn btn-outline-success btn-sm py-0 px-2 rounded-3" style="font-size:0.74rem;"
              onclick="window.SVU_ADMIN_V3 && SVU_ADMIN_V3.glossaryManager.openModal('terms')">
              <i class="bi bi-translate me-1"></i> القاموس الأوفلاين
            </button>
          </div>
          <form id="v2BotFaqForm" class="row g-2 mb-3">
            <div class="col-12">
              <input type="text" id="v2BotQInput" class="form-control form-control-sm" placeholder="السؤال المتوقع من الطالب (مثال: كيف أستفيد من المحفظة؟)" required />
            </div>
            <div class="col-9">
              <input type="text" id="v2BotAInput" class="form-control form-control-sm" placeholder="الرد التلقائي المختصر..." required />
            </div>
            <div class="col-3 d-grid">
              <button type="submit" class="btn btn-info text-white btn-sm fw-bold rounded-3">إضافة</button>
            </div>
          </form>
          <div id="v2BotFaqsAdminList" class="d-flex flex-column gap-2" style="max-height:240px;overflow-y:auto;"></div>
        </div>
      </div>

      <!-- محرّر مُنشئ مواصفات الطلب الذكي لكل خدمة -->
      <div class="col-lg-6">
        <div class="admin-card p-3 h-100">
          <h6 class="fw-bold text-primary mb-3 pb-2 border-bottom">
            <i class="bi bi-ui-checks-grid text-warning me-1"></i> مُنشئ مواصفات الطلب الذكي لكل خدمة
          </h6>
          <form id="v2BriefPresetForm" class="row g-2 mb-3">
            <div class="col-md-5">
              <select id="v2BriefServiceSelect" class="form-select form-select-sm fw-bold"></select>
            </div>
            <div class="col-md-7">
              <input type="text" id="v2BriefLabelInput" class="form-control form-control-sm" placeholder="اسم السؤال (مثال: لغة البرمجة المطلوبة)" required />
            </div>
            <div class="col-9">
              <input type="text" id="v2BriefOptsInput" class="form-control form-control-sm" placeholder="الخيارات مفصولة بفاصلة (مثال: C#، PHP، JavaScript)" required />
            </div>
            <div class="col-3 d-grid">
              <button type="submit" class="btn btn-warning text-dark btn-sm fw-bold rounded-3">إضافة</button>
            </div>
          </form>
          <div id="v2BriefPresetsAdminList" class="d-flex flex-column gap-2" style="max-height:240px;overflow-y:auto;"></div>
        </div>
      </div>`;

    pane.appendChild(row);

    document
      .getElementById("v2BriefServiceSelect")
      ?.addEventListener("change", renderBotAndBriefCards);

    document
      .getElementById("v2BotFaqForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const q = document.getElementById("v2BotQInput")?.value.trim();
        const a = document.getElementById("v2BotAInput")?.value.trim();
        if (!q || !a) return;
        const list = (SVU_V2_MANAGER.getContent().smartBotFaqs || []).slice();
        list.push({ q, a });
        await SVU_V2_MANAGER.saveContent({ smartBotFaqs: list });
        e.target.reset();
        showToast("تمت إضافة رد جديد للمساعد الذكي!", "success");
        renderBotAndBriefCards();
      });

    document
      .getElementById("v2BriefPresetForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const srvKey = document.getElementById("v2BriefServiceSelect")?.value;
        const label = document
          .getElementById("v2BriefLabelInput")
          ?.value.trim();
        const options = (
          document.getElementById("v2BriefOptsInput")?.value || ""
        )
          .split(/[،,]/)
          .map((x) => x.trim())
          .filter(Boolean);
        if (!srvKey || !label || options.length < 2) {
          return showToast(
            "أدخل عنوان الحقل وخيارين على الأقل مفصولين بفاصلة.",
            "warning",
          );
        }

        const presets = JSON.parse(
          JSON.stringify(SVU_V2_MANAGER.getContent().briefPresets || {}),
        );
        if (!Array.isArray(presets[srvKey])) presets[srvKey] = [];
        presets[srvKey].push({
          key: "bf_" + Date.now().toString(36),
          label,
          options,
        });
        await SVU_V2_MANAGER.saveContent({ briefPresets: presets });
        setVal("v2BriefLabelInput", "");
        setVal("v2BriefOptsInput", "");
        showToast("تمت إضافة حقل المواصفات للخدمة بنجاح!", "success");
        renderBotAndBriefCards();
      });
  }

  function renderBotAndBriefCards() {
    ensureBotAndBriefCards();
    const content = SVU_V2_MANAGER.getContent();

    // قائمة المساعد الذكي
    const botWrap = document.getElementById("v2BotFaqsAdminList");
    if (botWrap) {
      const faqs = content.smartBotFaqs || [];
      botWrap.innerHTML =
        faqs.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد ردود مضافة بعد.</div>'
          : faqs
              .map(
                (item, idx) => `
              <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-start gap-2 small">
                <div>
                  <div class="fw-bold">${esc(item.q)}</div>
                  <div class="text-muted" style="font-size:0.74rem;">${esc(item.a)}</div>
                </div>
                <button type="button" class="btn btn-sm btn-outline-danger flex-shrink-0" onclick="SVU_ADMIN_EXTRAS.deleteBotFaq(${idx})">
                  <i class="bi bi-trash"></i>
                </button>
              </div>`,
              )
              .join("");
    }

    // قائمة مواصفات الطلب الذكي للخدمة المختارة
    const srvSel = document.getElementById("v2BriefServiceSelect");
    if (srvSel) {
      const prev = srvSel.value;
      srvSel.innerHTML = Object.entries(SVU_SERVICES)
        .map(([k, s]) => `<option value="${esc(k)}">${esc(s.name)}</option>`)
        .join("");
      if (prev && SVU_SERVICES[prev]) srvSel.value = prev;
    }

    const briefWrap = document.getElementById("v2BriefPresetsAdminList");
    const activeSrv =
      srvSel?.value || Object.keys(SVU_SERVICES)[0] || "assignment";
    if (briefWrap) {
      const list = Array.isArray(content.briefPresets?.[activeSrv])
        ? content.briefPresets[activeSrv]
        : [];
      briefWrap.innerHTML =
        list.length === 0
          ? '<div class="text-muted small text-center py-2">لا توجد حقول مواصفات مخصّصة لهذه الخدمة.</div>'
          : list
              .map(
                (f, idx) => `
              <div class="p-2 px-3 bg-light border rounded-3 d-flex justify-content-between align-items-start gap-2 small">
                <div>
                  <div class="fw-bold">${esc(f.label)}</div>
                  <div class="text-muted" style="font-size:0.72rem;">الخيارات: ${(f.options || []).map(esc).join(" • ")}</div>
                </div>
                <button type="button" class="btn btn-sm btn-outline-danger flex-shrink-0" onclick="SVU_ADMIN_EXTRAS.deleteBriefPreset('${escJs(activeSrv)}', ${idx})">
                  <i class="bi bi-trash"></i>
                </button>
              </div>`,
              )
              .join("");
    }
  }

  /* =========================================================
7. الدمج النهائي والربط التلقائي الشامل مع SVU_ADMIN_PRO
     ========================================================= */
  function renderMasterExtras() {
    if (!SVU_ADMIN_AUTH.hasPermission("manageCatalog")) return;
    renderMofadalaRulesTable();
    renderGrowthExtraEditors();
    renderDownloadHighlightsEditor();
  }

  function renderV2Extras() {
    if (!SVU_ADMIN_AUTH.hasPermission("manageV2Content")) return;
    ensureBulkPlanCard();
    renderExamAdvancedPanels();
    renderBotAndBriefCards();
  }

  function hookIntoAdminPro() {
    if (!window.SVU_ADMIN_PRO || window.SVU_ADMIN_PRO._extrasHooked) return;
    window.SVU_ADMIN_PRO._extrasHooked = true;

    const origRenderAll = window.SVU_ADMIN_PRO.renderAll;
    const origSwitch = window.SVU_ADMIN_PRO.onSectionSwitch;

    window.SVU_ADMIN_PRO.renderAll = function () {
      origRenderAll.apply(this, arguments);
      const sec = window.getCurrentAdminSection?.();
      if (sec === "master-control") renderMasterExtras();
      if (sec === "v2-content") renderV2Extras();
    };

    window.SVU_ADMIN_PRO.onSectionSwitch = function (sectionName) {
      origSwitch.apply(this, arguments);
      if (sectionName === "master-control") renderMasterExtras();
      if (sectionName === "v2-content") renderV2Extras();
    };
  }

  window.SVU_ADMIN_EXTRAS = {
    renderMasterExtras,
    renderV2Extras,

    editMofRule(ruleId) {
      const r = (SVU_V2_MANAGER.getContent().mofadalaRules || []).find(
        (x) => x.id === ruleId,
      );
      if (!r) return;
      setVal("mofEditId", r.id);
      setVal("mofProgramSelect", r.programKey);
      setVal("mofMinAvgInput", Number(r.minAvg || 50));
      setVal("mofFeeInput", Number(r.estSemesterSyp || 0));
      setVal("mofNoteInput", r.note || "");
      document.querySelectorAll(".mof-cert-chk").forEach((c) => {
        c.checked = Array.isArray(r.certTypes) && r.certTypes.includes(c.value);
      });
      document.getElementById("mofCancelEditBtn")?.classList.remove("d-none");
      document
        .getElementById("mofRuleForm")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    },

    async deleteMofRule(ruleId) {
      const ok = await svuConfirm({
        title: "حذف قاعدة مفاضلة",
        message: "هل تريد حذف قاعدة هذا الفرع من رادار المفاضلة؟",
        confirmText: "حذف",
        cancelText: "إلغاء",
        variant: "danger",
      });
      if (!ok) return;
      const rules = (SVU_V2_MANAGER.getContent().mofadalaRules || []).filter(
        (x) => x.id !== ruleId,
      );
      await SVU_V2_MANAGER.saveContent({ mofadalaRules: rules });
      renderMofadalaRulesTable();
      showToast("تم حذف القاعدة بنجاح.", "warning");
    },

    async deleteExamQuestion(examId, questionId) {
      const ok =
        typeof svuConfirm === "function"
          ? await svuConfirm({
              title: "حذف سؤال من الاختبار",
              message: "هل أنت متأكد من حذف هذا السؤال نهائياً من بنك الاختبار؟",
              confirmText: "نعم، حذف",
              cancelText: "إلغاء",
              variant: "danger",
            })
          : true;
      if (!ok) return;

      const cur = JSON.parse(JSON.stringify(SVU_V2_MANAGER.getExamsData()));
      const ex = cur.exams.find((x) => x.id === examId);
      if (!ex || !Array.isArray(ex.questions)) return;
      ex.questions = ex.questions.filter((q) => q.id !== questionId);
      await SVU_V2_MANAGER.saveExamsData(cur);
      showToast("تم حذف السؤال من الاختبار.", "warning");
      renderExamAdvancedPanels();
      window.SVU_ADMIN_PRO?.onSectionSwitch?.("v2-content");
    },

    async deleteBotFaq(idx) {
      const list = (SVU_V2_MANAGER.getContent().smartBotFaqs || []).slice();
      list.splice(idx, 1);
      await SVU_V2_MANAGER.saveContent({ smartBotFaqs: list });
      renderBotAndBriefCards();
    },

    async deleteBriefPreset(srvKey, idx) {
      const presets = JSON.parse(
        JSON.stringify(SVU_V2_MANAGER.getContent().briefPresets || {}),
      );
      if (!Array.isArray(presets[srvKey])) return;
      presets[srvKey].splice(idx, 1);
      await SVU_V2_MANAGER.saveContent({ briefPresets: presets });
      renderBotAndBriefCards();
    },
  };

  // ربط فوري مع SVU_ADMIN_PRO فور التنفيذ، مع احتياط DOMContentLoaded
  hookIntoAdminPro();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hookIntoAdminPro);
  }
})();
/* === نهاية ملف assets/js/svu-admin-pro.js (الإصدار v3.0 الكامل) === */