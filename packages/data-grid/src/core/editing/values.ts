import type { CellContext, CellSpec } from "../columns/types";

export type TextReading = { ok: true; value: unknown } | { ok: false };

const accept = (value: unknown): TextReading => ({ ok: true, value });

/** The value typed or pasted text gives a cell: through its `parse`, else the text itself. */
export function readCellText<TRow, TNode>(
  spec: CellSpec<TRow, TNode>,
  text: string,
  ctx: CellContext<TRow>,
): TextReading {
  return accept(spec.parse ? spec.parse(text, ctx) : text);
}
