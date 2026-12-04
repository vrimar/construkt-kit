import { TIMER_SLACK_MS, expect, storyTest } from "@construkt-kit/story-kit/test";

import { ref } from "../../test/expressions";
import { COMPLETION_ACCEPT_DELAY } from "./completionDelay";

storyTest(
  ["editors-codeeditor--multi-line"],
  "Tab indents in a multi-line editor, and Escape then Tab moves on",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "Derived variable" });
    await gallery.press(editor);

    await page.keyboard.press("Tab");
    await expect(editor).toBeFocused();
    await expect.poll(async () => (await gallery.calls("onValueChange")).length).toBe(1);

    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Save" })).toBeFocused();
  },
);

storyTest(
  ["editors-codeeditor--single-line"],
  "Enter submits a single-line editor without a new line, and Tab moves on at once",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "Show if" });
    await gallery.press(editor);

    await page.keyboard.press("Enter");
    await expect
      .poll(() => gallery.calls("onSubmit"))
      .toEqual([[`${ref("q4")} in [1, 2] and not asked(${ref("q7")})`]]);
    expect(await gallery.calls("onValueChange")).toEqual([]);

    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Save" })).toBeFocused();
  },
);

storyTest(
  ["editors-codeeditor--single-line"],
  "a variable is one unit: an arrow key steps over it and Backspace deletes it whole",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "Show if" });
    await gallery.press(editor);

    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Backspace");

    await expect
      .poll(() => gallery.calls("onValueChange"))
      .toEqual([[` in [1, 2] and not asked(${ref("q7")})`]]);
    await expect(editor).toHaveText(" in [1, 2] and not asked(@q7)");
  },
);

storyTest(
  ["editors-codeeditor--single-line"],
  "typing @ offers the variables, and Enter inserts the picked one as its id",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "Show if" });
    await gallery.press(editor);
    await page.keyboard.press("End");

    await page.keyboard.type(" or @ag");
    await expect(page.getByRole("option", { name: /@age/ })).toBeVisible();
    await page.waitForTimeout(COMPLETION_ACCEPT_DELAY + TIMER_SLACK_MS);
    await page.keyboard.press("Enter");

    await expect(editor).toHaveText("@q4 in [1, 2] and not asked(@q7) or @age");
    const calls = await gallery.calls("onValueChange");
    expect(calls.at(-1)).toEqual([
      `${ref("q4")} in [1, 2] and not asked(${ref("q7")}) or ${ref("age")}`,
    ]);
    expect(await gallery.calls("onSubmit")).toEqual([]);
  },
);

storyTest(
  ["editors-codeeditor--single-line"],
  "a variable's id typed inside a text literal stays text",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "Show if" });
    await gallery.press(editor);
    await page.keyboard.press("End");

    await page.keyboard.type(` or "Asked ${ref("q4")}"`);

    await expect(editor).toHaveText(`@q4 in [1, 2] and not asked(@q7) or "Asked ${ref("q4")}"`);
  },
);

storyTest(
  ["editors-codeeditor--single-line"],
  "pressing the field's label focuses the editor",
  async ({ gallery, page }) => {
    await gallery.press(page.getByText("Show if", { exact: true }));

    await expect(page.getByRole("textbox", { name: "Show if" })).toBeFocused();
  },
);
