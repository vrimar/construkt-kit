import { expect, storyTest } from "@construkt-kit/story-kit/test";

import { gridByName, gridCell } from "../testing";

storyTest(
  ["data-datagrid--row-block-states"],
  "Enter on a row that failed to load loads its block again, and focus stays on the row",
  async ({ page }) => {
    const grid = gridByName(page, "Panel");

    await gridCell(grid, 0, 0).click();
    for (let step = 0; step < 5; step++) await page.keyboard.press("ArrowDown");
    await expect(
      grid.getByRole("gridcell", { name: "Couldn't load these rows" }).first(),
    ).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(gridCell(grid, 5, 0)).toHaveText("R000006");
    await expect(gridCell(grid, 5, 0)).toBeFocused();
  },
  { only: "desktop" },
);

storyTest(
  ["data-datagrid--row-block-states"],
  "the failed block's Retry button loads it again",
  async ({ gallery, page }) => {
    const grid = gridByName(page, "Panel");

    await gallery.press(grid.getByText("Retry"));

    await expect(gridCell(grid, 9, 0)).toHaveText("R000010");
  },
);
