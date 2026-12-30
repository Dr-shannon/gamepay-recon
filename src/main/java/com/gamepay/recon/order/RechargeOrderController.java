package com.gamepay.recon.order;                         // 与请求、响应和 Service 放在同一业务包

import jakarta.validation.Valid;                         // 开启请求参数校验，让 @NotBlank、@Positive 等生效
import org.springframework.http.HttpStatus;              // 导入 HTTP 状态码常量
import org.springframework.web.bind.annotation.PostMapping;     // 把方法映射到 HTTP POST 请求
import org.springframework.web.bind.annotation.RequestBody;     // 把请求体 JSON 转成 Java 对象
import org.springframework.web.bind.annotation.RequestMapping;  // 给整个 Controller 设置统一路径前缀
import org.springframework.web.bind.annotation.ResponseStatus;  // 设置成功时返回的 HTTP 状态码
import org.springframework.web.bind.annotation.RestController; // 声明 REST 接口并自动把返回值转成 JSON
import java.util.Optional;                               // 接收 Service 返回的 Optional 查询结果
import org.springframework.web.bind.annotation.GetMapping; // 把方法映射到 HTTP GET 请求
import org.springframework.web.bind.annotation.PathVariable; // 从 URL 路径中取出订单号
import org.springframework.web.server.ResponseStatusException; // 抛出带 HTTP 状态码的异常
@RestController                                          // 表示这是接口类，方法返回值自动写成 JSON
@RequestMapping("/api/recharge-orders")                 // 这个类中接口的统一路径前缀
public class RechargeOrderController {                   // 接收充值订单相关的 HTTP 请求

    private final RechargeOrderService service;          // Controller 依赖 Service 完成业务

    public RechargeOrderController(                      // 构造方法注入：Spring 自动传入 Service
        RechargeOrderService service                 // 由 Spring 创建好的业务服务对象
    ) {
        this.service = service;                          // 保存 Service，供接口方法调用
    }

    @PostMapping                                         // 映射 POST /api/recharge-orders
    @ResponseStatus(HttpStatus.CREATED)                  // 创建成功返回 HTTP 201 Created
    public RechargeOrderResponse create(                 // 返回值会由 Spring 自动转成 JSON
        @Valid                                       // 要求 Spring 先执行请求参数上的校验注解
        @RequestBody                                 // 把请求体 JSON 转成 CreateRechargeOrderRequest
        CreateRechargeOrderRequest request           // 包含五个合法业务输入
    ) {
        RechargeOrder order = service.create(request);  // 交给 Service 创建并保存订单
        return RechargeOrderResponse.from(order);        // 转成响应 DTO 后返回给调用方
    }
    @GetMapping("/{orderNo}")                                 // 映射 GET /api/recharge-orders/{orderNo}
    public RechargeOrderResponse getByOrderNo(                // 查询成功时返回订单 JSON
        @PathVariable("orderNo") String orderNo           // 从 URL 路径取出平台订单号
    ) {
        Optional<RechargeOrder> result = service.findByOrderNo(orderNo); // 交给 Service 查询，结果可能为空

        if (result.isEmpty()) {                              // Optional 是空盒子，表示数据库中没有这笔订单
            throw new ResponseStatusException(                // 抛出 Spring Web 异常，让框架生成 HTTP 错误响应
                HttpStatus.NOT_FOUND,                    // HTTP 404 Not Found
                "order not found"                        // 错误说明
            );
        }

        return RechargeOrderResponse.from(result.get());      // 盒子中有订单，取出领域对象并转成响应 DTO
    }
}