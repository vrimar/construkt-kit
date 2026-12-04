import { token } from "#styled-system/tokens";
import type { Token } from "#styled-system/types";

import type { ResolvedColorMode } from "./ColorModeProvider";
import { resolveColor, resolveColors } from "./resolveColor";

const CATEGORICAL_SLOTS = 8;
const SCALE_STEPS = 7;

/** The chart tokens as concrete colours, for chart libraries that draw on a canvas. */
export interface ChartPalette {
  /** `chart.categorical.1`–`8`: series colours, assigned in this order and never cycled. */
  categorical: string[];
  /** `chart.sequential.1`–`7`: one hue from near the surface (low) to far from it (high). */
  sequential: string[];
  /** `chart.diverging.1`–`7`: low pole, neutral midpoint at 4, high pole. */
  diverging: string[];
  /** `chart.emphasis`: the one series or point a chart is about. */
  emphasis: string;
  /** `chart.muted`: the series that give it context, and an "Other" bucket. */
  muted: string;
}

const steps = (name: string, count: number) =>
  Array.from({ length: count }, (_, i) => token.var(`colors.chart.${name}.${i + 1}` as Token));

/**
 * Resolves the chart tokens to `#rrggbb` in `colorScheme`, such as for ECharts' `color` and
 * `visualMap`. Resolve again when the colour mode changes. Browser only.
 */
export function resolveChartPalette(colorScheme: ResolvedColorMode): ChartPalette {
  return {
    categorical: resolveColors(steps("categorical", CATEGORICAL_SLOTS), colorScheme),
    sequential: resolveColors(steps("sequential", SCALE_STEPS), colorScheme),
    diverging: resolveColors(steps("diverging", SCALE_STEPS), colorScheme),
    emphasis: resolveColor(token.var("colors.chart.emphasis"), colorScheme),
    muted: resolveColor(token.var("colors.chart.muted"), colorScheme),
  };
}
