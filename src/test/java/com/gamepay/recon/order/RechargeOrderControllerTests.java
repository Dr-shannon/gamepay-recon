package com.gamepay.recon.order;

import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class RechargeOrderControllerTests {

    private static final String MERCHANT_ORDER_NO = "HTTP-ORDER-001";
    private static final String QUERY_ORDER_NO = "R-HTTP-QUERY-001";

    @Autowired
    private MockMvc mockMvc;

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
    void shouldCreateOrderViaHttp() throws Exception {
        String requestJson = """
                {
                  "merchantOrderNo": "HTTP-ORDER-001",
                  "playerId": "PLAYER-HTTP-001",
                  "productCode": "GIFT_699",
                  "amountMinor": 699,
                  "currency": "USD"
                }
                """;

        mockMvc.perform(post("/api/recharge-orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isCreated())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.orderNo").isNotEmpty())
                .andExpect(jsonPath("$.merchantOrderNo").value(MERCHANT_ORDER_NO))
                .andExpect(jsonPath("$.playerId").value("PLAYER-HTTP-001"))
                .andExpect(jsonPath("$.productCode").value("GIFT_699"))
                .andExpect(jsonPath("$.amountMinor").value(699))
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.status").value("CREATED"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());

        Map<String, Object> row = jdbcTemplate.queryForMap("""
                SELECT player_id, product_code, amount_minor, currency, status
                FROM recharge_order
                WHERE merchant_order_no = ?
                """, MERCHANT_ORDER_NO);
        assertEquals("PLAYER-HTTP-001", row.get("player_id"));
        assertEquals("GIFT_699", row.get("product_code"));
        assertEquals(699L, ((Number) row.get("amount_minor")).longValue());
        assertEquals("USD", row.get("currency"));
        assertEquals("CREATED", row.get("status"));
    }

    @Test
    void shouldQueryExistingOrderViaHttp() throws Exception {
        jdbcTemplate.update("""
                INSERT INTO recharge_order (
                    order_no, merchant_order_no, player_id, product_code,
                    amount_minor, currency, status, created_at, updated_at
                ) VALUES (
                    ?, 'GAME-HTTP-QUERY-001', 'PLAYER-HTTP-QUERY-001', 'GIFT_699',
                    699, 'USD', 'PAID',
                    '2026-12-20 08:00:00.000000',
                    '2026-12-21 09:30:00.000000'
                )
                """, QUERY_ORDER_NO);

        mockMvc.perform(get("/api/recharge-orders/{orderNo}", QUERY_ORDER_NO))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.orderNo").value(QUERY_ORDER_NO))
                .andExpect(jsonPath("$.merchantOrderNo").value("GAME-HTTP-QUERY-001"))
                .andExpect(jsonPath("$.playerId").value("PLAYER-HTTP-QUERY-001"))
                .andExpect(jsonPath("$.amountMinor").value(699))
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.createdAt").value("2026-12-20T08:00:00Z"))
                .andExpect(jsonPath("$.updatedAt").value("2026-12-21T09:30:00Z"));
    }

    @Test
    void shouldReturnSameOrderWhenSameMerchantOrderIsPostedTwice() throws Exception {
        String requestJson = """
                {
                  "merchantOrderNo": "HTTP-ORDER-001",
                  "playerId": "PLAYER-HTTP-001",
                  "productCode": "GIFT_699",
                  "amountMinor": 699,
                  "currency": "USD"
                }
                """;

        mockMvc.perform(post("/api/recharge-orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isCreated());

        String originalOrderNo = jdbcTemplate.queryForObject(
                "SELECT order_no FROM recharge_order WHERE merchant_order_no = ?",
                String.class,
                MERCHANT_ORDER_NO
        );

        mockMvc.perform(post("/api/recharge-orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderNo").value(originalOrderNo))
                .andExpect(jsonPath("$.status").value("CREATED"));

        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM recharge_order WHERE merchant_order_no = ?",
                Integer.class,
                MERCHANT_ORDER_NO
        );
        assertEquals(1, count);
    }

    @Test
    void shouldReturnNotFoundForMissingOrder() throws Exception {
        mockMvc.perform(get("/api/recharge-orders/{orderNo}", "R-DOES-NOT-EXIST"))
                .andExpect(status().isNotFound());
    }

    private void deleteTestOrder() {
        jdbcTemplate.update(
                "DELETE FROM recharge_order WHERE merchant_order_no = ? OR order_no = ?",
                MERCHANT_ORDER_NO,
                QUERY_ORDER_NO
        );
    }
}
