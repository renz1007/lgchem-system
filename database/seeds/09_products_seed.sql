-- LGChem Trading & Manufacturing Management System
-- Seed Data: 09_products
-- Target DBMS: MySQL 8.0+

USE lgchem_management;

INSERT IGNORE INTO products
    (product_name, sku, category, unit, cost_price, profit_margin, selling_price, profit_per_item, stock_quantity, product_status, description)
VALUES
    ('Fire Pro 10lbs Dry Chemical Extinguisher (Brand New)', 'LGC-DRY-10', 'Fire Extinguishers', 'unit', 1350.00, 33.33, 1800.00, 450.00, 48, 'active', 'Mono Ammonium Phosphate 10lbs brand new cylinder, BPS approved.'),
    ('Fire Pro 20lbs Dry Chemical Extinguisher (Brand New)', 'LGC-DRY-20', 'Fire Extinguishers', 'unit', 2400.00, 35.00, 3240.00, 840.00, 22, 'active', 'Heavy-duty 20lbs Dry Chemical unit for industrial & warehouse use.'),
    ('Fire Pro 10lbs CO2 Fire Extinguisher (Brand New)', 'LGC-CO2-10', 'Fire Extinguishers', 'unit', 3800.00, 31.58, 5000.00, 1200.00, 15, 'active', 'Carbon Dioxide clean agent extinguisher for electrical & server rooms.'),
    ('Fire Pro 10lbs AFFF Foam Extinguisher (Brand New)', 'LGC-AFFF-10', 'Fire Extinguishers', 'unit', 2100.00, 33.33, 2800.00, 700.00, 18, 'active', 'Aqueous Film Forming Foam extinguisher for Class A & B fires.'),
    ('Fire Pro 10lbs HCFC-123 Clean Agent (Brand New)', 'LGC-HCFC-10', 'Fire Extinguishers', 'unit', 7800.00, 28.21, 10000.00, 2200.00, 9, 'active', 'Non-residue clean agent fire extinguisher for sensitive electronics.'),
    ('Industrial Safety Helmet & Reflective Vest Kit', 'LGC-PPE-01', 'Safety & PPE', 'set', 420.00, 40.00, 588.00, 168.00, 65, 'active', 'ANSI-compliant hard hat with high-visibility safety vest.'),
    ('Fiberglass Fire Blanket (1.8m x 1.8m)', 'LGC-PPE-02', 'Safety & PPE', 'pc', 650.00, 38.46, 900.00, 250.00, 30, 'active', 'Quick-release wall-mounted emergency fire blanket.'),
    ('4-Channel HD CCTV & FDAS Starter Bundle', 'LGC-CCTV-04', 'CCTV & Alarms', 'kit', 9500.00, 31.58, 12500.00, 3000.00, 6, 'active', 'Includes 4 dome/bullet cameras, DVR, and smoke detector integration.');
