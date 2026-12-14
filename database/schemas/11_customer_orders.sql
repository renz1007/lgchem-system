-- LG CHEM Trading and Manufacturing Management System
-- Customer Orders, Warranty & Service Request Database
-- Target DBMS: MySQL 8.0+

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

CREATE TABLE IF NOT EXISTS customer_orders (
    order_id          VARCHAR(80) NOT NULL,
    reference_no      VARCHAR(80) NOT NULL,
    customer_key      VARCHAR(150) NOT NULL,
    customer_name     VARCHAR(150) NOT NULL,
    items             JSON NOT NULL,
    total             DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    status            ENUM(
                          'Order Placed',
                          'Processing',
                          'Delivered',
                          'Service Requested',
                          'Cancelled'
                      ) NOT NULL DEFAULT 'Order Placed',
    order_date        DATE NOT NULL,
    warranty_until    DATE NULL,
    warranty_label    VARCHAR(80) NULL,
    service_request   JSON NULL,
    follow_up_request JSON NULL,
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                          ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (order_id),
    UNIQUE KEY uq_customer_orders_ref (reference_no),
    KEY idx_customer_orders_key_date (customer_key, order_date),
    KEY idx_customer_orders_status (status),

    CONSTRAINT chk_customer_orders_total CHECK (total >= 0)
) ENGINE=InnoDB;
