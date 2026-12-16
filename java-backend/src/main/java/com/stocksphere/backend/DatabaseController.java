package com.stocksphere.backend;

import java.math.BigDecimal;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@CrossOrigin(origins = "http://localhost:5173")
@RequestMapping("/api")
public class DatabaseController {

    private final JdbcTemplate jdbc;

    public DatabaseController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/test")
    public Map<String, String> testConnection() {
        return Map.of(
            "message", "Connected",
            "database", jdbc.queryForObject("SELECT DATABASE()", String.class)
        );
    }

    // PRODUCTS
    private static final String PRODUCT_SELECT = """
        SELECT p.product_id AS id,
               p.product_name AS name,
               CONCAT('INV-', LPAD(p.product_id, 3, '0')) AS sku,
               COALESCE(c.category_name, 'Uncategorized') AS category,
               p.selling_price AS price,
               COALESCE(p.stock_quantity, 0) AS stock,
               COALESCE(p.reorder_level, 10) AS minStock
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.category_id
        """;

    @GetMapping("/products")
    public List<Map<String, Object>> getProducts() {
        return jdbc.queryForList(PRODUCT_SELECT + " ORDER BY p.product_id");
    }

    @PostMapping("/products")
    public Map<String, Object> addProduct(@RequestBody Map<String, Object> data) {
        String name = requiredText(data, "name");
        String category = requiredText(data, "category");
        BigDecimal price = decimal(data, "price");
        int stock = wholeNumber(data, "stock");
        int minStock = wholeNumber(data, "minStock");

        if (price.signum() < 0 || stock < 0 || minStock < 0) {
            badRequest("Price and stock values cannot be negative.");
        }

        Integer categoryId;
        try {
            categoryId = jdbc.queryForObject(
                "SELECT category_id FROM categories WHERE category_name = ?",
                Integer.class,
                category
            );
        } catch (EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Choose an existing category."
            );
        }

        KeyHolder keys = new GeneratedKeyHolder();

        jdbc.update(connection -> {
            var ps = connection.prepareStatement(
                """
                INSERT INTO products
                (product_name, category_id, supplier_id, purchase_price,
                 selling_price, stock_quantity, reorder_level)
                VALUES (?, ?, NULL, 0, ?, ?, ?)
                """,
                Statement.RETURN_GENERATED_KEYS
            );

            ps.setString(1, name);
            ps.setInt(2, categoryId);
            ps.setBigDecimal(3, price);
            ps.setInt(4, stock);
            ps.setInt(5, minStock);
            return ps;
        }, keys);

        return jdbc.queryForMap(
            PRODUCT_SELECT + " WHERE p.product_id = ?",
            keys.getKey().intValue()
        );
    }

@PutMapping("/products/{id}")
public Map<String, Object> updateProduct(
        @PathVariable int id,
        @RequestBody Map<String, Object> data) {

    String name = requiredText(data, "name");
    String category = requiredText(data, "category");
    BigDecimal price = decimal(data, "price");
    int stock = wholeNumber(data, "stock");
    int minStock = wholeNumber(data, "minStock");

    if (price.signum() < 0 || stock < 0 || minStock < 0) {
        badRequest("Price and stock values cannot be negative.");
    }

    Integer categoryId;

    try {
        categoryId = jdbc.queryForObject(
            "SELECT category_id FROM categories WHERE category_name = ?",
            Integer.class,
            category
        );
    } catch (EmptyResultDataAccessException ex) {
        throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            "Choose an existing category."
        );
    }

    int count = jdbc.update(
        """
        UPDATE products
        SET product_name = ?,
            category_id = ?,
            selling_price = ?,
            stock_quantity = ?,
            reorder_level = ?
        WHERE product_id = ?
        """,
        name,
        categoryId,
        price,
        stock,
        minStock,
        id
    );

    if (count == 0) {
        throw new ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "Product not found."
        );
    }

    return jdbc.queryForMap(
        PRODUCT_SELECT + " WHERE p.product_id = ?",
        id
    );
}


    @DeleteMapping("/products/{id}")
    public Map<String, String> deleteProduct(@PathVariable int id) {
        int count = jdbc.update(
            "DELETE FROM products WHERE product_id = ?",
            id
        );

        if (count == 0) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Product not found."
            );
        }

        return Map.of("message", "Product deleted.");
    }

    // CATEGORIES
    @GetMapping("/categories")
    public List<Map<String, Object>> getCategories() {
        return jdbc.queryForList(
            """
            SELECT category_id AS id,
                   category_name AS name,
                   description
            FROM categories
            ORDER BY category_name
            """
        );
    }

    // CUSTOMERS
    @GetMapping("/customers")
    public List<Map<String, Object>> getCustomers() {
        return jdbc.queryForList(
            """
            SELECT customer_id AS id,
                   customer_name AS name,
                   phone, email, address
            FROM customers
            ORDER BY customer_id DESC
            """
        );
    }

    @PostMapping("/customers")
    public Map<String, Object> addCustomer(@RequestBody Map<String, Object> data) {
        String name = requiredText(data, "name");
        String phone = optionalText(data, "phone");
        String email = optionalText(data, "email");
        String address = optionalText(data, "address");

        KeyHolder keys = new GeneratedKeyHolder();

        jdbc.update(connection -> {
            var ps = connection.prepareStatement(
                """
                INSERT INTO customers
                (customer_name, phone, email, address)
                VALUES (?, ?, ?, ?)
                """,
                Statement.RETURN_GENERATED_KEYS
            );

            ps.setString(1, name);
            ps.setString(2, phone);
            ps.setString(3, email);
            ps.setString(4, address);
            return ps;
        }, keys);

        return jdbc.queryForMap(
            """
            SELECT customer_id AS id, customer_name AS name,
                   phone, email, address
            FROM customers
            WHERE customer_id = ?
            """,
            keys.getKey().intValue()
        );
    }

    @DeleteMapping("/customers/{id}")
    public Map<String, String> deleteCustomer(@PathVariable int id) {
        int count = jdbc.update(
            "DELETE FROM customers WHERE customer_id = ?",
            id
        );

        if (count == 0) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Customer not found."
            );
        }

        return Map.of("message", "Customer deleted.");
    }

    // SUPPLIERS
    @GetMapping("/suppliers")
    public List<Map<String, Object>> getSuppliers() {
        return jdbc.queryForList(
            """
            SELECT supplier_id AS id,
                   supplier_name AS name,
                   contact_person AS contactPerson,
                   phone, email, address
            FROM suppliers
            ORDER BY supplier_id DESC
            """
        );
    }

    @PostMapping("/suppliers")
    public Map<String, Object> addSupplier(@RequestBody Map<String, Object> data) {
        String name = requiredText(data, "name");
        String contactPerson = optionalText(data, "contactPerson");
        String phone = optionalText(data, "phone");
        String email = optionalText(data, "email");
        String address = optionalText(data, "address");

        KeyHolder keys = new GeneratedKeyHolder();

        jdbc.update(connection -> {
            var ps = connection.prepareStatement(
                """
                INSERT INTO suppliers
                (supplier_name, contact_person, phone, email, address)
                VALUES (?, ?, ?, ?, ?)
                """,
                Statement.RETURN_GENERATED_KEYS
            );

            ps.setString(1, name);
            ps.setString(2, contactPerson);
            ps.setString(3, phone);
            ps.setString(4, email);
            ps.setString(5, address);
            return ps;
        }, keys);

        return jdbc.queryForMap(
            """
            SELECT supplier_id AS id, supplier_name AS name,
                   contact_person AS contactPerson,
                   phone, email, address
            FROM suppliers
            WHERE supplier_id = ?
            """,
            keys.getKey().intValue()
        );
    }

    @DeleteMapping("/suppliers/{id}")
    public Map<String, String> deleteSupplier(@PathVariable int id) {
        int count = jdbc.update(
            "DELETE FROM suppliers WHERE supplier_id = ?",
            id
        );

        if (count == 0) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Supplier not found."
            );
        }

        return Map.of("message", "Supplier deleted.");
    }

    // SALES
    @GetMapping("/sales")
    public List<Map<String, Object>> getSales() {
        return jdbc.queryForList(
            """
            SELECT s.sale_id AS id,
                   s.sale_date AS saleDate,
                   COALESCE(c.customer_name, s.customer_name,
                            'Walk-in customer') AS customer,
                   s.total_amount AS total,
                   s.payment_method AS paymentMethod,
                   (SELECT COUNT(*)
                    FROM sale_items si
                    WHERE si.sale_id = s.sale_id) AS itemCount
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.customer_id
            ORDER BY s.sale_id DESC
            """
        );
    }

    @PostMapping("/sales")
    @Transactional
    public Map<String, Object> createSale(@RequestBody Map<String, Object> data) {
        Object rawCustomerId = data.get("customerId");

        Integer customerId =
            rawCustomerId == null || String.valueOf(rawCustomerId).isBlank()
            ? null
            : Integer.valueOf(String.valueOf(rawCustomerId));

        String paymentMethod = requiredText(data, "paymentMethod");
        Object rawItems = data.get("items");

        if (!(rawItems instanceof List<?>)) {
            badRequest("Add at least one product to the sale.");
        }

        List<?> itemList = (List<?>) rawItems;

        if (itemList.isEmpty()) {
            badRequest("Add at least one product to the sale.");
        }

        String customerName = "Walk-in customer";

        if (customerId != null) {
            try {
                customerName = jdbc.queryForObject(
                    "SELECT customer_name FROM customers WHERE customer_id = ?",
                    String.class,
                    customerId
                );
            } catch (EmptyResultDataAccessException ex) {
                badRequest("Selected customer does not exist.");
            }
        }

        record SaleLine(
            int productId,
            int quantity,
            BigDecimal price,
            BigDecimal subtotal
        ) {}

        List<SaleLine> lines = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;

        for (Object obj : itemList) {
            if (!(obj instanceof Map<?, ?>)) {
                badRequest("Invalid sale item.");
            }

            Map<?, ?> item = (Map<?, ?>) obj;

            int productId = Integer.parseInt(
                String.valueOf(item.get("productId"))
            );

            int quantity = Integer.parseInt(
                String.valueOf(item.get("quantity"))
            );

            if (quantity <= 0) {
                badRequest("Quantity must be greater than zero.");
            }

            Map<String, Object> product;

            try {
                product = jdbc.queryForMap(
                    """
                    SELECT product_name, selling_price, stock_quantity
                    FROM products
                    WHERE product_id = ?
                    FOR UPDATE
                    """,
                    productId
                );
            } catch (EmptyResultDataAccessException ex) {
                badRequest("A selected product no longer exists.");
                return Map.of();
            }

            int available =
                ((Number) product.get("stock_quantity")).intValue();

            if (quantity > available) {
                badRequest(
                    "Not enough stock for " + product.get("product_name")
                    + ". Available: " + available
                );
            }

            BigDecimal price = (BigDecimal) product.get("selling_price");
            BigDecimal subtotal =
                price.multiply(BigDecimal.valueOf(quantity));

            lines.add(new SaleLine(productId, quantity, price, subtotal));
            total = total.add(subtotal);
        }

        KeyHolder keys = new GeneratedKeyHolder();

        final Integer selectedCustomerId = customerId;
        final String finalCustomerName = customerName;
        final BigDecimal finalTotal = total;

        jdbc.update(connection -> {
            var ps = connection.prepareStatement(
                """
                INSERT INTO sales
                (customer_name, user_id, total_amount,
                 payment_method, customer_id)
                VALUES (?, NULL, ?, ?, ?)
                """,
                Statement.RETURN_GENERATED_KEYS
            );

            ps.setString(1, finalCustomerName);
            ps.setBigDecimal(2, finalTotal);
            ps.setString(3, paymentMethod);

            if (selectedCustomerId == null) {
                ps.setNull(4, java.sql.Types.INTEGER);
            } else {
                ps.setInt(4, selectedCustomerId);
            }

            return ps;
        }, keys);

        int saleId = keys.getKey().intValue();

        for (SaleLine line : lines) {
            jdbc.update(
                """
                INSERT INTO sale_items
                (sale_id, product_id, quantity, unit_price, subtotal)
                VALUES (?, ?, ?, ?, ?)
                """,
                saleId,
                line.productId(),
                line.quantity(),
                line.price(),
                line.subtotal()
            );

            // Your trg_after_sale_item trigger reduces product stock.
        }

        return jdbc.queryForMap(
            """
            SELECT s.sale_id AS id,
                   s.sale_date AS saleDate,
                   COALESCE(c.customer_name, s.customer_name,
                            'Walk-in customer') AS customer,
                   s.total_amount AS total,
                   s.payment_method AS paymentMethod
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.customer_id
            WHERE s.sale_id = ?
            """,
            saleId
        );
    }

    // VALIDATION HELPERS
    private String requiredText(Map<String, Object> data, String key) {
        String value = optionalText(data, key);

        if (value == null) {
            badRequest(key + " is required.");
        }

        return value;
    }

    private String optionalText(Map<String, Object> data, String key) {
        Object value = data.get(key);

        if (value == null) {
            return null;
        }

        String text = String.valueOf(value).trim();
        return text.isEmpty() ? null : text;
    }

    private BigDecimal decimal(Map<String, Object> data, String key) {
        try {
            return new BigDecimal(String.valueOf(data.get(key)));
        } catch (Exception ex) {
            badRequest("Enter a valid " + key + ".");
            return BigDecimal.ZERO;
        }
    }

    private int wholeNumber(Map<String, Object> data, String key) {
        try {
            return Integer.parseInt(String.valueOf(data.get(key)));
        } catch (Exception ex) {
            badRequest("Enter a valid whole number for " + key + ".");
            return 0;
        }
    }

    private void badRequest(String message) {
        throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            message
        );
    }
}