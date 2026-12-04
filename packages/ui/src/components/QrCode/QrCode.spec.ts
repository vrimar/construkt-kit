import { expect, storyTest } from "@construkt-kit/story-kit/test";
import type { Download } from "@playwright/test";

async function bytesOf(file: Download) {
  const chunks: Buffer[] = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

storyTest(
  ["components-qrcode--with-logo"],
  "downloads a standalone SVG and a PNG of the requested size, logo and colours included",
  async ({ gallery, page }) => {
    const [svg] = await Promise.all([
      page.waitForEvent("download"),
      gallery.press(page.getByRole("button", { name: "Download SVG" })),
    ]);
    expect(svg.suggestedFilename()).toBe("survey-link.svg");
    const markup = (await bytesOf(svg)).toString("utf8");
    expect(markup).toContain('href="data:image/svg+xml');
    expect(markup).toContain('color="rgb(0, 0, 0)"');
    expect(markup).toContain('fill="rgb(255, 255, 255)"');

    const [png] = await Promise.all([
      page.waitForEvent("download"),
      gallery.press(page.getByRole("button", { name: "Download PNG" })),
    ]);
    expect(png.suggestedFilename()).toBe("survey-link.png");
    const image = await bytesOf(png);
    expect(image.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1024, 1024]);
  },
  { only: "desktop" },
);
