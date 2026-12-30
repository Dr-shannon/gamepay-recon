package com.gamepay.recon.order;                         // 放在订单业务包中

import java.time.Instant;                                // 创建和更新时间使用 Instant

public record RechargeOrderResponse(                     // 创建订单成功后返回给调用方的数据
    String orderNo,                                  // 平台生成的订单号
    String merchantOrderNo,                          // 游戏业务订单号，方便调用方对应自己的订单
    String playerId,                                 // 玩家编号
    String productCode,                              // 商品编号
    long amountMinor,                                // 美分金额
    String currency,                                 // 币种
    OrderStatus status,                              // 当前状态，响应 JSON 中会是 "CREATED"
    Instant createdAt,                               // 创建时间
    Instant updatedAt                                // 最后更新时间
) {

    public static RechargeOrderResponse from(RechargeOrder order) { // 工厂方法：把领域对象转换成响应对象
        return new RechargeOrderResponse(              // 创建响应记录
            order.getOrderNo(),                    // 读取领域订单的平台订单号
            order.getMerchantOrderNo(),            // 读取业务订单号
            order.getPlayerId(),                   // 读取玩家编号
            order.getProductCode(),                // 读取商品编号
            order.getAmountMinor(),                // 读取美分金额
            order.getCurrency(),                   // 读取币种
            order.getStatus(),                     // 读取枚举状态
            order.getCreatedAt(),                  // 读取创建时间
            order.getUpdatedAt()                   // 读取最后更新时间
        );
    }
}