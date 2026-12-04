import { describe, expect, test } from "vitest";

import {
  type RichTextDoc,
  type RichTextInline,
  type RichTextMark,
  markdownToRichText,
  normalizeInline,
  richTextToMarkdown,
} from "./richText";

const text = (value: string, ...marks: RichTextMark[]): RichTextInline =>
  marks.length > 0 ? { type: "text", text: value, marks } : { type: "text", text: value };
const bold: RichTextMark = { type: "bold" };
const italic: RichTextMark = { type: "italic" };
const link = (href: string): RichTextMark => ({ type: "link", attrs: { href } });
const placeholder = (name: string, ...marks: RichTextMark[]): RichTextInline =>
  marks.length > 0
    ? { type: "placeholderToken", attrs: { name }, marks }
    : { type: "placeholderToken", attrs: { name } };
const doc = (...paragraphs: RichTextInline[][]): RichTextDoc => ({
  type: "doc",
  content: paragraphs.map((content) => ({ type: "paragraph", content })),
});

const canonical = (value: RichTextDoc): RichTextDoc => {
  const content = value.content
    .map((p) => normalizeInline(p.content ?? []))
    .filter((inline) => inline.length > 0)
    .map((inline) => ({ type: "paragraph" as const, content: inline }));
  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
};

describe("the stored Markdown subset", () => {
  test("reads and writes bold, italic, links, placeholders, paragraphs and line breaks", () => {
    const markdown =
      "Hello **{first_name}**, rate *how likely* you are to visit [our site](https://example.com).\n\nSee you\\\nsoon.";

    expect(markdownToRichText(markdown)).toEqual(
      doc(
        [
          text("Hello "),
          placeholder("first_name", bold),
          text(", rate "),
          text("how likely", italic),
          text(" you are to visit "),
          text("our site", link("https://example.com")),
          text("."),
        ],
        [text("See you"), { type: "hardBreak" }, text("soon.")],
      ),
    );
    expect(richTextToMarkdown(markdownToRichText(markdown))).toBe(markdown);
  });

  test("keeps a brace that only looks like a placeholder literal both ways", () => {
    const literal = doc([text("Type {name} to greet them")]);

    expect(richTextToMarkdown(literal)).toBe("Type \\{name} to greet them");
    expect(markdownToRichText("Type \\{name} to greet them")).toEqual(literal);
  });

  test("keeps only the text of anything outside the subset", () => {
    expect(
      markdownToRichText(
        "# Title\n\n- one\n- `two`\n\n> ~~quoted~~ <b>html</b>\n\n![chart](x.png)\n\n---\n\n| a | b |\n| - | - |\n| 1 | 2 |",
      ),
    ).toEqual(
      doc(
        [text("Title")],
        [text("one")],
        [text("two")],
        [text("quoted <b>html</b>")],
        [text("chart")],
        [text("a b")],
        [text("1 2")],
      ),
    );
  });

  test("drops a link's target unless its protocol is safe", () => {
    expect(markdownToRichText("[run](javascript:alert(1)) [mail](mailto:a@example.com)")).toEqual(
      doc([text("run "), text("mail", link("mailto:a@example.com"))]),
    );
  });

  test("moves whitespace at a mark's edge outside it", () => {
    expect(richTextToMarkdown(doc([text("very ", bold), text("good")]))).toBe("**very** good");
  });
});

function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

const CHARACTERS = [
  ..."ab \t*_[](){}\\`#-+1.!<>&~|:/=éhtpsw\"'".split(""),
  "  ",
  "1. ",
  "# ",
  "    ",
];
const HREFS = [
  "https://example.com",
  "https://example.com/a_(b)?c=d&e",
  "/relative path",
  "mailto:a@example.com",
];

function randomDoc(next: () => number): RichTextDoc {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)];
  const paragraphs: RichTextInline[][] = [];
  const paragraphCount = 1 + Math.floor(next() * 3);
  for (let p = 0; p < paragraphCount; p++) {
    const inline: RichTextInline[] = [];
    const count = 1 + Math.floor(next() * 8);
    for (let i = 0; i < count; i++) {
      const marks: RichTextMark[] = [];
      if (next() < 0.3) marks.push(link(pick(HREFS)));
      if (next() < 0.4) marks.push(bold);
      if (next() < 0.4) marks.push(italic);
      const kind = next();
      if (kind < 0.1) inline.push({ type: "hardBreak" });
      else if (kind < 0.25)
        inline.push(placeholder(pick(["name", "Q1.label", "brand-2", "_x"]), ...marks));
      else {
        let value = "";
        const length = 1 + Math.floor(next() * 6);
        for (let c = 0; c < length; c++) value += pick(CHARACTERS);
        inline.push(text(value, ...marks));
      }
    }
    paragraphs.push(inline);
  }
  return doc(...paragraphs);
}

test("any document the editor can hold reads back from what it writes", () => {
  const next = random(20_261_204);
  for (let run = 0; run < 3000; run++) {
    const original = randomDoc(next);
    const markdown = richTextToMarkdown(original);
    expect({ markdown, read: markdownToRichText(markdown) }).toEqual({
      markdown,
      read: canonical(original),
    });
  }
}, 30_000);
