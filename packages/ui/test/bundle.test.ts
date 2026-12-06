import { bundledModules } from "@construkt-kit/story-kit/bundle";
import { expect, it } from "vitest";

const UNRELATED =
  /^(@internationalized\/|@tanstack\/|qrcode\.react$|react-resizable-panels$|dist\/vendor\/|dist\/components\/(Carousel|DataTable|DatePicker|QrCode|Sortable|Splitter|Tree)\/|styled-system\/recipes\/(carousel|date-picker|qr-code|sortable|splitter|table|tree-view)\.js$)/;

it("bundles an app's Button without the other components' code", async () => {
  const modules = await bundledModules(new URL("..", import.meta.url), "Button", {
    external: [/^react(-dom)?(\/|$)/],
  });

  expect(modules).toContain("styled-system/recipes/button.js");
  expect(modules.filter((item) => UNRELATED.test(item))).toEqual([]);
}, 60_000);
