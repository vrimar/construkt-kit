import { expect, test } from "vitest";

import type { ColumnDef } from "./columns/types";
import { GridCore } from "./grid";
import type { RowRequest } from "./rows/lazyRowModel";

interface Respondent {
  id: string;
  age: number;
}

interface Pending {
  request: RowRequest;
  resolve: (rows: Respondent[]) => void;
  reject: (error: Error) => void;
}

const columnDefs: ColumnDef<Respondent>[] = [{ id: "age", field: "age" }];
const respondents = (start: number, end: number) =>
  Array.from({ length: end - start }, (_, offset) => ({ id: `r${start + offset}`, age: 20 }));
const settle = () => new Promise((resolve) => setTimeout(resolve));

test("a row loader fetches only the blocks in view, lets go of those scrolled past, and Enter retries a failed one", async () => {
  const pending: Pending[] = [];
  const loadRows = (request: RowRequest) =>
    new Promise<Respondent[]>((resolve, reject) => pending.push({ request, resolve, reject }));
  const grid = new GridCore<Respondent>({
    rowLoader: { rowCount: 10_000, blockSize: 50, loadRows },
    getRowId: (row) => row.id,
    columnDefs,
  });
  const requested = () => pending.map(({ request }) => [request.start, request.end]);
  const block = (start: number) => pending.filter(({ request }) => request.start === start).at(-1);

  grid.setViewport(800, 400);
  expect(requested()).toEqual([]);
  await settle();
  expect(requested()).toEqual([[0, 50]]);
  pending[0].resolve(respondents(0, 50));
  await settle();
  expect(grid.rowModel.nodeAt(3).id).toBe("r3");

  grid.setScroll(5_010 * 36, 0);
  await settle();
  expect(requested().at(-1)).toEqual([5_000, 5_050]);
  expect(grid.isPlaceholderRow(3)).toBe(true);
  grid.setScroll(8_010 * 36, 0);
  expect(block(5_000)?.request.signal.aborted).toBe(true);
  await settle();

  block(8_000)?.reject(new Error("offline"));
  await settle();
  expect(grid.rowStatus(8_010)).toBe("failed");
  expect(grid.copyPayload()).toBe("unloaded");

  grid.setActiveCell({ row: 8_010, column: 0 });
  expect(grid.runCommand("toggleRow")).toBe(true);
  expect(grid.rowStatus(8_010)).toBe("loading");
  await settle();
  expect(requested().at(-1)).toEqual([8_000, 8_050]);
});
