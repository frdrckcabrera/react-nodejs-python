INSERT INTO roles (name, description) VALUES
  ('admin', 'Full platform administration'),
  ('manager', 'Regional reporting and report export access'),
  ('analyst', 'Read-only analysis and own report jobs');

INSERT INTO permissions (name, description) VALUES
  ('orders:read', 'Browse order data'),
  ('outlets:read', 'Browse outlet data'),
  ('reports:create', 'Create report jobs'),
  ('reports:read', 'View report jobs'),
  ('reports:download', 'Download completed exports'),
  ('admin:manage', 'Manage administrative settings');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON
  r.name = 'admin'
  OR (r.name = 'manager' AND p.name <> 'admin:manage')
  OR (r.name = 'analyst' AND p.name IN ('orders:read', 'outlets:read', 'reports:create', 'reports:read'));

INSERT INTO users (role_id, email, name, password_hash)
SELECT id, 'admin@example.com', 'Avery Admin', :'seed_password_hash'
FROM roles WHERE name = 'admin';

INSERT INTO users (role_id, email, name, password_hash)
SELECT id, 'manager@example.com', 'Morgan Manager', :'seed_password_hash'
FROM roles WHERE name = 'manager';

INSERT INTO users (role_id, email, name, password_hash)
SELECT id, 'analyst@example.com', 'Alex Analyst', :'seed_password_hash'
FROM roles WHERE name = 'analyst';

INSERT INTO sales_regions (code, name) VALUES
  ('NE', 'Northeast'),
  ('SE', 'Southeast'),
  ('MW', 'Midwest'),
  ('W', 'West');

INSERT INTO sales_representatives (region_id, employee_code, name, email, hired_at)
SELECT r.id, rep.employee_code, rep.name, rep.email, rep.hired_at::date
FROM sales_regions r
JOIN (VALUES
  ('NE', 'SR-1001', 'Nina Reed', 'nina.reed@example.com', '2021-03-08'),
  ('NE', 'SR-1002', 'Caleb Ortiz', 'caleb.ortiz@example.com', '2022-01-17'),
  ('SE', 'SR-2001', 'Maya Brooks', 'maya.brooks@example.com', '2020-09-12'),
  ('MW', 'SR-3001', 'Theo Grant', 'theo.grant@example.com', '2021-11-02'),
  ('W', 'SR-4001', 'Priya Shah', 'priya.shah@example.com', '2022-05-23')
) AS rep(region_code, employee_code, name, email, hired_at) ON rep.region_code = r.code;

INSERT INTO products (sku, name, category, unit_price) VALUES
  ('SKU-COF-001', 'Cold Brew Case', 'Beverages', 42.00),
  ('SKU-TEA-002', 'Iced Tea Variety Pack', 'Beverages', 36.50),
  ('SKU-SNK-003', 'Protein Snack Box', 'Snacks', 28.25),
  ('SKU-SNK-004', 'Trail Mix Carton', 'Snacks', 31.75),
  ('SKU-HBA-005', 'Travel Sanitizer Pack', 'Health', 19.50),
  ('SKU-HBA-006', 'Vitamin Display Unit', 'Health', 58.00),
  ('SKU-PET-007', 'Pet Treat Bulk Bag', 'Pet', 46.20),
  ('SKU-PAN-008', 'Pasta Variety Case', 'Pantry', 24.80),
  ('SKU-PAN-009', 'Premium Sauce Case', 'Pantry', 33.40),
  ('SKU-FRZ-010', 'Frozen Entree Case', 'Frozen', 62.00),
  ('SKU-DRY-011', 'Breakfast Cereal Case', 'Pantry', 39.60),
  ('SKU-DRY-012', 'Granola Multipack', 'Snacks', 27.90);

WITH outlet_seed AS (
  SELECT
    gs AS n,
    CASE ((gs - 1) % 4)
      WHEN 0 THEN 'NE'
      WHEN 1 THEN 'SE'
      WHEN 2 THEN 'MW'
      ELSE 'W'
    END AS region_code,
    CASE ((gs - 1) % 5)
      WHEN 0 THEN 'grocery'
      WHEN 1 THEN 'pharmacy'
      WHEN 2 THEN 'convenience'
      WHEN 3 THEN 'wholesale'
      ELSE 'restaurant'
    END AS segment
  FROM generate_series(1, 32) AS gs
),
rep_rank AS (
  SELECT
    sr.id,
    sr.region_id,
    row_number() OVER (PARTITION BY sr.region_id ORDER BY sr.employee_code) AS rank_in_region
  FROM sales_representatives sr
)
INSERT INTO outlets (region_id, representative_id, external_code, name, segment, city, state)
SELECT
  r.id,
  rr.id,
  'OUT-' || lpad(os.n::text, 4, '0'),
  'Outlet ' || lpad(os.n::text, 2, '0'),
  os.segment,
  CASE os.region_code
    WHEN 'NE' THEN 'Boston'
    WHEN 'SE' THEN 'Atlanta'
    WHEN 'MW' THEN 'Chicago'
    ELSE 'Denver'
  END,
  CASE os.region_code
    WHEN 'NE' THEN 'MA'
    WHEN 'SE' THEN 'GA'
    WHEN 'MW' THEN 'IL'
    ELSE 'CO'
  END
FROM outlet_seed os
JOIN sales_regions r ON r.code = os.region_code
JOIN rep_rank rr ON rr.region_id = r.id AND rr.rank_in_region = 1;

WITH order_seed AS (
  SELECT
    gs AS n,
    ('2026-01-01'::date + ((gs - 1) % 120)) AS order_date,
    CASE
      WHEN gs % 17 = 0 THEN 'cancelled'
      WHEN gs % 11 = 0 THEN 'submitted'
      ELSE 'fulfilled'
    END AS status,
    row_number() OVER () AS outlet_rank
  FROM generate_series(1, 240) AS gs
),
outlet_rank AS (
  SELECT
    o.id,
    o.representative_id,
    row_number() OVER (ORDER BY o.external_code) AS outlet_rank,
    count(*) OVER () AS outlet_count
  FROM outlets o
)
INSERT INTO orders (outlet_id, representative_id, order_number, order_date, status, subtotal, tax, total)
SELECT
  o.id,
  o.representative_id,
  'SO-' || to_char(os.order_date, 'YYYYMMDD') || '-' || lpad(os.n::text, 5, '0'),
  os.order_date,
  os.status,
  round((120 + (os.n % 9) * 35 + (os.n % 5) * 17)::numeric, 2),
  round(((120 + (os.n % 9) * 35 + (os.n % 5) * 17) * 0.0825)::numeric, 2),
  round(((120 + (os.n % 9) * 35 + (os.n % 5) * 17) * 1.0825)::numeric, 2)
FROM order_seed os
JOIN outlet_rank o ON o.outlet_rank = ((os.n - 1) % o.outlet_count) + 1;

WITH order_rank AS (
  SELECT id, row_number() OVER (ORDER BY order_number) AS order_rank FROM orders
),
product_rank AS (
  SELECT id, unit_price, row_number() OVER (ORDER BY sku) AS product_rank, count(*) OVER () AS product_count FROM products
),
item_seed AS (
  SELECT order_rank, 1 AS item_slot FROM order_rank
  UNION ALL
  SELECT order_rank, 2 AS item_slot FROM order_rank WHERE order_rank % 3 <> 0
)
INSERT INTO order_items (order_id, product_id, quantity, unit_price, line_total)
SELECT
  o.id,
  p.id,
  ((o.order_rank + item_seed.item_slot) % 6) + 1,
  p.unit_price,
  round(((((o.order_rank + item_seed.item_slot) % 6) + 1) * p.unit_price)::numeric, 2)
FROM item_seed
JOIN order_rank o ON o.order_rank = item_seed.order_rank
JOIN product_rank p ON p.product_rank = ((o.order_rank + item_seed.item_slot - 1) % p.product_count) + 1;
