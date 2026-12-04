import { clampValue } from "@construkt-kit/utils";
import type { ComponentProps, CSSProperties } from "react";

import { createSlotRecipeContext } from "#styled-system/jsx";
import { cellBar } from "#styled-system/recipes";

import { dataAttr, renderable } from "../../primitives/render";

const { withProvider, withContext } = createSlotRecipeContext(cellBar);

const StyledRoot = withProvider(renderable.span, "root");
const Track = withContext(renderable.span, "track");
const Fill = withContext(renderable.span, "fill");
const Baseline = withContext(renderable.span, "baseline");
const Label = withContext(renderable.span, "label");

export interface CellBarProps extends ComponentProps<typeof StyledRoot> {
  /** The value the bar's length shows. Children show it in words. */
  value: number;
  /** @default 0 */
  min?: number | undefined;
  max: number;
}

/**
 * A bar sized to `value` beside its label, for a table or DataGrid cell. It grows from zero,
 * leftwards in `chart.diverging.1` for a value below it, so give `min` below zero for those.
 * The track takes the room the cell gives it, `--cell-bar-track-w` (4rem) at least.
 */
export function CellBar({ value, min = 0, max, children, style, ...props }: CellBarProps) {
  const percent = (amount: number) =>
    max === min ? 0 : ((clampValue(amount, min, max) - min) / (max - min)) * 100;
  const zero = percent(clampValue(0, min, max));
  const end = percent(value);
  return (
    <StyledRoot
      {...props}
      style={
        {
          "--cell-bar-start": Math.min(zero, end),
          "--cell-bar-size": Math.abs(end - zero),
          "--cell-bar-zero": zero,
          ...style,
        } as CSSProperties
      }
    >
      <Track aria-hidden>
        {min < 0 && max > 0 && <Baseline />}
        <Fill data-negative={dataAttr(value < 0)} />
      </Track>
      {children != null && <Label>{children}</Label>}
    </StyledRoot>
  );
}
