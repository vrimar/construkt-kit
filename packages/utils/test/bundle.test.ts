import { bundledModules } from "@construkt-kit/story-kit/bundle";
import { expect, it } from "vitest";

const UNRELATED =
  /^(dayjs|zod)$|^dist\/(color|data-table|date|enum|number|string|validation)\.mjs$/;

it.each([
  ["buildQueryString", "dist/query.mjs"],
  ["isIsoDate", "dist/iso-date.mjs"],
])(
  "bundles an app's %s without the other modules or their dependencies",
  async (name, own) => {
    const modules = await bundledModules(new URL("..", import.meta.url), name);

    expect(modules).toContain(own);
    expect(modules.filter((item) => UNRELATED.test(item))).toEqual([]);
  },
  60_000,
);
