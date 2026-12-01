import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { commands } from "vitest/browser";

import type { SwipeDirection } from "../../primitives/drag";
import { LocaleProvider } from "../LocaleProvider";
import { Toaster, toaster } from "./Toast";
import type { ToastPlacement } from "./toastRegion";

const SWIPES: Record<SwipeDirection, [dx: number, dy: number]> = {
  up: [0, -60],
  down: [0, 60],
  left: [-60, 0],
  right: [60, 0],
};

afterEach(() => act(() => toaster.remove()));

it.each<[ToastPlacement, string, SwipeDirection[]]>([
  ["top-start", "en-US", ["up", "left"]],
  ["top", "en-US", ["up", "left", "right"]],
  ["top-end", "en-US", ["up", "right"]],
  ["bottom-start", "en-US", ["down", "left"]],
  ["bottom", "en-US", ["down", "left", "right"]],
  ["bottom-end", "en-US", ["down", "right"]],
  ["top-start", "ar", ["up", "right"]],
  ["bottom-end", "ar", ["down", "left"]],
])("a toast at %s in %s swipes away %j and nowhere else", async (placement, locale, away) => {
  render(
    <LocaleProvider locale={locale}>
      <Toaster placement={placement} />
    </LocaleProvider>,
  );

  const dismissed: SwipeDirection[] = [];
  for (const [direction, [dx, dy]] of Object.entries(SWIPES) as [
    SwipeDirection,
    [number, number],
  ][]) {
    const title = `Swipe ${direction}`;
    act(() => {
      toaster.create({ title, description: "Release past the threshold.", duration: Infinity });
    });
    const toast = await screen.findByRole("status", { name: title });
    await expect
      .poll(() => !toast.hasAttribute("data-starting-style") && toast.getAnimations().length === 0)
      .toBe(true);

    await commands.touchDrag(`text=${title}`, dx, dy);
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
    if (toast.getAttribute("data-swipe-direction") === direction) dismissed.push(direction);
    act(() => toaster.remove());
  }

  expect(dismissed).toEqual(away);
});
