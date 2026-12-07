-- LG CHEM Trading and Manufacturing Management System
-- Database schema based on the uploaded "admin access account.html".
-- Target DBMS: MySQL 8.0+

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

-- User accounts displayed in the Admin > Create and Access Account page.
CREATE TABLE IF NOT EXISTS user_accounts (
    account_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(150) NOT NULL,
    account_role ENUM('Administrator', 'Manager', 'Staff', 'Employee')
        NOT NULL DEFAULT 'Employee',
    account_status ENUM('Active', 'Pending', 'Deactivated')
        NOT NULL DEFAULT 'Pending',
    date_created DATE NOT NULL DEFAULT (CURRENT_DATE),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (account_id),
    UNIQUE KEY uq_user_accounts_username (username),
    UNIQUE KEY uq_user_accounts_email (email),
    KEY idx_user_accounts_role (account_role),
    KEY idx_user_accounts_status (account_status),
    KEY idx_user_accounts_name (full_name)
) ENGINE=InnoDB;

-- Optional audit table: records account creation, editing, activation,
-- deactivation, and deletion. This is not currently implemented by the HTML;
-- it can be used when the page is connected to a backend.
CREATE TABLE IF NOT EXISTS account_activity_logs (
    log_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    account_id BIGINT UNSIGNED NULL,
    action_type ENUM(
        'ACCOUNT_CREATED',
        'ACCOUNT_UPDATED',
        'ACCOUNT_ACTIVATED',
        'ACCOUNT_DEACTIVATED',
        'ACCOUNT_DELETED'
    ) NOT NULL,
    performed_by BIGINT UNSIGNED NULL,
    details VARCHAR(500) NULL,
    action_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (log_id),
    KEY idx_account_logs_account (account_id),
    KEY idx_account_logs_action_at (action_at),
    CONSTRAINT fk_account_logs_account
        FOREIGN KEY (account_id) REFERENCES user_accounts(account_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Example queries used by the account-management page:
-- Total accounts:
-- SELECT COUNT(*) AS total_accounts FROM user_accounts;
--
-- Active accounts:
-- SELECT COUNT(*) AS active_accounts
-- FROM user_accounts WHERE account_status = 'Active';
--
-- Pending accounts:
-- SELECT COUNT(*) AS pending_accounts
-- FROM user_accounts WHERE account_status = 'Pending';
--
-- Deactivated accounts:
-- SELECT COUNT(*) AS deactivated_accounts
-- FROM user_accounts WHERE account_status = 'Deactivated';
--
-- Search accounts:
-- SELECT account_id, full_name, username, email, account_role,
--        date_created, account_status
-- FROM user_accounts
-- WHERE full_name LIKE CONCAT('%', ?, '%')
--    OR username LIKE CONCAT('%', ?, '%')
--    OR email LIKE CONCAT('%', ?, '%')
-- ORDER BY account_id DESC;
--
-- Filter by role/status:
-- SELECT account_id, full_name, username, email, account_role,
--        date_created, account_status
-- FROM user_accounts
-- WHERE (? = 'all' OR account_role = ?)
--   AND (? = 'all' OR account_status = ?)
-- ORDER BY account_id DESC;
