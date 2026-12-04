import type { ComponentProps } from "react";

import { styled } from "#styled-system/jsx";
import { cellHeat } from "#styled-system/recipes";

import { renderable } from "../../primitives/render";
import { type HeatOptions, heatColors, heatStep } from "./heat";

const StyledCellHeat = styled(renderable.span, cellHeat);

export interface CellHeatProps extends ComponentProps<typeof StyledCellHeat>, HeatOptions {
  /** The value that picks the shade. Children show it. */
  value: number;
}

/**
 * A tile shaded by `value` on the `chart.sequential` or `chart.diverging` palette, with its
 * children in the step's readable text colour, for a table or DataGrid cell.
 */
export function CellHeat({ value, min, max, palette, midpoint, style, ...props }: CellHeatProps) {
  const options = { min, max, palette, midpoint };
  return (
    <StyledCellHeat
      data-step={heatStep(value, options)}
      {...props}
      style={{ ...heatColors(value, options), ...style }}
    />
  );
}
