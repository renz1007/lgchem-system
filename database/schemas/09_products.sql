-- LG CHEM Trading and Manufacturing
-- Product Management Database
-- Compatible with MySQL 8.0+

CREATE DATABASE IF NOT EXISTS lgchem_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lgchem_management;

CREATE TABLE IF NOT EXISTS products (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    product_name VARCHAR(150) NOT NULL,
    sku VARCHAR(60) NOT NULL,
    category VARCHAR(80) NULL,
    unit VARCHAR(40) NOT NULL,
    cost_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    profit_margin DECIMAL(8,2) NOT NULL DEFAULT 0.00,
    selling_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    profit_per_item DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
    product_status ENUM('active','inactive') NOT NULL DEFAULT 'active',
    description VARCHAR(1500) NULL,
    product_image MEDIUMBLOB NULL,
    image_mime_type VARCHAR(30) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_products_sku (sku),
    KEY idx_products_name (product_name),
    KEY idx_products_category (category),
    KEY idx_products_status (product_status),
    KEY idx_products_stock (stock_quantity),

    CONSTRAINT chk_products_cost CHECK (cost_price >= 0),
    CONSTRAINT chk_products_margin CHECK (profit_margin >= 0),
    CONSTRAINT chk_products_price CHECK (selling_price >= 0),
    CONSTRAINT chk_products_profit CHECK (profit_per_item >= 0)
) ENGINE=InnoDB;

-- Lightweight list view: excludes image BLOB data for faster table loading.
CREATE OR REPLACE VIEW product_inventory AS
SELECT
    id,
    product_name AS name,
    sku,
    category,
    unit,
    cost_price AS cost,
    profit_margin AS margin,
    selling_price AS price,
    profit_per_item AS profit,
    stock_quantity AS stock,
    product_status AS status,
    description,
    created_at AS createdAt,
    updated_at AS updatedAt
FROM products;

-- Example: list products for the admin table.
-- SELECT * FROM product_inventory ORDER BY product_name;

-- Example: retrieve one product image.
-- SELECT product_image, image_mime_type FROM products WHERE id = 1;

-- Example: low-stock items (1 to 10 units).
-- SELECT * FROM product_inventory
-- WHERE stock > 0 AND stock <= 10
-- ORDER BY stock ASC;

-- Example: products that are out of stock.
-- SELECT * FROM product_inventory WHERE stock = 0;

-- IMPORTANT:
-- The uploaded HTML currently saves product records in browser localStorage
-- under "lgchem_admin_products". Importing this SQL creates the MySQL schema
-- only. To persist records in MySQL, connect the page to a server-side API
-- (for example PHP + PDO). Decode the browser's image data URL and store
-- its binary bytes in product_image; store its MIME type in image_mime_type.
-- Never connect to MySQL directly from browser JavaScript.
