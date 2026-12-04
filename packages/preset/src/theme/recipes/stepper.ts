import { defineSlotRecipe } from "@pandacss/dev";

const INDICATOR = "1.5rem";

export const stepper = defineSlotRecipe({
  className: "stepper",
  slots: [
    "root",
    "step",
    "track",
    "indicator",
    "connector",
    "content",
    "title",
    "description",
    "status",
  ],
  base: {
    root: {
      display: "flex",
      listStyle: "none",
      m: "0",
      p: "0",
      textStyle: "sm",
    },
    step: {
      display: "flex",
      minWidth: "0",
      gap: "2",
    },
    track: {
      display: "flex",
      alignItems: "center",
      gap: "2",
      flexShrink: "0",
    },
    indicator: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: "0",
      width: INDICATOR,
      height: INDICATOR,
      borderRadius: "full",
      borderWidth: "1.5px",
      borderColor: "border.emphasized",
      color: "fg.muted",
      bg: "bg",
      "& svg": { width: "0.875rem", height: "0.875rem" },
      "[data-status=done] > * > &": {
        bg: "colorPalette.solid.bg",
        borderColor: "colorPalette.solid.bg",
        color: "colorPalette.solid.fg",
      },
      "[data-status=current] > * > &": {
        borderWidth: "2px",
        borderColor: "colorPalette.solid.bg",
        _after: {
          content: '""',
          width: "0.5rem",
          height: "0.5rem",
          borderRadius: "full",
          bg: "colorPalette.solid.bg",
        },
      },
      "[data-status=skipped] > * > &": { borderStyle: "dashed" },
    },
    connector: {
      flex: "1",
      bg: "border",
      borderRadius: "full",
      "[data-status=done] > * > &, [data-status=skipped] > * > &": {
        bg: "colorPalette.solid.bg",
      },
      "li:last-child > * > &": { visibility: "hidden" },
    },
    content: {
      display: "flex",
      flexDirection: "column",
      gap: "0.5",
      minWidth: "0",
    },
    title: {
      fontWeight: "medium",
      color: "fg",
      "[data-status=current] > * > &": { fontWeight: "semibold" },
      "[data-status=upcoming] > * > &, [data-status=skipped] > * > &": { color: "fg.muted" },
    },
    description: {
      textStyle: "xs",
      color: "fg.muted",
    },
    status: {
      srOnly: true,
    },
  },
  defaultVariants: {
    orientation: "horizontal",
  },
  variants: {
    orientation: {
      horizontal: {
        root: { flexDirection: "row", columnGap: "2" },
        step: { flexDirection: "column", flex: "1" },
        track: { flexDirection: "row", alignSelf: "auto" },
        connector: { width: "auto", height: "2px", minWidth: "4", minHeight: "0" },
        content: { pe: "2", pt: "0", pb: "0" },
      },
      vertical: {
        root: { flexDirection: "column", columnGap: "0" },
        step: { flexDirection: "row", flex: "none" },
        track: { flexDirection: "column", alignSelf: "stretch" },
        connector: { width: "2px", height: "auto", minWidth: "0", minHeight: "4" },
        content: { pe: "0", pt: "0.5", pb: "5" },
      },
    },
  },
});
