import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";
import { paginationFromQuery } from "../common/pagination";
import { DATABASE_POOL } from "../database/database.provider";

@Injectable()
export class OutletsService {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async list(query: Record<string, unknown>) {
    const pagination = paginationFromQuery(query);
    const search = stringOrNull(query.search);
    const region = stringOrNull(query.region);
    const segment = stringOrNull(query.segment);
    const params = [search, region, segment, pagination.limit, pagination.offset];
    const where = `
      WHERE ($1::text IS NULL OR o.name ILIKE '%' || $1 || '%' OR o.external_code ILIKE '%' || $1 || '%')
        AND ($2::text IS NULL OR sr.code = $2)
        AND ($3::text IS NULL OR o.segment = $3)
    `;

    const [rows, count] = await Promise.all([
      this.pool.query(
        `
        SELECT
          o.id,
          o.external_code AS "externalCode",
          o.name,
          o.segment,
          o.city,
          o.state,
          sr.code AS "regionCode",
          sr.name AS "regionName",
          rep.name AS "representativeName",
          coalesce(sum(ord.total), 0)::numeric(12, 2) AS "lifetimeRevenue"
        FROM outlets o
        JOIN sales_regions sr ON sr.id = o.region_id
        JOIN sales_representatives rep ON rep.id = o.representative_id
        LEFT JOIN orders ord ON ord.outlet_id = o.id AND ord.status <> 'cancelled'
        ${where}
        GROUP BY o.id, sr.code, sr.name, rep.name
        ORDER BY o.name ASC
        LIMIT $4 OFFSET $5
        `,
        params
      ),
      this.pool.query(
        `
        SELECT count(*)::int AS total
        FROM outlets o
        JOIN sales_regions sr ON sr.id = o.region_id
        ${where}
        `,
        params.slice(0, 3)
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

