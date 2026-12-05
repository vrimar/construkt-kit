import { HighlightStyle, syntaxHighlighting, syntaxTree } from "@codemirror/language";
import { EditorState, type Extension, StateField, type Text } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import { highlightTree, tagHighlighter, tags as t } from "@lezer/highlight";

const v = (name: string) => `var(--code-editor-${name})`;

/** Colours and spacing from the `codeEditor` recipe's variables, so tokens and dark mode reach them. */
export const editorTheme: Extension = EditorView.theme({
  "&": { color: v("fg"), backgroundColor: "transparent", fontSize: "inherit" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "inherit", lineHeight: "inherit" },
  ".cm-content": { padding: `${v("py")} 0`, caretColor: v("caret") },
  ".cm-line": { padding: `0 ${v("px")}` },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: v("caret") },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
    { backgroundColor: v("selection") },
  ".cm-placeholder": { color: v("placeholder") },
  "&.cm-focused .cm-matchingBracket": { backgroundColor: v("match"), outline: "none" },
  "&.cm-focused .cm-nonmatchingBracket": { color: v("error"), backgroundColor: "transparent" },
  ".cm-atomic-token": {
    backgroundColor: v("token-bg"),
    color: v("token-fg"),
    borderRadius: v("token-radius"),
    paddingInline: "0.125em",
  },
  ".cm-line-break": { color: v("muted") },
  ".cm-tooltip": {
    backgroundColor: v("popup-bg"),
    color: v("fg"),
    border: `1px solid ${v("popup-border")}`,
    borderRadius: v("popup-radius"),
    boxShadow: v("popup-shadow"),
    overflow: "hidden",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul": {
    fontFamily: "inherit",
    maxHeight: "min(16rem, 40vh)",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li": {
    display: "flex",
    alignItems: "center",
    minHeight: v("option-h"),
    padding: `0 ${v("px")}`,
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": {
    backgroundColor: v("option-active-bg"),
    color: v("fg"),
  },
  ".cm-completionDetail": { color: v("muted"), fontStyle: "normal", marginInlineStart: "auto" },
  ".cm-completionMatchedText": { textDecoration: "none", fontWeight: "600" },
  ".cm-tooltip-lint": { padding: "0" },
  ".cm-diagnostic": { padding: `0.25rem ${v("px")}`, borderLeftWidth: "3px" },
  ".cm-diagnostic-error": { borderLeftColor: v("error") },
  ".cm-diagnostic-warning": { borderLeftColor: v("warning") },
  ".cm-diagnostic-info, .cm-diagnostic-hint": { borderLeftColor: v("info") },
  ".cm-lintRange": {
    backgroundImage: "none",
    textDecorationLine: "underline",
    textDecorationStyle: "wavy",
    textDecorationSkipInk: "none",
    textUnderlineOffset: "0.2em",
  },
  ".cm-lintRange-error": { textDecorationColor: v("error") },
  ".cm-lintRange-warning": { textDecorationColor: v("warning") },
  ".cm-lintRange-info, .cm-lintRange-hint": { textDecorationColor: v("info") },
  ".cm-panels": { backgroundColor: v("popup-bg"), color: v("fg") },
  ".cm-panels.cm-panels-bottom": { borderTop: `1px solid ${v("popup-border")}` },
  ".cm-panel.cm-panel-lint ul [aria-selected]": { backgroundColor: v("option-active-bg") },
});

export const editorHighlighting: Extension = syntaxHighlighting(
  HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.modifier], color: v("keyword") },
    { tag: [t.string, t.special(t.string), t.regexp, t.character], color: v("string") },
    { tag: [t.number, t.bool, t.null, t.atom, t.unit], color: v("number") },
    { tag: t.comment, color: v("comment"), fontStyle: "italic" },
    {
      tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName],
      color: v("function"),
    },
    { tag: [t.typeName, t.className, t.namespace], color: v("type") },
    { tag: [t.propertyName, t.attributeName, t.labelName], color: v("property") },
    { tag: [t.special(t.variableName), t.self], color: v("special") },
    { tag: [t.operator, t.punctuation, t.bracket, t.separator], color: v("punctuation") },
    { tag: t.invalid, color: v("error") },
    { tag: t.strong, fontWeight: "bold" },
    { tag: t.emphasis, fontStyle: "italic" },
    { tag: t.link, textDecoration: "underline" },
    { tag: t.heading, fontWeight: "bold" },
  ]),
);

/** Stored text the editor shows as a label and edits as one unit. */
export interface AtomicTokenRule {
  /** Matches the stored tokens, such as `/@[0-9a-f-]{36}/`. */
  pattern: RegExp;
  /**
   * The text shown in place of a match, such as `@age` for `@<uuid>`. `null` or `undefined`
   * shows the match as stored and edits it as text, as for a reference that no longer resolves.
   */
  label: (match: string) => string | null | undefined;
}

class TokenWidget extends WidgetType {
  constructor(
    readonly label: string,
    readonly token: string,
  ) {
    super();
  }

  override eq(other: TokenWidget) {
    return other.label === this.label && other.token === this.token;
  }

  toDOM() {
    const element = document.createElement("span");
    element.className = "cm-atomic-token";
    element.textContent = this.label;
    return element;
  }
}

const stringLiterals = tagHighlighter([{ tag: t.string, class: "string" }]);

function inStringLiteral(state: EditorState, from: number, to: number) {
  let inside = false;
  highlightTree(
    syntaxTree(state),
    stringLiterals,
    () => {
      inside = true;
    },
    from,
    to,
  );
  return inside;
}

function atomicTokenRule({ pattern, label }: AtomicTokenRule): Extension {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const decorator = new MatchDecorator({
    regexp: new RegExp(pattern.source, flags),
    decorate(add, from, to, match, view) {
      if (inStringLiteral(view.state, from, to)) return;
      const text = label(match[0]);
      if (text != null)
        add(from, to, Decoration.replace({ widget: new TokenWidget(text, match[0]) }));
    },
  });
  const plugin = ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = decorator.createDeco(view);
      }
      update(update: ViewUpdate) {
        // A parse can make text a string literal outside the lines a change touched.
        this.decorations =
          syntaxTree(update.state) === syntaxTree(update.startState)
            ? decorator.updateDeco(update, this.decorations)
            : decorator.createDeco(update.view);
      }
    },
    {
      decorations: (instance) => instance.decorations,
      provide: (self) =>
        EditorView.atomicRanges.of((view) => view.plugin(self)?.decorations ?? Decoration.none),
    },
  );
  return plugin;
}

/**
 * Shows each rule's matches as their labels, moved over and deleted as one unit, except inside
 * what the language highlights as a string.
 */
export function atomicTokens(rules: readonly AtomicTokenRule[]): Extension {
  return rules.map(atomicTokenRule);
}

const insertedBreaksAsSpaces = EditorState.transactionFilter.of((tr) => {
  const spaces: { from: number; to: number; insert: string }[] = [];
  tr.changes.iterChanges((_fromA, _toA, fromB, _toB, inserted) => {
    for (let line = 1; line < inserted.lines; line++) {
      const at = fromB + inserted.line(line).to;
      spaces.push({ from: at, to: at + 1, insert: " " });
    }
  });
  return spaces.length === 0 ? tr : [tr, { changes: spaces, sequential: true }];
});

class LineBreakWidget extends WidgetType {
  override eq() {
    return true;
  }

  toDOM() {
    const element = document.createElement("span");
    element.className = "cm-line-break";
    element.textContent = "↵";
    return element;
  }
}

const lineBreak = Decoration.replace({ widget: new LineBreakWidget() });

function lineBreakDecorations(doc: Text): DecorationSet {
  const ranges = [];
  for (let line = 1; line < doc.lines; line++) {
    const end = doc.line(line).to;
    ranges.push(lineBreak.range(end, end + 1));
  }
  return Decoration.set(ranges);
}

const lineBreaks = StateField.define<DecorationSet>({
  create: (state) => lineBreakDecorations(state.doc),
  update: (decorations, tr) => (tr.docChanged ? lineBreakDecorations(tr.newDoc) : decorations),
  // Only decorations provided directly, not by a view plugin, may replace a line break.
  provide: (field) => [
    EditorView.decorations.from(field),
    EditorView.atomicRanges.of((view) => view.state.field(field)),
  ],
});

/**
 * Keeps the editor on one line: inserted line breaks become spaces, and one already in the text
 * shows as ↵, moved over and deleted as one unit.
 */
export const singleLine: Extension = [insertedBreaksAsSpaces, lineBreaks];
