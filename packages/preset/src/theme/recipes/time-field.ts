import { defineSlotRecipe } from "@pandacss/dev";

import { type ControlSize, controlH, controlInputText, controlPx } from "./control-size";
import { insetRingWithin, invalidRing } from "./input";

const tier = (size: ControlSize) => ({
  root: {
    ...controlInputText(size),
    height: controlH(size),
    px: `calc(${controlPx(size)} - 0.25rem)`,
  },
});

export const timeField = defineSlotRecipe({
  className: "time-field",
  slots: ["root", "segment", "literal"],
  base: {
    root: {
      display: "inline-flex",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: "0",
      borderWidth: "1px",
      borderColor: "border.control",
      borderRadius: "md",
      bg: "bg.control",
      fontVariantNumeric: "tabular-nums",
      ...insetRingWithin,
      _invalid: invalidRing,
      "&[data-disabled]": { layerStyle: "disabled" },
    },
    segment: {
      width: "calc(2ch + 0.5rem)",
      px: "1",
      py: "0",
      border: "none",
      outline: "none",
      bg: "transparent",
      color: "fg",
      font: "inherit",
      textAlign: "center",
      borderRadius: "sm",
      caretColor: "transparent",
      "&[data-period]": { width: "auto" },
      "&[data-placeholder]": { color: "fg.subtle" },
      _focus: { bg: "colorPalette.subtle.bg", color: "colorPalette.subtle.fg" },
      _selection: { bg: "transparent" },
    },
    literal: {
      color: "fg.muted",
      whiteSpace: "pre",
    },
  },
  defaultVariants: {
    size: "md",
  },
  variants: {
    size: {
      sm: tier("sm"),
      md: tier("md"),
      lg: tier("lg"),
    },
  },
});
