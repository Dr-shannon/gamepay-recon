(function () {
  "use strict";

  const orders = [
    { orderNo: "R202612260918AA", merchantOrderNo: "GAME-261226-0018", playerId: "PLY-882130", productCode: "USD_6.99_PACK", amountMinor: 699, currency: "USD", status: "PAID", channel: "OceanPay", createdAt: "2026-12-26T09:18:22+08:00", updatedAt: "2026-12-26T09:18:31+08:00" },
    { orderNo: "R202612260902F7", merchantOrderNo: "GAME-261226-0017", playerId: "PLY-104921", productCode: "USD_19.99_PACK", amountMinor: 1999, currency: "USD", status: "PAID", channel: "NovaPay", createdAt: "2026-12-26T09:02:08+08:00", updatedAt: "2026-12-26T09:02:18+08:00" },
    { orderNo: "R202612260846C3", merchantOrderNo: "GAME-261226-0016", playerId: "PLY-735500", productCode: "USD_4.99_PACK", amountMinor: 499, currency: "USD", status: "PAYING", channel: "OceanPay", createdAt: "2026-12-26T08:46:41+08:00", updatedAt: "2026-12-26T08:46:45+08:00" },
    { orderNo: "R202612260829B1", merchantOrderNo: "GAME-261226-0015", playerId: "PLY-221084", productCode: "USD_9.99_PACK", amountMinor: 999, currency: "USD", status: "FAILED", channel: "AtlasPay", createdAt: "2026-12-26T08:29:13+08:00", updatedAt: "2026-12-26T08:30:02+08:00" },
    { orderNo: "R202612260801D6", merchantOrderNo: "GAME-261226-0014", playerId: "PLY-619203", productCode: "USD_6.99_PACK", amountMinor: 699, currency: "USD", status: "PAID", channel: "AtlasPay", createdAt: "2026-12-26T08:01:52+08:00", updatedAt: "2026-12-26T08:02:01+08:00" },
    { orderNo: "R202612252357E9", merchantOrderNo: "GAME-261225-0121", playerId: "PLY-901772", productCode: "USD_19.99_PACK", amountMinor: 1999, currency: "USD", status: "PAID", channel: "NovaPay", createdAt: "2026-12-25T23:57:45+08:00", updatedAt: "2026-12-25T23:57:58+08:00" },
    { orderNo: "R202612252310A4", merchantOrderNo: "GAME-261225-0120", playerId: "PLY-314520", productCode: "USD_4.99_PACK", amountMinor: 499, currency: "USD", status: "CLOSED", channel: "—", createdAt: "2026-12-25T23:10:03+08:00", updatedAt: "2026-12-25T23:25:19+08:00" },
    { orderNo: "R202612252242F2", merchantOrderNo: "GAME-261225-0119", playerId: "PLY-550813", productCode: "USD_9.99_PACK", amountMinor: 999, currency: "USD", status: "PAID", channel: "OceanPay", createdAt: "2026-12-25T22:42:17+08:00", updatedAt: "2026-12-25T22:42:26+08:00" },
    { orderNo: "R202612252158C8", merchantOrderNo: "GAME-261225-0118", playerId: "PLY-488106", productCode: "USD_6.99_PACK", amountMinor: 699, currency: "USD", status: "PAID", channel: "AtlasPay", createdAt: "2026-12-25T21:58:30+08:00", updatedAt: "2026-12-25T21:58:41+08:00" },
    { orderNo: "R202612252117B7", merchantOrderNo: "GAME-261225-0117", playerId: "PLY-770342", productCode: "USD_4.99_PACK", amountMinor: 499, currency: "USD", status: "FAILED", channel: "NovaPay", createdAt: "2026-12-25T21:17:46+08:00", updatedAt: "2026-12-25T21:18:08+08:00" },
    { orderNo: "R202612252004D3", merchantOrderNo: "GAME-261225-0116", playerId: "PLY-183650", productCode: "USD_19.99_PACK", amountMinor: 1999, currency: "USD", status: "PAID", channel: "OceanPay", createdAt: "2026-12-25T20:04:11+08:00", updatedAt: "2026-12-25T20:04:24+08:00" },
    { orderNo: "R202612251948E5", merchantOrderNo: "GAME-261225-0115", playerId: "PLY-903387", productCode: "USD_9.99_PACK", amountMinor: 999, currency: "USD", status: "PAID", channel: "OceanPay", createdAt: "2026-12-25T19:48:29+08:00", updatedAt: "2026-12-25T19:48:38+08:00" },
    { orderNo: "R202612251922A9", merchantOrderNo: "GAME-261225-0114", playerId: "PLY-266451", productCode: "USD_6.99_PACK", amountMinor: 699, currency: "USD", status: "CREATED", channel: "—", createdAt: "2026-12-25T19:22:01+08:00", updatedAt: "2026-12-25T19:22:01+08:00" },
    { orderNo: "R202612251855F8", merchantOrderNo: "GAME-261225-0113", playerId: "PLY-671208", productCode: "USD_19.99_PACK", amountMinor: 1999, currency: "USD", status: "PAID", channel: "NovaPay", createdAt: "2026-12-25T18:55:37+08:00", updatedAt: "2026-12-25T18:55:51+08:00" }
  ];

  const channels = [
    { code: "oceanpay", name: "OceanPay", short: "OP", region: "东南亚 · 新加坡", status: "HEALTHY", successRate: 98.62, feeRate: 3.20, latencyMs: 186, settleCycle: "T+1", color: "#2368e8", openedAt: "2026-11-18" },
    { code: "novapay", name: "NovaPay", short: "NP", region: "欧洲 · 法兰克福", status: "HEALTHY", successRate: 97.41, feeRate: 2.85, latencyMs: 224, settleCycle: "T+2", color: "#7357d9", openedAt: "2026-11-26" },
    { code: "atlaspay", name: "AtlasPay", short: "AP", region: "北美 · 弗吉尼亚", status: "DEGRADED", successRate: 94.88, feeRate: 3.05, latencyMs: 512, settleCycle: "T+1", color: "#0e9f8e", openedAt: "2026-12-03" }
  ];

  const settlements = [
    { batchNo: "ST20261226001", channel: "OceanPay", settleDate: "2026-12-26", tradeCount: 386, grossMinor: 342860, feeMinor: 10972, netMinor: 331888, status: "SETTLED" },
    { batchNo: "ST20261226002", channel: "NovaPay", settleDate: "2026-12-26", tradeCount: 214, grossMinor: 218640, feeMinor: 6231, netMinor: 212409, status: "SETTLED" },
    { batchNo: "ST20261226003", channel: "AtlasPay", settleDate: "2026-12-26", tradeCount: 173, grossMinor: 151920, feeMinor: 4634, netMinor: 147286, status: "PROCESSING" },
    { batchNo: "ST20261225004", channel: "OceanPay", settleDate: "2026-12-25", tradeCount: 421, grossMinor: 378410, feeMinor: 12109, netMinor: 366301, status: "SETTLED" },
    { batchNo: "ST20261225005", channel: "NovaPay", settleDate: "2026-12-25", tradeCount: 238, grossMinor: 226730, feeMinor: 6462, netMinor: 220268, status: "SETTLED" },
    { batchNo: "ST20261225006", channel: "AtlasPay", settleDate: "2026-12-25", tradeCount: 142, grossMinor: 128960, feeMinor: 3933, netMinor: 125027, status: "PENDING" }
  ];

  const reconBatches = [
    { batchNo: "RC20261226001", channel: "OceanPay", billDate: "2026-12-25", fileName: "oceanpay_20261225.csv", internalCount: 421, channelCount: 423, matchedCount: 419, diffCount: 4, status: "COMPLETED", createdAt: "2026-12-26T08:10:21+08:00" },
    { batchNo: "RC20261226002", channel: "NovaPay", billDate: "2026-12-25", fileName: "novapay_20261225.csv", internalCount: 238, channelCount: 237, matchedCount: 236, diffCount: 2, status: "COMPLETED", createdAt: "2026-12-26T08:22:45+08:00" },
    { batchNo: "RC20261225003", channel: "AtlasPay", billDate: "2026-12-24", fileName: "atlaspay_20261224.csv", internalCount: 156, channelCount: 156, matchedCount: 154, diffCount: 2, status: "COMPLETED", createdAt: "2026-12-25T08:05:17+08:00" },
    { batchNo: "RC20261224004", channel: "OceanPay", billDate: "2026-12-23", fileName: "oceanpay_20261223.csv", internalCount: 398, channelCount: 398, matchedCount: 398, diffCount: 0, status: "COMPLETED", createdAt: "2026-12-24T08:08:02+08:00" }
  ];

  const differences = [
    {
      ticketNo: "DIF-20261226-0004", typeCode: "FEE_MISMATCH", typeLabel: "手续费不一致", orderNo: "R202612252242F2", merchantOrderNo: "GAME-261225-0119", channel: "OceanPay", internalAmountMinor: 999, channelAmountMinor: 999, diffMinor: -12, priority: "MEDIUM", status: "OPEN", assignee: "未分配", createdAt: "2026-12-26T08:10:23+08:00", updatedAt: "2026-12-26T08:10:23+08:00", description: "通道账单手续费为 44 美分，平台按 3.20% 计算为 32 美分，相差 12 美分。", resolution: "",
      timeline: [ { title: "系统识别差异", time: "2026-12-26 08:10:23", text: "对账批次 RC20261226001 自动生成工单。" } ]
    },
    {
      ticketNo: "DIF-20261226-0003", typeCode: "AMOUNT_MISMATCH", typeLabel: "金额不一致", orderNo: "R202612251948E5", merchantOrderNo: "GAME-261225-0115", channel: "OceanPay", internalAmountMinor: 999, channelAmountMinor: 899, diffMinor: -100, priority: "HIGH", status: "PROCESSING", assignee: "支付研发", createdAt: "2026-12-26T08:10:22+08:00", updatedAt: "2026-12-26T09:05:11+08:00", description: "平台订单金额 999 美分，通道账单金额 899 美分，差额 100 美分，疑似通道优惠未回传。", resolution: "",
      timeline: [ { title: "系统识别差异", time: "2026-12-26 08:10:22", text: "订单金额与通道账单不一致。" }, { title: "开始处理", time: "2026-12-26 09:05:11", text: "支付研发已领取工单，正在向 OceanPay 核实优惠明细。" } ]
    },
    {
      ticketNo: "DIF-20261226-0002", typeCode: "STATUS_MISMATCH", typeLabel: "状态不一致", orderNo: "R202612252117B7", merchantOrderNo: "GAME-261225-0117", channel: "NovaPay", internalAmountMinor: 499, channelAmountMinor: 499, diffMinor: 0, priority: "HIGH", status: "OPEN", assignee: "未分配", createdAt: "2026-12-26T08:22:46+08:00", updatedAt: "2026-12-26T08:22:46+08:00", description: "平台记录为 FAILED，通道账单显示支付成功，需要核实是否发生漏回调。", resolution: "",
      timeline: [ { title: "系统识别差异", time: "2026-12-26 08:22:46", text: "NovaPay 账单状态 SUCCESS，内部订单状态 FAILED。" } ]
    },
    {
      ticketNo: "DIF-20261226-0001", typeCode: "CHANNEL_ONLY", typeLabel: "通道有平台无", orderNo: "—", merchantOrderNo: "—", channel: "NovaPay", internalAmountMinor: 0, channelAmountMinor: 1999, diffMinor: 1999, priority: "HIGH", status: "OPEN", assignee: "未分配", createdAt: "2026-12-26T08:22:46+08:00", updatedAt: "2026-12-26T08:22:46+08:00", description: "通道账单包含交易 NV-TX-99182，金额 1999 美分，平台没有匹配到对应订单。", resolution: "",
      timeline: [ { title: "系统识别差异", time: "2026-12-26 08:22:46", text: "通道多出一笔成功交易，按平台归集口径识别为长款风险。" } ]
    },
    {
      ticketNo: "DIF-2026122500006", typeCode: "PLATFORM_ONLY", typeLabel: "平台有通道无", orderNo: "R202612242301C6", merchantOrderNo: "GAME-261224-0088", channel: "AtlasPay", internalAmountMinor: 699, channelAmountMinor: 0, diffMinor: 699, priority: "HIGH", status: "RESOLVED", assignee: "支付研发", createdAt: "2026-12-25T08:05:19+08:00", updatedAt: "2026-12-26T09:20:30+08:00", description: "平台订单已支付，但当日通道账单没有记录。", resolution: "通道延迟出账，次日补录后已重新匹配成功。",
      timeline: [ { title: "系统识别差异", time: "2026-12-25 08:05:19", text: "AtlasPay 账单中未找到对应订单。" }, { title: "开始处理", time: "2026-12-25 09:18:02", text: "已联系通道确认是否延迟出账。" }, { title: "标记已解决", time: "2026-12-26 09:20:30", text: "次日账单补录，金额与平台一致，等待归档。" } ]
    },
    {
      ticketNo: "DIF-2026122500005", typeCode: "DUPLICATE_CHANNEL_ROW", typeLabel: "通道重复记录", orderNo: "R202612252004D3", merchantOrderNo: "GAME-261225-0116", channel: "AtlasPay", internalAmountMinor: 1999, channelAmountMinor: 3998, diffMinor: 1999, priority: "MEDIUM", status: "CLOSED", assignee: "对账专员", createdAt: "2026-12-25T08:05:18+08:00", updatedAt: "2026-12-25T11:40:12+08:00", description: "同一通道交易号在账单文件中出现两次，疑似重复出账。", resolution: "已确认第二行为通道账单重复导出，不涉及真实重复扣款，工单关闭。",
      timeline: [ { title: "系统识别差异", time: "2026-12-25 08:05:18", text: "通道交易号重复出现，账单合计金额翻倍。" }, { title: "开始处理", time: "2026-12-25 09:02:11", text: "向 AtlasPay 提交账单复核请求。" }, { title: "标记已解决", time: "2026-12-25 11:18:40", text: "通道确认重复导出，无需调账。" }, { title: "关闭工单", time: "2026-12-25 11:40:12", text: "排查记录已归档，工单关闭。" } ]
    }
  ];

  window.GAMEPAY_MOCK = {
    version: 1,
    generatedAt: "2026-12-26T09:30:00+08:00",
    orders,
    channels,
    settlements,
    reconBatches,
    differences
  };
})();
