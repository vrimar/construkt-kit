import { describe, expect, it } from "vitest";

import { formatIsoDate } from "./iso-date";

describe("formatIsoDate", () => {
  it("formats calendar dates as zero-padded ISO dates", () => {
    expect(formatIsoDate({ year: 2024, month: 3, day: 7 })).toBe("2024-03-07");
  });
});
