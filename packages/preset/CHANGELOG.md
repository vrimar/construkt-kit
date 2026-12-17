# @construkt-kit/preset

## 0.14.1 — 2026-12-16

### Fixes

- Keep splitter panels and color picker swatches off the brand tint (`f0477eb4`)

## 0.14.0 — 2026-12-09

### Features

- Export proseStyles, the kit's styles for rendered markdown, which docs' prose now builds on (`c0128126`)
- Add TimeField, and a time of day in DatePicker with granularity="minute" (`df8394f4`)
- Add Stepper, a read-only lifecycle of done, current, upcoming and skipped steps (`647a7f5e`)
- Add QrCode on qrcode.react, with a centre logo and PNG and SVG downloads (`d8bdad8a`)
- Add CellHeat, CellBar and SignificanceLetters marks for DataTable and DataGrid cells (`a8bda458`)
- Add Meter for an amount against a target, with met and over-target states (`c7bcadcf`)
- Add Sparkline, a line, area or bar trend with a summarising accessible name (`d6b19329`)
- Add chart.* palette tokens checked at codegen, and resolveChartPalette for canvas charts (`612fc1b2`)
- Colour follows the role: solid Button takes the inherited palette, Card sets none, TreeView selection defaults to tint (`f05a4bda`)

### Fixes

- Register --sparkline-count, which the sparkline recipe reads (`df42a694`)

## 0.13.2 — 2026-12-01

### Fixes

- Let Toaster stack toasts centred or at the start, top or bottom (`72db7cb5`)

## 0.13.1 — 2026-11-26

### Fixes

- Let a tree mark its selection with the menus' blue tint through selection="tint" (`79b43e10`)
- Give a checked tint row blue text on its blue tint, so a picked menu row reads as picked (`ca4814f2`)

## 0.13.0 — 2026-11-24

### Breaking

- Free the page and hand focus on as an overlay starts closing, replacing whenOverlaysSettle (`9431dccf`)

### Features

- Add Toaster placement, with bottom-end stacking toasts up from the bottom of the viewport (`08ba4cd9`)

### Fixes

- Let a press through a leaving toast, and keep a hovered stack spread while one leaves (`9573cf71`)

## 0.12.0 — 2026-11-23

### Breaking

- Leave body scrolling to the app (`19f00610`)
- Load official Inter and style components on kit primitives (`ad0c3ff5`)

### Features

- Draw tree indent guides in the muted border color (`f3e21501`)

### Other

- Share dropdown, choice-control and option-row styles (`6c925b41`)

### Package

- Drop dependency @ark-ui/react
- Drop peer dependency @fontsource-variable/inter
- Add peer dependency inter-ui ^4.1.1
- Change `peerDependenciesMeta` in package.json

## 0.11.1 — 2026-11-18

### Fixes

- Name, describe and invalidate Select and DatePicker triggers from their Field (`0393d4e`)
- Show a faint scrollbar thumb on Listbox so long lists look scrollable (`8baa83c`)
- Space the chat composer's buttons so each keeps a 44px touch target (`4f222aa`)
- Give links and in-flow close triggers their own touch hit area (`f6b7d8b`)

### Other

- Stop scroll areas restyling their rows on every scroll (`fb9bd16`)

## 0.11.0 — 2026-11-18

### Breaking

- Generate color palettes from key colors, checked for contrast (`33f8f45`)
- Fix focus, alignment and overlap bugs from a browser review (`e5d7b7c`)
- Consolidate shared primitives and unify public names (`24ee026`)

### Features

- Share SegmentGroup and ToggleGroup's enclosed and outline looks (`f861ce2`)
- Add Menu.SwitchItem for settings that turn on and off (`65c556a`)
- Lighten control edges to match outline buttons (`bcdf8c5`)
- Add a tint selection variant to listbox (`1a13322`)
- Fit a Listbox edge to edge in a Popover and add Popover.Footer stretch (`354b5b4`)
- Hover list, menu, tree and table rows with bg.hover (`1ff6155`)
- Tint dark greys slate and solve hover states against their surface (`f8ad022`)
- Add Menu.SegmentGroup and caps group labels (`73fee83`)
- Lighten light-theme greys, tint text greys slate, lower control edges to 2.2:1 (`44a5710`)
- Add Chat, CommandPalette, Toolbar, HotkeyInput, NavRail, Tag (`44a40f0`)
- Refine Field, Editable, Progress, Spinner and Splitter (`8bd0410`)
- Add Sortable, sticky and renamable TreeSelectList, tree DnD (`6035ec9`)
- Add DataTable column visibility and resizing, DataList, List (`c8902ad`)
- Add Confirm/PromptPopover; fix tooltip, menu and listbox a11y (`35d9b1e`)
- Add SplitButton and clearable SelectButton, keep loading focus (`6deb096`)
- Add density modes, nested color scopes and highlight motion (`753e111`)

### Fixes

- Stop sheets freezing text mid-slide via will-change (`98bada9`)
- Label green solids white like the other status palettes (`86d3a5b`)
- Draw the segment group border over its indicator (`4fe5747`)
- Let the splitter recipe own panel overflow so panels scroll (`e64a027`)
- Floor small control text at fontSizes.xs and snap line-heights to even pixels (`42247fd`)
- Add colorPalette.control for 3:1 tinted control edges (`46f5582`)
- Move recipes onto contrast-safe color roles (`80bafdf`)
- Dim a disabled FileUpload and hide a read-only one's controls (`81d680a`)
- Dim disabled and lay out horizontal RadioCards, honour end placement (`bfdd7c0`)

### Package

- @ark-ui/react ~5.39.3 → ~5.40.0
- Change `license` in package.json
