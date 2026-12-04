const SVG_NS = "http://www.w3.org/2000/svg";

export type QrCodeFormat = "png" | "svg";

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("The logo could not be read."));
    reader.onerror = () => reject(reader.error ?? new Error("The logo could not be read."));
    reader.readAsDataURL(blob);
  });

async function inlineImages(svg: SVGSVGElement) {
  for (const image of svg.querySelectorAll("image")) {
    const href = image.getAttribute("href") ?? "";
    if (href === "" || href.startsWith("data:")) continue;
    const response = await fetch(href);
    if (!response.ok)
      throw new Error(`The logo at ${href} could not be loaded: ${response.status}.`);
    image.setAttribute("href", await readAsDataUrl(await response.blob()));
  }
}

/** A standalone copy of the code in its on-screen colours, with its logo inlined. */
async function standalone(svg: SVGSVGElement, colours: Element, pixels: number) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const style = getComputedStyle(colours);
  copy.setAttribute("xmlns", SVG_NS);
  copy.setAttribute("width", String(pixels));
  copy.setAttribute("height", String(pixels));
  copy.removeAttribute("style");
  copy.removeAttribute("aria-hidden");
  copy.setAttribute("color", style.color);
  const background = document.createElementNS(SVG_NS, "rect");
  background.setAttribute("width", "100%");
  background.setAttribute("height", "100%");
  background.setAttribute("fill", style.backgroundColor);
  copy.prepend(background);
  await inlineImages(copy);
  return new XMLSerializer().serializeToString(copy);
}

async function rasterize(markup: string, pixels: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = pixels;
    canvas.height = pixels;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser has no 2D canvas to draw the PNG on.");
    context.drawImage(image, 0, 0, pixels, pixels);
    return await new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("The PNG could not be encoded."))),
        "image/png",
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Saves the code as `<fileName>.<format>`, `pixels` square, through a link placed beside `near`. */
export async function exportQrCode(
  svg: SVGSVGElement,
  colours: Element,
  {
    format,
    fileName,
    pixels,
    near,
  }: { format: QrCodeFormat; fileName: string; pixels: number; near: Element },
): Promise<void> {
  const markup = await standalone(svg, colours, pixels);
  const blob =
    format === "svg"
      ? new Blob([markup], { type: "image/svg+xml" })
      : await rasterize(markup, pixels);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.${format}`;
  link.hidden = true;
  near.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url));
  }
}
