import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { Meter } from ".";

it("tells a screen reader the real amount past the target, while the fill stops at the end", () => {
  render(
    <Meter.Root
      value={143}
      target={120}
      data-testid="root"
    >
      <Meter.Label>Women 55+</Meter.Label>
      <Meter.Track />
    </Meter.Root>,
  );
  const bar = screen.getByRole("meter", { name: "Women 55+" });
  expect(bar.getAttribute("aria-valuenow")).toBe("143");
  expect(bar.getAttribute("aria-valuemax")).toBe("143");
  expect(bar.getAttribute("aria-valuetext")).toBe("143 of 120, over target");
  expect(screen.getByTestId("root").style.getPropertyValue("--meter-percent")).toBe("100");
});
