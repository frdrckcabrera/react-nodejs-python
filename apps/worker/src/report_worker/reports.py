from __future__ import annotations

import json
from collections.abc import Mapping
from datetime import date
from typing import Any
from uuid import UUID

import asyncpg
from redis.asyncio import Redis

from report_worker.config import get_settings
from report_worker.database import get_pool
from report_worker.exporters.csv_exporter import write_csv_report


async def process_report_job(job_id: str, redis: Redis | None = None) -> None:
    settings = get_settings()
    pool = await get_pool()
    job_uuid = UUID(job_id)

    try:
        async with pool.acquire() as connection:
            job = await connection.fetchrow(
                """
                SELECT id, report_type, parameters
                FROM report_jobs
                WHERE id = $1
                """,
                job_uuid,
            )
            if job is None:
                return

            await mark_processing(connection, job_uuid)
            if redis is not None:
                await redis.set(f"report-job:{job_id}:status", "processing", ex=3600)

            rows = await fetch_report_rows(
                connection=connection,
                report_type=job["report_type"],
                parameters=normalize_parameters(job["parameters"]),
            )
            file_path, row_count = write_csv_report(
                settings.export_dir,
                job_id,
                job["report_type"],
                rows,
            )
            byte_size = file_path.stat().st_size

            async with connection.transaction():
                await connection.execute(
                    """
                    UPDATE report_jobs
                    SET status = 'completed',
                        export_path = $2,
                        row_count = $3,
                        completed_at = now(),
                        error_message = NULL
                    WHERE id = $1
                    """,
                    job_uuid,
                    str(file_path),
                    row_count,
                )
                await connection.execute(
                    """
                    INSERT INTO export_files (report_job_id, storage_path, file_name, mime_type, byte_size)
                    VALUES ($1, $2, $3, 'text/csv', $4)
                    ON CONFLICT (report_job_id)
                    DO UPDATE SET
                      storage_path = excluded.storage_path,
                      file_name = excluded.file_name,
                      mime_type = excluded.mime_type,
                      byte_size = excluded.byte_size,
                      created_at = now()
                    """,
                    job_uuid,
                    str(file_path),
                    file_path.name,
                    byte_size,
                )

            if redis is not None:
                await redis.set(f"report-job:{job_id}:status", "completed", ex=3600)
    except Exception as exc:
        await mark_failed(job_uuid, str(exc))
        if redis is not None:
            await redis.set(f"report-job:{job_id}:status", "failed", ex=3600)
        raise


async def mark_processing(connection: asyncpg.Connection, job_id: UUID) -> None:
    await connection.execute(
        """
        UPDATE report_jobs
        SET status = 'processing',
            started_at = coalesce(started_at, now()),
            error_message = NULL
        WHERE id = $1
        """,
        job_id,
    )


async def mark_failed(job_id: UUID, message: str) -> None:
    pool = await get_pool()
    async with pool.acquire() as connection:
        await connection.execute(
            """
            UPDATE report_jobs
            SET status = 'failed',
                completed_at = now(),
                error_message = $2
            WHERE id = $1
            """,
            job_id,
            message[:2000],
        )


async def fetch_report_rows(
    connection: asyncpg.Connection,
    report_type: str,
    parameters: dict[str, Any],
) -> list[dict[str, Any]]:
    start_date = parse_date(parameters.get("startDate"))
    end_date = parse_date(parameters.get("endDate"))
    region_code = parameters.get("regionCode") or None

    if report_type == "sales_summary":
        records = await connection.fetch(
            """
            SELECT
              o.order_date::text AS order_date,
              sr.code AS region_code,
              sr.name AS region_name,
              count(*)::int AS order_count,
              round(sum(o.total), 2)::text AS revenue,
              round(avg(o.total), 2)::text AS average_order_value
            FROM orders o
            JOIN outlets outlet ON outlet.id = o.outlet_id
            JOIN sales_regions sr ON sr.id = outlet.region_id
            WHERE o.status <> 'cancelled'
              AND ($1::date IS NULL OR o.order_date >= $1)
              AND ($2::date IS NULL OR o.order_date <= $2)
              AND ($3::text IS NULL OR sr.code = $3)
            GROUP BY o.order_date, sr.code, sr.name
            ORDER BY o.order_date DESC, sr.code
            """,
            start_date,
            end_date,
            region_code,
        )
    elif report_type == "outlet_performance":
        records = await connection.fetch(
            """
            SELECT
              outlet.external_code,
              outlet.name AS outlet_name,
              outlet.segment,
              sr.code AS region_code,
              count(o.id)::int AS order_count,
              round(coalesce(sum(o.total), 0), 2)::text AS revenue
            FROM outlets outlet
            JOIN sales_regions sr ON sr.id = outlet.region_id
            LEFT JOIN orders o ON o.outlet_id = outlet.id
              AND o.status <> 'cancelled'
              AND ($1::date IS NULL OR o.order_date >= $1)
              AND ($2::date IS NULL OR o.order_date <= $2)
            WHERE ($3::text IS NULL OR sr.code = $3)
            GROUP BY outlet.external_code, outlet.name, outlet.segment, sr.code
            ORDER BY revenue DESC, outlet.name
            """,
            start_date,
            end_date,
            region_code,
        )
    elif report_type == "product_mix":
        records = await connection.fetch(
            """
            SELECT
              p.sku,
              p.name AS product_name,
              p.category,
              sum(oi.quantity)::int AS units_sold,
              round(sum(oi.line_total), 2)::text AS product_revenue
            FROM order_items oi
            JOIN products p ON p.id = oi.product_id
            JOIN orders o ON o.id = oi.order_id
            JOIN outlets outlet ON outlet.id = o.outlet_id
            JOIN sales_regions sr ON sr.id = outlet.region_id
            WHERE o.status <> 'cancelled'
              AND ($1::date IS NULL OR o.order_date >= $1)
              AND ($2::date IS NULL OR o.order_date <= $2)
              AND ($3::text IS NULL OR sr.code = $3)
            GROUP BY p.sku, p.name, p.category
            ORDER BY units_sold DESC, product_revenue DESC
            """,
            start_date,
            end_date,
            region_code,
        )
    else:
        raise ValueError(f"Unsupported report type: {report_type}")

    return [dict(record) for record in records]


def parse_date(value: Any) -> date | None:
    if not value:
        return None
    if isinstance(value, date):
        return value
    return date.fromisoformat(str(value))


def normalize_parameters(value: Any) -> dict[str, Any]:
    if value is None:
        return {}
    if isinstance(value, str):
        return json.loads(value)
    if isinstance(value, Mapping):
        return dict(value)
    raise TypeError(f"Unsupported report parameter payload: {type(value)!r}")
