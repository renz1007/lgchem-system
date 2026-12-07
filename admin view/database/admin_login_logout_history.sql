-- =========================================================
-- LG CHEM Trading and Manufacturing
-- Login and Logout History Database
-- Compatible with MySQL 8.0+ / phpMyAdmin
-- =========================================================

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

-- Stores one event per login or logout action.
-- A login and its corresponding logout share the same session_id.
CREATE TABLE IF NOT EXISTS login_logout_history (
    id              CHAR(36)      NOT NULL,
    session_id      CHAR(36)      NOT NULL,
    account_id      VARCHAR(100)  NOT NULL,
    full_name       VARCHAR(150)  NOT NULL,
    username        VARCHAR(100)  NULL,
    email           VARCHAR(254)  NULL,
    role            ENUM('Administrator', 'Manager', 'Staff', 'Employee')
                                  NOT NULL DEFAULT 'Employee',
    activity        ENUM('LOGIN', 'LOGOUT') NOT NULL,
    occurred_at     DATETIME(3)   NOT NULL,
    created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    INDEX idx_history_account (account_id),
    INDEX idx_history_session (session_id),
    INDEX idx_history_activity_time (activity, occurred_at),
    INDEX idx_history_role_time (role, occurred_at),
    INDEX idx_history_email (email),
    INDEX idx_history_username (username)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Example queries used by the History dashboard
-- ---------------------------------------------------------

-- Total login events
-- SELECT COUNT(*) AS total_logins
-- FROM login_logout_history
-- WHERE activity = 'LOGIN';

-- Total logout events
-- SELECT COUNT(*) AS total_logouts
-- FROM login_logout_history
-- WHERE activity = 'LOGOUT';

-- Active sessions: sessions whose latest event is LOGIN
-- SELECT COUNT(*) AS active_sessions
-- FROM (
--     SELECT session_id
--     FROM login_logout_history
--     GROUP BY session_id
--     HAVING SUBSTRING_INDEX(
--         GROUP_CONCAT(activity ORDER BY occurred_at DESC, created_at DESC, id DESC),
--         ',', 1
--     ) = 'LOGIN'
-- ) AS active_session_list;

-- History list, newest first
-- SELECT
--     account_id, full_name, username, email, role,
--     activity, occurred_at, session_id
-- FROM login_logout_history
-- ORDER BY occurred_at DESC;

-- Filter history by role and activity
-- SELECT *
-- FROM login_logout_history
-- WHERE role = 'Administrator'
--   AND activity = 'LOGIN'
-- ORDER BY occurred_at DESC;

-- Search by name, username, email, account ID, or session ID
-- SELECT *
-- FROM login_logout_history
-- WHERE full_name LIKE '%search%'
--    OR username LIKE '%search%'
--    OR email LIKE '%search%'
--    OR account_id LIKE '%search%'
--    OR session_id LIKE '%search%'
-- ORDER BY occurred_at DESC;

-- ---------------------------------------------------------
-- IMPORTANT INTEGRATION NOTES
-- ---------------------------------------------------------
-- 1. Generate a unique UUID for each event's id.
-- 2. Generate one session UUID at login and reuse it at logout.
-- 3. Insert a LOGIN row only after credentials are verified.
-- 4. Insert one LOGOUT row when that session ends.
-- 5. Store occurred_at as a MySQL DATETIME(3) value. Convert the
--    browser's Unix timestamp to a date/time on the server.
-- 6. The uploaded HTML currently stores history in browser
--    localStorage. This SQL file creates the database structure;
--    it does not by itself connect the HTML page to MySQL.
