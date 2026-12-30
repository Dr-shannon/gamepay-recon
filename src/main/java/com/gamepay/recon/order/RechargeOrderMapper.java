package com.gamepay.recon.order;                     // 和订单类放在同一个业务包
import org.apache.ibatis.annotations.Insert;          // 导入 @Insert，用来在方法上声明插入 SQL
import org.apache.ibatis.annotations.Mapper;          // 导入 MyBatis 的 @Mapper 注解
import org.apache.ibatis.annotations.Select;          // 导入 @Select，用来声明查询 SQL
@Mapper                                                // 告诉 MyBatis：请为这个接口生成数据库操作实现
public interface RechargeOrderMapper {                 // interface 只声明方法，不在这里写方法体
    @Insert("""
            INSERT INTO recharge_order (
                order_no, merchant_order_no,
                player_id, product_code,
                amount_minor, currency,
                status, created_at, updated_at
            ) VALUES (
                #{orderNo}, #{merchantOrderNo},
                #{playerId}, #{productCode},
                #{amountMinor}, #{currency},
                #{status}, #{createdAt}, #{updatedAt}
            )
            """)
    int insert(RechargeOrder order);                  // 保存一笔订单；返回值表示数据库实际插入了几行
    @Select("""                                            
        SELECT order_no, merchant_order_no,            
               player_id, product_code,
               amount_minor, currency,
               status, created_at, updated_at
        FROM recharge_order                          
        WHERE order_no = #{orderNo}                   
        """)
    RechargeOrderRow selectRowByOrderNo(String orderNo);    // 查到一行就返回 Row；查不到返回 null
    @Select("""                                          
        SELECT order_no, merchant_order_no,
               player_id, product_code,
               amount_minor, currency,
               status, created_at, updated_at
        FROM recharge_order
        WHERE merchant_order_no = #{merchantOrderNo}
        """)
    RechargeOrderRow selectRowByMerchantOrderNo(String merchantOrderNo); // 查到返回 Row，查不到返回 null
}
