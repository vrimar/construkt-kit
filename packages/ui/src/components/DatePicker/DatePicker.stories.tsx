import preview from "@construkt-kit/story-kit/preview";
import { parseDate, parseDateTime } from "@internationalized/date";
import { fn } from "storybook/test";

import { DatePicker, DatePickerSelect, defaultRangePresets } from ".";
import { Button } from "../Buttons";
import { Field } from "../Form";
import { Box, Stack } from "../Layout";

const meta = preview.meta({
  title: "Components/DatePicker",
  tags: ["autodocs"],
});

export const Single = meta.story({
  render: () => (
    <Box maxW="320px">
      <DatePicker onValueChange={fn()} />
    </Box>
  ),
});

export const Range = meta.story({
  render: () => (
    <Box maxW="320px">
      <DatePicker
        selectionMode="range"
        presets={defaultRangePresets}
        clearable
        onValueChange={fn()}
      />
    </Box>
  ),
});

export const CustomTrigger = meta.story({
  name: "Custom Trigger",
  render: () => (
    <Box maxW="320px">
      <DatePicker
        trigger={<Button variant="outline">Pick a date</Button>}
        onValueChange={fn()}
      />
    </Box>
  ),
});

export const InvalidField = meta.story({
  render: () => (
    <Stack
      maxW="320px"
      gap="4"
    >
      <Field
        label="Due date"
        invalid
        errorText="Pick a due date."
      >
        <DatePicker onValueChange={fn()} />
      </Field>
      <Field
        label="Period"
        invalid
        errorText="Pick a period."
      >
        <DatePickerSelect
          selectionMode="range"
          variant="outline"
          value={[]}
          onValueChange={fn()}
        />
      </Field>
    </Stack>
  ),
});

export const Open = meta.story({
  tags: ["open-state"],
  render: () => (
    <Box maxW="320px">
      <DatePicker
        defaultOpen
        defaultValue={parseDate("2026-03-12")}
        onValueChange={fn()}
      />
    </Box>
  ),
});

export const WithTime = meta.story({
  render: () => (
    <Box maxW="320px">
      <Field label="Fieldwork starts">
        <DatePicker
          granularity="minute"
          defaultValue={parseDateTime("2026-03-12T09:30")}
          onValueChange={fn()}
        />
      </Field>
    </Box>
  ),
});

export const WithTimeOpen = meta.story({
  tags: ["open-state"],
  render: () => (
    <Box maxW="320px">
      <DatePicker
        defaultOpen
        granularity="minute"
        hourCycle={24}
        defaultValue={parseDateTime("2026-03-12T17:45")}
        onValueChange={fn()}
      />
    </Box>
  ),
});

// --- DatePickerSelect ---

export const Select = meta.story({
  name: "DatePickerSelect / Range",
  render: () => (
    <Box maxW="320px">
      <DatePickerSelect
        selectionMode="range"
        value={[]}
        onValueChange={fn()}
      />
    </Box>
  ),
});

export const SelectPhone = meta.story({
  ...Select.input,
  name: "DatePickerSelect / Phone",
  tags: ["phone-only"],
  globals: { viewport: { value: "mobile1", isRotated: false } },
});
