# @construkt-kit/api

## 0.8.0 — 2026-12-09

### Breaking

- Carry the problem document's code and members on ApiError (`88604c8a`)

### Features

- List each operation's writeOnly body members in the operation table (`8ec224a9`)

### Fixes

- Give the client's sse.ts re-export the extension its other imports get (`b6bb21bf`)

## 0.7.0 — 2026-11-23

### Features

- Write an operation table beside the generated client (`6d06ea19`)
- Accept an async token callback (`629f9821`)

## 0.6.0 — 2026-11-18

### Breaking

- Move to kubb plugin-fetch 6, keep bracketed object queries (`9c6d447`)

### Package

- Peer kubb ^5.15.3 → ^5.20.2
- Change `license` in package.json
