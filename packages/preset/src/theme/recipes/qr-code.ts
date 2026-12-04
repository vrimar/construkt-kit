import { defineSlotRecipe } from "@pandacss/dev";

export const qrCode = defineSlotRecipe({
  className: "qr-code",
  slots: ["root", "image", "downloadTrigger"],
  base: {
    root: {
      display: "inline-flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "3",
    },
    image: {
      display: "block",
      flexShrink: 0,
      width: "var(--qr-code-size)",
      aspectRatio: "1",
      color: "black",
      bg: "white",
      borderRadius: "sm",
      overflow: "hidden",
    },
  },
  defaultVariants: {
    size: "md",
  },
  variants: {
    size: {
      sm: { root: { "--qr-code-size": "sizes.24" } },
      md: { root: { "--qr-code-size": "sizes.40" } },
      lg: { root: { "--qr-code-size": "sizes.56" } },
    },
  },
});
