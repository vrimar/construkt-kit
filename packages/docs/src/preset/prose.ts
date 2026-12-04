import { proseStyles } from "@construkt-kit/preset";
import type { GlobalStyleObject } from "@pandacss/types";

import { MEASURE, STICKY_TOP } from "./recipe";

/**
 * Prose rules for markdown inside `[data-docs-prose]`: the kit's prose styles, plus page
 * headings, which only the body's top-level h2–h4 get, and the reading measure.
 */
export const proseGlobalCss: GlobalStyleObject = {
  "[data-docs-prose]": {
    ...proseStyles(),
    "& > :where(h2)": {
      marginTop: "10",
      marginBottom: "3",
      fontSize: "2xl",
      lineHeight: "2rem",
      fontWeight: "semibold",
    },
    "& > :where(h3)": {
      marginTop: "8",
      marginBottom: "2",
      fontSize: "lg",
      lineHeight: "1.75rem",
      fontWeight: "semibold",
    },
    "& > :where(h4)": { marginTop: "6", marginBottom: "2", fontWeight: "semibold" },
    "& > :where(h2, h3, h4)": {
      maxWidth: MEASURE,
      scrollMarginTop: `calc(${STICKY_TOP} + 1rem)`,
    },
    "& :where(p:not([class]), ul:not([class]), ol:not([class]), blockquote:not([class]))": {
      maxWidth: MEASURE,
    },
  },
};
