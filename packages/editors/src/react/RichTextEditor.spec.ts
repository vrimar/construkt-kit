import { expect, storyTest } from "@construkt-kit/story-kit/test";

const lastValue = async (calls: Promise<unknown[][]>) => (await calls).at(-1)?.[0];

storyTest(
  ["editors-richtexteditor--translation"],
  "a placeholder is one unit: Backspace after it deletes it whole",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "German translation" });
    await gallery.press(editor.getByText("weiterempfehlen?"));
    await page.keyboard.press("End");
    for (let i = 0; i < "weiterempfehlen? ".length + 1; i++) await page.keyboard.press("Backspace");

    await expect
      .poll(() => lastValue(gallery.calls("onValueChange")))
      .toBe("Hallo **{first_name}**, wie wahrscheinlich ist es, dass Sie");
  },
);

storyTest(
  ["editors-richtexteditor--translation"],
  "typing {name} makes a placeholder, stored unescaped",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "German translation" });
    await gallery.press(editor.getByText("weiterempfehlen?"));
    await page.keyboard.press("End");

    await page.keyboard.type(" {brand}");

    await expect(editor.getByText("Brand")).toHaveCount(2);
    await expect
      .poll(() => lastValue(gallery.calls("onValueChange")))
      .toBe(
        "Hallo **{first_name}**, wie wahrscheinlich ist es, dass Sie *{brand}* weiterempfehlen? {brand}",
      );
  },
);

storyTest(
  ["editors-richtexteditor--question-text"],
  "Mod+B bolds the selection, shows Bold pressed and stores it as **",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "Question text" });
    await gallery.press(editor.getByText("first."));
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowLeft");
    for (let i = 0; i < "first".length; i++) await page.keyboard.press("Shift+ArrowLeft");

    await page.keyboard.press("ControlOrMeta+b");

    await expect(page.getByRole("button", { name: "Bold" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect
      .poll(() => lastValue(gallery.calls("onValueChange")))
      .toBe(
        "Hi **{first_name}**, how likely are you to recommend *{brand}* to a friend?\n\nRead our [privacy notice](https://example.com/privacy) **first**.",
      );
  },
);

storyTest(
  ["editors-richtexteditor--question-text"],
  "the toolbar inserts a placeholder at the caret and hands focus back to the text",
  async ({ gallery, page }) => {
    const editor = page.getByRole("textbox", { name: "Question text" });
    await gallery.press(editor.getByText("first."));
    await page.keyboard.press("End");

    await gallery.press(page.getByRole("button", { name: "Insert placeholder" }));
    await gallery.press(page.getByRole("menuitem", { name: "Brand" }));

    await expect(editor).toBeFocused();
    await expect
      .poll(() => lastValue(gallery.calls("onValueChange")))
      .toBe(
        "Hi **{first_name}**, how likely are you to recommend *{brand}* to a friend?\n\nRead our [privacy notice](https://example.com/privacy) first.{brand}",
      );
  },
);

storyTest(
  ["editors-richtexteditor--question-text"],
  "the toolbar is one Tab stop, and Tab leaves the text",
  async ({ page }) => {
    await page.getByRole("button", { name: "Bold" }).focus();

    await page.keyboard.press("Tab");
    await expect(page.getByRole("textbox", { name: "Question text" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Save" })).toBeFocused();
  },
  { only: "desktop" },
);
