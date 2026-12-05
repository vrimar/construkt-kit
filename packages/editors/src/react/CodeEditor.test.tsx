import type { EditorView } from "@codemirror/view";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import { CodeEditor } from "./CodeEditor";

it("shows a line break the parent sets in a single-line value as ↵, without reporting it as an edit", () => {
  const onValueChange = vi.fn();
  const viewRef = createRef<EditorView>();
  const editor = (value: string) => (
    <CodeEditor
      singleLine
      aria-label="Filter"
      value={value}
      onValueChange={onValueChange}
      viewRef={viewRef}
    />
  );
  const { rerender } = render(editor('label = "Yes"'));

  rerender(editor('label = "Yes\nor no"'));

  expect(onValueChange).not.toHaveBeenCalled();
  expect(viewRef.current?.state.doc.toString()).toBe('label = "Yes\nor no"');
  expect(screen.getByRole("textbox", { name: "Filter" }).textContent).toBe('label = "Yes↵or no"');
});
