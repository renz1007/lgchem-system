-- LG CHEM Trading and Manufacturing Management System
-- Database schema for the uploaded "admin-Documents_sales and accounting.html"
-- Target: MySQL 8.0+ / MariaDB 10.5+
-- Import this file using phpMyAdmin or the MySQL command line.

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

-- 1. Document categories shown in the HTML page.
CREATE TABLE IF NOT EXISTS document_categories (
    category_id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
    category_key VARCHAR(30) NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    display_order TINYINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (category_id),
    UNIQUE KEY uq_document_categories_key (category_key),
    UNIQUE KEY uq_document_categories_name (category_name)
) ENGINE=InnoDB;

-- 2. The 23 document types defined in the uploaded HTML.
CREATE TABLE IF NOT EXISTS document_types (
    document_type_id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    category_id TINYINT UNSIGNED NOT NULL,
    document_type_name VARCHAR(150) NOT NULL,
    description VARCHAR(500) NOT NULL,
    display_order TINYINT UNSIGNED NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (document_type_id),
    UNIQUE KEY uq_document_type_per_category (category_id, document_type_name),
    KEY idx_document_types_category (category_id),
    CONSTRAINT fk_document_types_category
      FOREIGN KEY (category_id) REFERENCES document_categories(category_id)
      ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 3. Uploaded files. The LONGBLOB stores the actual file bytes.
-- Keep file content in this table (not only the browser IndexedDB)
-- when the page is connected to a server-side upload API.
CREATE TABLE IF NOT EXISTS documents (
    document_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    document_type_id SMALLINT UNSIGNED NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) DEFAULT NULL,
    mime_type VARCHAR(150) NOT NULL DEFAULT 'application/octet-stream',
    file_extension VARCHAR(20) DEFAULT NULL,
    file_size_bytes BIGINT UNSIGNED NOT NULL,
    file_content LONGBLOB NOT NULL,
    uploaded_by BIGINT UNSIGNED DEFAULT NULL,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (document_id),
    KEY idx_documents_type (document_type_id),
    KEY idx_documents_uploaded_at (uploaded_at),
    KEY idx_documents_filename (original_filename),
    CONSTRAINT fk_documents_document_type
      FOREIGN KEY (document_type_id) REFERENCES document_types(document_type_id)
      ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_documents_file_size
      CHECK (file_size_bytes <= 26214400)
) ENGINE=InnoDB;

-- 4. Optional audit trail for uploads and deletions.
CREATE TABLE IF NOT EXISTS document_activity (
    activity_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    document_id BIGINT UNSIGNED DEFAULT NULL,
    action ENUM('UPLOAD','DELETE','DOWNLOAD','PREVIEW') NOT NULL,
    actor_label VARCHAR(150) DEFAULT NULL,
    activity_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    details VARCHAR(500) DEFAULT NULL,
    PRIMARY KEY (activity_id),
    KEY idx_document_activity_document (document_id),
    KEY idx_document_activity_date (activity_at),
    CONSTRAINT fk_document_activity_document
      FOREIGN KEY (document_id) REFERENCES documents(document_id)
      ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- Seed categories (safe to re-run).
INSERT INTO document_categories (category_key, category_name, display_order)
VALUES
 ('sales', 'Sales', 1),
 ('source', 'Source Documents', 2),
 ('journals', 'Books of Original Entry', 3),
 ('ledgers', 'Ledgers & Summary', 4),
 ('statements', 'Financial Statements', 5)
ON DUPLICATE KEY UPDATE
 category_name = VALUES(category_name),
 display_order = VALUES(display_order);

-- Seed the 23 document types and their descriptions from the HTML.
INSERT INTO document_types
 (category_id, document_type_name, description, display_order)
SELECT c.category_id, seed.document_type_name, seed.description, seed.display_order
FROM (
 SELECT 'sales' category_key, 'Sales Quotation' document_type_name, 'Customer quotations and proposed pricing.' description, 1 display_order
 UNION ALL SELECT 'sales', 'Sales Order', 'Confirmed customer sales orders.', 2
 UNION ALL SELECT 'sales', 'Delivery Receipt', 'Proof of goods delivered to customers.', 3
 UNION ALL SELECT 'sales', 'Sales Invoice', 'Customer billing and sales invoices.', 4
 UNION ALL SELECT 'sales', 'Official Receipt', 'Payment receipts and acknowledgements.', 5
 UNION ALL SELECT 'source', 'Purchase Order', 'Orders issued to suppliers.', 1
 UNION ALL SELECT 'source', 'Supplier Invoice', 'Invoices received from suppliers.', 2
 UNION ALL SELECT 'source', 'Receiving Report', 'Records of received goods and materials.', 3
 UNION ALL SELECT 'source', 'Disbursement Voucher', 'Supporting documents for payments.', 4
 UNION ALL SELECT 'source', 'Collection Receipt', 'Records supporting customer collections.', 5
 UNION ALL SELECT 'journals', 'Sales Journal', 'Chronological record of credit sales.', 1
 UNION ALL SELECT 'journals', 'Purchases Journal', 'Chronological record of credit purchases.', 2
 UNION ALL SELECT 'journals', 'Cash Receipts Journal', 'Records of cash received.', 3
 UNION ALL SELECT 'journals', 'Cash Disbursements Journal', 'Records of cash payments.', 4
 UNION ALL SELECT 'ledgers', 'General Ledger', 'Main ledger accounts and balances.', 1
 UNION ALL SELECT 'ledgers', 'Accounts Receivable Ledger', 'Customer balances and transactions.', 2
 UNION ALL SELECT 'ledgers', 'Accounts Payable Ledger', 'Supplier balances and transactions.', 3
 UNION ALL SELECT 'ledgers', 'Inventory Ledger', 'Stock movement and inventory balances.', 4
 UNION ALL SELECT 'statements', 'Trial Balance', 'List of ledger account balances.', 1
 UNION ALL SELECT 'statements', 'Income Statement', 'Revenue, expenses, and net income.', 2
 UNION ALL SELECT 'statements', 'Balance Sheet', 'Assets, liabilities, and equity.', 3
 UNION ALL SELECT 'statements', 'Cash Flow Statement', 'Cash inflows and outflows.', 4
 UNION ALL SELECT 'statements', 'Statement of Changes in Equity', 'Movements in owners'' equity.', 5
) AS seed
JOIN document_categories c ON c.category_key = seed.category_key
ON DUPLICATE KEY UPDATE
 description = VALUES(description),
 display_order = VALUES(display_order);

-- 5. View used by the dashboard to show file counts per document type.
CREATE OR REPLACE VIEW document_type_summary AS
SELECT
    c.category_key,
    c.category_name,
    t.document_type_id,
    t.document_type_name,
    t.description,
    COUNT(d.document_id) AS uploaded_file_count
FROM document_categories c
JOIN document_types t ON t.category_id = c.category_id
LEFT JOIN documents d ON d.document_type_id = t.document_type_id
WHERE t.is_active = TRUE
GROUP BY
    c.category_key, c.category_name, t.document_type_id,
    t.document_type_name, t.description, t.display_order
ORDER BY c.display_order, t.display_order;

-- Useful queries:
-- SELECT * FROM document_type_summary;
-- SELECT d.document_id, d.original_filename, d.mime_type, d.file_size_bytes,
--        d.uploaded_at, t.document_type_name, c.category_name
-- FROM documents d
-- JOIN document_types t ON t.document_type_id = d.document_type_id
-- JOIN document_categories c ON c.category_id = t.category_id
-- ORDER BY d.uploaded_at DESC;
--
-- Download file bytes in an application using:
-- SELECT original_filename, mime_type, file_content
-- FROM documents WHERE document_id = ?;

-- SECURITY / IMPLEMENTATION NOTES:
-- * The uploaded HTML currently uses browser IndexedDB, not MySQL.
-- * Importing this SQL creates the database structure and seeds the 5 categories
--   and 23 document types; it does not migrate files already stored in a browser.
-- * To make uploads shared across company users, connect the page to a backend
--   (for example PHP + PDO) that inserts file bytes into documents.file_content.
-- * Enforce authentication and authorization on every upload, preview, download,
--   and delete endpoint. Never expose database credentials in browser JavaScript.
-- * The HTML enforces a 25 MB per-file limit; configure PHP/web-server upload
--   limits accordingly if PHP is used.
