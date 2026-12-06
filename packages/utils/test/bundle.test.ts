import { bundledModules } from "@construkt-kit/story-kit/bundle";
import { expect, it } from "vitest";

const UNRELATED =
  /^(dayjs|zod)$|^dist\/(color|data-table|date|enum|number|string|validation)\.mjs$/;

it("bundles an app's buildQueryString without the other modules or their dependencies", async () => {
  const modules = await bundledModules(new URL("..", import.meta.url), "buildQueryString");

  expect(modules).toContain("dist/query.mjs");
  expect(modules.filter((item) => UNRELATED.test(item))).toEqual([]);
}, 60_000);
