import preview from "@construkt-kit/story-kit/preview";

import { meter } from "#styled-system/recipes";

import { Meter } from ".";
import { SizePreviewTable } from "../../_shared/SizePreviewTable";
import { Stack } from "../Layout";

const meta = preview.meta({
  title: "Components/Meter",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "An amount against a target, such as a quota's completes. `Meter.Track` is the `meter` and " +
          "takes its name from `Meter.Label`. At the target the fill turns `success`, past it " +
          "`warning`; say so in words too, with `Meter.View`. Give `max` past the target to leave " +
          "headroom, and the target shows as a mark on the track.",
      },
    },
  },
});

const QUOTAS = [
  { label: "Women 18–34", value: 64, target: 120 },
  { label: "Men 18–34", value: 120, target: 120 },
  { label: "Women 55+", value: 143, target: 120 },
];

export const Quotas = meta.story({
  render: () => (
    <Stack
      gap="5"
      maxW="md"
    >
      {QUOTAS.map(({ label, value, target }) => (
        <Meter.Root
          key={label}
          value={value}
          target={target}
        >
          <Meter.Label>{label}</Meter.Label>
          <Meter.ValueText />
          <Meter.Track />
          <Meter.View state="met">Quota met</Meter.View>
          <Meter.View state="over">Over quota by {value - target}</Meter.View>
        </Meter.Root>
      ))}
    </Stack>
  ),
});

export const WithHeadroom = meta.story({
  render: () => (
    <Stack
      gap="5"
      maxW="md"
    >
      <Meter.Root
        value={80}
        target={100}
        max={150}
      >
        <Meter.Label>Completes</Meter.Label>
        <Meter.ValueText />
        <Meter.Track />
      </Meter.Root>
      <Meter.Root
        value={132}
        target={100}
        max={150}
      >
        <Meter.Label>Completes, over target</Meter.Label>
        <Meter.ValueText />
        <Meter.Track />
        <Meter.View state="over">32 past the target</Meter.View>
      </Meter.Root>
      <Meter.Root
        value={0.62}
        max={1}
        formatOptions={{ style: "percent" }}
        translations={{ value: ({ value, formatter }) => formatter.format(value) }}
      >
        <Meter.Label>Incidence</Meter.Label>
        <Meter.ValueText />
        <Meter.Track />
      </Meter.Root>
    </Stack>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <SizePreviewTable
      sizes={meter.variantMap.size}
      renderPreview={(size) => (
        <Meter.Root
          value={70}
          target={100}
          size={size}
        >
          <Meter.Label>Quota, {size}</Meter.Label>
          <Meter.ValueText />
          <Meter.Track />
        </Meter.Root>
      )}
    />
  ),
});
