CREATE DATABASE IF NOT EXISTS stocksphere;
USE stocksphere;

CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN','MANAGER','STAFF') NOT NULL DEFAULT 'STAFF',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  category_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  category_name VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS suppliers (
  supplier_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  supplier_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE,
  phone VARCHAR(25),
  address VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  product_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  product_name VARCHAR(150) NOT NULL,
  sku VARCHAR(50) NOT NULL UNIQUE,
  category_id BIGINT NOT NULL,
  supplier_id BIGINT NULL,
  unit_price DECIMAL(12,2) NOT NULL CHECK (unit_price >= 0),
  stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  minimum_stock INT NOT NULL DEFAULT 10 CHECK (minimum_stock >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_category FOREIGN KEY(category_id) REFERENCES categories(category_id),
  CONSTRAINT fk_product_supplier FOREIGN KEY(supplier_id) REFERENCES suppliers(supplier_id)
);

CREATE TABLE IF NOT EXISTS stock_movements (
  movement_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  product_id BIGINT NOT NULL,
  movement_type ENUM('IN','OUT','ADJUSTMENT') NOT NULL,
  quantity INT NOT NULL CHECK(quantity > 0),
  reference_note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_movement_product FOREIGN KEY(product_id) REFERENCES products(product_id)
);

CREATE TABLE IF NOT EXISTS stock_alerts (
  alert_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  product_id BIGINT NOT NULL,
  alert_message VARCHAR(255) NOT NULL,
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL,
  CONSTRAINT fk_alert_product FOREIGN KEY(product_id) REFERENCES products(product_id)
);

CREATE TABLE IF NOT EXISTS sales (
  sale_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  invoice_no VARCHAR(40) NOT NULL UNIQUE,
  sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('COMPLETED','CANCELLED') NOT NULL DEFAULT 'COMPLETED'
);

CREATE TABLE IF NOT EXISTS sale_items (
  sale_item_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  sale_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity INT NOT NULL CHECK(quantity > 0),
  unit_price DECIMAL(12,2) NOT NULL,
  line_total DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_item_sale FOREIGN KEY(sale_id) REFERENCES sales(sale_id),
  CONSTRAINT fk_item_product FOREIGN KEY(product_id) REFERENCES products(product_id)
);

CREATE INDEX idx_products_name ON products(product_name);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_movements_date ON stock_movements(created_at);
CREATE INDEX idx_sales_date ON sales(sale_date);

INSERT IGNORE INTO categories(category_name) VALUES
('Electronics'),('Stationery'),('Accessories'),('Furniture'),('Clothing'),('Other');

INSERT IGNORE INTO products(product_name,sku,category_id,unit_price,stock_quantity,minimum_stock)
SELECT 'Wireless Mouse','ELE-001',category_id,799,24,10 FROM categories WHERE category_name='Electronics';
INSERT IGNORE INTO products(product_name,sku,category_id,unit_price,stock_quantity,minimum_stock)
SELECT 'Mechanical Keyboard','ELE-002',category_id,2499,7,10 FROM categories WHERE category_name='Electronics';
INSERT IGNORE INTO products(product_name,sku,category_id,unit_price,stock_quantity,minimum_stock)
SELECT 'Notebook Pack','STA-001',category_id,199,45,15 FROM categories WHERE category_name='Stationery';
INSERT IGNORE INTO products(product_name,sku,category_id,unit_price,stock_quantity,minimum_stock)
SELECT 'USB-C Hub','ELE-003',category_id,1499,4,8 FROM categories WHERE category_name='Electronics';
INSERT IGNORE INTO products(product_name,sku,category_id,unit_price,stock_quantity,minimum_stock)
SELECT 'Water Bottle','ACC-001',category_id,499,18,5 FROM categories WHERE category_name='Accessories';

CREATE OR REPLACE VIEW vw_inventory_summary AS
SELECT p.product_id,p.product_name,p.sku,c.category_name,p.unit_price,p.stock_quantity,
       p.minimum_stock,(p.unit_price*p.stock_quantity) AS stock_value,
       CASE WHEN p.stock_quantity=0 THEN 'OUT OF STOCK'
            WHEN p.stock_quantity<=p.minimum_stock THEN 'LOW STOCK'
            ELSE 'IN STOCK' END AS stock_status
FROM products p JOIN categories c ON c.category_id=p.category_id
WHERE p.is_active=TRUE;

CREATE OR REPLACE VIEW vw_low_stock_products AS
SELECT product_id,product_name,sku,stock_quantity,minimum_stock
FROM products WHERE is_active=TRUE AND stock_quantity<=minimum_stock;
