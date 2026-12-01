import { defineSlotRecipe } from "@pandacss/dev";
import type { GlobalVarsDefinition } from "@pandacss/types";

import { anchoredHitArea, controlText, surface } from "./control-size";
import { floatingPositioner } from "./floating";
import { initialValues } from "./initial-values";

const perToast = { syntax: "<length>", inherits: false, initialValue: "0px" } as const;

export const toastGlobalVars: GlobalVarsDefinition = {
  "--toast-index": { syntax: "<integer>", inherits: false, initialValue: "0" },
  "--toast-offset-y": perToast,
  "--toast-height": perToast,
  "--toast-swipe-movement-x": perToast,
  "--toast-swipe-movement-y": perToast,
  "--toast-frontmost-height": { syntax: "<length>", inherits: true, initialValue: "0px" },
};

const inset = (side: "start" | "end", space: 4 | 10) =>
  `calc(var(--toast-safe-${side}) + {spacing.${space}})`;

const alongStart = {
  alignItems: "flex-start",
  insetInlineStart: { base: inset("start", 10), mdDown: inset("start", 4) },
  insetInlineEnd: { mdDown: inset("end", 4) },
} as const;

const alongCentre = {
  alignItems: "center",
  insetInlineStart: { base: "50%", mdDown: inset("start", 4) },
  insetInlineEnd: { mdDown: inset("end", 4) },
} as const;

const alongEnd = {
  alignItems: "flex-end",
  insetInlineStart: { mdDown: inset("start", 4) },
  insetInlineEnd: { base: inset("end", 10), mdDown: inset("end", 4) },
} as const;

const atBottom = {
  group: {
    top: "auto",
    bottom: {
      base: "calc(env(safe-area-inset-bottom, 0px) + {spacing.10})",
      mdDown: "calc(env(safe-area-inset-bottom, 0px) + {spacing.4})",
    },
  },
  root: {
    "--toast-exit-y": "calc(var(--toast-rest-y) + 100%)",
    top: "auto",
    bottom: "0",
    _after: { bottom: "auto", top: "100%" },
    _expanded: {
      "--toast-rest-y":
        "calc((var(--toast-offset-y) + var(--toast-index) * var(--toast-gap)) * -1)",
    },
    _collapsed: {
      _notFirst: {
        "--toast-rest-y": "calc(var(--toast-index) * var(--toast-gap) * -1)",
        "--toast-exit-y": "40%",
      },
    },
    _swipeDown: {
      "--toast-y": "calc(var(--toast-rest-y) + 100%)",
    },
  },
} as const;

export const toast = defineSlotRecipe({
  className: "toast",
  slots: ["group", "root", "indicator", "title", "description", "actionTrigger", "closeTrigger"],
  base: {
    group: {
      ...floatingPositioner,
      "--toast-gap": "{spacing.4}",
      "--toast-frontmost-height": "0px",
      "--toast-safe-start": "env(safe-area-inset-left, 0px)",
      "--toast-safe-end": "env(safe-area-inset-right, 0px)",
      "&[dir=rtl]": {
        "--toast-safe-start": "env(safe-area-inset-right, 0px)",
        "--toast-safe-end": "env(safe-area-inset-left, 0px)",
      },
      position: "fixed",
      display: "flex",
      flexDirection: "column",
      width: "auto",
      height: "auto",
      top: "max(env(safe-area-inset-top, 0px), {sizes.20})",
    },
    root: {
      ...initialValues(toastGlobalVars, [
        "--toast-index",
        "--toast-offset-y",
        "--toast-height",
        "--toast-swipe-movement-x",
        "--toast-swipe-movement-y",
      ]),
      "--toast-x": "0px",
      "--toast-rest-y": "0px",
      "--toast-exit-y": "calc(var(--toast-rest-y) - 100%)",
      "--toast-y": "var(--toast-exit-y)",
      alignItems: "start",
      background: "bg",
      borderRadius: "lg",
      boxShadow: "lg",
      display: "flex",
      gap: surface("1rem"),
      // Don't force 384px on mobile — `width: full` + the group's inset size it instead.
      minWidth: { base: "0", md: "sm" },
      opacity: "0",
      overflowWrap: "anywhere",
      p: surface("1rem"),
      pointerEvents: "none",
      position: "absolute",
      top: "0",
      touchAction: "none",
      transitionDuration: "slow",
      transitionProperty: "translate, scale, opacity, height",
      transitionTimingFunction: "default",
      translate:
        "calc(var(--toast-x) + var(--toast-swipe-movement-x)) calc(var(--toast-y) + var(--toast-swipe-movement-y))",
      width: "full",
      zIndex: "calc(var(--toast-index) * -1)",
      _icon: {
        flexShrink: "0",
      },
      // Keeps the pointer over a spread stack across the gap between toasts.
      _after: {
        content: '""',
        position: "absolute",
        insetInlineStart: "0",
        bottom: "100%",
        width: "100%",
        height: "calc(var(--toast-gap) + 2px)",
        pointerEvents: "none",
      },
      _open: {
        "--toast-y": "var(--toast-rest-y)",
        opacity: "1",
        pointerEvents: "auto",
        _startingStyle: { "--toast-y": "var(--toast-exit-y)", opacity: "0" },
      },
      _expanded: {
        "--toast-rest-y": "calc(var(--toast-offset-y) + var(--toast-index) * var(--toast-gap))",
        height: "var(--toast-height)",
        _open: {
          _notFirst: {
            _after: { pointerEvents: "auto" },
          },
        },
      },
      _collapsed: {
        _notFirst: {
          "--toast-rest-y": "calc(var(--toast-index) * var(--toast-gap))",
          "--toast-exit-y": "-40%",
          height: "var(--toast-frontmost-height)",
          scale: "calc(1 - var(--toast-index) * 0.05)",
        },
      },
      _swiping: {
        transitionDuration: "0s",
        willChange: "translate",
      },
      _swipeUp: {
        "--toast-y": "calc(var(--toast-rest-y) - 100%)",
      },
      _swipeRight: {
        "--toast-x": "100%",
        "--toast-y": "var(--toast-rest-y)",
      },
      _swipeLeft: {
        "--toast-x": "-100%",
        "--toast-y": "var(--toast-rest-y)",
      },
    },
    indicator: {},
    title: {
      color: "fg",
      fontWeight: "medium",
      ...controlText("sm"),
    },
    description: {
      color: "fg.muted",
      ...controlText("sm"),
    },
    actionTrigger: {
      color: "colorPalette.plain.fg",
      cursor: "pointer",
      fontWeight: "medium",
      ...controlText("sm"),
    },
    closeTrigger: {
      position: "absolute",
      top: "2",
      insetEnd: "2",
      ...anchoredHitArea,
    },
  },
  defaultVariants: {
    status: "info",
    placement: "top-end",
  },
  variants: {
    placement: {
      "top-start": { group: alongStart },
      top: { group: alongCentre },
      "top-end": { group: alongEnd },
      "bottom-start": { group: { ...atBottom.group, ...alongStart }, root: atBottom.root },
      bottom: { group: { ...atBottom.group, ...alongCentre }, root: atBottom.root },
      "bottom-end": { group: { ...atBottom.group, ...alongEnd }, root: atBottom.root },
    },
    status: {
      info: { indicator: { color: "info" } },
      success: { indicator: { color: "success" } },
      warning: { indicator: { color: "warning" } },
      error: { indicator: { color: "danger" } },
      loading: {},
    },
  },
});
