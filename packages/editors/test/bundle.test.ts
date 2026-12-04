import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { build } from "vite";
import { expect, it } from "vitest";

const ENTRY = "\0consumer";
const NODE_MODULE = /.*[\\/]node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)[\\/]/;
const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  name: string;
};

async function bundledPackages(name: string) {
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
        external: [/^react(-dom)?(\/|$)/, /^@construkt-kit\/ui(\/|$)/],
      },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((bundle) =>
    "output" in bundle ? bundle.output : [],
  );
  const packages = new Set<string>();
  for (const chunk of outputs) {
    if (chunk.type !== "chunk") continue;
    for (const id of chunk.moduleIds) {
      const match = NODE_MODULE.exec(id);
      if (match?.[1]) packages.add(match[1].replaceAll("\\", "/"));
    }
  }
  return [...packages].sort();
}

it.each([
  ["CodeEditor", "@codemirror/view", /^(@tiptap\/|prosemirror-|react-markdown$|micromark|mdast-)/],
  ["Markdown", "react-markdown", /^(@tiptap\/|prosemirror-|@codemirror\/|@lezer\/)/],
])(
  "bundles an app's %s without the other editors' code",
  async (name, own, others) => {
    const packages = await bundledPackages(name);

    expect(packages).toContain(own);
    expect(packages.filter((item) => others.test(item))).toEqual([]);
  },
  60_000,
);
