import preview from "@construkt-kit/story-kit/preview";

import { sparkline } from "#styled-system/recipes";

import { Sparkline } from ".";
import { SizePreviewTable } from "../../_shared/SizePreviewTable";
import { HStack, SimpleGrid, Stack } from "../Layout";
import { Stat } from "../Stat";
import { Text } from "../Text";

const meta = preview.meta({
  title: "Components/Sparkline",
  component: Sparkline,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "A small trend with no axes. Its accessible name is `label` followed by a summary of the " +
          "first, last, lowest and highest values. The line runs in `chart.muted` with the last value " +
          'marked in `chart.emphasis`; `tone="emphasis"` draws the whole line in it. Size it with the ' +
          "`size` variant or `w` and `h`.",
      },
    },
  },
});

const COMPLETES = [42, 58, 51, 66, 61, 74, 70, 83, 79, 92, 88, 104];
const SWING = [12, 8, -4, -9, 3, 14, 6, -2, 9, 17];

export const Variants = meta.story({
  render: () => (
    <SimpleGrid
      columns={{ base: 1, sm: 3 }}
      gap="6"
      maxW="2xl"
    >
      {(["line", "area", "bar"] as const).map((variant) => (
        <Stack
          key={variant}
          gap="2"
        >
          <Text
            textStyle="sm"
            color="fg.muted"
          >
            {variant}
          </Text>
          <Sparkline
            variant={variant}
            values={COMPLETES}
            label={`Completes per day, ${variant}`}
          />
          <Sparkline
            variant={variant}
            tone="emphasis"
            values={COMPLETES}
            label={`Completes per day, ${variant}, emphasis`}
          />
        </Stack>
      ))}
    </SimpleGrid>
  ),
});

export const InStat = meta.story({
  render: () => (
    <HStack
      gap="8"
      flexWrap="wrap"
    >
      <Stat.Root>
        <Stat.Label>Completes today</Stat.Label>
        <HStack
          gap="3"
          alignItems="center"
        >
          <Stat.ValueText value={104} />
          <Sparkline
            values={COMPLETES}
            label="Completes per day, last 12 days"
          />
        </HStack>
        <Stat.UpTrend>18%</Stat.UpTrend>
      </Stat.Root>
      <Stat.Root>
        <Stat.Label>Net change</Stat.Label>
        <HStack
          gap="3"
          alignItems="center"
        >
          <Stat.ValueText value={17} />
          <Sparkline
            variant="bar"
            values={SWING}
            label="Net change per week"
          />
        </HStack>
      </Stat.Root>
    </HStack>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <SizePreviewTable
      sizes={sparkline.variantMap.size}
      renderPreview={(size) => (
        <Sparkline
          size={size}
          variant="area"
          values={COMPLETES}
          label={`Completes per day, ${size}`}
        />
      )}
    />
  ),
});

export const EdgeCases = meta.story({
  render: () => (
    <Stack gap="4">
      <Sparkline
        values={[]}
        label="No responses yet"
      />
      <Sparkline
        values={[7]}
        label="One response"
      />
      <Sparkline
        variant="area"
        values={[5, 5, 5, 5]}
        label="Flat"
      />
      <Sparkline
        variant="bar"
        values={[-3, -8, -2, -5]}
        label="All below zero"
      />
      <Sparkline
        values={[0.42, 0.47, 0.45, 0.51, 0.55]}
        highlightLast={false}
        formatOptions={{ style: "percent" }}
        translations={{ summary: ({ first, last }) => `from ${first} to ${last}` }}
        label="Custom summary"
      />
    </Stack>
  ),
});
