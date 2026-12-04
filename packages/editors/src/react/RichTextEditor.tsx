import {
  IconButton,
  Menu,
  PromptPopover,
  Toolbar,
  TooltipIconButton,
  useFieldControl,
  useLatestRef,
} from "@construkt-kit/ui";
import type { ChainedCommands, Editor, JSONContent } from "@tiptap/core";
import Bold from "@tiptap/extension-bold";
import Document from "@tiptap/extension-document";
import HardBreak from "@tiptap/extension-hard-break";
import Italic from "@tiptap/extension-italic";
import Link from "@tiptap/extension-link";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { Placeholder, UndoRedo } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { BoldIcon, BracesIcon, ItalicIcon, LinkIcon, UnlinkIcon } from "lucide-react";
import {
  type CSSProperties,
  type ComponentProps,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { PROSE_ATTRIBUTE } from "../core/attributes";
import {
  type RichTextDoc,
  isSafeHref,
  markdownToRichText,
  richTextToMarkdown,
} from "../core/richText";
import { type PlaceholderLabels, PlaceholderToken } from "./placeholderToken";
import { richTextEditor } from "./recipe";

/** A placeholder the editor offers to insert, and the label its token shows. */
export interface RichTextPlaceholder {
  name: string;
  label?: string | undefined;
}

export interface RichTextEditorLabels {
  toolbar: string;
  bold: string;
  italic: string;
  link: string;
  linkTitle: string;
  linkSubmit: string;
  removeLink: string;
  insertPlaceholder: string;
}

const DEFAULT_LABELS: RichTextEditorLabels = {
  toolbar: "Formatting",
  bold: "Bold",
  italic: "Italic",
  link: "Link",
  linkTitle: "Link to",
  linkSubmit: "Apply",
  removeLink: "Remove link",
  insertPlaceholder: "Insert placeholder",
};

export interface RichTextEditorProps extends Pick<ComponentProps<"div">, "className" | "style"> {
  /** The text as the stored Markdown subset, controlled. */
  value?: string | undefined;
  /** The starting text when uncontrolled. */
  defaultValue?: string | undefined;
  /** Called with the Markdown on every change the user makes; not for changes to `value`. */
  onValueChange?: ((markdown: string) => void) | undefined;
  /** Placeholders the toolbar offers to insert, and the labels their tokens show. */
  placeholders?: readonly RichTextPlaceholder[] | undefined;
  /** Hint shown while the editor is empty. */
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  invalid?: boolean | undefined;
  required?: boolean | undefined;
  /** Rows shown when empty; the editor grows from there. Default 3. */
  minRows?: number | undefined;
  /** Rows the editor grows to before it scrolls. Default 12. */
  maxRows?: number | undefined;
  /** The id of the editable element, which an enclosing `Field`'s label names. */
  id?: string | undefined;
  "aria-label"?: string | undefined;
  "aria-labelledby"?: string | undefined;
  "aria-describedby"?: string | undefined;
  labels?: Partial<RichTextEditorLabels> | undefined;
}

const joinIds = (...ids: (string | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

function createLabels(): PlaceholderLabels & { set: (labels: Map<string, string>) => void } {
  let byName = new Map<string, string>();
  const listeners = new Set<() => void>();
  return {
    labelFor: (name) => byName.get(name) ?? `{${name}}`,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set: (next) => {
      byName = next;
      for (const listener of listeners) listener();
    },
  };
}

function createHint(initial: string | undefined) {
  let text = initial ?? "";
  return {
    get: () => text,
    set: (next: string | undefined) => {
      text = next ?? "";
    },
  };
}

/**
 * Formatted text on Tiptap, read and written as a Markdown subset: bold, italic, links and
 * `{name}` placeholders, in paragraphs and lines. Placeholders are tokens nobody can edit inside,
 * so translating text can't break them. Inside a `Field` it takes the field's label, messages and
 * states.
 */
export function RichTextEditor({
  value,
  defaultValue = "",
  onValueChange,
  placeholders,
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
  labels: labelOverrides,
  className,
  style,
}: RichTextEditorProps) {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const classes = richTextEditor();
  const editorRef = useRef<Editor | null>(null);
  const field = useFieldControl({
    id,
    disabled,
    readOnly,
    invalid,
    required,
    focus: () => editorRef.current?.commands.focus(),
  });
  const latest = useLatestRef({ onValueChange });
  const lastMarkdownRef = useRef(value ?? defaultValue);
  const [initialContent] = useState(() => markdownToRichText(value ?? defaultValue) as JSONContent);
  const [tokenLabels] = useState(createLabels);
  const [hint] = useState(() => createHint(placeholder));
  const [extensions] = useState(() => [
    Document,
    Paragraph,
    Text,
    Bold,
    Italic,
    HardBreak,
    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      defaultProtocol: "https",
      HTMLAttributes: { target: null, rel: null, class: null },
      isAllowedUri: (url, context) => isSafeHref(url) && context.defaultValidate(url),
    }),
    PlaceholderToken.configure({ labels: tokenLabels, className: classes.token }),
    UndoRedo,
    Placeholder.configure({ placeholder: hint.get }),
  ]);

  const editable = !field.disabled && !field.readOnly;
  const attributes: Record<string, string> = Object.fromEntries(
    Object.entries({
      id: field.id,
      class: classes.content,
      role: "textbox",
      tabindex: field.disabled ? undefined : "0",
      "aria-multiline": "true",
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy ?? (ariaLabel ? undefined : field.labelId),
      "aria-describedby": joinIds(ariaDescribedBy, field.describedBy),
      "aria-placeholder": placeholder,
      "aria-invalid": field.invalid ? "true" : undefined,
      "aria-required": field.required ? "true" : undefined,
      "aria-readonly": field.readOnly ? "true" : undefined,
      "aria-disabled": field.disabled ? "true" : undefined,
      [PROSE_ATTRIBUTE]: "",
    }).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
  const attributeKey = JSON.stringify(attributes);
  const editorProps = useMemo(
    () => ({ attributes: JSON.parse(attributeKey) as Record<string, string> }),
    [attributeKey],
  );

  const editor = useEditor({
    extensions,
    content: initialContent,
    editable,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps,
    onUpdate: ({ editor: updated }) => {
      const markdown = richTextToMarkdown(updated.getJSON() as RichTextDoc);
      if (markdown === lastMarkdownRef.current) return;
      lastMarkdownRef.current = markdown;
      latest.current.onValueChange?.(markdown);
    },
  });
  useLayoutEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    tokenLabels.set(
      new Map((placeholders ?? []).flatMap((p) => (p.label ? [[p.name, p.label] as const] : []))),
    );
  }, [placeholders, tokenLabels]);

  useEffect(() => hint.set(placeholder), [hint, placeholder]);

  useEffect(() => {
    if (editor && editor.isEditable !== editable) editor.setEditable(editable, false);
  }, [editor, editable]);

  useEffect(() => {
    if (!editor || value === undefined || value === lastMarkdownRef.current) return;
    lastMarkdownRef.current = value;
    editor.commands.setContent(markdownToRichText(value), { emitUpdate: false });
  }, [editor, value]);

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current
        ? {
            bold: current.isActive("bold"),
            italic: current.isActive("italic"),
            link: current.isActive("link"),
            href: String(current.getAttributes("link")["href"] ?? ""),
          }
        : null,
  });

  const run = (command: (chain: ChainedCommands) => ChainedCommands) => {
    if (editor) command(editor.chain().focus()).run();
  };

  const applyLink = (href: string) => {
    if (!editor || !isSafeHref(href)) return;
    if (editor.state.selection.empty && !editor.isActive("link")) {
      run((chain) =>
        chain.insertContent({
          type: "text",
          text: href,
          marks: [{ type: "link", attrs: { href } }],
        }),
      );
    } else {
      run((chain) => chain.extendMarkRange("link").setLink({ href }));
    }
  };

  const rows = {
    ...(minRows === undefined ? {} : { "--rich-text-editor-min-rows": minRows }),
    ...(maxRows === undefined ? {} : { "--rich-text-editor-max-rows": maxRows }),
  } as CSSProperties;
  const toolbarDisabled = !editable;

  return (
    <div
      className={className ? `${classes.root} ${className}` : classes.root}
      style={{ ...rows, ...style }}
      data-invalid={field.invalid ? "" : undefined}
      data-disabled={field.disabled ? "" : undefined}
      data-readonly={field.readOnly ? "" : undefined}
    >
      {!field.readOnly && (
        <Toolbar.Root
          aria-label={labels.toolbar}
          className={classes.toolbar}
        >
          <TooltipIconButton
            size="xs"
            variant="plain"
            label={labels.bold}
            aria-pressed={state?.bold ?? false}
            disabled={toolbarDisabled}
            icon={<BoldIcon />}
            onClick={() => run((chain) => chain.toggleBold())}
          />
          <TooltipIconButton
            size="xs"
            variant="plain"
            label={labels.italic}
            aria-pressed={state?.italic ?? false}
            disabled={toolbarDisabled}
            icon={<ItalicIcon />}
            onClick={() => run((chain) => chain.toggleItalic())}
          />
          <PromptPopover
            tooltip={labels.link}
            title={labels.linkTitle}
            defaultValue={state?.href ?? ""}
            placeholder="https://"
            submitLabel={labels.linkSubmit}
            onSubmit={applyLink}
          >
            <IconButton
              size="xs"
              variant="plain"
              aria-label={labels.link}
              aria-pressed={state?.link ?? false}
              disabled={toolbarDisabled}
              icon={<LinkIcon />}
            />
          </PromptPopover>
          {state?.link && (
            <TooltipIconButton
              size="xs"
              variant="plain"
              label={labels.removeLink}
              disabled={toolbarDisabled}
              icon={<UnlinkIcon />}
              onClick={() => run((chain) => chain.extendMarkRange("link").unsetLink())}
            />
          )}
          {placeholders && placeholders.length > 0 && (
            <>
              <Toolbar.Separator />
              <Menu.Root
                onSelect={(name) =>
                  run((chain) => chain.insertContent({ type: "placeholderToken", attrs: { name } }))
                }
              >
                <Menu.Trigger
                  tooltip={labels.insertPlaceholder}
                  disabled={toolbarDisabled}
                  render={
                    <IconButton
                      size="xs"
                      variant="plain"
                      aria-label={labels.insertPlaceholder}
                      icon={<BracesIcon />}
                    />
                  }
                />
                <Menu.Content>
                  {placeholders.map((p) => (
                    <Menu.Item
                      key={p.name}
                      value={p.name}
                    >
                      {p.label ?? `{${p.name}}`}
                    </Menu.Item>
                  ))}
                </Menu.Content>
              </Menu.Root>
            </>
          )}
        </Toolbar.Root>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
