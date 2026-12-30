package com.gamepay.recon.order;

import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
class RechargeOrderMapperTests {

    private static final String MERCHANT_ORDER_NO = "IT-INSERT-001";
    private static final String DUPLICATE_MERCHANT_ORDER_NO = "IT-DUP-001";

    @Autowired
    private RechargeOrderMapper mapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void cleanBefore() {
        deleteTestOrder();
    }

    @AfterEach
    void cleanAfter() {
        deleteTestOrder();
    }

    @Test
    void shouldInsertOrderIntoMysql() {
        RechargeOrder order = RechargeOrder.create(
                MERCHANT_ORDER_NO,
                "PLAYER-IT-001",
                "GIFT_699",
                699L,
                "USD"
        );

        int affectedRows = mapper.insert(order);

        assertEquals(1, affectedRows);

        Map<String, Object> row = jdbcTemplate.queryForMap("""
                SELECT order_no, merchant_order_no, player_id, product_code,
                       amount_minor, currency, status, created_at, updated_at
                FROM recharge_order
                WHERE merchant_order_no = ?
                """, MERCHANT_ORDER_NO);

        assertEquals(order.getOrderNo(), row.get("order_no"));
        assertEquals(MERCHANT_ORDER_NO, row.get("merchant_order_no"));
        assertEquals("PLAYER-IT-001", row.get("player_id"));
        assertEquals("GIFT_699", row.get("product_code"));
        assertEquals(699L, ((Number) row.get("amount_minor")).longValue());
        assertEquals("USD", row.get("currency"));
        assertEquals("CREATED", row.get("status"));
        assertNotNull(row.get("created_at"));
        assertNotNull(row.get("updated_at"));
    }

    @Test
    void shouldRejectDuplicateMerchantOrderNo() {
        RechargeOrder first = RechargeOrder.create(
                DUPLICATE_MERCHANT_ORDER_NO,
                "PLAYER-IT-002",
                "GIFT_699",
                699L,
                "USD"
        );
        assertEquals(1, mapper.insert(first));

        RechargeOrder duplicateRequest = RechargeOrder.create(
                DUPLICATE_MERCHANT_ORDER_NO,
                "PLAYER-IT-002",
                "GIFT_699",
                699L,
                "USD"
        );

        assertThrows(DuplicateKeyException.class, () -> mapper.insert(duplicateRequest));

        Integer storedRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM recharge_order WHERE merchant_order_no = ?",
                Integer.class,
                DUPLICATE_MERCHANT_ORDER_NO
        );
        assertEquals(1, storedRows);
    }

    @Test
    void shouldSelectRowByOrderNo() {
        RechargeOrder order = RechargeOrder.create(
                MERCHANT_ORDER_NO,
                "PLAYER-IT-001",
                "GIFT_699",
                699L,
                "USD"
        );
        assertEquals(1, mapper.insert(order));

        RechargeOrderRow row = mapper.selectRowByOrderNo(order.getOrderNo());

        assertNotNull(row);
        assertEquals(order.getOrderNo(), row.getOrderNo());
        assertEquals(MERCHANT_ORDER_NO, row.getMerchantOrderNo());
        assertEquals("PLAYER-IT-001", row.getPlayerId());
        assertEquals("GIFT_699", row.getProductCode());
        assertEquals(699L, row.getAmountMinor());
        assertEquals("USD", row.getCurrency());
        assertEquals("CREATED", row.getStatus());
        assertNotNull(row.getCreatedAt());
        assertNotNull(row.getUpdatedAt());
        assertNull(mapper.selectRowByOrderNo("R-NOT-EXISTS"));
    }

    @Test
    void shouldSelectRowByMerchantOrderNo() {
        RechargeOrder order = RechargeOrder.create(
                MERCHANT_ORDER_NO,
                "PLAYER-IT-001",
                "GIFT_699",
                699L,
                "USD"
        );
        assertEquals(1, mapper.insert(order));

        RechargeOrderRow row = mapper.selectRowByMerchantOrderNo(MERCHANT_ORDER_NO);

        assertNotNull(row);
        assertEquals(order.getOrderNo(), row.getOrderNo());
        assertEquals(MERCHANT_ORDER_NO, row.getMerchantOrderNo());
        assertEquals("CREATED", row.getStatus());
        assertNull(mapper.selectRowByMerchantOrderNo("GAME-NOT-EXISTS"));
    }

    private void deleteTestOrder() {
        jdbcTemplate.update(
                "DELETE FROM recharge_order WHERE merchant_order_no = ?",
                MERCHANT_ORDER_NO
        );
        jdbcTemplate.update(
                "DELETE FROM recharge_order WHERE merchant_order_no = ?",
                DUPLICATE_MERCHANT_ORDER_NO
        );
    }
}
