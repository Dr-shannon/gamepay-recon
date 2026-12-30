package com.gamepay.recon.order;                         // 声明包名，OrderStatus 和 RechargeOrder 都在这个包下

import java.time.Instant;                                // 导入 Instant，用来表示一个具体时刻
import java.util.UUID;                                   // 导入 UUID，用来生成几乎不会重复的随机字符串

public class RechargeOrder {                             // 定义“充值订单”类，一个对象代表一笔充值订单

    private final String orderNo;                        // 支付平台生成的订单号；private 表示只能在本类内部访问，final 表示创建后不能修改
    private final String merchantOrderNo;                // 游戏业务侧的订单号，用来识别重复请求
    private final String playerId;                       // 充值玩家的编号
    private final String productCode;                    // 充值商品编号，例如某个游戏礼包
    private final long amountMinor;                      // 金额，使用最小货币单位；美元的美分用整数保存，避免小数精度问题
    private final String currency;                       // 币种代码，这个简化项目目前只支持 USD
    private final Instant createdAt;                     // 订单创建时间，Instant 表示一个准确的时间点

    private OrderStatus status;                          // 订单当前状态；加 private，外部代码不能直接改成任意状态
    private Instant updatedAt;                           // 订单最后一次发生变化的时间

    private RechargeOrder(                               // private 构造方法：只有本类内部可以调用，防止外部绕过创建规则
        String orderNo,                              // 接收已经生成的平台订单号
        String merchantOrderNo,                      // 接收业务订单号
        String playerId,                             // 接收玩家编号
        String productCode,                          // 接收商品编号
        long amountMinor,                            // 接收美分金额
        String currency,                             // 接收币种
        Instant now                                  // 接收本次创建时间，保证下面几个时间字段使用同一个时刻
    ) {
        this.orderNo = orderNo;                         // this.orderNo 表示当前对象的字段，等号右边是构造方法的参数
        this.merchantOrderNo = merchantOrderNo;          // 保存业务订单号
        this.playerId = playerId;                       // 保存玩家编号
        this.productCode = productCode;                  // 保存商品编号
        this.amountMinor = amountMinor;                  // 保存美分金额
        this.currency = currency;                       // 保存币种
        this.status = OrderStatus.CREATED;               // 新订单一开始必须是“已创建”，不能由调用方指定成已支付
        this.createdAt = now;                            // 保存订单创建时间
        this.updatedAt = now;                            // 刚创建时，最后更新时间等于创建时间
    }

    private RechargeOrder(                              // 数据库还原专用构造方法；private 防止外部直接伪造历史订单
        String orderNo,                              // 数据库中原来的平台订单号
        String merchantOrderNo,                      // 数据库中原来的业务订单号
        String playerId,                             // 原来的玩家编号
        String productCode,                          // 原来的商品编号
        long amountMinor,                            // 原来的美分金额
        String currency,                             // 原来的币种
        OrderStatus status,                          // 数据库里已经存在的状态，不强制改成 CREATED
        Instant createdAt,                           // 数据库里原来的创建时间
        Instant updatedAt                            // 数据库里原来的最后更新时间
    ) {
        this.orderNo = orderNo;                          // 原样保存平台订单号
        this.merchantOrderNo = merchantOrderNo;          // 原样保存业务订单号
        this.playerId = playerId;                        // 原样保存玩家编号
        this.productCode = productCode;                  // 原样保存商品编号
        this.amountMinor = amountMinor;                  // 原样保存美分金额
        this.currency = currency;                        // 原样保存币种
        this.status = status;                            // 原样恢复数据库中的状态
        this.createdAt = createdAt;                      // 原样恢复创建时间
        this.updatedAt = updatedAt;                      // 原样恢复最后更新时间
    }

    public static RechargeOrder create(                  // 工厂方法；static 表示通过 RechargeOrder.create(...) 调用，不需要先有对象
        String merchantOrderNo,                      // 外部传入的业务订单号
        String playerId,                             // 外部传入的玩家编号
        String productCode,                          // 外部传入的商品编号
        long amountMinor,                            // 外部传入的充值金额，单位是美分
        String currency                              // 外部传入的币种代码
    ) {
        requireText(merchantOrderNo, "merchantOrderNo"); // 检查业务订单号不能为 null 或空白字符串
        requireText(playerId, "playerId");               // 检查玩家编号不能为空
        requireText(productCode, "productCode");         // 检查商品编号不能为空

        if (amountMinor <= 0) {                          // if 表示条件判断：金额小于等于 0 时不允许创建订单
            throw new IllegalArgumentException("amountMinor must be positive"); // 抛出参数异常，阻止生成非法订单
        }
        if (!"USD".equals(currency)) {                   // ! 表示取反；币种不是 USD 时不支持，也顺便避免 currency 为 null 时报错
            throw new IllegalArgumentException("only USD is supported"); // 抛出异常并说明目前只支持美元
        }

        String orderNo = "R" + UUID.randomUUID().toString().replace("-", ""); // 生成随机 UUID，去掉横线，并在最前面加前缀 R
        Instant now = Instant.now();                     // 读取当前时间，作为创建时间和更新时间

        return new RechargeOrder(                        // 创建并返回 RechargeOrder 对象
            orderNo,                                 // 把生成的订单号传给构造方法
            merchantOrderNo,                         // 传入校验过的业务订单号
            playerId,                                // 传入校验过的玩家编号
            productCode,                             // 传入校验过的商品编号
            amountMinor,                             // 传入校验过的美分金额
            currency,                                // 传入校验过的币种
            now                                      // 传入刚刚取得的当前时间
        );
    }

    static RechargeOrder restore(                     // 从数据库记录还原已有订单；同包的持久化代码可以调用
        String orderNo,                           // 数据库中的平台订单号
        String merchantOrderNo,                   // 数据库中的业务订单号
        String playerId,                          // 数据库中的玩家编号
        String productCode,                       // 数据库中的商品编号
        long amountMinor,                         // 数据库中的美分金额
        String currency,                          // 数据库中的币种
        OrderStatus status,                       // 数据库中已经存在的状态
        Instant createdAt,                        // 数据库中的原创建时间
        Instant updatedAt                         // 数据库中的原更新时间
    ) {
        return new RechargeOrder(                     // 直接调用“数据库还原专用构造方法”
            orderNo, merchantOrderNo,             // 原订单号和业务订单号
            playerId, productCode,                // 原玩家和商品
            amountMinor, currency,                // 原金额和币种
            status, createdAt, updatedAt          // 原状态、原创建时间和原更新时间
        );
    }

    private static void requireText(String value, String fieldName) { // 小的校验方法；void 表示只检查，不返回结果
        if (value == null || value.isBlank()) {          // == null 检查对象不存在，isBlank() 检查空字符串或只有空格
            throw new IllegalArgumentException(fieldName + " must not be blank"); // 抛异常并拼上具体字段名，方便定位错误
        }
    }

    public void markPaying() {                                // 把订单标记为“支付中”；void 表示只修改订单，不返回数据
        if (status != OrderStatus.CREATED) {                  // 只有 CREATED 才允许进入 PAYING，其他状态一律拒绝
            throw new IllegalStateException(                  // 状态不允许时抛出异常，让调用方立刻知道操作非法
                "only CREATED order can enter PAYING"     // 异常信息说明：只有已创建订单可以进入支付中
            );
        }

        this.status = OrderStatus.PAYING;                     // 检查通过后，把当前对象的状态改成 PAYING
        this.updatedAt = Instant.now();                       // 状态发生变化，把最后更新时间改为当前时间
    }

    public void markPaid() {                                  // 把订单标记为“已支付”；void 表示直接修改当前订单
        if (status != OrderStatus.PAYING) {                   // 只有正在支付中的订单，才能确认支付成功
            throw new IllegalStateException(                  // 原状态不对时抛出异常，阻止状态被错误修改
                "only PAYING order can enter PAID"        // 异常信息说明原因
            );
        }

        this.status = OrderStatus.PAID;                       // 检查通过：把订单状态改成 PAID
        this.updatedAt = Instant.now();                       // 同时记录状态最后变化的时间
    }

    public void markFailed() {                                // 把订单标记为“支付失败”；只修改当前订单
        if (status != OrderStatus.PAYING) {                   // 只有正在支付中的订单，才可能收到支付失败结果
            throw new IllegalStateException(                  // 原状态不符合规则时，立即抛出异常
                "only PAYING order can enter FAILED"      // 异常信息说明：只有 PAYING 能进入 FAILED
            );
        }

        this.status = OrderStatus.FAILED;                     // 检查通过：状态从 PAYING 改成 FAILED
        this.updatedAt = Instant.now();                       // 记录本次状态变化的时间
    }
    public void close() {                                     // 主动关闭订单；只允许关闭还没有提交支付的订单
        if (status != OrderStatus.CREATED) {                  // 只有 CREATED 可以关闭，其他状态一律拒绝
            throw new IllegalStateException(                  // 状态不允许时抛出异常
                "only CREATED order can be closed"        // 异常信息说明：只有已创建订单可以直接关闭
            );
        }

        this.status = OrderStatus.CLOSED;                     // 检查通过：把状态改为 CLOSED
        this.updatedAt = Instant.now();                       // 记录关闭操作发生的时间
    }
    public String getOrderNo() {                         // getter：让外部读取平台订单号，但不能直接修改它
        return orderNo;                                  // 返回当前对象的 orderNo
    }

    public String getMerchantOrderNo() {                 // 读取业务订单号
        return merchantOrderNo;                          // 返回当前对象的 merchantOrderNo
    }

    public String getPlayerId() {                        // 读取玩家编号
        return playerId;                                 // 返回当前对象的 playerId
    }

    public String getProductCode() {                     // 读取商品编号
        return productCode;                              // 返回当前对象的 productCode
    }

    public long getAmountMinor() {                       // 读取美分金额
        return amountMinor;                              // 返回当前对象的 amountMinor
    }

    public String getCurrency() {                        // 读取币种
        return currency;                                 // 返回当前对象的 currency
    }

    public OrderStatus getStatus() {                     // 读取订单状态
        return status;                                   // 返回当前对象的 status
    }

    public Instant getCreatedAt() {                      // 读取创建时间
        return createdAt;                                // 返回当前对象的 createdAt
    }

    public Instant getUpdatedAt() {                      // 读取最后更新时间
        return updatedAt;                                // 返回当前对象的 updatedAt
    }
}