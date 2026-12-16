# StockSphere – Inventory Management System

**StockSphere** (integrated with the **Inventra** relational database) is a full-stack, database-driven inventory and sales management system built to streamline product tracking, category organization, supplier and customer management, stock level monitoring, and transactional sales processing.

The application pairs a modern **React + Vite** dashboard interface with a **Spring Boot (Java 25)** REST API backed by **MySQL 8.0+**, while also preserving a modular **Node.js + Express** API option and comprehensive SQL scripts demonstrating core Relational Database Management System (RDBMS) concepts such as normalization, foreign keys, views, triggers, stored procedures, cursors, functions, and ACID transactions.

---

## 1. Problem Statement

Small and medium-sized retail and distribution businesses often rely on fragmented spreadsheets or manual registers to track inventory, supplier contacts, customer details, and daily sales. This manual approach leads to:

- Inaccurate stock counts and delayed visibility into low-stock or out-of-stock items.
- High risk of overselling products when concurrent sales occur without row-level locking.
- Disconnected records across products, categories, suppliers, customers, and sales invoices.
- Lack of automated audit trails for stock movements (`IN`, `OUT`, `ADJUSTMENT`) and real-time inventory valuation.

**StockSphere** solves these challenges by centralizing inventory, supplier, customer, and sales operations in a normalized MySQL database enforced by constraints, triggers, and transactional API endpoints.

---

## 2. Project Objectives

- Design and implement a normalized relational database schema (`inventra`) in MySQL with strict referential integrity and domain constraints.
- Automate stock quantity updates and stock movement logging via database triggers (`trg_after_sale_item`, `trg_after_purchase_item`).
- Prevent overselling and race conditions during sales using ACID database transactions and `SELECT ... FOR UPDATE` row-level locking.
- Provide an intuitive, responsive React web interface for managing products, categories, customers, suppliers, low-stock alerts, and multi-item sales.
- Demonstrate core DBMS concepts (joins, views, indexes, stored functions, stored procedures, cursors, error handlers, and DCL permissions) in a production-style architecture.

---

## 3. Features and Functionalities

### Application Modules (React Frontend + Spring Boot API)
- **Executive Dashboard:** Displays live KPIs including Total Products, Total Stock Units, Total Inventory Value (INR), Low-Stock Count, and a dedicated **Products to Restock** alert panel.
- **Product & Inventory Management:** Full CRUD operations (create, view, search, filter by category, edit, and delete products) with automatic SKU formatting (`INV-XXX`) and reorder-level monitoring.
- **Category Organization:** Groups inventory items by category (`Electronics`, `Accessories`, `Stationery`, etc.) with category-wise product filtering.
- **Transactional Sales Processing:** Multi-line sales checkout supporting registered customers or walk-in customers, payment method selection, stock availability checks, atomic row locking, and automatic stock deduction via database triggers.
- **Customer Directory:** Add, view, and delete customer records with phone, email, and address tracking.
- **Supplier Directory:** Add, view, and remove supplier records including contact person, phone, email, and location details.
- **Authentication UI:** Includes a responsive Sign-In / Sign-Up interface (`LoginPage.jsx`) with demo session handling via browser `localStorage`.

### Database & DBMS Capabilities
- **10 Relational Tables (`inventra` schema):** `users`, `categories`, `suppliers`, `customers`, `products`, `purchases`, `purchase_items`, `sales`, `sale_items`, and `stock_movements`.
- **Views:** `vw_low_stock_products` and `vw_product_details` for reusable inventory reporting.
- **Triggers:** `trg_after_purchase_item` and `trg_after_sale_item` automatically adjust product stock and insert audit entries into `stock_movements`.
- **Stored Procedures & Functions:** `fn_calculate_total`, `sp_add_product`, `sp_count_low_stock` (cursor + `NOT FOUND` handler), `sp_error_demo` (`SQLEXCEPTION` handler), `sp_search_product`, and `sp_show_products`.
- **Additional DBMS Reference Scripts (`database/schema.sql`, `database/procedures.sql`, `database/permissions.sql`):** Demonstrates `fn_inventory_value()`, `sp_complete_sale`, `sp_add_stock`, `sp_low_stock_cursor_report`, `stock_alerts` triggers, and DCL (`CREATE USER`, `GRANT`, `REVOKE`).

---

## 4. Technologies and Tools Used

| Layer | Technologies & Libraries |
| :--- | :--- |
| **Frontend** | React 19 (`^19.3.1`), Vite 8 (`^8.3.5`), Modern CSS3, JavaScript (ES Modules) |
| **Primary Backend** | Java 25, Spring Boot `4.2.0` (`spring-boot-starter-webmvc`, `spring-boot-starter-jdbc`), Maven Wrapper (`mvnw`) |
| **Database** | MySQL 8.0+, `mysql-connector-j`, MySQL Workbench |
| **Optional/Legacy Backend** | Node.js 18+, Express (`^4.21.2`), `mysql2` (`^3.12.0`), `cors`, `dotenv`, `nodemon` |
| **Version Control & Tools** | Git, GitHub, VS Code / IntelliJ IDEA |

---

## 5. Project Architecture

StockSphere follows a **three-tier client–server architecture**:

```text
+-----------------------------------+
|        React + Vite Frontend      |
|   (http://localhost:5173)         |
|  Dashboard, Products, Categories, |
|  Sales, Customers, Suppliers      |
+-----------------+-----------------+
                  | REST / JSON (HTTP)
                  v
+-----------------------------------+
|     Spring Boot REST Backend      |
|   (http://localhost:8080/api)     |
|  DatabaseController (JdbcTemplate |
|  & @Transactional Sales Engine)   |
+-----------------+-----------------+
                  | JDBC (MySQL Connector/J)
                  v
+-----------------------------------+
|        MySQL 8.0+ Database        |
|        Schema: `inventra`         |
|  10 Tables, Views, Triggers,      |
|  Stored Procedures & Functions    |
+-----------------------------------+
```

> **Note:** An optional legacy Express API (`backend/`) targeting the `stocksphere` schema on port `5000` is also included in the repository for standalone Node.js DBMS demonstrations. The primary React frontend (`frontend/src/App.jsx`) communicates with the Spring Boot API at `http://localhost:8080/api`.

---

## 6. Folder Structure

```text
StockSphere_Inventra_Integrated/
├── database/
│   ├── setup_inventra.sql                     # Primary import-ready MySQL setup script (`inventra` schema)
│   ├── inventory_database_source.sql          # Preserved original SQL dump
│   ├── inventory_database_original.sql        # Original uploaded SQL dump backup
│   ├── Inventra_Database_SQL_13_Dec_2026.pdf  # Database SQL reference summary PDF
│   ├── schema.sql                             # Alternate `stocksphere` schema for Express backend
│   ├── procedures.sql                         # Stored procedures, functions, triggers for `stocksphere`
│   ├── permissions.sql                        # DCL demonstration script (CREATE USER, GRANT, REVOKE)
│   └── ER_DIAGRAM.md                          # Mermaid ER diagram documentation
├── java-backend/
│   ├── .mvn/wrapper/                          # Maven Wrapper configuration
│   ├── src/
│   │   ├── main/java/com/stocksphere/backend/
│   │   │   ├── BackendApplication.java        # Spring Boot entry point & CORS config
│   │   │   └── DatabaseController.java        # REST API endpoints & transactional sale logic
│   │   ├── main/resources/
│   │   │   └── application.properties         # Environment-driven MySQL datasource config
│   │   └── test/java/com/stocksphere/backend/
│   │       └── BackendApplicationTests.java     # Spring Boot context load test
│   ├── mvnw / mvnw.cmd                        # Maven Wrapper executables
│   └── pom.xml                                # Spring Boot 4.2.0 / Java 25 dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LoginPage.jsx                  # Demo sign-in / registration screen
│   │   │   └── LoginPage.css                  # Login screen styles
│   │   ├── App.jsx                            # Main React SPA (Dashboard, Products, Sales, etc.)
│   │   ├── main.jsx                           # React root mount
│   │   └── style.css                          # Application stylesheet
│   ├── .env.example                           # Example frontend environment configuration
│   ├── index.html                             # Vite entry HTML
│   ├── project.html                           # Standalone prototype reference HTML
│   ├── package.json                           # React & Vite dependencies
│   └── package-lock.json                      # Dependency lockfile
├── backend/                                   # Optional legacy Node.js + Express API (`stocksphere` schema)
│   ├── .env.example                           # Example environment variables for Express API
│   ├── db.js                                  # MySQL connection pool
│   ├── server.js                              # Express REST routes
│   └── package.json                           # Node.js dependencies
├── .gitignore                                 # Git exclusion rules
├── README.md                                  # Project documentation
└── README_SETUP.md                            # Quick-start integration guide
```

---

## 7. Database Information and Setup Instructions

### Primary Database (`inventra` Schema — Used by Spring Boot & React)

The primary database script `database/setup_inventra.sql` creates the `inventra` database in dependency order with 10 tables and initial seed records (3 users, 3 categories, 3 suppliers, 5 customers, and 7 products totaling 230 units and ₹9,18,500.00 in selling inventory value).

1. Open **MySQL Workbench** (or the `mysql` CLI) and connect to your local MySQL 8.0+ server.
2. Open and execute **`database/setup_inventra.sql`**.
3. Verify the installation by running:

```sql
USE inventra;
SELECT COUNT(*) AS products FROM products;       -- Expected: 7
SELECT COUNT(*) AS categories FROM categories;   -- Expected: 3
SELECT COUNT(*) AS customers FROM customers;     -- Expected: 5
SELECT COUNT(*) AS suppliers FROM suppliers;     -- Expected: 3
SELECT * FROM vw_product_details;
```

> **Warning:** `setup_inventra.sql` drops and recreates the `inventra` tables listed in the script. Back up any existing `inventra` database data before executing it.

### Alternate Database (`stocksphere` Schema — Optional Node.js Backend)
If testing the legacy Node.js backend in `backend/`, execute `database/schema.sql`, followed by `database/procedures.sql` (and optionally `database/permissions.sql` after updating its placeholder password).

---

## 8. Installation Prerequisites

Ensure the following tools are installed on your system before running the project:

- **MySQL Server 8.0+** (and MySQL Workbench recommended)
- **Java Development Kit (JDK) 25** (configured for `java-backend/pom.xml`)
- **Node.js 18+** and **npm**
- **Git** (for version control)
- **IDE:** VS Code or IntelliJ IDEA

Verify installations in a terminal:

```powershell
java -version
node -v
npm -v
mysql --version
```

---

## 9. Step-by-Step Instructions to Run the Project

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd StockSphere_Inventra_Integrated
   ```
2. **Initialize the MySQL database** by running `database/setup_inventra.sql` in MySQL Workbench or CLI.
3. **Start the Spring Boot backend** (Terminal 1 — see Section 10).
4. **Start the React frontend** (Terminal 2 — see Section 10).
5. **Open the application** in your browser at `http://localhost:5173`.
6. **Sign in using the demo UI credentials:**
   - **Email:** `shivam@stocksphere.io`
   - **Password:** `password123`
   *(Note: The current React login screen uses browser `localStorage` demo authentication; database-backed login against the MySQL `users` table is planned for a future release.)*

---

## 10. Frontend and Backend Setup

### A. Spring Boot Backend (`java-backend/`) — Primary API

The Spring Boot backend reads database connection properties from environment variables (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`).

Open a **PowerShell** terminal:

```powershell
cd java-backend
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_NAME="inventra"
$env:DB_USER="root"
$env:DB_PASSWORD="YOUR_MYSQL_PASSWORD"
.\mvnw.cmd spring-boot:run
```

*(On macOS/Linux, export the environment variables and run `./mvnw spring-boot:run`.)*

Verify the backend is running and connected:
- Health & DB check: `http://localhost:8080/api/test` → `{"message":"Connected","database":"inventra"}`
- Products endpoint: `http://localhost:8080/api/products`
- Categories endpoint: `http://localhost:8080/api/categories`

### B. React Frontend (`frontend/`)

Open a **second terminal**:

```powershell
cd frontend
npm install
npm run dev
```

Open the local Vite URL printed in the terminal (default: `http://localhost:5173`).

### C. Optional Legacy Express Backend (`backend/`)

*(Only required if running the standalone `stocksphere` Node.js demonstration instead of `java-backend`)*:

```powershell
cd backend
copy .env.example .env
# Edit .env with your local MySQL password
npm install
npm run dev
```

---

## 11. Screenshots

> *Add screenshots of the running application here before final academic submission or portfolio publication.*

| Screen | Preview |
| :--- | :--- |
| **Login Screen** | `<!-- Add screenshot: docs/screenshots/login.png -->` |
| **Dashboard & KPIs** | `<!-- Add screenshot: docs/screenshots/dashboard.png -->` |
| **Products Inventory** | `<!-- Add screenshot: docs/screenshots/products.png -->` |
| **Sales Checkout** | `<!-- Add screenshot: docs/screenshots/sales.png -->` |
| **Database ER Diagram** | See [database/ER_DIAGRAM.md](database/ER_DIAGRAM.md) |

---

## 12. Team Contributions

| Team Member | Role | Key Contributions |
| :--- | :--- | :--- |
| **Member 1** *(Placeholder)* | Database Architect | Schema design, normalization, triggers, stored procedures, views, and `setup_inventra.sql` integration |
| **Member 2** *(Placeholder)* | Backend Developer | Spring Boot REST controllers, `JdbcTemplate` queries, transactional sales locking, and CORS setup |
| **Member 3** *(Placeholder)* | Frontend Developer | React SPA components, dashboard analytics, CRUD modals, and responsive UI styling |
| **Member 4** *(Placeholder)* | QA & Documentation | API/database integration testing, ER diagramming, project documentation, and GitHub deployment |

---

## 13. Future Enhancements

- **Database-Backed Authentication & RBAC:** Connect `LoginPage.jsx` to the MySQL `users` table with BCrypt password hashing and JWT/session-based role authorization (`ADMIN`, `STAFF`).
- **Purchase Order & Stock Restocking UI:** Expose the existing `purchases` and `purchase_items` tables in the frontend to record supplier restocking orders directly.
- **Stock Movement Audit Viewer:** Add a dedicated frontend screen to inspect `stock_movements` history (`IN`, `OUT`, `ADJUSTMENT`) with date-range filters.
- **Automated Low-Stock Notifications & Export:** Export inventory and sales reports to PDF/CSV and trigger email or webhook alerts when stock drops below `reorder_level`.
- **Unit & Integration Test Suite:** Expand `BackendApplicationTests.java` and add React component tests for automated CI/CD verification.
