(function () {
  "use strict";

  const MOCK = window.GAMEPAY_MOCK;
  const API = window.GamePayApi;
  const STORAGE_KEY = "gamepay-recon-state-v1";

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    orders: '<path d="M7 4h10a2 2 0 0 1 2 2v14l-3-2-4 2-4-2-3 2V6a2 2 0 0 1 2-2Z"/><path d="M8 9h8M8 13h6"/>',
    channels: '<path d="M4 7h15M15 3l4 4-4 4M20 17H5M9 13l-4 4 4 4"/>',
    settlements: '<path d="M4 7h16v12H4z"/><path d="M4 7V5h13l2 2M15 13h5"/><circle cx="16" cy="13" r=".7" fill="currentColor" stroke="none"/>',
    reconcile: '<path d="M4 7h6l2 2h8v9H4z"/><path d="M8 4h8M7 14l3 3 5-6"/>',
    ticket: '<path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4M12 16.5v.2"/>',
    refresh: '<path d="M20 6v5h-5M4 18v-5h5"/><path d="M6.1 8.2A7 7 0 0 1 19.5 11M17.9 15.8A7 7 0 0 1 4.5 13"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    arrowUp: '<path d="m6 15 6-6 6 6"/>',
    arrowDown: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
    warning: '<path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4M12 16.5v.2"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    wallet: '<path d="M4 7h16v12H4z"/><path d="M15 11h5v4h-5a2 2 0 0 1 0-4Z"/><path d="M5 7V5h12"/>',
    trend: '<path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6l-8-3Z"/><path d="m8 12 3 3 5-6"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    edit: '<path d="m4 20 4.5-1 10-10-3.5-3.5-10 10L4 20ZM13.5 7l3.5 3.5"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    filter: '<path d="M4 5h16l-6 8v6l-4 2v-8L4 5Z"/>',
    shieldCheck: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6l-8-3Z"/><path d="m8.5 12 2.4 2.4 4.6-5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1.1l2-2A5 5 0 0 0 12 4l-1.2 1.2M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.2-1.2"/>'
  };

  const ORDER_STATUS = {
    CREATED: { label: "已创建", cls: "gray" },
    PAYING: { label: "支付中", cls: "blue" },
    PAID: { label: "已支付", cls: "green" },
    FAILED: { label: "支付失败", cls: "red" },
    CLOSED: { label: "已关闭", cls: "violet" }
  };

  const DIFF_STATUS = {
    OPEN: { label: "待处理", cls: "red" },
    PROCESSING: { label: "处理中", cls: "blue" },
    RESOLVED: { label: "已解决", cls: "green" },
    CLOSED: { label: "已关闭", cls: "gray" }
  };

  const SETTLEMENT_STATUS = {
    SETTLED: { label: "已结算", cls: "green" },
    PROCESSING: { label: "结算中", cls: "blue" },
    PENDING: { label: "待结算", cls: "amber" }
  };

  const CHANNEL_STATUS = {
    HEALTHY: { label: "运行正常", cls: "green" },
    DEGRADED: { label: "响应偏慢", cls: "amber" },
    DOWN: { label: "不可用", cls: "red" }
  };

  const ROUTES = {
    dashboard: { kicker: "工作台", title: "业务总览" },
    orders: { kicker: "支付业务", title: "充值订单" },
    channels: { kicker: "支付业务", title: "支付通道" },
    settlements: { kicker: "资金与对账", title: "清分结算" },
    reconciliation: { kicker: "资金与对账", title: "对账中心" },
    differences: { kicker: "资金与对账", title: "差异工单" }
  };

  const ui = {
    route: "dashboard",
    mode: "demo",
    orderSearch: "",
    orderStatus: "ALL",
    diffStatus: "ALL",
    diffSearch: "",
    reconChannel: "OceanPay",
    reconFile: null,
    reconProgress: null,
    reconTimer: null,
    liveDifferences: false
  };

  let state = loadState();
  let els = {};

  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.info) + '</svg>';
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function seedState() {
    return {
      version: MOCK.version,
      orders: clone(MOCK.orders).map(function (order) { order.source = "demo"; return order; }),
      channels: clone(MOCK.channels),
      settlements: clone(MOCK.settlements),
      reconBatches: clone(MOCK.reconBatches),
      differences: clone(MOCK.differences)
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && saved.version === MOCK.version && Array.isArray(saved.orders)) return saved;
      }
    } catch (_) {
      // 本地存储不可用时直接使用内存演示数据。
    }
    return seedState();
  }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { /* ignore */ }
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function money(minor, options) {
    const value = Number(minor || 0) / 100;
    const sign = options && options.signed && value > 0 ? "+" : "";
    const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(Math.abs(value));
    return value < 0 ? "-" + formatted : sign + formatted;
  }

  function formatDate(value, withSeconds) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const parts = new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
      ...(withSeconds ? { second: "2-digit" } : {}), hour12: false
    }).formatToParts(date);
    const pick = function (type) { return (parts.find(function (p) { return p.type === type; }) || {}).value || ""; };
    return pick("month") + "-" + pick("day") + " " + pick("hour") + ":" + pick("minute") + (withSeconds ? ":" + pick("second") : "");
  }

  function pill(map, key) {
    const config = map[key] || { label: key || "未知", cls: "gray" };
    return '<span class="status-pill ' + config.cls + '">' + esc(config.label) + '</span>';
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll("[data-icon]").forEach(function (node) {
      node.innerHTML = icon(node.getAttribute("data-icon"));
      node.removeAttribute("data-icon");
    });
  }

  function parseRoute() {
    const raw = (location.hash || "#/dashboard").replace(/^#\/?/, "").split("?")[0];
    return ROUTES[raw] ? raw : "dashboard";
  }

  function navigate(route) {
    if (parseRoute() === route) {
      ui.route = route;
      render();
    } else {
      location.hash = "#/" + route;
    }
  }

  function toast(title, message, type) {
    const kind = type || "info";
    const node = document.createElement("div");
    node.className = "toast " + kind;
    const iconName = kind === "success" ? "check" : kind === "error" ? "warning" : "info";
    node.innerHTML = '<span class="toast-icon">' + icon(iconName) + '</span><div><strong>' + esc(title) + '</strong><p>' + esc(message || "") + '</p></div>';
    els.toastRoot.appendChild(node);
    setTimeout(function () { node.classList.add("leaving"); setTimeout(function () { node.remove(); }, 220); }, kind === "error" ? 4800 : 3000);
  }

  function openOpenDiffsCount() {
    return state.differences.filter(function (d) { return d.status === "OPEN" || d.status === "PROCESSING"; }).length;
  }

  const CHANNEL_CODE_BY_NAME = { OceanPay: "oceanpay", NovaPay: "novapay", AtlasPay: "atlaspay" };
  const CHANNEL_NAME_BY_CODE = { oceanpay: "OceanPay", novapay: "NovaPay", atlaspay: "AtlasPay" };

  function channelCode(name) {
    return CHANNEL_CODE_BY_NAME[name] || String(name || "oceanpay").toLowerCase();
  }

  function channelName(code) {
    return CHANNEL_NAME_BY_CODE[code] || code || "—";
  }

  function updateChrome() {
    els.pageTitle.textContent = ROUTES[ui.route].title;
    els.pageKicker.textContent = ROUTES[ui.route].kicker;
    document.title = ROUTES[ui.route].title + " · GamePay Recon";
    document.querySelectorAll(".nav-item").forEach(function (item) {
      item.classList.toggle("active", item.getAttribute("data-route") === ui.route);
    });
    els.navOrderCount.textContent = String(state.orders.length);
    els.navDiffCount.textContent = String(openOpenDiffsCount());
    els.bellBadge.textContent = String(openOpenDiffsCount());
    els.bellBadge.classList.toggle("hidden", openOpenDiffsCount() === 0);
    els.modeChip.classList.toggle("live", ui.mode === "live");
    els.modeChip.classList.toggle("demo", ui.mode !== "live");
    els.modeLabel.textContent = ui.mode === "live" ? "后端已连接" : "演示数据";
  }

  function render() {
    ui.route = parseRoute();
    const views = {
      dashboard: renderDashboard,
      orders: renderOrders,
      channels: renderChannels,
      settlements: renderSettlements,
      reconciliation: renderReconciliation,
      differences: renderDifferences
    };
    els.page.innerHTML = (views[ui.route] || renderDashboard)().replace(/<span data-icon="([^"]+)"><\/span>/g, function (_, name) { return icon(name); });
    els.page.classList.remove("page-enter");
    void els.page.offsetWidth;
    els.page.classList.add("page-enter");
    updateChrome();
  }

  function pageIntro(title, desc, actions) {
    return '<div class="page-intro"><div><h2>' + esc(title) + '</h2><p>' + esc(desc) + '</p></div><div class="page-actions">' + (actions || "") + '</div></div>';
  }

  function renderDashboard() {
    const paidOrders = state.orders.filter(function (o) { return o.status === "PAID"; });
    const failedOrders = state.orders.filter(function (o) { return o.status === "FAILED"; });
    const paidVolume = paidOrders.reduce(function (sum, o) { return sum + o.amountMinor; }, 0);
    const successBase = paidOrders.length + failedOrders.length;
    const successRate = successBase ? (paidOrders.length / successBase * 100) : 100;
    const pendingDiff = openOpenDiffsCount();
    const recent = state.orders.slice().sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }).slice(0, 6);
    const alerts = state.differences.filter(function (d) { return d.status === "OPEN" || d.status === "PROCESSING"; }).slice(0, 3);

    return pageIntro("早上好，支付研发", "今天平台运行平稳。这里汇总充值订单、通道表现、结算进度和待处理差异。", '<button class="btn btn-secondary" data-action="download-orders">' + icon("download") + '导出订单</button><button class="btn btn-primary" data-action="open-create-order">' + icon("plus") + '新建充值订单</button>')
      + '<div class="stats-grid">'
      + statCard("订单总量", state.orders.length, "笔", "orders", "#2368e8", "#e8f0ff", "up", "12.4%", "较昨日")
      + statCard("已支付金额", money(paidVolume), "", "wallet", "#0e9f8e", "#e3f7f3", "up", "8.7%", "较昨日")
      + statCard("支付成功率", successRate.toFixed(1), "%", "trend", "#7357d9", "#f0edff", "up", "0.6%", "近 24 小时")
      + statCard("待处理差异", pendingDiff, "笔", "ticket", "#d88913", "#fff4df", "down", String(pendingDiff) + " 笔", "需要跟进")
      + '</div>'
      + '<div class="hero-strip"><div class="hero-copy"><strong>昨日对账已全部完成</strong><span>OceanPay、NovaPay、AtlasPay 三个通道共完成 3 个批次，自动匹配率 99.11%。</span></div><div class="hero-meta"><div><small>自动匹配率</small><strong>99.11%</strong></div><div><small>已核对交易</small><strong>817 笔</strong></div><div><small>待处理差异</small><strong>' + pendingDiff + ' 笔</strong></div></div></div>'
      + '<div class="dashboard-main"><div class="stack">'
      + '<section class="card card-pad"><div class="section-head"><div><h3>交易趋势</h3><p>近 7 天支付成功金额与订单量变化</p></div><div class="chart-legend"><span class="legend-item"><i class="legend-dot"></i>支付金额</span><span class="legend-item"><i class="legend-dot teal"></i>已支付订单</span></div></div><div class="chart-wrap">' + buildTrendChart() + '</div></section>'
      + '<section class="card card-flush"><div class="card-pad" style="padding-bottom:0"><div class="section-head"><div><h3>最近充值订单</h3><p>实时展示玩家充值下单与支付状态</p></div><button class="btn btn-ghost btn-sm" data-action="go-orders">查看全部 ' + icon("chevron") + '</button></div></div>' + recentOrdersTable(recent) + '</section>'
      + '</div><div class="stack">'
      + '<section class="card card-pad"><div class="section-head"><div><h3>通道运行状态</h3><p>近 30 分钟成功率和响应时间</p></div><button class="btn btn-ghost btn-sm btn-icon" data-action="refresh-channels" aria-label="刷新通道">' + icon("refresh") + '</button></div><div class="channel-list">' + state.channels.map(channelRow).join("") + '</div></section>'
      + '<section class="card card-pad"><div class="section-head"><div><h3>待处理提醒</h3><p>对账差异需要及时排查</p></div><button class="btn btn-ghost btn-sm" data-action="go-differences">全部工单 ' + icon("chevron") + '</button></div><div class="stack" style="gap:10px">' + (alerts.length ? alerts.map(alertRow).join("") : '<div class="table-empty"><strong>暂无待处理差异</strong><span>所有差异工单都已解决。</span></div>') + '</div></section>'
      + '</div></div>';
  }

  function statCard(label, value, unit, iconName, tone, tint, trendDir, trendValue, trendText) {
    return '<article class="card stat-card" style="--tone:' + tone + ';--tint:' + tint + '"><div class="stat-top"><span class="stat-label">' + esc(label) + '</span><span class="stat-icon">' + icon(iconName) + '</span></div><div class="stat-value">' + esc(value) + (unit ? '<small>' + esc(unit) + '</small>' : '') + '</div><div class="stat-foot"><span class="trend ' + (trendDir === "up" ? "up" : "down") + '">' + icon(trendDir === "up" ? "arrowUp" : "arrowDown") + esc(trendValue) + '</span><span>' + esc(trendText) + '</span></div></article>';
  }

  function buildTrendChart() {
    const amounts = [320, 442, 386, 520, 478, 610, 574];
    const counts = [32, 45, 38, 52, 48, 61, 57];
    const labels = ["12-20", "12-21", "12-22", "12-23", "12-24", "12-25", "12-26"];
    const width = 720, height = 220, left = 46, right = 18, top = 22, bottom = 34;
    const plotW = width - left - right, plotH = height - top - bottom;
    const max = 700;
    const point = function (value, index) {
      return [left + index * plotW / (amounts.length - 1), top + plotH - value / max * plotH];
    };
    const linePath = function (values) {
      return values.map(function (v, i) { const p = point(v, i); return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    };
    const areaPath = linePath(amounts) + " L" + (left + plotW) + " " + (top + plotH) + " L" + left + " " + (top + plotH) + " Z";
    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const y = top + plotH * i / 4;
      const value = Math.round(max * (4 - i) / 4);
      grid += '<line x1="' + left + '" y1="' + y + '" x2="' + (width - right) + '" y2="' + y + '" stroke="#e7edf5" stroke-dasharray="4 5"/><text x="' + (left - 10) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="#8a98ad">$' + value + '</text>';
    }
    let xLabels = "";
    labels.forEach(function (label, i) { const x = left + i * plotW / (labels.length - 1); xLabels += '<text x="' + x + '" y="' + (height - 8) + '" text-anchor="middle" font-size="10" fill="#8a98ad">' + label + '</text>'; });
    const dots = amounts.map(function (v, i) { const p = point(v, i); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="#fff" stroke="#2368e8" stroke-width="2"/>'; }).join("");
    const countLine = counts.map(function (v, i) { const p = [left + i * plotW / (counts.length - 1), top + plotH - (v / 70) * plotH]; return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    return '<svg class="chart-svg" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="近七日交易趋势"><defs><linearGradient id="areaBlue" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#347cf1" stop-opacity=".24"/><stop offset="1" stop-color="#347cf1" stop-opacity="0"/></linearGradient></defs>' + grid + '<path d="' + areaPath + '" fill="url(#areaBlue)"/><path d="' + linePath(amounts) + '" fill="none" stroke="#2368e8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' + dots + '<path d="' + countLine + '" fill="none" stroke="#0e9f8e" stroke-width="1.8" stroke-dasharray="5 5" opacity=".75"/>' + xLabels + '</svg>';
  }

  function channelRow(channel) {
    return '<div class="channel-row"><span class="channel-logo" style="--c1:' + channel.color + '">' + esc(channel.short) + '</span><div class="channel-info"><strong>' + esc(channel.name) + '</strong><small>' + esc(channel.region) + '</small></div><div class="channel-rate"><strong>' + Number(channel.successRate).toFixed(2) + '%</strong><small>' + esc(channel.latencyMs) + ' ms</small></div></div>';
  }

  function alertRow(diff) {
    return '<button class="rule-item" style="width:100%;text-align:left;cursor:pointer" data-action="view-diff" data-id="' + esc(diff.ticketNo) + '"><span class="rule-num">' + (diff.priority === "HIGH" ? "!" : "i") + '</span><span style="min-width:0"><strong>' + esc(diff.typeLabel) + ' · ' + esc(diff.channel) + '</strong><p>' + esc(diff.description) + '</p></span></button>';
  }

  function recentOrdersTable(orders) {
    return '<div class="table-wrap"><table class="data-table"><thead><tr><th>平台订单号</th><th>玩家</th><th>商品</th><th class="num">金额</th><th>状态</th><th>创建时间</th><th></th></tr></thead><tbody>' + orders.map(function (o) {
      return '<tr><td><span class="mono order-no" data-action="view-order" data-id="' + esc(o.orderNo) + '">' + esc(o.orderNo) + '</span></td><td>' + esc(o.playerId) + '</td><td>' + esc(o.productCode) + '</td><td class="num strong">' + money(o.amountMinor) + '</td><td>' + pill(ORDER_STATUS, o.status) + '</td><td class="muted">' + formatDate(o.createdAt) + '</td><td><div class="table-actions"><button class="btn btn-ghost btn-sm" data-action="view-order" data-id="' + esc(o.orderNo) + '">详情</button></div></td></tr>';
    }).join("") + '</tbody></table></div>';
  }

  function filteredOrders() {
    const keyword = ui.orderSearch.trim().toLowerCase();
    return state.orders.filter(function (o) {
      const matchStatus = ui.orderStatus === "ALL" || o.status === ui.orderStatus;
      const haystack = [o.orderNo, o.merchantOrderNo, o.playerId, o.productCode, o.channel || ""].join(" ").toLowerCase();
      return matchStatus && (!keyword || haystack.includes(keyword));
    }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  function renderOrders() {
    const orders = filteredOrders();
    return pageIntro("充值订单", "展示玩家充值下单记录；可真实调用已完成的 Spring Boot 创建与查询接口。", '<button class="btn btn-secondary" data-action="download-orders">' + icon("download") + '导出 CSV</button><button class="btn btn-primary" data-action="open-create-order">' + icon("plus") + '新建充值订单</button>')
      + '<section class="card card-flush"><div class="filter-bar"><div class="input-wrap field-inline">' + icon("search") + '<input class="input-control" id="order-search-input" data-filter="order-search" value="' + esc(ui.orderSearch) + '" placeholder="搜索平台订单号、业务订单号、玩家或商品"></div><select class="select-control" style="width:150px" data-filter="order-status" aria-label="订单状态"><option value="ALL"' + (ui.orderStatus === "ALL" ? " selected" : "") + '>全部状态</option>' + Object.keys(ORDER_STATUS).map(function (key) { return '<option value="' + key + '"' + (ui.orderStatus === key ? " selected" : "") + '>' + ORDER_STATUS[key].label + '</option>'; }).join("") + '</select><span class="tag">' + icon("filter") + ' 共 ' + orders.length + ' 笔</span></div>' + (orders.length ? ordersTable(orders) : '<div class="table-empty"><strong>没有匹配的充值订单</strong><span>调整筛选条件，或新建一笔充值订单。</span></div>') + '</section>';
  }

  function ordersTable(orders) {
    return '<div class="table-wrap"><table class="data-table"><thead><tr><th>平台订单号 / 业务订单号</th><th>玩家</th><th>商品</th><th>通道</th><th class="num">金额</th><th>状态</th><th>创建时间</th><th></th></tr></thead><tbody>' + orders.map(function (o) {
      return '<tr><td><div class="cell-main"><span class="mono order-no" data-action="view-order" data-id="' + esc(o.orderNo) + '">' + esc(o.orderNo) + '</span><small>' + esc(o.merchantOrderNo) + '</small></div></td><td>' + esc(o.playerId) + '</td><td>' + esc(o.productCode) + '</td><td>' + esc(o.channel || "待路由") + (o.source === "live" ? ' <span class="tag">实时</span>' : '') + '</td><td class="num strong">' + money(o.amountMinor) + '</td><td>' + pill(ORDER_STATUS, o.status) + '</td><td class="muted">' + formatDate(o.createdAt) + '</td><td><div class="table-actions"><button class="btn btn-secondary btn-sm" data-action="view-order" data-id="' + esc(o.orderNo) + '">' + icon("eye") + '详情</button></div></td></tr>';
    }).join("") + '</tbody></table></div><div class="table-footer"><span>显示 ' + orders.length + ' 笔订单 · 当前为' + (ui.mode === "live" ? '后端已连接模式，新建订单会真实写入 MySQL' : '演示数据模式') + '</span><div class="pagination"><button class="page-btn active">1</button></div></div>';
  }

  function renderChannels() {
    const attempted = state.orders.filter(function (o) { return ["PAID", "FAILED", "PAYING"].includes(o.status); });
    return pageIntro("支付通道", "管理海外游戏支付通道的可用性、成功率、费率与响应表现。该模块由前端演示数据驱动。", '<button class="btn btn-secondary" data-action="refresh-channels">' + icon("refresh") + '刷新通道状态</button>')
      + '<div class="channel-grid">' + state.channels.map(function (c) {
        return '<article class="card channel-card"><div class="channel-card-top"><div class="channel-card-brand"><span class="channel-logo" style="--c1:' + c.color + '">' + esc(c.short) + '</span><div><h3>' + esc(c.name) + '</h3><div class="sub">' + esc(c.region) + '</div></div></div>' + pill(CHANNEL_STATUS, c.status) + '</div><div class="metric-row"><div><small>支付成功率</small><strong>' + Number(c.successRate).toFixed(2) + '%</strong></div><div><small>手续费率</small><strong>' + Number(c.feeRate).toFixed(2) + '%</strong></div><div><small>平均响应</small><strong>' + esc(c.latencyMs) + ' ms</strong></div></div><div class="channel-bar"><span style="width:' + Math.max(40, Number(c.successRate) - 35) + '%;background:' + c.color + '"></span></div><div class="channel-bar-label"><span>' + esc(c.settleCycle) + ' 结算</span><span>启用日期 ' + esc(c.openedAt) + '</span></div></article>';
      }).join("") + '</div>'
      + '<section class="card card-flush mt-24"><div class="card-pad" style="padding-bottom:0"><div class="section-head"><div><h3>近期支付尝试</h3><p>展示已提交到通道的充值订单及其结果</p></div><span class="tag">共 ' + attempted.length + ' 笔</span></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>平台订单号</th><th>通道</th><th>玩家</th><th>商品</th><th class="num">金额</th><th>状态</th><th>最后更新</th></tr></thead><tbody>' + attempted.slice(0, 9).map(function (o) {
        return '<tr><td><span class="mono order-no" data-action="view-order" data-id="' + esc(o.orderNo) + '">' + esc(o.orderNo) + '</span></td><td class="strong">' + esc(o.channel || "待路由") + '</td><td>' + esc(o.playerId) + '</td><td>' + esc(o.productCode) + '</td><td class="num strong">' + money(o.amountMinor) + '</td><td>' + pill(ORDER_STATUS, o.status) + '</td><td class="muted">' + formatDate(o.updatedAt) + '</td></tr>';
      }).join("") + '</tbody></table></div></section>';
  }

  function renderSettlements() {
    const totals = state.settlements.reduce(function (acc, item) {
      acc.gross += item.grossMinor; acc.fee += item.feeMinor; acc.net += item.netMinor; acc.count += item.tradeCount; return acc;
    }, { gross: 0, fee: 0, net: 0, count: 0 });
    return pageIntro("清分结算", "按通道、币种和结算周期计算手续费与净结算额，查看结算批次明细。", '<button class="btn btn-secondary" data-action="export-settlements">' + icon("download") + '导出结算单</button><button class="btn btn-primary" data-action="generate-settlement">' + icon("plus") + '生成本日结算</button>')
      + '<div class="stats-grid"><article class="card stat-card" style="--tone:#2368e8;--tint:#e8f0ff"><div class="stat-top"><span class="stat-label">交易总额</span><span class="stat-icon">' + icon("wallet") + '</span></div><div class="stat-value">' + money(totals.gross) + '</div><div class="stat-foot"><span>' + totals.count + ' 笔交易</span></div></article><article class="card stat-card" style="--tone:#d88913;--tint:#fff4df"><div class="stat-top"><span class="stat-label">通道手续费</span><span class="stat-icon">' + icon("trend") + '</span></div><div class="stat-value">' + money(totals.fee) + '</div><div class="stat-foot"><span>综合费率 ' + (totals.gross ? (totals.fee / totals.gross * 100).toFixed(2) : "0.00") + '%</span></div></article><article class="card stat-card" style="--tone:#0e9f8e;--tint:#e3f7f3"><div class="stat-top"><span class="stat-label">预计净结算额</span><span class="stat-icon">' + icon("shieldCheck") + '</span></div><div class="stat-value">' + money(totals.net) + '</div><div class="stat-foot"><span>交易总额减通道手续费</span></div></article><article class="card stat-card" style="--tone:#7357d9;--tint:#f0edff"><div class="stat-top"><span class="stat-label">结算批次</span><span class="stat-icon">' + icon("settlements") + '</span></div><div class="stat-value">' + state.settlements.length + '<small>批</small></div><div class="stat-foot"><span>' + state.settlements.filter(function (s) { return s.status === "SETTLED"; }).length + ' 批已完成结算</span></div></article></div>'
      + '<section class="card card-flush"><div class="card-pad" style="padding-bottom:0"><div class="section-head"><div><h3>结算批次</h3><p>点击查看每个批次的交易笔数、手续费和净结算额</p></div><span class="tag">币种统一为 USD</span></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>结算批次号</th><th>通道</th><th>结算日期</th><th class="num">交易笔数</th><th class="num">交易总额</th><th class="num">手续费</th><th class="num">净结算额</th><th>状态</th><th></th></tr></thead><tbody>' + state.settlements.map(function (s) {
        return '<tr><td><span class="mono strong">' + esc(s.batchNo) + '</span></td><td>' + esc(s.channel) + '</td><td>' + esc(s.settleDate) + '</td><td class="num">' + s.tradeCount + '</td><td class="num strong">' + money(s.grossMinor) + '</td><td class="num text-warning">-' + money(s.feeMinor).replace("$", "$") + '</td><td class="num strong text-success">' + money(s.netMinor) + '</td><td>' + pill(SETTLEMENT_STATUS, s.status) + '</td><td><div class="table-actions"><button class="btn btn-secondary btn-sm" data-action="view-settlement" data-id="' + esc(s.batchNo) + '">' + icon("eye") + '明细</button></div></td></tr>';
      }).join("") + '</tbody></table></div></section>';
  }

  function renderReconciliation() {
    const file = ui.reconFile;
    const running = ui.reconProgress != null;
    const history = state.reconBatches.slice().sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
    return pageIntro("对账中心", "导入通道账单 CSV，与平台内部订单和账本自动匹配，识别金额、状态、手续费及重复记录差异。", '<button class="btn btn-secondary" data-action="download-recon-template">' + icon("download") + '下载账单模板</button>')
      + '<div class="recon-layout"><div class="stack"><section class="card card-pad"><div class="section-head"><div><h3>导入通道对账单</h3><p>支持 CSV 文件，系统会校验表头、标准化字段并启动自动匹配</p></div>' + (running ? '<span class="tag">正在对账 ' + ui.reconProgress + '%</span>' : '<span class="tag">模拟执行</span>') + '</div>'
      + '<div class="upload-zone' + (file ? ' dragging' : '') + '" id="recon-drop-zone" data-action="pick-recon-file"><div class="upload-icon">' + icon("upload") + '</div><strong>点击选择或拖拽 CSV 账单到这里</strong><p>表头需包含：order_no, channel_trade_no, amount_minor, fee_minor, status</p></div><input class="hidden" id="recon-file-input" type="file" accept=".csv,text/csv">'
      + (file ? '<div class="file-chip"><span class="file-chip-icon">' + icon("file") + '</span><div><strong>' + esc(file.name) + '</strong><small>' + file.lineCount + ' 条数据 · ' + formatBytes(file.size) + '</small></div><button class="close-btn" data-action="clear-recon-file" title="移除文件">' + icon("x") + '</button></div>' : '')
      + '<div class="form-grid"><div><label class="field-label" for="recon-channel">目标支付通道</label><select class="select-control" id="recon-channel" data-filter="recon-channel">' + state.channels.map(function (c) { return '<option' + (ui.reconChannel === c.name ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join("") + '</select></div><div><label class="field-label" for="recon-date">账单日期</label><input class="input-control" id="recon-date" type="date" value="2026-12-25"></div></div>'
      + (running ? '<div class="mt-18"><div style="display:flex;justify-content:space-between;margin-bottom:7px;font-size:11px;color:var(--muted)"><span>正在标准化账单并执行匹配规则</span><strong>' + ui.reconProgress + '%</strong></div><div class="progress"><span style="width:' + ui.reconProgress + '%"></span></div><div class="recon-result"><div><strong>' + (ui.reconPreview ? ui.reconPreview.total : '—') + '</strong><small>账单记录</small></div><div><strong>' + (ui.reconPreview ? ui.reconPreview.matched : '—') + '</strong><small>自动匹配</small></div><div><strong>' + (ui.reconPreview ? ui.reconPreview.diff : '—') + '</strong><small>发现差异</small></div><div><strong>' + (ui.reconProgress >= 100 ? '完成' : '处理中') + '</strong><small>任务状态</small></div></div></div>' : '')
      + '<div class="mt-18" style="display:flex;justify-content:flex-end;gap:9px"><button class="btn btn-primary" data-action="start-recon"' + (!file || running ? ' disabled' : '') + '>' + icon("play") + (running ? '对账处理中…' : '开始自动对账') + '</button></div></section>'
      + '<section class="card card-flush"><div class="card-pad" style="padding-bottom:0"><div class="section-head"><div><h3>对账历史</h3><p>每次导入生成一个对账批次，保留匹配与差异统计</p></div><span class="tag">最近 ' + history.length + ' 批</span></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>对账批次</th><th>通道</th><th>账单日期</th><th>账单文件</th><th class="num">平台 / 通道</th><th class="num">匹配</th><th class="num">差异</th><th>状态</th><th></th></tr></thead><tbody>' + history.map(function (b) {
        return '<tr><td><span class="mono strong">' + esc(b.batchNo) + '</span></td><td>' + esc(b.channel) + '</td><td>' + esc(b.billDate) + '</td><td class="muted">' + esc(b.fileName) + '</td><td class="num">' + b.internalCount + ' / ' + b.channelCount + '</td><td class="num text-success strong">' + b.matchedCount + '</td><td class="num ' + (b.diffCount ? 'text-danger strong' : 'muted') + '">' + b.diffCount + '</td><td>' + '<span class="status-pill ' + (b.status === 'COMPLETED' ? 'green' : b.status === 'PROCESSING' ? 'blue' : 'red') + '">' + (b.status === 'COMPLETED' ? '已完成' : b.status === 'PROCESSING' ? '处理中' : '失败') + '</span>' + '</td><td><div class="table-actions"><button class="btn btn-ghost btn-sm" data-action="view-recon" data-id="' + esc(b.batchNo) + '">查看</button></div></td></tr>';
      }).join("") + '</tbody></table></div></section></div>'
      + '<aside class="stack"><section class="card card-pad"><div class="section-head"><div><h3>自动匹配规则</h3><p>先精确匹配，再识别差异类型</p></div></div><div class="rule-list"><div class="rule-item"><span class="rule-num">01</span><div><strong>订单号与通道交易号匹配</strong><p>优先用稳定业务标识定位同一笔交易。</p></div></div><div class="rule-item"><span class="rule-num">02</span><div><strong>核对金额、币种和状态</strong><p>区分金额不一致、状态不一致等差异。</p></div></div><div class="rule-item"><span class="rule-num">03</span><div><strong>核对手续费与净额</strong><p>手续费计算口径不同会进入人工排查。</p></div></div><div class="rule-item"><span class="rule-num">04</span><div><strong>差异自动生成工单</strong><p>保留处理记录，确保每笔差异可追踪。</p></div></div></div></section><section class="card card-pad"><div class="alert-box info">' + icon("info") + '<div><strong>演示提示</strong><br>后端对账接口尚未开发，本页的上传解析、进度和差异生成由浏览器本地模拟，用于确认页面交互与业务字段。</div></div></section></aside></div>';
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1024 / 1024).toFixed(1) + " MB";
  }

  function filteredDifferences() {
    const keyword = ui.diffSearch.trim().toLowerCase();
    return state.differences.filter(function (d) {
      const matchStatus = ui.diffStatus === "ALL" || d.status === ui.diffStatus;
      const haystack = [d.ticketNo, d.orderNo, d.merchantOrderNo, d.typeLabel, d.channel, d.assignee].join(" ").toLowerCase();
      return matchStatus && (!keyword || haystack.includes(keyword));
    });
  }

  function renderDifferences() {
    const list = filteredDifferences();
    const counts = { OPEN: 0, PROCESSING: 0, RESOLVED: 0, CLOSED: 0 };
    state.differences.forEach(function (d) { counts[d.status] = (counts[d.status] || 0) + 1; });
    return pageIntro("差异工单", "统一管理对账发现的金额、状态、手续费及重复记录差异，记录从发现到关闭的完整过程。", '')
      + '<div class="ticket-summary"><article class="card stat-card" style="--tone:#d94343;--tint:#ffeded"><div class="stat-top"><span class="stat-label">待处理</span><span class="stat-icon">' + icon("ticket") + '</span></div><div class="stat-value">' + counts.OPEN + '</div><div class="stat-foot"><span>等待分配与排查</span></div></article><article class="card stat-card" style="--tone:#2368e8;--tint:#e8f0ff"><div class="stat-top"><span class="stat-label">处理中</span><span class="stat-icon">' + icon("clock") + '</span></div><div class="stat-value">' + counts.PROCESSING + '</div><div class="stat-foot"><span>正在核实通道差异</span></div></article><article class="card stat-card" style="--tone:#0e9f8e;--tint:#e3f7f3"><div class="stat-top"><span class="stat-label">已解决</span><span class="stat-icon">' + icon("check") + '</span></div><div class="stat-value">' + counts.RESOLVED + '</div><div class="stat-foot"><span>等待复核关闭</span></div></article><article class="card stat-card" style="--tone:#60738e;--tint:#edf1f6"><div class="stat-top"><span class="stat-label">已关闭</span><span class="stat-icon">' + icon("shieldCheck") + '</span></div><div class="stat-value">' + counts.CLOSED + '</div><div class="stat-foot"><span>处理记录已归档</span></div></article></div>'
      + '<section class="card card-flush"><div class="filter-bar"><div class="input-wrap field-inline">' + icon("search") + '<input class="input-control" id="diff-search-input" data-filter="diff-search" value="' + esc(ui.diffSearch) + '" placeholder="搜索工单号、订单号、通道或差异类型"></div><div class="tabs"><button class="tab-btn' + (ui.diffStatus === "ALL" ? " active" : "") + '" data-action="diff-tab" data-status="ALL">全部 ' + state.differences.length + '</button>' + Object.keys(DIFF_STATUS).map(function (key) { return '<button class="tab-btn' + (ui.diffStatus === key ? " active" : "") + '" data-action="diff-tab" data-status="' + key + '">' + DIFF_STATUS[key].label + ' ' + (counts[key] || 0) + '</button>'; }).join("") + '</div></div>' + (list.length ? differencesTable(list) : '<div class="table-empty"><strong>没有符合条件的差异工单</strong><span>调整状态筛选或搜索关键词。</span></div>') + '</section>';
  }

  function differencesTable(list) {
    return '<div class="table-wrap"><table class="data-table"><thead><tr><th>工单号</th><th>差异类型</th><th>关联订单</th><th>通道</th><th class="num">金额差</th><th>优先级</th><th>状态</th><th>负责人</th><th>更新时间</th><th></th></tr></thead><tbody>' + list.map(function (d) {
      const priority = d.priority === "HIGH" ? '<span class="status-pill red">高</span>' : d.priority === "MEDIUM" ? '<span class="status-pill amber">中</span>' : '<span class="status-pill gray">低</span>';
      const signedDiff = d.diffMinor === 0 ? money(0) : money(d.diffMinor, { signed: true });
      return '<tr><td><span class="mono order-no" data-action="view-diff" data-id="' + esc(d.ticketNo) + '">' + esc(d.ticketNo) + '</span></td><td><span class="strong">' + esc(d.typeLabel) + '</span></td><td><span class="mono muted">' + esc(d.orderNo) + '</span></td><td>' + esc(d.channel) + '</td><td class="num ' + (d.diffMinor < 0 ? 'text-danger' : d.diffMinor > 0 ? 'text-warning' : 'muted') + ' strong">' + signedDiff + '</td><td>' + priority + '</td><td>' + pill(DIFF_STATUS, d.status) + '</td><td>' + esc(d.assignee) + '</td><td class="muted">' + formatDate(d.updatedAt) + '</td><td><div class="table-actions"><button class="btn btn-secondary btn-sm" data-action="view-diff" data-id="' + esc(d.ticketNo) + '">' + icon("eye") + '处理</button></div></td></tr>';
    }).join("") + '</tbody></table></div><div class="table-footer"><span>共 ' + list.length + ' 条工单</span><span>差异处理属于演示交互，后续由后端接口持久化</span></div>';
  }

  function openCreateOrderModal() {
    els.modalRoot.innerHTML = '<div class="modal-overlay" data-layer="modal"><form class="modal" id="new-order-form"><div class="modal-head"><div><h3>新建充值订单</h3><p>模拟游戏服务器向支付平台创建充值订单</p></div><button class="close-btn" type="button" data-action="close-modal">' + icon("x") + '</button></div><div class="modal-body"><div class="alert-box info" style="margin-bottom:17px">' + icon("shield") + '<div>平台订单号、初始状态、创建时间和更新时间由后端生成，请求中不包含这些字段。</div></div><div class="form-grid"><div><label class="field-label" for="create-merchant-order">游戏业务订单号 *</label><input class="input-control" id="create-merchant-order" name="merchantOrderNo" required maxlength="64" value="GAME-' + compactNow() + '" placeholder="例如 GAME-261226-0019"></div><div><label class="field-label" for="create-player-id">玩家编号 *</label><input class="input-control" id="create-player-id" name="playerId" required maxlength="64" value="PLY-' + randomDigits(6) + '" placeholder="例如 PLY-882130"></div><div><label class="field-label" for="create-product-code">充值商品 *</label><select class="select-control" id="create-product-code" name="productCode"><option value="USD_4.99_PACK">USD_4.99_PACK · 4.99 美元</option><option value="USD_6.99_PACK" selected>USD_6.99_PACK · 6.99 美元</option><option value="USD_9.99_PACK">USD_9.99_PACK · 9.99 美元</option><option value="USD_19.99_PACK">USD_19.99_PACK · 19.99 美元</option></select></div><div><label class="field-label" for="create-amount">充值金额（美元）*</label><input class="input-control" id="create-amount" name="amount" type="number" required min="0.01" step="0.01" value="6.99"><div class="field-help">提交时转换为美分整数；6.99 美元 → 699。</div></div><div class="full"><label class="field-label" for="create-currency">币种</label><input class="input-control" id="create-currency" name="currency" value="USD" readonly><div class="field-help">当前应届生简化版本只支持 USD。</div></div></div><div class="alert-box ' + (ui.mode === "live" ? 'info' : 'warning') + '" style="margin-top:16px">' + icon(ui.mode === "live" ? "link" : "info") + '<div>' + (ui.mode === "live" ? '后端已连接：提交后会真实调用 <span class="code">POST /api/recharge-orders</span> 并写入 MySQL。' : '当前为演示模式：订单只保存在浏览器本地，不会写入 MySQL。') + '</div></div></div><div class="modal-footer"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + icon("plus") + '创建订单</button></div></form></div>';
  }

  function compactNow() {
    const d = new Date();
    const p = function (n) { return String(n).padStart(2, "0"); };
    return String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  function randomDigits(count) {
    let result = "";
    for (let i = 0; i < count; i++) result += Math.floor(Math.random() * 10);
    return result;
  }

  async function submitNewOrder(form) {
    const data = new FormData(form);
    const amount = Number(data.get("amount"));
    const payload = {
      merchantOrderNo: String(data.get("merchantOrderNo") || "").trim(),
      playerId: String(data.get("playerId") || "").trim(),
      productCode: String(data.get("productCode") || "").trim(),
      amountMinor: Math.round(amount * 100),
      currency: String(data.get("currency") || "USD").trim()
    };
    if (!payload.merchantOrderNo || !payload.playerId || !payload.productCode || !Number.isFinite(amount) || payload.amountMinor <= 0) {
      toast("请检查表单", "必要字段不能为空，金额必须大于 0。", "error");
      return;
    }
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "正在创建…";
    try {
      let order;
      if (ui.mode === "live") {
        order = await API.createOrder(payload);
        order.source = "live";
      } else {
        if (state.orders.some(function (o) { return o.merchantOrderNo === payload.merchantOrderNo; })) {
          throw new Error("游戏业务订单号已存在，请更换后重试");
        }
        const now = new Date().toISOString();
        order = Object.assign({}, payload, {
          orderNo: "R" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(),
          status: "CREATED", channel: "待路由", createdAt: now, updatedAt: now, source: "demo"
        });
      }
      state.orders.unshift(order);
      persist();
      closeModal();
      ui.orderSearch = order.orderNo;
      ui.orderStatus = "ALL";
      navigate("orders");
      toast("充值订单创建成功", order.orderNo + " · " + money(order.amountMinor) + " · " + order.status, "success");
    } catch (error) {
      toast("创建订单失败", error.message || "请稍后重试", "error");
      submitBtn.disabled = false;
      submitBtn.innerHTML = icon("plus") + "创建订单";
    }
  }

  async function openOrderDrawer(orderNo) {
    els.drawerRoot.innerHTML = '<div class="drawer-overlay" data-layer="drawer"><aside class="drawer"><div class="drawer-head"><div><h3>订单详情</h3><p>' + esc(orderNo) + '</p></div><button class="close-btn" data-action="close-drawer">' + icon("x") + '</button></div><div class="drawer-body"><div class="table-empty"><strong>正在读取订单…</strong><span>正在从数据库或本地演示数据加载。</span></div></div></aside></div>';
    const local = state.orders.find(function (o) { return o.orderNo === orderNo; });
    let order = local || null;
    if (ui.mode === "live" && (!local || local.source === "live")) {
      try {
        order = await API.getOrder(orderNo);
        order.source = "live";
        if (local) Object.assign(local, order);
        persist();
      } catch (error) {
        if (!local) {
          els.drawerRoot.innerHTML = '<div class="drawer-overlay" data-layer="drawer"><aside class="drawer"><div class="drawer-head"><div><h3>订单详情</h3><p>' + esc(orderNo) + '</p></div><button class="close-btn" data-action="close-drawer">' + icon("x") + '</button></div><div class="drawer-body"><div class="alert-box danger">' + icon("warning") + '<div><strong>查询失败</strong><br>' + esc(error.message) + '</div></div></div></aside></div>';
          return;
        }
      }
    }
    if (!order) {
      els.drawerRoot.innerHTML = '';
      toast("订单不存在", "没有找到订单 " + orderNo, "error");
      return;
    }
    els.drawerRoot.innerHTML = '<div class="drawer-overlay" data-layer="drawer"><aside class="drawer"><div class="drawer-head"><div><h3>订单详情</h3><p>' + esc(order.orderNo) + '</p></div><button class="close-btn" data-action="close-drawer">' + icon("x") + '</button></div><div class="drawer-body">' + orderStatusSteps(order.status) + '<div class="detail-list"><div class="detail-item full"><small>平台订单号</small><span class="value mono">' + esc(order.orderNo) + '</span></div><div class="detail-item"><small>游戏业务订单号</small><span class="value mono">' + esc(order.merchantOrderNo) + '</span></div><div class="detail-item"><small>当前状态</small><span class="value">' + pill(ORDER_STATUS, order.status) + '</span></div><div class="detail-item"><small>玩家编号</small><span class="value">' + esc(order.playerId) + '</span></div><div class="detail-item"><small>充值商品</small><span class="value">' + esc(order.productCode) + '</span></div><div class="detail-item"><small>订单金额</small><span class="value strong">' + money(order.amountMinor) + ' ' + esc(order.currency) + '</span></div><div class="detail-item"><small>最小货币单位金额</small><span class="value mono">' + esc(order.amountMinor) + ' minor</span></div><div class="detail-item"><small>支付通道</small><span class="value">' + esc(order.channel || "待路由") + '</span></div><div class="detail-item"><small>数据来源</small><span class="value">' + (order.source === "live" ? 'Spring Boot 实时接口' : '前端演示数据') + '</span></div><div class="detail-item"><small>创建时间</small><span class="value">' + formatDate(order.createdAt, true) + '</span></div><div class="detail-item"><small>最后更新时间</small><span class="value">' + formatDate(order.updatedAt, true) + '</span></div></div><div class="divider"></div><div class="alert-box info">' + icon("info") + '<div>订单状态只能由平台按业务规则修改。前端与外部调用方都不能直接设置状态为 PAID。</div></div></div><div class="drawer-footer"><button class="btn btn-secondary" data-action="close-drawer">关闭</button></div></aside></div>';
  }

  function orderStatusSteps(status) {
    const flow = status === "CLOSED" ? ["CREATED", "CLOSED"] : status === "FAILED" ? ["CREATED", "PAYING", "FAILED"] : status === "PAID" ? ["CREATED", "PAYING", "PAID"] : status === "PAYING" ? ["CREATED", "PAYING"] : ["CREATED"];
    const labels = { CREATED: "已创建", PAYING: "支付中", PAID: "已支付", FAILED: "支付失败", CLOSED: "已关闭" };
    return '<div class="progress-steps">' + flow.map(function (key, index) { return (index ? '<span class="step-line done"></span>' : '') + '<div class="step-node ' + (index === flow.length - 1 ? 'current' : 'done') + '"><span class="step-circle">' + (index < flow.length - 1 ? icon("check") : index + 1) + '</span><span>' + labels[key] + '</span></div>'; }).join("") + '</div>';
  }

  function openSettlementDrawer(batchNo) {
    const item = state.settlements.find(function (s) { return s.batchNo === batchNo; });
    if (!item) return;
    els.drawerRoot.innerHTML = '<div class="drawer-overlay" data-layer="drawer"><aside class="drawer"><div class="drawer-head"><div><h3>结算批次明细</h3><p>' + esc(item.batchNo) + '</p></div><button class="close-btn" data-action="close-drawer">' + icon("x") + '</button></div><div class="drawer-body"><div class="detail-list"><div class="detail-item"><small>结算批次号</small><span class="value mono">' + esc(item.batchNo) + '</span></div><div class="detail-item"><small>通道</small><span class="value">' + esc(item.channel) + '</span></div><div class="detail-item"><small>结算日期</small><span class="value">' + esc(item.settleDate) + '</span></div><div class="detail-item"><small>状态</small><span class="value">' + pill(SETTLEMENT_STATUS, item.status) + '</span></div><div class="detail-item"><small>交易笔数</small><span class="value">' + item.tradeCount + ' 笔</span></div><div class="detail-item"><small>币种</small><span class="value">USD</span></div></div><div class="divider"></div><div class="rule-list"><div class="rule-item"><span class="rule-num">1</span><div><strong>交易总额</strong><p>' + money(item.grossMinor) + '</p></div></div><div class="rule-item"><span class="rule-num">2</span><div><strong>减去通道手续费</strong><p>' + money(item.feeMinor) + '</p></div></div><div class="rule-item"><span class="rule-num">=</span><div><strong>净结算额</strong><p>' + money(item.netMinor) + '</p></div></div></div><div class="alert-box warning" style="margin-top:16px">' + icon("info") + '<div>演示批次只展示结算计算结果，不执行真实银行打款。</div></div></div><div class="drawer-footer"><button class="btn btn-secondary" data-action="close-drawer">关闭</button></div></aside></div>';
  }

  function openReconDrawer(batchNo) {
    const item = state.reconBatches.find(function (b) { return b.batchNo === batchNo; });
    if (!item) return;
    const rate = item.channelCount ? (item.matchedCount / item.channelCount * 100).toFixed(2) : "0.00";
    els.drawerRoot.innerHTML = '<div class="drawer-overlay" data-layer="drawer"><aside class="drawer"><div class="drawer-head"><div><h3>对账批次结果</h3><p>' + esc(item.batchNo) + '</p></div><button class="close-btn" data-action="close-drawer">' + icon("x") + '</button></div><div class="drawer-body"><div class="detail-list"><div class="detail-item"><small>对账批次号</small><span class="value mono">' + esc(item.batchNo) + '</span></div><div class="detail-item"><small>支付通道</small><span class="value">' + esc(item.channel) + '</span></div><div class="detail-item"><small>账单日期</small><span class="value">' + esc(item.billDate) + '</span></div><div class="detail-item"><small>账单文件</small><span class="value mono">' + esc(item.fileName) + '</span></div><div class="detail-item"><small>平台记录</small><span class="value">' + item.internalCount + ' 笔</span></div><div class="detail-item"><small>通道账单</small><span class="value">' + item.channelCount + ' 笔</span></div><div class="detail-item"><small>创建时间</small><span class="value">' + formatDate(item.createdAt, true) + '</span></div><div class="detail-item"><small>完成状态</small><span class="value"><span class="status-pill green">已完成</span></span></div></div><div class="divider"></div><div class="grid-3"><div class="rule-item"><div><small>自动匹配</small><strong style="font-size:20px;display:block;margin-top:3px">' + item.matchedCount + '</strong></div></div><div class="rule-item"><div><small>差异数量</small><strong style="font-size:20px;display:block;margin-top:3px" class="' + (item.diffCount ? 'text-danger' : 'text-success') + '">' + item.diffCount + '</strong></div></div><div class="rule-item"><div><small>匹配率</small><strong style="font-size:20px;display:block;margin-top:3px">' + rate + '%</strong></div></div></div><div class="alert-box ' + (item.diffCount ? 'warning' : 'info') + '" style="margin-top:16px">' + icon(item.diffCount ? 'warning' : 'check') + '<div>' + (item.diffCount ? '本批次存在 ' + item.diffCount + ' 笔差异，已自动生成或更新差异工单。' : '本批次全部交易自动匹配成功，无需人工处理。') + '</div></div></div><div class="drawer-footer"><button class="btn btn-secondary" data-action="close-drawer">关闭</button>' + (item.diffCount ? '<button class="btn btn-primary" data-action="go-differences">查看差异工单</button>' : '') + '</div></aside></div>';
  }

  function openDiffDrawer(ticketNo) {
    const d = state.differences.find(function (item) { return item.ticketNo === ticketNo; });
    if (!d) return;
    const actions = [];
    if (d.status === "OPEN") actions.push('<button class="btn btn-primary" data-action="diff-start" data-id="' + esc(d.ticketNo) + '">' + icon("play") + '开始处理</button>');
    if (d.status === "PROCESSING") actions.push('<button class="btn btn-primary" data-action="diff-resolve" data-id="' + esc(d.ticketNo) + '">' + icon("check") + '标记已解决</button>');
    if (d.status === "RESOLVED") actions.push('<button class="btn btn-primary" data-action="diff-close" data-id="' + esc(d.ticketNo) + '">' + icon("shieldCheck") + '关闭工单</button>');
    els.drawerRoot.innerHTML = '<div class="drawer-overlay" data-layer="drawer"><aside class="drawer"><div class="drawer-head"><div><h3>' + esc(d.typeLabel) + '</h3><p>' + esc(d.ticketNo) + '</p></div><button class="close-btn" data-action="close-drawer">' + icon("x") + '</button></div><div class="drawer-body"><div class="detail-list"><div class="detail-item"><small>工单状态</small><span class="value">' + pill(DIFF_STATUS, d.status) + '</span></div><div class="detail-item"><small>优先级</small><span class="value">' + (d.priority === "HIGH" ? "高" : d.priority === "MEDIUM" ? "中" : "低") + '</span></div><div class="detail-item"><small>关联订单号</small><span class="value mono">' + esc(d.orderNo) + '</span></div><div class="detail-item"><small>业务订单号</small><span class="value mono">' + esc(d.merchantOrderNo) + '</span></div><div class="detail-item"><small>通道</small><span class="value">' + esc(d.channel) + '</span></div><div class="detail-item"><small>负责人</small><span class="value">' + esc(d.assignee) + '</span></div><div class="detail-item"><small>平台金额</small><span class="value">' + money(d.internalAmountMinor) + '</span></div><div class="detail-item"><small>通道金额</small><span class="value">' + money(d.channelAmountMinor) + '</span></div><div class="detail-item"><small>金额差</small><span class="value strong ' + (d.diffMinor < 0 ? 'text-danger' : d.diffMinor > 0 ? 'text-warning' : '') + '">' + (d.diffMinor === 0 ? money(0) : money(d.diffMinor, { signed: true })) + '</span></div><div class="detail-item"><small>最后一次更新</small><span class="value">' + formatDate(d.updatedAt, true) + '</span></div><div class="detail-item full"><small>差异描述</small><span class="value">' + esc(d.description) + '</span></div>' + (d.resolution ? '<div class="detail-item full"><small>处理结论</small><span class="value">' + esc(d.resolution) + '</span></div>' : '') + '</div><div class="divider"></div><div class="section-head"><div><h3>处理时间线</h3><p>每个操作都会留下处理记录</p></div></div><div class="timeline">' + d.timeline.map(function (item, index) { return '<div class="timeline-item ' + (index === d.timeline.length - 1 ? 'current' : 'done') + '"><span class="timeline-dot"></span><strong>' + esc(item.title) + '</strong><small>' + esc(item.time) + '</small><p>' + esc(item.text) + '</p></div>'; }).join("") + '</div></div><div class="drawer-footer"><button class="btn btn-secondary" data-action="close-drawer">关闭</button>' + actions.join("") + '</div></aside></div>';
  }

  function nowLocalString() {
    const d = new Date();
    const p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  async function startDiffTicket(ticketNo) {
    if (ui.mode === "live" && ui.liveDifferences) {
      try {
        await API.updateTicket(ticketNo, { status: "PROCESSING" });
        await hydrateLiveState();
        openDiffDrawer(ticketNo);
        render();
        toast("工单已开始处理", ticketNo, "success");
      } catch (error) {
        toast("操作失败", error.message || "请稍后重试", "error");
      }
      return;
    }
    const d = state.differences.find(function (item) { return item.ticketNo === ticketNo; });
    if (!d || d.status !== "OPEN") return;
    const time = nowLocalString();
    d.status = "PROCESSING"; d.assignee = "支付研发"; d.updatedAt = new Date().toISOString();
    d.timeline.push({ title: "开始处理", time: time, text: "支付研发已领取工单，开始核对平台记录与通道账单。" });
    persist(); openDiffDrawer(ticketNo); render(); toast("工单已开始处理", d.ticketNo, "success");
  }

  function openResolveModal(ticketNo) {
    els.modalRoot.innerHTML = '<div class="modal-overlay" data-layer="modal"><form class="modal modal-sm" id="resolve-diff-form"><input type="hidden" name="ticketNo" value="' + esc(ticketNo) + '"><div class="modal-head"><div><h3>标记差异已解决</h3><p>' + esc(ticketNo) + '</p></div><button class="close-btn" type="button" data-action="close-modal">' + icon("x") + '</button></div><div class="modal-body"><label class="field-label" for="resolution-note">排查结论 *</label><textarea class="textarea-control" id="resolution-note" name="resolution" required minlength="4" placeholder="例如：通道确认重复导出，无需调账。"></textarea><div class="field-help">结论会写入工单时间线并保留记录。</div></div><div class="modal-footer"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + icon("check") + '确认已解决</button></div></form></div>';
  }

  async function resolveDiffTicket(form) {
    const data = new FormData(form);
    const ticketNo = String(data.get("ticketNo"));
    const resolution = String(data.get("resolution") || "").trim();
    const d = state.differences.find(function (item) { return item.ticketNo === ticketNo; });
    if (!d || resolution.length < 4) return;
    if (ui.mode === "live" && ui.liveDifferences) {
      try {
        await API.updateTicket(ticketNo, { status: "RESOLVED", resolution: resolution });
        await hydrateLiveState();
        closeModal();
        openDiffDrawer(ticketNo);
        render();
        toast("差异已标记为解决", resolution, "success");
      } catch (error) {
        toast("操作失败", error.message || "请稍后重试", "error");
      }
      return;
    }
    d.status = "RESOLVED"; d.resolution = resolution; d.updatedAt = new Date().toISOString();
    d.timeline.push({ title: "标记已解决", time: nowLocalString(), text: resolution });
    persist(); closeModal(); openDiffDrawer(ticketNo); render(); toast("差异已标记为解决", resolution, "success");
  }

  async function closeDiffTicket(ticketNo) {
    if (ui.mode === "live" && ui.liveDifferences) {
      try {
        await API.updateTicket(ticketNo, { status: "CLOSED" });
        await hydrateLiveState();
        openDiffDrawer(ticketNo);
        render();
        toast("工单已关闭", ticketNo, "success");
      } catch (error) {
        toast("操作失败", error.message || "请先标记已解决", "error");
      }
      return;
    }
    const d = state.differences.find(function (item) { return item.ticketNo === ticketNo; });
    if (!d || d.status !== "RESOLVED") return;
    d.status = "CLOSED"; d.updatedAt = new Date().toISOString();
    d.timeline.push({ title: "关闭工单", time: nowLocalString(), text: "处理结果已复核，工单关闭并归档。" });
    persist(); openDiffDrawer(ticketNo); render(); toast("工单已关闭", d.ticketNo, "success");
  }

  function closeModal() { els.modalRoot.innerHTML = ""; }
  function closeDrawer() { els.drawerRoot.innerHTML = ""; }

  function selectReconFile() {
    const input = document.getElementById("recon-file-input");
    if (input) input.click();
  }

  async function handleReconFile(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) { toast("文件格式不支持", "请选择 .csv 通道账单文件。", "error"); return; }
    if (file.size > 2 * 1024 * 1024) { toast("文件过大", "演示版本单个账单文件限制为 2 MB。", "error"); return; }
    let text = "";
    try { text = await file.text(); } catch (_) { toast("读取失败", "浏览器无法读取该文件。", "error"); return; }
    const lines = text.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
    if (lines.length < 2) { toast("账单内容为空", "CSV 至少需要表头和一条数据。", "error"); return; }
    const headers = lines[0].split(",").map(function (h) { return h.trim().toLowerCase(); });
    const required = ["order_no", "channel_trade_no", "amount_minor", "status"];
    const missing = required.filter(function (key) { return !headers.includes(key); });
    if (missing.length) { toast("账单表头不符合要求", "缺少列：" + missing.join(", "), "error"); return; }
    ui.reconFile = { name: file.name, size: file.size, lineCount: lines.length - 1, rawFile: file };
    render();
    toast("账单读取成功", "识别到 " + ui.reconFile.lineCount + " 条通道账单记录。", "success");
  }

  async function startReconciliation() {
    if (!ui.reconFile || ui.reconProgress != null) return;
    const dateInput = document.getElementById("recon-date");
    const billDate = dateInput ? dateInput.value : "2026-12-25";
    if (ui.mode === "live" && ui.reconFile.rawFile) {
      ui.reconProgress = 12;
      render();
      try {
        const result = await API.importReconciliation(ui.reconFile.rawFile, channelCode(ui.reconChannel), billDate);
        ui.reconProgress = null;
        ui.reconFile = null;
        await hydrateLiveState();
        render();
        toast("自动对账完成", "通道记录 " + result.channelCount + " 笔，匹配 " + result.matchedCount + " 笔，差异 " + result.diffCount + " 笔。", result.diffCount ? "info" : "success");
      } catch (error) {
        ui.reconProgress = null;
        render();
        toast("对账失败", error.message || "请检查账单文件和后端服务", "error");
      }
      return;
    }
    const total = ui.reconFile.lineCount;
    const diff = total >= 3 ? 1 : 0;
    ui.reconPreview = { total: total, matched: Math.max(0, total - diff), diff: diff };
    ui.reconProgress = 6;
    render();
    ui.reconTimer = setInterval(function () {
      ui.reconProgress = Math.min(100, ui.reconProgress + Math.ceil(Math.random() * 13) + 5);
      if (ui.reconProgress >= 100) {
        clearInterval(ui.reconTimer); ui.reconTimer = null; ui.reconProgress = 100; render();
        setTimeout(completeReconciliation, 420);
      } else render();
    }, 170);
  }

  function completeReconciliation() {
    const file = ui.reconFile;
    const preview = ui.reconPreview;
    if (!file || !preview) return;
    const dateInput = document.getElementById("recon-date");
    const billDate = dateInput ? dateInput.value : "2026-12-25";
    const channel = ui.reconChannel || "OceanPay";
    const now = new Date();
    const batchNo = "RC" + now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0") + String(now.getHours()).padStart(2, "0") + String(now.getMinutes()).padStart(2, "0") + String(now.getSeconds()).padStart(2, "0");
    state.reconBatches.unshift({ batchNo: batchNo, channel: channel, billDate: billDate, fileName: file.name, internalCount: preview.total, channelCount: preview.total, matchedCount: preview.matched, diffCount: preview.diff, status: "COMPLETED", createdAt: now.toISOString() });
    if (preview.diff > 0) {
      const ticketNo = "DIF-" + now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0") + "-" + String(Date.now()).slice(-4);
      const time = nowLocalString();
      state.differences.unshift({ ticketNo: ticketNo, typeCode: "AMOUNT_MISMATCH", typeLabel: "金额不一致", orderNo: "—", merchantOrderNo: "—", channel: channel, internalAmountMinor: 699, channelAmountMinor: 599, diffMinor: -100, priority: "HIGH", status: "OPEN", assignee: "未分配", createdAt: now.toISOString(), updatedAt: now.toISOString(), description: "导入账单 " + file.name + " 时发现一笔交易金额与平台记录不一致，差额 100 美分，等待排查。", resolution: "", timeline: [{ title: "系统识别差异", time: time, text: "对账批次 " + batchNo + " 自动生成差异工单。" }] });
    }
    persist();
    ui.reconProgress = null; ui.reconPreview = null; ui.reconFile = null;
    render();
    toast("自动对账完成", "匹配 " + preview.matched + " 笔，发现 " + preview.diff + " 笔差异。", preview.diff ? "info" : "success");
  }

  function downloadCsv(filename, rows) {
    const content = "\ufeff" + rows.map(function (row) { return row.map(function (cell) { return '"' + String(cell == null ? "" : cell).replace(/"/g, '""') + '"'; }).join(","); }).join("\r\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  function exportOrders() {
    const rows = [["order_no", "merchant_order_no", "player_id", "product_code", "amount_minor", "currency", "status", "created_at"]];
    filteredOrders().forEach(function (o) { rows.push([o.orderNo, o.merchantOrderNo, o.playerId, o.productCode, o.amountMinor, o.currency, o.status, o.createdAt]); });
    downloadCsv("gamepay-orders.csv", rows); toast("订单导出完成", "已生成 gamepay-orders.csv", "success");
  }

  function downloadReconTemplate() {
    downloadCsv("channel-statement-template.csv", [
      ["order_no", "channel_trade_no", "amount_minor", "fee_minor", "status", "paid_at"],
      ["R202612260918AA", "OP-TX-882601", "699", "22", "SUCCESS", "2026-12-26 09:18:31"],
      ["R202612260902F7", "NP-TX-882602", "1999", "57", "SUCCESS", "2026-12-26 09:02:18"],
      ["R202612260846C3", "OP-TX-882603", "499", "16", "SUCCESS", "2026-12-26 08:46:45"],
      ["R202612260829B1", "AP-TX-882604", "999", "30", "FAILED", "2026-12-26 08:30:02"],
      ["R202612260801D6", "AP-TX-882605", "699", "21", "SUCCESS", "2026-12-26 08:02:01"],
      ["R202612252357E9", "NP-TX-882606", "1999", "57", "SUCCESS", "2026-12-25 23:57:58"]
    ]);
    toast("模板已下载", "可直接选择该 CSV 体验导入与自动对账。", "success");
  }

  async function hydrateLiveState() {
    try {
      const [orders, channels, settlements, reconBatches, differences] = await Promise.all([
        API.listOrders({}),
        API.listChannels(),
        API.listSettlements(),
        API.listReconciliations(),
        API.listTickets("ALL")
      ]);
      if (Array.isArray(channels) && channels.length) {
        state.channels = channels.map(function (c) {
          return Object.assign({}, c, {
            short: c.shortName || c.short || String(c.name || "").slice(0, 2).toUpperCase(),
            feeRate: Number(c.feeRateBps || 0) / 100,
            successRate: Number(c.successRate || 0)
          });
        });
      }
      if (Array.isArray(orders) && orders.length) {
        state.orders = orders.map(function (o) { return Object.assign({}, o, { source: "live", channel: o.channel || "待路由" }); });
      }
      if (Array.isArray(settlements) && settlements.length) {
        state.settlements = settlements.map(function (s) {
          return Object.assign({}, s, { channel: channelName(s.channel || s.channelCode), settleDate: String(s.settleDate || "").slice(0, 10) });
        });
      }
      if (Array.isArray(reconBatches) && reconBatches.length) {
        state.reconBatches = reconBatches.map(function (b) {
          return Object.assign({}, b, { channel: channelName(b.channel || b.channelCode), billDate: String(b.billDate || "").slice(0, 10) });
        });
      }
      if (Array.isArray(differences)) {
        ui.liveDifferences = differences.length > 0;
        if (differences.length) state.differences = differences;
      } else {
        ui.liveDifferences = false;
      }
      persist();
    } catch (_) {
      ui.liveDifferences = false;
    }
  }

  async function detectMode(showMessage) {
    const live = await API.checkHealth();
    ui.mode = live ? "live" : "demo";
    if (live) await hydrateLiveState();
    updateChrome();
    if (showMessage) toast(live ? "后端连接正常" : "使用演示数据", live ? "Spring Boot 与 MySQL 已就绪，创建订单会写入真实数据库。" : "未检测到后端，当前交互仅保存在浏览器本地。", live ? "success" : "info");
    render();
  }

  async function generateSettlements() {
    if (ui.mode !== "live") {
      toast("当前为演示模式", "请先启动完成版 Spring Boot 后端并点击右上角重新检测连接。", "info");
      return;
    }
    const settleDate = new Date().toISOString().slice(0, 10);
    let generated = 0;
    for (const channel of state.channels) {
      const code = channel.code || channelCode(channel.name);
      try {
        await API.generateSettlement({ channelCode: code, settleDate: settleDate });
        generated++;
      } catch (_) { /* 当天没有已支付订单的通道会返回 404，跳过 */ }
    }
    await hydrateLiveState();
    render();
    toast(generated ? "结算批次已生成" : "暂无可结算订单", generated ? "已为有已支付订单的通道生成结算批次。" : "请先完成订单支付回调，再生成结算。", generated ? "success" : "info");
  }

  async function handleDocumentClick(event) {
    const overlay = event.target.closest("[data-layer]");
    if (overlay && event.target === overlay) {
      if (overlay.getAttribute("data-layer") === "modal") closeModal(); else closeDrawer();
      return;
    }
    const actionNode = event.target.closest("[data-action]");
    if (!actionNode) return;
    const action = actionNode.getAttribute("data-action");
    const id = actionNode.getAttribute("data-id");
    if (action === "open-create-order") openCreateOrderModal();
    else if (action === "close-modal") closeModal();
    else if (action === "close-drawer") closeDrawer();
    else if (action === "view-order") openOrderDrawer(id);
    else if (action === "view-diff") openDiffDrawer(id);
    else if (action === "view-settlement") openSettlementDrawer(id);
    else if (action === "view-recon") openReconDrawer(id);
    else if (action === "diff-start") startDiffTicket(id);
    else if (action === "diff-resolve") openResolveModal(id);
    else if (action === "diff-close") closeDiffTicket(id);
    else if (action === "diff-tab") { ui.diffStatus = actionNode.getAttribute("data-status"); render(); }
    else if (action === "go-orders") navigate("orders");
    else if (action === "go-differences") navigate("differences");
    else if (action === "download-orders" || action === "export-orders") exportOrders();
    else if (action === "download-recon-template") downloadReconTemplate();
    else if (action === "export-settlements") { downloadCsv("gamepay-settlements.csv", [["batch_no", "channel", "settle_date", "trade_count", "gross_minor", "fee_minor", "net_minor", "status"]].concat(state.settlements.map(function (s) { return [s.batchNo, s.channel, s.settleDate, s.tradeCount, s.grossMinor, s.feeMinor, s.netMinor, s.status]; }))); toast("结算单已导出", "已生成 gamepay-settlements.csv", "success"); }
    else if (action === "generate-settlement") generateSettlements();
    else if (action === "refresh-channels") { toast("通道状态已刷新", "三个通道状态已重新检测（演示）。", "success"); }
    else if (action === "pick-recon-file") selectReconFile();
    else if (action === "clear-recon-file") { ui.reconFile = null; render(); }
    else if (action === "start-recon") startReconciliation();
    else if (action === "reset-demo") resetDemo();
    else if (action === "notifications") navigate("differences");
    else if (action === "open-sidebar") openSidebar();
    else if (action === "close-sidebar") closeSidebar();
  }

  function handleInput(event) {
    const target = event.target;
    const filter = target.getAttribute("data-filter");
    if (filter === "order-search") {
      ui.orderSearch = target.value;
      const pos = target.selectionStart;
      render();
      const next = document.getElementById("order-search-input"); if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    } else if (filter === "diff-search") {
      ui.diffSearch = target.value;
      const pos = target.selectionStart;
      render();
      const next = document.getElementById("diff-search-input"); if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    }
  }

  function handleChange(event) {
    const target = event.target;
    if (target.id === "recon-file-input") { handleReconFile(target.files && target.files[0]); return; }
    const filter = target.getAttribute("data-filter");
    if (filter === "order-status") { ui.orderStatus = target.value; render(); }
    else if (filter === "recon-channel") { ui.reconChannel = target.value; }
    else if (target.id === "create-product-code") {
      const prices = { "USD_4.99_PACK": "4.99", "USD_6.99_PACK": "6.99", "USD_9.99_PACK": "9.99", "USD_19.99_PACK": "19.99" };
      const amount = document.getElementById("create-amount"); if (amount && prices[target.value]) amount.value = prices[target.value];
    }
  }

  async function handleSubmit(event) {
    if (event.target.id === "new-order-form") { event.preventDefault(); await submitNewOrder(event.target); }
    else if (event.target.id === "resolve-diff-form") { event.preventDefault(); resolveDiffTicket(event.target); }
  }

  function handleKeydown(event) {
    if (event.key === "Escape") { closeModal(); closeDrawer(); closeSidebar(); }
    if (event.target.id === "global-search-input" && event.key === "Enter") {
      const keyword = event.target.value.trim();
      if (!keyword) return;
      ui.orderSearch = keyword; ui.orderStatus = "ALL"; navigate("orders");
    }
  }

  function openSidebar() { els.sidebar.classList.add("open"); els.scrim.classList.add("open"); }
  function closeSidebar() { els.sidebar.classList.remove("open"); els.scrim.classList.remove("open"); }

  function resetDemo() {
    if (ui.reconTimer) { clearInterval(ui.reconTimer); ui.reconTimer = null; }
    state = seedState(); ui.orderSearch = ""; ui.orderStatus = "ALL"; ui.diffStatus = "ALL"; ui.diffSearch = ""; ui.reconFile = null; ui.reconProgress = null;
    persist(); closeModal(); closeDrawer(); render(); toast("演示数据已重置", "订单、通道、结算、对账和差异工单已恢复初始状态。", "success");
  }

  function bindDragDrop() {
    document.addEventListener("dragover", function (event) {
      const zone = event.target.closest && event.target.closest("#recon-drop-zone");
      if (zone) { event.preventDefault(); zone.classList.add("dragging"); }
    });
    document.addEventListener("dragleave", function (event) {
      const zone = event.target.closest && event.target.closest("#recon-drop-zone");
      if (zone) zone.classList.remove("dragging");
    });
    document.addEventListener("drop", function (event) {
      const zone = event.target.closest && event.target.closest("#recon-drop-zone");
      if (zone) { event.preventDefault(); zone.classList.remove("dragging"); const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]; if (file) handleReconFile(file); }
    });
  }

  async function init() {
    els = {
      page: document.getElementById("page-content"), pageTitle: document.getElementById("page-title"), pageKicker: document.getElementById("page-kicker"),
      navOrderCount: document.getElementById("nav-order-count"), navDiffCount: document.getElementById("nav-diff-count"), bellBadge: document.getElementById("bell-badge"),
      modeChip: document.getElementById("mode-chip"), modeLabel: document.getElementById("mode-label"), toastRoot: document.getElementById("toast-root"),
      modalRoot: document.getElementById("modal-root"), drawerRoot: document.getElementById("drawer-root"), sidebar: document.getElementById("sidebar"), scrim: document.getElementById("sidebar-scrim")
    };
    hydrateIcons(document);
    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("input", handleInput);
    document.addEventListener("change", handleChange);
    document.addEventListener("submit", handleSubmit);
    document.addEventListener("keydown", handleKeydown);
    document.getElementById("menu-btn").addEventListener("click", openSidebar);
    document.getElementById("sidebar-scrim").addEventListener("click", closeSidebar);
    document.getElementById("reset-demo-btn").addEventListener("click", resetDemo);
    document.getElementById("notification-btn").addEventListener("click", function () { navigate("differences"); });
    els.modeChip.addEventListener("click", function () { detectMode(true); });
    document.querySelectorAll(".nav-item").forEach(function (link) { link.addEventListener("click", closeSidebar); });
    bindDragDrop();
    window.addEventListener("hashchange", render);
    render();
    await detectMode(false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
