-- ============================================================================
-- 11_activity_logs.sql — Centralized Append-Only Activity / Audit Log
-- Supports per-department feeds, Admin global audit view, and cross-department
-- record timelines via entity_ref and root order_ref.
-- ============================================================================

CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department ENUM(
    'admin',
    'accounting',
    'sales',
    'after_sales',
    'credit',
    'customer'
  ) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_ref VARCHAR(64) NOT NULL,
  order_ref VARCHAR(64) NULL,
  action VARCHAR(48) NOT NULL,
  summary VARCHAR(255) NOT NULL,
  old_value JSON NULL,
  new_value JSON NULL,
  actor_name VARCHAR(120) NOT NULL DEFAULT 'System',
  actor_role VARCHAR(40) NOT NULL DEFAULT 'system',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_activity_dept_created (department, created_at),
  INDEX idx_activity_entity_ref (entity_ref),
  INDEX idx_activity_order_ref (order_ref),
  INDEX idx_activity_action (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
