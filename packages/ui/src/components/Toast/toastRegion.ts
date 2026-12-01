const PLACEMENTS = ["top-start", "top", "top-end", "bottom-start", "bottom", "bottom-end"] as const;

/** Where `<Toaster />` stacks its toasts: along the top or bottom of the viewport, at its start, centre or end. */
export type ToastPlacement = (typeof PLACEMENTS)[number];

export const toastRegionLabel = (placement: ToastPlacement) =>
  `Notifications, ${placement} (alt+T)`;

export const TOAST_REGION_NAME = new RegExp(
  `^Notifications, (${PLACEMENTS.join("|")}) \\(alt\\+T\\)$`,
);
