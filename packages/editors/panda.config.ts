import { defineConfig } from "@pandacss/dev";

import { editorsPreset } from "./src/preset";

export default defineConfig({
  designSystem: "@construkt-kit/ui",
  presets: [editorsPreset],
  include: [],
  outdir: "styled-system",
});
