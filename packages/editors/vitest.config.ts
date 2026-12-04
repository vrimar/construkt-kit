import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "core",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "bundle",
          environment: "node",
          include: ["test/**/*.test.ts"],
        },
      },
    ],
  },
});
