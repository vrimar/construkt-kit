import { Time } from "@internationalized/date";
import {
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { createSlotRecipeContext } from "#styled-system/jsx";
import { timeField } from "#styled-system/recipes";

import { useFieldContext, useFieldFocusControl } from "../../primitives/field";
import { useLocale } from "../../primitives/locale";
import { dataAttr, renderable } from "../../primitives/render";

const { withProvider, withContext } = createSlotRecipeContext(timeField);

const StyledRoot = withProvider(renderable.div, "root");
const StyledSegment = withContext(renderable.input, "segment");
const Literal = withContext(renderable.span, "literal");

type SegmentName = "hour" | "minute" | "dayPeriod";
type Part = { segment: SegmentName } | { literal: string };

interface Segments {
  /** 0–23, or null while empty. */
  hour: number | null;
  minute: number | null;
  pm: boolean;
}

export interface TimeFieldTranslations {
  /** @default "hour" */
  hour?: string | undefined;
  /** @default "minute" */
  minute?: string | undefined;
  /** @default "AM/PM" */
  dayPeriod?: string | undefined;
  /** What a screen reader hears for an empty segment. @default "empty" */
  empty?: string | undefined;
}

type StyledRootProps = ComponentProps<typeof StyledRoot>;

export interface TimeFieldProps extends Omit<StyledRootProps, "defaultValue" | "children"> {
  /** The time of day, or `null` while a segment is empty. */
  value?: Time | null | undefined;
  defaultValue?: Time | null | undefined;
  /** Called with the time once hour and minute are both set, and with `null` when one is cleared. */
  onValueChange?: ((value: Time | null) => void) | undefined;
  /** 12 shows an AM/PM segment. @default the locale's */
  hourCycle?: 12 | 24 | undefined;
  /** How far the arrow keys move the minutes. @default 1 */
  minuteStep?: number | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  /** Orders the segments and picks the clock in this locale instead of the `LocaleProvider`'s. */
  locale?: string | undefined;
  translations?: TimeFieldTranslations | undefined;
}

const SAMPLE_AM = new Date(2000, 0, 1, 1, 5);
const SAMPLE_PM = new Date(2000, 0, 1, 13, 5);

function localeParts(locale: string, hourCycle: 12 | 24 | undefined) {
  const format = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    ...(hourCycle && { hourCycle: hourCycle === 12 ? "h12" : "h23" }),
  });
  const cycle = format.resolvedOptions().hourCycle;
  const twelve = cycle === "h11" || cycle === "h12";
  const parts: Part[] = format.formatToParts(SAMPLE_PM).flatMap((part): Part[] => {
    if (part.type === "hour" || part.type === "minute") return [{ segment: part.type }];
    if (part.type === "dayPeriod") return [{ segment: "dayPeriod" }];
    if (part.type === "literal") return [{ literal: part.value }];
    return [];
  });
  const period = (date: Date) =>
    format.formatToParts(date).find((part) => part.type === "dayPeriod")?.value ?? "";
  return { twelve, parts, am: period(SAMPLE_AM), pm: period(SAMPLE_PM) };
}

const toSegments = (time: Time | null | undefined, pm = false): Segments =>
  time
    ? { hour: time.hour, minute: time.minute, pm: time.hour >= 12 }
    : { hour: null, minute: null, pm };

const toTime = ({ hour, minute }: Segments) =>
  hour === null || minute === null ? null : new Time(hour, minute);

const sameTime = (a: Time | null | undefined, b: Time | null | undefined) =>
  (a ?? null) === (b ?? null) || (!!a && !!b && a.compare(b) === 0);

const wrap = (value: number, min: number, max: number) =>
  ((((value - min) % (max - min + 1)) + (max - min + 1)) % (max - min + 1)) + min;

const pad = (value: number) => String(value).padStart(2, "0");

const typedText = (event: ChangeEvent<HTMLInputElement>) => {
  const { data } = event.nativeEvent as InputEvent;
  return data ?? event.currentTarget.value;
};

/**
 * A time of day typed or stepped segment by segment, hour and minute in the locale's order,
 * with an AM/PM segment where the locale or `hourCycle` uses a 12-hour clock.
 */
export function TimeField({
  value,
  defaultValue,
  onValueChange,
  hourCycle,
  minuteStep = 1,
  disabled = false,
  readOnly = false,
  locale: localeProp,
  translations,
  ...props
}: TimeFieldProps) {
  const context = useLocale();
  const locale = localeProp ?? context.locale;
  const field = useFieldContext();
  const { twelve, parts, am, pm } = localeParts(locale, hourCycle);
  const controlled = value !== undefined;
  const [segments, setSegments] = useState(() => toSegments(controlled ? value : defaultValue));
  const [seenValue, setSeenValue] = useState(value);
  const inputs = useRef(new Map<SegmentName, HTMLInputElement>());
  const typed = useRef("");
  const [selectFocused, setSelectFocused] = useState(0);
  const locked = disabled || readOnly || !!field?.disabled || !!field?.readOnly;

  if (controlled && !sameTime(value, seenValue)) {
    setSeenValue(value);
    if (!sameTime(value, toTime(segments))) setSegments(toSegments(value, segments.pm));
  }

  useFieldFocusControl(() => inputs.current.get("hour")?.focus());

  useLayoutEffect(() => {
    const active = document.activeElement;
    for (const input of inputs.current.values()) if (input === active) input.select();
  }, [segments, selectFocused]);

  const update = (next: Segments) => {
    setSegments(next);
    setSelectFocused((n) => n + 1);
    const time = toTime(next);
    if (!sameTime(time, toTime(segments))) onValueChange?.(time);
  };

  const order = parts.flatMap((part) =>
    "segment" in part && (part.segment !== "dayPeriod" || twelve) ? [part.segment] : [],
  );
  const focusNext = (from: SegmentName, step: 1 | -1) => {
    const next = order[order.indexOf(from) + step];
    if (next) inputs.current.get(next)?.focus();
  };

  const range = (name: "hour" | "minute") =>
    name === "minute" ? { min: 0, max: 59 } : twelve ? { min: 1, max: 12 } : { min: 0, max: 23 };
  const shown = (name: "hour" | "minute") => {
    const amount = segments[name];
    if (amount === null) return null;
    return name === "hour" && twelve ? amount % 12 || 12 : amount;
  };
  const setNumber = (name: "hour" | "minute", amount: number | null) => {
    if (name === "minute") return update({ ...segments, minute: amount });
    const hour = amount === null ? null : twelve ? (amount % 12) + (segments.pm ? 12 : 0) : amount;
    update({ ...segments, hour });
  };
  const setPm = (next: boolean) =>
    update({
      ...segments,
      pm: next,
      hour: segments.hour === null ? null : (segments.hour % 12) + (next ? 12 : 0),
    });

  const onNumberKey = (name: "hour" | "minute") => (event: KeyboardEvent<HTMLInputElement>) => {
    const { min, max } = range(name);
    const step = name === "minute" ? minuteStep : 1;
    const current = shown(name);
    const keys: Record<string, () => void> = {
      ArrowUp: () => setNumber(name, current === null ? min : wrap(current + step, min, max)),
      ArrowDown: () => setNumber(name, current === null ? max : wrap(current - step, min, max)),
      Home: () => setNumber(name, min),
      End: () => setNumber(name, max),
      Backspace: () => setNumber(name, null),
      Delete: () => setNumber(name, null),
      ArrowLeft: () => focusNext(name, -1),
      ArrowRight: () => focusNext(name, 1),
    };
    const run = keys[event.key];
    if (!run || locked) return;
    event.preventDefault();
    typed.current = "";
    run();
  };

  const onNumberInput = (name: "hour" | "minute") => (event: ChangeEvent<HTMLInputElement>) => {
    const digit = typedText(event).replace(/\D/g, "").slice(-1);
    if (!digit || locked) return;
    const { min, max } = range(name);
    let buffer = typed.current + digit;
    if (Number(buffer) > max) buffer = digit;
    typed.current = buffer;
    const amount = Number(buffer);
    if (amount >= min) setNumber(name, amount);
    else setSelectFocused((n) => n + 1);
    if (buffer.length === 2 || amount * 10 > max) {
      typed.current = "";
      focusNext(name, 1);
    }
  };

  const onPeriodKey = (event: KeyboardEvent<HTMLInputElement>) => {
    const keys: Record<string, () => void> = {
      ArrowUp: () => setPm(!segments.pm),
      ArrowDown: () => setPm(!segments.pm),
      ArrowLeft: () => focusNext("dayPeriod", -1),
      ArrowRight: () => focusNext("dayPeriod", 1),
    };
    const run = keys[event.key];
    if (!run || locked) return;
    event.preventDefault();
    run();
  };

  const onPeriodInput = (event: ChangeEvent<HTMLInputElement>) => {
    const letter = typedText(event).slice(-1).toLocaleLowerCase(locale);
    if (locked) return;
    if (am.toLocaleLowerCase(locale).startsWith(letter)) setPm(false);
    else if (pm.toLocaleLowerCase(locale).startsWith(letter)) setPm(true);
    else setSelectFocused((n) => n + 1);
  };

  const empty = translations?.empty ?? "empty";
  const register = (name: SegmentName) => (input: HTMLInputElement | null) => {
    if (input) inputs.current.set(name, input);
    else inputs.current.delete(name);
  };
  const common = {
    type: "text",
    autoComplete: "off",
    spellCheck: false,
    disabled: disabled || field?.disabled,
    readOnly: readOnly || field?.readOnly,
    onFocus: () => {
      typed.current = "";
      setSelectFocused((n) => n + 1);
    },
  } as const;

  const renderNumber = (name: "hour" | "minute") => {
    const amount = shown(name);
    const { min, max } = range(name);
    return (
      <StyledSegment
        key={name}
        ref={register(name)}
        {...common}
        role="spinbutton"
        inputMode="numeric"
        aria-label={translations?.[name] ?? name}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={amount ?? undefined}
        aria-valuetext={amount === null ? empty : pad(amount)}
        data-placeholder={dataAttr(amount === null)}
        value={amount === null ? "––" : pad(amount)}
        onKeyDown={onNumberKey(name)}
        onChange={onNumberInput(name)}
      />
    );
  };

  return (
    <StyledRoot
      role="group"
      aria-labelledby={field?.labelId}
      aria-describedby={field?.describedBy}
      data-disabled={dataAttr(disabled || !!field?.disabled)}
      data-invalid={dataAttr(!!field?.invalid)}
      {...props}
    >
      {parts.map((part, index) => {
        if ("literal" in part) {
          return (
            <Literal
              key={`literal-${index}`}
              aria-hidden
            >
              {part.literal}
            </Literal>
          );
        }
        if (part.segment !== "dayPeriod") return renderNumber(part.segment);
        if (!twelve) return null;
        const label = segments.pm ? pm : am;
        return (
          <StyledSegment
            key="dayPeriod"
            ref={register("dayPeriod")}
            {...common}
            role="spinbutton"
            data-period=""
            size={Math.max(2, label.length)}
            aria-label={translations?.dayPeriod ?? "AM/PM"}
            aria-valuemin={0}
            aria-valuemax={1}
            aria-valuenow={segments.pm ? 1 : 0}
            aria-valuetext={label}
            value={label}
            onKeyDown={onPeriodKey}
            onChange={onPeriodInput}
          />
        );
      })}
    </StyledRoot>
  );
}
