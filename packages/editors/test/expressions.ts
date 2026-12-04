import type { CompletionSource } from "@codemirror/autocomplete";
import type { StreamParser } from "@codemirror/language";

import type { AtomicTokenRule } from "../src/core/codemirror";
import type { CodeEditorDiagnostic } from "../src/react/CodeEditor";

export const variables = [
  { id: "0193c2a0-5b1e-7000-8000-000000000001", name: "age", type: "Number" },
  { id: "0193c2a0-5b1e-7000-8000-000000000002", name: "region", type: "Single" },
  { id: "0193c2a0-5b1e-7000-8000-000000000004", name: "q4", type: "Multi" },
  { id: "0193c2a0-5b1e-7000-8000-000000000007", name: "q7", type: "Single" },
];

export const ref = (name: string) => `@${variables.find((v) => v.name === name)?.id ?? name}`;

const REFERENCE = /@[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
const FUNCTIONS = new Set(["asked", "answered", "if", "coalesce", "min", "max", "sum", "code"]);

export const referenceTokens: AtomicTokenRule[] = [
  {
    pattern: REFERENCE,
    label: (match) => {
      const variable = variables.find((v) => v.id === match.slice(1));
      return variable ? `@${variable.name}` : null;
    },
  },
];

export const expressionLanguage: StreamParser<null> = {
  name: "expression",
  token(stream) {
    if (stream.eatSpace()) return null;
    if (stream.match(REFERENCE)) return "variableName.special";
    if (stream.match(/^(and|or|not|in)\b/)) return "keyword";
    if (stream.match(/^(true|false)\b/)) return "bool";
    if (stream.match(/^\d+(\.\d+)?/)) return "number";
    if (stream.match(/^"[^"]*"?/)) return "string";
    if (stream.match(/^[a-z_]\w*(?=\()/i)) return "variableName.function";
    if (stream.match(/^[a-z_]\w*/i)) return "variableName";
    if (stream.match(/^(<>|<=|>=|[=<>+\-*/])/)) return "operator";
    stream.next();
    return "punctuation";
  },
};

export const referenceCompletions: CompletionSource = (context) => {
  const word = context.matchBefore(/@\w*/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  return {
    from: word.from,
    options: variables.map((v) => ({ label: `@${v.name}`, detail: v.type, apply: `@${v.id}` })),
  };
};

export function unknownFunctions(text: string): CodeEditorDiagnostic[] {
  return [...text.matchAll(/([a-z_]\w*)\(/gi)]
    .filter((match) => !FUNCTIONS.has(match[1] ?? ""))
    .map((match) => ({
      from: match.index,
      to: match.index + (match[1]?.length ?? 0),
      severity: "error",
      message: `There is no function "${match[1]}".`,
    }));
}
