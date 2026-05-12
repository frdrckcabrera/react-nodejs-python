import { Module } from "@nestjs/common";
import { DATABASE_POOL, databasePoolProvider } from "./database.provider";

@Module({
  providers: [databasePoolProvider],
  exports: [DATABASE_POOL]
})
export class DatabaseModule {}
