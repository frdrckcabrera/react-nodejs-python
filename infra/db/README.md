# Database Notes

The initial schema uses direct SQL so the data model, constraints, and indexes are visible without ORM indirection.

Important choices:

- `orders(order_date DESC)`, `orders(status, order_date DESC)`, and `orders(outlet_id, order_date DESC)` support the main browsing and report filters.
- `report_jobs(parameters)` has a GIN index because report parameters are stored as JSONB and may later be queried by date range or region.
- `large-seed.sql` is intentionally separate from the default seed so local startup stays fast while performance demos can still load a larger order set.

