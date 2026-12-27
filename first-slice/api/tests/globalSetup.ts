import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { TEST_DATABASE_URL } from "./testDb.js";

// Builds a clean test database from the migration SQL before every run.
export default async function setup() {
  const url = TEST_DATABASE_URL;
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  const dir = join(process.cwd(), "prisma", "migrations");
  for (const name of readdirSync(dir).filter((n) => /^\d/.test(n)).sort()) {
    await client.query(readFileSync(join(dir, name, "migration.sql"), "utf8"));
  }
  await client.end();
}
