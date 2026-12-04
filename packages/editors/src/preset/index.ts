import { type Preset, definePreset } from "@pandacss/dev";

import { proseGlobalCss } from "./prose";

/**
 * Panda preset carrying the editors' recipes and the prose rules `Markdown` renders with. Import
 * it and add it next to the app's `designSystem`: `presets: [editorsPreset]`.
 */
export const editorsPreset: Preset = definePreset({
  name: "@construkt-kit/editors",
  globalCss: { extend: proseGlobalCss },
});
