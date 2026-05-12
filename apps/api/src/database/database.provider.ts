import { Provider } from "@nestjs/common";
import { Pool } from "pg";
import { getConfig } from "../config/env";

export const DATABASE_POOL = Symbol("DATABASE_POOL");

export const databasePoolProvider: Provider = {
  provide: DATABASE_POOL,
  useFactory: () => new Pool({ connectionString: getConfig().databaseUrl })
};

