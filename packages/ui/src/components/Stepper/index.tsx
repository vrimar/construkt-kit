import { CheckIcon, MinusIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { createSlotRecipeContext } from "#styled-system/jsx";
import { stepper } from "#styled-system/recipes";

import { renderable } from "../../primitives/render";
import { createPartContext } from "../partContext";

const { withProvider, withContext } = createSlotRecipeContext(stepper);

const StyledRoot = withProvider(renderable.ol, "root");
const StyledStep = withContext(renderable.li, "step");
const Track = withContext(renderable.div, "track");
const Indicator = withContext(renderable.span, "indicator");
const Connector = withContext(renderable.span, "connector");
const Content = withContext(renderable.div, "content");
const Title = withContext(renderable.span, "title");
const Description = withContext(renderable.span, "description");
const Status = withContext(renderable.span, "status");

/** Where a step stands: finished, under way, not reached, or passed over. */
export type StepperStepStatus = "done" | "current" | "upcoming" | "skipped";

export interface StepperTranslations {
  /** What a screen reader hears after a step's title; the current step is announced through `aria-current`. @default "completed", "not started", "skipped" */
  status?: ((status: Exclude<StepperStepStatus, "current">) => string) | undefined;
}

const defaultStatus = (status: Exclude<StepperStepStatus, "current">) =>
  ({ done: "completed", upcoming: "not started", skipped: "skipped" })[status];

const [StepperContext, useStepperContext] = createPartContext<{
  translations: StepperTranslations | undefined;
}>("<Stepper.Root>");

export interface StepperRootProps extends ComponentProps<typeof StyledRoot> {
  translations?: StepperTranslations | undefined;
}

/** A read-only list of lifecycle steps; name it with `aria-label`. */
function Root({ translations, ...props }: StepperRootProps) {
  return (
    <StepperContext value={{ translations }}>
      <StyledRoot {...props} />
    </StepperContext>
  );
}

export interface StepperStepProps extends ComponentProps<typeof StyledStep> {
  status: StepperStepStatus;
  /** A line under the title, such as when the step finished. */
  description?: ReactNode;
}

const ICONS: Partial<Record<StepperStepStatus, ReactNode>> = {
  done: <CheckIcon strokeWidth={3} />,
  skipped: <MinusIcon strokeWidth={3} />,
};

/** One step: its title as children, its status as an icon and, for screen readers, in words. */
function Step({ status, description, children, ...props }: StepperStepProps) {
  const context = useStepperContext("Stepper.Step");
  const statusText = context.translations?.status ?? defaultStatus;
  return (
    <StyledStep
      data-status={status}
      aria-current={status === "current" ? "step" : undefined}
      {...props}
    >
      <Track aria-hidden>
        <Indicator>{ICONS[status]}</Indicator>
        <Connector />
      </Track>
      <Content>
        <Title>{children}</Title>
        {status !== "current" && <Status>, {statusText(status)}</Status>}
        {description != null && <Description>{description}</Description>}
      </Content>
    </StyledStep>
  );
}

export const Stepper = {
  Root,
  Step,
};
