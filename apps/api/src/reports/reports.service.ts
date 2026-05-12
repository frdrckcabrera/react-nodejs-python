import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import type { Pool } from "pg";
import type { AuthUser } from "../auth/types";
import { paginationFromQuery } from "../common/pagination";
import { DATABASE_POOL } from "../database/database.provider";
import { ReportQueueService } from "../queue/report-queue.service";
import type { CreateReportJobDto } from "./dto/create-report-job.dto";

interface ReportJobRow {
  id: string;
  report_type: string;
  status: string;
  parameters: Record<string, unknown>;
  requested_by: string;
  requester_name: string;
  export_path: string | null;
  row_count: number;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

@Injectable()
export class ReportsService {
  constructor(
    @Inject(DATABASE_POOL) private readonly pool: Pool,
    private readonly queue: ReportQueueService
  ) {}

  async create(dto: CreateReportJobDto, user: AuthUser) {
    if (dto.startDate && dto.endDate && dto.startDate > dto.endDate) {
      throw new BadRequestException("startDate must be before endDate");
    }

    const parameters = {
      startDate: dto.startDate ?? null,
      endDate: dto.endDate ?? null,
      regionCode: dto.regionCode ?? null
    };

    const result = await this.pool.query<ReportJobRow>(
      `
      INSERT INTO report_jobs (report_type, parameters, requested_by)
      VALUES ($1, $2::jsonb, $3)
      RETURNING
        id,
        report_type,
        status,
        parameters,
        requested_by,
        (SELECT name FROM users WHERE id = $3) AS requester_name,
        export_path,
        row_count,
        error_message,
        created_at,
        started_at,
        completed_at
      `,
      [dto.reportType, JSON.stringify(parameters), user.id]
    );

    const job = result.rows[0];
    await this.queue.enqueueReport({
      id: job.id,
      reportType: job.report_type,
      requestedBy: user.id,
      parameters
    });

    return mapReportJob(job);
  }

  async list(query: Record<string, unknown>, user: AuthUser) {
    const pagination = paginationFromQuery(query);
    const canViewAll = user.role === "admin" || user.role === "manager";
    const params: unknown[] = [pagination.limit, pagination.offset];
    const ownershipWhere = canViewAll ? "" : "WHERE rj.requested_by = $3";
    const countWhere = canViewAll ? "" : "WHERE rj.requested_by = $1";
    if (!canViewAll) {
      params.push(user.id);
    }

    const [rows, count] = await Promise.all([
      this.pool.query<ReportJobRow>(
        `
        SELECT
          rj.id,
          rj.report_type,
          rj.status,
          rj.parameters,
          rj.requested_by,
          u.name AS requester_name,
          rj.export_path,
          rj.row_count,
          rj.error_message,
          rj.created_at,
          rj.started_at,
          rj.completed_at
        FROM report_jobs rj
        JOIN users u ON u.id = rj.requested_by
        ${ownershipWhere}
        ORDER BY rj.created_at DESC
        LIMIT $1 OFFSET $2
        `,
        params
      ),
      this.pool.query(
        `
        SELECT count(*)::int AS total
        FROM report_jobs rj
        ${countWhere}
        `,
        canViewAll ? [] : [user.id]
      )
    ]);

    return {
      data: rows.rows.map(mapReportJob),
      page: pagination.page,
      limit: pagination.limit,
      total: count.rows[0].total
    };
  }

  async get(id: string, user: AuthUser) {
    const job = await this.findAuthorizedJob(id, user);
    return mapReportJob(job);
  }

  async getDownload(id: string, user: AuthUser) {
    const job = await this.findAuthorizedJob(id, user);
    if (job.status !== "completed" || !job.export_path) {
      throw new BadRequestException("Report is not ready for download");
    }

    const fileResult = await this.pool.query<{
      storage_path: string;
      file_name: string;
    }>(
      `
      SELECT storage_path, file_name
      FROM export_files
      WHERE report_job_id = $1
      LIMIT 1
      `,
      [id]
    );

    return {
      storagePath: fileResult.rows[0]?.storage_path ?? job.export_path,
      fileName: fileResult.rows[0]?.file_name ?? `report-${id}.csv`
    };
  }

  private async findAuthorizedJob(id: string, user: AuthUser): Promise<ReportJobRow> {
    const result = await this.pool.query<ReportJobRow>(
      `
      SELECT
        rj.id,
        rj.report_type,
        rj.status,
        rj.parameters,
        rj.requested_by,
        u.name AS requester_name,
        rj.export_path,
        rj.row_count,
        rj.error_message,
        rj.created_at,
        rj.started_at,
        rj.completed_at
      FROM report_jobs rj
      JOIN users u ON u.id = rj.requested_by
      WHERE rj.id = $1
      LIMIT 1
      `,
      [id]
    );

    const job = result.rows[0];
    if (!job) {
      throw new NotFoundException("Report job not found");
    }

    const canViewAll = user.role === "admin" || user.role === "manager";
    if (!canViewAll && job.requested_by !== user.id) {
      throw new ForbiddenException("Report job is not visible to this user");
    }

    return job;
  }
}

function mapReportJob(row: ReportJobRow) {
  return {
    id: row.id,
    reportType: row.report_type,
    status: row.status,
    parameters: row.parameters,
    requestedBy: row.requested_by,
    requesterName: row.requester_name,
    exportPath: row.export_path,
    rowCount: row.row_count,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    startedAt: row.started_at,
    completedAt: row.completed_at
  };
}
