import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";
import { DATABASE_POOL } from "../database/database.provider";

@Injectable()
export class DashboardService {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async summary() {
    const [totals, regionTotals, reportStatus] = await Promise.all([
      this.pool.query(`
        SELECT
          count(*)::int AS order_count,
          coalesce(sum(total), 0)::numeric(12, 2) AS revenue,
          coalesce(avg(total), 0)::numeric(12, 2) AS average_order_value
        FROM orders
        WHERE order_date >= current_date - interval '90 days'
          AND status <> 'cancelled'
      `),
      this.pool.query(`
        SELECT sr.name AS region, coalesce(sum(o.total), 0)::numeric(12, 2) AS revenue
        FROM sales_regions sr
        JOIN outlets outlet ON outlet.region_id = sr.id
        JOIN orders o ON o.outlet_id = outlet.id
        WHERE o.order_date >= current_date - interval '90 days'
          AND o.status <> 'cancelled'
        GROUP BY sr.name
        ORDER BY revenue DESC
      `),
      this.pool.query(`
        SELECT status, count(*)::int AS count
        FROM report_jobs
        GROUP BY status
      `)
    ]);

    return {
      totals: totals.rows[0],
      revenueByRegion: regionTotals.rows,
      reportStatus: reportStatus.rows
    };
  }
}

