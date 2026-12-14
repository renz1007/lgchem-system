-- LGChem Trading & Manufacturing Management System
-- Seed Data: 06_calendar_records
-- Target DBMS: MySQL 8.0+

USE lgchem_management;

INSERT IGNORE INTO calendar_records
    (record_code, record_type, title, record_date, start_time, end_time, description, department, priority, is_completed)
VALUES
    ('CAL-EVT-2026-001', 'event', 'Weekly Sales & Refilling Pipeline Sync', '2026-12-14', '09:00:00', '10:00:00', 'Review open quotations, approved POs, and weekly dispatch schedule.', 'Sales Department', 'important', FALSE),
    ('CAL-EVT-2026-002', 'event', 'Cavite Plant Fire Safety Inspection', '2026-12-16', '13:30:00', '15:30:00', 'On-site cylinder hydro-test and refilling line audit.', 'Accounting Department', 'urgent', FALSE),
    ('CAL-TSK-2026-001', 'task', 'Follow up Mangelese Construction PO', '2026-12-15', NULL, NULL, 'Confirm 50% DP bank transfer receipt with client.', 'Sales Department', 'important', FALSE),
    ('CAL-TSK-2026-002', 'task', 'Prepare Q4 Inventory Valuation Summary', '2026-12-18', NULL, NULL, 'Reconcile active fire extinguisher cylinder stock with General Ledger.', 'Accounting Department', 'normal', FALSE),
    ('CAL-BDY-2026-001', 'birthday', 'Clarissa C. Austria', '1990-12-20', NULL, NULL, 'Finance / Admin HR Birthday Celebrant', 'Admin Department', 'normal', FALSE);
