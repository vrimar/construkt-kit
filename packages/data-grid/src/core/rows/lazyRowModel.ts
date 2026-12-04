import type { RowKind, RowModel } from "./rowModel";
import type { RowId, RowNode } from "./rowNode";

export interface RowRequest {
  /** First row, by display index. */
  start: number;
  /** Row past the last one. */
  end: number;
  /** Aborts once the rows have scrolled far out of view or the grid reloads. */
  signal: AbortSignal;
}

/** Rows loaded on demand, a block at a time, from a source whose size is known. */
export interface RowLoader<TRow> {
  /** Every row the source holds, loaded or not. */
  rowCount: number;
  /** The rows from `start` up to `end`, in display order; reject to show the block as failed. */
  loadRows: (request: RowRequest) => Promise<readonly TRow[]>;
  /** Rows per request. Default 100. */
  blockSize?: number;
}

export type BlockStatus = "loading" | "failed";

type Block<TRow> =
  | { status: "loading"; controller: AbortController }
  | { status: "failed" }
  | { status: "loaded"; nodes: RowNode<TRow>[]; refresh: AbortController | null };

export interface LazyRowsHost<TRow> {
  getRowId(row: TRow): RowId;
  isFullWidthRow(row: TRow): boolean;
  /** Rows `start` up to `end` loaded, failed or went back to placeholders. */
  changed(start: number, end: number): void;
}

const DEFAULT_BLOCK_SIZE = 100;

const blockSizeOf = (loader: RowLoader<unknown>) =>
  Math.max(1, Math.floor(loader.blockSize ?? DEFAULT_BLOCK_SIZE));
const PLACEHOLDER = "\u0000row ";

/** The id a row has until it loads; it keeps naming the same display index after it does. */
export const placeholderId = (index: number): RowId => `${PLACEHOLDER}${index}`;

const placeholderIndex = (id: RowId) =>
  typeof id === "string" && id.startsWith(PLACEHOLDER) ? Number(id.slice(PLACEHOLDER.length)) : -1;

export const isPlaceholder = <TRow>(node: RowNode<TRow>) =>
  placeholderIndex(node.id) >= 0 && node.index >= 0;

/**
 * A flat row model over a `RowLoader`: rows in loaded blocks are the loader's, the rest are
 * placeholders. Only the blocks the visible window and its overscan touch stay in memory.
 */
export class LazyRowModel<TRow> implements RowModel<TRow> {
  private readonly blocks = new Map<number, Block<TRow>>();
  private readonly loadedIndex = new Map<RowId, number>();
  private count: number;
  private wanted: { first: number; last: number } | null = null;
  private disposed = false;

  constructor(
    private loader: RowLoader<TRow>,
    private readonly host: LazyRowsHost<TRow>,
  ) {
    this.count = Math.max(0, Math.floor(loader.rowCount));
  }

  get blockSize(): number {
    return blockSizeOf(this.loader);
  }

  /** Takes a loader that reads the same source, keeping loaded rows; `false` for another source. */
  update(loader: RowLoader<TRow>): boolean {
    if (loader.loadRows !== this.loader.loadRows || blockSizeOf(loader) !== this.blockSize) {
      return false;
    }
    this.loader = loader;
    this.setRowCount(loader.rowCount);
    return true;
  }

  get rowCount(): number {
    return this.count;
  }

  /** The loaded rows, in display order. */
  loadedNodes(): RowNode<TRow>[] {
    return [...this.blocks.entries()]
      .sort(([a], [b]) => a - b)
      .flatMap(([, block]) => (block.status === "loaded" ? block.nodes : []));
  }

  loadedNode(id: RowId): RowNode<TRow> | undefined {
    const index = this.loadedIndex.get(id);
    return index === undefined ? undefined : this.loaded(index);
  }

  /** `null` for a loaded row; a row its block's response left out counts as failed. */
  statusOf(index: number): BlockStatus | null {
    const block = this.blocks.get(this.blockOf(index));
    if (block?.status === "loaded") return this.loaded(index) ? null : "failed";
    return block?.status === "failed" ? "failed" : "loading";
  }

  /** The failed blocks among rows `start` up to `end`, each whole. */
  failedRanges(start: number, end: number): { start: number; end: number }[] {
    const ranges: { start: number; end: number }[] = [];
    for (let block = this.blockOf(start); block * this.blockSize < end; block++) {
      if (this.blocks.get(block)?.status !== "failed") continue;
      const first = block * this.blockSize;
      ranges.push({ start: first, end: Math.min(this.count, first + this.blockSize) });
    }
    return ranges;
  }

  nodeAt(index: number): RowNode<TRow> {
    if (index < 0 || index >= this.count)
      throw new RangeError(`DataGrid: no row at index ${index}`);
    return (
      this.loaded(index) ?? {
        id: placeholderId(index),
        data: undefined as TRow,
        index,
        version: 0,
      }
    );
  }

  indexOf(id: RowId): number {
    const index = this.loadedIndex.get(id) ?? placeholderIndex(id);
    return index < this.count ? index : -1;
  }

  kindOf(index: number): RowKind {
    const node = this.loaded(index);
    if (!node) return "placeholder";
    return this.host.isFullWidthRow(node.data) ? "fullWidth" : "leaf";
  }

  depthOf(): number {
    return 0;
  }

  hasChildren(): boolean {
    return false;
  }

  isExpanded(): boolean {
    return false;
  }

  parentOf(): number {
    return -1;
  }

  ancestorAt(index: number): number {
    return index;
  }

  subtreeEnd(index: number): number {
    return index + 1;
  }

  positionInSet(index: number): { position: number; size: number } {
    return { position: index + 1, size: this.count };
  }

  childIdsOf(): readonly RowId[] {
    return [];
  }

  parentIdOf(): RowId | undefined {
    return undefined;
  }

  /** Loads the blocks rows `first` to `last` touch, and lets go of every block beyond them. */
  request(first: number, last: number): void {
    if (this.disposed || this.count === 0 || last < first) {
      this.wanted = null;
      return;
    }
    this.wanted = { first, last };
    const from = this.blockOf(Math.max(0, first));
    const to = this.blockOf(Math.min(this.count - 1, last));
    for (const [block, state] of this.blocks) {
      if (block >= from && block <= to) continue;
      this.drop(block, state);
    }
    for (let block = from; block <= to; block++) {
      if (!this.blocks.has(block)) this.load(block, null);
    }
  }

  /** Loads a failed block again. */
  retry(index: number): boolean {
    if (this.statusOf(index) !== "failed") return false;
    const block = this.blockOf(index);
    const state = this.blocks.get(block);
    if (state) this.drop(block, state);
    this.load(block, null);
    this.changedBlock(block);
    return true;
  }

  /** Loads every wanted block again, showing the rows it has until the new ones arrive. */
  reload(): void {
    for (const [block, state] of this.blocks) {
      if (state.status === "loaded") this.load(block, state);
      else this.drop(block, state);
    }
    this.host.changed(0, this.count);
    if (this.wanted) this.request(this.wanted.first, this.wanted.last);
  }

  setRowCount(rowCount: number): void {
    const next = Math.max(0, Math.floor(rowCount));
    if (next === this.count) return;
    const from = Math.min(next, this.count);
    this.count = next;
    for (const [block, state] of this.blocks) {
      if (block * this.blockSize >= next) this.drop(block, state);
      else if (state.status === "loaded" && (block + 1) * this.blockSize > next) {
        for (const node of state.nodes.splice(next - block * this.blockSize)) {
          this.loadedIndex.delete(node.id);
        }
      }
    }
    this.host.changed(from, this.count);
  }

  dispose(): void {
    this.disposed = true;
    for (const [block, state] of this.blocks) this.drop(block, state);
  }

  private blockOf(index: number) {
    return Math.floor(index / this.blockSize);
  }

  private changedBlock(block: number) {
    const start = block * this.blockSize;
    this.host.changed(start, Math.min(this.count, start + this.blockSize));
  }

  private loaded(index: number): RowNode<TRow> | undefined {
    const block = this.blocks.get(this.blockOf(index));
    return block?.status === "loaded"
      ? block.nodes[index - this.blockOf(index) * this.blockSize]
      : undefined;
  }

  private drop(block: number, state: Block<TRow>) {
    if (state.status === "loading") state.controller.abort();
    if (state.status === "loaded") {
      state.refresh?.abort();
      for (const node of state.nodes) this.loadedIndex.delete(node.id);
    }
    this.blocks.delete(block);
  }

  private load(block: number, current: Extract<Block<TRow>, { status: "loaded" }> | null) {
    const controller = new AbortController();
    const state: Block<TRow> = current
      ? { ...current, refresh: controller }
      : { status: "loading", controller };
    current?.refresh?.abort();
    this.blocks.set(block, state);
    const start = block * this.blockSize;
    const end = Math.min(this.count, start + this.blockSize);
    const request = { start, end, signal: controller.signal };
    // The grid asks for rows while React renders it; the app's loader must run after.
    Promise.resolve()
      .then(() => (this.blocks.get(block) === state ? this.loader.loadRows(request) : []))
      .then(
        (rows) => {
          if (this.blocks.get(block) !== state) return;
          if (state.status === "loaded") {
            for (const node of state.nodes) this.loadedIndex.delete(node.id);
          }
          const nodes = rows.slice(0, end - start).map((data, offset) => {
            const id = this.host.getRowId(data);
            this.loadedIndex.set(id, start + offset);
            return { id, data, index: start + offset, version: 1 };
          });
          this.blocks.set(block, { status: "loaded", nodes, refresh: null });
          this.changedBlock(block);
        },
        () => {
          if (this.blocks.get(block) !== state) return;
          if (state.status === "loaded") {
            for (const node of state.nodes) this.loadedIndex.delete(node.id);
          }
          this.blocks.set(block, { status: "failed" });
          this.changedBlock(block);
        },
      );
  }
}
