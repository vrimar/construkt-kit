import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { Stepper } from ".";

it("marks only the current step as current, and says the others' status in words", () => {
  render(
    <Stepper.Root aria-label="Stage">
      <Stepper.Step status="done">Brief</Stepper.Step>
      <Stepper.Step status="current">Fieldwork</Stepper.Step>
      <Stepper.Step status="upcoming">Report</Stepper.Step>
    </Stepper.Root>,
  );
  const steps = screen.getAllByRole("listitem");
  expect(steps.map((step) => step.getAttribute("aria-current"))).toEqual([null, "step", null]);
  expect(steps.map((step) => step.textContent)).toEqual([
    "Brief, completed",
    "Fieldwork",
    "Report, not started",
  ]);
});
