# @construkt-kit/editors

Text components for Construkt Kit apps that need more than an input: `Markdown`, a safe renderer for text people or
agents wrote. They live outside `@construkt-kit/ui` so its consumers don't install the parsers and editors these
depend on.

## Setup

```sh
pnpm add @construkt-kit/editors
```

```ts
// panda.config.ts
import { editorsPreset } from "@construkt-kit/editors/preset";

export default defineConfig({ designSystem: "@construkt-kit/ui", presets: [editorsPreset] });
```

The preset carries the prose rules for `[data-editors-prose]`, built on the preset's `proseStyles()`, and the editors'
recipes. An app that sets its own `staticCss` must list those recipes in it.

## Markdown

```tsx
import { Markdown } from "@construkt-kit/editors";

<Chat.Message sender="assistant">
  <Markdown LinkComponent={AppLink}>{reply}</Markdown>
</Chat.Message>;
```

| Prop            | Does                                                                                         |
| --------------- | -------------------------------------------------------------------------------------------- |
| `children`      | The text: CommonMark with GitHub's tables, task lists, strikethrough and autolinks           |
| `headingLevel`  | The level a `#` heading renders at, so the text's headings sit under the page's. Default `3` |
| `LinkComponent` | Renders every link, `{ href, title, children }`; the default opens other sites in a new tab  |

Nothing in the text runs or loads:

- Raw HTML shows as typed. No tag is interpreted, so a reply that mentions `<select>` keeps it
- An image shows as a link to its source, named by its alt text. A reply can't make the browser fetch a URL, so an
  injected prompt can't leak data through an image's query string
- A link whose protocol isn't `http`, `https`, `mailto`, `irc`, `ircs` or `xmpp` keeps its text and loses its target

Headings look the same at any `headingLevel`: they carry their markdown depth as `data-depth`, and the prose rules
size them by it, for text read in a panel or a message rather than a page.
