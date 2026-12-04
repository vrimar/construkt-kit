import { createTsdownConfig } from "@construkt-kit/config/tsdown";

const VENDORED = /(?:^|\/)node_modules\/(?!.*\/node_modules\/)(.+)$/;
const RELATIVE_STYLED_SYSTEM = /(["'])(?:\.\.\/)+styled-system\/([\w-]+)\1/g;

export default createTsdownConfig({
  tsconfig: "tsconfig.build.json",
  entry: { index: "src/index.ts", testing: "src/testing/index.ts" },
  checks: {
    pluginTimings: false,
  },
  // The node platform bundles deps' CommonJS builds, which drags a node:module import into index.
  platform: "neutral",
  unbundle: true,
  fixedExtension: true,
  inputOptions: { resolve: { mainFields: ["module", "main"] } },
  // package.json's sideEffects names bundled dependencies by their dist/vendor path.
  outputOptions: (options) => ({
    ...options,
    entryFileNames: (chunk) => {
      const names = options.entryFileNames ?? "[name].mjs";
      const name = typeof names === "function" ? names(chunk) : names;
      const vendored = VENDORED.exec(chunk.name)?.[1];
      return vendored ? name.replace("[name]", `vendor/${vendored}`) : name;
    },
  }),
  plugins: [
    {
      // TypeScript writes inferred styled-system types as relative directory imports, which Node ESM can't resolve.
      name: "styled-system-type-imports",
      generateBundle: (_, bundle) => {
        for (const chunk of Object.values(bundle)) {
          if (chunk.type === "chunk" && chunk.fileName.endsWith(".d.mts")) {
            chunk.code = chunk.code.replaceAll(RELATIVE_STYLED_SYSTEM, "$1#styled-system/$2$1");
          }
        }
      },
    },
  ],
  neverBundle: [
    "react",
    "react-dom",
    // styled-system ships as files; bundling it would duplicate the runtime its `panda lib` exports serve.
    /^#styled-system\//,
    /^(\.\.\/)+styled-system\//,
    /^@playwright\/test(\/|$)/,
  ],
  deps: {
    // Atlaskit ships no exports map, so Node ESM can only load it from our bundle.
    onlyBundle: [
      /^@atlaskit\/pragmatic-drag-and-drop/,
      "@babel/runtime",
      "bind-event-listener",
      "raf-schd",
    ],
  },
});
