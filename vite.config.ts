import { defineConfig } from "vitest/config";

export default defineConfig({
  base: process.env.PAGES_BASE ?? "/",
  build: { target: "es2022" },
  test: { include: ["tests/**/*.test.ts"] },
});
