import { isEditableTarget } from "@construkt-kit/ui";
import { type RefObject, useEffect } from "react";

import { type CellBlock, pastedCells } from "../core/clipboard/decode";
import type { PasteOutcome } from "../core/editing/controller";
import type { DataGridLabels } from "./types";
import type { AnyGridCore } from "./useGridCore";

interface ClipboardHandlerOptions {
  announce: (message: string) => void;
  labels: Readonly<RefObject<DataGridLabels>>;
}

const ownsClipboard = (scroller: HTMLElement) => {
  const active = document.activeElement;
  return scroller.contains(active) && !isEditableTarget(active);
};

export function useClipboardHandlers(
  core: AnyGridCore,
  scroller: HTMLElement | null,
  { announce, labels }: ClipboardHandlerOptions,
): void {
  useEffect(() => {
    if (!scroller) return;
    const onCopy = (event: ClipboardEvent) => {
      if (!ownsClipboard(scroller)) return;
      const text = document.getSelection();
      if (text && !text.isCollapsed && scroller.contains(text.anchorNode)) return;
      event.preventDefault();
      const payload = core.copyPayload();
      if (payload === null || payload === "unloaded") {
        announce(payload ? labels.current.copyUnloaded : labels.current.copyRefused);
        return;
      }
      event.clipboardData?.setData("text/plain", payload.text);
      event.clipboardData?.setData("text/html", payload.html);
      announce(labels.current.copied);
    };
    const onPaste = (event: ClipboardEvent) => {
      if (!ownsClipboard(scroller) || !event.clipboardData) return;
      const { clipboardData } = event;
      const outcome = pasteInto(
        core,
        clipboardData.getData("text/plain"),
        clipboardData.getData("text/html"),
      );
      if (outcome === null) return;
      event.preventDefault();
      announce(pasteAnnouncement(labels.current, outcome));
    };
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
    };
  }, [core, scroller, announce, labels]);
}

export const pasteInto = (core: AnyGridCore, text: string, html: string) =>
  core.editing.paste(pastedCells(text, html ? htmlTableCells(html) : null));

export const pasteAnnouncement = (labels: DataGridLabels, outcome: PasteOutcome | "refused") =>
  outcome === "refused" ? labels.pasteRefused : labels.pasted(outcome.changed, outcome.refused);

const BLOCK = /^(?:p|div|li|h[1-6])$/i;

function cellText(cell: Element): string {
  let text = "";
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      text += (node.textContent ?? "").replace(/[ \t\n\r\f]+/g, " ");
      return;
    }
    if (!(node instanceof Element)) return;
    if (node.localName === "br") {
      text += "\n";
      return;
    }
    const block = BLOCK.test(node.localName);
    if (block && text !== "" && !text.endsWith("\n")) text += "\n";
    node.childNodes.forEach(visit);
    if (block && !text.endsWith("\n")) text += "\n";
  };
  cell.childNodes.forEach(visit);
  return text
    .split("\n")
    .map((line) => line.replace(/^ +| +$/g, "").replaceAll("\u00a0", " "))
    .join("\n")
    .replace(/\n+$/, "");
}

/** The cells of the first table in clipboard HTML, a merged cell followed by empty ones. */
export function htmlTableCells(html: string): CellBlock | null {
  const table = new DOMParser().parseFromString(html, "text/html").querySelector("table");
  if (!table) return null;
  return Array.from(table.rows, (row) =>
    Array.from(row.cells).flatMap((cell) => [
      cellText(cell),
      ...Array.from({ length: Math.max(0, cell.colSpan - 1) }, () => ""),
    ]),
  );
}

export async function readClipboard(): Promise<{ text: string; html: string }> {
  if (!navigator.clipboard?.read) return { text: await navigator.clipboard.readText(), html: "" };
  const items = await navigator.clipboard.read();
  const read = async (type: string) => {
    const item = items.find((candidate) => candidate.types.includes(type));
    return item ? (await item.getType(type)).text() : "";
  };
  return { text: await read("text/plain"), html: await read("text/html") };
}

export async function writeClipboard(core: AnyGridCore): Promise<boolean> {
  const payload = core.copyPayload();
  if (payload === null || payload === "unloaded") return false;
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/plain": new Blob([payload.text], { type: "text/plain" }),
        "text/html": new Blob([payload.html], { type: "text/html" }),
      }),
    ]);
  } else {
    await navigator.clipboard.writeText(payload.text);
  }
  return true;
}
