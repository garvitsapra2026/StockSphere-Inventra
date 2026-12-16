
import React, { useEffect, useMemo, useState } from "react";
import LoginPage from "./components/LoginPage.jsx";

const API_URL = "http://localhost:8080/api";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed (${response.status})`);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

const emptyProductForm = {
  name: "",
  category: "",
  price: "",
  stock: "",
  minStock: "10",
};

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("stocksphere_auth_user")) || null;
    } catch {
      return null;
    }
  });

  const [page, setPage] = useState("Dashboard");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [sales, setSales] = useState([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [modal, setModal] = useState("");

  // Product editing state
  const [editingProductId, setEditingProductId] = useState(null);

  const [productForm, setProductForm] = useState(emptyProductForm);

  const [customerForm, setCustomerForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });

  const [supplierForm, setSupplierForm] = useState({
    name: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
  });

  const [saleForm, setSaleForm] = useState({
    customerId: "",
    paymentMethod: "Cash",
    productId: "",
    quantity: "1",
  });

  const [saleLines, setSaleLines] = useState([]);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  }

  // Load all database records
  async function loadAll() {
    setLoading(true);

    try {
      const [p, c, cu, su, sa] = await Promise.all([
        apiRequest("/products"),
        apiRequest("/categories"),
        apiRequest("/customers"),
        apiRequest("/suppliers"),
        apiRequest("/sales"),
      ]);

      setProducts(p || []);
      setCategories(c || []);
      setCustomers(cu || []);
      setSuppliers(su || []);
      setSales(sa || []);

      setProductForm((old) => ({
        ...old,
        category: old.category || c?.[0]?.name || "",
      }));
    } catch (error) {
      console.error("Database loading error:", error);
      notify(`Could not load database records: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  // Login and logout
  function handleLogin(user, remember = true) {
    setCurrentUser(user);

    if (remember) {
      localStorage.setItem("stocksphere_auth_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("stocksphere_auth_user");
    }
  }

  function handleLogout() {
    localStorage.removeItem("stocksphere_auth_user");
    setCurrentUser(null);
    setPage("Dashboard");
  }

  // Dashboard calculations
  const lowStock = products.filter(
    (p) => Number(p.stock) <= Number(p.minStock)
  );

  const totalUnits = products.reduce(
    (sum, p) => sum + Number(p.stock || 0),
    0
  );

  const inventoryValue = products.reduce(
    (sum, p) => sum + Number(p.price || 0) * Number(p.stock || 0),
    0
  );

  // Product search and category filter
  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((p) => {
      const matchesText =
        String(p.name || "").toLowerCase().includes(term) ||
        String(p.sku || "").toLowerCase().includes(term);

      const matchesCategory =
        categoryFilter === "All categories" ||
        p.category === categoryFilter;

      return matchesText && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  const pageDescriptions = {
    Dashboard: "A summary of your current inventory.",
    Products: "View and manage the products in your inventory.",
    Categories: "Products grouped by category.",
    Sales: "Record sales and review previous transactions.",
    Customers: "Manage customer contact details.",
    Suppliers: "Manage supplier contact details.",
  };

  function openPage(next) {
    setPage(next);
    setSearch("");

    if (next === "Products") {
      setCategoryFilter("All categories");
    }
  }

  // Open Add Product modal
  function openAddProduct() {
    setEditingProductId(null);
    setProductForm({
      ...emptyProductForm,
      category: categories[0]?.name || "",
    });
    setModal("product");
  }

  // Open Edit Product modal
  function openEditProduct(product) {
    setEditingProductId(product.id);

    setProductForm({
      name: product.name || "",
      category: product.category || "",
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
      minStock: String(product.minStock ?? "10"),
    });

    setModal("product");
  }

  // Add or update product
  async function saveProduct(event) {
    event.preventDefault();

    const payload = {
      name: productForm.name.trim(),
      category: productForm.category,
      price: Number(productForm.price),
      stock: Number(productForm.stock),
      minStock: Number(productForm.minStock),
    };

    if (
      !payload.name ||
      !payload.category ||
      !Number.isFinite(payload.price) ||
      payload.price < 0 ||
      !Number.isInteger(payload.stock) ||
      payload.stock < 0 ||
      !Number.isInteger(payload.minStock) ||
      payload.minStock < 0
    ) {
      notify("Please enter valid product details.");
      return;
    }

    setSaving(true);

    try {
      if (editingProductId !== null) {
        await apiRequest(`/products/${editingProductId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        notify("Product updated successfully.");
      } else {
        await apiRequest("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        notify("Product added successfully.");
      }

      setModal("");
      setEditingProductId(null);
      setProductForm(emptyProductForm);

      await loadAll();
      setPage("Products");
    } catch (error) {
      notify(`Could not save product: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  // Delete product, customer or supplier
  async function deleteRecord(type, id, label) {
    if (!window.confirm(`Delete ${label}?`)) return;

    try {
      await apiRequest(`/${type}/${id}`, {
        method: "DELETE",
      });

      await loadAll();
      notify(`${label} deleted.`);
    } catch (error) {
      notify(`Could not delete ${label}: ${error.message}`);
    }
  }

  // Add customer
  async function saveCustomer(event) {
    event.preventDefault();

    if (!customerForm.name.trim()) {
      notify("Enter the customer name.");
      return;
    }

    setSaving(true);

    try {
      await apiRequest("/customers", {
        method: "POST",
        body: JSON.stringify(customerForm),
      });

      setCustomerForm({
        name: "",
        phone: "",
        email: "",
        address: "",
      });

      setModal("");
      await loadAll();
      notify("Customer added.");
    } catch (error) {
      notify(`Could not save customer: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  // Add supplier
  async function saveSupplier(event) {
    event.preventDefault();

    if (!supplierForm.name.trim()) {
      notify("Enter the supplier name.");
      return;
    }

    setSaving(true);

    try {
      await apiRequest("/suppliers", {
        method: "POST",
        body: JSON.stringify(supplierForm),
      });

      setSupplierForm({
        name: "",
        contactPerson: "",
        phone: "",
        email: "",
        address: "",
      });

      setModal("");
      await loadAll();
      notify("Supplier added.");
    } catch (error) {
      notify(`Could not save supplier: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  // Add a product to the current sale
  function addSaleLine() {
    const product = products.find(
      (p) => String(p.id) === String(saleForm.productId)
    );

    const quantity = Number(saleForm.quantity);

    if (!product) {
      notify("Choose a product.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      notify("Enter a valid quantity.");
      return;
    }

    const alreadyAdded = saleLines.find(
      (line) => line.productId === product.id
    );

    const alreadyQuantity = alreadyAdded?.quantity || 0;

    if (quantity + alreadyQuantity > Number(product.stock)) {
      notify(`Only ${product.stock} units of ${product.name} are available.`);
      return;
    }

    if (alreadyAdded) {
      setSaleLines((lines) =>
        lines.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: line.quantity + quantity }
            : line
        )
      );
    } else {
      setSaleLines((lines) => [
        ...lines,
        {
          productId: product.id,
          name: product.name,
          quantity,
          price: Number(product.price),
          sku: product.sku,
        },
      ]);
    }

    setSaleForm((old) => ({
      ...old,
      productId: "",
      quantity: "1",
    }));
  }

  const saleTotal = saleLines.reduce(
    (sum, line) => sum + line.price * line.quantity,
    0
  );

  // Save sale. Database trigger updates stock after sale_items insert.
  
async function submitSale(event) {
  event.preventDefault();

  console.log("SAVE SALE CLICKED");
  console.log("Sale lines:", saleLines);

  if (!saleLines.length) {
    notify("Add at least one product to the sale.");
    return;
  }

  setSaving(true);

  const payload = {
    customerId: saleForm.customerId || null,
    paymentMethod: saleForm.paymentMethod,
    items: saleLines.map((line) => ({
      productId: Number(line.productId),
      quantity: Number(line.quantity),
    })),
  };

  console.log("Sending sale payload:", payload);

  try {
    const result = await apiRequest("/sales", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    console.log("Sale API response:", result);

    await loadAll();

    setSaleLines([]);
    setSaleForm({
      customerId: "",
      paymentMethod: "Cash",
      productId: "",
      quantity: "1",
    });

    notify("Sale recorded and stock updated.");
  } catch (error) {
    console.error("SALE ERROR:", error);
    notify(`Could not record sale: ${error.message}`);
  } finally {
    setSaving(false);
  }
}

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  // PRODUCTS PAGE
  function renderProducts() {
    return (
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Products</h3>
            <p>Current products and stock quantities</p>
          </div>

          <button className="primary" onClick={openAddProduct}>
            Add Product
          </button>
        </div>

        <div className="toolbar">
          <div className="search">
            <input
              placeholder="Search product or SKU"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option>All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((p) => {
                const status =
                  Number(p.stock) === 0
                    ? "out"
                    : Number(p.stock) <= Number(p.minStock)
                    ? "low"
                    : "ok";

                return (
                  <tr key={p.id}>
                    <td>
                      <div className="product-name">{p.name}</div>
                      <div className="sku">{p.sku}</div>
                    </td>

                    <td>{p.category}</td>
                    <td>{money(p.price)}</td>
                    <td>{p.stock}</td>

                    <td>
                      <span className={`pill ${status}`}>
                        {status === "out"
                          ? "Out of stock"
                          : status === "low"
                          ? "Low stock"
                          : "In stock"}
                      </span>
                    </td>

                    <td>
                      <div
                        style={{
                          display: "flex",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => openEditProduct(p)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete"
                          onClick={() =>
                            deleteRecord("products", p.id, p.name)
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!filteredProducts.length && (
                <tr>
                  <td colSpan="6" className="empty">
                    {loading ? "Loading..." : "No products found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // DASHBOARD PAGE
  function renderDashboard() {
    return (
      <>
        <div className="stats">
          <div className="stat">
            <div className="stat-top">
              <span>Total Products</span>
              <span className="stat-icon">▦</span>
            </div>
            <div className="stat-value">{products.length}</div>
            <div className="stat-note">Products in the database</div>
          </div>

          <div className="stat">
            <div className="stat-top">
              <span>Stock Units</span>
              <span className="stat-icon">▤</span>
            </div>
            <div className="stat-value">
              {totalUnits.toLocaleString("en-IN")}
            </div>
            <div className="stat-note">Units currently available</div>
          </div>

          <div className="stat">
            <div className="stat-top">
              <span>Inventory Value</span>
              <span className="stat-icon">₹</span>
            </div>
            <div className="stat-value">{money(inventoryValue)}</div>
            <div className="stat-note">Based on selling price</div>
          </div>

          <div className="stat">
            <div className="stat-top">
              <span>Low Stock</span>
              <span className="stat-icon">!</span>
            </div>
            <div className="stat-value">{lowStock.length}</div>
            <div className="stat-note">Products at reorder level</div>
          </div>
        </div>

        {renderProducts()}

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3>Products to Restock</h3>
              <p>Products at or below their minimum stock level</p>
            </div>
          </div>

          <div className="alert-list">
            {lowStock.length ? (
              lowStock.map((p) => (
                <div className="alert-item" key={p.id}>
                  <div>
                    <strong>{p.name}</strong>
                    <p>
                      {p.stock} available · Minimum {p.minStock}
                    </p>
                  </div>

                  <span
                    className={`pill ${
                      Number(p.stock) === 0 ? "out" : "low"
                    }`}
                  >
                    {Number(p.stock) === 0 ? "Out of stock" : "Low stock"}
                  </span>
                </div>
              ))
            ) : (
              <div className="empty">No products need restocking.</div>
            )}
          </div>
        </div>
      </>
    );
  }

  // CATEGORIES PAGE
  function renderCategories() {
    const grouped = categories.map((c) => {
      const items = products.filter((p) => p.category === c.name);

      return {
        ...c,
        count: items.length,
        units: items.reduce(
          (total, p) => total + Number(p.stock || 0),
          0
        ),
      };
    });

    return (
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Categories</h3>
            <p>Categories saved in your database</p>
          </div>
        </div>

        <div className="category-grid">
          {grouped.map((c) => (
            <div className="category-card" key={c.id}>
              <h3>{c.name}</h3>
              <p>{c.description || ""}</p>
              <strong>
                {c.count} products · {c.units} units
              </strong>

              <div style={{ marginTop: 14 }}>
                <button
                  className="secondary"
                  onClick={() => {
                    setCategoryFilter(c.name);
                    setSearch("");
                    setPage("Products");
                  }}
                >
                  View products
                </button>
              </div>
            </div>
          ))}
        </div>

        {!categories.length && (
          <div className="empty">No categories found.</div>
        )}
      </div>
    );
  }

  // CUSTOMERS PAGE
  function renderCustomers() {
    return (
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Customers</h3>
            <p>Customer contact information</p>
          </div>

          <button className="primary" onClick={() => setModal("customer")}>
            Add Customer
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Address</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.phone || "—"}</td>
                  <td>{c.email || "—"}</td>
                  <td>{c.address || "—"}</td>
                  <td>
                    <button
                      className="delete"
                      onClick={() =>
                        deleteRecord("customers", c.id, c.name)
                      }
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

              {!customers.length && (
                <tr>
                  <td colSpan="5" className="empty">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // SUPPLIERS PAGE
  function renderSuppliers() {
    return (
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Suppliers</h3>
            <p>Supplier contact information</p>
          </div>

          <button className="primary" onClick={() => setModal("supplier")}>
            Add Supplier
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Contact Person</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Address</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.contactPerson || "—"}</td>
                  <td>{s.phone || "—"}</td>
                  <td>{s.email || "—"}</td>
                  <td>{s.address || "—"}</td>
                  <td>
                    <button
                      className="delete"
                      onClick={() =>
                        deleteRecord("suppliers", s.id, s.name)
                      }
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

              {!suppliers.length && (
                <tr>
                  <td colSpan="6" className="empty">
                    No suppliers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // SALES PAGE
  function renderSales() {
    return (
      <>
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3>Record a Sale</h3>
              <p>
                Select products and quantities. Stock is reduced after the
                sale is saved.
              </p>
            </div>
          </div>

          <form onSubmit={submitSale} style={{ padding: 20 }}>
            <div className="form-grid">
              <div className="field">
                <label>Customer</label>
                <select
                  value={saleForm.customerId}
                  onChange={(e) =>
                    setSaleForm({
                      ...saleForm,
                      customerId: e.target.value,
                    })
                  }
                >
                  <option value="">Walk-in customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Payment Method</label>
                <select
                  value={saleForm.paymentMethod}
                  onChange={(e) =>
                    setSaleForm({
                      ...saleForm,
                      paymentMethod: e.target.value,
                    })
                  }
                >
                  <option>Cash</option>
                  <option>Card</option>
                  <option>UPI</option>
                  <option>Bank Transfer</option>
                </select>
              </div>

              <div className="field">
                <label>Product</label>
                <select
                  value={saleForm.productId}
                  onChange={(e) =>
                    setSaleForm({
                      ...saleForm,
                      productId: e.target.value,
                    })
                  }
                >
                  <option value="">Choose product</option>
                  {products
                    .filter((p) => Number(p.stock) > 0)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.stock} available
                      </option>
                    ))}
                </select>
              </div>

              <div className="field">
                <label>Quantity</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={saleForm.quantity}
                  onChange={(e) =>
                    setSaleForm({
                      ...saleForm,
                      quantity: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <button
              type="button"
              className="secondary"
              onClick={addSaleLine}
            >
              Add product to sale
            </button>

            {saleLines.length > 0 && (
              <div className="table-wrap" style={{ marginTop: 18 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Unit Price</th>
                      <th>Subtotal</th>
                      <th></th>
                    </tr>
                  </thead>

                  <tbody>
                    {saleLines.map((line) => (
                      <tr key={line.productId}>
                        <td>{line.name}</td>
                        <td>{line.quantity}</td>
                        <td>{money(line.price)}</td>
                        <td>{money(line.price * line.quantity)}</td>
                        <td>
                          <button
                            type="button"
                            className="delete"
                            onClick={() =>
                              setSaleLines((old) =>
                                old.filter(
                                  (x) => x.productId !== line.productId
                                )
                              )
                            }
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: 20,
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <strong>Total: {money(saleTotal)}</strong>

              <button
                className="primary"
                type="submit"
                disabled={saving || !saleLines.length}
              >
                {saving ? "Saving..." : "Save Sale"}
              </button>
            </div>
          </form>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3>Sales History</h3>
              <p>Previously recorded transactions</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sale ID</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Total</th>
                </tr>
              </thead>

              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td>#{s.id}</td>
                    <td>
                      {s.saleDate
                        ? new Date(s.saleDate).toLocaleString("en-IN")
                        : "—"}
                    </td>
                    <td>{s.customer}</td>
                    <td>{s.itemCount ?? "—"}</td>
                    <td>{s.paymentMethod || "—"}</td>
                    <td>{money(s.total)}</td>
                  </tr>
                ))}

                {!sales.length && (
                  <tr>
                    <td colSpan="6" className="empty">
                      No sales recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  const navItems = [
    "Dashboard",
    "Products",
    "Categories",
    "Sales",
    "Customers",
    "Suppliers",
  ];

  return (
    <>
      <div className="app">
        <aside className="sidebar">
          <div>
            <div className="brand">
              <span className="brand-icon">SS</span>
              <div>
                Stock<span>Sphere</span>
              </div>
            </div>

            <div className="tagline">INVENTORY MANAGEMENT</div>
            <div className="nav-label">Workspace</div>

            <nav className="nav-menu">
              {navItems.map((name) => (
                <button
                  key={name}
                  className={`nav-button ${
                    page === name ? "active" : ""
                  }`}
                  onClick={() => openPage(name)}
                >
                  <span className="nav-icon">
                    {({
                      Dashboard: "▦",
                      Products: "▤",
                      Categories: "◈",
                      Sales: "↗",
                      Customers: "♙",
                      Suppliers: "⇄",
                    })[name]}
                  </span>
                  <span>{name}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="sidebar-footer">
            <div className="sidebar-user-card">
              <div className="sidebar-user-avatar">
                {currentUser.avatar || currentUser.name?.slice(0, 1) || "U"}
              </div>

              <div className="sidebar-user-info">
                <div className="sidebar-user-name">{currentUser.name}</div>
                <span className="sidebar-user-role">
                  {currentUser.role}
                </span>
              </div>
            </div>

            <button
              className="sidebar-logout-btn"
              onClick={handleLogout}
            >
              Sign Out
            </button>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <div className="topbar-left">
              <h2>{page}</h2>
              <p>{pageDescriptions[page]}</p>
            </div>

            <div className="topbar-right">
              <span>
                {currentUser.name} · {currentUser.role}
              </span>

              <button
                className="topbar-logout-btn"
                onClick={handleLogout}
              >
                Sign Out
              </button>
            </div>
          </header>

          <section className="content">
            <div className="page-heading">
              <div>
                <h1>{page}</h1>
                <p>{pageDescriptions[page]}</p>
              </div>

              {page === "Dashboard" && (
                <button className="primary" onClick={openAddProduct}>
                  Add Product
                </button>
              )}
            </div>

            {loading && (
              <p style={{ padding: "8px 0" }}>
                Loading database records...
              </p>
            )}

            {page === "Dashboard" && renderDashboard()}
            {page === "Products" && renderProducts()}
            {page === "Categories" && renderCategories()}
            {page === "Customers" && renderCustomers()}
            {page === "Suppliers" && renderSuppliers()}
            {page === "Sales" && renderSales()}
          </section>
        </main>
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {modal === "product" && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setModal("");
              setEditingProductId(null);
            }
          }}
        >
          <div className="modal" role="dialog" aria-modal="true">
            <h2>
              {editingProductId !== null ? "Edit Product" : "Add Product"}
            </h2>

            <p>
              {editingProductId !== null
                ? "Update the product information."
                : "Enter the product information."}
            </p>

            <form onSubmit={saveProduct}>
              <div className="form-grid">
                <div className="field full">
                  <label>Product Name</label>
                  <input
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        name: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label>Category</label>
                  <select
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        category: e.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Choose category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Selling Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        price: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label>Stock</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.stock}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        stock: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label>Minimum Stock Level</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.minStock}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        minStock: e.target.value,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setModal("");
                    setEditingProductId(null);
                  }}
                >
                  Cancel
                </button>

                <button className="primary" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingProductId !== null
                    ? "Save Changes"
                    : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {modal === "customer" && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal("");
          }}
        >
          <div className="modal" role="dialog" aria-modal="true">
            <h2>Add Customer</h2>

            <form onSubmit={saveCustomer}>
              <div className="form-grid">
                <div className="field full">
                  <label>Customer Name</label>
                  <input
                    value={customerForm.name}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        name: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label>Phone</label>
                  <input
                    value={customerForm.phone}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        phone: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    value={customerForm.email}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        email: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="field full">
                  <label>Address</label>
                  <input
                    value={customerForm.address}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        address: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setModal("")}
                >
                  Cancel
                </button>

                <button className="primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD SUPPLIER MODAL */}
      {modal === "supplier" && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal("");
          }}
        >
          <div className="modal" role="dialog" aria-modal="true">
            <h2>Add Supplier</h2>

            <form onSubmit={saveSupplier}>
              <div className="form-grid">
                <div className="field full">
                  <label>Supplier Name</label>
                  <input
                    value={supplierForm.name}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        name: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label>Contact Person</label>
                  <input
                    value={supplierForm.contactPerson}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        contactPerson: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="field">
                  <label>Phone</label>
                  <input
                    value={supplierForm.phone}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        phone: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    value={supplierForm.email}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        email: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="field">
                  <label>Address</label>
                  <input
                    value={supplierForm.address}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        address: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setModal("")}
                >
                  Cancel
                </button>

                <button className="primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast-banner">{toast}</div>}
    </>
  );
}

export default App;
