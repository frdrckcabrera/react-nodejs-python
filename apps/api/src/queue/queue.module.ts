import { Module } from "@nestjs/common";
import { ReportQueueService } from "./report-queue.service";

@Module({
  providers: [ReportQueueService],
  exports: [ReportQueueService]
})
export class QueueModule {}

