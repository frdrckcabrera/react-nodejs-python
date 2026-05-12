import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { DatabaseModule } from "./database/database.module";
import { HealthController } from "./health.controller";
import { OrdersModule } from "./orders/orders.module";
import { OutletsModule } from "./outlets/outlets.module";
import { QueueModule } from "./queue/queue.module";
import { ReportsModule } from "./reports/reports.module";

@Module({
  imports: [
    DatabaseModule,
    QueueModule,
    AuthModule,
    DashboardModule,
    OrdersModule,
    OutletsModule,
    ReportsModule
  ],
  controllers: [HealthController]
})
export class AppModule {}

