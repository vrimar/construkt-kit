import preview from "@construkt-kit/story-kit/preview";
import { DownloadIcon } from "lucide-react";

import { qrCode } from "#styled-system/recipes";

import { QrCode } from ".";
import { SizePreviewTable } from "../../_shared/SizePreviewTable";
import { Button } from "../Buttons";
import { HStack } from "../Layout";

const meta = preview.meta({
  title: "Components/QrCode",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "A QR code drawn as SVG with qrcode.react, black on white in both colour modes so it " +
          "scans, with the quiet zone scanners need. `QrCode.Image` is an image named by `label`, by " +
          "default the encoded text. A `logo` sits in the middle and raises error correction to `H`. " +
          "`QrCode.DownloadTrigger` saves it as a PNG or SVG file, logo inlined.",
      },
    },
  },
});

const SURVEY_LINK = "https://survey.example.com/s/7Hk2Qp";
const logo = { src: new URL("./storyLogo.svg", import.meta.url).href };

const Downloads = () => (
  <HStack gap="2">
    {(["png", "svg"] as const).map((format) => (
      <QrCode.DownloadTrigger
        key={format}
        format={format}
        fileName="survey-link"
        render={
          <Button
            size="sm"
            variant="outline"
          />
        }
      >
        <DownloadIcon />
        Download {format.toUpperCase()}
      </QrCode.DownloadTrigger>
    ))}
  </HStack>
);

export const Default = meta.story({
  render: () => (
    <QrCode.Root value={SURVEY_LINK}>
      <QrCode.Image />
      <Downloads />
    </QrCode.Root>
  ),
});

export const WithLogo = meta.story({
  render: () => (
    <QrCode.Root
      value={SURVEY_LINK}
      label="QR code for the brand tracker survey"
      logo={logo}
    >
      <QrCode.Image />
      <Downloads />
    </QrCode.Root>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <SizePreviewTable
      sizes={qrCode.variantMap.size}
      renderPreview={(size) => (
        <QrCode.Root
          value={SURVEY_LINK}
          size={size}
          label={`QR code, ${size}`}
        >
          <QrCode.Image />
        </QrCode.Root>
      )}
    />
  ),
});
