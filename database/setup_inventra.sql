-- StockSphere database setup for the uploaded inventory_database.sql data.
-- Target database: inventra (MySQL 8.0+)
-- Import this file into MySQL Workbench. It recreates these project tables.
CREATE DATABASE IF NOT EXISTS inventra CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE inventra;

SET FOREIGN_KEY_CHECKS = 0;
DROP VIEW IF EXISTS vw_product_details;
DROP VIEW IF EXISTS vw_low_stock_products;
DROP TRIGGER IF EXISTS trg_after_purchase_item;
DROP TRIGGER IF EXISTS trg_after_sale_item;
DROP TABLE IF EXISTS purchase_items;
DROP TABLE IF EXISTS sale_items;
DROP TABLE IF EXISTS stock_movements;
DROP TABLE IF EXISTS purchases;
DROP TABLE IF EXISTS sales;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS suppliers;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  user_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(30) DEFAULT 'STAFF',
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE categories (
  category_id INT NOT NULL AUTO_INCREMENT,
  category_name VARCHAR(100) NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (category_id),
  UNIQUE KEY uq_categories_name (category_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE suppliers (
  supplier_id INT NOT NULL AUTO_INCREMENT,
  supplier_name VARCHAR(100) NOT NULL,
  contact_person VARCHAR(100) DEFAULT NULL,
  phone VARCHAR(15) DEFAULT NULL,
  email VARCHAR(100) DEFAULT NULL,
  address VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (supplier_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE customers (
  customer_id INT NOT NULL AUTO_INCREMENT,
  customer_name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) DEFAULT NULL,
  email VARCHAR(100) DEFAULT NULL,
  address VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (customer_id),
  UNIQUE KEY uq_customers_phone (phone),
  UNIQUE KEY uq_customers_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE products (
  product_id INT NOT NULL AUTO_INCREMENT,
  product_name VARCHAR(100) NOT NULL,
  category_id INT DEFAULT NULL,
  supplier_id INT DEFAULT NULL,
  purchase_price DECIMAL(10,2) NOT NULL,
  selling_price DECIMAL(10,2) NOT NULL,
  stock_quantity INT DEFAULT 0,
  reorder_level INT DEFAULT 10,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (product_id),
  KEY idx_products_category (category_id),
  KEY idx_products_supplier (supplier_id),
  KEY idx_products_name (product_name),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(category_id),
  CONSTRAINT fk_products_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id),
  CONSTRAINT chk_products_purchase CHECK (purchase_price >= 0),
  CONSTRAINT chk_products_selling CHECK (selling_price >= 0),
  CONSTRAINT chk_products_stock CHECK (stock_quantity >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE purchases (
  purchase_id INT NOT NULL AUTO_INCREMENT,
  supplier_id INT NOT NULL,
  user_id INT DEFAULT NULL,
  purchase_date TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_status VARCHAR(30) DEFAULT 'PENDING',
  PRIMARY KEY (purchase_id),
  KEY idx_purchases_supplier (supplier_id),
  KEY idx_purchases_user (user_id),
  CONSTRAINT fk_purchases_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id),
  CONSTRAINT fk_purchases_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT chk_purchases_total CHECK (total_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE sales (
  sale_id INT NOT NULL AUTO_INCREMENT,
  customer_name VARCHAR(100) DEFAULT NULL,
  user_id INT DEFAULT NULL,
  sale_date TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_method VARCHAR(30) DEFAULT NULL,
  customer_id INT DEFAULT NULL,
  PRIMARY KEY (sale_id),
  KEY idx_sales_user (user_id),
  KEY idx_sales_customer (customer_id),
  CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
  CONSTRAINT fk_sales_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT chk_sales_total CHECK (total_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE purchase_items (
  purchase_item_id INT NOT NULL AUTO_INCREMENT,
  purchase_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_cost DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (purchase_item_id),
  KEY idx_purchase_items_purchase (purchase_id),
  KEY idx_purchase_items_product (product_id),
  CONSTRAINT fk_purchase_items_purchase FOREIGN KEY (purchase_id) REFERENCES purchases(purchase_id),
  CONSTRAINT fk_purchase_items_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT chk_purchase_items_quantity CHECK (quantity > 0),
  CONSTRAINT chk_purchase_items_cost CHECK (unit_cost >= 0),
  CONSTRAINT chk_purchase_items_subtotal CHECK (subtotal >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE sale_items (
  sale_item_id INT NOT NULL AUTO_INCREMENT,
  sale_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (sale_item_id),
  KEY idx_sale_items_sale (sale_id),
  KEY idx_sale_items_product (product_id),
  CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id) REFERENCES sales(sale_id),
  CONSTRAINT fk_sale_items_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT chk_sale_items_quantity CHECK (quantity > 0),
  CONSTRAINT chk_sale_items_price CHECK (unit_price >= 0),
  CONSTRAINT chk_sale_items_subtotal CHECK (subtotal >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE stock_movements (
  movement_id INT NOT NULL AUTO_INCREMENT,
  product_id INT NOT NULL,
  user_id INT DEFAULT NULL,
  movement_type VARCHAR(20) NOT NULL,
  quantity INT NOT NULL,
  movement_date TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  remarks VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (movement_id),
  KEY idx_stock_movements_product (product_id),
  KEY idx_stock_movements_user (user_id),
  CONSTRAINT fk_stock_movements_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT fk_stock_movements_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT chk_stock_movement_type CHECK (movement_type IN ('IN','OUT','ADJUSTMENT')),
  CONSTRAINT chk_stock_movement_quantity CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- All rows present in the uploaded dump.
INSERT INTO users (user_id,name,email,password,role) VALUES
(1,'Admin','admin@inventra.com','admin123','ADMIN'),
(2,'Rahul','rahul@inventra.com','rahul123','STAFF'),
(3,'Priya','priya@inventra.com','priya123','STAFF');

INSERT INTO categories (category_id,category_name,description) VALUES
(1,'Electronics','Electronic devices and accessories'),
(2,'Accessories','Computer accessories'),
(3,'Stationery','Office and study supplies');

INSERT INTO suppliers (supplier_id,supplier_name,contact_person,phone,email,address) VALUES
(1,'Tech World','Amit Sharma','9876543210','tech@inventra.com','Chandigarh'),
(2,'Digital Solutions','Rohit Verma','9876543211','digital@inventra.com','Ludhiana'),
(3,'Office Mart','Neha Gupta','9876543212','office@inventra.com','Mohali');

INSERT INTO customers (customer_id,customer_name,phone,email,address) VALUES
(1,'Aman Sharma','9876500001','aman@gmail.com','Ludhiana'),
(2,'Simran Kaur','9876500002','simran@gmail.com','Chandigarh'),
(3,'Arjun Mehta','9876500003','arjun@gmail.com','Mohali'),
(4,'Karan Singh','9876500004','karan@gmail.com','Patiala'),
(5,'Neha Verma','9876500005','neha@gmail.com','Ludhiana');

INSERT INTO products
(product_id,product_name,category_id,supplier_id,purchase_price,selling_price,stock_quantity,reorder_level,created_at) VALUES
(1,'Laptop',1,1,40000.00,48100.00,15,5,'2026-12-13 10:10:08'),
(2,'Keyboard',2,1,500.00,800.00,30,10,'2026-12-13 10:10:08'),
(3,'Mouse',2,2,200.00,400.00,50,15,'2026-12-13 10:10:08'),
(4,'Monitor',1,2,7000.00,9000.00,12,5,'2026-12-13 10:10:08'),
(5,'Notebook',3,3,40.00,60.00,100,20,'2026-12-13 10:10:08'),
(6,'Headphones',1,1,1000.00,1500.00,8,10,'2026-12-13 10:10:08'),
(7,'Webcam',1,1,1200.00,1800.00,15,5,'2026-12-13 15:47:42');

-- Preserve the AUTO_INCREMENT next values from the supplied MySQL dump.
ALTER TABLE categories AUTO_INCREMENT = 6;
ALTER TABLE customers AUTO_INCREMENT = 8;
ALTER TABLE products AUTO_INCREMENT = 10;
ALTER TABLE purchase_items AUTO_INCREMENT = 3;
ALTER TABLE purchases AUTO_INCREMENT = 3;
ALTER TABLE sale_items AUTO_INCREMENT = 3;
ALTER TABLE sales AUTO_INCREMENT = 3;
ALTER TABLE stock_movements AUTO_INCREMENT = 9;
ALTER TABLE suppliers AUTO_INCREMENT = 6;
ALTER TABLE users AUTO_INCREMENT = 6;

-- The supplied dump contains no rows for purchases, purchase_items, sales,
-- sale_items, or stock_movements. Their tables are created empty as supplied.

CREATE OR REPLACE VIEW vw_low_stock_products AS
SELECT product_id, product_name, stock_quantity, reorder_level
FROM products
WHERE stock_quantity <= reorder_level;

CREATE OR REPLACE VIEW vw_product_details AS
SELECT p.product_id, p.product_name, c.category_name, s.supplier_name,
       p.selling_price, p.stock_quantity
FROM products p
LEFT JOIN categories c ON p.category_id = c.category_id
LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id;

DELIMITER $$
CREATE TRIGGER trg_after_purchase_item
AFTER INSERT ON purchase_items
FOR EACH ROW
BEGIN
  UPDATE products
  SET stock_quantity = stock_quantity + NEW.quantity
  WHERE product_id = NEW.product_id;

  INSERT INTO stock_movements (product_id,user_id,movement_type,quantity,remarks)
  SELECT NEW.product_id,p.user_id,'IN',NEW.quantity,'Stock increased after purchase'
  FROM purchases p WHERE p.purchase_id = NEW.purchase_id;
END$$

CREATE TRIGGER trg_after_sale_item
AFTER INSERT ON sale_items
FOR EACH ROW
BEGIN
  UPDATE products
  SET stock_quantity = stock_quantity - NEW.quantity
  WHERE product_id = NEW.product_id;

  INSERT INTO stock_movements (product_id,user_id,movement_type,quantity,remarks)
  SELECT NEW.product_id,s.user_id,'OUT',NEW.quantity,'Stock reduced after sale'
  FROM sales s WHERE s.sale_id = NEW.sale_id;
END$$

CREATE FUNCTION fn_calculate_total(p_quantity INT, p_price DECIMAL(10,2))
RETURNS DECIMAL(10,2)
DETERMINISTIC
BEGIN
  RETURN p_quantity * p_price;
END$$

CREATE PROCEDURE sp_add_product(
  IN p_name VARCHAR(100), IN p_category_id INT, IN p_supplier_id INT,
  IN p_purchase_price DECIMAL(10,2), IN p_selling_price DECIMAL(10,2),
  IN p_stock INT, IN p_reorder_level INT
)
BEGIN
  INSERT INTO products(product_name,category_id,supplier_id,purchase_price,
                       selling_price,stock_quantity,reorder_level)
  VALUES(p_name,p_category_id,p_supplier_id,p_purchase_price,p_selling_price,p_stock,p_reorder_level);
END$$

CREATE PROCEDURE sp_count_low_stock()
BEGIN
  DECLARE finished INT DEFAULT 0;
  DECLARE current_product_name VARCHAR(100);
  DECLARE low_stock_count INT DEFAULT 0;

  DECLARE low_stock_cursor CURSOR FOR
    SELECT product_name
    FROM products
    WHERE stock_quantity <= reorder_level;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET finished = 1;

  OPEN low_stock_cursor;
  read_loop: LOOP
    FETCH low_stock_cursor INTO current_product_name;
    IF finished = 1 THEN
      LEAVE read_loop;
    END IF;
    SET low_stock_count = low_stock_count + 1;
  END LOOP;
  CLOSE low_stock_cursor;

  SELECT low_stock_count AS total_low_stock_products;
END$$

CREATE PROCEDURE sp_error_demo()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SELECT 'An error occurred. It was handled!' AS error_message;
  END;
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This is a demo error';
END$$

CREATE PROCEDURE sp_search_product(IN p_id INT)
BEGIN
  SELECT * FROM products WHERE product_id = p_id;
END$$

CREATE PROCEDURE sp_show_products()
BEGIN
  SELECT product_id,product_name,selling_price,stock_quantity FROM products;
END$$
DELIMITER ;

-- Verify imported row counts:
SELECT 'users' AS table_name, COUNT(*) AS total_rows FROM users
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'suppliers', COUNT(*) FROM suppliers
UNION ALL SELECT 'customers', COUNT(*) FROM customers
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'purchases', COUNT(*) FROM purchases
UNION ALL SELECT 'purchase_items', COUNT(*) FROM purchase_items
UNION ALL SELECT 'sales', COUNT(*) FROM sales
UNION ALL SELECT 'sale_items', COUNT(*) FROM sale_items
UNION ALL SELECT 'stock_movements', COUNT(*) FROM stock_movements;
