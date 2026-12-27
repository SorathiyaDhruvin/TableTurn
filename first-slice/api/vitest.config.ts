import { defineConfig } from "vitest/config";
import { TEST_DATABASE_URL } from "./tests/testDb.js";

export default defineConfig({
  test: {
    globalSetup: ["tests/globalSetup.ts"],
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: "test-secret-test-secret-test-secret",
      BCRYPT_ROUNDS: "4",
    },
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
