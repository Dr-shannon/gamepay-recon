package com.gamepay.recon.order;                         // 与 Mapper、RechargeOrder 放在同一业务包
import java.time.ZoneOffset;                          // 提供 UTC 时区偏移，用来把数据库时间转成 Instant
import java.util.Optional;                             // Optional 表示“可能有订单，也可能没有订单”
import org.springframework.stereotype.Repository;        // 导入 @Repository，交给 Spring 管理这个仓库对象

@Repository                                              // 告诉 Spring：创建并管理 RechargeOrderRepository
public class RechargeOrderRepository {                   // 仓库负责在数据库数据和领域对象之间转换

    private final RechargeOrderMapper mapper;            // 保存 Mapper 依赖；final 表示构造完成后不再更换

    public RechargeOrderRepository(                      // 构造方法注入：Spring 会自动把 Mapper 传进来
        RechargeOrderMapper mapper                    // 参数是 MyBatis 生成的 Mapper 实现对象
    ) {
        this.mapper = mapper;                            // 保存到当前仓库对象，供后面的查询方法使用
    }



    public Optional<RechargeOrder> findByOrderNo(String orderNo) { // 按平台订单号查询订单
        return toDomain(mapper.selectRowByOrderNo(orderNo));       // 先查 Row，再交给 toDomain 统一转换
    }




    public Optional<RechargeOrder> findByMerchantOrderNo(       // 对外提供：按游戏业务订单号查询订单
        String merchantOrderNo                              // 重试请求中稳定不变的业务订单号
    ) {
        return toDomain(mapper.selectRowByMerchantOrderNo(merchantOrderNo)); // 先让 Mapper 查 Row，再复用 toDomain 还原
    }




    private Optional<RechargeOrder> toDomain(RechargeOrderRow row) { // 私有转换方法：Row → 领域对象
        if (row == null) {                                         // Mapper 没有查到记录时返回 null
            return Optional.empty();                               // 返回空盒子，表示订单不存在
        }

        RechargeOrder order = RechargeOrder.restore(               // 调用领域还原入口，原样恢复数据库记录
            row.getOrderNo(),                                  // 原平台订单号
            row.getMerchantOrderNo(),                          // 原业务订单号
            row.getPlayerId(),                                 // 原玩家编号
            row.getProductCode(),                              // 原商品编号
            row.getAmountMinor(),                              // 原美分金额
            row.getCurrency(),                                 // 原币种
            OrderStatus.valueOf(row.getStatus()),              // 字符串状态 → OrderStatus 枚举
            row.getCreatedAt().toInstant(ZoneOffset.UTC),      // LocalDateTime → UTC Instant
            row.getUpdatedAt().toInstant(ZoneOffset.UTC)       // LocalDateTime → UTC Instant
        );

        return Optional.of(order);                                 // 把还原成功的订单放进 Optional 返回
    }



    public void save(RechargeOrder order) {               // 保存一笔领域订单；void 表示保存成功不返回数据
        int affectedRows = mapper.insert(order);          // 交给 Mapper 执行 INSERT，并取得实际插入行数

        if (affectedRows != 1) {                          // 正常插入一笔订单必须恰好影响一行
            throw new IllegalStateException(              // 行数异常说明持久化结果不符合预期
                "expected to insert exactly one order" // 给排查人员看的明确错误信息
            );
        }
    }
}