import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DatabaseModule } from "../database/database.module";
import { OutletsController } from "./outlets.controller";
import { OutletsService } from "./outlets.service";

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [OutletsController],
  providers: [OutletsService]
})
export class OutletsModule {}

