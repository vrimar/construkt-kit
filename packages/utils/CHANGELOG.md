# @construkt-kit/utils

## 0.7.1 — 2026-12-09

### Fixes

- Keep dayjs out of an app that imports only isIsoDate or formatIsoDate (`3cac4459`)
- Ship one module per source file, so importing buildQueryString leaves dayjs and Zod out of the app's bundle (`796c6951`)

## 0.7.0 — 2026-11-23

### Features

- Add color parsing, conversion and formatting (`7b3bf7d0`)

### Other

- Share date, number and password helpers (`e7b0fec0`)

### Package

- Change `files` in package.json
- Change `sideEffects` in package.json

## 0.6.2 — 2026-11-18

### Fixes

- Title DataTable date cells with a readable date, not the raw timestamp (`34a3b35`)

## 0.6.1 — 2026-11-18

### Package

- Change `license` in package.json
