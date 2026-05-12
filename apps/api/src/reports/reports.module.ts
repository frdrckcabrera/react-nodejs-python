import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DatabaseModule } from "../database/database.module";
import { QueueModule } from "../queue/queue.module";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({
  imports: [AuthModule, DatabaseModule, QueueModule],
  controllers: [ReportsController],
  providers: [ReportsService]
})
export class ReportsModule {}

