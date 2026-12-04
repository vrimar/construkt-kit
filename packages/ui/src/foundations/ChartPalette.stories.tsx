import preview from "@construkt-kit/story-kit/preview";
import { type ReactNode, useState } from "react";

import { token } from "#styled-system/tokens";
import type { Token } from "#styled-system/types";

import { type ChartPalette, resolveChartPalette } from "../color-mode";
import { Box, HStack, Stack } from "../components/Layout";
import { Table } from "../components/Table";
import { Text } from "../components/Text";

const meta = preview.meta({
  title: "Foundations/Chart palette",
  parameters: {
    docs: {
      description: {
        component:
          "`chart.*` colours for charts and marks, validated for contrast and colour-blind separation " +
          "in both schemes when the preset builds. Assign `chart.categorical.1`–`8` in order, one per " +
          "series, and fold a ninth into an Other bucket in `chart.muted`. `chart.sequential.1`–`7` " +
          "runs from near the surface to far from it, so it flips in dark mode; `chart.diverging.4` is " +
          "its neutral midpoint. Text on a scale step takes that step's `.fg`. `resolveChartPalette` " +
          "returns them as hex for canvas libraries such as ECharts.",
      },
    },
  },
});

const color = (path: string) => token.var(`colors.chart.${path}` as Token);
const steps = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <Stack gap="2">
    <Text
      textStyle="sm"
      fontWeight="medium"
    >
      {label}
    </Text>
    {children}
  </Stack>
);

const Swatch = ({ path, name }: { path: string; name: string }) => (
  <Stack
    gap="1"
    alignItems="center"
  >
    <Box
      w="8"
      h="8"
      borderRadius="sm"
      style={{ background: color(path) }}
    />
    <Text
      textStyle="xs"
      color="fg.muted"
    >
      {name}
    </Text>
  </Stack>
);

const Scale = ({ name }: { name: string }) => (
  <HStack
    gap="0.5"
    maxW="md"
  >
    {steps(7).map((n) => (
      <Box
        key={n}
        flex="1"
        py="1.5"
        textAlign="center"
        textStyle="xs"
        fontWeight="semibold"
        style={{ background: color(`${name}.${n}`), color: color(`${name}.${n}.fg`) }}
      >
        {n}
      </Box>
    ))}
  </HStack>
);

const Palette = ({ scheme }: { scheme: "light" | "dark" }) => (
  <Box
    className={scheme}
    bg="bg"
    color="fg"
    p="5"
    borderRadius="lg"
    borderWidth="1px"
    flex="1"
    minW="0"
  >
    <Stack gap="6">
      <Text fontWeight="semibold">{scheme === "light" ? "Light" : "Dark"}</Text>
      <Row label="Categorical">
        <HStack
          gap="3"
          flexWrap="wrap"
        >
          {steps(8).map((n) => (
            <Swatch
              key={n}
              path={`categorical.${n}`}
              name={String(n)}
            />
          ))}
        </HStack>
      </Row>
      <Row label="Sequential">
        <Scale name="sequential" />
      </Row>
      <Row label="Diverging">
        <Scale name="diverging" />
      </Row>
      <Row label="Emphasis and muted">
        <HStack gap="3">
          <Swatch
            path="emphasis"
            name="Emphasis"
          />
          <Swatch
            path="muted"
            name="Muted"
          />
        </HStack>
      </Row>
    </Stack>
  </Box>
);

export const Tokens = meta.story({
  render: () => (
    <Stack
      direction={{ base: "column", md: "row" }}
      gap="4"
      maxW="5xl"
    >
      <Palette scheme="light" />
      <Palette scheme="dark" />
    </Stack>
  ),
});

const ROWS: [label: string, pick: (palette: ChartPalette) => string[]][] = [
  ["categorical", (p) => p.categorical],
  ["sequential", (p) => p.sequential],
  ["diverging", (p) => p.diverging],
  ["emphasis", (p) => [p.emphasis]],
  ["muted", (p) => [p.muted]],
];

function ResolvedTable() {
  const [palettes] = useState(() => ({
    light: resolveChartPalette("light"),
    dark: resolveChartPalette("dark"),
  }));
  return (
    <Table.Root
      size="sm"
      maxW="md"
    >
      <Table.Head>
        <Table.Row>
          <Table.Header>Token</Table.Header>
          <Table.Header>Light</Table.Header>
          <Table.Header>Dark</Table.Header>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {ROWS.flatMap(([label, pick]) =>
          pick(palettes.light).map((light, i, all) => {
            const name = all.length > 1 ? `chart.${label}.${i + 1}` : `chart.${label}`;
            return (
              <Table.Row key={name}>
                <Table.Cell>{name}</Table.Cell>
                <Table.Cell fontFamily="mono">{light}</Table.Cell>
                <Table.Cell fontFamily="mono">{pick(palettes.dark)[i]}</Table.Cell>
              </Table.Row>
            );
          }),
        )}
      </Table.Body>
    </Table.Root>
  );
}

export const Resolved = meta.story({
  render: () => <ResolvedTable />,
});
