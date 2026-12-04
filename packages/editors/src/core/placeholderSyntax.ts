import type { Literal } from "mdast";
import type { Extension as FromMarkdownExtension } from "mdast-util-from-markdown";
import type { Options as ToMarkdownExtension } from "mdast-util-to-markdown";
import type { Code, Construct, Extension, State, Tokenizer } from "micromark-util-types";

declare module "micromark-util-types" {
  interface TokenTypeMap {
    placeholder: "placeholder";
    placeholderMarker: "placeholderMarker";
    placeholderName: "placeholderName";
  }
}

/** A `{name}` placeholder in markdown text. */
export interface PlaceholderNode extends Literal {
  type: "placeholder";
}

declare module "mdast" {
  interface PhrasingContentMap {
    placeholder: PlaceholderNode;
  }
  interface RootContentMap {
    placeholder: PlaceholderNode;
  }
}

/** A placeholder's name, as a regex source: a letter, digit or `_`, then those, `.` or `-`. */
export const PLACEHOLDER_NAME = "[A-Za-z0-9_][A-Za-z0-9_.-]*";

const MAX_NAME = 100;
const LEFT_BRACE = 123;
const RIGHT_BRACE = 125;

const isNameStart = (code: Code) =>
  code !== null &&
  ((code >= 48 && code <= 57) ||
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    code === 95);

const isNameChar = (code: Code) => isNameStart(code) || code === 45 || code === 46;

const tokenizePlaceholder: Tokenizer = function (effects, ok, nok) {
  let size = 0;

  const start: State = (code) => {
    effects.enter("placeholder");
    effects.enter("placeholderMarker");
    effects.consume(code);
    effects.exit("placeholderMarker");
    return first;
  };

  const first: State = (code) => {
    if (!isNameStart(code)) return nok(code);
    effects.enter("placeholderName");
    effects.consume(code);
    size = 1;
    return rest;
  };

  const rest: State = (code) => {
    if (code === RIGHT_BRACE) {
      effects.exit("placeholderName");
      effects.enter("placeholderMarker");
      effects.consume(code);
      effects.exit("placeholderMarker");
      effects.exit("placeholder");
      return ok;
    }
    if (!isNameChar(code) || size >= MAX_NAME) return nok(code);
    effects.consume(code);
    size++;
    return rest;
  };

  return start;
};

const placeholderConstruct: Construct = { name: "placeholder", tokenize: tokenizePlaceholder };

/** Micromark syntax for `{name}` in text; `\{` keeps a brace literal. */
export const placeholderSyntax: Extension = { text: { [LEFT_BRACE]: placeholderConstruct } };

export const placeholderFromMarkdown: FromMarkdownExtension = {
  enter: {
    placeholder(token) {
      this.enter({ type: "placeholder", value: "" }, token);
    },
  },
  exit: {
    placeholderName(token) {
      const node = this.stack[this.stack.length - 1];
      if (node?.type === "placeholder") node.value = this.sliceSerialize(token);
    },
    placeholder(token) {
      this.exit(token);
    },
  },
};

export const placeholderToMarkdown: ToMarkdownExtension = {
  handlers: { placeholder: (node: PlaceholderNode) => `{${node.value}}` },
  unsafe: [{ character: "{", after: "[A-Za-z0-9_]" }],
};
