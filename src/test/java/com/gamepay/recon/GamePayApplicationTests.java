package com.gamepay.recon;                              // 声明测试类所在包

import org.junit.jupiter.api.Test;                         // 导入 JUnit 的 @Test 注解
import org.springframework.boot.test.context.SpringBootTest; // 导入 Spring Boot 测试注解

@SpringBootTest                                            // 启动完整的 Spring 测试容器
class GamePayApplicationTests {                            // 应用基础启动测试类

    @Test                                                  // 标记这是一个测试方法
    void contextLoads() {                                  // 只要 Spring 容器能正常启动，这个测试就通过
        // 暂时不需要写其他代码
    }
}
