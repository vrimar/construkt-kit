import type { SystemStyleObject } from "@pandacss/types";

/** The box around an editor, drawn like the kit's outline inputs, with the ring on focus within. */
export const editorFrame: SystemStyleObject = {
  position: "relative",
  display: "flex",
  width: "100%",
  minWidth: "0",
  borderRadius: "md",
  borderWidth: "1px",
  borderColor: "border.control",
  fontSize: "max(var(--control-input-font-min, 0px), {fontSizes.sm})",
  textAlign: "start",
  transition: "colors",
  focusVisibleRing: "none",
  _focusWithin: {
    borderColor: "var(--focus-ring-color)",
    boxShadow: "inset 0 0 0 1px var(--focus-ring-color)",
  },
  _invalid: { focusRingColor: "border.error", borderColor: "border.error" },
  _disabled: { layerStyle: "disabled" },
};
