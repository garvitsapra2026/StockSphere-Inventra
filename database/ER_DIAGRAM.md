```mermaid
erDiagram
  CATEGORIES ||--o{ PRODUCTS : classifies
  SUPPLIERS o|--o{ PRODUCTS : supplies
  PRODUCTS ||--o{ STOCK_MOVEMENTS : has
  PRODUCTS ||--o{ STOCK_ALERTS : raises
  SALES ||--|{ SALE_ITEMS : contains
  PRODUCTS ||--o{ SALE_ITEMS : sold_as
  USERS {
    bigint user_id PK
    varchar full_name
    varchar email UK
    enum role
  }
  CATEGORIES {
    bigint category_id PK
    varchar category_name UK
  }
  SUPPLIERS {
    bigint supplier_id PK
    varchar supplier_name
    varchar email UK
  }
  PRODUCTS {
    bigint product_id PK
    varchar sku UK
    bigint category_id FK
    bigint supplier_id FK
    decimal unit_price
    int stock_quantity
    int minimum_stock
  }
  STOCK_MOVEMENTS {
    bigint movement_id PK
    bigint product_id FK
    enum movement_type
    int quantity
  }
  STOCK_ALERTS {
    bigint alert_id PK
    bigint product_id FK
    boolean is_resolved
  }
  SALES {
    bigint sale_id PK
    varchar invoice_no UK
    decimal grand_total
  }
  SALE_ITEMS {
    bigint sale_item_id PK
    bigint sale_id FK
    bigint product_id FK
    int quantity
    decimal line_total
  }
```
