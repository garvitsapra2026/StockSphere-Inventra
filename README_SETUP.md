# StockSphere — integrated setup

This package connects the React frontend to the Spring Boot backend and the supplied MySQL inventory data.

## Important: which backend to run

The React frontend in `frontend/src/App.jsx` calls `http://localhost:8080/api`.
Therefore, run **`java-backend` (Spring Boot)**. Do not start `backend` (the optional Node API) for this setup: it uses a different database schema and API port.

## Database included

- Original uploaded dump: `database/inventory_database_original.sql`
- Reordered, import-ready database script: `database/setup_inventra.sql`

The project includes all **10 tables** from your SQL dump: `users`, `categories`, `suppliers`, `customers`, `products`, `purchases`, `purchase_items`, `sales`, `sale_items`, and `stock_movements`. The original dump is preserved unchanged as `database/inventory_database_source.sql`. The import-ready `database/setup_inventra.sql` recreates the same ten-table schema/data in foreign-key dependency order, then restores the views, triggers, function and stored procedures. The low-stock cursor procedure is retained. The supplied PDF is a reference summary and explicitly says it is not a full database export; use the `.sql` dump as the actual schema/data source.

**Warning:** `setup_inventra.sql` drops and recreates the project tables in `inventra`. Back up any existing `inventra` data before running it. It does not delete other databases.

The uploaded SQL dump contains these records:
- users: 3
- categories: 3
- suppliers: 3
- customers: 5
- products: 7
- purchases, purchase_items, sales, sale_items and stock_movements: 0 rows each

The initial product data totals 230 units and ₹918,500 inventory value (selling price × stock).

## Prerequisites

- MySQL Server 8.0+
- JDK 25 (the Maven project currently targets Java 25)
- Node.js and npm
- VS Code or IntelliJ IDEA

Verify Java and Node:
```powershell
java -version
node -v
npm -v
```

## 1. Import the database

1. Open MySQL Workbench and connect to your local MySQL Server.
2. Choose **File → Open SQL Script**.
3. Open `database/setup_inventra.sql` from this project.
4. Execute the whole script (lightning icon).
5. In a new query tab, verify:
```sql
USE inventra;
SELECT COUNT(*) AS products FROM products;       -- expected 7
SELECT COUNT(*) AS categories FROM categories;   -- expected 3
SELECT COUNT(*) AS customers FROM customers;     -- expected 5
SELECT COUNT(*) AS suppliers FROM suppliers;     -- expected 3
SELECT * FROM vw_product_details;
```

If MySQL Workbench reports an error, stop and resolve that error before starting the backend. Do not continue with a partially imported schema.

## 2. Configure and run Spring Boot backend

The backend reads connection settings from environment variables. The default database name is `inventra`, host `localhost`, port `3306`, and user `root`.

Open a **new PowerShell terminal**:
```powershell
cd path\to\StockSphere_Integrated_Ready\java-backend
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_NAME="inventra"
$env:DB_USER="root"
$env:DB_PASSWORD="YOUR_MYSQL_ROOT_PASSWORD"
.\mvnw.cmd spring-boot:run
```

Replace `YOUR_MYSQL_ROOT_PASSWORD` with the password for your local MySQL `root` user. Keep this terminal open.

If your MySQL root account has no password, run `$env:DB_PASSWORD=""` instead.

Check the backend in a browser:
- `http://localhost:8080/api/test` — expected JSON includes `"message":"Connected"` and `"database":"inventra"`.
- `http://localhost:8080/api/products` — expected 7 product records.
- `http://localhost:8080/api/categories` — expected 3 categories.

Do not put your real database password in source control.

## 3. Run React frontend

Open a **second PowerShell terminal**:
```powershell
cd path\to\StockSphere_Integrated_Ready\frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`.

The frontend is already configured to call `http://localhost:8080/api`; no frontend API URL change is needed.

## 4. Demo sign-in

The current login screen uses browser `localStorage` demo credentials; it does not authenticate against the MySQL `users` table. Database-backed login is not implemented in this version.

- Email: `shivam@stocksphere.io`
- Password: `password123`

The SQL database also contains user rows (`admin@inventra.com`, `rahul@inventra.com`, `priya@inventra.com`), but these are not the credentials used by the current React login form.

## 5. Expected dashboard data

After the backend reports `Connected` and the frontend reloads, the dashboard should show:
- Total Products: **7**
- Stock Units: **230**
- Inventory Value: **₹9,18,500.00**
- Low Stock: **1** (Headphones: 8 in stock, reorder level 10)

Products should include Laptop, Keyboard, Mouse, Monitor, Notebook, Headphones and Webcam.

## Troubleshooting

- `Access denied for user 'root'`: the `DB_PASSWORD` is wrong, or the MySQL username differs. Update `DB_USER` and `DB_PASSWORD`.
- `Communications link failure` / connection refused: start MySQL Server and confirm port `3306`.
- `Unknown database 'inventra'`: run `database/setup_inventra.sql`.
- Backend port 8080 already in use: stop the other process or change `server.port` and the `API_URL` in `frontend/src/App.jsx` to the same port.
- Frontend shows no records: first open `http://localhost:8080/api/test`, then `http://localhost:8080/api/products`. The products endpoint must return 7 rows before troubleshooting React.
- PowerShell blocks `npm.ps1`: use `npm.cmd install` and `npm.cmd run dev`.

Keep both terminals running: one for Spring Boot and one for Vite.
