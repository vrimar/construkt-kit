export type CellBlock = string[][];

const LINE_BREAK = /\r\n|\n|\r/y;

function quotedField(text: string, from: number): { value: string; end: number } | null {
  let value = "";
  let index = from + 1;
  while (index < text.length) {
    const quote = text.indexOf('"', index);
    if (quote < 0) return null;
    value += text.slice(index, quote);
    if (text[quote + 1] === '"') {
      value += '"';
      index = quote + 2;
      continue;
    }
    const end = quote + 1;
    return end === text.length || text[end] === "\t" || text[end] === "\n" || text[end] === "\r"
      ? { value, end }
      : null;
  }
  return null;
}

/** Rows of fields from tab-separated text, reading fields quoted as spreadsheets write them. */
export function decodeTsv(text: string): CellBlock {
  if (text === "") return [];
  const rows: CellBlock = [];
  let row: string[] = [];
  let index = 0;
  for (;;) {
    let field: string;
    const quoted = text[index] === '"' ? quotedField(text, index) : null;
    if (quoted) {
      field = quoted.value;
      index = quoted.end;
    } else {
      let end = index;
      while (end < text.length && text[end] !== "\t" && text[end] !== "\n" && text[end] !== "\r") {
        end++;
      }
      field = text.slice(index, end);
      index = end;
    }
    row.push(field);
    if (index >= text.length) {
      rows.push(row);
      return rows;
    }
    if (text[index] === "\t") {
      index++;
      continue;
    }
    LINE_BREAK.lastIndex = index;
    LINE_BREAK.exec(text);
    index = LINE_BREAK.lastIndex;
    rows.push(row);
    row = [];
    if (index >= text.length) return rows;
  }
}

const sameShape = (a: CellBlock, b: CellBlock) =>
  a.length === b.length && a.every((row, index) => row.length === b[index].length);

/**
 * The cells a paste carries. Tab-separated text keeps each cell's exact text, so it wins wherever
 * it agrees with the HTML table on shape; a table whose cells hold tabs or line breaks the text
 * leaves unquoted, as word processors and web pages write it, wins otherwise.
 */
export function pastedCells(text: string, table: CellBlock | null): CellBlock {
  const cells = decodeTsv(text);
  if (!table || table.length === 0) return cells;
  return cells.length > 0 && sameShape(cells, table) ? cells : table;
}
