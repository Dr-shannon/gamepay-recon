package com.gamepay.recon.order;                         // 与订单、仓库放在同一业务包

import org.springframework.stereotype.Service;          // 导入 @Service，交给 Spring 管理业务服务
import java.util.Optional;                               // Optional 表示查询结果可能有一笔订单，也可能为空
import org.springframework.dao.DuplicateKeyException;    // 数据库唯一约束冲突时，Spring 会转换成这个异常
@Service                                                 // 表示这是业务层组件，Spring 会创建并管理它
public class RechargeOrderService {                      // 负责编排创建订单的业务流程

    private final RechargeOrderRepository repository;    // 依赖仓库完成订单持久化；final 表示创建后不更换

    public RechargeOrderService(                         // 构造方法注入：Spring 自动把仓库传进来
        RechargeOrderRepository repository            // 仓库实例由 Spring 提供
    ) {
        this.repository = repository;                    // 保存依赖，供 create 方法使用
    }

    public RechargeOrder create(                         // 创建订单并返回创建好的领域对象
        CreateRechargeOrderRequest request            // Controller 把校验过的请求数据交进来
    ) {

        Optional<RechargeOrder> existing = repository.findByMerchantOrderNo( // 按业务订单号查询是否已有订单
            request.merchantOrderNo()                       // 从本次请求中取出业务订单号
        );

        if (existing.isPresent()) {                             // Optional 中有值，说明不是新订单而是重复请求
            return existing.get();                              // 直接返回第一次保存的原订单，结束方法
        }

        RechargeOrder order = RechargeOrder.create(      // 调用领域工厂，生成订单号、初始状态和时间
            request.merchantOrderNo(),               // record 的读取方法：取得游戏业务订单号
            request.playerId(),                      // 取得玩家编号
            request.productCode(),                   // 取得商品编号
            request.amountMinor(),                   // 取得美分金额
            request.currency()                       // 取得币种
        );

        try {                                                    // try 块里放可能因为唯一约束而失败的保存操作
            repository.save(order);                              // 尝试把新订单写入 MySQL
            return order;                                        // 保存成功，返回本次新建的订单
        } catch (DuplicateKeyException exception) {              // 捕获唯一键冲突；说明相同业务订单已经存在
            Optional<RechargeOrder> existingOrder = repository.findByMerchantOrderNo( // 按稳定的业务订单号找回第一笔订单
                request.merchantOrderNo()                    // 使用请求中重试时保持不变的业务订单号
            );

            if (existingOrder.isPresent()) {                     // 找到了第一次创建的订单
                return existingOrder.get();                      // 返回原订单，而不是本次生成的重复对象
            }

            throw exception;                                     // 极少数其它唯一冲突则保留原异常，不掩盖问题
        }                                    // 把已保存的订单返回给调用方
    }

    public Optional<RechargeOrder> findByOrderNo(String orderNo) { // 按平台订单号查询领域订单
        return repository.findByOrderNo(orderNo);                  // 把查询交给仓库，原样返回 Optional 结果
    }
}
