package com.gamepay.recon.order;                              // 测试类和订单类放在同一个包
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.assertThrows;   // 导入异常断言，用来确认某段代码一定会抛出指定异常
import org.junit.jupiter.api.Test;                             // 导入 @Test，告诉 JUnit 哪个方法是测试
import static org.junit.jupiter.api.Assertions.assertEquals;   // 导入断言方法，用来比较“期望值”和“实际值”

class RechargeOrderTests {                                     // 测试类，专门测试 RechargeOrder

    @Test                                                      // 标记下面这是一个可以单独运行的小测试
    void shouldCreateOrderWithCreatedStatus() {                // 测试名称：创建订单后应得到 CREATED 状态
        RechargeOrder order = RechargeOrder.create(            // 调用工厂方法，得到一个订单对象
                "GAME-ORDER-001",                              // 模拟业务订单号
                "PLAYER-1001",                                 // 模拟玩家编号
                "GIFT_699",                                    // 模拟充值商品
                699L,                                          // 金额为 699 美分
                "USD"                                          // 币种为美元
        );

        assertEquals(OrderStatus.CREATED, order.getStatus());  // 断言：期望 CREATED，实际也必须是 CREATED
    }
    @Test                                                       // 标记这是第二条独立测试
    void shouldEnterPayingFromCreated() {                       // 测试名称：CREATED 应能进入 PAYING
        RechargeOrder order = RechargeOrder.create(             // 准备阶段：先创建一笔状态为 CREATED 的订单
                "GAME-ORDER-002",                               // 使用另一个业务订单号
                "PLAYER-1002",                                  // 玩家编号
                "GIFT_699",                                     // 商品编号
                699L,                                           // 699 美分
                "USD"                                           // 美元
        );

        order.markPaying();                                     // 执行动作：调用刚写的状态流转方法

        assertEquals(OrderStatus.PAYING, order.getStatus());    // 验证结果：订单状态必须从 CREATED 变成 PAYING
    }
    @Test                                                          // 标记这是第三条独立测试
    void shouldRejectPayingWhenAlreadyPaying() {                  // 测试名称：已经是 PAYING 时不能再次进入 PAYING
        RechargeOrder order = RechargeOrder.create(               // 先创建一笔新订单，初始状态是 CREATED
                "GAME-ORDER-003",                                 // 业务订单号
                "PLAYER-1003",                                    // 玩家编号
                "GIFT_699",                                       // 商品编号
                699L,                                             // 699 美分
                "USD"                                             // 美元
        );

        order.markPaying();                                       // 第一次合法调用：CREATED → PAYING

        assertThrows(                                             // 断言接下来这段代码一定会抛出异常
                IllegalStateException.class,                      // 期望抛出的异常类型
                () -> order.markPaying()                          // 要执行的代码：再次调用 markPaying()
        );

        assertEquals(OrderStatus.PAYING, order.getStatus());      // 确认异常发生后，订单状态仍然是 PAYING
    }
    @Test                                                     // 标记这是第四条独立测试
    void shouldEnterPaidFromPaying() {                        // 测试名称：支付中的订单能成功变成已支付
        RechargeOrder order = RechargeOrder.create(           // 准备一笔新订单，此时状态是 CREATED
                "GAME-ORDER-004",                             // 业务订单号
                "PLAYER-1004",                                // 玩家编号
                "GIFT_699",                                   // 商品编号
                699L,                                         // 699 美分
                "USD"                                         // 美元
        );

        order.markPaying();                                   // 第一步正常流转：CREATED → PAYING
        order.markPaid();                                     // 第二步正常流转：PAYING → PAID

        assertEquals(OrderStatus.PAID, order.getStatus());    // 验证最终状态必须是 PAID
    }
    @Test                                                     // 标记这是第五条独立测试
    void shouldRejectPaidWhenStillCreated() {                 // 测试名称：CREATED 不能直接跳到 PAID
        RechargeOrder order = RechargeOrder.create(           // 新订单初始状态是 CREATED
                "GAME-ORDER-005",                             // 业务订单号
                "PLAYER-1005",                                // 玩家编号
                "GIFT_699",                                   // 商品编号
                699L,                                         // 699 美分
                "USD"                                         // 美元
        );

        assertThrows(                                         // 断言下面这次调用一定会抛出异常
                IllegalStateException.class,                  // 期望抛出 IllegalStateException
                () -> order.markPaid()                        // 没经过 markPaying()，直接尝试变成已支付
        );

        assertEquals(OrderStatus.CREATED, order.getStatus()); // 失败后原状态必须仍然是 CREATED，不能被改坏
    }
    @Test                                                     // 标记这是第六条独立测试
    void shouldEnterFailedFromPaying() {                      // 测试名称：支付中的订单可以变成支付失败
        RechargeOrder order = RechargeOrder.create(           // 准备一笔新订单，初始状态为 CREATED
                "GAME-ORDER-006",                             // 业务订单号
                "PLAYER-1006",                                // 玩家编号
                "GIFT_699",                                   // 商品编号
                699L,                                         // 699 美分
                "USD"                                         // 美元
        );

        order.markPaying();                                   // 先进入 PAYING，模拟订单已经提交到支付通道
        order.markFailed();                                   // 通道返回失败，调用 markFailed()

        assertEquals(OrderStatus.FAILED, order.getStatus());  // 验证最终状态必须是 FAILED
    }
    @Test                                                     // 标记这是第七条独立测试
    void shouldCloseCreatedOrder() {                           // 测试名称：已创建的订单可以主动关闭
        RechargeOrder order = RechargeOrder.create(           // 创建一笔新订单，此时状态为 CREATED
                "GAME-ORDER-007",                             // 业务订单号
                "PLAYER-1007",                                // 玩家编号
                "GIFT_699",                                   // 商品编号
                699L,                                         // 699 美分
                "USD"                                         // 美元
        );

        order.close();                                        // 主动关闭这笔尚未提交支付的订单

        assertEquals(OrderStatus.CLOSED, order.getStatus());  // 验证关闭后的状态必须是 CLOSED
    }
    @Test                                                     // 标记这是第八条独立测试
    void shouldRejectCloseWhenPaying() {                       // 测试名称：支付中的订单不能直接关闭
        RechargeOrder order = RechargeOrder.create(           // 先创建一笔新订单
                "GAME-008",                                   // 业务订单号，短一些方便阅读
                "PLAYER-1008",                                // 玩家编号
                "GIFT_699",                                   // 商品编号
                699L,                                         // 699 美分
                "USD"                                         // 美元
        );

        order.markPaying();                                   // 模拟订单已经提交到支付通道，状态变为 PAYING

        assertThrows(                                         // 断言下面这次关闭操作一定会失败
                IllegalStateException.class,                  // 期望抛出 IllegalStateException
                () -> order.close()                           // 支付结果未确定时直接尝试关闭
        );

        assertEquals(OrderStatus.PAYING, order.getStatus());  // 关闭被拒绝后，订单必须仍然是 PAYING
    }

    @Test
    void shouldRestoreExistingOrderWithoutChangingStateOrTime() {
        Instant createdAt = Instant.parse("2026-12-20T08:00:00Z");
        Instant updatedAt = Instant.parse("2026-12-21T09:30:00Z");

        RechargeOrder order = RechargeOrder.restore(
                "R-EXISTING-001",
                "GAME-EXISTING-001",
                "PLAYER-EXISTING-001",
                "GIFT_699",
                699L,
                "USD",
                OrderStatus.PAID,
                createdAt,
                updatedAt
        );

        assertEquals("R-EXISTING-001", order.getOrderNo());
        assertEquals("GAME-EXISTING-001", order.getMerchantOrderNo());
        assertEquals(OrderStatus.PAID, order.getStatus());
        assertEquals(createdAt, order.getCreatedAt());
        assertEquals(updatedAt, order.getUpdatedAt());
    }

}
