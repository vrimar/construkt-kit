# @construkt-kit/editors

Text components for Construkt Kit apps that need more than an input: `CodeEditor` on CodeMirror 6, `RichTextEditor` on
Tiptap 3, and `Markdown`, a safe renderer for text people or agents wrote. They live outside `@construkt-kit/ui` so its consumers don't install the
parsers and editors these depend on. An app's bundle carries only the components it imports: `CodeEditor` brings no
Tiptap or Markdown parser, and `Markdown` no CodeMirror or Tiptap.

## Setup

```sh
pnpm add @construkt-kit/editors
```

```ts
// panda.config.ts
import { editorsPreset } from "@construkt-kit/editors/preset";

export default defineConfig({ designSystem: "@construkt-kit/ui", presets: [editorsPreset] });
```

The preset carries the prose rules for `[data-editors-prose]`, built on the preset's `proseStyles()`, and the
`codeEditor` and `richTextEditor` recipes. An app that sets its own `staticCss` must list both in it.

`@codemirror/state`, `view`, `language`, `autocomplete`, `lint` and `@lezer/highlight` are peer dependencies: a
language or completion source the app builds must share their one copy with the editor, since CodeMirror tells its
extensions apart by identity.

## CodeEditor

```tsx
import { CodeEditor } from "@construkt-kit/editors";

const completions = [variableCompletions];
const references = [{ pattern: /@[0-9a-f-]{36}/, label: (ref: string) => `@${nameOf(ref)}` }];

<Field
  label="Show if"
  invalid={problems.length > 0}
  errorText={problems[0]?.message}
>
  <CodeEditor
    singleLine
    value={condition}
    onValueChange={setCondition}
    language={expressionLanguage}
    completions={completions}
    diagnostics={problems}
    atomicTokens={references}
  />
</Field>;
```

The editor brings no grammar: the app supplies what its language needs.

| Prop                                                         | Does                                                                                            |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `value`, `defaultValue`, `onValueChange`                     | Controlled or uncontrolled text; `onValueChange` reports the user's edits, not `value`'s        |
| `singleLine`, `onSubmit`                                     | One line, like an input: Enter calls `onSubmit`, Tab moves on, pasted line breaks become spaces |
| `language`                                                   | A Lezer `Language` or `LanguageSupport`, or a `StreamParser`                                    |
| `completions`                                                | `CompletionSource`s, in place of the language's own                                             |
| `lint`, `diagnostics`                                        | A checker run after each pause in typing, or its results passed in; offsets into the text       |
| `atomicTokens`                                               | `{ pattern, label }` rules: each match shows as its label and edits as one unit                 |
| `minRows`, `maxRows`                                         | Height when empty and before it scrolls, multi-line only. Default 3 and 12                      |
| `placeholder`, `disabled`, `readOnly`, `invalid`, `required` | As on an input; inside a `Field` its own win                                                    |
| `extensions`                                                 | Further CodeMirror extensions, such as line numbers                                             |
| `viewRef`                                                    | The `EditorView`, to focus it or insert text at the cursor                                      |

`language`, `completions`, `lint`, `atomicTokens` and `extensions` are compared by identity: define them outside the
component or memoise them, or the editor reconfigures on every render.

- **Keyboard.** In a multi-line editor Tab indents and Shift+Tab outdents. Escape then Tab, within two seconds,
  leaves the editor, as does Ctrl+M (Shift+Alt+M on macOS), which turns Tab capture off until pressed again. A
  `singleLine` editor never takes Tab. Inside a `Dialog`, Escape also closes the dialog
- **Atomic tokens.** Store references by id and show them by name: an arrow key steps over a token and Backspace
  deletes it whole. A match whose `label` returns `null` shows as stored and edits as text, such as a deleted
  variable's id, as does a match inside what the `language` highlights as a string. Copying copies what is stored
- **Line breaks.** A `singleLine` editor keeps a line break already in its text, such as one in a `value` set from
  outside, and shows it as ↵, which an arrow key steps over and Backspace deletes whole
- **Field.** Inside a `Field` the editor takes its label, helper and error text and states; pressing the label
  focuses it
- **Theme.** CodeMirror's styles sit outside Panda's cascade layers, so the recipe sets `--code-editor-*` variables
  from the kit's tokens and the editor's theme reads them. Highlighting, selection, completions and diagnostics
  follow dark mode and `colorPalette`

## RichTextEditor

```tsx
import { RichTextEditor } from "@construkt-kit/editors";

const placeholders = [{ name: "first_name", label: "First name" }];

<Field label="Question text">
  <RichTextEditor
    value={text}
    onValueChange={setText}
    placeholders={placeholders}
  />
</Field>;
```

| Prop                                          | Does                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------ |
| `value`, `defaultValue`, `onValueChange`      | The text as the stored Markdown subset, controlled or not; edits report the new text |
| `placeholders`                                | `{ name, label? }`: what the toolbar's menu inserts, and the label each token shows  |
| `placeholder`                                 | Hint while empty                                                                     |
| `disabled`, `readOnly`, `invalid`, `required` | As on an input; `readOnly` hides the toolbar. Inside a `Field` its own win           |
| `minRows`, `maxRows`                          | Height when empty and before it scrolls. Default 3 and 12                            |
| `labels`                                      | The toolbar's text, for other languages                                              |

### The stored format

The editor reads and writes a subset of CommonMark, and holds nothing else:

- `**bold**`, `*italic*` and `[links](https://example.com)` whose target is `http`, `https`, `mailto`, `tel` or
  relative
- `{name}` placeholders, where a name is a letter, digit or `_`, then letters, digits, `_`, `.` or `-`. `\{name}` is
  literal text
- Paragraphs, split by a blank line, and line breaks, written as `\` at the end of a line

Reading keeps only the text of anything else: headings, lists, quotes, code, tables, strikethrough, raw HTML, and the
alt text of images. A link with an unsafe target keeps its text. Writing escapes whatever would read as other syntax
(`\*`, `\#`, `https\://` so GitHub's autolinks don't apply) and, where CommonMark's emphasis rules leave no other
way, writes a neighbouring character as a reference such as `&#x61;`. Empty paragraphs and whitespace at a paragraph's or a
line's edges don't survive, and whitespace at a mark's edge moves outside it. Whatever it writes reads back as the same
document.

The `Markdown` component renders this text the same way, with placeholders as typed: substitute their values first.

### Editing

- **Placeholders** are tokens: the caret steps over one, Backspace deletes it whole, and nobody can type inside it, so
  translating the text can't break it. Typing or pasting `{name}` makes one, and the toolbar's menu inserts the ones
  `placeholders` lists. A token shows its label, or `{name}` without one
- **Keyboard.** Mod+B and Mod+I toggle bold and italic, Mod+Z and Shift+Mod+Z undo and redo, Enter starts a paragraph
  and Shift+Enter a line. The toolbar is one Tab stop whose arrow keys move between its buttons, and Tab leaves the
  text
- **Links.** The Link button asks for the target and links the selection, or inserts the target as a link where
  nothing is selected. A typed or pasted URL becomes a link
- **Field.** Inside a `Field` the editor takes its label, helper and error text and states; pressing the label
  focuses it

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
