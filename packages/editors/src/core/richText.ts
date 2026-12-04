import type { Nodes, Paragraph as MdParagraph, PhrasingContent, Root, RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown, gfmToMarkdown } from "mdast-util-gfm";
import { toMarkdown } from "mdast-util-to-markdown";
import { gfm } from "micromark-extension-gfm";

import {
  placeholderFromMarkdown,
  placeholderSyntax,
  placeholderToMarkdown,
} from "./placeholderSyntax";

export type RichTextMark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "link"; attrs: { href: string } };

export type RichTextInline =
  | { type: "text"; text: string; marks?: RichTextMark[] }
  | { type: "placeholderToken"; attrs: { name: string }; marks?: RichTextMark[] }
  | { type: "hardBreak" };

export interface RichTextParagraph {
  type: "paragraph";
  content?: RichTextInline[];
}

/** The editor's document as ProseMirror JSON: paragraphs of text, placeholders and line breaks. */
export interface RichTextDoc {
  type: "doc";
  content: RichTextParagraph[];
}

const SAFE_PROTOCOL = /^(https?|mailto|tel)$/i;

/** Whether a link may keep its target: http, https, mailto, tel, or a relative URL. */
export function isSafeHref(href: string): boolean {
  const colon = href.indexOf(":");
  const firstDelimiter = href.search(/[/?#]/);
  if (colon === -1 || (firstDelimiter !== -1 && colon > firstDelimiter)) return true;
  return SAFE_PROTOCOL.test(href.slice(0, colon));
}

const MARK_ORDER = { link: 0, bold: 1, italic: 2 } as const;

const sameMark = (a: RichTextMark, b: RichTextMark) =>
  a.type === b.type && (a.type !== "link" || (b.type === "link" && a.attrs.href === b.attrs.href));

const hasMark = (marks: readonly RichTextMark[], mark: RichTextMark) =>
  marks.some((other) => sameMark(other, mark));

const sortMarks = (marks: readonly RichTextMark[]) =>
  [...marks].sort((a, b) => MARK_ORDER[a.type] - MARK_ORDER[b.type]);

const withMark = (marks: readonly RichTextMark[], mark: RichTextMark) =>
  marks.some((other) => other.type === mark.type) ? [...marks] : sortMarks([...marks, mark]);

const marksOf = (node: RichTextInline): RichTextMark[] =>
  node.type === "hardBreak" ? [] : (node.marks ?? []);

function textNode(text: string, marks: readonly RichTextMark[]): RichTextInline {
  return marks.length > 0 ? { type: "text", text, marks: [...marks] } : { type: "text", text };
}

function inlineFrom(
  nodes: readonly PhrasingContent[] | readonly Nodes[],
  marks: readonly RichTextMark[],
  out: RichTextInline[],
) {
  for (const node of nodes) {
    switch (node.type) {
      case "text":
        out.push(textNode(node.value.replace(/[ \t]*\r?\n[ \t]*/g, " "), marks));
        break;
      case "inlineCode":
      case "html":
        out.push(textNode(node.value.replace(/\r?\n/g, " "), marks));
        break;
      case "strong":
        inlineFrom(node.children, withMark(marks, { type: "bold" }), out);
        break;
      case "emphasis":
        inlineFrom(node.children, withMark(marks, { type: "italic" }), out);
        break;
      case "link":
        inlineFrom(
          node.children,
          isSafeHref(node.url)
            ? withMark(marks, { type: "link", attrs: { href: node.url } })
            : marks,
          out,
        );
        break;
      case "delete":
      case "linkReference":
        inlineFrom(node.children, marks, out);
        break;
      case "image":
      case "imageReference":
        if (node.alt) out.push(textNode(node.alt, marks));
        break;
      case "placeholder": {
        const placeholder: RichTextInline = {
          type: "placeholderToken",
          attrs: { name: node.value },
        };
        if (marks.length > 0) placeholder.marks = [...marks];
        out.push(placeholder);
        break;
      }
      case "break":
        out.push({ type: "hardBreak" });
        break;
      default:
        if ("children" in node) inlineFrom(node.children, marks, out);
    }
  }
}

function lines(value: string): RichTextInline[] {
  return value
    .split(/\r?\n/)
    .flatMap((line, index): RichTextInline[] =>
      index === 0 ? [textNode(line, [])] : [{ type: "hardBreak" }, textNode(line, [])],
    );
}

function paragraph(content: RichTextInline[]): RichTextParagraph {
  const normalized = normalizeInline(content);
  return normalized.length > 0 ? { type: "paragraph", content: normalized } : { type: "paragraph" };
}

function blocksFrom(nodes: readonly RootContent[], out: RichTextParagraph[]) {
  for (const node of nodes) {
    switch (node.type) {
      case "paragraph":
      case "heading": {
        const content: RichTextInline[] = [];
        inlineFrom(node.children, [], content);
        out.push(paragraph(content));
        break;
      }
      case "code":
      case "html":
        out.push(paragraph(lines(node.value)));
        break;
      case "table":
        for (const row of node.children) {
          const content: RichTextInline[] = [];
          row.children.forEach((cell, index) => {
            if (index > 0) content.push(textNode(" ", []));
            inlineFrom(cell.children, [], content);
          });
          out.push(paragraph(content));
        }
        break;
      case "thematicBreak":
      case "definition":
        break;
      default:
        if ("children" in node) blocksFrom(node.children, out);
    }
  }
}

const PARSE_OPTIONS = {
  extensions: [gfm(), placeholderSyntax],
  mdastExtensions: [gfmFromMarkdown(), placeholderFromMarkdown],
};

/**
 * Reads stored text into the editor's document. Bold, italic, links with a safe target,
 * `{name}` placeholders, paragraphs and line breaks carry over; anything else keeps only its text.
 */
export function markdownToRichText(markdown: string): RichTextDoc {
  const paragraphs: RichTextParagraph[] = [];
  blocksFrom(fromMarkdown(markdown, PARSE_OPTIONS).children, paragraphs);
  const content = paragraphs.filter((p) => p.content !== undefined);
  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}

const isSpace = (text: string) => /^[ \t]+$/.test(text);

function commonMarks(a: readonly RichTextMark[], b: readonly RichTextMark[]) {
  return a.filter((mark) => hasMark(b, mark));
}

/**
 * Canonical inline content: whitespace and line breaks at the paragraph's edges and whitespace
 * around line breaks dropped, whitespace at a mark's edge moved outside it, and neighbours with the
 * same marks merged. None of it changes what a reader sees, and markdown can't tell the dropped
 * forms apart.
 */
export function normalizeInline(content: readonly RichTextInline[]): RichTextInline[] {
  const pieces: RichTextInline[] = [];
  for (const node of content) {
    if (node.type !== "text") {
      pieces.push(node.type === "hardBreak" ? { type: "hardBreak" } : node);
      continue;
    }
    const marks = sortMarks(node.marks ?? []);
    for (const part of node.text.match(/[ \t]+|[^ \t]+/g) ?? []) pieces.push(textNode(part, marks));
  }

  const solid = (index: number) => {
    const piece = pieces[index];
    return piece !== undefined && !(piece.type === "text" && isSpace(piece.text));
  };
  const out: RichTextInline[] = [];
  pieces.forEach((piece, index) => {
    if (piece.type !== "text" || !isSpace(piece.text)) {
      out.push(piece);
      return;
    }
    let before = index - 1;
    while (before >= 0 && !solid(before)) before--;
    let after = index + 1;
    while (after < pieces.length && !solid(after)) after++;
    const previous = pieces[before];
    const next = pieces[after];
    if (!previous || !next || previous.type === "hardBreak" || next.type === "hardBreak") return;
    out.push(textNode(piece.text, commonMarks(marksOf(previous), marksOf(next))));
  });

  while (out[0]?.type === "hardBreak") out.shift();
  while (out[out.length - 1]?.type === "hardBreak") out.pop();

  const merged: RichTextInline[] = [];
  for (const node of out) {
    const last = merged[merged.length - 1];
    if (
      last?.type === "text" &&
      node.type === "text" &&
      marksOf(last).length === marksOf(node).length &&
      marksOf(last).every((mark) => hasMark(marksOf(node), mark))
    ) {
      merged[merged.length - 1] = textNode(last.text + node.text, marksOf(last));
    } else {
      merged.push(node);
    }
  }
  return merged;
}

type MarkNode = Extract<PhrasingContent, { type: "strong" | "emphasis" | "link" }>;

function markNode(mark: RichTextMark): MarkNode {
  if (mark.type === "bold") return { type: "strong", children: [] };
  if (mark.type === "italic") return { type: "emphasis", children: [] };
  return { type: "link", url: mark.attrs.href, children: [] };
}

function runLength(content: readonly RichTextInline[], from: number, mark: RichTextMark) {
  let index = from;
  while (index < content.length) {
    const node = content[index];
    if (!node || !hasMark(marksOf(node), mark)) break;
    index++;
  }
  return index - from;
}

function phrasingFrom(content: readonly RichTextInline[]): PhrasingContent[] {
  const root: PhrasingContent[] = [];
  const open: { mark: RichTextMark; node: MarkNode }[] = [];
  content.forEach((node, index) => {
    const marks = marksOf(node);
    let keep = 0;
    for (const entry of open) {
      if (!hasMark(marks, entry.mark)) break;
      keep++;
    }
    open.length = keep;
    const opening = marks
      .filter((mark) => !open.some((entry) => sameMark(entry.mark, mark)))
      .sort(
        (a, b) =>
          runLength(content, index, b) - runLength(content, index, a) ||
          MARK_ORDER[a.type] - MARK_ORDER[b.type],
      );
    for (const mark of opening) {
      const created = markNode(mark);
      (open[open.length - 1]?.node.children ?? root).push(created);
      open.push({ mark, node: created });
    }
    const container = open[open.length - 1]?.node.children ?? root;
    if (node.type === "text") container.push({ type: "text", value: node.text });
    else if (node.type === "hardBreak") container.push({ type: "break" });
    else container.push({ type: "placeholder", value: node.attrs.name });
  });
  return root;
}

const WRITE_OPTIONS = {
  extensions: [gfmToMarkdown(), placeholderToMarkdown],
  emphasis: "*" as const,
  strong: "*" as const,
  resourceLink: true,
};

/** Writes the editor's document as the Markdown subset it stores. */
export function richTextToMarkdown(doc: RichTextDoc): string {
  const children: MdParagraph[] = doc.content
    .map((p) => normalizeInline(p.content ?? []))
    .filter((content) => content.length > 0)
    .map((content) => ({ type: "paragraph", children: phrasingFrom(content) }));
  const root: Root = { type: "root", children };
  return toMarkdown(root, WRITE_OPTIONS).replace(/\n+$/, "");
}
