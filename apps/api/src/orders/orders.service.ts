import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";
import { paginationFromQuery } from "../common/pagination";
import { DATABASE_POOL } from "../database/database.provider";

@Injectable()
export class OrdersService {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async list(query: Record<string, unknown>) {
    const pagination = paginationFromQuery(query);
    const status = stringOrNull(query.status);
    const search = stringOrNull(query.search);
    const startDate = stringOrNull(query.startDate);
    const endDate = stringOrNull(query.endDate);

    const params = [status, startDate, endDate, search, pagination.limit, pagination.offset];
    const where = `
      WHERE ($1::text IS NULL OR o.status = $1)
        AND ($2::date IS NULL OR o.order_date >= $2::date)
        AND ($3::date IS NULL OR o.order_date <= $3::date)
        AND (
          $4::text IS NULL
          OR o.order_number ILIKE '%' || $4 || '%'
          OR outlet.name ILIKE '%' || $4 || '%'
        )
    `;

    const [rows, count] = await Promise.all([
      this.pool.query(
        `
        SELECT
          o.id,
          o.order_number AS "orderNumber",
          o.order_date AS "orderDate",
          o.status,
          o.total,
          outlet.name AS "outletName",
          rep.name AS "representativeName",
          region.name AS "regionName"
        FROM orders o
        JOIN outlets outlet ON outlet.id = o.outlet_id
        JOIN sales_representatives rep ON rep.id = o.representative_id
        JOIN sales_regions region ON region.id = outlet.region_id
        ${where}
        ORDER BY o.order_date DESC, o.created_at DESC
        LIMIT $5 OFFSET $6
        `,
        params
      ),
      this.pool.query(
        `
        SELECT count(*)::int AS total
        FROM orders o
        JOIN outlets outlet ON outlet.id = o.outlet_id
        ${where}
        `,
        params.slice(0, 4)
      )
    ]);

    return {
      data: rows.rows,
      page: pagination.page,
      limit: pagination.limit,
      total: count.rows[0].total
    };
  }
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

