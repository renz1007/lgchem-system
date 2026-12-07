-- ============================================================
-- LG CHEM Trading and Manufacturing
-- Calendar, Schedule, Task, and Birthday Database
-- MySQL 8.0+
-- Based on the uploaded admin calendar.html
-- ============================================================

CREATE DATABASE IF NOT EXISTS lgchem_management
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

-- Stores calendar events, tasks, and birthday celebrants.
-- Birthday dates are stored with their original year; the app
-- can display them annually by matching MONTH(date) and DAY(date).

CREATE TABLE IF NOT EXISTS calendar_records (
    record_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    record_code VARCHAR(80) NOT NULL,
    record_type ENUM('event', 'task', 'birthday') NOT NULL,
    title VARCHAR(120) NOT NULL,
    record_date DATE NULL,
    start_time TIME NULL,
    end_time TIME NULL,
    description TEXT NULL,
    department VARCHAR(150) NULL,
    priority ENUM('normal', 'important', 'urgent') NULL DEFAULT 'normal',
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (record_id),
    UNIQUE KEY uq_calendar_record_code (record_code),
    KEY idx_calendar_date (record_date),
    KEY idx_calendar_type_date (record_type, record_date),
    KEY idx_calendar_completion (record_type, is_completed),
    KEY idx_birthday_month_day ((MONTH(record_date)), (DAY(record_date))),

    CONSTRAINT chk_calendar_record_fields CHECK (
        (record_type = 'event'
            AND record_date IS NOT NULL
            AND start_time IS NOT NULL
            AND end_time IS NOT NULL
            AND end_time > start_time
            AND priority IS NULL
            AND is_completed = FALSE)
        OR
        (record_type = 'task'
            AND start_time IS NULL
            AND end_time IS NULL
            AND department IS NULL
            AND priority IS NOT NULL)
        OR
        (record_type = 'birthday'
            AND record_date IS NOT NULL
            AND start_time IS NULL
            AND end_time IS NULL
            AND department IS NOT NULL
            AND priority IS NULL
            AND is_completed = FALSE)
    )
) ENGINE=InnoDB;

-- View for the calendar interface.
CREATE OR REPLACE VIEW calendar_records_view AS
SELECT
    record_id,
    record_code AS id,
    record_type AS type,
    title,
    record_date AS date,
    start_time AS startTime,
    end_time AS endTime,
    description,
    department,
    priority,
    is_completed AS completed,
    created_at AS createdAt,
    updated_at AS updatedAt
FROM calendar_records;

-- View for annual birthday listings.
CREATE OR REPLACE VIEW annual_birthdays_view AS
SELECT
    record_id,
    record_code AS id,
    title,
    record_date AS birthday_date,
    DATE_FORMAT(record_date, '%m-%d') AS birthday_month_day,
    department,
    created_at
FROM calendar_records
WHERE record_type = 'birthday';

-- Optional sample records (uncomment to test).
-- INSERT INTO calendar_records
-- (record_code, record_type, title, record_date, start_time, end_time,
--  description, department, priority)
-- VALUES
-- ('cal_sample_event_001', 'event', 'Monthly Staff Meeting',
--  '2026-12-15', '09:00:00', '10:00:00',
--  'Monthly company coordination meeting.', NULL, NULL),
-- ('cal_sample_task_001', 'task', 'Prepare Monthly Report',
--  '2026-12-20', NULL, NULL,
--  'Compile and review the monthly report.', NULL, 'important'),
-- ('cal_sample_birthday_001', 'birthday', 'Sample Employee',
--  '1998-12-25', NULL, NULL,
--  'Employee birthday.', 'Administration', NULL);

-- Helpful queries:
-- All records:
-- SELECT * FROM calendar_records_view ORDER BY date, startTime;
--
-- Events:
-- SELECT * FROM calendar_records_view WHERE type = 'event';
--
-- Tasks:
-- SELECT * FROM calendar_records_view WHERE type = 'task';
--
-- Incomplete tasks:
-- SELECT * FROM calendar_records_view
-- WHERE type = 'task' AND completed = FALSE;
--
-- Birthdays recurring in the current month:
-- SELECT * FROM annual_birthdays_view
-- WHERE MONTH(birthday_date) = MONTH(CURDATE())
-- ORDER BY DAY(birthday_date);
