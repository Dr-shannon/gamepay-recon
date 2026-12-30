ALTER TABLE recharge_order
    ADD COLUMN channel_code VARCHAR(32) NULL AFTER currency,
    ADD COLUMN fee_minor BIGINT NOT NULL DEFAULT 0 AFTER channel_code,
    ADD COLUMN paid_at DATETIME(6) NULL AFTER updated_at;

CREATE TABLE channel_config (
    code VARCHAR(32) NOT NULL PRIMARY KEY,
    name VARCHAR(64) NOT NULL,
    short_name VARCHAR(8) NOT NULL,
    region VARCHAR(64) NOT NULL,
    status VARCHAR(16) NOT NULL,
    success_rate DECIMAL(5,2) NOT NULL,
    fee_rate_bps INT NOT NULL,
    latency_ms INT NOT NULL,
    settle_cycle VARCHAR(8) NOT NULL,
    color VARCHAR(16) NOT NULL,
    opened_at DATE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO channel_config VALUES
('oceanpay','OceanPay','OP','东南亚 · 新加坡','HEALTHY',98.62,320,186,'T+1','#2368e8','2026-11-18'),
('novapay','NovaPay','NP','欧洲 · 法兰克福','HEALTHY',97.41,285,224,'T+2','#7357d9','2026-11-26'),
('atlaspay','AtlasPay','AP','北美 · 弗吉尼亚','DEGRADED',94.88,305,512,'T+1','#0e9f8e','2026-12-03');

CREATE TABLE payment_transaction (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    payment_no VARCHAR(40) NOT NULL UNIQUE,
    order_no VARCHAR(40) NOT NULL,
    channel_code VARCHAR(32) NOT NULL,
    channel_trade_no VARCHAR(80) NULL UNIQUE,
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    fee_minor BIGINT NOT NULL DEFAULT 0 CHECK (fee_minor >= 0),
    currency CHAR(3) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING','SUCCESS','FAILED')),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_payment_order_channel UNIQUE (order_no, channel_code),
    CONSTRAINT fk_payment_order FOREIGN KEY (order_no) REFERENCES recharge_order(order_no),
    CONSTRAINT fk_payment_channel FOREIGN KEY (channel_code) REFERENCES channel_config(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE ledger_entry (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    journal_no VARCHAR(48) NOT NULL,
    order_no VARCHAR(40) NOT NULL,
    payment_no VARCHAR(40) NOT NULL,
    account_code VARCHAR(32) NOT NULL,
    direction VARCHAR(8) NOT NULL CHECK (direction IN ('DEBIT','CREDIT')),
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency CHAR(3) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    UNIQUE KEY uk_ledger_journal_account (journal_no, account_code, direction),
    CONSTRAINT fk_ledger_order FOREIGN KEY (order_no) REFERENCES recharge_order(order_no),
    CONSTRAINT fk_ledger_payment FOREIGN KEY (payment_no) REFERENCES payment_transaction(payment_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE settlement_batch (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    batch_no VARCHAR(40) NOT NULL UNIQUE,
    channel_code VARCHAR(32) NOT NULL,
    settle_date DATE NOT NULL,
    trade_count INT NOT NULL,
    gross_minor BIGINT NOT NULL,
    fee_minor BIGINT NOT NULL,
    net_minor BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING','PROCESSING','SETTLED')),
    created_at DATETIME(6) NOT NULL,
    UNIQUE KEY uk_settlement_channel_date (channel_code, settle_date),
    CONSTRAINT fk_settlement_channel FOREIGN KEY (channel_code) REFERENCES channel_config(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE settlement_item (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    batch_no VARCHAR(40) NOT NULL,
    order_no VARCHAR(40) NOT NULL,
    payment_no VARCHAR(40) NOT NULL,
    gross_minor BIGINT NOT NULL,
    fee_minor BIGINT NOT NULL,
    net_minor BIGINT NOT NULL,
    UNIQUE KEY uk_settlement_item_order (batch_no, order_no),
    CONSTRAINT fk_settlement_item_batch FOREIGN KEY (batch_no) REFERENCES settlement_batch(batch_no),
    CONSTRAINT fk_settlement_item_order FOREIGN KEY (order_no) REFERENCES recharge_order(order_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE reconciliation_batch (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    batch_no VARCHAR(40) NOT NULL UNIQUE,
    channel_code VARCHAR(32) NOT NULL,
    bill_date DATE NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    internal_count INT NOT NULL,
    channel_count INT NOT NULL,
    matched_count INT NOT NULL,
    diff_count INT NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_recon_channel FOREIGN KEY (channel_code) REFERENCES channel_config(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE channel_statement_raw (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    batch_no VARCHAR(40) NOT NULL,
    order_no VARCHAR(40) NOT NULL,
    channel_trade_no VARCHAR(80) NOT NULL,
    amount_minor BIGINT NOT NULL,
    fee_minor BIGINT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL,
    paid_at DATETIME(6) NULL,
    INDEX idx_statement_batch (batch_no),
    CONSTRAINT fk_statement_batch FOREIGN KEY (batch_no) REFERENCES reconciliation_batch(batch_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE difference_ticket (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ticket_no VARCHAR(40) NOT NULL UNIQUE,
    batch_no VARCHAR(40) NULL,
    type_code VARCHAR(32) NOT NULL,
    type_label VARCHAR(64) NOT NULL,
    order_no VARCHAR(40) NULL,
    merchant_order_no VARCHAR(64) NULL,
    channel_code VARCHAR(32) NOT NULL,
    internal_amount_minor BIGINT NOT NULL DEFAULT 0,
    channel_amount_minor BIGINT NOT NULL DEFAULT 0,
    diff_minor BIGINT NOT NULL DEFAULT 0,
    priority VARCHAR(16) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('OPEN','PROCESSING','RESOLVED','CLOSED')),
    assignee VARCHAR(64) NOT NULL DEFAULT '未分配',
    description VARCHAR(500) NOT NULL,
    resolution VARCHAR(500) NOT NULL DEFAULT '',
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    INDEX idx_ticket_status (status),
    INDEX idx_ticket_order (order_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE ticket_event (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ticket_no VARCHAR(40) NOT NULL,
    title VARCHAR(64) NOT NULL,
    content VARCHAR(500) NOT NULL,
    event_time DATETIME(6) NOT NULL,
    INDEX idx_event_ticket (ticket_no),
    CONSTRAINT fk_event_ticket FOREIGN KEY (ticket_no) REFERENCES difference_ticket(ticket_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
