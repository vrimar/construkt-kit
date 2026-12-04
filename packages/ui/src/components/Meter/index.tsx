import { clampValue } from "@construkt-kit/utils";
import { NumberFormatter } from "@internationalized/number";
import { type ComponentProps, type CSSProperties, useId } from "react";

import { createSlotRecipeContext } from "#styled-system/jsx";
import { meter } from "#styled-system/recipes";

import {
  type ReportRendered,
  useReportRendered,
  useRenderedParts,
} from "../../hooks/useRenderedParts";
import { useLocale } from "../../primitives/locale";
import { dataAttr, renderable } from "../../primitives/render";
import { createPartContext } from "../partContext";

const { withProvider, withContext } = createSlotRecipeContext(meter);

const StyledRoot = withProvider(renderable.div, "root");
const StyledLabel = withContext(renderable.span, "label");
const StyledValueText = withContext(renderable.span, "valueText");
const StyledTrack = withContext(renderable.div, "track");
const StyledRange = withContext(renderable.div, "range");
const StyledTarget = withContext(renderable.div, "target");
const StyledView = withContext(renderable.span, "view");

/** `under` below the target, `met` at it, `over` past it. */
export type MeterState = "under" | "met" | "over";

export interface MeterValueTextDetails {
  value: number;
  target: number;
  state: MeterState;
  formatter: Intl.NumberFormat;
}

export interface MeterTranslations {
  /** The visible value text. @default "<value> / <target>" */
  value?: ((details: MeterValueTextDetails) => string) | undefined;
  /** What a screen reader hears for the value. @default "<value> of <target>", then "target met" or "over target" */
  valueText?: ((details: MeterValueTextDetails) => string) | undefined;
}

interface MeterContextValue {
  state: MeterState;
  hasTarget: boolean;
  labelId: string;
  reportRendered: ReportRendered<"label">;
  valueAsString: string;
  meterProps: Record<string, unknown>;
}

const [MeterContext, useMeterContext] = createPartContext<MeterContextValue>("<Meter.Root>");

function defaultValue({ value, target, formatter }: MeterValueTextDetails) {
  return `${formatter.format(value)} / ${formatter.format(target)}`;
}

function defaultValueText({ value, target, state, formatter }: MeterValueTextDetails) {
  const text = `${formatter.format(value)} of ${formatter.format(target)}`;
  return state === "under" ? text : `${text}, ${state === "met" ? "target met" : "over target"}`;
}

type StyledRootProps = ComponentProps<typeof StyledRoot>;

export interface MeterRootProps extends StyledRootProps {
  /** The current amount, such as completes so far. It may pass the target and the end of the track. */
  value: number;
  /** The amount aimed for, such as a quota, marked on the track when it ends short of `max`. @default `max` */
  target?: number | undefined;
  /** @default 0 */
  min?: number | undefined;
  /** Where the track ends. @default `target`, or 100 without one */
  max?: number | undefined;
  /** How the value text formats amounts. */
  formatOptions?: Intl.NumberFormatOptions | undefined;
  translations?: MeterTranslations | undefined;
}

const percentOf = (value: number, min: number, max: number) =>
  max === min ? 100 : ((clampValue(value, min, max) - min) / (max - min)) * 100;

/**
 * An amount against a target, such as a quota's completes: `met` at the target and `over`
 * past it, which switch the fill to the `success` and `warning` palettes.
 */
function Root({
  value,
  target: targetProp,
  min = 0,
  max: maxProp,
  formatOptions,
  translations,
  style,
  ...props
}: MeterRootProps) {
  const { locale } = useLocale();
  const labelId = useId();
  const [rendered, reportRendered] = useRenderedParts<"label">();
  const max = maxProp ?? targetProp ?? 100;
  const target = targetProp ?? max;
  const state: MeterState = value > target ? "over" : value === target ? "met" : "under";
  const formatter = new NumberFormatter(locale, formatOptions);
  const details = { value, target, state, formatter };

  const context: MeterContextValue = {
    state,
    hasTarget: targetProp !== undefined && target < max,
    labelId,
    reportRendered,
    valueAsString: (translations?.value ?? defaultValue)(details),
    meterProps: {
      role: "meter",
      "aria-labelledby": rendered.label,
      "aria-valuemin": min,
      "aria-valuemax": Math.max(max, value),
      "aria-valuenow": value,
      "aria-valuetext": (translations?.valueText ?? defaultValueText)(details),
    },
  };

  return (
    <MeterContext value={context}>
      <StyledRoot
        data-under={dataAttr(state === "under")}
        data-met={dataAttr(state === "met")}
        data-over={dataAttr(state === "over")}
        {...props}
        style={
          {
            "--meter-percent": percentOf(value, min, max),
            "--meter-target-percent": percentOf(target, min, max),
            ...style,
          } as CSSProperties
        }
      />
    </MeterContext>
  );
}

/** Names the meter. */
function Label({ id, ...props }: ComponentProps<typeof StyledLabel>) {
  const context = useMeterContext("Meter.Label");
  const labelId = useReportRendered(context.reportRendered, "label", id ?? context.labelId);
  return (
    <StyledLabel
      id={labelId}
      {...props}
    />
  );
}

/** The value against the target, `120 / 100` by default, unless children replace it. */
function ValueText({ children, ...props }: ComponentProps<typeof StyledValueText>) {
  const context = useMeterContext("Meter.ValueText");
  return (
    <StyledValueText
      aria-hidden
      {...props}
    >
      {children || context.valueAsString}
    </StyledValueText>
  );
}

/** The bar: the element with the `meter` role, holding the range and the target mark. */
function Track({ children, ...props }: ComponentProps<typeof StyledTrack>) {
  const context = useMeterContext("Meter.Track");
  return (
    <StyledTrack
      {...context.meterProps}
      {...props}
    >
      <StyledRange />
      {context.hasTarget && <StyledTarget />}
      {children}
    </StyledTrack>
  );
}

export interface MeterViewProps extends ComponentProps<typeof StyledView> {
  /** The state this view shows in. */
  state: MeterState;
}

/** Content shown only in one state, such as "Over quota" once the value passes the target. */
function View({ state, ...props }: MeterViewProps) {
  const context = useMeterContext("Meter.View");
  return (
    <StyledView
      hidden={state !== context.state}
      {...props}
    />
  );
}

export const Meter = {
  Root,
  Label,
  ValueText,
  Track,
  View,
};
