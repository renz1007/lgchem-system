-- LG CHEM Trading and Manufacturing Management System
-- MySQL 8.0+ attendance database
-- Import this file using phpMyAdmin or the MySQL command line.

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

-- Departments used by employee records.
CREATE TABLE IF NOT EXISTS departments (
    department_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Employee accounts/identities. Authentication can be linked to this table.
CREATE TABLE IF NOT EXISTS employees (
    employee_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    employee_code VARCHAR(30) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(190) NULL UNIQUE,
    department_id INT UNSIGNED NULL,
    employment_status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_employees_department
      FOREIGN KEY (department_id) REFERENCES departments(department_id)
      ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- One row represents one Time In / Time Out session.
CREATE TABLE IF NOT EXISTS attendance_records (
    attendance_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    session_code CHAR(36) NOT NULL UNIQUE,
    employee_id BIGINT UNSIGNED NOT NULL,
    attendance_date DATE NOT NULL,
    department_name VARCHAR(100) NOT NULL DEFAULT 'Administration',
    time_in DATETIME NOT NULL,
    time_out DATETIME NULL,
    attendance_status VARCHAR(30) NOT NULL DEFAULT 'Present',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ON UPDATE CURRENT_TIMESTAMP,
    hours_worked DECIMAL(8,2)
      GENERATED ALWAYS AS (
        CASE
          WHEN time_out IS NULL OR time_out < time_in THEN NULL
          ELSE ROUND(TIMESTAMPDIFF(SECOND, time_in, time_out) / 3600, 2)
        END
      ) STORED,
    CONSTRAINT fk_attendance_employee
      FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
      ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_attendance_date (attendance_date),
    INDEX idx_attendance_employee_date (employee_id, attendance_date),
    INDEX idx_attendance_time_out (time_out)
) ENGINE=InnoDB;

-- The page displays Active when Time Out is still empty and Completed
-- after Time Out. This view provides that display status.
CREATE OR REPLACE VIEW attendance_records_view AS
SELECT
    ar.attendance_id,
    ar.session_code,
    ar.employee_id,
    CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
    ar.attendance_date,
    ar.department_name,
    ar.time_in,
    ar.time_out,
    ar.hours_worked,
    ar.attendance_status,
    CASE
      WHEN ar.time_out IS NULL THEN 'Active'
      ELSE 'Completed'
    END AS session_status
FROM attendance_records ar
JOIN employees e ON e.employee_id = ar.employee_id;

-- Initial department values. Safe to run more than once.
INSERT IGNORE INTO departments (department_name) VALUES
('Administration'),
('Human Resources'),
('Sales'),
('Accounting'),
('Warehouse'),
('Production');

-- Add actual employee records through phpMyAdmin or your registration flow.
-- Example only (replace values before running):
-- INSERT INTO employees (employee_code, first_name, last_name, email, department_id)
-- VALUES ('EMP-0001', 'First', 'Last', 'employee@example.com',
--         (SELECT department_id FROM departments WHERE department_name='Administration'));
