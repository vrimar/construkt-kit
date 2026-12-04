import { defineSlotRecipe } from "@pandacss/dev";

import { surface } from "./control-size";

export const card = defineSlotRecipe({
  className: "card",
  slots: ["root", "header", "body", "footer", "title", "description"],
  base: {
    root: {
      borderRadius: "lg",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      position: "relative",
    },
    header: {
      display: "flex",
      flexDirection: "column",
      gap: surface("0.25rem"),
      pt: surface("1.5rem"),
      px: surface("1.5rem"),
    },
    body: {
      display: "flex",
      flex: "1",
      flexDirection: "column",
      p: surface("1.5rem"),
    },
    footer: {
      display: "flex",
      justifyContent: "flex-end",
      gap: surface("0.75rem"),
      pb: surface("1.5rem"),
      pt: surface("0.5rem"),
      px: surface("1.5rem"),
    },
    title: {
      textStyle: "lg",
      fontWeight: "semibold",
    },
    description: {
      color: "fg.muted",
      textStyle: "sm",
    },
  },
  defaultVariants: {
    variant: "outline",
  },
  variants: {
    variant: {
      elevated: {
        root: {
          "--surface-bg": "colors.neutral.surface.bg",
          bg: "neutral.surface.bg",
          boxShadow: "lg",
        },
      },
      outline: {
        root: {
          "--surface-bg": "colors.neutral.surface.bg",
          bg: "neutral.surface.bg",
          borderWidth: "1px",
        },
      },
      subtle: {
        root: {
          "--surface-bg": "colors.neutral.subtle.bg",
          bg: "neutral.subtle.bg",
        },
      },
    },
  },
});
