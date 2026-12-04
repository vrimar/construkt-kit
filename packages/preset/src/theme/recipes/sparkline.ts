import { defineSlotRecipe } from "@pandacss/dev";
import type { GlobalVarsDefinition } from "@pandacss/types";

import { onSurface } from "../layer-styles";

/** How many values the sparkline shows, set on its plot, so each bar takes an equal share. */
export const sparklineGlobalVars: GlobalVarsDefinition = {
  "--sparkline-count": { syntax: "*", inherits: true },
};

const MARKER = "8px";
const GAP = "2px";

export const sparkline = defineSlotRecipe({
  className: "sparkline",
  slots: ["root", "plot", "svg", "line", "area", "bar", "marker"],
  base: {
    root: {
      "--sparkline-color": "colors.chart.muted",
      "--sparkline-accent": "colors.chart.emphasis",
      display: "inline-block",
      flexShrink: 0,
      verticalAlign: "middle",
      p: `calc(${MARKER} / 2)`,
    },
    plot: {
      position: "relative",
      display: "block",
      width: "full",
      height: "full",
    },
    svg: {
      display: "block",
      width: "full",
      height: "full",
      overflow: "visible",
    },
    line: {
      fill: "none",
      stroke: "var(--sparkline-color)",
      strokeWidth: "2px",
      strokeLinejoin: "round",
      strokeLinecap: "round",
      vectorEffect: "non-scaling-stroke",
    },
    area: {
      fill: "var(--sparkline-color)",
      fillOpacity: "0.12",
      stroke: "none",
    },
    bar: {
      position: "absolute",
      width: `calc(100% / var(--sparkline-count) - ${GAP})`,
      marginInlineStart: `calc(${GAP} / 2)`,
      bg: "var(--sparkline-color)",
      borderTopRadius: "1px",
      "&[data-negative]": { borderTopRadius: "0", borderBottomRadius: "1px" },
      "&[data-highlighted]": { bg: "var(--sparkline-accent)" },
    },
    marker: {
      position: "absolute",
      width: MARKER,
      height: MARKER,
      translate: "-50% -50%",
      borderRadius: "full",
      bg: "var(--sparkline-accent)",
      boxShadow: `0 0 0 2px ${onSurface()}`,
    },
  },
  defaultVariants: {
    tone: "muted",
    size: "md",
  },
  variants: {
    tone: {
      muted: {},
      emphasis: {
        root: { "--sparkline-color": "colors.chart.emphasis" },
      },
    },
    size: {
      sm: { root: { width: "16", height: "5" } },
      md: { root: { width: "24", height: "7" } },
      lg: { root: { width: "32", height: "10" } },
    },
  },
});
