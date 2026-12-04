import { readFileSync } from "node:fs";

import { createTsdownConfig } from "@construkt-kit/config/tsdown";

const manifest = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8")) as {
  dependencies: Record<string, string>;
  peerDependencies: Record<string, string>;
};
const external = [...Object.keys(manifest.peerDependencies), ...Object.keys(manifest.dependencies)];

export default createTsdownConfig({
  entry: { index: "src/index.ts", preset: "src/preset/index.ts" },
  platform: "neutral",
  // One file per module, so an app's bundler drops the editors it doesn't import.
  unbundle: true,
  fixedExtension: true,
  neverBundle: external.map((name) => new RegExp(`^${name}(/|$)`)),
  deps: { onlyImport: external },
});
