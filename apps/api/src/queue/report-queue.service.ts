import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { createClient } from "redis";
import { getConfig } from "../config/env";

interface ReportQueuePayload {
  id: string;
  reportType: string;
  requestedBy: string;
  parameters: Record<string, unknown>;
}

@Injectable()
export class ReportQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReportQueueService.name);
  private readonly client = createClient({ url: getConfig().redisUrl });

  async onModuleInit() {
    this.client.on("error", (error) => {
      this.logger.error(error);
    });
    await this.client.connect();
  }

  async onModuleDestroy() {
    if (this.client.isOpen) {
      await this.client.quit();
    }
  }

  async enqueueReport(payload: ReportQueuePayload) {
    await this.client.xAdd("report-jobs", "*", {
      jobId: payload.id,
      reportType: payload.reportType,
      requestedBy: payload.requestedBy,
      parameters: JSON.stringify(payload.parameters)
    });

    await this.client.set(`report-job:${payload.id}:status`, "queued", {
      EX: 60 * 60
    });
  }
}

