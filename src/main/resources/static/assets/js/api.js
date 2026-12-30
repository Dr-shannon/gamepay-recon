(function () {
  "use strict";

  const ORDER_BASE = "/api/recharge-orders";

  class ApiError extends Error {
    constructor(message, status, payload) {
      super(message);
      this.name = "ApiError";
      this.status = status || 0;
      this.payload = payload || null;
    }
  }

  async function readPayload(response) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      try {
        return await response.json();
      } catch (_) {
        return null;
      }
    }
    const text = await response.text();
    return text ? { message: text } : null;
  }

  function messageFrom(payload, fallback) {
    if (!payload) return fallback;
    if (typeof payload === "string") return payload;
    return payload.message || payload.detail || payload.error || fallback;
  }

  async function request(path, options) {
    const config = Object.assign({}, options || {});
    const headers = new Headers(config.headers || {});
    headers.set("Accept", "application/json");
    if (config.body && !(config.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    config.headers = headers;

    let response;
    try {
      response = await fetch(path, config);
    } catch (_) {
      throw new ApiError("无法连接后端服务，请确认 Spring Boot 正在运行", 0);
    }

    const payload = await readPayload(response);
    if (!response.ok) {
      throw new ApiError(
        messageFrom(payload, "请求失败，HTTP " + response.status),
        response.status,
        payload
      );
    }
    return payload;
  }

  async function checkHealth() {
    try {
      const response = await fetch("/actuator/health", { cache: "no-store" });
      if (!response.ok) return false;
      const payload = await response.json();
      return payload && payload.status === "UP";
    } catch (_) {
      return false;
    }
  }

  window.GamePayApi = {
    ApiError,
    checkHealth,

    createOrder(payload) {
      return request(ORDER_BASE, {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    getOrder(orderNo) {
      return request(ORDER_BASE + "/" + encodeURIComponent(orderNo), {
        method: "GET"
      });
    },

    listOrders(query) {
      const params = new URLSearchParams();
      if (query && query.keyword) params.set("keyword", query.keyword);
      if (query && query.status && query.status !== "ALL") params.set("status", query.status);
      const suffix = params.toString() ? "?" + params.toString() : "";
      return request(ORDER_BASE + suffix, { method: "GET" });
    },

    listChannels() {
      return request("/api/channels", { method: "GET" });
    },

    dashboard() {
      return request("/api/dashboard/summary", { method: "GET" });
    },

    startPayment(payload) {
      return request("/api/payments", { method: "POST", body: JSON.stringify(payload) });
    },

    paymentCallback(channelCode, payload) {
      return request("/api/payments/callback/" + encodeURIComponent(channelCode), {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    listLedger(orderNo) {
      const suffix = orderNo ? "?orderNo=" + encodeURIComponent(orderNo) : "";
      return request("/api/ledger" + suffix, { method: "GET" });
    },

    generateSettlement(payload) {
      return request("/api/settlements/generate", { method: "POST", body: JSON.stringify(payload) });
    },

    listSettlements() {
      return request("/api/settlements", { method: "GET" });
    },

    importReconciliation(file, channelCode, billDate) {
      const form = new FormData();
      form.append("file", file);
      form.append("channelCode", channelCode);
      if (billDate) form.append("billDate", billDate);
      return request("/api/reconciliations/import", { method: "POST", body: form });
    },

    listReconciliations() {
      return request("/api/reconciliations", { method: "GET" });
    },

    listTickets(status) {
      const suffix = status && status !== "ALL" ? "?status=" + encodeURIComponent(status) : "";
      return request("/api/difference-tickets" + suffix, { method: "GET" });
    },

    updateTicket(ticketNo, payload) {
      return request("/api/difference-tickets/" + encodeURIComponent(ticketNo), {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
    },

  };
})();
