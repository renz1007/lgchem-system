-- ============================================================
-- LG CHEM Trading and Manufacturing Management System
-- Database schema based on the supplied HTML files:
--   1) admin-main.html (Company Announcements)
--   2) admin-History login and logout account.html
--
-- Target: MySQL 8.0+ / phpMyAdmin
-- Charset: utf8mb4
--
-- Note: The supplied files also link to Attendance, Account
-- Access, Products, Documents, ID Register and Profile pages,
-- but those page files were not among the available uploads.
-- Their schemas are intentionally not guessed here.
-- ============================================================

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

-- ------------------------------------------------------------
-- 1. USER ACCOUNTS
-- Supports account identity and the four roles shown in History.
-- Store password_hash only; never store plain-text passwords.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    account_code     VARCHAR(100) NULL,
    full_name        VARCHAR(150) NOT NULL,
    username         VARCHAR(100) NOT NULL,
    email            VARCHAR(254) NOT NULL,
    password_hash    VARCHAR(255) NOT NULL,
    role             ENUM('Administrator','Manager','Staff','Employee')
                     NOT NULL DEFAULT 'Employee',
    account_status   ENUM('Active','Inactive','Suspended')
                     NOT NULL DEFAULT 'Active',
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                     ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_account_code (account_code),
    UNIQUE KEY uq_users_username (username),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_role_status (role, account_status)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. LOGIN / LOGOUT HISTORY
-- Matches fields used by the supplied History page:
-- id, sessionId, accountId, name, username, email, role,
-- action, timestamp, dateTime.
--
-- Each event is stored as one row. LOGIN and LOGOUT rows for
-- the same browser/application session share session_id.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_logout_history (
    history_id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    event_id         CHAR(36) NOT NULL,
    session_id       CHAR(36) NOT NULL,
    user_id          BIGINT UNSIGNED NULL,
    account_id       VARCHAR(100) NOT NULL,
    full_name        VARCHAR(150) NOT NULL,
    username         VARCHAR(100) NULL,
    email            VARCHAR(254) NULL,
    role             ENUM('Administrator','Manager','Staff','Employee')
                     NOT NULL DEFAULT 'Employee',
    activity         ENUM('LOGIN','LOGOUT') NOT NULL,
    occurred_at      DATETIME(3) NOT NULL,
    display_datetime VARCHAR(80) NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (history_id),
    UNIQUE KEY uq_history_event_id (event_id),
    KEY idx_history_session (session_id),
    KEY idx_history_account (account_id),
    KEY idx_history_activity_time (activity, occurred_at),
    KEY idx_history_role_time (role, occurred_at),
    KEY idx_history_username (username),
    KEY idx_history_email (email),
    CONSTRAINT fk_history_user
      FOREIGN KEY (user_id) REFERENCES users(user_id)
      ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. COMPANY ANNOUNCEMENTS
-- Matches admin-main.html:
-- id, title, category, priority, date, description, status,
-- attachment, createdAt, updatedAt.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
    announcement_id  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    public_id        CHAR(36) NOT NULL,
    title            VARCHAR(255) NOT NULL,
    category         ENUM('general','sales','accounting','credit','aftersales')
                     NOT NULL DEFAULT 'general',
    priority         ENUM('normal','important','urgent')
                     NOT NULL DEFAULT 'normal',
    announcement_date DATE NOT NULL,
    description      TEXT NOT NULL,
    status           ENUM('draft','published')
                     NOT NULL DEFAULT 'draft',
    created_by       BIGINT UNSIGNED NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                     ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (announcement_id),
    UNIQUE KEY uq_announcements_public_id (public_id),
    KEY idx_announcement_status_date (status, announcement_date),
    KEY idx_announcement_category (category),
    KEY idx_announcement_priority (priority),
    KEY idx_announcement_created_at (created_at),
    CONSTRAINT fk_announcement_creator
      FOREIGN KEY (created_by) REFERENCES users(user_id)
      ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. ANNOUNCEMENT ATTACHMENTS
-- The HTML supports one optional attachment per announcement,
-- up to 5 MB, with these extensions:
-- PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, JPG, JPEG, PNG, TXT.
--
-- Store file bytes in file_data (or change to a storage path
-- when implementing file storage outside the database).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcement_attachments (
    attachment_id   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    announcement_id BIGINT UNSIGNED NOT NULL,
    file_name       VARCHAR(255) NOT NULL,
    mime_type       VARCHAR(150) NULL,
    file_size       INT UNSIGNED NOT NULL,
    file_data       LONGBLOB NOT NULL,
    uploaded_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (attachment_id),
    UNIQUE KEY uq_one_attachment_per_announcement (announcement_id),
    CONSTRAINT fk_attachment_announcement
      FOREIGN KEY (announcement_id) REFERENCES announcements(announcement_id)
      ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_attachment_size
      CHECK (file_size <= 5242880)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. OPTIONAL REPORTING VIEWS FOR THE HISTORY DASHBOARD
-- ------------------------------------------------------------

CREATE OR REPLACE VIEW v_login_logout_totals AS
SELECT
    SUM(activity = 'LOGIN')  AS total_logins,
    SUM(activity = 'LOGOUT') AS total_logouts
FROM login_logout_history;

-- A session is considered active when its latest recorded
-- event is LOGIN. A session with no LOGOUT event remains active.
CREATE OR REPLACE VIEW v_active_sessions AS
SELECT
    h.session_id,
    h.user_id,
    h.account_id,
    h.full_name,
    h.username,
    h.email,
    h.role,
    h.occurred_at AS last_activity_at
FROM login_logout_history AS h
INNER JOIN (
    SELECT session_id, MAX(occurred_at) AS latest_activity
    FROM login_logout_history
    GROUP BY session_id
) AS latest
    ON latest.session_id = h.session_id
   AND latest.latest_activity = h.occurred_at
WHERE h.activity = 'LOGIN';

-- ------------------------------------------------------------
-- 6. EXAMPLE QUERIES
-- ------------------------------------------------------------

-- Latest login/logout events:
-- SELECT account_id, full_name, username, email, role,
--        activity, occurred_at, session_id
-- FROM login_logout_history
-- ORDER BY occurred_at DESC;

-- Search history:
-- SELECT *
-- FROM login_logout_history
-- WHERE full_name LIKE '%keyword%'
--    OR username LIKE '%keyword%'
--    OR email LIKE '%keyword%'
--    OR account_id LIKE '%keyword%'
--    OR session_id LIKE '%keyword%'
-- ORDER BY occurred_at DESC;

-- Filter by role and activity:
-- SELECT *
-- FROM login_logout_history
-- WHERE role = 'Administrator'
--   AND activity = 'LOGIN'
-- ORDER BY occurred_at DESC;

-- Announcement dashboard counts:
-- SELECT
--   COUNT(*) AS total_announcements,
--   SUM(status = 'published') AS published_announcements,
--   SUM(status = 'draft') AS draft_announcements
-- FROM announcements;

-- Published announcements, newest first:
-- SELECT *
-- FROM announcements
-- WHERE status = 'published'
-- ORDER BY created_at DESC;

-- Announcements by department/category:
-- SELECT *
-- FROM announcements
-- WHERE category = 'sales'
-- ORDER BY created_at DESC;

-- ------------------------------------------------------------
-- 7. IMPLEMENTATION NOTES
-- ------------------------------------------------------------
-- * The SQL creates the schema; it does not automatically change
--   the HTML pages from localStorage/sessionStorage to MySQL.
-- * Use a server-side backend (for example PHP + PDO) for all
--   database reads/writes. Do not connect browser JavaScript
--   directly to MySQL.
-- * Verify passwords with password_hash()/password_verify() in PHP.
-- * On successful login, create a session and insert a LOGIN row.
-- * On logout, insert a LOGOUT row using the same session_id.
-- * Use UUIDs for event_id and session_id.
-- * Convert JavaScript millisecond timestamps to DATETIME(3)
--   on the server. Keep the application timezone consistent
--   (the supplied pages display Philippine time, Asia/Manila).
-- * The page's weather, map, fire-news feed, theme and layout
--   are external/UI features and do not require application
--   tables in this schema.
-- ============================================================
