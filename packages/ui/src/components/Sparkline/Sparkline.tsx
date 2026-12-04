import { NumberFormatter } from "@internationalized/number";
import type { ComponentProps, CSSProperties } from "react";

import { createSlotRecipeContext } from "#styled-system/jsx";
import { sparkline } from "#styled-system/recipes";

import { useLocale } from "../../primitives/locale";
import { dataAttr, renderable } from "../../primitives/render";

const { withProvider, withContext } = createSlotRecipeContext(sparkline);

const StyledRoot = withProvider(renderable.span, "root");
const Plot = withContext(renderable.span, "plot");
const Svg = withContext(renderable.svg, "svg");
// A styled path would swallow `d` as a style prop.
const pathClasses = sparkline();
const Bar = withContext(renderable.span, "bar");
const Marker = withContext(renderable.span, "marker");

export type SparklineVariant = "line" | "area" | "bar";

export interface SparklineSummaryDetails {
  values: readonly number[];
  first: string;
  last: string;
  min: string;
  max: string;
}

export interface SparklineTranslations {
  /** Follows `label` in the accessible name. @default "<first> to <last>, low <min>, high <max>", or "no data" */
  summary?: ((details: SparklineSummaryDetails) => string) | undefined;
}

type StyledRootProps = ComponentProps<typeof StyledRoot>;

export interface SparklineProps extends Omit<StyledRootProps, "children"> {
  /** The values in order, oldest first. */
  values: readonly number[];
  /** What the values measure, such as "Completes per day": the start of the accessible name. */
  label: string;
  /** A line, a line over a shaded area, or one bar per value from zero. @default "line" */
  variant?: SparklineVariant | undefined;
  /** Marks the last value in `chart.emphasis`. @default true */
  highlightLast?: boolean | undefined;
  /** How the summary formats values. */
  formatOptions?: Intl.NumberFormatOptions | undefined;
  translations?: SparklineTranslations | undefined;
}

function defaultSummary({ values, first, last, min, max }: SparklineSummaryDetails) {
  return values.length === 0 ? "no data" : `${first} to ${last}, low ${min}, high ${max}`;
}

/** A small, axis-free trend of `values`, named for screen readers by `label` and a summary. */
export function Sparkline({
  values,
  label,
  variant = "line",
  highlightLast = true,
  formatOptions,
  translations,
  ...props
}: SparklineProps) {
  const { locale } = useLocale();
  const formatter = new NumberFormatter(locale, formatOptions);
  const count = values.length;
  const bars = variant === "bar";
  const low = Math.min(...values, ...(bars ? [0] : []));
  const high = Math.max(...values, ...(bars ? [0] : []));
  const y = (value: number) => (high === low ? 50 : ((high - value) / (high - low)) * 100);
  const x = (index: number) => (count === 1 ? 50 : (index / (count - 1)) * 100);
  const format = (value: number | undefined) =>
    value === undefined ? "" : formatter.format(value);
  const summary = (translations?.summary ?? defaultSummary)({
    values,
    first: format(values[0]),
    last: format(values.at(-1)),
    min: format(count ? Math.min(...values) : undefined),
    max: format(count ? Math.max(...values) : undefined),
  });
  const last = values.at(-1);
  const line = values.map((value, i) => `${i ? "L" : "M"}${x(i)} ${y(value)}`).join(" ");

  return (
    <StyledRoot
      role="img"
      aria-label={`${label}: ${summary}`}
      {...props}
    >
      <Plot style={{ "--sparkline-count": count } as CSSProperties}>
        {bars ? (
          values.map((value, i) => (
            <Bar
              key={i}
              data-negative={dataAttr(value < 0)}
              data-highlighted={dataAttr(highlightLast && i === count - 1)}
              style={{
                left: `${(i / count) * 100}%`,
                top: `${y(Math.max(value, 0))}%`,
                bottom: `${100 - y(Math.min(value, 0))}%`,
              }}
            />
          ))
        ) : (
          <Svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
            focusable="false"
          >
            {variant === "area" && count > 1 && (
              <path
                className={pathClasses.area}
                d={`${line} L100 100 L0 100 Z`}
              />
            )}
            {count > 0 && (
              <path
                className={pathClasses.line}
                d={line}
              />
            )}
          </Svg>
        )}
        {!bars && highlightLast && last !== undefined && (
          <Marker style={{ left: `${x(count - 1)}%`, top: `${y(last)}%` }} />
        )}
      </Plot>
    </StyledRoot>
  );
}
