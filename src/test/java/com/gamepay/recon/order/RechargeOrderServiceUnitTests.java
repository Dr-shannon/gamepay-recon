package com.gamepay.recon.order;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DuplicateKeyException;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RechargeOrderServiceUnitTests {

    @Test
    void shouldReturnExistingOrderWhenConcurrentInsertLosesUniqueRace() {
        RechargeOrderRepository repository = mock(RechargeOrderRepository.class);
        Instant createdAt = Instant.parse("2026-12-20T08:00:00Z");
        RechargeOrder existingOrder = RechargeOrder.restore(
                "R-WINNER-001",
                "GAME-RACE-001",
                "PLAYER-RACE-001",
                "GIFT_699",
                699L,
                "USD",
                OrderStatus.CREATED,
                createdAt,
                createdAt
        );
        when(repository.findByMerchantOrderNo("GAME-RACE-001"))
                .thenReturn(Optional.empty(), Optional.of(existingOrder));
        doThrow(new DuplicateKeyException("duplicate merchant_order_no"))
                .when(repository).save(any(RechargeOrder.class));

        RechargeOrderService service = new RechargeOrderService(repository);
        RechargeOrder result = service.create(new CreateRechargeOrderRequest(
                "GAME-RACE-001",
                "PLAYER-RACE-001",
                "GIFT_699",
                699L,
                "USD"
        ));

        assertSame(existingOrder, result);
        verify(repository, times(2)).findByMerchantOrderNo("GAME-RACE-001");
        verify(repository).save(any(RechargeOrder.class));
    }
}
