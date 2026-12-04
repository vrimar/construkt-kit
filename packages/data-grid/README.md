# @construkt-kit/data-grid

Virtualized, Excel-like data grid for Construkt Kit apps: ~100k rows × ~200 columns, keyboard and screen-reader
first. Sort, filter, quick search and pagination are not the grid's job: pass rows already in
display order.

## Usage

```tsx
import { DataGrid, type ColumnDef } from "@construkt-kit/data-grid";

const columnDefs: ColumnDef<Invoice>[] = [
  { id: "customer", header: "Customer", field: "customer", width: 200 },
  {
    id: "amount",
    header: "Amount",
    field: "amount",
    cell: { format: (value) => currency.format(value as number) },
  },
];

<DataGrid
  rows={invoices}
  getRowId={(row) => row.id}
  columnDefs={columnDefs}
  getCell={({ columnId, value }) =>
    columnId === "amount" && (value as number) < 0 ? { tone: "danger" } : undefined
  }
  aria-label="Invoices"
  height="480px"
/>;
```

Columns are layout; a `CellSpec` says how a cell looks. It is set at three scopes, and each scope's defined keys
override the previous one's: `defaultCell` < `column.cell` < `getCell(ctx)`. `getCell` runs only for mounted cells.
A cell's `ctx` is its row's `RowContext` (`row`, `rowId`, `rowIndex`, `depth`, `hasChildren`, `expanded`) plus
`columnId`, `columnIndex` and `value`.

The grid compares `columnDefs`, `defaultCell`, `getCell` and `getRowHeight` by identity: a new value re-renders every
mounted row, and a new `getRowHeight` re-reads every row's height. Define them outside the component or memoise them.

| `CellSpec` key       | Does                                                                     |
| -------------------- | ------------------------------------------------------------------------ |
| `format(value, ctx)` | Text for the value. Defaults to the value as text                        |
| `render(ctx)`        | Custom content in place of the text                                      |
| `tone`               | A `CellTone`: `neutral`, `brand`, `info`, `success`, `warning`, `danger` |
| `style`              | Runtime `background` / `color` for the cell                              |
| `tooltip`            | Node or `(ctx) => node`; one shared tooltip per grid, on hover and focus |
| `menu(ctx)`          | Context-menu items for the cell; see Menus                               |

| Prop                                                | Does                                                                                                                                                                        |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`, `getRowId`                                  | Rows in display order. A new array diffs by id; unchanged row objects don't re-render                                                                                       |
| `rowLoader`                                         | `{ rowCount, loadRows, blockSize }`: rows loaded a block at a time as they scroll into view; see Loading rows                                                               |
| `columnDefs`                                        | Columns and groups; see below                                                                                                                                               |
| `getRowHeight(row)`                                 | px; heights are known up front, never measured. Default: the size's row height                                                                                              |
| `defaultCell`, `getCell`                            | Grid- and cell-scope `CellSpec`                                                                                                                                             |
| `loading`, `emptyState`                             | Spinner in place of rows while empty, overlay while rows show; content when empty                                                                                           |
| `loadingStyle`, `placeholderRows`                   | `"quiet"`: placeholder rows in the columns' shape while empty (`{ count, height, lines }`), rows on screen fade after a moment                                              |
| `toolbar`, `statusBar`                              | Slots above and below the grid; `statusBar` may be `({ stats, selection, cellSelection }) => node`                                                                          |
| `size`, `variant`, `striped`, `gridLines`           | Grid-level variants                                                                                                                                                         |
| `labels`                                            | Announced text (`loading`, `empty`, `loaded(count)`, `copied`, `copyRefused`, `selected(count, kind)`, `rowMoved`, `columnMoved`), checkbox, resize, rename and drag labels |
| `headerHeight`                                      | px, or one per header level from the top. Default: the size's header height                                                                                                 |
| `rowNumbers`, `columnLetters`                       | Row-number gutter pinned left; a row of column letters above the headers                                                                                                    |
| `columnSizing`, `columnPinning`, `columnVisibility` | Column state; each controlled when given, with an `on…Change`                                                                                                               |
| `onStateChange`                                     | A new `DataGridState` snapshot whenever the user changes column state                                                                                                       |
| `getParentId`                                       | Makes rows a tree (`treegrid`); the `rowHeader` column indents and toggles. Parents stick under the header, stacked by level                                                |
| `expandedRowIds`                                    | Open parents, controllable, with `onExpandedRowIdsChange`; `defaultExpandedRowIds` seeds it. Parents start collapsed                                                        |
| `isFullWidthRow`, `renderFullWidthRow`              | One cell across the grid, kept in view while scrolling sideways; `renderFullWidthRow` gets the row's `RowContext` with `toggleExpanded` and `dragHandleProps`               |
| `pinnedTopRows`, `pinnedBottomRows`                 | Rows held under the header or above the bottom edge                                                                                                                         |
| `rowSizing`, `resizableRows`                        | Row heights the user set by dragging a gutter or row-header bottom edge; `onRowSizingChange` once, on release. `resizableRows={false}` takes the handles away               |
| `onVisibleRangeChange`                              | First and last row in view; the first is the parent stuck at the top edge when there is one                                                                                 |
| `selection`                                         | Selected rows, columns or groups, `{ kind, ids }` or `null`; controllable, with `onSelectionChange` and `defaultSelection`                                                  |
| `selectionMode`                                     | `"multiple"` (default), `"single"` or `"none"`                                                                                                                              |
| `isRowSelectable(row)`                              | Rows the gutter, checkboxes and ranges of rows may select                                                                                                                   |
| `checkboxSelection`                                 | A pinned checkbox column; its header selects every row; Space toggles the active row                                                                                        |
| `cellSelection`                                     | Cell ranges by corner ids; controllable, with `onCellSelectionChange`, called once per drag, on release                                                                     |
| `rangeSelection`                                    | `false` stops the user selecting cell ranges: clicks, drags and their keys only move the active cell; touch shows no handles. Default `true`                                |
| `onSelectionEnd`                                    | Once a click, drag or key that selects has finished, with both selections                                                                                                   |
| `pointerSelection`                                  | `"add"` makes a plain click on a header, the gutter or a `selectsRow` cell toggle it, as Mod-click does; another kind starts over. Default `"replace"`                      |
| `onCellClick`, `onHeaderClick`                      | `(ctx, event)`; a click that ends a range drag, or lands on a button or other control inside, doesn't count                                                                 |
| `keymap`, `commands`                                | App bindings and commands; see Keyboard                                                                                                                                     |
| `keyboardSelection`                                 | `false` swallows the keys that select or extend (Shift+Arrows, Mod+A, Shift/Mod+Space, Space); Escape still clears. Default `true`                                          |
| `locale`                                            | BCP 47 tag the number and date editors, and pasted numbers, use. Default `"en-US"`                                                                                          |
| `apiRef`                                            | See below                                                                                                                                                                   |

### Columns

| `ColumnDef` key                     | Does                                                                                                                                                                  |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `header`                      | Header is a label or `(ctx) => node`                                                                                                                                  |
| `headerStyle`                       | Runtime `background` / `color` for the header cell, such as a group's own colour; a selected header still shows as selected                                           |
| `field` / `getValue`                | Where the value comes from                                                                                                                                            |
| `width`, `minWidth`, `maxWidth`     | px; width defaults to 150                                                                                                                                             |
| `flex`                              | Share of the centre region's free width; a clamped column gives its excess to the others                                                                              |
| `pinned`                            | Initial `left` / `right` pin; pins the whole top-level group                                                                                                          |
| `hidden`                            | Initial visibility                                                                                                                                                    |
| `resizable`                         | Defaults to `true`. Drag a header's right edge; double-click to fit                                                                                                   |
| `rowHeader`                         | Its cells are row headers for screen readers; a top-level leaf's header spans every level                                                                             |
| `align`                             | `"start"`, `"center"` or `"end"`: the default cell text and loading placeholders; `"end"` draws them short, as for numbers                                            |
| `selectable`                        | Defaults to `true`. Clicking the header selects the column, or the group                                                                                              |
| `selectsRow`                        | Clicking its cells selects their row, as the gutter does, instead of starting a cell range                                                                            |
| `menu(ctx)`                         | Context-menu items for the header, leaf or group                                                                                                                      |
| `children`                          | Makes a group. Groups nest; resizing one shares the change across its columns                                                                                         |
| `colSpan(row, ctx)`                 | Columns a cell spans right, clipped at its pinned region's edge and before a cell an earlier merge covers                                                             |
| `rowSpan(row, ctx)` / `"sameValue"` | Rows a cell spans down, or merge runs of equal values; stops at parent and full-width rows; the first span wins, so a merge starting inside an earlier one is dropped |
| `cell`                              | Column-scope `CellSpec`                                                                                                                                               |

`width`, `pinned` and `hidden` are starting values. What the user changes lives in `columnSizing`, `columnPinning`
(by top-level id; `false` unpins) and `columnVisibility`; a resize reports once, on release. Pins that would leave no
room for the centre region are suspended until the grid is wide enough, and kept.

| `apiRef`                                                            | Does                                                                                                        |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `scrollToCell`, `getCellRect`                                       | By `{ rowId, columnId }`                                                                                    |
| `runCommand(name)`                                                  | A keyboard command, such as `"moveDown"`                                                                    |
| `getState`, `restoreState`                                          | Versioned snapshot of column state, open rows and row heights (`version: 2`; a v1 snapshot still restores)  |
| `autosizeColumns(ids?)`                                             | Fits columns to their header and mounted cells                                                              |
| `resetColumnWidth(id)`                                              | Drops the user's width                                                                                      |
| `setColumnHidden(id, hidden)`, `setColumnPinned(id, side \| false)` | Hide/show and pin, for an app's own column chooser                                                          |
| `setRowExpanded(id, expanded)`, `resetRowHeight(id)`                | Tree rows and row heights                                                                                   |
| `copy()`, `paste()`                                                 | Writes what Mod+C would copy, as TSV and HTML; pastes the clipboard as Mod+V would, asking to read it       |
| `reloadRows()`                                                      | Loads the rows on screen again from `rowLoader`, keeping them shown until the new ones arrive               |
| `getRangeRect(range)`                                               | Viewport rect of a range, mounted or not, to anchor a toolbar at `onSelectionEnd`                           |
| `flash({ rows, columns, cells, kind })`                             | Briefly tints rows, columns or cells, such as ones that changed; `kind` is a `CellTone`, `brand` by default |
| `startColumnResize(id)`                                             | Keyboard resize: ← / → resize the column, Shift for 50px steps, Enter or Escape returns                     |
| `hitTest(clientX, clientY)`                                         | Region, row, column or header, fractions and rect under a viewport point, mounted or not                    |
| `editCell({ rowId, columnId })`, `renameHeader(id)`                 | Opens an editor, such as from a menu's "Rename" item                                                        |

### Selection

Two selections live side by side. Entity selection is rows, columns or column groups, one kind at a time: the
gutter, checkboxes and headers select; Shift selects a range over visible, selectable items; Mod toggles one;
clicking the only selected item clears it. In a tree, selecting a parent selects its descendants, and a parent is
selected exactly when all its selectable children are; one that is partly selected shows as mixed. Selected rows
and columns share one tint and mark their header's outer edge with a bar: a row's left edge, a column's topmost
wholly selected header's top edge. Only cell ranges are framed.

Cell ranges are separate: drag across cells, Shift+click to extend from the active cell, Mod+click to add a range. A
range widens to cover every merge it cuts. Changing the entity selection, moving with the keys, reordering or
collapsing rows and columns all collapse the ranges back to the active cell. Pinned rows are summaries: the active
cell, keyboard moves and ranges cover body rows only.

Mod+C copies the ranges, else the selected rows or columns, else the active cell, as TSV and an HTML table; cells a
merge covers copy empty. Several ranges copy only when they share their rows or their columns. Inside the grid, the
browser keeps Mod+C while focus is in a text-like input, a textarea, a select or editable content, or while text in
the grid is selected; a focused button, checkbox or other non-text input in a cell still copies the grid's selection.

### Menus

`column.menu(ctx)` and a `CellSpec`'s `menu(ctx)` return items, `{ id, label, icon?, hint?, disabled?,
destructive?, onSelect?, items? }` or `{ type: "separator" }`; `items` opens a submenu. Right-click or long-press
opens them at the pointer, Shift+F10 or the context-menu key at the active cell, Alt+↓ the active column's header
menu. A button inside a cell or header passes its click to `ctx.openMenu`. One menu instance serves the grid, and
focus returns to whatever opened it. The context names what to act on: `ids` for a header, `rowIds`, `columnIds` and
`ranges` for a cell. Each is the whole selection when the target is part of it, else the target alone. An empty
list leaves the browser's own menu.

### Reorder and drop

Order stays controlled: the grid reports a drop and the app applies it to `rows` or `columnDefs`. A grip drags:
spread `ctx.dragHandleProps` (set only while `onRowsDrop` / `onColumnsDrop` is given and the item may move) onto an
element in a cell, header or full-width row. A header click still selects; only the grip drags.

```tsx
cell: {
  render: (ctx) => (
    <>
      {ctx.dragHandleProps && <span {...ctx.dragHandleProps}>⠿</span>}
      {ctx.formattedValue}
    </>
  ),
},
```

- `onRowsDrop` / `onColumnsDrop` get `{ ids, targetId, position, rect, point }`. `position` is `"before"`, `"after"`
  or `"onto"`; `rect` is the target, to anchor a follow-up such as a merge picker.
- Dragging a selected item drags the selected items that share its parent: rows under one parent, columns in one
  group and pinned region. A leaf stays inside its group; a drag past the group's edge lands at that edge.
- The target's top and bottom thirds are the gaps before and after it. The middle third drops onto it when
  `canDropOnto(source, targetId)` says so, and is otherwise the nearer gap. A drop that would change nothing is not
  reported.
- `canDropBetween(source)` returning `false` closes every gap to that drag: a whole target drops onto it where
  `canDropOnto` allows, and nothing does otherwise. Return `source.kind !== "rows"` for rows that merge but keep their
  order; Alt+Shift row moves then do nothing.
- `isRowReorderable(row)` and `column.reorderable` keep an item from being dragged, moved or targeted. Pinned rows
  never take part.
- Alt+Shift+↑ / ↓ moves the active row, or the selected rows it is in, past its neighbour; Alt+Shift+← / → does the
  same for columns. Once the app applies the move the grid announces the new position.
- `onDragMove(source, over)` runs on every move of a grip drag with `{ hit, placement, point, across, acrossAllowed }`,
  `placement` being what `onRowsDrop` / `onColumnsDrop` would get, and with `null` once the drag ends or Escape
  cancels it. `dragLabel(source)` replaces the ghost's text.
- `canDropAcross(source, hit)` lets a drag land on the other axis: a column over a row header (the gutter or a `rowHeader` column), a row
  over the header; elsewhere a drag keeps its own axis.
  There the grid draws no marker, shows `not-allowed` where it refuses and stops edge scrolling; a release it allows
  calls `onDropAcross(source, hit, point)` in place of a reorder. Without it a drag stays on its own axis.
- External drags (native drag and drop, such as a sidebar item or a file) call `onExternalDragOver({ hit, types,
  dataTransfer })` as they move, and again as the grid scrolls under a still pointer near an edge; return `true` to
  accept a drop there. `onExternalDrop` receives the same, and `onExternalDragLeave` ends it.
- `indicator` draws a line in a gap or a box onto a row or column for as long as it is set, such as during an
  external drag or while a merge picker is open. It runs through header and body and follows a resize.

### Editing

A `CellSpec` with `editable: true` edits its text in place: F2 or a double-click opens the editor with the text
selected, Enter or leaving the field commits, Escape cancels, Tab commits and moves on. `onCellsChange` receives
`[{ rowId, columnId, row, value, previousValue }]` and `{ source: "edit" }`, with `value` from `parse(text, ctx)` when
the spec has one; the grid keeps showing `rows` until they change. A column with `headerEditable` renames its header
on double-click, calling `onHeaderRename({ columnId, name })`; a custom `header` names its text with `headerText`.
Text that comes back unchanged reports nothing; empty text is reported, for the app to refuse.
Style props, `className` and `style` go to the root element. Row height follows the size and the app's
`data-density`; coarse pointers get 44px rows.

`editor` picks a typed editor in place of text, built on ui's `NumberInput`, `Combobox` and `DatePicker`:
`{ kind: "number", min, max, step, formatOptions }`, `{ kind: "select", options: [{ value, label }] }` or
`{ kind: "date", min, max }`. They report a number, an option's `value` or an ISO `YYYY-MM-DD` string, or `null` for an
emptied number or empty pasted text; a `select` cell shows its option's label. Their keys match the text editor's: Enter commits, taking the
highlighted option or the focused day; Escape cancels; Tab commits and moves on. The number editor's arrows step its
value and it commits when focus leaves; the select editor filters as you type; a select or date editor left without a
pick keeps the value. Numbers and dates read and write in the grid's `locale`, `"en-US"` by default, which ui's
`LocaleProvider` doesn't reach.

Mod+V pastes tab-separated text or an HTML table, such as a spreadsheet's, from the active cell. Over one selected
range it repeats the block when the range holds a whole number of blocks, so one value fills the range; several
ranges refuse it, announcing `labels.pasteRefused`. The pasted cells become the range. A paste reports through one
`onCellsChange` call with `details.source` `"paste"`: the cells whose text would change, read through `parse`, and in
`details.rejected` those it refused, `readOnly` where the cell isn't `editable` and `invalid` where the text makes no
value for its editor. `details.outside` counts cells past the last row or column. Refused cells flash `danger`, and
the grid announces `labels.pasted(changed, refused)`. An open editor keeps Mod+V.

### Keyboard

| Keys                                                    | Moves to                                                                                             |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Arrows                                                  | Neighbouring cell                                                                                    |
| Home / End, Mod+← / Mod+→                               | First / last cell of the row                                                                         |
| Mod+↑ / Mod+↓                                           | First / last row                                                                                     |
| Mod+Home / Mod+End                                      | First / last cell of the grid                                                                        |
| PageUp / PageDown                                       | One viewport up / down                                                                               |
| Tab / Shift+Tab                                         | Next / previous cell, wrapping rows; leaves the grid past the last / first cell                      |
| Enter                                                   | Into the first control a `render`ed cell holds; on a parent row without one, expands or collapses it |
| F2                                                      | Edits an `editable` cell; otherwise into the first control a `render`ed cell holds                   |
| Escape                                                  | Out of a cell's controls, back to the cell; on a cell, clears both selections                        |
| Shift+Arrows, Shift+Home / End, Shift+PageUp / PageDown | Extend the range                                                                                     |
| Mod+Shift+Arrows, Mod+Shift+Home / End                  | Extend the range to the edge                                                                         |
| Mod+A                                                   | Select every cell                                                                                    |
| Shift+Space / Mod+Space                                 | Select the rows / columns the ranges or active cell cover                                            |
| Space                                                   | Toggle the active row's checkbox                                                                     |
| Alt+Shift+↑ / ↓, Alt+Shift+← / →                        | Move the active row or column, or the selection it is in                                             |

`keymap` binds shortcuts over these, such as `{ "Mod+D": "duplicate", Escape: null }`, and `commands` holds the
app's handlers, `{ duplicate: ({ api, activeCell, selection, cellSelection }) => … }`. A command that shares a
built-in's name runs first; returning `false` falls through to the built-in, then to the key's default binding.
`apiRef.runCommand` runs the same commands.

The grid is one tab stop: Tab from outside lands on the active cell, wherever it has scrolled to. Inside a cell's
controls, Tab moves between them and every other key is theirs.

### Loading rows

`rowLoader` takes the place of `rows` for a source too large to hold, such as 100k respondents on a server. The grid
scrolls over `rowCount` rows and calls `loadRows({ start, end, signal })` for each block of `blockSize` rows, 100 by
default, that the visible rows or their overscan touch. Blocks that scroll out of reach are dropped, and their loads
still running are aborted through `signal`. Rows not loaded yet show placeholder bars in the columns' shape and are
busy rows to screen readers. A block whose promise rejects shows a banner with a Retry button over its rows, and
Enter on one of its rows loads it again.

A new `loadRows` or `blockSize` drops every loaded row: keep the loader stable, and pass a new one when the query
changes. A new `rowCount` alone keeps what has loaded. `apiRef.reloadRows()` loads the rows on screen again, such as
after `onCellsChange`, showing the old rows until the new ones arrive.

Rows that haven't loaded can't be edited, copied or selected as rows: Mod+C over them announces
`labels.copyUnloaded`, and a paste refuses them as `unloaded`. The select-all checkbox covers the loaded rows.
`getParentId` doesn't apply: lazy rows are flat. `onVisibleRangeChange` names a row not loaded yet by a placeholder
id, so read its indices.

## Styling

The grid owns a `dataGrid` slot recipe, shipped as a Panda preset. Apps add it next to their `designSystem`;
without it the grid renders unstyled:

```ts
import { dataGridPreset } from "@construkt-kit/data-grid/preset";

export default defineConfig({
  designSystem: "@construkt-kit/ui",
  presets: [dataGridPreset],
});
```

Import the object: Panda reads a string preset from a default export, which this entry doesn't have. An app that
sets its own `staticCss` must list `dataGrid` in it.

Theme the grid with CSS variables, set on the grid or any ancestor: `--data-grid-line-color`,
`--data-grid-group-line-color`, `--data-grid-selection-color`, `--data-grid-drop-color` (defaults to the selection
colour), `--data-grid-header-bg`, `--data-grid-header-fg` and `--data-grid-indent` (tree indent per level).

The grid draws ui's `ScrollArea` scrollbars in place of the browser's, with the thumb shown at rest, in a strip of their
own beside the cells. They stay in view where the system hides scrollbars until a scroll, and never cover a cell.

The recipe's class-name function comes from the grid's own `panda codegen` and is bundled into `dist`; it runs on ui's
recipe runtime (`@construkt-kit/ui/recipes/runtime`), so no `styled-system/` is published.

## Testing helpers

`@construkt-kit/data-grid/testing` finds the grid's parts in Playwright end-to-end tests, so a test needn't know the
grid's markup; it needs `@playwright/test`. Every helper takes the grid from `gridByName`, or any element the grid
sits in. Drags come from `@construkt-kit/testing`'s `startDrag(page, grip, { kind: "pointer" })`.

| Export                                                                  | Locates or reads                                                                     |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `gridByName(scope, name)`                                               | The grid by its accessible name, as a `grid` or, with tree rows, a `treegrid`        |
| `gridHeader(grid, columnId)`                                            | The header cell of a column or column group                                          |
| `gridRow(grid, index)`                                                  | A rendered body row by its display index from 0                                      |
| `gridCell(grid, row, column)`                                           | A cell by display row and column index from 0; the checkbox column counts            |
| `gridRowHeader(grid, index)`                                            | A row's cell in the `rowHeader` column                                               |
| `gridGrip(target)`                                                      | The grip in a header or row, to start a drag from                                    |
| `selectedHeaders(grid)`, `selectedRows(grid)`, `selectedCells(grid)`    | What the grid marks selected                                                         |
| `dropIndicator(grid, { axis?, position? })`                             | The drop line or box during a grip drag or while `indicator` is set                  |
| `dropPlacement(grid)`                                                   | `{ axis, position, row }` or `{ axis, position, columnId }`: where a drop would land |
| `gridOutlines(grid, axis?)`                                             | The boxes drawn from `outlines`                                                      |
| `HEADER_ID`, `ROW_INDEX`, `COLUMN_INDEX`, `DRAG_HANDLE`, `DROP_REFUSED` | The marker attributes they read                                                      |

```ts
const grid = gridByName(page, "Answers");
const drag = await startDrag(page, gridGrip(gridRow(grid, 0)), { kind: "pointer" });
await drag.moveTo(gridRowHeader(grid, 3), { until: dropIndicator(grid, { position: "onto" }) });
await expect.poll(() => dropPlacement(grid)).toEqual({ axis: "rows", position: "onto", row: 3 });
```

`src/testing/index.spec.ts` drives them against the stories, so a markup change that breaks one fails there.

## Upgrading from 0.2

- Apps need `@construkt-kit/ui` 0.15 or later and React 19.3 or later; follow ui's "Upgrading from 0.14"
- A row dragged over a stuck parent's heading targets that parent, not the row scrolled beneath it
- Tab in the inline editor commits, then runs whatever the keymap binds to Tab, as it does on a cell. Where nothing
  runs, past the last or first cell or with `keymap={{ Tab: null }}`, Tab leaves the grid instead of staying in it
- A second pointer pressing another drag grip no longer takes over a press already running

## Rules for grid code

- No Panda build extracts this package's source. Inside `src/`: no `css()`, `styled` or patterns, no `*Css` props and
  no style props on components; style through the recipe, inline geometry and CSS variables.
  `construkt/no-literal-style-props` and `no-restricted-imports` enforce this. Consumer style props on `<DataGrid>`
  are fine: the app's Panda extracts them. So are style and `*Css` props in `*.stories.tsx`, which Storybook's Panda
  extracts; the import ban still holds there.
- The preset must not declare `staticCss`: it would replace ui's `staticCss: { recipes: "*" }` and drop every ui
  variant ui's own code doesn't use. ui's setting already emits every variant of this recipe.
- Variants are grid-level only (`size`, `variant`, `striped`, `gridLines`), each setting its own CSS variable.
  Per-element state is data and ARIA attributes (`data-tone`, `data-pinned`, `data-parity`, `data-group-start`,
  `data-selected`, `data-selection-top`, `data-editing`, `aria-selected`), never `data-active`. Range outlines, flashes and
  touch handles are overlay geometry over the rows, not cell state.
- `src/core/**` is framework-free: no `react`, `react-dom`, `@construkt-kit/ui` or Panda imports.
- Component props must pass `construkt/no-style-prop-name`: `columnDefs`, not `columns`; no `width`, `filter`,
  `order`, `start` or `end`.

## Tests

| Project   | Runs                                            | Files                                                     |
| --------- | ----------------------------------------------- | --------------------------------------------------------- |
| `core`    | Node                                            | `src/{core,preset}/**/*.test.ts`, `src/**/*.ssr.test.tsx` |
| `unit`    | jsdom                                           | `src/react/**/*.test.{ts,tsx}`                            |
| `browser` | Chromium, 1280×800                              | `src/**/*.browser.test.{ts,tsx}`                          |
| `touch`   | Chromium with touch, 390×844, `pointer: coarse` | `src/**/*.touch.test.{ts,tsx}`                            |

`pnpm test` runs `core` and `unit`; `pnpm test:browser` runs `browser` and `touch` and needs Playwright's Chromium
(`pnpm --filter @construkt-kit/story-kit exec playwright install chromium`). The `browser` and `touch` projects and the
`unit` setup come from `@construkt-kit/story-kit/vitest`; `test/commands.ts` adds the mouse commands, and
`mountGrid` in `test/dom.ts` renders a grid and waits for its layout.

The stories in `src/react/DataGrid.stories.tsx` also run under `pnpm test:stories` (axe, accessibility tree and
screenshot at desktop and phone width; see `packages/story-kit/README.md`). They load `@construkt-kit/ui` as a built
package, so a ui change reaches them after `pnpm build`.

Where a test goes:

- Where a drag, key or command lands (indicator, drop target, range, selection) is a `core` test that drives
  `GridCore` with grid coordinates.
- What the DOM draws and where, and real pointer, touch or scroll input, is a `browser` or `touch` test.
- A behaviour spec (`*.spec.ts`) is only for what needs a story in the gallery with ui around it: focus, tooltips,
  menus and dismissal. A story exists to hold a state, never only to host a spec.
