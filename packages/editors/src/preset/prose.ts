import { proseStyles } from "@construkt-kit/preset";
import type { GlobalStyleObject } from "@pandacss/types";

import { PROSE_ATTRIBUTE } from "../core/attributes";

/**
 * The kit's prose styles inside `[data-editors-prose]`, with headings sized for text read in a
 * panel or a message rather than a page. Headings carry their markdown depth as `data-depth`, so
 * they look the same whatever level they render at.
 */
export const proseGlobalCss: GlobalStyleObject = {
  [`[${PROSE_ATTRIBUTE}]`]: {
    ...proseStyles(),
    overflowWrap: "break-word",
    "& > :where(h1, h2, h3, h4, h5, h6)": {
      marginTop: "5",
      marginBottom: "2",
      fontWeight: "semibold",
    },
    "& > :where([data-depth='1'])": { fontSize: "lg", lineHeight: "1.75rem" },
    "& > :where([data-depth='2'])": { fontSize: "md", lineHeight: "1.5rem" },
    "& > :where([data-depth='3'], [data-depth='4'], [data-depth='5'], [data-depth='6'])": {
      fontSize: "inherit",
      lineHeight: "inherit",
    },
    "& ul[data-task-list]": { listStyleType: "none", paddingInlineStart: "0" },
    "& li[data-task] > label": {
      display: "inline-flex",
      alignItems: "baseline",
      gap: "2",
    },
  },
};
