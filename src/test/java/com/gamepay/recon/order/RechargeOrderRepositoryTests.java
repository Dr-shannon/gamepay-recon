package com.gamepay.recon.order;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class RechargeOrderRepositoryTests {

    private static final String ORDER_NO = "R-REPO-EXISTING-001";
    private static final String MERCHANT_ORDER_NO = "GAME-REPO-EXISTING-001";

    @Autowired
    private RechargeOrderRepository repository;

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
    void shouldRestorePaidOrderFromDatabase() {
        jdbcTemplate.update("""
                INSERT INTO recharge_order (
                    order_no, merchant_order_no, player_id, product_code,
                    amount_minor, currency, status, created_at, updated_at
                ) VALUES (
                    ?, ?, ?, ?, ?, ?, ?,
                    '2026-12-20 08:00:00.000000',
                    '2026-12-21 09:30:00.000000'
                )
                """,
                ORDER_NO,
                MERCHANT_ORDER_NO,
                "PLAYER-REPO-001",
                "GIFT_699",
                699L,
                "USD",
                "PAID"
        );

        Optional<RechargeOrder> result = repository.findByOrderNo(ORDER_NO);

        assertTrue(result.isPresent());
        RechargeOrder order = result.orElseThrow();
        assertEquals(ORDER_NO, order.getOrderNo());
        assertEquals(MERCHANT_ORDER_NO, order.getMerchantOrderNo());
        assertEquals("PLAYER-REPO-001", order.getPlayerId());
        assertEquals("GIFT_699", order.getProductCode());
        assertEquals(699L, order.getAmountMinor());
        assertEquals("USD", order.getCurrency());
        assertEquals(OrderStatus.PAID, order.getStatus());
        assertEquals(Instant.parse("2026-12-20T08:00:00Z"), order.getCreatedAt());
        assertEquals(Instant.parse("2026-12-21T09:30:00Z"), order.getUpdatedAt());

        assertThrows(IllegalStateException.class, order::markPaying);
        assertEquals(OrderStatus.PAID, order.getStatus());
    }

    @Test
    void shouldReturnEmptyWhenOrderDoesNotExist() {
        assertTrue(repository.findByOrderNo("R-NOT-EXISTS").isEmpty());
        assertTrue(repository.findByMerchantOrderNo("GAME-NOT-EXISTS").isEmpty());
    }

    @Test
    void shouldRestoreOrderByMerchantOrderNo() {
        jdbcTemplate.update("""
                INSERT INTO recharge_order (
                    order_no, merchant_order_no, player_id, product_code,
                    amount_minor, currency, status, created_at, updated_at
                ) VALUES (
                    ?, ?, 'PLAYER-REPO-002', 'GIFT_699',
                    699, 'USD', 'PAID',
                    '2026-12-20 08:00:00.000000',
                    '2026-12-21 09:30:00.000000'
                )
                """, ORDER_NO, MERCHANT_ORDER_NO);

        Optional<RechargeOrder> result = repository.findByMerchantOrderNo(MERCHANT_ORDER_NO);

        assertTrue(result.isPresent());
        assertEquals(ORDER_NO, result.orElseThrow().getOrderNo());
        assertEquals(OrderStatus.PAID, result.orElseThrow().getStatus());
    }

    private void deleteTestOrder() {
        jdbcTemplate.update(
                "DELETE FROM recharge_order WHERE order_no = ? OR merchant_order_no = ?",
                ORDER_NO,
                MERCHANT_ORDER_NO
        );
    }
}
