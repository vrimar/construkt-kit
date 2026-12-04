import { isIsoDate } from "@construkt-kit/utils";
import { NumberParser } from "@internationalized/number";

import type { CellContext, CellEditor, CellOption, CellSpec } from "../columns/types";

export const DEFAULT_LOCALE = "en-US";

export type TextReading = { ok: true; value: unknown } | { ok: false };

const accept = (value: unknown): TextReading => ({ ok: true, value });
const REFUSE: TextReading = { ok: false };

type NumberEditor = Extract<CellEditor, { kind: "number" }>;
type DateEditor = Extract<CellEditor, { kind: "date" }>;

const parsers = new Map<string, NumberParser>();

function numberParser(locale: string, formatOptions: Intl.NumberFormatOptions | undefined) {
  const key = `${locale}\n${JSON.stringify(formatOptions ?? {})}`;
  let parser = parsers.get(key);
  if (!parser) {
    parser = new NumberParser(locale, formatOptions ?? {});
    parsers.set(key, parser);
  }
  return parser;
}

export const withinRange = (value: number, { min, max }: { min?: number; max?: number }) =>
  (min === undefined || value >= min) && (max === undefined || value <= max);

function readNumber(text: string, editor: NumberEditor, locale: string): TextReading {
  const trimmed = text.trim();
  if (trimmed === "") return accept(null);
  const value = numberParser(locale, editor.formatOptions).parse(trimmed);
  return Number.isFinite(value) && withinRange(value, editor) ? accept(value) : REFUSE;
}

function readOption(text: string, options: readonly CellOption[]): TextReading {
  const trimmed = text.trim();
  if (trimmed === "") return accept(null);
  const folded = trimmed.toLocaleLowerCase();
  const option =
    options.find((candidate) => candidate.label === trimmed) ??
    options.find((candidate) => String(candidate.value) === trimmed) ??
    options.find((candidate) => candidate.label.toLocaleLowerCase() === folded);
  return option ? accept(option.value) : REFUSE;
}

function readDate(text: string, { min, max }: DateEditor): TextReading {
  const trimmed = text.trim();
  if (trimmed === "") return accept(null);
  if (!isIsoDate(trimmed)) return REFUSE;
  return (min === undefined || trimmed >= min) && (max === undefined || trimmed <= max)
    ? accept(trimmed)
    : REFUSE;
}

/** The value typed or pasted text gives a cell: through its `parse`, else as its editor reads it. */
export function readCellText<TRow, TNode>(
  spec: CellSpec<TRow, TNode>,
  text: string,
  ctx: CellContext<TRow>,
  locale: string,
): TextReading {
  if (spec.parse) return accept(spec.parse(text, ctx));
  const { editor } = spec;
  switch (editor?.kind) {
    case "number":
      return readNumber(text, editor, locale);
    case "select":
      return readOption(text, editor.options);
    case "date":
      return readDate(text, editor);
    default:
      return accept(text);
  }
}
