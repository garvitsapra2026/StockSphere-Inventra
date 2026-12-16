USE stocksphere;
DELIMITER $$

DROP FUNCTION IF EXISTS fn_inventory_value$$
CREATE FUNCTION fn_inventory_value()
RETURNS DECIMAL(14,2)
READS SQL DATA
BEGIN
  DECLARE total_value DECIMAL(14,2) DEFAULT 0;
  SELECT COALESCE(SUM(unit_price*stock_quantity),0)
    INTO total_value FROM products WHERE is_active=TRUE;
  RETURN total_value;
END$$

DROP PROCEDURE IF EXISTS sp_add_stock$$
CREATE PROCEDURE sp_add_stock(
  IN p_product_id BIGINT,
  IN p_quantity INT,
  IN p_note VARCHAR(255)
)
BEGIN
  IF p_quantity <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Quantity must be greater than zero';
  END IF;
  UPDATE products SET stock_quantity=stock_quantity+p_quantity
    WHERE product_id=p_product_id AND is_active=TRUE;
  IF ROW_COUNT()=0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Product not found or inactive';
  END IF;
  INSERT INTO stock_movements(product_id,movement_type,quantity,reference_note)
  VALUES(p_product_id,'IN',p_quantity,p_note);
END$$

DROP PROCEDURE IF EXISTS sp_low_stock_cursor_report$$
CREATE PROCEDURE sp_low_stock_cursor_report()
BEGIN
  DECLARE finished INT DEFAULT 0;
  DECLARE v_name VARCHAR(150);
  DECLARE v_stock INT;
  DECLARE v_min INT;
  DECLARE low_stock_cursor CURSOR FOR
    SELECT product_name,stock_quantity,minimum_stock
    FROM products WHERE is_active=TRUE AND stock_quantity<=minimum_stock;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET finished=1;

  DROP TEMPORARY TABLE IF EXISTS tmp_low_stock_report;
  CREATE TEMPORARY TABLE tmp_low_stock_report(
    product_name VARCHAR(150), current_stock INT, minimum_stock INT, shortage INT
  );
  OPEN low_stock_cursor;
  read_loop: LOOP
    FETCH low_stock_cursor INTO v_name,v_stock,v_min;
    IF finished=1 THEN LEAVE read_loop; END IF;
    INSERT INTO tmp_low_stock_report VALUES(v_name,v_stock,v_min,v_min-v_stock);
  END LOOP;
  CLOSE low_stock_cursor;
  SELECT * FROM tmp_low_stock_report ORDER BY shortage DESC;
END$$

DROP PROCEDURE IF EXISTS sp_complete_sale$$
CREATE PROCEDURE sp_complete_sale(IN p_invoice VARCHAR(40), IN p_product_id BIGINT,
                                  IN p_quantity INT, IN p_tax_rate DECIMAL(5,2))
BEGIN
  DECLARE v_price DECIMAL(12,2);
  DECLARE v_stock INT;
  DECLARE v_sale_id BIGINT;
  DECLARE v_subtotal DECIMAL(12,2);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;
  IF p_quantity<=0 OR p_tax_rate<0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid quantity or tax rate';
  END IF;
  START TRANSACTION;
  SELECT unit_price,stock_quantity INTO v_price,v_stock
    FROM products WHERE product_id=p_product_id AND is_active=TRUE FOR UPDATE;
  IF v_stock<p_quantity THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Insufficient stock';
  END IF;
  SET v_subtotal=v_price*p_quantity;
  INSERT INTO sales(invoice_no,subtotal,tax_amount,grand_total)
  VALUES(p_invoice,v_subtotal,v_subtotal*p_tax_rate/100,v_subtotal*(1+p_tax_rate/100));
  SET v_sale_id=LAST_INSERT_ID();
  INSERT INTO sale_items(sale_id,product_id,quantity,unit_price,line_total)
  VALUES(v_sale_id,p_product_id,p_quantity,v_price,v_subtotal);
  UPDATE products SET stock_quantity=stock_quantity-p_quantity WHERE product_id=p_product_id;
  INSERT INTO stock_movements(product_id,movement_type,quantity,reference_note)
  VALUES(p_product_id,'OUT',p_quantity,CONCAT('Sale ',p_invoice));
  COMMIT;
  SELECT v_sale_id AS saleId,v_subtotal AS subtotal,
         v_subtotal*p_tax_rate/100 AS taxAmount,
         v_subtotal*(1+p_tax_rate/100) AS grandTotal;
END$$

DROP TRIGGER IF EXISTS trg_product_low_stock_insert$$
CREATE TRIGGER trg_product_low_stock_insert
AFTER INSERT ON products FOR EACH ROW
BEGIN
  IF NEW.stock_quantity<=NEW.minimum_stock THEN
    INSERT INTO stock_alerts(product_id,alert_message)
    VALUES(NEW.product_id,CONCAT(NEW.product_name,' is at or below minimum stock.'));
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_product_stock_update$$
CREATE TRIGGER trg_product_stock_update
AFTER UPDATE ON products FOR EACH ROW
BEGIN
  IF NEW.stock_quantity<>OLD.stock_quantity THEN
    IF NEW.stock_quantity<=NEW.minimum_stock THEN
      INSERT INTO stock_alerts(product_id,alert_message)
      VALUES(NEW.product_id,CONCAT(NEW.product_name,' has low stock: ',NEW.stock_quantity));
    ELSE
      UPDATE stock_alerts SET is_resolved=TRUE,resolved_at=NOW()
      WHERE product_id=NEW.product_id AND is_resolved=FALSE;
    END IF;
  END IF;
END$$

DELIMITER ;
