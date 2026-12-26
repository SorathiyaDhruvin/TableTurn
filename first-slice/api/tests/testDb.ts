// The test database is separate and is wiped on every run.
// Local default: the Docker database on port 5433. CI sets TEST_DATABASE_URL.
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://tt:tt@localhost:5433/tabletturn_test";
