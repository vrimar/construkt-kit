import { expect, storyTest } from "@construkt-kit/story-kit/test";

import { gridByName, gridCell } from "../testing";

const ROW = 2;
const STATUS = 3;
const LIMIT = 4;
const DUE = 5;

storyTest(
  ["data-datagrid--translations"],
  "the number editor steps with the arrow keys, Enter commits it and focus returns to the cell",
  async ({ page }) => {
    const grid = gridByName(page, "Translations");
    const cell = gridCell(grid, ROW, LIMIT);

    await cell.click();
    await page.keyboard.press("F2");
    const editor = grid.getByRole("spinbutton", { name: "Max length" });
    await expect(editor).toBeFocused();
    await expect(editor).toHaveValue("30");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");

    await expect(cell).toHaveText("31");
    await expect(cell).toBeFocused();
  },
  { only: "desktop" },
);

storyTest(
  ["data-datagrid--translations"],
  "Escape in the select editor closes its list and keeps the value; Tab takes the highlighted option and moves on",
  async ({ page }) => {
    const grid = gridByName(page, "Translations");
    const cell = gridCell(grid, ROW, STATUS);

    await cell.click();
    await page.keyboard.press("F2");
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.type("do");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(cell).toHaveText("In review");
    await expect(cell).toBeFocused();

    await page.keyboard.press("F2");
    await page.keyboard.type("do");
    await expect(page.getByRole("option", { name: "Done" })).toBeVisible();
    await page.keyboard.press("Tab");

    await expect(cell).toHaveText("Done");
    await expect(gridCell(grid, ROW, LIMIT)).toBeFocused();
  },
  { only: "desktop" },
);

storyTest(
  ["data-datagrid--translations"],
  "the date editor opens its calendar on the cell's day, Enter picks the focused day and Escape keeps the date",
  async ({ page }) => {
    const grid = gridByName(page, "Translations");
    const cell = gridCell(grid, ROW, DUE);

    await cell.click();
    await page.keyboard.press("F2");
    const calendar = page.getByRole("dialog");
    await expect(calendar).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");

    await expect(calendar).toHaveCount(0);
    await expect(cell).toHaveText("Mar 17, 2026");
    await expect(cell).toBeFocused();

    await page.keyboard.press("F2");
    await expect(calendar).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(calendar).toHaveCount(0);
    await expect(cell).toHaveText("Mar 17, 2026");
    await expect(cell).toBeFocused();
  },
  { only: "desktop" },
);
