CREATE TABLE recharge_order (                                              -- 创建充值订单表，一个数据行代表一笔订单
                                id                BIGINT       NOT NULL AUTO_INCREMENT,               -- 数据库内部编号，非空且自动递增
                                order_no          VARCHAR(40)  NOT NULL,                               -- 支付平台订单号，例如 R8f3c...
                                merchant_order_no VARCHAR(64)  NOT NULL,                               -- 游戏业务订单号，网络重试时保持不变
                                player_id         VARCHAR(64)  NOT NULL,                               -- 充值玩家编号
                                product_code      VARCHAR(64)  NOT NULL,                               -- 充值商品编号，例如 GIFT_699
                                amount_minor      BIGINT       NOT NULL,                               -- 最小货币单位的整数金额，6.99 美元保存为 699
                                currency          CHAR(3)      NOT NULL,                               -- 三位币种代码，目前只支持 USD
                                status            VARCHAR(16)  NOT NULL,                               -- 订单状态，只允许五种值
                                created_at        DATETIME(6)  NOT NULL,                               -- 订单创建时间，精确到微秒
                                updated_at        DATETIME(6)  NOT NULL,                               -- 订单最后变化时间，精确到微秒

                                PRIMARY KEY (id),                                                      -- id 是主键，数据库用它定位唯一一行
                                UNIQUE KEY uk_recharge_order_order_no (order_no),                      -- 保证平台订单号全表唯一
                                UNIQUE KEY uk_recharge_order_merchant_order_no (merchant_order_no),    -- 保证同一游戏订单不能重复入库
                                CONSTRAINT chk_recharge_order_amount CHECK (amount_minor > 0),         -- 数据库拒绝零和负数金额
                                CONSTRAINT chk_recharge_order_currency CHECK (currency = 'USD'),        -- 数据库目前只接受 USD
                                CONSTRAINT chk_recharge_order_status CHECK (                             -- 限制 status 只能取枚举中的五种值
                                    status IN ('CREATED', 'PAYING', 'PAID', 'FAILED', 'CLOSED')
                                    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;        -- 使用支持事务的 InnoDB 和 UTF-8 字符集