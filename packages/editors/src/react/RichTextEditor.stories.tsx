import preview from "@construkt-kit/story-kit/preview";
import { Button, Field, Stack } from "@construkt-kit/ui";
import { fn } from "storybook/test";

import { RichTextEditor } from "./RichTextEditor";

const meta = preview.meta({
  title: "Editors/RichTextEditor",
  component: RichTextEditor,
  tags: ["autodocs"],
});

const PLACEHOLDERS = [
  { name: "first_name", label: "First name" },
  { name: "brand", label: "Brand" },
];

const QUESTION =
  "Hi **{first_name}**, how likely are you to recommend *{brand}* to a friend?\n\nRead our [privacy notice](https://example.com/privacy) first.";

export const QuestionText = meta.story({
  args: { onValueChange: fn() },
  render: ({ onValueChange }) => (
    <Stack
      gap="4"
      maxW="xl"
    >
      <Field
        label="Question text"
        helperText="Bold, italic, links and placeholders carry over to every language."
      >
        <RichTextEditor
          defaultValue={QUESTION}
          placeholders={PLACEHOLDERS}
          onValueChange={onValueChange}
        />
      </Field>
      <Button alignSelf="start">Save</Button>
    </Stack>
  ),
});

export const Translation = meta.story({
  args: { onValueChange: fn() },
  render: ({ onValueChange }) => (
    <Stack
      gap="4"
      maxW="xl"
    >
      <Field
        label="English source"
        readOnly
      >
        <RichTextEditor
          defaultValue={QUESTION}
          placeholders={PLACEHOLDERS}
          minRows={1}
        />
      </Field>
      <Field label="German translation">
        <RichTextEditor
          defaultValue="Hallo **{first_name}**, wie wahrscheinlich ist es, dass Sie *{brand}* weiterempfehlen?"
          placeholders={PLACEHOLDERS}
          onValueChange={onValueChange}
        />
      </Field>
    </Stack>
  ),
});

export const Empty = meta.story({
  render: () => (
    <Field
      label="Closing message"
      maxW="xl"
    >
      <RichTextEditor placeholder="Thank the respondent for their time" />
    </Field>
  ),
});

export const InvalidAndDisabled = meta.story({
  render: () => (
    <Stack
      gap="4"
      maxW="xl"
    >
      <Field
        label="Intro"
        invalid
        errorText="The German text is missing {brand}."
      >
        <RichTextEditor
          defaultValue="Hallo **{first_name}**!"
          placeholders={PLACEHOLDERS}
          minRows={1}
        />
      </Field>
      <Field
        label="Outro"
        disabled
      >
        <RichTextEditor
          defaultValue="Thanks, *{first_name}*."
          placeholders={PLACEHOLDERS}
          minRows={1}
        />
      </Field>
    </Stack>
  ),
});
