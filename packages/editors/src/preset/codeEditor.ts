import { defineRecipe } from "@pandacss/dev";
import type { RecipeConfig, SystemStyleObject } from "@pandacss/types";

const INPUT_FONT = "max(var(--control-input-font-min, 0px), {fontSizes.sm})";

const focusWithinRing: SystemStyleObject = {
  focusVisibleRing: "none",
  _focusWithin: {
    borderColor: "var(--focus-ring-color)",
    boxShadow: "inset 0 0 0 1px var(--focus-ring-color)",
  },
};

/**
 * The frame around a CodeMirror editor, drawn like the kit's inputs. CodeMirror's own styles sit
 * outside the cascade layers, so the editor's theme reads the `--code-editor-*` variables set here.
 */
export const codeEditor: RecipeConfig = defineRecipe({
  className: "code-editor",
  base: {
    "--code-editor-fg": "colors.fg",
    "--code-editor-muted": "colors.fg.muted",
    "--code-editor-placeholder": "colors.fg.subtle",
    "--code-editor-caret": "colors.fg",
    "--code-editor-selection": "colors.colorPalette.subtle.bg",
    "--code-editor-match": "colors.bg.emphasized",
    "--code-editor-token-bg": "colors.colorPalette.subtle.bg",
    "--code-editor-token-fg": "colors.colorPalette.subtle.fg",
    "--code-editor-token-radius": "radii.sm",
    "--code-editor-popup-bg": "colors.neutral.surface.bg",
    "--code-editor-popup-border": "colors.neutral.surface.border",
    "--code-editor-popup-radius": "radii.md",
    "--code-editor-popup-shadow": "shadows.md",
    "--code-editor-option-active-bg": "colors.bg.emphasized",
    "--code-editor-option-h":
      "var(--control-base-row-h, calc(var(--control-base-h, {sizes.9}) - var(--control-step, {sizes.1})))",
    "--code-editor-error": "colors.fg.error",
    "--code-editor-warning": "colors.fg.warning",
    "--code-editor-info": "colors.fg.info",
    "--code-editor-keyword": "colors.purple.fg",
    "--code-editor-string": "colors.green.fg",
    "--code-editor-number": "colors.orange.fg",
    "--code-editor-comment": "colors.fg.muted",
    "--code-editor-function": "colors.blue.fg",
    "--code-editor-type": "colors.teal.fg",
    "--code-editor-property": "colors.cyan.fg",
    "--code-editor-special": "colors.pink.fg",
    "--code-editor-punctuation": "colors.fg.muted",
    "--code-editor-px": "var(--control-base-px, {spacing.3})",
    "--code-editor-py": "var(--control-base-py, 0.4375rem)",
    position: "relative",
    display: "flex",
    width: "100%",
    minWidth: "0",
    borderRadius: "md",
    borderWidth: "1px",
    borderColor: "border.control",
    fontFamily: "mono",
    fontSize: INPUT_FONT,
    lineHeight: "1.5",
    textAlign: "start",
    transition: "colors",
    ...focusWithinRing,
    _invalid: { focusRingColor: "border.error", borderColor: "border.error" },
    _disabled: { layerStyle: "disabled" },
    "& .cm-editor": { flex: "1", minWidth: "0" },
  },
  variants: {
    singleLine: {
      true: {
        "--code-editor-py": "0",
        alignItems: "center",
        height: "var(--control-base-h, {sizes.9})",
        "& .cm-scroller": { scrollbarWidth: "none" },
      },
      false: {
        "& .cm-scroller": {
          minHeight: "calc(var(--code-editor-min-rows, 3) * 1lh + 2 * var(--code-editor-py))",
          maxHeight: "calc(var(--code-editor-max-rows, 12) * 1lh + 2 * var(--code-editor-py))",
          overflow: "auto",
        },
      },
    },
  },
  defaultVariants: { singleLine: false },
});
