import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "vite";

const ENTRY = "\0consumer";
const NODE_MODULE = /.*[\\/]node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)[\\/]/;

/**
 * Builds, as an app's Vite build would, a module that imports only `name` from the built package at `packageRoot`, and
 * lists what the bundle holds, sorted: a dependency by its package name, any other module by its path from
 * `packageRoot`, such as `dist/query.mjs`. What `external` matches stays out of the bundle.
 */
export async function bundledModules(
  packageRoot: URL,
  name: string,
  { external = [] }: { external?: RegExp[] } = {},
): Promise<string[]> {
  const root = fileURLToPath(packageRoot);
  const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as {
    name: string;
  };
  const result = await build({
    root,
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
      rollupOptions: { input: ENTRY, preserveEntrySignatures: "exports-only", external },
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
          : path.relative(root, id).replaceAll("\\", "/"),
      );
    }
  }
  return [...modules].sort();
}
