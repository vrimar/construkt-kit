import preview from "@construkt-kit/story-kit/preview";

import { CellBar, CellHeat, SignificanceLetters } from ".";
import { createDataTableColumnHelper, DataTable } from "../DataTable";
import { Box } from "../Layout";
import { Table } from "../Table";

const meta = preview.meta({
  title: "Components/Cell marks",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Marks for table and DataGrid cells. `CellHeat` shades a tile by value on " +
          "`chart.sequential` or `chart.diverging`, with readable text on every step; `CellBar` sizes " +
          "a bar to a value beside its label; `SignificanceLetters` sets the letters of the columns a " +
          "value differs from after it, in a slot that keeps its width when empty so values line up. " +
          "The value is always in the text, so colour and length only repeat it. For a DataGrid cell " +
          "painted edge to edge, `heatColors(value, options)` gives `cell.style` the same colours.",
      },
    },
  },
});

interface BrandRow {
  brand: string;
  total: number;
  men: number;
  women: number;
  young: number;
  old: number;
  letters: Partial<Record<"men" | "women" | "young" | "old", string>>;
}

const AWARENESS: BrandRow[] = [
  {
    brand: "Northwind",
    total: 0.71,
    men: 0.78,
    women: 0.64,
    young: 0.59,
    old: 0.8,
    letters: { men: "B", old: "C" },
  },
  {
    brand: "Contoso",
    total: 0.48,
    men: 0.44,
    women: 0.52,
    young: 0.61,
    old: 0.38,
    letters: { young: "D" },
  },
  { brand: "Fabrikam", total: 0.33, men: 0.31, women: 0.35, young: 0.27, old: 0.38, letters: {} },
  {
    brand: "Tailspin",
    total: 0.12,
    men: 0.09,
    women: 0.15,
    young: 0.21,
    old: 0.05,
    letters: { women: "A", young: "D" },
  },
];

const percent = new Intl.NumberFormat("en-US", { style: "percent" });
const crosstab = createDataTableColumnHelper<BrandRow>();

const segment = (key: "men" | "women" | "young" | "old", header: string) =>
  crosstab.accessor(key, {
    header,
    meta: { align: "end", width: 112 },
    cell: ({ row }) => (
      <CellHeat value={row.original[key]}>
        {percent.format(row.original[key])}
        <SignificanceLetters letters={row.original.letters[key] ?? ""} />
      </CellHeat>
    ),
  });

const crosstabColumns = [
  crosstab.accessor("brand", { header: "Brand", meta: { width: 120 } }),
  crosstab.accessor("total", {
    header: "Total",
    meta: { align: "end", width: 96 },
    cell: ({ getValue }) => percent.format(getValue()),
  }),
  segment("men", "Men (A)"),
  segment("women", "Women (B)"),
  segment("young", "18–34 (C)"),
  segment("old", "35+ (D)"),
];

export const Crosstab = meta.story({
  render: () => (
    <Box maxW="3xl">
      <DataTable
        clientSide
        variant="basic"
        columnDefs={crosstabColumns}
        data={AWARENESS}
      />
    </Box>
  ),
});

interface ScoreRow {
  brand: string;
  share: number;
  net: number;
}

const SCORES: ScoreRow[] = [
  { brand: "Northwind", share: 38, net: 42 },
  { brand: "Contoso", share: 27, net: 12 },
  { brand: "Fabrikam", share: 21, net: -8 },
  { brand: "Tailspin", share: 9, net: -35 },
  { brand: "Other", share: 5, net: 0 },
];

const scores = createDataTableColumnHelper<ScoreRow>();

const scoreColumns = [
  scores.accessor("brand", { header: "Brand", meta: { width: 120 } }),
  scores.accessor("share", {
    header: "Share",
    meta: { width: 180 },
    cell: ({ getValue }) => (
      <CellBar
        value={getValue()}
        max={50}
      >
        {getValue()}%
      </CellBar>
    ),
  }),
  scores.accessor("net", {
    header: "Net score",
    meta: { width: 180 },
    cell: ({ getValue }) => (
      <CellBar
        value={getValue()}
        min={-50}
        max={50}
      >
        {getValue() > 0 ? `+${getValue()}` : getValue()}
      </CellBar>
    ),
  }),
];

export const Bars = meta.story({
  render: () => (
    <Box maxW="xl">
      <DataTable
        clientSide
        variant="basic"
        columnDefs={scoreColumns}
        data={SCORES}
      />
    </Box>
  ),
});

const STEPS = [-1, -0.62, -0.31, 0, 0.31, 0.62, 1];

export const Palettes = meta.story({
  render: () => (
    <Table.ScrollArea
      maxW="2xl"
      role="region"
      aria-label="Heat steps"
      tabIndex={0}
    >
      <Table.Root size="sm">
        <Table.Head>
          <Table.Row>
            <Table.Header>Palette</Table.Header>
            {STEPS.map((_, i) => (
              <Table.Header
                key={i}
                textAlign="end"
              >
                {i + 1}
              </Table.Header>
            ))}
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <Table.Row>
            <Table.Cell>Sequential</Table.Cell>
            {STEPS.map((_, i) => (
              <Table.Cell key={i}>
                <CellHeat value={(i + 0.5) / STEPS.length}>
                  {percent.format((i + 0.5) / STEPS.length)}
                  <SignificanceLetters letters={i % 3 === 0 ? "AB" : ""} />
                </CellHeat>
              </Table.Cell>
            ))}
          </Table.Row>
          <Table.Row>
            <Table.Cell>Diverging</Table.Cell>
            {STEPS.map((value, i) => (
              <Table.Cell key={i}>
                <CellHeat
                  value={value}
                  min={-1}
                  max={1}
                  palette="diverging"
                >
                  {value > 0 ? `+${value}` : value}
                </CellHeat>
              </Table.Cell>
            ))}
          </Table.Row>
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  ),
});
