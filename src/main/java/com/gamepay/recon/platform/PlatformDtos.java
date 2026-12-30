package com.gamepay.recon.platform;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public final class PlatformDtos {

    private PlatformDtos() {
    }

    public record StartPaymentRequest(
            @NotBlank(message = "orderNo must not be blank") String orderNo,
            @NotBlank(message = "channelCode must not be blank") String channelCode
    ) {
    }

    public record PaymentCallbackRequest(
            @NotBlank(message = "paymentNo must not be blank") String paymentNo,
            @NotBlank(message = "channelTradeNo must not be blank") String channelTradeNo,
            @NotNull(message = "success must not be null") Boolean success,
            @NotNull(message = "amountMinor must not be null") Long amountMinor,
            @PositiveOrZero(message = "feeMinor must not be negative") Long feeMinor
    ) {
    }

    public record GenerateSettlementRequest(
            @NotBlank(message = "channelCode must not be blank") String channelCode,
            LocalDate settleDate
    ) {
    }

    public record UpdateTicketRequest(
            @NotBlank(message = "status must not be blank") String status,
            String resolution,
            String assignee
    ) {
    }
}
