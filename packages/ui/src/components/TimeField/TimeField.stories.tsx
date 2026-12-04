import preview from "@construkt-kit/story-kit/preview";
import { Time } from "@internationalized/date";
import { fn } from "storybook/test";

import { TimeField } from ".";
import { Field } from "../Form";
import { Stack } from "../Layout";
import { LocaleProvider } from "../LocaleProvider";

const meta = preview.meta({
  title: "Components/TimeField",
  component: TimeField,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "A time of day as segments in the locale's order: hour, minute and, on a 12-hour clock, " +
          "AM/PM. Each segment is a spinbutton: type digits, which move on to the next segment " +
          "once complete, or step with the arrow keys. The value is an `@internationalized/date` " +
          "`Time`, or `null` while a segment is empty. DatePicker shows one with " +
          '`granularity="minute"`.',
      },
    },
  },
});

export const InField = meta.story({
  render: () => (
    <Stack
      gap="4"
      maxW="xs"
    >
      <Field
        label="Send reminders at"
        helperText="In the project's time zone."
      >
        <TimeField
          defaultValue={new Time(14, 30)}
          onValueChange={fn()}
        />
      </Field>
      <Field label="Fieldwork closes at">
        <TimeField
          hourCycle={24}
          minuteStep={15}
          onValueChange={fn()}
        />
      </Field>
    </Stack>
  ),
});

export const Locales = meta.story({
  render: () => (
    <Stack
      gap="4"
      maxW="xs"
    >
      {["en-GB", "ko-KR", "fi-FI"].map((locale) => (
        <LocaleProvider
          key={locale}
          locale={locale}
        >
          <Field label={locale}>
            <TimeField defaultValue={new Time(9, 5)} />
          </Field>
        </LocaleProvider>
      ))}
    </Stack>
  ),
});

export const States = meta.story({
  render: () => (
    <Stack
      gap="4"
      maxW="xs"
    >
      <Field
        label="Disabled"
        disabled
      >
        <TimeField defaultValue={new Time(8, 0)} />
      </Field>
      <Field
        label="Read-only"
        readOnly
      >
        <TimeField defaultValue={new Time(17, 45)} />
      </Field>
      <Field
        label="Invalid"
        invalid
        errorText="Pick a time after 09:00."
      >
        <TimeField defaultValue={new Time(7, 0)} />
      </Field>
    </Stack>
  ),
});
