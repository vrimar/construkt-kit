import { defineSlotRecipe } from "@pandacss/dev";
import type { GlobalVarsDefinition } from "@pandacss/types";

import { onSurface } from "../layer-styles";
import { visual } from "./control-size";

/** Where the value and the target sit along the track, as percentages, set on the root. */
export const meterGlobalVars: GlobalVarsDefinition = {
  "--meter-percent": { syntax: "*", inherits: true },
  "--meter-target-percent": { syntax: "*", inherits: true },
};

export const meter = defineSlotRecipe({
  className: "meter",
  slots: ["root", "label", "valueText", "track", "range", "target", "view"],
  base: {
    root: {
      display: "grid",
      gridTemplateColumns: "minmax(0, 1fr) auto",
      alignItems: "baseline",
      columnGap: "3",
      rowGap: "1.5",
      textStyle: "sm",
      "&[data-met]": { colorPalette: "success" },
      "&[data-over]": { colorPalette: "warning" },
    },
    label: {
      fontWeight: "medium",
      minWidth: "0",
    },
    valueText: {
      gridColumn: "2",
      color: "fg.muted",
      fontVariantNumeric: "tabular-nums",
      whiteSpace: "nowrap",
    },
    track: {
      gridColumn: "1 / -1",
      position: "relative",
      bg: "colorPalette.subtle.bg",
      borderRadius: "full",
    },
    range: {
      position: "absolute",
      insetBlock: "0",
      insetInlineStart: "0",
      width: "calc(var(--meter-percent) * 1%)",
      bg: "colorPalette.solid.bg",
      borderRadius: "inherit",
      transitionProperty: "width",
      transitionDuration: "slow",
    },
    target: {
      position: "absolute",
      insetBlock: "-1",
      insetInlineStart: "calc(var(--meter-target-percent) * 1%)",
      width: "2px",
      translate: "-50% 0",
      bg: "fg",
      borderRadius: "full",
      boxShadow: `0 0 0 1px ${onSurface()}`,
      "[dir=rtl] &": { translate: "50% 0" },
    },
    view: {
      gridColumn: "1 / -1",
      color: "fg.muted",
      textStyle: "xs",
    },
  },
  defaultVariants: {
    size: "md",
  },
  variants: {
    size: {
      sm: { track: { h: visual("0.375rem") } },
      md: { track: { h: visual("0.5rem") } },
      lg: { track: { h: visual("0.75rem") } },
    },
  },
});
