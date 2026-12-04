import { clampValue } from "@construkt-kit/utils";

import { token } from "#styled-system/tokens";
import type { Token } from "#styled-system/types";

const STEPS = 7;
const MIDDLE = (STEPS + 1) / 2;

/** Which chart scale shades a value: one hue for magnitude, or two poles about a midpoint. */
export type HeatPalette = "sequential" | "diverging";

export interface HeatOptions {
  /** @default 0 */
  min?: number | undefined;
  /** @default 1 */
  max?: number | undefined;
  /** @default "sequential" */
  palette?: HeatPalette | undefined;
  /** The value that shades neutral on the diverging palette. @default halfway from `min` to `max` */
  midpoint?: number | undefined;
}

/**
 * The step, 1–7, of `chart.sequential` or `chart.diverging` that shades `value`. Sequential
 * splits `min`–`max` into seven equal bins; diverging gives each side of `midpoint` three, with
 * the middle step for values near it.
 */
export function heatStep(
  value: number,
  { min = 0, max = 1, palette = "sequential", midpoint = (min + max) / 2 }: HeatOptions = {},
): number {
  const held = clampValue(value, min, max);
  if (palette === "sequential") {
    const share = max === min ? 1 : (held - min) / (max - min);
    return Math.min(STEPS, 1 + Math.floor(share * STEPS));
  }
  const reach = held < midpoint ? midpoint - min : max - midpoint;
  const share = reach === 0 ? 0 : (held - midpoint) / reach;
  return MIDDLE + Math.round(share * (MIDDLE - 1));
}

/**
 * The background and readable text colour that shade `value`, as `chart.*` token variables, for
 * a cell that paints its own colours, such as a DataGrid column's `cell.style`.
 */
export function heatColors(
  value: number,
  options: HeatOptions = {},
): { background: string; color: string } {
  const step = heatStep(value, options);
  const path = `colors.chart.${options.palette ?? "sequential"}.${step}`;
  return {
    background: token.var(path as Token),
    color: token.var(`${path}.fg` as Token),
  };
}
