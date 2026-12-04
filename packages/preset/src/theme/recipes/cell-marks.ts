import { defineRecipe, defineSlotRecipe } from "@pandacss/dev";
import type { GlobalVarsDefinition } from "@pandacss/types";

/**
 * Set inline by the marks: where a bar starts, how long it is and where zero sits, as
 * percentages of the track. Set by apps: the bar track's and label's least widths, a heat
 * tile's least width and the significance slot's width.
 */
export const cellMarkGlobalVars: GlobalVarsDefinition = {
  "--cell-bar-start": { syntax: "*", inherits: true },
  "--cell-bar-size": { syntax: "*", inherits: true },
  "--cell-bar-zero": { syntax: "*", inherits: true },
  "--cell-bar-track-w": { syntax: "*", inherits: true },
  "--cell-bar-label-w": { syntax: "*", inherits: true },
  "--cell-heat-w": { syntax: "*", inherits: true },
  "--significance-w": { syntax: "*", inherits: true },
};

const SURFACE_GAP = "2px";

export const cellBar = defineSlotRecipe({
  className: "cell-bar",
  slots: ["root", "track", "fill", "baseline", "label"],
  base: {
    root: {
      "--cell-bar-color": "colors.chart.emphasis",
      "--cell-bar-negative-color": "colors.chart.diverging.1",
      display: "flex",
      flex: "1",
      alignItems: "center",
      gap: "2",
      minWidth: "0",
    },
    track: {
      position: "relative",
      flex: "1 0 var(--cell-bar-track-w, 4rem)",
      height: "0.625rem",
    },
    fill: {
      position: "absolute",
      insetBlock: "0",
      insetInlineStart: "calc(var(--cell-bar-start) * 1%)",
      width: "calc(var(--cell-bar-size) * 1%)",
      bg: "var(--cell-bar-color)",
      borderEndRadius: "2px",
      "&[data-negative]": {
        bg: "var(--cell-bar-negative-color)",
        borderEndRadius: "0",
        borderStartRadius: "2px",
      },
    },
    baseline: {
      position: "absolute",
      insetBlock: "-0.5",
      insetInlineStart: "calc(var(--cell-bar-zero) * 1%)",
      width: "1px",
      bg: "border.emphasized",
    },
    label: {
      display: "inline-flex",
      justifyContent: "flex-end",
      alignItems: "baseline",
      gap: "0.5",
      minWidth: "var(--cell-bar-label-w, 4ch)",
      fontVariantNumeric: "tabular-nums",
      whiteSpace: "nowrap",
    },
  },
});

export const cellHeat = defineRecipe({
  className: "cell-heat",
  base: {
    display: "flex",
    flex: "1",
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "0.5",
    minWidth: "var(--cell-heat-w, 3.5rem)",
    marginBlock: `calc(${SURFACE_GAP} / 2)`,
    px: "1.5",
    borderRadius: "sm",
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  },
});

export const significanceLetters = defineSlotRecipe({
  className: "significance-letters",
  slots: ["root", "letters", "description"],
  base: {
    root: {
      display: "inline-block",
      minWidth: "var(--significance-w, 2ch)",
      textAlign: "start",
      fontSize: "0.75em",
      fontWeight: "semibold",
      lineHeight: "1",
      letterSpacing: "wide",
      verticalAlign: "super",
      color: "inherit",
    },
    description: {
      srOnly: true,
    },
  },
});
