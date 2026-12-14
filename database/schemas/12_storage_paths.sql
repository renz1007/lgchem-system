-- LG CHEM Trading and Manufacturing Management System
-- Laravel Storage Disk Path Extensions (run after 04, 07, 08, 09)
-- Target DBMS: MySQL 8.0+

USE lgchem_management;

-- 1. Documents (07_documents.sql): store files on Laravel Storage disk
--    instead of requiring inline LONGBLOB bytes.
ALTER TABLE documents
    ADD COLUMN storage_path VARCHAR(500) NULL AFTER stored_filename,
    MODIFY COLUMN file_content LONGBLOB NULL;

-- 2. Announcement attachments (04_announcements.sql)
ALTER TABLE announcement_attachments
    ADD COLUMN storage_path VARCHAR(500) NULL AFTER file_name,
    MODIFY COLUMN file_data LONGBLOB NULL;

-- 3. Employee ID Register photos (08_id_register.sql)
ALTER TABLE employee_id_register
    ADD COLUMN storage_path VARCHAR(500) NULL AFTER photo_mime_type,
    MODIFY COLUMN profile_photo MEDIUMBLOB NULL;

-- 4. Product images (09_products.sql)
ALTER TABLE products
    ADD COLUMN storage_path VARCHAR(500) NULL AFTER image_mime_type;
