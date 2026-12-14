-- LGChem Trading & Manufacturing Management System
-- Seed Data: 10_department_records
-- Target DBMS: MySQL 8.0+

USE lgchem_management;

INSERT IGNORE INTO department_records
    (record_id, portal_key, division, title, category, reference_no, amount, status, record_date, notes, metadata)
VALUES
    -- Accounting Portal
    (
        'seed-acc-ar-001',
        'accounting',
        'Accounts Receivable (AR)',
        'ABC Industrial Corp. — Dry Chemical Batch',
        'Fire Extinguishers',
        'AR-2026-001',
        148500.00,
        'Pending',
        '2026-12-10',
        '25 units 10lbs ABC + brackets, 30-day terms',
        JSON_OBJECT('counterparty', 'ABC Industrial Corp.', 'dueDate', '2027-01-09', 'paidAmount', 0, 'agingBucket', 'Current')
    ),
    (
        'seed-acc-ap-001',
        'accounting',
        'Accounts Payable (AP)',
        'Metro Cylinder Supply — Valve & Shell Restock',
        'Raw Materials',
        'AP-2026-014',
        84000.00,
        'Posted',
        '2026-12-08',
        'Monthly cylinder shell replenishment',
        JSON_OBJECT('counterparty', 'Metro Cylinder Supply', 'dueDate', '2026-12-28', 'paidAmount', 42000, 'agingBucket', 'Current')
    ),

    -- Sales Portal
    (
        'seed-sal-ae-001',
        'sales',
        'Closing & Opportunity Management (Account Executives)',
        'Mangelese Construction — 45 Units 10lbs Dry Chemical',
        'Quotation',
        'Q-CD-LGC-26-208rev.1',
        81000.00,
        'Quoted',
        '2026-12-02',
        '50% DP & 50% UD; free delivery within Metro Manila',
        JSON_OBJECT(
            'accountName', 'Mangelese Construction Corporation',
            'attnPerson', 'Mr. Saturnino Mangaoang',
            'clientLocation', 'BLK 24 Lot 6 Papaya St., Golden Acres, Talon Singko, Las Pinas City',
            'clientMobile', '09998829088',
            'clientEmail', 'sat_956@yahoo.com.ph',
            'dealStage', 'Proposal / Quote',
            'winProbability', 50,
            'channel', 'Direct / Enterprise',
            'quoteLocked', TRUE
        )
    ),
    (
        'seed-sal-am-001',
        'sales',
        'Account Management & Customer Success',
        'Lee & Choi — 10lbs & 20lbs Dry Chemical Refilling',
        'Renewal',
        'Q-CD-LGC-25-0122',
        9500.00,
        'Approved',
        '2026-12-09',
        '9 units 10lbs + 5 units 20lbs Dry Chemical refilling',
        JSON_OBJECT(
            'accountName', 'Lee & Choi',
            'attnPerson', 'Ms. Angelica',
            'clientLocation', 'Lot 11, Blk, Ph 2 Cavite Economic Zone, Rosario, Cavite',
            'clientEmail', 'angelicarossramos@gmail.com',
            'dealStage', 'Closed Won',
            'winProbability', 100,
            'channel', 'Direct / Enterprise',
            'quoteLocked', TRUE
        )
    ),

    -- After-Sales Portal
    (
        'seed-afs-ref-001',
        'after-sales',
        'Repairs, Refilling & Maintenance',
        'Northport Logistics — Annual 20-Unit Refilling',
        'Refilling & Recharging',
        'SVC-2026-041',
        22000.00,
        'In Progress',
        '2026-12-11',
        'Hydro-test and Mono Ammonium Phosphate recharge',
        JSON_OBJECT('customerName', 'Northport Logistics Inc.', 'orderRef', 'AM-2026-001', 'priority', 'High', 'slaDueDate', '2026-12-18', 'assignedTech', 'M. Santos')
    ),

    -- Credit & Collection Portal
    (
        'seed-cc-col-001',
        'credit-collection',
        'Soft Collections (1-30 Days)',
        'Harbor Industrial Park — Invoice #INV-2026-098',
        'Past Due (1-30 Days)',
        'COL-2026-019',
        120000.00,
        'Follow-Up Sent',
        '2026-12-01',
        'Reminder email and statement of account sent',
        JSON_OBJECT('clientName', 'Harbor Industrial Park', 'creditLimit', 500000, 'utilizedAmount', 120000, 'creditTerm', 'Net 30', 'dueDate', '2026-12-05', 'lastFollowUp', '2026-12-10')
    );
