-- ============================================================================
-- 13_vouchers.sql — Sales-Issued Vouchers & Append-Only Redemptions
-- Database: lgchem_management (MySQL 8.0+, utf8mb4_unicode_ci)
-- ============================================================================

USE lgchem_management;

CREATE TABLE IF NOT EXISTS vouchers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  discount_type ENUM('percent', 'fixed', 'override_total') NOT NULL,
  discount_value DECIMAL(12, 2) NOT NULL,
  min_order_amount DECIMAL(12, 2) NULL,
  max_uses INT UNSIGNED NOT NULL DEFAULT 1,
  used_count INT UNSIGNED NOT NULL DEFAULT 0,
  customer_email VARCHAR(191) NULL,
  expires_at DATETIME NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  issued_by BIGINT UNSIGNED NOT NULL,
  reference_note VARCHAR(120) NULL COMMENT 'e.g. Boss Call, Viber / Chat, Loyal Rate, Bulk Quote',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_vouchers_issued_by
    FOREIGN KEY (issued_by) REFERENCES user_accounts(account_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_vouchers_discount_positive CHECK (discount_value > 0),
  CONSTRAINT chk_vouchers_percent_cap CHECK (
    discount_type <> 'percent' OR discount_value <= 100.00
  ),
  CONSTRAINT chk_vouchers_usage_bounds CHECK (used_count <= max_uses),
  INDEX idx_vouchers_active_expiry (is_active, expires_at),
  INDEX idx_vouchers_customer_email (customer_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Append-only audit table for voucher redemptions (no UPDATE/DELETE)
CREATE TABLE IF NOT EXISTS voucher_redemptions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  voucher_id BIGINT UNSIGNED NOT NULL,
  order_id VARCHAR(80) NOT NULL,
  order_ref VARCHAR(80) NOT NULL,
  customer_email VARCHAR(191) NOT NULL,
  original_subtotal DECIMAL(12, 2) NOT NULL,
  discount_applied DECIMAL(12, 2) NOT NULL,
  final_total DECIMAL(12, 2) NOT NULL,
  redeemed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_redemptions_voucher
    FOREIGN KEY (voucher_id) REFERENCES vouchers(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_redemptions_order
    FOREIGN KEY (order_id) REFERENCES customer_orders(order_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE KEY uq_redemption_voucher_order (voucher_id, order_id),
  INDEX idx_redemptions_customer (customer_email),
  INDEX idx_redemptions_order_ref (order_ref)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
