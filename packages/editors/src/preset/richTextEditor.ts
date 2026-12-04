import { defineSlotRecipe } from "@pandacss/dev";
import type { SlotRecipeConfig } from "@pandacss/types";

import { editorFrame } from "./frame";

/** A Tiptap editor under a formatting toolbar, framed like the kit's inputs. */
export const richTextEditor: SlotRecipeConfig = defineSlotRecipe({
  className: "rich-text-editor",
  slots: ["root", "toolbar", "content", "token"],
  base: {
    root: {
      ...editorFrame,
      flexDirection: "column",
      fontFamily: "body",
      lineHeight: "1.5",
    },
    toolbar: {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "1",
      padding: "1",
      borderBottomWidth: "1px",
      borderColor: "border",
    },
    content: {
      minHeight:
        "calc(var(--rich-text-editor-min-rows, 3) * 1lh + 2 * var(--control-base-py, 0.4375rem))",
      maxHeight:
        "calc(var(--rich-text-editor-max-rows, 12) * 1lh + 2 * var(--control-base-py, 0.4375rem))",
      overflowY: "auto",
      paddingInline: "var(--control-base-px, {spacing.3})",
      paddingBlock: "var(--control-base-py, 0.4375rem)",
      outline: "0",
      color: "fg",
      "& p.is-editor-empty:first-child::before": {
        content: "attr(data-placeholder)",
        float: "left",
        height: "0",
        color: "fg.subtle",
        pointerEvents: "none",
      },
    },
    token: {
      display: "inline-block",
      paddingInline: "1",
      borderRadius: "sm",
      bg: "colorPalette.subtle.bg",
      color: "colorPalette.subtle.fg",
      fontSize: "0.875em",
      lineHeight: "1.4",
      verticalAlign: "baseline",
      whiteSpace: "nowrap",
      userSelect: "all",
      "&.ProseMirror-selectednode": {
        outlineWidth: "2px",
        outlineStyle: "solid",
        outlineColor: "colorPalette.focusRing",
        outlineOffset: "1px",
      },
    },
  },
});
