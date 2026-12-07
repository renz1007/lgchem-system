-- LG CHEM Trading and Manufacturing Management System
-- ID Register Database
-- Compatible with MySQL 8.0+
-- Import this file using phpMyAdmin.

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

CREATE TABLE IF NOT EXISTS employee_id_register (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    record_code VARCHAR(80) NOT NULL,
    employee_id VARCHAR(30) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(11) NOT NULL,
    nickname VARCHAR(80) NOT NULL,
    account_role ENUM('Administrator', 'Staff') NOT NULL,
    profile_photo MEDIUMBLOB NOT NULL,
    photo_mime_type VARCHAR(40) NOT NULL DEFAULT 'image/jpeg',
    date_registered DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_employee_record_code (record_code),
    UNIQUE KEY uq_employee_id (employee_id),
    UNIQUE KEY uq_employee_email (email),
    KEY idx_employee_name (last_name, first_name),
    KEY idx_employee_role (account_role),
    KEY idx_date_registered (date_registered),

    CONSTRAINT chk_employee_phone
      CHECK (phone REGEXP '^09[0-9]{9}$'),
    CONSTRAINT chk_employee_gmail
      CHECK (email REGEXP '^[A-Za-z0-9._%+-]+@gmail[.]com$')
) ENGINE=InnoDB;

-- Convenient view for displaying registered employee details.
-- The profile photo is omitted from this view to keep list queries lighter.
CREATE OR REPLACE VIEW employee_id_register_view AS
SELECT
    id,
    record_code AS recordCode,
    employee_id AS employeeId,
    first_name AS firstName,
    last_name AS lastName,
    email,
    phone,
    nickname,
    account_role AS role,
    date_registered AS dateRegistered,
    created_at AS createdAt,
    updated_at AS updatedAt
FROM employee_id_register;

-- Example query:
-- SELECT * FROM employee_id_register_view ORDER BY dateRegistered DESC;
--
-- To retrieve a profile picture for one employee:
-- SELECT profile_photo, photo_mime_type
-- FROM employee_id_register
-- WHERE employee_id = 'LGC-1234567890';
--
-- IMPORTANT:
-- This SQL creates the database and table only. Your current HTML still
-- uses localStorage. To save/read/delete records in MySQL, connect the page
-- to a PHP API using PDO prepared statements and upload profile photos
-- as binary data. Do not store base64 data URLs directly in the BLOB column.
