import { expect, test } from "vitest";

import { decodeTsv, pastedCells } from "./clipboard/decode";
import { encodeTsv } from "./clipboard/encode";

test("tab-separated text the grid copies decodes back to the same cells", () => {
  const cells = [
    ['say "hi"', "tab\there", ""],
    ["two\nlines", '"leading', "crlf\r\nend"],
  ];

  expect(decodeTsv(encodeTsv(cells))).toEqual(cells);
});

test("a spreadsheet's trailing line break ends the last row, and an inner quote stays text", () => {
  expect(decodeTsv('12" screen\tA\r\n\tB\r\n')).toEqual([
    ['12" screen', "A"],
    ["", "B"],
  ]);
});

test("the HTML table wins where unquoted line breaks split the text into another shape", () => {
  const table = [["Agree\nStrongly", "12"]];

  expect(pastedCells("Agree\nStrongly\t12", table)).toEqual(table);
  expect(pastedCells("  spaced\t12", [["spaced", "12"]])).toEqual([["  spaced", "12"]]);
});
