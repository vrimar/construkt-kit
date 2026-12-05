import { jsdomSetup } from "@construkt-kit/story-kit/vitest";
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
          name: "unit",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: [jsdomSetup],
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
