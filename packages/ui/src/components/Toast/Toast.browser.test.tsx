import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { Dialog } from "../Dialog";
import { LocaleProvider } from "../LocaleProvider";
import { Popover } from "../Popover";
import { Toaster, toaster } from "./Toast";
import type { ToastPlacement } from "./toastRegion";

afterEach(() => act(() => toaster.remove()));

it.each<[ToastPlacement, string, string]>([
  ["top-start", "en-US", "top left"],
  ["top", "en-US", "top centre"],
  ["top-end", "en-US", "top right"],
  ["bottom-start", "en-US", "bottom left"],
  ["bottom", "en-US", "bottom centre"],
  ["bottom-end", "en-US", "bottom right"],
  ["top-start", "ar", "top right"],
  ["bottom-end", "ar", "bottom left"],
])("stacks toasts at %s in %s at the viewport's %s", async (placement, locale, expected) => {
  render(
    <LocaleProvider locale={locale}>
      <Toaster placement={placement} />
    </LocaleProvider>,
  );
  act(() => {
    toaster.create({ title: "Saved", duration: Infinity });
  });
  const toast = screen.getByRole("status");
  await expect
    .poll(() => !toast.hasAttribute("data-starting-style") && toast.getAnimations().length === 0)
    .toBe(true);

  const box = toast.getBoundingClientRect();
  const x = box.left + box.width / 2 - innerWidth / 2;
  const edge = box.top + box.height / 2 < innerHeight / 2 ? "top" : "bottom";
  const side = Math.abs(x) <= 1 ? "centre" : x < 0 ? "left" : "right";
  expect(`${edge} ${side}`).toBe(expected);
});

it("keeps the toaster showing when a dialog closes as a popover opens", async () => {
  const { rerender } = render(
    <>
      <Toaster />
      <Dialog.Root
        defaultOpen
        title="Own set"
      >
        <Dialog.Content />
      </Dialog.Root>
    </>,
  );
  await screen.findByRole("dialog", { name: "Own set" });
  await expect
    .poll(() => screen.getByRole("region", { name: /Notifications/ }).closest("dialog"))
    .not.toBeNull();

  rerender(
    <>
      <Toaster />
      <Popover.Root defaultOpen>
        <Popover.Trigger>Sets</Popover.Trigger>
        <Popover.Content aria-label="Banner sets" />
      </Popover.Root>
    </>,
  );

  await screen.findByRole("dialog", { name: "Banner sets" });
  await expect
    .poll(() => screen.getByRole("region", { name: /Notifications/ }).matches(":popover-open"))
    .toBe(true);
});

it("mounts a new toast in its starting style, then lets it enter", async () => {
  render(<Toaster />);

  act(() => {
    toaster.create({ title: "Saved", duration: Infinity });
  });

  const toast = screen.getByRole("status");
  expect(toast.hasAttribute("data-starting-style")).toBe(true);
  await expect.poll(() => toast.hasAttribute("data-starting-style")).toBe(false);
  act(() => toaster.remove());
});

it("lets a press through to what a leaving toast covered", async () => {
  render(<Toaster />);
  act(() => {
    toaster.create({ id: "saved", title: "Saved", duration: Infinity });
  });
  const toast = screen.getByRole("status");
  await expect.poll(() => toast.hasAttribute("data-starting-style")).toBe(false);
  const box = toast.getBoundingClientRect();

  act(() => toaster.dismiss("saved"));
  await expect.poll(() => toast.hasAttribute("data-closed")).toBe(true);

  expect(toast.isConnected).toBe(true);
  const under = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  expect(toast.contains(under)).toBe(false);
});
