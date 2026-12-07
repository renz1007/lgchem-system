-- ============================================================
-- LG CHEM Trading and Manufacturing Management System
-- MySQL 8.0+
-- Database schema based on the supplied Homepage, Profile,
-- and Login/Logout History HTML pages.
--
-- IMPORTANT:
-- The supplied HTML currently stores profile data in browser
-- localStorage. This SQL creates the database structure; the
-- application must be connected through a server-side backend
-- (for example PHP/PDO). Never connect browser JavaScript
-- directly to MySQL.
-- ============================================================

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

-- ------------------------------------------------------------
-- 1. USER ACCOUNTS
-- Used by profile, account access, and login/logout history.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    first_name VARCHAR(100) NULL,
    last_name VARCHAR(100) NULL,
    email VARCHAR(254) NULL,
    phone VARCHAR(11) NULL,
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Administrator', 'Manager', 'Staff', 'Employee') NOT NULL DEFAULT 'Employee',
    account_status ENUM('Active', 'Inactive', 'Suspended') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_username (username),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_role_status (role, account_status),
    CONSTRAINT chk_users_phone
      CHECK (phone IS NULL OR phone REGEXP '^09[0-9]{9}$')
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. USER PROFILE
-- Profile page fields: first name, last name, email,
-- contact number, username, role, and profile picture.
-- Username and role are authoritative in users.
-- Profile image accepts JPG, PNG, or WEBP, maximum 3 MB.
-- Store image bytes here instead of a base64 data URL.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_profiles (
    profile_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    profile_image LONGBLOB NULL,
    profile_image_mime ENUM('image/jpeg', 'image/png', 'image/webp') NULL,
    profile_image_size INT UNSIGNED NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (profile_id),
    UNIQUE KEY uq_user_profiles_user (user_id),
    CONSTRAINT fk_user_profiles_user
      FOREIGN KEY (user_id) REFERENCES users(user_id)
      ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_profile_image_size
      CHECK (profile_image_size IS NULL OR profile_image_size <= 3145728)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. LOGIN / LOGOUT HISTORY
-- History page displays account identity, role, activity,
-- session ID, and event date/time.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_logout_history (
    event_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    session_id VARCHAR(128) NOT NULL,
    user_id BIGINT UNSIGNED NULL,
    account_id VARCHAR(100) NULL,
    full_name VARCHAR(201) NOT NULL,
    username VARCHAR(100) NOT NULL,
    email VARCHAR(254) NULL,
    role ENUM('Administrator', 'Manager', 'Staff', 'Employee') NOT NULL,
    activity ENUM('LOGIN', 'LOGOUT') NOT NULL,
    occurred_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (event_id),
    KEY idx_history_session_activity (session_id, activity),
    KEY idx_history_user_time (user_id, occurred_at),
    KEY idx_history_activity_time (activity, occurred_at),
    KEY idx_history_role_time (role, occurred_at),
    KEY idx_history_name (full_name),
    KEY idx_history_username (username),
    KEY idx_history_email (email),
    CONSTRAINT fk_history_user
      FOREIGN KEY (user_id) REFERENCES users(user_id)
      ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. COMPANY ANNOUNCEMENTS
-- Homepage announcement fields and categories.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
    announcement_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    category ENUM('general', 'sales', 'accounting', 'credit', 'aftersales')
      NOT NULL DEFAULT 'general',
    priority ENUM('normal', 'important', 'urgent') NOT NULL DEFAULT 'normal',
    announcement_date DATE NOT NULL,
    description TEXT NOT NULL,
    status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
    created_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (announcement_id),
    KEY idx_announcements_status_date (status, announcement_date),
    KEY idx_announcements_category (category),
    KEY idx_announcements_priority (priority),
    CONSTRAINT fk_announcements_creator
      FOREIGN KEY (created_by) REFERENCES users(user_id)
      ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. ANNOUNCEMENT ATTACHMENTS
-- Homepage accepts PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX,
-- JPG/JPEG, PNG, TXT; maximum 5 MB per attachment.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcement_attachments (
    attachment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    announcement_id BIGINT UNSIGNED NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    file_size INT UNSIGNED NOT NULL,
    file_data LONGBLOB NOT NULL,
    uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (attachment_id),
    KEY idx_attachments_announcement (announcement_id),
    CONSTRAINT fk_attachments_announcement
      FOREIGN KEY (announcement_id) REFERENCES announcements(announcement_id)
      ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_announcement_attachment_size
      CHECK (file_size <= 5242880)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. VIEWS FOR HISTORY DASHBOARD
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW v_login_logout_totals AS
SELECT
    COUNT(CASE WHEN activity = 'LOGIN' THEN 1 END) AS total_logins,
    COUNT(CASE WHEN activity = 'LOGOUT' THEN 1 END) AS total_logouts,
    COUNT(DISTINCT role) AS roles_with_activity
FROM login_logout_history;

-- Current active sessions are sessions with a LOGIN event and
-- no later LOGOUT event for that same session.
CREATE OR REPLACE VIEW v_active_sessions AS
SELECT h.session_id, h.user_id, h.account_id, h.full_name,
       h.username, h.email, h.role, h.occurred_at AS login_time
FROM login_logout_history h
WHERE h.activity = 'LOGIN'
  AND NOT EXISTS (
      SELECT 1
      FROM login_logout_history x
      WHERE x.session_id = h.session_id
        AND x.activity = 'LOGOUT'
        AND x.occurred_at >= h.occurred_at
  );

-- ------------------------------------------------------------
-- 7. SAMPLE QUERIES FOR THE APPLICATION
-- ------------------------------------------------------------

-- Create a user. Generate password_hash in the backend using
-- PHP password_hash() or an equivalent secure password hasher.
-- INSERT INTO users
-- (first_name, last_name, email, phone, username, password_hash, role)
-- VALUES
-- ('Admin', 'User', 'admin@example.com', '09171234567',
--  'admin', '<SECURE_PASSWORD_HASH>', 'Administrator');

-- Retrieve a profile:
-- SELECT u.user_id, u.first_name, u.last_name, u.email, u.phone,
--        u.username, u.role, u.account_status,
--        p.profile_image, p.profile_image_mime
-- FROM users u
-- LEFT JOIN user_profiles p ON p.user_id = u.user_id
-- WHERE u.user_id = ?;

-- Update profile information:
-- UPDATE users
-- SET first_name = ?, last_name = ?, email = ?, phone = ?, username = ?
-- WHERE user_id = ?;

-- Save or replace a profile picture:
-- INSERT INTO user_profiles
-- (user_id, profile_image, profile_image_mime, profile_image_size)
-- VALUES (?, ?, ?, ?)
-- ON DUPLICATE KEY UPDATE
-- profile_image = VALUES(profile_image),
-- profile_image_mime = VALUES(profile_image_mime),
-- profile_image_size = VALUES(profile_image_size);

-- Record a successful login:
-- INSERT INTO login_logout_history
-- (session_id, user_id, account_id, full_name, username, email, role, activity)
-- SELECT ?, user_id, CAST(user_id AS CHAR),
--        CONCAT_WS(' ', first_name, last_name), username, email, role, 'LOGIN'
-- FROM users WHERE user_id = ?;

-- Record logout (use the same session_id as the login event):
-- INSERT INTO login_logout_history
-- (session_id, user_id, account_id, full_name, username, email, role, activity)
-- SELECT ?, user_id, CAST(user_id AS CHAR),
--        CONCAT_WS(' ', first_name, last_name), username, email, role, 'LOGOUT'
-- FROM users WHERE user_id = ?;

-- Search/filter history:
-- SELECT *
-- FROM login_logout_history
-- WHERE (full_name LIKE CONCAT('%', ?, '%')
--     OR username LIKE CONCAT('%', ?, '%')
--     OR email LIKE CONCAT('%', ?, '%'))
--   AND (? IS NULL OR role = ?)
--   AND (? IS NULL OR activity = ?)
-- ORDER BY occurred_at DESC;

-- Count active sessions:
-- SELECT COUNT(*) AS active_sessions FROM v_active_sessions;

-- Publish an announcement:
-- INSERT INTO announcements
-- (title, category, priority, announcement_date, description, status, created_by)
-- VALUES (?, ?, ?, ?, ?, 'published', ?);

-- ------------------------------------------------------------
-- 8. SCOPE / IMPLEMENTATION NOTES
-- ------------------------------------------------------------
-- The supplied Profile page explicitly captures:
-- firstName, lastName, email, phone, username, role, profileImage.
-- Role is shown as Administrator on that page, while the supplied
-- History page lists Administrator, Manager, Staff, Employee.
--
-- The supplied Profile page currently saves its data in
-- localStorage under "lgchem_admin_profile". Migrate that behavior
-- to authenticated backend endpoints to persist it in this database.
--
-- The supplied pages link to Attendance, Account Access, Products,
-- Documents, and ID Register, but their actual HTML source files
-- were not all supplied for this database build. Dedicated tables
-- for those modules are intentionally not guessed here.
--
-- Weather, date display, company map, external fire-news feed,
-- theme preference, and social links are external/UI features;
-- they do not require relational tables based on the supplied page.
-- ============================================================
