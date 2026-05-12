export interface AppConfig {
  port: number;
  databaseUrl: string;
  redisUrl: string;
  jwtSecret: string;
  exportDir: string;
  corsOrigin: string;
}

export function getConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 3000),
    databaseUrl: requiredEnv("DATABASE_URL"),
    redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
    jwtSecret: requiredEnv("JWT_SECRET"),
    exportDir: process.env.EXPORT_DIR ?? "exports",
    corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173"
  };
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set`);
  }
  return value;
}
