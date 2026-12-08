import { defineConfig } from "vitest/config";
import path from "node:path";

// Testes de integração: usam um banco PostgreSQL real (TEST_DATABASE_URL), nunca o de produção.
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: { "server-only": path.resolve(import.meta.dirname, "tests/support/empty.ts") },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    fileParallelism: false,
    setupFiles: ["tests/integration/setup.ts"],
    testTimeout: 30_000,
  },
});
