import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pool from "./db.js";
dotenv.config();

const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

app.get("/api/health", asyncRoute(async (_req, res) => {
  const [rows] = await pool.query("SELECT DATABASE() AS databaseName, NOW() AS serverTime");
  res.json({ status: "ok", database: rows[0].databaseName, serverTime: rows[0].serverTime });
}));

app.get("/api/products", asyncRoute(async (_req, res) => {
  const [rows] = await pool.query(`
    SELECT p.product_id AS id, p.product_name AS name, p.sku,
           c.category_name AS category, p.unit_price AS price,
           p.stock_quantity AS stock, p.minimum_stock AS minStock
    FROM products p JOIN categories c ON c.category_id = p.category_id
    WHERE p.is_active = TRUE ORDER BY p.product_id DESC
  `);
  res.json(rows);
}));

app.post("/api/products", asyncRoute(async (req, res) => {
  const { name, sku, category = "Other", price, stock, minStock = 10 } = req.body;
  if (!name?.trim() || !sku?.trim() || !Number.isFinite(Number(price)) ||
      Number(price) < 0 || !Number.isInteger(Number(stock)) || Number(stock) < 0 ||
      !Number.isInteger(Number(minStock)) || Number(minStock) < 0) {
    return res.status(400).json({ error: "Enter valid product name, SKU, price, stock and minimum stock." });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [cats] = await connection.execute(
      "SELECT category_id FROM categories WHERE category_name = ?", [category.trim()]
    );
    let categoryId;
    if (cats.length) categoryId = cats[0].category_id;
    else {
      const [created] = await connection.execute(
        "INSERT INTO categories(category_name) VALUES (?)", [category.trim()]
      );
      categoryId = created.insertId;
    }
    const [result] = await connection.execute(
      `INSERT INTO products(product_name, sku, category_id, unit_price, stock_quantity, minimum_stock)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), sku.trim().toUpperCase(), categoryId, Number(price), Number(stock), Number(minStock)]
    );
    await connection.commit();
    const [rows] = await pool.execute(
      `SELECT p.product_id AS id, p.product_name AS name, p.sku, c.category_name AS category,
       p.unit_price AS price, p.stock_quantity AS stock, p.minimum_stock AS minStock
       FROM products p JOIN categories c ON c.category_id=p.category_id WHERE p.product_id=?`,
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "SKU already exists. Use a unique SKU." });
    throw error;
  } finally { connection.release(); }
}));

app.delete("/api/products/:id", asyncRoute(async (req, res) => {
  const [result] = await pool.execute("UPDATE products SET is_active=FALSE WHERE product_id=?", [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ error: "Product not found." });
  res.json({ message: "Product archived successfully." });
}));

app.get("/api/dashboard", asyncRoute(async (_req, res) => {
  const [rows] = await pool.query(`
    SELECT COUNT(*) AS totalProducts,
      COALESCE(SUM(stock_quantity),0) AS totalUnits,
      COALESCE(SUM(stock_quantity * unit_price),0) AS inventoryValue,
      SUM(stock_quantity <= minimum_stock) AS lowStockCount
    FROM products WHERE is_active=TRUE
  `);
  res.json(rows[0]);
}));

app.get("/api/reports/low-stock", asyncRoute(async (_req, res) => {
  const [rows] = await pool.query("SELECT * FROM vw_low_stock_products ORDER BY stock_quantity ASC");
  res.json(rows);
}));

app.get("/api/reports/inventory-value", asyncRoute(async (_req, res) => {
  const [rows] = await pool.query("SELECT fn_inventory_value() AS inventoryValue");
  res.json(rows[0]);
}));

app.get("/api/stock-movements", asyncRoute(async (_req, res) => {
  const [rows] = await pool.query(`
    SELECT sm.movement_id, p.product_name, p.sku, sm.movement_type,
           sm.quantity, sm.reference_note, sm.created_at
    FROM stock_movements sm JOIN products p ON p.product_id=sm.product_id
    ORDER BY sm.created_at DESC LIMIT 100
  `);
  res.json(rows);
}));

app.post("/api/stock-movements", asyncRoute(async (req, res) => {
  const { productId, movementType, quantity, note = null } = req.body;
  if (!Number.isInteger(Number(productId)) || !["IN","OUT"].includes(movementType) ||
      !Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
    return res.status(400).json({ error: "Provide productId, movementType IN/OUT and a positive integer quantity." });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [products] = await connection.execute(
      "SELECT stock_quantity FROM products WHERE product_id=? AND is_active=TRUE FOR UPDATE", [productId]
    );
    if (!products.length) { await connection.rollback(); return res.status(404).json({ error: "Product not found." }); }
    const current = products[0].stock_quantity;
    if (movementType === "OUT" && current < Number(quantity)) {
      await connection.rollback(); return res.status(409).json({ error: "Insufficient stock." });
    }
    const delta = movementType === "IN" ? Number(quantity) : -Number(quantity);
    await connection.execute("UPDATE products SET stock_quantity=stock_quantity+? WHERE product_id=?", [delta, productId]);
    await connection.execute(
      "INSERT INTO stock_movements(product_id,movement_type,quantity,reference_note) VALUES (?,?,?,?)",
      [productId,movementType,Number(quantity),note]
    );
    await connection.commit();
    res.status(201).json({ message: "Stock movement recorded." });
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.code === "ER_NO_SUCH_TABLE") return res.status(500).json({ error: "Database not initialized. Run database/schema.sql first." });
  res.status(500).json({ error: error.code === "ER_DUP_ENTRY" ? "Duplicate value." : "Internal server error." });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`StockSphere API running at http://localhost:${port}`));
