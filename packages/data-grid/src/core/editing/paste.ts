import type { CellBlock } from "../clipboard/decode";
import type { CellPosition } from "../selection/navigation";
import type { IndexRect } from "../selection/ranges";

export interface PasteTarget {
  rect: IndexRect;
  textAt: (row: number, column: number) => string | undefined;
}

/**
 * Where a block of cells lands: repeated over the one selected range when the range is a whole
 * number of blocks, a single cell filling all of it; otherwise once, from the range's or the
 * active cell's top-left corner.
 */
export function pasteTarget(
  cells: CellBlock,
  ranges: readonly IndexRect[],
  active: CellPosition,
): PasteTarget {
  const height = cells.length;
  const width = Math.max(...cells.map((row) => row.length));
  const range: IndexRect | undefined = ranges[0];
  const top = range?.top ?? active.row;
  const left = range?.left ?? active.column;
  const tiles =
    range !== undefined &&
    cells.every((row) => row.length === width) &&
    (range.bottom - range.top + 1) % height === 0 &&
    (range.right - range.left + 1) % width === 0;
  const rect =
    tiles && range ? range : { top, left, bottom: top + height - 1, right: left + width - 1 };
  return {
    rect,
    textAt: (row, column) => cells[(row - top) % height]?.[(column - left) % width],
  };
}
