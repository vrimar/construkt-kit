import { type Preset, definePreset } from "@pandacss/dev";

import { codeEditor } from "./codeEditor";
import { proseGlobalCss } from "./prose";
import { richTextEditor } from "./richTextEditor";

/**
 * Panda preset carrying the editors' recipes and the prose rules `Markdown` renders with. Import
 * it and add it next to the app's `designSystem`: `presets: [editorsPreset]`. An app that sets
 * its own `staticCss` must list `codeEditor` and `richTextEditor` in it.
 */
export const editorsPreset: Preset = definePreset({
  name: "@construkt-kit/editors",
  globalCss: { extend: proseGlobalCss },
  theme: { extend: { recipes: { codeEditor }, slotRecipes: { richTextEditor } } },
});
