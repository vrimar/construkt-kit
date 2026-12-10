# @construkt-kit/data-grid

## 0.5.0 — 2026-12-09

### Features

- Load rows on demand by block with rowLoader, showing loading and failed blocks (`27ac69ce`)
- Add number, select and date cell editors on ui NumberInput, Combobox and DatePicker (`1085cd15`)
- Paste TSV and HTML tables into a range, refusing read-only cells and reporting them (`2275e773`)

### Fixes

- Reveal a cell asked for before the grid measures once it has, instead of scrolling by an empty viewport (`e65eba7b`)

### Package

- Add dependency @internationalized/date ^3.12.4
- Add dependency @internationalized/number ^3.6.9

## 0.4.1 — 2026-12-02

### Fixes

- Load quietly with loadingStyle "quiet": placeholder rows in the columns' shape, and a late dim over rows on screen (`6c952d2f`)

## 0.4.0 — 2026-12-01

### Features

- Let rangeSelection false stop the user selecting cell ranges (`a3ce1d60`)

## 0.3.1 — 2026-12-01

### Fixes

- Keep the scrollbars in view at rest, in a strip of their own beside the cells (`8c0d81e3`)

## 0.3.0 — 2026-11-23

### Breaking

- Open a cell's tooltip on focus only when the focus is visible (`44c69565`)

### Features

- Add a /testing subpath of Playwright helpers for the grid (`3782be8f`)
- Let a grip drag drop across axes and report its moves (`d0d6fc58`)
- Add pointerSelection="add" to toggle headers and rows on a plain click (`d53c27e0`)

### Fixes

- Drop a column onto another group's column where canDropOnto allows (`0c2da0b5`)

### Other

- Depend on utils for sameItems and clampValue (`a7891691`)
- Reuse ui drag, focus and tooltip helpers (`92e4d35e`)

### Package

- Add dependency @construkt-kit/utils workspace:^
- Peer @construkt-kit/ui >=0.13.0 → >=0.15.0
- Add peer dependency @playwright/test ^1.62.1
- Peer react ^19.0.0 → ^19.3.0
- Peer react-dom ^19.0.0 → ^19.3.0
- Change `peerDependenciesMeta` in package.json
- Change `exports` in package.json

## 0.2.0 — 2026-11-18

### Features

- Mark selected rows and columns with a bar, not a frame (`6704641`)

### Other

- Render only the cells and headers whose inputs change (`ad66976`)

## 0.1.0 — 2026-11-18

First release.
