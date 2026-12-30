# GamePay Recon

海外游戏聚合支付与对账平台（应届生实战项目）。项目使用模拟支付通道和模拟账单，面向学习与演示，不处理真实资金。

模拟业务流程：充值下单 → 发起支付 → 接收成功/失败回调 → 复式记账 → 清分结算 → 导入通道账单对账 → 生成并处理差异工单。

## 技术栈

- Java 21 语言级别，OpenJDK 24.0.1 运行
- Spring Boot 3.5.16
- MyBatis 3.0.5 + Spring JdbcTemplate
- MySQL 8.4.9，独立数据库 `gamepay_recon_full`
- Flyway V1、V2 数据库迁移
- 原生 HTML、CSS、JavaScript 单页管理后台

## 已完成后端能力

- 充值订单：创建、查询、列表、参数校验、重复提交幂等返回、五态状态机。
- 支付：发起模拟支付、通道校验、成功/失败回调、重复回调幂等、金额校验。
- 账本：支付成功时同一事务记录复式分录，借记 `CHANNEL_RECEIVABLE`、贷记 `GAME_REVENUE`。
- 清分结算：按通道和日期汇总已支付订单，计算手续费与净结算额，生成批次和明细。
- 对账：上传通道 CSV，保存原始行，按订单号匹配并识别金额、状态、手续费、平台单边和通道单边差异。
- 差异工单：自动生成工单与时间线，支持开始处理、填写结论、标记解决和关闭。
- 统一校验错误：HTTP 400 + `VALIDATION_ERROR` + 全部字段错误。
- 通道配置和业务总览统计接口。

## 已完成前端页面

- 业务总览、充值订单、支付通道、清分结算、对账中心、差异工单。
- 后端在线时调用真实 API；通道、订单列表非空时自动替换为数据库数据。
- 对账上传、差异工单处理、生成结算等写操作均已接通真实后端。
- 后端暂无业务数据时保留可交互演示数据，便于直接展示页面。

## 主要接口

```text
POST   /api/recharge-orders
GET    /api/recharge-orders
GET    /api/recharge-orders/{orderNo}
POST   /api/payments
POST   /api/payments/callback/{channelCode}
GET    /api/ledger?orderNo=
POST   /api/settlements/generate
GET    /api/settlements
POST   /api/reconciliations/import
GET    /api/reconciliations
GET    /api/difference-tickets
PATCH  /api/difference-tickets/{ticketNo}
GET    /api/channels
GET    /api/dashboard/summary
```

## 运行

```powershell
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

打开 <http://localhost:8080/>。项目默认使用 `gamepay_recon_full` 数据库。

## 验证结果

- 全部 25 条自动化测试通过。
- `PlatformFlowTests` 覆盖：下单 → 支付 → 成功回调 → 重复回调幂等 → 复式记账 → 生成结算 → 导入差异账单 → 工单处理 → 参数校验错误。
- 前端 JavaScript 语法检查通过，Spring Boot 首页、静态资源、通道与统计接口均返回 HTTP 200。
