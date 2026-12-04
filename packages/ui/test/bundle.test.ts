import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "vite";
import { expect, it } from "vitest";

const ENTRY = "\0consumer";
const NODE_MODULE = /.*[\\/]node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)[\\/]/;
const UNRELATED =
  /^(@internationalized\/|@tanstack\/|qrcode\.react$|react-resizable-panels$|dist\/vendor\/|dist\/components\/(Carousel|DataTable|DatePicker|QrCode|Sortable|Splitter|Tree)\/|styled-system\/recipes\/(carousel|date-picker|qr-code|sortable|splitter|table|tree-view)\.js$)/;
const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  name: string;
};

async function bundledModules(name: string) {
  const result = await build({
    root: packageRoot,
    configFile: false,
    logLevel: "silent",
    plugins: [
      {
        name: "consumer",
        resolveId: (id) => (id === ENTRY ? id : null),
        load: (id) =>
          id === ENTRY
            ? `import { ${name} } from "${manifest.name}";\nexport { ${name} };\n`
            : null,
      },
    ],
    build: {
      write: false,
      rollupOptions: {
        input: ENTRY,
        preserveEntrySignatures: "exports-only",
        external: [/^react(-dom)?(\/|$)/],
      },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((bundle) =>
    "output" in bundle ? bundle.output : [],
  );
  const modules = new Set<string>();
  for (const chunk of outputs) {
    if (chunk.type !== "chunk") continue;
    for (const id of chunk.moduleIds) {
      const dependency = NODE_MODULE.exec(id)?.[1];
      modules.add(
        dependency
          ? dependency.replaceAll("\\", "/")
          : path.relative(packageRoot, id).replaceAll("\\", "/"),
      );
    }
  }
  return [...modules].sort();
}

it("bundles an app's Button without the other components' code", async () => {
  const modules = await bundledModules("Button");

  expect(modules).toContain("styled-system/recipes/button.js");
  expect(modules.filter((item) => UNRELATED.test(item))).toEqual([]);
}, 60_000);
