import { expect, it } from "vitest";

import { heatStep } from "./heat";

it("keeps every value, ends included, on one of the seven steps", () => {
  expect([-1, 0, 0.5, 1, 2].map((value) => heatStep(value))).toEqual([1, 1, 4, 7, 7]);
  expect(
    [50, 99, 100, 101, 150, 200].map((value) =>
      heatStep(value, { palette: "diverging", min: 50, max: 150, midpoint: 100 }),
    ),
  ).toEqual([1, 4, 4, 4, 7, 7]);
});
