import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "src/ranking/tests/**/*.test.ts",
      "src/patterns/factory/**/*.test.ts",
      "src/patterns/abstract-factory/**/*.test.ts",
      "src/decorators/tests/**/*.test.ts",
      "src/facade/tests/**/*.test.ts",
      "src/proxy/tests/**/*.test.ts",
      "src/middleware/tests/**/*.test.ts",
      "src/booking/commands/**/*.test.ts",
      "src/booking/events/**/*.test.ts",
      "src/booking/states/**/*.test.ts",
      "src/booking/**/*.integration.test.ts",
      "src/hotel-middleware/tests/**/*.test.ts",
    ],
  },
});