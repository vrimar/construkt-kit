import { bundledModules } from "@construkt-kit/story-kit/bundle";
import { expect, it } from "vitest";

const packageRoot = new URL("..", import.meta.url);

it.each([
  ["CodeEditor", "@codemirror/view", /^(@tiptap\/|prosemirror-|react-markdown$|micromark|mdast-)/],
  ["Markdown", "react-markdown", /^(@tiptap\/|prosemirror-|@codemirror\/|@lezer\/)/],
])(
  "bundles an app's %s without the other editors' code",
  async (name, own, others) => {
    const modules = await bundledModules(packageRoot, name, {
      external: [/^react(-dom)?(\/|$)/, /^@construkt-kit\/ui(\/|$)/],
    });

    expect(modules).toContain(own);
    expect(modules.filter((item) => others.test(item))).toEqual([]);
  },
  60_000,
);
