import preview from "@construkt-kit/story-kit/preview";

import { Stepper, type StepperStepStatus } from ".";
import { Box } from "../Layout";

const meta = preview.meta({
  title: "Components/Stepper",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "A read-only list of lifecycle steps, each `done`, `current`, `upcoming` or `skipped`. " +
          "An icon and, for screen readers, a word say each status; the current step carries " +
          '`aria-current="step"`. Lay it out across or down with `orientation`, which takes ' +
          "responsive values.",
      },
    },
  },
});

const LIFECYCLE: { title: string; status: StepperStepStatus; description?: string }[] = [
  { title: "Brief", status: "done", description: "3 Mar" },
  { title: "Questionnaire", status: "done", description: "10 Mar" },
  { title: "Soft launch", status: "skipped" },
  { title: "Fieldwork", status: "current", description: "432 of 600 completes" },
  { title: "Analysis", status: "upcoming" },
  { title: "Report", status: "upcoming" },
];

const Steps = () =>
  LIFECYCLE.map(({ title, status, description }) => (
    <Stepper.Step
      key={title}
      status={status}
      description={description}
    >
      {title}
    </Stepper.Step>
  ));

export const Lifecycle = meta.story({
  render: () => (
    <Stepper.Root
      aria-label="Project stage"
      orientation={{ base: "vertical", md: "horizontal" }}
    >
      <Steps />
    </Stepper.Root>
  ),
});

export const Vertical = meta.story({
  render: () => (
    <Box maxW="xs">
      <Stepper.Root
        aria-label="Project stage"
        orientation="vertical"
        colorPalette="green"
        translations={{
          status: (status) =>
            ({ done: "finished", upcoming: "to do", skipped: "not needed" })[status],
        }}
      >
        <Steps />
      </Stepper.Root>
    </Box>
  ),
});
