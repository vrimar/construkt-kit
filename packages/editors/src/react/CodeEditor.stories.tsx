import preview from "@construkt-kit/story-kit/preview";
import { Button, Field, Stack } from "@construkt-kit/ui";
import { fn } from "storybook/test";

import {
  expressionLanguage,
  referenceCompletions,
  referenceTokens,
  ref,
  unknownFunctions,
} from "../../test/expressions";
import { CodeEditor } from "./CodeEditor";

const meta = preview.meta({
  title: "Editors/CodeEditor",
  component: CodeEditor,
  tags: ["autodocs"],
});

const COMPLETIONS = [referenceCompletions];

export const SingleLine = meta.story({
  args: { onValueChange: fn(), onSubmit: fn() },
  render: ({ onValueChange, onSubmit }) => (
    <Stack
      gap="4"
      maxW="lg"
    >
      <Field
        label="Show if"
        helperText="Type @ to pick a variable. Enter applies the condition."
      >
        <CodeEditor
          singleLine
          defaultValue={`${ref("q4")} in [1, 2] and not asked(${ref("q7")})`}
          language={expressionLanguage}
          completions={COMPLETIONS}
          atomicTokens={referenceTokens}
          onValueChange={onValueChange}
          onSubmit={onSubmit}
        />
      </Field>
      <Button alignSelf="start">Save</Button>
    </Stack>
  ),
});

const DERIVED = `if(${ref("age")} >= 18 and ${ref("region")} = 3,
  "Adult in the north",
  coalesce(${ref("q7")}, "Unknown"))`;

export const MultiLine = meta.story({
  args: { onValueChange: fn() },
  render: ({ onValueChange }) => (
    <Stack
      gap="4"
      maxW="lg"
    >
      <Field
        label="Derived variable"
        helperText="Tab indents. Press Escape, then Tab, to move on."
      >
        <CodeEditor
          defaultValue={DERIVED}
          language={expressionLanguage}
          completions={COMPLETIONS}
          atomicTokens={referenceTokens}
          onValueChange={onValueChange}
        />
      </Field>
      <Button alignSelf="start">Save</Button>
    </Stack>
  ),
});

const INVALID = `sumif(${ref("q4")}) > 2 and @0193c2a0-5b1e-7000-8000-0000000000ff = 1`;
const INVALID_DIAGNOSTICS = unknownFunctions(INVALID);

export const WithDiagnostics = meta.story({
  render: () => (
    <Field
      label="Exclusion"
      invalid
      errorText='There is no function "sumif".'
      maxW="lg"
    >
      <CodeEditor
        singleLine
        defaultValue={INVALID}
        language={expressionLanguage}
        atomicTokens={referenceTokens}
        diagnostics={INVALID_DIAGNOSTICS}
      />
    </Field>
  ),
});

export const Placeholder = meta.story({
  render: () => (
    <Field
      label="Filter"
      maxW="lg"
    >
      <CodeEditor
        singleLine
        placeholder="@region = 1"
        language={expressionLanguage}
      />
    </Field>
  ),
});

export const ReadOnlyAndDisabled = meta.story({
  render: () => (
    <Stack
      gap="4"
      maxW="lg"
    >
      <Field
        label="Published condition"
        readOnly
      >
        <CodeEditor
          singleLine
          defaultValue={`${ref("age")} >= 18`}
          language={expressionLanguage}
          atomicTokens={referenceTokens}
        />
      </Field>
      <Field
        label="Locked by another editor"
        disabled
      >
        <CodeEditor
          minRows={2}
          defaultValue={`${ref("region")} in [1, 2]`}
          language={expressionLanguage}
          atomicTokens={referenceTokens}
        />
      </Field>
    </Stack>
  ),
});
