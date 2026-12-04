import { Node, nodeInputRule, nodePasteRule } from "@tiptap/core";

import { PLACEHOLDER_NAME } from "../core/placeholderSyntax";

export interface PlaceholderLabels {
  labelFor: (name: string) => string;
  /** Calls `listener` whenever `labelFor` would answer differently; returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void;
}

export interface PlaceholderTokenOptions {
  labels: PlaceholderLabels;
  className: string;
}

/**
 * A `{name}` placeholder as one inline unit: the caret steps over it, Backspace deletes it whole,
 * and nobody can edit inside it. Typing or pasting `{name}` makes one.
 */
export const PlaceholderToken = Node.create<PlaceholderTokenOptions>({
  name: "placeholderToken",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addOptions() {
    return {
      labels: { labelFor: (name) => `{${name}}`, subscribe: () => () => {} },
      className: "",
    };
  },

  addAttributes() {
    return {
      name: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-placeholder-token") ?? "",
        renderHTML: (attributes) => ({ "data-placeholder-token": String(attributes["name"]) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-placeholder-token]" }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      { ...HTMLAttributes, class: this.options.className },
      this.options.labels.labelFor(String(node.attrs["name"])),
    ];
  },

  renderText({ node }) {
    return `{${String(node.attrs["name"])}}`;
  },

  addNodeView() {
    const { labels, className } = this.options;
    return ({ node }) => {
      const name = String(node.attrs["name"]);
      const dom = document.createElement("span");
      dom.className = className;
      dom.setAttribute("data-placeholder-token", name);
      const render = () => {
        dom.textContent = labels.labelFor(name);
      };
      render();
      return { dom, destroy: labels.subscribe(render) };
    };
  },

  addInputRules() {
    return [
      nodeInputRule({
        find: new RegExp(`\\{${PLACEHOLDER_NAME}\\}$`),
        type: this.type,
        getAttributes: (match) => ({ name: match[0].slice(1, -1) }),
      }),
    ];
  },

  addPasteRules() {
    return [
      nodePasteRule({
        find: new RegExp(`\\{(${PLACEHOLDER_NAME})\\}`, "g"),
        type: this.type,
        getAttributes: (match) => ({ name: match[1] }),
      }),
    ];
  },
});
