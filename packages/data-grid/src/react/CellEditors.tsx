import { Combobox, DatePicker, NumberInput, isComposingEvent } from "@construkt-kit/ui";
import { clampValue, toIsoDay } from "@construkt-kit/utils";
import { parseDate } from "@internationalized/date";
import { NumberFormatter } from "@internationalized/number";
import {
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type { CellEditor, CellOption, CellRenderContext } from "../core/columns/types";
import { useEditorTab } from "./context";
import { InlineEditor } from "./InlineEditor";
import type { DataGridClasses } from "./recipe";
import type { CellSpec } from "./types";
import type { AnyGridCore } from "./useGridCore";

interface ActiveCellEditorProps {
  core: AnyGridCore;
  classes: DataGridClasses;
  spec: CellSpec<unknown>;
  ctx: CellRenderContext<unknown>;
  label: string;
  noOptionsLabel: ReactNode;
}

type EditorOf<K extends CellEditor["kind"]> = Extract<CellEditor, { kind: K }>;

interface TypedEditorProps<K extends CellEditor["kind"]> extends Omit<
  ActiveCellEditorProps,
  "spec"
> {
  editor: EditorOf<K>;
}

/** The editor a cell's `editor` names, in place of the cell's content. */
export function ActiveCellEditor({ spec, ...props }: ActiveCellEditorProps) {
  const { editor } = spec;
  switch (editor?.kind) {
    case "number":
      return (
        <NumberEditor
          {...props}
          editor={editor}
        />
      );
    case "select":
      return (
        <SelectEditor
          {...props}
          editor={editor}
        />
      );
    case "date":
      return (
        <DateEditor
          {...props}
          editor={editor}
        />
      );
    default:
      return (
        <InlineEditor
          core={props.core}
          className={props.classes.editor}
          label={props.label}
        />
      );
  }
}

const stop = (event: SyntheticEvent) => event.stopPropagation();

// An editor's list and calendar render inside the cell, so their presses would reach the grid's range drag.
const ownPointer = {
  onPointerDown: stop,
  onMouseDown: stop,
  onClick: stop,
  onDoubleClick: stop,
  onContextMenu: stop,
};

function useFinish<V>(core: AnyGridCore, ctx: CellRenderContext<unknown>, initial: V) {
  const ownsEdit = () => {
    const target = core.editing.state?.target;
    return (
      target?.kind === "cell" && target.rowId === ctx.rowId && target.columnId === ctx.columnId
    );
  };
  return {
    commit: (value: V) => {
      if (!ownsEdit()) return;
      if (Object.is(value, initial)) core.editing.cancel();
      else core.editing.commitValue(value);
    },
    cancel: () => {
      if (ownsEdit()) core.editing.cancel();
    },
  };
}

interface EditorKeys {
  commit: () => void;
  cancel: () => void;
  onTab: (event: KeyboardEvent<HTMLElement>) => void;
}

function editorKeyDown(event: KeyboardEvent<HTMLElement>, { commit, cancel, onTab }: EditorKeys) {
  event.stopPropagation();
  if (isComposingEvent(event)) return;
  if (event.key === "Enter") {
    event.preventDefault();
    commit();
  } else if (event.key === "Escape") {
    event.preventDefault();
    cancel();
  } else if (event.key === "Tab") {
    commit();
    onTab(event);
  }
}

function useSelectOnMount(ref: { current: HTMLInputElement | null }) {
  useLayoutEffect(() => {
    const input = ref.current;
    input?.focus({ preventScroll: true });
    input?.select();
  }, [ref]);
}

const PLAIN_NUMBER: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 20 };

function numberOf(value: unknown): number | null {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? number : null;
}

function NumberEditor({ core, classes, ctx, label, editor }: TypedEditorProps<"number">) {
  const { min, max, step, formatOptions } = editor;
  const { locale } = core.editing;
  const [initial] = useState(() => numberOf(ctx.value));
  const typed = useRef(initial ?? Number.NaN);
  const inputRef = useRef<HTMLInputElement>(null);
  const onTab = useEditorTab();
  const finish = useFinish(core, ctx, initial);
  useSelectOnMount(inputRef);

  const commit = () => {
    const value = typed.current;
    finish.commit(
      Number.isNaN(value)
        ? null
        : clampValue(value, min ?? Number.NEGATIVE_INFINITY, max ?? Number.POSITIVE_INFINITY),
    );
  };

  return (
    <NumberInput.Root
      unstyled
      className={classes.editorField}
      locale={locale}
      min={min}
      max={max}
      step={step}
      formatOptions={formatOptions}
      defaultValue={
        initial === null
          ? ""
          : new NumberFormatter(locale, formatOptions ?? PLAIN_NUMBER).format(initial)
      }
      onValueChange={(_, { valueAsNumber }) => {
        typed.current = valueAsNumber;
      }}
      {...ownPointer}
    >
      <NumberInput.Input
        ref={inputRef}
        unstyled
        className={classes.editor}
        aria-label={label}
        onKeyDown={(event) => editorKeyDown(event, { commit, cancel: finish.cancel, onTab })}
        onBlur={commit}
      />
    </NumberInput.Root>
  );
}

const matches = (option: CellOption, query: string) =>
  option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

function SelectEditor({
  core,
  classes,
  ctx,
  label,
  editor,
  noOptionsLabel,
}: TypedEditorProps<"select">) {
  const { options } = editor;
  const [initial] = useState(() =>
    options.some((option) => option.value === ctx.value)
      ? (ctx.value as CellOption["value"])
      : null,
  );
  const [query, setQuery] = useState("");
  const highlighted = useRef<CellOption["value"] | null>(initial);
  const inputRef = useRef<HTMLInputElement>(null);
  const onTab = useEditorTab();
  const finish = useFinish(core, ctx, initial);
  const shown = query === "" ? options : options.filter((option) => matches(option, query));
  useSelectOnMount(inputRef);

  return (
    <Combobox.Root
      unstyled
      className={classes.editorField}
      items={shown}
      getItemValue={(option) => option.value}
      getItemLabel={(option) => option.label}
      defaultValue={initial}
      defaultHighlightedValue={initial}
      defaultOpen
      openOnClick
      inputBehavior="autohighlight"
      mobileLayout="popover"
      onInputValueChange={(text, { reason }) => setQuery(reason === "input-change" ? text : "")}
      onHighlightChange={(value) => {
        highlighted.current = value;
      }}
      onValueChange={(value) => finish.commit(value)}
      {...ownPointer}
    >
      <Combobox.Control
        unstyled
        className={classes.editorField}
      >
        <Combobox.Input
          ref={inputRef}
          unstyled
          className={classes.editor}
          aria-label={label}
          onKeyDown={(event) =>
            editorKeyDown(event, {
              commit: () => finish.commit(highlighted.current ?? initial),
              cancel: finish.cancel,
              onTab,
            })
          }
          onBlur={finish.cancel}
        />
      </Combobox.Control>
      <Combobox.Content>
        <Combobox.Empty>{noOptionsLabel}</Combobox.Empty>
        <Combobox.List>
          {shown.map((option) => (
            <Combobox.Item
              key={option.value}
              item={option}
            >
              <Combobox.ItemText>{option.label}</Combobox.ItemText>
              <Combobox.ItemIndicator />
            </Combobox.Item>
          ))}
        </Combobox.List>
      </Combobox.Content>
    </Combobox.Root>
  );
}

function isoDayOf(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number" && !(value instanceof Date))
    return null;
  if (typeof value === "string" && value.trim() === "") return null;
  return toIsoDay(value) ?? null;
}

const dateValue = (iso: string | undefined) => (iso ? parseDate(iso) : undefined);

function DateEditor({ core, classes, ctx, label, editor }: TypedEditorProps<"date">) {
  const [initial] = useState(() => isoDayOf(ctx.value));
  const onTab = useEditorTab();
  const finish = useFinish(core, ctx, initial);

  return (
    <div
      className={classes.editorField}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (isComposingEvent(event)) return;
        if (event.key === "Escape") {
          event.preventDefault();
          finish.cancel();
        } else if (event.key === "Tab") {
          finish.cancel();
          onTab(event);
        }
      }}
      {...ownPointer}
    >
      <DatePicker
        defaultValue={dateValue(initial ?? undefined)}
        min={dateValue(editor.min)}
        max={dateValue(editor.max)}
        locale={core.editing.locale}
        defaultOpen
        mobileLayout="popover"
        trigger={
          <button
            type="button"
            className={classes.editor}
            aria-label={ctx.formattedValue ? `${label} ${ctx.formattedValue}` : label}
          >
            {ctx.formattedValue}
          </button>
        }
        onValueChange={(value) => finish.commit(value ? value.toString() : null)}
        onOpenChange={(open) => {
          if (!open) finish.cancel();
        }}
      />
    </div>
  );
}
