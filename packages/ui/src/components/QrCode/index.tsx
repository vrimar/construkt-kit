import { QRCodeSVG } from "qrcode.react";
import { type ComponentProps, type MouseEvent, useId } from "react";

import { createSlotRecipeContext } from "#styled-system/jsx";
import { qrCode } from "#styled-system/recipes";

import { useLatestRef } from "../../hooks/useLatestRef";
import { mergeProps, renderable } from "../../primitives/render";
import { createPartContext } from "../partContext";
import { type QrCodeFormat, exportQrCode } from "./exportQrCode";

export type { QrCodeFormat } from "./exportQrCode";

const { withProvider, withContext } = createSlotRecipeContext(qrCode);

const StyledRoot = withProvider(renderable.div, "root");
const StyledImage = withContext(renderable.div, "image");
const StyledDownloadTrigger = withContext(renderable.button, "downloadTrigger");

const NOMINAL_SIZE = 256;
const DEFAULT_LOGO_SHARE = 0.22;

/** How much of the code can be lost and still scan: 7%, 15%, 25% or 30%. */
export type QrCodeLevel = "L" | "M" | "Q" | "H";

export interface QrCodeLogo {
  /** The image's URL. A download fetches it, so another origin must allow CORS. */
  src: string;
  /** Its width and height as a share of the code's. @default 0.22 */
  share?: number | undefined;
}

interface QrCodeContextValue {
  value: string;
  label: string;
  level: QrCodeLevel;
  logo: QrCodeLogo | undefined;
  quietZone: number;
  imageId: string;
  download(options: {
    format: QrCodeFormat;
    fileName: string;
    pixels: number;
    near: Element;
  }): void;
}

const [QrCodeContext, useQrCodeContext] = createPartContext<QrCodeContextValue>("<QrCode.Root>");

type StyledRootProps = ComponentProps<typeof StyledRoot>;

export interface QrCodeRootProps extends StyledRootProps {
  /** The text the code encodes, such as a survey link. */
  value: string;
  /** The image's accessible name. @default "QR code for <value>" */
  label?: string | undefined;
  /** Error correction. @default "H" with a logo, else "M" */
  level?: QrCodeLevel | undefined;
  /** An image in the middle of the code; the modules under it are cleared. */
  logo?: QrCodeLogo | undefined;
  /** The blank margin, in modules, that scanners need around the code. @default 4 */
  quietZone?: number | undefined;
  /** Called when a download fails, such as when the logo can't be fetched. */
  onDownloadError?: ((error: unknown) => void) | undefined;
}

/** A QR code drawn as SVG, black on white in either colour mode, with downloads as PNG or SVG. */
function Root({
  value,
  label,
  level,
  logo,
  quietZone = 4,
  onDownloadError,
  ...props
}: QrCodeRootProps) {
  const imageId = useId();
  const onDownloadErrorRef = useLatestRef(onDownloadError);
  const context: QrCodeContextValue = {
    value,
    label: label ?? `QR code for ${value}`,
    level: level ?? (logo ? "H" : "M"),
    logo,
    quietZone,
    imageId,
    download(options) {
      const image = document.getElementById(imageId);
      const svg = image?.querySelector("svg");
      if (!image || !svg) return;
      exportQrCode(svg, image, options).catch((error: unknown) => {
        const report = onDownloadErrorRef.current;
        if (report) report(error);
        else throw error;
      });
    },
  };
  return (
    <QrCodeContext value={context}>
      <StyledRoot {...props} />
    </QrCodeContext>
  );
}

/** The code: an image named by the root's `label`. */
function Image(props: Omit<ComponentProps<typeof StyledImage>, "children">) {
  const context = useQrCodeContext("QrCode.Image");
  const logoSize = NOMINAL_SIZE * (context.logo?.share ?? DEFAULT_LOGO_SHARE);
  return (
    <StyledImage
      id={context.imageId}
      role="img"
      aria-label={context.label}
      {...props}
    >
      <QRCodeSVG
        value={context.value}
        size={NOMINAL_SIZE}
        level={context.level}
        marginSize={context.quietZone}
        fgColor="currentColor"
        bgColor="transparent"
        imageSettings={
          context.logo && {
            src: context.logo.src,
            width: logoSize,
            height: logoSize,
            excavate: true,
          }
        }
        role="presentation"
        aria-hidden
        focusable="false"
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </StyledImage>
  );
}

type DownloadTriggerProps = ComponentProps<typeof StyledDownloadTrigger>;

export interface QrCodeDownloadTriggerProps extends DownloadTriggerProps {
  format: QrCodeFormat;
  /** The file's name, without the extension. @default "qr-code" */
  fileName?: string | undefined;
  /** The file's width and height in pixels. @default 1024 */
  pixels?: number | undefined;
}

/** Saves the code as a PNG or SVG file in its on-screen colours, logo included. */
function DownloadTrigger({
  format,
  fileName = "qr-code",
  pixels = 1024,
  ...props
}: QrCodeDownloadTriggerProps) {
  const context = useQrCodeContext("QrCode.DownloadTrigger");
  return (
    <StyledDownloadTrigger
      {...mergeProps<DownloadTriggerProps>(
        {
          type: props.render ? undefined : "button",
          onClick(event: MouseEvent<HTMLButtonElement>) {
            const near = event.currentTarget.parentElement ?? event.currentTarget;
            context.download({ format, fileName, pixels, near });
          },
        },
        props,
      )}
    />
  );
}

export const QrCode = {
  Root,
  Image,
  DownloadTrigger,
};
