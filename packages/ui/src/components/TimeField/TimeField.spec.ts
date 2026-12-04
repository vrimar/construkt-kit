import { expect, storyTest } from "@construkt-kit/story-kit/test";

storyTest(
  ["components-timefield--in-field"],
  "types a time segment by segment, moving on as each completes, and steps it with the arrow keys",
  async ({ page }) => {
    const field = page.getByRole("group", { name: "Fieldwork closes at" });
    const hour = field.getByRole("spinbutton", { name: "hour" });
    const minute = field.getByRole("spinbutton", { name: "minute" });
    await hour.focus();

    await page.keyboard.type("9");
    await expect(minute).toBeFocused();
    await page.keyboard.type("45");
    await expect(hour).toHaveAttribute("aria-valuetext", "09");
    await expect(minute).toHaveAttribute("aria-valuetext", "45");

    await page.keyboard.press("ArrowUp");
    await expect(minute).toHaveAttribute("aria-valuetext", "00");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowDown");
    await expect(hour).toHaveAttribute("aria-valuetext", "08");
    await page.keyboard.press("Backspace");
    await expect(hour).toHaveAttribute("aria-valuetext", "empty");
  },
  { only: "desktop" },
);

storyTest(
  ["components-timefield--in-field"],
  "switches AM and PM from the keyboard on a 12-hour clock",
  async ({ page }) => {
    const field = page.getByRole("group", { name: "Send reminders at" });
    const period = field.getByRole("spinbutton", { name: "AM/PM" });
    await expect(period).toHaveAttribute("aria-valuetext", "PM");
    await period.focus();

    await page.keyboard.press("ArrowUp");
    await expect(period).toHaveAttribute("aria-valuetext", "AM");
    await page.keyboard.type("p");
    await expect(period).toHaveAttribute("aria-valuetext", "PM");
    await expect(field.getByRole("spinbutton", { name: "hour" })).toHaveAttribute(
      "aria-valuetext",
      "02",
    );
  },
  { only: "desktop" },
);

storyTest(
  ["components-datepicker--with-time"],
  "the Field's label still focuses the trigger after the time field has opened and closed",
  async ({ gallery, page }) => {
    const trigger = page.getByRole("button", { name: /^Fieldwork starts/ });
    await gallery.press(trigger);
    await expect(page.getByRole("spinbutton", { name: "hour" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("spinbutton", { name: "hour" })).toBeHidden();
    await trigger.blur();

    await gallery.press(page.getByText("Fieldwork starts", { exact: true }));

    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  },
);

storyTest(
  ["components-datepicker--with-time-open"],
  "keeps the time when another day is picked, and the open picker shows both",
  async ({ gallery, page }) => {
    const triggerId = await page
      .getByRole("button", { name: /2026-03-12 17:45/ })
      .getAttribute("id");
    const trigger = page.locator(`[id="${triggerId}"]`);
    const hour = page.getByRole("spinbutton", { name: "hour" });
    await hour.focus();
    await page.keyboard.type("08");
    await expect(trigger).toHaveText("2026-03-12 08:45");

    await gallery.press(page.getByRole("button", { name: "Choose Saturday, March 14, 2026" }));
    await expect(trigger).toHaveText("2026-03-14 08:45");
    await expect(page.getByRole("spinbutton", { name: "minute" })).toBeVisible();
  },
  { only: "desktop" },
);
