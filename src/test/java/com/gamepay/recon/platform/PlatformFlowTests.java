package com.gamepay.recon.platform;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class PlatformFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @BeforeEach
    void cleanBefore() {
        cleanDatabase();
    }

    @AfterEach
    void cleanAfter() {
        cleanDatabase();
    }

    @Test
    void shouldCompletePaymentLedgerSettlementReconciliationAndTicketFlow() throws Exception {
        String orderJson = """
                {"merchantOrderNo":"FULL-FLOW-001","playerId":"PLAYER-FULL-001",
                 "productCode":"GIFT_699","amountMinor":699,"currency":"USD"}
                """;
        MvcResult orderResult = mockMvc.perform(post("/api/recharge-orders")
                        .contentType(MediaType.APPLICATION_JSON).content(orderJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CREATED"))
                .andReturn();
        String orderNo = JsonPath.read(orderResult.getResponse().getContentAsString(), "$.orderNo");

        String paymentJson = """
                {"orderNo":"%s","channelCode":"oceanpay"}
                """.formatted(orderNo);
        MvcResult paymentResult = mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON).content(paymentJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        String paymentNo = JsonPath.read(paymentResult.getResponse().getContentAsString(), "$.paymentNo");
        assertEquals("PAYING", jdbc.queryForObject("SELECT status FROM recharge_order WHERE order_no = ?", String.class, orderNo));

        String callbackJson = """
                {"paymentNo":"%s","channelTradeNo":"OP-FULL-001","success":true,"amountMinor":699,"feeMinor":22}
                """.formatted(paymentNo);
        mockMvc.perform(post("/api/payments/callback/oceanpay")
                        .contentType(MediaType.APPLICATION_JSON).content(callbackJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.idempotentReplay").value(false));
        mockMvc.perform(post("/api/payments/callback/oceanpay")
                        .contentType(MediaType.APPLICATION_JSON).content(callbackJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idempotentReplay").value(true));

        Map<String, Object> order = jdbc.queryForMap("SELECT status, fee_minor, channel_code FROM recharge_order WHERE order_no = ?", orderNo);
        assertEquals("PAID", order.get("status"));
        assertEquals(22L, ((Number) order.get("fee_minor")).longValue());
        assertEquals("oceanpay", order.get("channel_code"));

        List<Map<String, Object>> ledger = jdbc.queryForList("SELECT direction, account_code, amount_minor FROM ledger_entry WHERE order_no = ? ORDER BY id", orderNo);
        assertEquals(2, ledger.size());
        assertEquals("DEBIT", ledger.get(0).get("direction"));
        assertEquals("CHANNEL_RECEIVABLE", ledger.get(0).get("account_code"));
        assertEquals("CREDIT", ledger.get(1).get("direction"));
        assertEquals("GAME_REVENUE", ledger.get(1).get("account_code"));
        mockMvc.perform(get("/api/ledger").param("orderNo", orderNo))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2));

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        mockMvc.perform(post("/api/settlements/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"channelCode\":\"oceanpay\",\"settleDate\":\"" + today + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tradeCount").value(1))
                .andExpect(jsonPath("$.grossMinor").value(699))
                .andExpect(jsonPath("$.feeMinor").value(22))
                .andExpect(jsonPath("$.netMinor").value(677))
                .andExpect(jsonPath("$.items.length()").value(1));
        mockMvc.perform(get("/api/settlements")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));

        String csv = "order_no,channel_trade_no,amount_minor,fee_minor,status,paid_at\n"
                + orderNo + ",OP-FULL-001,599,25,SUCCESS,2026-12-29 10:00:00\n";
        MockMultipartFile file = new MockMultipartFile("file", "oceanpay-full.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/reconciliations/import").file(file)
                        .param("channelCode", "oceanpay").param("billDate", today.toString()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.channelCount").value(1))
                .andExpect(jsonPath("$.matchedCount").value(0))
                .andExpect(jsonPath("$.diffCount").value(1));
        mockMvc.perform(get("/api/reconciliations")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));

        MvcResult ticketsResult = mockMvc.perform(get("/api/difference-tickets"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2)).andReturn();
        List<String> ticketNos = JsonPath.read(ticketsResult.getResponse().getContentAsString(), "$[*].ticketNo");
        String ticketNo = ticketNos.get(0);
        assertNotNull(ticketNo);

        mockMvc.perform(patch("/api/difference-tickets/{ticketNo}", ticketNo)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PROCESSING\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PROCESSING"));
        mockMvc.perform(patch("/api/difference-tickets/{ticketNo}", ticketNo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\",\"resolution\":\"通道确认金额口径调整，已完成调账\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("RESOLVED"));
        mockMvc.perform(patch("/api/difference-tickets/{ticketNo}", ticketNo)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CLOSED\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CLOSED"))
                .andExpect(jsonPath("$.timeline.length()").value(4));

        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderCount").value(1))
                .andExpect(jsonPath("$.paidAmountMinor").value(699))
                .andExpect(jsonPath("$.channels.length()").value(3));

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"orderNo\":\"\",\"channelCode\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.length()").value(2));

        assertTrue(ticketNos.size() == 2);
    }

    private void cleanDatabase() {
        jdbc.update("DELETE FROM ticket_event");
        jdbc.update("DELETE FROM difference_ticket");
        jdbc.update("DELETE FROM channel_statement_raw");
        jdbc.update("DELETE FROM reconciliation_batch");
        jdbc.update("DELETE FROM settlement_item");
        jdbc.update("DELETE FROM settlement_batch");
        jdbc.update("DELETE FROM ledger_entry");
        jdbc.update("DELETE FROM payment_transaction");
        jdbc.update("DELETE FROM recharge_order");
    }
}
