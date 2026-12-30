package com.gamepay.recon.order;

import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
class RechargeOrderServiceTests {

    private static final String MERCHANT_ORDER_NO = "GAME-SERVICE-001";

    @Autowired
    private RechargeOrderService service;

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
    void shouldCreateAndPersistOrderThroughService() {
        CreateRechargeOrderRequest request = new CreateRechargeOrderRequest(
                MERCHANT_ORDER_NO,
                "PLAYER-SERVICE-001",
                "GIFT_699",
                699L,
                "USD"
        );

        RechargeOrder created = service.create(request);

        assertEquals(OrderStatus.CREATED, created.getStatus());

        Map<String, Object> row = jdbcTemplate.queryForMap("""
                SELECT order_no, merchant_order_no, player_id, product_code,
                       amount_minor, currency, status
                FROM recharge_order
                WHERE merchant_order_no = ?
                """, MERCHANT_ORDER_NO);

        assertEquals(created.getOrderNo(), row.get("order_no"));
        assertEquals("PLAYER-SERVICE-001", row.get("player_id"));
        assertEquals("GIFT_699", row.get("product_code"));
        assertEquals(699L, ((Number) row.get("amount_minor")).longValue());
        assertEquals("USD", row.get("currency"));
        assertEquals("CREATED", row.get("status"));
    }

    @Test
    void shouldReturnSameOrderForRepeatedRequest() {
        CreateRechargeOrderRequest request = new CreateRechargeOrderRequest(
                MERCHANT_ORDER_NO,
                "PLAYER-SERVICE-001",
                "GIFT_699",
                699L,
                "USD"
        );

        RechargeOrder first = service.create(request);
        RechargeOrder repeated = service.create(request);

        assertEquals(first.getOrderNo(), repeated.getOrderNo());
        assertEquals(OrderStatus.CREATED, repeated.getStatus());
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM recharge_order WHERE merchant_order_no = ?",
                Integer.class,
                MERCHANT_ORDER_NO
        );
        assertEquals(1, count);
    }

    private void deleteTestOrder() {
        jdbcTemplate.update(
                "DELETE FROM recharge_order WHERE merchant_order_no = ?",
                MERCHANT_ORDER_NO
        );
    }
}
