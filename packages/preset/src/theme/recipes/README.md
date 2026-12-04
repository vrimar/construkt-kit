# Recipe Conventions

## Variant Vocabulary

Standard variant names across all recipes, from most visual weight to least:

| Variant   | Description                         | Tokens Used              |
| --------- | ----------------------------------- | ------------------------ |
| `solid`   | Filled background, high contrast    | `colorPalette.solid.*`   |
| `surface` | Subtle background + border          | `colorPalette.surface.*` |
| `subtle`  | Light tinted background, no border  | `colorPalette.subtle.*`  |
| `outline` | Border only, transparent background | `colorPalette.outline.*` |
| `plain`   | Text only, no background or border  | `colorPalette.plain.*`   |

**Special cases:**

- **Input / Textarea** also have `flushed` (bottom border only) and `colored` (colorPalette-aware outline),
  and their `plain` drops the focus ring. Default variants use `neutral.*` tokens (swappable neutral palette, defaults to slate).
- **Skeleton** uses `animation` (not `variant`) with values `pulse`, `shine`, `none`.
- **Spinner** uses `variant` for its shape: `ring` (default) and `dots`.
- **Tabs, ToggleGroup and SegmentGroup** have `enclosed`: a `neutral.subtle.bg` track whose selected item is a
  raised `bg.control` thumb (SegmentGroup's default). ToggleGroup and SegmentGroup share their `enclosed` and
  `outline` track and thumb through `segmented.ts`, so the two look the same in each.

## Size Tiers

| Tier       | Sizes                                | Used By                                              |
| ---------- | ------------------------------------ | ---------------------------------------------------- |
| Full       | `2xs` `xs` `sm` `md` `lg` `xl` `2xl` | Button                                               |
| Extended   | `2xs` `xs` `sm` `md` `lg` `xl` `2xl` | Input                                                |
| Standard   | `xs` `sm` `md` `lg` `xl` `2xl`       | Badge (plus `dot`, a bare status dot)                |
| Default    | `xs` `sm` `md` `lg` `xl`             | Code, Kbd, Progress                                  |
| Compact    | `sm` `md` `lg`                       | Accordion, Alert, Checkbox, RadioGroup, Slider, Stat |
| Minimal    | `xs` `sm` `md` `lg`                  | Switch                                               |
| Per-recipe | varies                               | Textarea (xs–xl), Toggle Group (xs–xl)               |

## Overlapping variants

Two variant keys must never set the same property. Panda emits variant rules in config order, but a responsive value
(`size={{ base: "sm", md: "lg" }}`) emits its breakpoint rule in a media block after every plain variant rule, so it
beats a later key's override there. Have each variant set its own CSS variable and resolve the
property once in the base — `px: "var(--input-flushed-px, var(--input-px))"` — and reset override variables in the base
(`"--input-flushed-px": "initial"`) so they don't leak into nested elements. `pnpm check:css` fails on any overlap.
Compound variants are not a substitute: a recipe with `compoundVariants` rejects responsive variant props at runtime.

## Defaults

- Default variant: `solid` for action components, `outline` for form inputs, `subtle` for display components
- Default size: `md` for all recipes

## colorPalette

All variant tokens reference `colorPalette.*` so consumers control color via the `colorPalette` prop.
Form controls (Input, Textarea) default to `neutral.*` tokens; use the `colored` variant for colorPalette-aware styling.

A palette cascades to everything inside the element that sets it, so a container recipe (Card) never sets one: it
paints its chrome with `neutral.*` directly, and the controls it holds keep the page's palette. Button's `solid`
variant takes the inherited palette (`brand`); its other variants set `neutral`.

## neutral tokens

Recipes use `neutral.*` (not `gray.*`) for default chrome — control surfaces, borders, backgrounds.
`neutral` is generated from the neutral key colour (slate by default); `createConstruktKitPreset({ neutral: { key } })` swaps it.

| I'm styling…           | Use                                                 |
| ---------------------- | --------------------------------------------------- |
| Page background/layout | `bg.*`                                              |
| Body text, headings    | `fg.*`                                              |
| Section dividers       | `border.*`                                          |
| Control edges          | `border.control`                                    |
| Placeholders, hints    | `fg.subtle`, never on a selected or pressed surface |
| Slider/progress track  | `subtle.bg`                                         |
| Component defaults     | `neutral.*`                                         |
| Active/branded state   | `colorPalette.*`                                    |
