-- LG CHEM Trading and Manufacturing Management System
-- Department Records & Accounting Sales Summary Database
-- Target DBMS: MySQL 8.0+

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

CREATE TABLE IF NOT EXISTS department_records (
    record_id VARCHAR(80) NOT NULL,
    portal_key ENUM('accounting', 'sales', 'after-sales', 'credit-collection')
        NOT NULL,
    division VARCHAR(150) NULL,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(100) NOT NULL,
    reference_no VARCHAR(80) NULL,
    amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending',
    record_date DATE NOT NULL,
    notes VARCHAR(1000) NULL,
    metadata JSON NULL,
    created_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (record_id),
    KEY idx_dept_portal_date (portal_key, record_date),
    KEY idx_dept_division (division),
    KEY idx_dept_status (status),
    KEY idx_dept_category (category),

    CONSTRAINT chk_dept_amount CHECK (amount >= 0)
) ENGINE=InnoDB;
