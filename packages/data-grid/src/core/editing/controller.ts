import type { CellBlock } from "../clipboard/decode";
import { type ColumnModel, headerText } from "../columns/columnModel";
import type { CellRenderContext, CellSpec } from "../columns/types";
import type { FlashTargets } from "../flash";
import type { RowModel } from "../rows/rowModel";
import type { RowId } from "../rows/rowNode";
import type { CellPosition } from "../selection/navigation";
import type { IndexRect } from "../selection/ranges";
import type { CellAddress, GridTarget } from "../selection/types";
import type { CellSpan } from "../spans/spanIndex";
import type { Channels } from "../store/channels";
import { pasteTarget } from "./paste";
import { DEFAULT_LOCALE, readCellText } from "./values";

export const EDITING_CHANNEL = "editing";

export interface EditState {
  target: GridTarget;
  text: string;
}

export interface CellChange<TRow> {
  rowId: RowId;
  columnId: string;
  row: TRow;
  /** The typed text, through the cell's `parse` when it has one. */
  value: unknown;
  previousValue: unknown;
}

/** Why a paste left a cell as it was. */
export type PasteRejection = "readOnly" | "invalid" | "unloaded";

export interface RejectedCell extends CellAddress {
  /** The text pasted into the cell. */
  text: string;
  /**
   * `"readOnly"`: the cell isn't `editable`. `"invalid"`: the text makes no value for its editor.
   * `"unloaded"`: a `rowLoader` hasn't loaded the row.
   */
  reason: PasteRejection;
}

export interface CellsChangeDetails {
  source: "edit" | "paste";
  /** Cells a paste refused; empty for an edit. */
  rejected: readonly RejectedCell[];
  /** Pasted cells past the last row or column, which have nowhere to go. */
  outside: number;
}

export interface PasteOutcome {
  changed: number;
  /** Rejected cells and cells past the grid's edge. */
  refused: number;
}

export interface HeaderRename {
  columnId: string;
  name: string;
}

export interface EditingOptions<TRow> {
  /**
   * Called with the cells an edit commits, or a paste changes; the grid keeps showing `rows` until
   * they change. A paste calls it once, with the cells it refused in `details`, even when it changed
   * none.
   */
  onCellsChange?: (changes: readonly CellChange<TRow>[], details: CellsChangeDetails) => void;
  /** Called when a header rename commits with a different name. */
  onHeaderRename?: (rename: HeaderRename) => void;
  /**
   * BCP 47 tag the number and date editors write and read in, and pasted numbers are read in.
   * Defaults to `"en-US"`; the grid doesn't follow ui's `LocaleProvider`.
   */
  locale?: string;
}

export const EDITING_OPTION_KEYS = {
  onCellsChange: true,
  onHeaderRename: true,
  locale: true,
} as const satisfies Record<keyof EditingOptions<unknown>, true>;

export interface EditingHost<TRow, TNode> {
  readonly channels: Channels;
  readonly rowModel: RowModel<TRow>;
  readonly columns: ColumnModel<TRow, TNode>;
  readonly spans: { readonly active: boolean; spanAt(row: number, column: number): CellSpan };
  activePosition(): CellPosition | null;
  setActiveCell(position: CellPosition): void;
  positionOf(address: CellAddress): CellPosition | null;
  addressOf(position: CellPosition): CellAddress | null;
  resolveCell(
    row: number,
    column: number,
  ): { spec: CellSpec<TRow, TNode>; ctx: CellRenderContext<TRow> };
  rangeRects(): IndexRect[];
  selectRect(rect: IndexRect): void;
  flash(targets: FlashTargets): void;
}

const NO_REJECTIONS: readonly RejectedCell[] = [];
const EDIT: CellsChangeDetails = { source: "edit", rejected: NO_REJECTIONS, outside: 0 };

export class GridEditing<TRow, TNode> {
  private current: EditState | null = null;

  constructor(
    private readonly host: EditingHost<TRow, TNode>,
    private readonly options: () => EditingOptions<TRow>,
  ) {}

  get state(): EditState | null {
    return this.current;
  }

  get locale(): string {
    return this.options().locale ?? DEFAULT_LOCALE;
  }

  canEditCell({ row, column }: CellPosition): boolean {
    if (row < 0 || row >= this.host.rowModel.rowCount) return false;
    if (column < 0 || column >= this.host.columns.leaves.length) return false;
    const kind = this.host.rowModel.kindOf(row);
    if (kind === "fullWidth" || kind === "placeholder") return false;
    return this.host.resolveCell(row, column).spec.editable === true;
  }

  editingColumn(rowId: RowId): number {
    const target = this.current?.target;
    if (target?.kind !== "cell" || target.rowId !== rowId) return -1;
    return this.host.columns.indexOf(target.columnId);
  }

  isRenaming(columnId: string): boolean {
    const target = this.current?.target;
    return target?.kind === "header" && target.columnId === columnId;
  }

  startCell(position: CellPosition): boolean {
    const address = this.host.addressOf(position);
    if (!address || !this.canEditCell(position)) return false;
    const { ctx } = this.host.resolveCell(position.row, position.column);
    this.host.channels.batch(() => {
      this.host.setActiveCell(position);
      this.open({ target: { kind: "cell", ...address }, text: ctx.formattedValue });
    });
    return true;
  }

  startHeader(columnId: string): boolean {
    const cell = this.host.columns.headerCell(columnId);
    if (!cell?.def.headerEditable) return false;
    this.host.channels.batch(() => {
      const row = this.host.activePosition()?.row ?? 0;
      if (this.host.rowModel.rowCount > 0) this.host.setActiveCell({ row, column: cell.first });
      this.open({ target: { kind: "header", columnId }, text: headerText(cell.def) });
    });
    return true;
  }

  commit(text: string): void {
    const state = this.current;
    if (!state) return;
    this.close();
    if (text === state.text) return;
    const { target } = state;
    if (target.kind === "header") {
      this.options().onHeaderRename?.({ columnId: target.columnId, name: text });
      return;
    }
    const position = this.host.positionOf(target);
    if (!position) return;
    const { spec, ctx } = this.host.resolveCell(position.row, position.column);
    const reading = readCellText(spec, text, ctx, this.locale);
    if (reading.ok) this.report(target, reading.value);
  }

  /** Commits a typed editor's value, such as a number or an option's value; the same value reports nothing. */
  commitValue(value: unknown): void {
    const target = this.current?.target;
    if (target?.kind !== "cell") return;
    this.close();
    this.report(target, value);
  }

  private report({ rowId, columnId }: CellAddress, value: unknown) {
    const position = this.host.positionOf({ rowId, columnId });
    if (!position) return;
    const { ctx } = this.host.resolveCell(position.row, position.column);
    if (Object.is(value, ctx.value)) return;
    this.options().onCellsChange?.(
      [{ rowId, columnId, row: ctx.row, value, previousValue: ctx.value }],
      EDIT,
    );
  }

  /**
   * Writes a block of cells over the selected range or from the active cell, through
   * `onCellsChange`; `"refused"` while several ranges are selected, `null` with nowhere to paste.
   */
  paste(cells: CellBlock): PasteOutcome | "refused" | null {
    const onCellsChange = this.options().onCellsChange;
    const active = this.host.activePosition();
    if (!onCellsChange || !active || this.current || cells.length === 0) return null;
    const ranges = this.host.rangeRects();
    if (ranges.length > 1) return "refused";
    const { rect, textAt } = pasteTarget(cells, ranges, active);
    const { rowModel, columns, spans } = this.host;
    const changes: CellChange<TRow>[] = [];
    const rejected: RejectedCell[] = [];
    let outside = 0;
    for (let row = rect.top; row <= rect.bottom; row++) {
      for (let column = rect.left; column <= rect.right; column++) {
        const text = textAt(row, column);
        if (text === undefined) continue;
        if (row >= rowModel.rowCount || column >= columns.leaves.length) {
          outside++;
          continue;
        }
        if (spans.active) {
          const span = spans.spanAt(row, column);
          if (span.row !== row || span.column !== column) continue;
        }
        const address = this.host.addressOf({ row, column });
        if (!address) continue;
        if (rowModel.kindOf(row) === "placeholder") {
          rejected.push({ ...address, text, reason: "unloaded" });
          continue;
        }
        const { spec, ctx } = this.host.resolveCell(row, column);
        if (text === ctx.formattedValue) continue;
        if (!this.canEditCell({ row, column })) {
          rejected.push({ ...address, text, reason: "readOnly" });
          continue;
        }
        const reading = readCellText(spec, text, ctx, this.locale);
        if (!reading.ok) {
          rejected.push({ ...address, text, reason: "invalid" });
          continue;
        }
        if (Object.is(reading.value, ctx.value)) continue;
        changes.push({ ...address, row: ctx.row, value: reading.value, previousValue: ctx.value });
      }
    }
    if (changes.length + rejected.length + outside === 0) return { changed: 0, refused: 0 };
    const bottom = Math.min(rect.bottom, rowModel.rowCount - 1);
    const right = Math.min(rect.right, columns.leaves.length - 1);
    this.host.channels.batch(() => {
      if (bottom > rect.top || right > rect.left) this.host.selectRect({ ...rect, bottom, right });
      if (rejected.length > 0) this.host.flash({ cells: rejected, kind: "danger" });
    });
    onCellsChange(changes, { source: "paste", rejected, outside });
    return { changed: changes.length, refused: rejected.length + outside };
  }

  cancel(): void {
    if (this.current) this.close();
  }

  dropIfGone(): void {
    const target = this.current?.target;
    if (!target) return;
    const gone =
      target.kind === "cell"
        ? this.host.positionOf(target) === null
        : !this.host.columns.headerCell(target.columnId);
    if (gone) this.close();
  }

  private open(state: EditState) {
    this.current = state;
    this.host.channels.notify(EDITING_CHANNEL);
  }

  private close() {
    this.current = null;
    this.host.channels.notify(EDITING_CHANNEL);
  }
}
