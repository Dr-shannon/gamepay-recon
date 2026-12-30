package com.gamepay.recon.order;                         // 放在订单业务包中

import jakarta.validation.constraints.NotBlank;          // 校验字符串不能为 null、空串或只有空格
import jakarta.validation.constraints.Pattern;           // 校验字符串必须符合指定格式
import jakarta.validation.constraints.Positive;          // 校验数字必须严格大于 0
import jakarta.validation.constraints.Size;              // 校验字符串最大长度，和数据库列长度对应

public record CreateRechargeOrderRequest(                // 创建充值订单的请求数据，只负责搬运输入

    @NotBlank(message = "merchantOrderNo must not be blank") // 游戏订单号不能为空
    @Size(max = 64, message = "merchantOrderNo is too long") // 最多 64 个字符，和 merchant_order_no 列一致
    String merchantOrderNo,                          // 游戏业务订单号

    @NotBlank(message = "playerId must not be blank") // 玩家编号不能为空
    @Size(max = 64, message = "playerId is too long") // 最多 64 个字符，和 player_id 列一致
    String playerId,                                 // 玩家编号

    @NotBlank(message = "productCode must not be blank") // 商品编号不能为空
    @Size(max = 64, message = "productCode is too long") // 最多 64 个字符，和 product_code 列一致
    String productCode,                              // 商品编号

    @Positive(message = "amountMinor must be positive") // 金额必须大于 0，0 和负数都不允许
    long amountMinor,                                // 美分金额

    @NotBlank(message = "currency must not be blank") // 币种不能为空
    @Pattern(regexp = "USD", message = "currency only supports USD") // 目前只接受 USD
    String currency                                  // 币种代码
) {
}