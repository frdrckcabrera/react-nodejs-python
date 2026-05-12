import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards
} from "@nestjs/common";
import type { Response } from "express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { AuthGuard, type AuthenticatedRequest } from "../auth/auth.guard";
import { getConfig } from "../config/env";
import { CreateReportJobDto } from "./dto/create-report-job.dto";
import { ReportsService } from "./reports.service";

@Controller("reports")
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post("jobs")
  create(@Body() dto: CreateReportJobDto, @Req() request: AuthenticatedRequest) {
    return this.reportsService.create(dto, request.user);
  }

  @Get("jobs")
  list(@Query() query: Record<string, unknown>, @Req() request: AuthenticatedRequest) {
    return this.reportsService.list(query, request.user);
  }

  @Get("jobs/:id")
  get(@Param("id") id: string, @Req() request: AuthenticatedRequest) {
    return this.reportsService.get(id, request.user);
  }

  @Get("jobs/:id/download")
  async download(
    @Param("id") id: string,
    @Req() request: AuthenticatedRequest,
    @Res() response: Response
  ) {
    const download = await this.reportsService.getDownload(id, request.user);
    const exportDir = resolve(getConfig().exportDir);
    const filePath = resolve(download.storagePath);

    if (!filePath.startsWith(exportDir) || !existsSync(filePath)) {
      throw new BadRequestException("Export file is not available");
    }

    return response.download(filePath, download.fileName);
  }
}
