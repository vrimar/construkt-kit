import { formatIsoDate } from "@construkt-kit/utils";

import { joinRange } from "../../foundations/rangeText";
import { type DateValue, joinDates } from "./dateUtils";
import type { CalendarMode } from "./types";

const pad = (value: number) => String(value).padStart(2, "0");

/** The date as ISO `YYYY-MM-DD`, then its time of day as `HH:mm` when it has one. */
export const formatIsoDateTime = (value: DateValue): string =>
  "hour" in value
    ? `${formatIsoDate(value)} ${pad(value.hour)}:${pad(value.minute)}`
    : formatIsoDate(value);

/** The default label format: with the time of day once the picker has a time field. */
export const defaultFormatValue = (props: object) =>
  "granularity" in props && props.granularity === "minute" ? formatIsoDateTime : formatIsoDate;

export const getDisplayLabel = (
  value: DateValue[],
  selectionMode: CalendarMode,
  placeholder = "Select date",
  formatValue: (value: DateValue) => string = formatIsoDate,
): string => {
  if (value.length === 0) return placeholder;
  if (selectionMode === "range" && value.length === 2) {
    return joinRange(formatValue(value[0]), formatValue(value[1]));
  }
  if (selectionMode === "multiple") return joinDates(value.map(formatValue));
  return formatValue(value[0]);
};
