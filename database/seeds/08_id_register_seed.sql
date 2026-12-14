-- LGChem Trading & Manufacturing Management System
-- Seed Data: 08_employee_id_register
-- Target DBMS: MySQL 8.0+

USE lgchem_management;

INSERT IGNORE INTO employee_id_register
    (record_code, employee_id, first_name, last_name, email, phone, nickname, account_role, profile_photo, photo_mime_type)
VALUES
    ('ID-2026-001', 'LGC-2026-001', 'Clarissa', 'Austria', 'clarissa.austria@gmail.com', '09171234501', 'Clarissa', 'Administrator', UNHEX('FFD8FFE000104A46494600010101004800480000FFD9'), 'image/jpeg'),
    ('ID-2026-002', 'LGC-2026-002', 'Raymark', 'Oronan', 'raymark.oronan@gmail.com', '09181234502', 'Raymark', 'Staff', UNHEX('FFD8FFE000104A46494600010101004800480000FFD9'), 'image/jpeg'),
    ('ID-2026-003', 'LGC-2026-003', 'Bryan', 'Cuellar', 'bryan.cuellar@gmail.com', '09191234503', 'Bryan', 'Staff', UNHEX('FFD8FFE000104A46494600010101004800480000FFD9'), 'image/jpeg'),
    ('ID-2026-004', 'LGC-2026-004', 'Terrence John', 'Manlapaz', 'terrence.manlapaz@gmail.com', '09201234504', 'Terrence', 'Staff', UNHEX('FFD8FFE000104A46494600010101004800480000FFD9'), 'image/jpeg'),
    ('ID-2026-005', 'LGC-2026-005', 'John Wayne', 'Landong', 'johnwayne.landong@gmail.com', '09211234505', 'Wayne', 'Staff', UNHEX('FFD8FFE000104A46494600010101004800480000FFD9'), 'image/jpeg');
