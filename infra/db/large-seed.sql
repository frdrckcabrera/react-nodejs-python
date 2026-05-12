-- Optional performance seed path for larger local datasets.
-- Run manually against an initialized database when testing pagination and report query plans:
--   psql "$DATABASE_URL" -f infra/db/large-seed.sql

WITH outlet_rank AS (
  SELECT
    id,
    representative_id,
    row_number() OVER (ORDER BY external_code) AS outlet_rank,
    count(*) OVER () AS outlet_count
  FROM outlets
),
seed AS (
  SELECT
    gs AS n,
    ('2024-01-01'::date + ((gs - 1) % 730)) AS order_date
  FROM generate_series(1, 10000) AS gs
)
INSERT INTO orders (outlet_id, representative_id, order_number, order_date, status, subtotal, tax, total)
SELECT
  o.id,
  o.representative_id,
  'LOAD-' || to_char(seed.order_date, 'YYYYMMDD') || '-' || lpad(seed.n::text, 7, '0'),
  seed.order_date,
  CASE WHEN seed.n % 29 = 0 THEN 'cancelled' ELSE 'fulfilled' END,
  round((95 + (seed.n % 13) * 27 + (seed.n % 7) * 11)::numeric, 2),
  round(((95 + (seed.n % 13) * 27 + (seed.n % 7) * 11) * 0.0825)::numeric, 2),
  round(((95 + (seed.n % 13) * 27 + (seed.n % 7) * 11) * 1.0825)::numeric, 2)
FROM seed
JOIN outlet_rank o ON o.outlet_rank = ((seed.n - 1) % o.outlet_count) + 1
ON CONFLICT (order_number) DO NOTHING;

