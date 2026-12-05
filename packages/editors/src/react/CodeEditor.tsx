import {
  type CompletionSource,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
} from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import {
  type Language,
  type LanguageSupport,
  type StreamParser,
  StreamLanguage,
  bracketMatching,
  indentOnInput,
} from "@codemirror/language";
import { type Diagnostic, linter, lintKeymap, setDiagnostics } from "@codemirror/lint";
import { Annotation, Compartment, EditorState, type Extension, Prec } from "@codemirror/state";
import {
  type Command,
  EditorView,
  drawSelection,
  keymap,
  placeholder as placeholderText,
} from "@codemirror/view";
import { useFieldControl, useLatestRef } from "@construkt-kit/ui";
import {
  type CSSProperties,
  type ComponentProps,
  type Ref,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  type AtomicTokenRule,
  atomicTokens,
  editorHighlighting,
  editorTheme,
  singleLine as singleLineFilter,
} from "../core/codemirror";
import { COMPLETION_ACCEPT_DELAY } from "./completionDelay";
import { codeEditor } from "./recipe";

export type CodeEditorLanguage = Language | LanguageSupport | StreamParser<unknown>;

export type CodeEditorDiagnostic = Diagnostic;

/** Checks the text, returning problems to underline; may be async. */
export type CodeEditorLinter = (
  text: string,
) => readonly CodeEditorDiagnostic[] | Promise<readonly CodeEditorDiagnostic[]>;

export interface CodeEditorProps extends Pick<
  ComponentProps<"div">,
  "className" | "style" | "onFocus" | "onBlur"
> {
  /** The text, controlled. */
  value?: string | undefined;
  /** The starting text when uncontrolled. */
  defaultValue?: string | undefined;
  /** Called on every change the user makes; not for changes to `value`. */
  onValueChange?: ((value: string) => void) | undefined;
  /**
   * One line, like an input: Enter and Mod-Enter call `onSubmit`, Tab moves on, and pasted line
   * breaks become spaces, while one already in the text shows as ↵. Otherwise Tab indents, and
   * Escape then Tab leaves the editor.
   */
  singleLine?: boolean | undefined;
  /** Called with the text when Enter is pressed in a `singleLine` editor and no completion is open. */
  onSubmit?: ((value: string) => void) | undefined;
  /** A Lezer-based language or a stream parser; it highlights, and may complete and indent. */
  language?: CodeEditorLanguage | undefined;
  /** Completion sources, in place of any the language brings. Compared by identity. */
  completions?: readonly CompletionSource[] | undefined;
  /** Checks the text after each pause in typing. Compared by identity. */
  lint?: CodeEditorLinter | undefined;
  /**
   * Problems to underline, controlled, such as a checker's results for `value`. Positions are
   * offsets into the text. Use this or `lint`, not both.
   */
  diagnostics?: readonly CodeEditorDiagnostic[] | undefined;
  /**
   * Stored text shown as a label and edited as one unit, such as `@<uuid>` shown as `@age`; inside
   * what the `language` highlights as a string it stays text. Compared by identity.
   */
  atomicTokens?: readonly AtomicTokenRule[] | undefined;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  invalid?: boolean | undefined;
  required?: boolean | undefined;
  /** Rows shown when empty; the editor grows from there. Not for `singleLine`. Default 3. */
  minRows?: number | undefined;
  /** Rows the editor grows to before it scrolls. Not for `singleLine`. Default 12. */
  maxRows?: number | undefined;
  /** The id of the editable element, which an enclosing `Field`'s label names. */
  id?: string | undefined;
  "aria-label"?: string | undefined;
  "aria-labelledby"?: string | undefined;
  "aria-describedby"?: string | undefined;
  /** Further CodeMirror extensions, such as line numbers. Compared by identity. */
  extensions?: readonly Extension[] | undefined;
  /** Receives the CodeMirror view, to focus it or insert text at the cursor. */
  viewRef?: Ref<EditorView | null> | undefined;
}

const external = Annotation.define<boolean>();

const KEYS = [
  "mode",
  "language",
  "completions",
  "lint",
  "tokens",
  "editable",
  "placeholder",
  "attributes",
  "extensions",
] as const;
type Key = (typeof KEYS)[number];

function isStreamParser(language: CodeEditorLanguage): language is StreamParser<unknown> {
  return "token" in language && typeof language.token === "function";
}

const joinIds = (...ids: (string | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

function setRef<T>(ref: Ref<T> | undefined, value: T) {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

function replaceChanged(view: EditorView, next: string) {
  const current = view.state.doc.toString();
  if (current === next) return;
  let start = 0;
  const shorter = Math.min(current.length, next.length);
  while (start < shorter && current[start] === next[start]) start++;
  let end = 0;
  while (
    end < shorter - start &&
    current[current.length - 1 - end] === next[next.length - 1 - end]
  ) {
    end++;
  }
  view.dispatch({
    changes: {
      from: start,
      to: current.length - end,
      insert: next.slice(start, next.length - end),
    },
    annotations: external.of(true),
    // Shows the parent's text as is: a filter, such as singleLine's, would rewrite it.
    filter: false,
  });
}

/**
 * A code editor on CodeMirror 6, styled like the kit's inputs and themed from its tokens. It brings
 * no grammar of its own: pass a `language`, `completions`, `lint` and `atomicTokens`. Inside a
 * `Field` it takes the field's label, messages and states.
 */
export function CodeEditor({
  value,
  defaultValue = "",
  onValueChange,
  singleLine = false,
  onSubmit,
  language,
  completions,
  lint,
  diagnostics,
  atomicTokens: tokenRules,
  placeholder,
  disabled,
  readOnly,
  invalid,
  required,
  minRows,
  maxRows,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  extensions,
  viewRef,
  className,
  style,
  onFocus,
  onBlur,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<EditorView | null>(null);
  const field = useFieldControl({
    id,
    disabled,
    readOnly,
    invalid,
    required,
    focus: () => editorRef.current?.focus(),
  });
  const latest = useLatestRef({ onValueChange, onSubmit });
  const [compartments] = useState(
    () =>
      Object.fromEntries(KEYS.map((key) => [key, new Compartment()])) as Record<Key, Compartment>,
  );

  const submit: Command = (view) => {
    latest.current.onSubmit?.(view.state.doc.toString());
    return true;
  };

  const attributes: Record<string, string> = Object.fromEntries(
    Object.entries({
      id: field.id,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy ?? (ariaLabel ? undefined : field.labelId),
      "aria-describedby": joinIds(ariaDescribedBy, field.describedBy),
      "aria-invalid": field.invalid ? "true" : undefined,
      "aria-required": field.required ? "true" : undefined,
      "aria-readonly": field.readOnly ? "true" : undefined,
      "aria-disabled": field.disabled ? "true" : undefined,
      "aria-multiline": singleLine ? "false" : "true",
      tabindex: field.disabled ? undefined : "0",
    }).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
  const attributeKey = JSON.stringify(attributes);

  const inputs: Record<Key, readonly unknown[]> = {
    mode: [singleLine],
    language: [language],
    completions: [completions],
    lint: [lint],
    tokens: [tokenRules],
    editable: [field.disabled, field.readOnly],
    placeholder: [placeholder],
    attributes: [attributeKey],
    extensions: [extensions],
  };

  const build: Record<Key, () => Extension> = {
    mode: () =>
      singleLine
        ? [
            singleLineFilter,
            Prec.high(
              keymap.of([
                { key: "Enter", run: submit },
                { key: "Mod-Enter", run: submit },
              ]),
            ),
          ]
        : [EditorView.lineWrapping, indentOnInput(), keymap.of([indentWithTab])],
    language: () =>
      language ? (isStreamParser(language) ? StreamLanguage.define(language) : language) : [],
    completions: () =>
      autocompletion({
        override: completions ? [...completions] : null,
        interactionDelay: COMPLETION_ACCEPT_DELAY,
      }),
    lint: () =>
      lint
        ? linter(async (view) => [...(await lint(view.state.doc.toString()))], { delay: 300 })
        : [],
    tokens: () => (tokenRules ? atomicTokens(tokenRules) : []),
    editable: () => [
      EditorView.editable.of(!field.disabled),
      EditorState.readOnly.of(field.disabled || field.readOnly),
    ],
    placeholder: () => (placeholder ? placeholderText(placeholder) : []),
    attributes: () => EditorView.contentAttributes.of(attributes),
    extensions: () => (extensions ? [...extensions] : []),
  };

  const latestDiagnostics = useLatestRef(diagnostics);
  const shownDiagnosticsRef = useRef(diagnostics);
  const builtRef = useLatestRef(build);
  const appliedRef = useRef<Record<Key, readonly unknown[]> | null>(null);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const configure = builtRef.current;
    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: value ?? defaultValue,
        extensions: [
          history(),
          drawSelection(),
          bracketMatching(),
          closeBrackets(),
          editorTheme,
          editorHighlighting,
          keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...lintKeymap]),
          EditorView.updateListener.of((update) => {
            if (
              update.docChanged &&
              !update.transactions.some((transaction) => transaction.annotation(external))
            ) {
              latest.current.onValueChange?.(update.state.doc.toString());
            }
          }),
          KEYS.map((key) => compartments[key].of(configure[key]())),
        ],
      }),
    });
    const shown = latestDiagnostics.current;
    shownDiagnosticsRef.current = shown;
    if (shown) view.dispatch(setDiagnostics(view.state, [...shown]));
    editorRef.current = view;
    appliedRef.current = null;
    setRef(viewRef, view);
    return () => {
      setRef(viewRef, null);
      editorRef.current = null;
      view.destroy();
    };
    // Created once: later props reach the view through its compartments.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = editorRef.current;
    if (!view) return;
    const applied = appliedRef.current;
    appliedRef.current = inputs;
    if (!applied) return;
    const effects = KEYS.filter((key) =>
      inputs[key].some((input, index) => !Object.is(input, applied[key][index])),
    ).map((key) => compartments[key].reconfigure(builtRef.current[key]()));
    if (effects.length > 0) view.dispatch({ effects });
  });

  useEffect(() => {
    const view = editorRef.current;
    if (view && value !== undefined) replaceChanged(view, value);
  }, [value]);

  useEffect(() => {
    const view = editorRef.current;
    if (!view || shownDiagnosticsRef.current === diagnostics) return;
    shownDiagnosticsRef.current = diagnostics;
    view.dispatch(setDiagnostics(view.state, diagnostics ? [...diagnostics] : []));
  }, [diagnostics]);

  const rows = {
    ...(minRows === undefined ? {} : { "--code-editor-min-rows": minRows }),
    ...(maxRows === undefined ? {} : { "--code-editor-max-rows": maxRows }),
  } as CSSProperties;

  return (
    <div
      ref={hostRef}
      className={
        className ? `${codeEditor({ singleLine })} ${className}` : codeEditor({ singleLine })
      }
      style={{ ...rows, ...style }}
      data-invalid={field.invalid ? "" : undefined}
      data-disabled={field.disabled ? "" : undefined}
      data-readonly={field.readOnly ? "" : undefined}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  );
}
