import { expect, test, vi } from "vitest";

import type { ColumnDef } from "./columns/types";
import { GridCore } from "./grid";
import type { CellRange } from "./selection/types";

interface Row {
  id: number;
  label: string;
  source: string;
  count: number;
}

const rows: Row[] = Array.from({ length: 4 }, (_, id) => ({
  id,
  label: `L${id}`,
  source: `S${id}`,
  count: id,
}));

const columnDefs: ColumnDef<Row>[] = [
  { id: "label", field: "label", cell: { editable: true } },
  { id: "source", field: "source" },
  { id: "count", field: "count", cell: { editable: true, parse: (text) => Number(text) } },
];

const cellRange = (from: [number, string], to: [number, string]): CellRange => ({
  start: { rowId: from[0], columnId: from[1] },
  end: { rowId: to[0], columnId: to[1] },
});

test("a block pastes from the active cell, refuses read-only cells it would change, counts what falls past the last row and selects what it covered", () => {
  const onCellsChange = vi.fn();
  const onCellSelectionChange = vi.fn();
  const grid = new GridCore<Row>({
    rows,
    getRowId: (row) => row.id,
    columnDefs,
    onCellsChange,
    onCellSelectionChange,
  });
  grid.setActiveCell({ row: 2, column: 0 });

  const outcome = grid.editing.paste([
    ["New", "x", "7"],
    ["L3", "S3", "8"],
    ["Lost", "z", "9"],
  ]);

  expect(outcome).toEqual({ changed: 3, refused: 4 });
  expect(onCellsChange).toHaveBeenCalledTimes(1);
  expect(onCellsChange).toHaveBeenCalledWith(
    [
      { rowId: 2, columnId: "label", row: rows[2], value: "New", previousValue: "L2" },
      { rowId: 2, columnId: "count", row: rows[2], value: 7, previousValue: 2 },
      { rowId: 3, columnId: "count", row: rows[3], value: 8, previousValue: 3 },
    ],
    {
      source: "paste",
      rejected: [{ rowId: 2, columnId: "source", text: "x", reason: "readOnly" }],
      outside: 3,
    },
  );
  expect(onCellSelectionChange).toHaveBeenLastCalledWith([cellRange([2, "label"], [3, "count"])]);
});

test("one value fills the selected range, and several ranges refuse the paste", () => {
  const onCellsChange = vi.fn();
  const options = { rows, getRowId: (row: Row) => row.id, columnDefs, onCellsChange };
  const grid = new GridCore<Row>({
    ...options,
    cellSelection: [cellRange([0, "count"], [2, "count"])],
  });

  grid.editing.paste([["5"]]);

  expect(onCellsChange.mock.calls[0][0].map((change: { value: unknown }) => change.value)).toEqual([
    5, 5, 5,
  ]);

  grid.setOptions({
    ...options,
    cellSelection: [cellRange([0, "label"], [0, "label"]), cellRange([2, "count"], [2, "count"])],
  });
  expect(grid.editing.paste([["5"]])).toBe("refused");
});

test("a paste reads each editor's text: numbers in the grid's locale and range, options by label or value, ISO dates", () => {
  interface Answer {
    id: number;
    share: number | null;
    code: string | null;
    asked: string | null;
  }
  const answers: Answer[] = [0, 1].map((id) => ({ id, share: null, code: null, asked: null }));
  const onCellsChange = vi.fn();
  const grid = new GridCore<Answer>({
    rows: answers,
    getRowId: (row) => row.id,
    columnDefs: [
      {
        id: "share",
        field: "share",
        cell: { editable: true, editor: { kind: "number", max: 100 } },
      },
      {
        id: "code",
        field: "code",
        cell: {
          editable: true,
          editor: {
            kind: "select",
            options: [
              { value: "y", label: "Yes" },
              { value: "n", label: "No" },
            ],
          },
        },
      },
      { id: "asked", field: "asked", cell: { editable: true, editor: { kind: "date" } } },
    ],
    locale: "de-DE",
    onCellsChange,
  });
  grid.setActiveCell({ row: 0, column: 0 });

  grid.editing.paste([
    ["12,5", "yes", "2026-03-01"],
    ["150", "n", "2026-02-30"],
  ]);

  const [changes, details] = onCellsChange.mock.calls[0];
  expect(changes.map((change: { value: unknown }) => change.value)).toEqual([
    12.5,
    "y",
    "2026-03-01",
    "n",
  ]);
  expect(details.rejected.map((cell: { columnId: string }) => cell.columnId)).toEqual([
    "share",
    "asked",
  ]);
});
