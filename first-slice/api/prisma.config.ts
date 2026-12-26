import { defineConfig } from "prisma/config";

// Prisma 7 does not read .env by itself. Load it here so `npm run migrate` uses the same settings as the API.
try {
  process.loadEnvFile();
} catch {
  // no .env file: fall back to the defaults below, or to variables already set
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: process.env.DATABASE_URL ?? "postgresql://tt:tt@localhost:5433/tabletturn",
  },
});
