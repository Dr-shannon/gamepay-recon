package com.gamepay.recon.platform;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.gamepay.recon.platform.PlatformDtos.GenerateSettlementRequest;
import com.gamepay.recon.platform.PlatformDtos.PaymentCallbackRequest;
import com.gamepay.recon.platform.PlatformDtos.StartPaymentRequest;
import com.gamepay.recon.platform.PlatformDtos.UpdateTicketRequest;

@Service
public class PlatformService {

    private static final ZoneOffset UTC = ZoneOffset.UTC;

    private final JdbcTemplate jdbc;

    public PlatformService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> channels() {
        return jdbc.queryForList("""
                SELECT code, name, short_name AS shortName, region, status,
                       success_rate AS successRate, fee_rate_bps AS feeRateBps,
                       latency_ms AS latencyMs, settle_cycle AS settleCycle,
                       color, opened_at AS openedAt
                FROM channel_config ORDER BY FIELD(code, 'oceanpay', 'novapay', 'atlaspay')
                """);
    }

    public Map<String, Object> dashboardSummary() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("orderCount", queryLong("SELECT COUNT(*) FROM recharge_order"));
        result.put("paidOrderCount", queryLong("SELECT COUNT(*) FROM recharge_order WHERE status = 'PAID'"));
        result.put("failedOrderCount", queryLong("SELECT COUNT(*) FROM recharge_order WHERE status = 'FAILED'"));
        result.put("paidAmountMinor", queryLong("SELECT COALESCE(SUM(amount_minor), 0) FROM recharge_order WHERE status = 'PAID'"));
        result.put("pendingDifferenceCount", queryLong("SELECT COUNT(*) FROM difference_ticket WHERE status IN ('OPEN','PROCESSING')"));
        result.put("channels", channels());
        result.put("recentOrders", jdbc.queryForList("""
                SELECT order_no AS orderNo, merchant_order_no AS merchantOrderNo,
                       player_id AS playerId, product_code AS productCode,
                       amount_minor AS amountMinor, currency, status,
                       channel_code AS channel, created_at AS createdAt,
                       updated_at AS updatedAt
                FROM recharge_order ORDER BY created_at DESC LIMIT 8
                """));
        return result;
    }

    public List<Map<String, Object>> orders(String keyword, String status) {
        StringBuilder sql = new StringBuilder("""
                SELECT order_no AS orderNo, merchant_order_no AS merchantOrderNo,
                       player_id AS playerId, product_code AS productCode,
                       amount_minor AS amountMinor, currency, status,
                       COALESCE(channel_code, '待路由') AS channel,
                       created_at AS createdAt, updated_at AS updatedAt
                FROM recharge_order WHERE 1 = 1
                """);
        List<Object> args = new ArrayList<>();
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            sql.append(" AND status = ?");
            args.add(status);
        }
        if (keyword != null && !keyword.isBlank()) {
            sql.append(" AND (order_no LIKE ? OR merchant_order_no LIKE ? OR player_id LIKE ? OR product_code LIKE ?)");
            String like = "%" + keyword.trim() + "%";
            args.add(like);
            args.add(like);
            args.add(like);
            args.add(like);
        }
        sql.append(" ORDER BY created_at DESC");
        return jdbc.queryForList(sql.toString(), args.toArray());
    }

    @Transactional
    public Map<String, Object> startPayment(StartPaymentRequest request) {
        Map<String, Object> order = findOrder(request.orderNo());
        requireChannel(request.channelCode());

        List<Map<String, Object>> existing = jdbc.queryForList("""
                SELECT payment_no AS paymentNo, order_no AS orderNo, channel_code AS channelCode,
                       amount_minor AS amountMinor, currency, status, created_at AS createdAt
                FROM payment_transaction WHERE order_no = ?
                ORDER BY id DESC LIMIT 1
                """, request.orderNo());
        if (!existing.isEmpty()) {
            return existing.get(0);
        }

        String orderStatus = String.valueOf(order.get("status"));
        if (!"CREATED".equals(orderStatus)) {
            throw conflict("only CREATED order can start payment, current status=" + orderStatus);
        }

        LocalDateTime now = utcNow();
        String paymentNo = "P" + compactUuid();
        int updated = jdbc.update("""
                UPDATE recharge_order
                SET status = 'PAYING', channel_code = ?, updated_at = ?
                WHERE order_no = ? AND status = 'CREATED'
                """, request.channelCode(), now, request.orderNo());
        if (updated != 1) {
            throw conflict("order status changed concurrently");
        }

        jdbc.update("""
                INSERT INTO payment_transaction
                    (payment_no, order_no, channel_code, amount_minor, currency, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, 'PENDING', ?, ?)
                """, paymentNo, request.orderNo(), request.channelCode(),
                ((Number) order.get("amount_minor")).longValue(), order.get("currency"), now, now);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("paymentNo", paymentNo);
        response.put("orderNo", request.orderNo());
        response.put("channelCode", request.channelCode());
        response.put("amountMinor", ((Number) order.get("amount_minor")).longValue());
        response.put("currency", order.get("currency"));
        response.put("status", "PENDING");
        response.put("createdAt", now.toInstant(UTC));
        return response;
    }

    @Transactional
    public Map<String, Object> handleCallback(String channelCode, PaymentCallbackRequest request) {
        requireChannel(channelCode);
        Map<String, Object> payment = jdbc.queryForMap("""
                SELECT payment_no, order_no, channel_code, amount_minor, fee_minor,
                       CAST(currency AS CHAR) AS currency, status
                FROM payment_transaction WHERE payment_no = ? FOR UPDATE
                """, request.paymentNo());

        if (!channelCode.equals(payment.get("channel_code"))) {
            throw conflict("callback channel does not match payment channel");
        }
        if ("SUCCESS".equals(payment.get("status"))) {
            return paymentResult(request.paymentNo(), "SUCCESS", true);
        }
        long paymentAmount = ((Number) payment.get("amount_minor")).longValue();
        if (paymentAmount != request.amountMinor()) {
            throw conflict("callback amount does not match payment amount");
        }

        LocalDateTime now = utcNow();
        String orderNo = String.valueOf(payment.get("order_no"));
        long feeMinor = request.feeMinor() == null ? 0L : request.feeMinor();

        if (!request.success()) {
            jdbc.update("""
                    UPDATE payment_transaction
                    SET status = 'FAILED', channel_trade_no = ?, updated_at = ?
                    WHERE payment_no = ? AND status = 'PENDING'
                    """, request.channelTradeNo(), now, request.paymentNo());
            jdbc.update("""
                    UPDATE recharge_order SET status = 'FAILED', updated_at = ?
                    WHERE order_no = ? AND status = 'PAYING'
                    """, now, orderNo);
            return paymentResult(request.paymentNo(), "FAILED", false);
        }

        jdbc.update("""
                UPDATE payment_transaction
                SET status = 'SUCCESS', channel_trade_no = ?, fee_minor = ?, updated_at = ?
                WHERE payment_no = ? AND status = 'PENDING'
                """, request.channelTradeNo(), feeMinor, now, request.paymentNo());
        int updatedOrder = jdbc.update("""
                UPDATE recharge_order
                SET status = 'PAID', fee_minor = ?, paid_at = ?, updated_at = ?
                WHERE order_no = ? AND status = 'PAYING'
                """, feeMinor, now, now, orderNo);
        if (updatedOrder != 1) {
            throw conflict("order is not in PAYING status");
        }

        String journalNo = "J" + request.paymentNo();
        insertLedger(journalNo, orderNo, request.paymentNo(), "CHANNEL_RECEIVABLE", "DEBIT", paymentAmount, String.valueOf(payment.get("currency")), now);
        insertLedger(journalNo, orderNo, request.paymentNo(), "GAME_REVENUE", "CREDIT", paymentAmount, String.valueOf(payment.get("currency")), now);
        return paymentResult(request.paymentNo(), "SUCCESS", false);
    }

    public List<Map<String, Object>> ledger(String orderNo) {
        String sql = """
                SELECT journal_no AS journalNo, order_no AS orderNo, payment_no AS paymentNo,
                       account_code AS accountCode, direction, amount_minor AS amountMinor,
                       currency, created_at AS createdAt
                FROM ledger_entry
                """ + (orderNo == null || orderNo.isBlank() ? " ORDER BY id DESC" : " WHERE order_no = ? ORDER BY id");
        return orderNo == null || orderNo.isBlank() ? jdbc.queryForList(sql) : jdbc.queryForList(sql, orderNo);
    }

    @Transactional
    public Map<String, Object> generateSettlement(GenerateSettlementRequest request) {
        Map<String, Object> channel = requireChannel(request.channelCode());
        LocalDate settleDate = request.settleDate() == null ? LocalDate.now(UTC) : request.settleDate();
        List<Map<String, Object>> exists = jdbc.queryForList("""
                SELECT batch_no AS batchNo FROM settlement_batch WHERE channel_code = ? AND settle_date = ?
                """, request.channelCode(), settleDate);
        if (!exists.isEmpty()) {
            return settlementByBatch(String.valueOf(exists.get(0).get("batchNo")));
        }

        List<Map<String, Object>> orders = jdbc.queryForList("""
                SELECT o.order_no, o.amount_minor, o.fee_minor, p.payment_no
                FROM recharge_order o
                JOIN payment_transaction p ON p.order_no = o.order_no AND p.status = 'SUCCESS'
                WHERE o.status = 'PAID' AND o.channel_code = ?
                  AND DATE(COALESCE(o.paid_at, o.updated_at)) = ?
                ORDER BY o.id
                """, request.channelCode(), settleDate);
        if (orders.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "no paid orders for settlement on " + settleDate);
        }

        long gross = 0;
        long fees = 0;
        for (Map<String, Object> order : orders) {
            gross += ((Number) order.get("amount_minor")).longValue();
            fees += ((Number) order.get("fee_minor")).longValue();
        }
        long net = gross - fees;
        String batchNo = "ST" + settleDate.toString().replace("-", "") + request.channelCode().substring(0, 2).toUpperCase();
        LocalDateTime now = utcNow();
        jdbc.update("""
                INSERT INTO settlement_batch
                    (batch_no, channel_code, settle_date, trade_count, gross_minor, fee_minor, net_minor, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'SETTLED', ?)
                """, batchNo, request.channelCode(), settleDate, orders.size(), gross, fees, net, now);
        for (Map<String, Object> order : orders) {
            long amount = ((Number) order.get("amount_minor")).longValue();
            long fee = ((Number) order.get("fee_minor")).longValue();
            jdbc.update("""
                    INSERT INTO settlement_item (batch_no, order_no, payment_no, gross_minor, fee_minor, net_minor)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """, batchNo, order.get("order_no"), order.get("payment_no"), amount, fee, amount - fee);
        }
        return settlementByBatch(batchNo);
    }

    public List<Map<String, Object>> settlements() {
        return jdbc.queryForList("""
                SELECT batch_no AS batchNo, channel_code AS channel, settle_date AS settleDate,
                       trade_count AS tradeCount, gross_minor AS grossMinor, fee_minor AS feeMinor,
                       net_minor AS netMinor, status, created_at AS createdAt
                FROM settlement_batch ORDER BY id DESC
                """);
    }

    private Map<String, Object> settlementByBatch(String batchNo) {
        Map<String, Object> batch = jdbc.queryForMap("""
                SELECT batch_no AS batchNo, channel_code AS channel, settle_date AS settleDate,
                       trade_count AS tradeCount, gross_minor AS grossMinor, fee_minor AS feeMinor,
                       net_minor AS netMinor, status, created_at AS createdAt
                FROM settlement_batch WHERE batch_no = ?
                """, batchNo);
        batch.put("items", jdbc.queryForList("""
                SELECT order_no AS orderNo, payment_no AS paymentNo, gross_minor AS grossMinor,
                       fee_minor AS feeMinor, net_minor AS netMinor
                FROM settlement_item WHERE batch_no = ? ORDER BY id
                """, batchNo));
        return batch;
    }

    @Transactional
    public Map<String, Object> importStatement(MultipartFile file, String channelCode, LocalDate billDate) {
        requireChannel(channelCode);
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "statement file must not be empty");
        }
        LocalDate date = billDate == null ? LocalDate.now(UTC) : billDate;
        List<String> lines = readLines(file);
        if (lines.size() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "statement file has no data rows");
        }
        Map<String, Integer> columns = headerIndex(lines.get(0));
        for (String required : List.of("order_no", "channel_trade_no", "amount_minor", "status")) {
            if (!columns.containsKey(required)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "missing CSV column: " + required);
            }
        }

        String batchNo = "RC" + date.toString().replace("-", "") + compactUuid().substring(0, 6);
        LocalDateTime now = utcNow();
        jdbc.update("""
                INSERT INTO reconciliation_batch
                    (batch_no, channel_code, bill_date, file_name, internal_count, channel_count, matched_count, diff_count, status, created_at)
                VALUES (?, ?, ?, ?, 0, 0, 0, 0, 'PROCESSING', ?)
                """, batchNo, channelCode, date, file.getOriginalFilename() == null ? "statement.csv" : file.getOriginalFilename(), now);

        Map<String, Map<String, Object>> internal = new LinkedHashMap<>();
        for (Map<String, Object> order : jdbc.queryForList("""
                SELECT order_no, merchant_order_no, amount_minor, fee_minor, status, channel_code, currency
                FROM recharge_order
                WHERE channel_code = ? AND DATE(created_at) = ?
                ORDER BY id
                """, channelCode, date)) {
            internal.put(String.valueOf(order.get("order_no")), order);
        }
        int internalCount = internal.size();

        int channelCount = 0;
        int matchedCount = 0;
        int diffCount = 0;
        for (int i = 1; i < lines.size(); i++) {
            List<String> cells = splitCsv(lines.get(i));
            String orderNo = cell(cells, columns.get("order_no"));
            String tradeNo = cell(cells, columns.get("channel_trade_no"));
            long channelAmount = parseLong(cell(cells, columns.get("amount_minor")));
            long channelFee = columns.containsKey("fee_minor") ? parseLong(cell(cells, columns.get("fee_minor"))) : 0L;
            String channelStatus = normalizeStatus(cell(cells, columns.get("status")));
            jdbc.update("""
                    INSERT INTO channel_statement_raw (batch_no, order_no, channel_trade_no, amount_minor, fee_minor, status)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """, batchNo, orderNo, tradeNo, channelAmount, channelFee, channelStatus);
            channelCount++;
            Map<String, Object> order = internal.remove(orderNo);
            if (order == null) {
                createTicket(batchNo, "CHANNEL_ONLY", "通道有平台无", orderNo, null, channelCode, 0, channelAmount, channelAmount, "HIGH", "通道账单存在交易但平台没有匹配订单", now);
                diffCount++;
                continue;
            }
            boolean matched = true;
            long internalAmount = ((Number) order.get("amount_minor")).longValue();
            if (internalAmount != channelAmount) {
                createTicket(batchNo, "AMOUNT_MISMATCH", "金额不一致", orderNo, String.valueOf(order.get("merchant_order_no")), channelCode, internalAmount, channelAmount, channelAmount - internalAmount, "HIGH", "平台金额与通道账单金额不一致", now);
                matched = false;
            }
            String internalMappedStatus = "PAID".equals(order.get("status")) ? "SUCCESS" : "FAILED".equals(order.get("status")) ? "FAILED" : String.valueOf(order.get("status"));
            if (!internalMappedStatus.equals(channelStatus)) {
                createTicket(batchNo, "STATUS_MISMATCH", "状态不一致", orderNo, String.valueOf(order.get("merchant_order_no")), channelCode, internalAmount, channelAmount, 0, "HIGH", "平台状态与通道账单状态不一致", now);
                matched = false;
            }
            long internalFee = ((Number) order.get("fee_minor")).longValue();
            if ("PAID".equals(order.get("status")) && internalFee != channelFee) {
                createTicket(batchNo, "FEE_MISMATCH", "手续费不一致", orderNo, String.valueOf(order.get("merchant_order_no")), channelCode, internalAmount, channelAmount, channelFee - internalFee, "MEDIUM", "平台手续费与通道账单手续费不一致", now);
                matched = false;
            }
            if (matched) {
                matchedCount++;
            } else {
                diffCount++;
            }
        }

        for (Map<String, Object> order : internal.values()) {
            long internalAmount = ((Number) order.get("amount_minor")).longValue();
            createTicket(batchNo, "PLATFORM_ONLY", "平台有通道无", String.valueOf(order.get("order_no")), String.valueOf(order.get("merchant_order_no")), channelCode, internalAmount, 0, -internalAmount, "HIGH", "平台存在订单但通道账单没有对应记录", now);
            diffCount++;
        }

        jdbc.update("""
                UPDATE reconciliation_batch
                SET internal_count = ?, channel_count = ?, matched_count = ?, diff_count = ?, status = 'COMPLETED'
                WHERE batch_no = ?
                """, internalCount, channelCount, matchedCount, diffCount, batchNo);
        return reconBatch(batchNo);
    }

    public List<Map<String, Object>> reconciliationBatches() {
        return jdbc.queryForList("""
                SELECT batch_no AS batchNo, channel_code AS channel, bill_date AS billDate,
                       file_name AS fileName, internal_count AS internalCount, channel_count AS channelCount,
                       matched_count AS matchedCount, diff_count AS diffCount, status, created_at AS createdAt
                FROM reconciliation_batch ORDER BY id DESC
                """);
    }

    private Map<String, Object> reconBatch(String batchNo) {
        return jdbc.queryForMap("""
                SELECT batch_no AS batchNo, channel_code AS channel, bill_date AS billDate,
                       file_name AS fileName, internal_count AS internalCount, channel_count AS channelCount,
                       matched_count AS matchedCount, diff_count AS diffCount, status, created_at AS createdAt
                FROM reconciliation_batch WHERE batch_no = ?
                """, batchNo);
    }

    public List<Map<String, Object>> tickets(String status) {
        String sql = """
                SELECT ticket_no AS ticketNo, batch_no AS batchNo, type_code AS typeCode, type_label AS typeLabel,
                       order_no AS orderNo, merchant_order_no AS merchantOrderNo, channel_code AS channel,
                       internal_amount_minor AS internalAmountMinor, channel_amount_minor AS channelAmountMinor,
                       diff_minor AS diffMinor, priority, status, assignee, description, resolution,
                       created_at AS createdAt, updated_at AS updatedAt
                FROM difference_ticket
                """ + (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status) ? " ORDER BY id DESC" : " WHERE status = ? ORDER BY id DESC");
        List<Map<String, Object>> rows = status == null || status.isBlank() || "ALL".equalsIgnoreCase(status) ? jdbc.queryForList(sql) : jdbc.queryForList(sql, status);
        for (Map<String, Object> row : rows) {
            row.put("timeline", jdbc.queryForList("""
                    SELECT title, content AS text, event_time AS time FROM ticket_event WHERE ticket_no = ? ORDER BY id
                    """, row.get("ticketNo")));
        }
        return rows;
    }

    @Transactional
    public Map<String, Object> updateTicket(String ticketNo, UpdateTicketRequest request) {
        List<Map<String, Object>> found = jdbc.queryForList("SELECT status, assignee FROM difference_ticket WHERE ticket_no = ? FOR UPDATE", ticketNo);
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "ticket not found");
        }
        String current = String.valueOf(found.get(0).get("status"));
        String target = request.status().toUpperCase();
        if (!List.of("PROCESSING", "RESOLVED", "CLOSED").contains(target)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unsupported ticket status: " + target);
        }
        if ("CLOSED".equals(target) && !"RESOLVED".equals(current) && !"CLOSED".equals(current)) {
            throw conflict("only RESOLVED ticket can be closed");
        }
        String resolution = request.resolution() == null || request.resolution().isBlank()
                ? currentResolution(ticketNo) : request.resolution().trim();
        if ("RESOLVED".equals(target) && resolution.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "resolution is required");
        }
        String assignee = request.assignee() == null || request.assignee().isBlank() ? "支付研发" : request.assignee().trim();
        LocalDateTime now = utcNow();
        jdbc.update("""
                UPDATE difference_ticket SET status = ?, resolution = ?, assignee = ?, updated_at = ? WHERE ticket_no = ?
                """, target, resolution, assignee, now, ticketNo);
        String title = switch (target) {
            case "PROCESSING" -> "开始处理";
            case "RESOLVED" -> "标记已解决";
            default -> "关闭工单";
        };
        String content = switch (target) {
            case "PROCESSING" -> assignee + " 已领取工单，开始核对平台记录与通道账单";
            case "RESOLVED" -> resolution;
            default -> "处理结果已复核，工单关闭并归档";
        };
        jdbc.update("INSERT INTO ticket_event (ticket_no, title, content, event_time) VALUES (?, ?, ?, ?)", ticketNo, title, content, now);
        return tickets("ALL").stream().filter(t -> ticketNo.equals(t.get("ticketNo"))).findFirst().orElseThrow();
    }

    private String currentResolution(String ticketNo) {
        return jdbc.queryForObject("SELECT resolution FROM difference_ticket WHERE ticket_no = ?", String.class, ticketNo);
    }

    private void createTicket(String batchNo, String typeCode, String typeLabel, String orderNo, String merchantOrderNo,
                              String channelCode, long internalAmount, long channelAmount, long diff, String priority,
                              String description, LocalDateTime now) {
        String ticketNo = "DIF-" + compactUuid();
        jdbc.update("""
                INSERT INTO difference_ticket
                    (ticket_no, batch_no, type_code, type_label, order_no, merchant_order_no, channel_code,
                     internal_amount_minor, channel_amount_minor, diff_minor, priority, status, assignee,
                     description, resolution, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', '未分配', ?, '', ?, ?)
                """, ticketNo, batchNo, typeCode, typeLabel, orderNo, merchantOrderNo, channelCode,
                internalAmount, channelAmount, diff, priority, description, now, now);
        jdbc.update("INSERT INTO ticket_event (ticket_no, title, content, event_time) VALUES (?, '系统识别差异', ?, ?)",
                ticketNo, "对账批次 " + batchNo + " 自动生成工单：" + description, now);
    }

    private void insertLedger(String journalNo, String orderNo, String paymentNo, String account, String direction,
                              long amount, String currency, LocalDateTime now) {
        jdbc.update("""
                INSERT INTO ledger_entry (journal_no, order_no, payment_no, account_code, direction, amount_minor, currency, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, journalNo, orderNo, paymentNo, account, direction, amount, currency, now);
    }

    private Map<String, Object> paymentResult(String paymentNo, String status, boolean replayed) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("paymentNo", paymentNo);
        result.put("status", status);
        result.put("idempotentReplay", replayed);
        return result;
    }

    private Map<String, Object> findOrder(String orderNo) {
        try {
            return jdbc.queryForMap("SELECT order_no, amount_minor, CAST(currency AS CHAR) AS currency, status FROM recharge_order WHERE order_no = ?", orderNo);
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "order not found: " + orderNo);
        }
    }

    private Map<String, Object> requireChannel(String channelCode) {
        try {
            return jdbc.queryForMap("SELECT * FROM channel_config WHERE code = ?", channelCode);
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unsupported channel: " + channelCode);
        }
    }

    private long queryLong(String sql) {
        Number value = jdbc.queryForObject(sql, Number.class);
        return value == null ? 0L : value.longValue();
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private static LocalDateTime utcNow() {
        return LocalDateTime.now(UTC);
    }

    private static String compactUuid() {
        return UUID.randomUUID().toString().replace("-", "").toUpperCase();
    }

    private static List<String> readLines(MultipartFile file) {
        try {
            String content = new String(file.getBytes(), StandardCharsets.UTF_8);
            if (content.startsWith("\uFEFF")) content = content.substring(1);
            List<String> lines = new ArrayList<>();
            for (String line : content.split("\\r?\\n")) {
                if (!line.trim().isEmpty()) lines.add(line.trim());
            }
            return lines;
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "cannot read CSV file", exception);
        }
    }

    private static Map<String, Integer> headerIndex(String header) {
        Map<String, Integer> index = new LinkedHashMap<>();
        String[] names = header.split(",", -1);
        for (int i = 0; i < names.length; i++) index.put(names[i].trim().toLowerCase(), i);
        return index;
    }

    private static List<String> splitCsv(String line) {
        List<String> values = new ArrayList<>();
        for (String value : line.split(",", -1)) values.add(value.trim());
        return values;
    }

    private static String cell(List<String> cells, Integer index) {
        return index == null || index >= cells.size() ? "" : cells.get(index);
    }

    private static long parseLong(String value) {
        try {
            return new BigDecimal(value.trim()).setScale(0, RoundingMode.HALF_UP).longValueExact();
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid amount in CSV: " + value);
        }
    }

    private static String normalizeStatus(String status) {
        return switch (status.trim().toUpperCase()) {
            case "SUCCESS", "PAID", "1" -> "SUCCESS";
            case "FAILED", "FAIL", "0" -> "FAILED";
            default -> status.trim().toUpperCase();
        };
    }
}
