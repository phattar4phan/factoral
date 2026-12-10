"use client";

import {
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react";

export type EditorHandle = {
  getHtml: () => string;
  getText: () => string;
  setHtml: (html: string) => void;
  getSelection: () => { start: number; end: number };
  setSelection: (start: number, end: number) => void;
  focus: () => void;
};

type SelectionOffsets = { start: number; end: number };

type EditorContentProps = {
  ref?: Ref<EditorHandle>;
  onInput: (
    html: string,
    plainText: string,
    inputType?: string,
    selection?: SelectionOffsets,
  ) => void;
  onUndo: () => void;
  onRedo: () => void;
};

function getPlainText(element: HTMLElement): string {
  return element.textContent ? element.innerText : "";
}

function getSelectionOffsets(element: HTMLElement): SelectionOffsets {
  const selection = window.getSelection();
  if (
    !selection ||
    selection.rangeCount === 0 ||
    !selection.anchorNode ||
    !element.contains(selection.anchorNode)
  ) {
    return { start: 0, end: 0 };
  }

  const range = selection.getRangeAt(0);
  const offsetOf = (container: Node, offset: number) => {
    const pre = range.cloneRange();
    pre.selectNodeContents(element);
    pre.setEnd(container, offset);
    return pre.toString().length;
  };

  return {
    start: offsetOf(range.startContainer, range.startOffset),
    end: offsetOf(range.endContainer, range.endOffset),
  };
}

function textNodeAtOffset(
  root: HTMLElement,
  offset: number,
): { node: Text; offset: number } | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let remaining = offset;
  let last: Text | null = null;
  let node = walker.nextNode() as Text | null;

  while (node) {
    last = node;
    const length = node.textContent?.length ?? 0;
    if (remaining <= length) {
      return { node, offset: remaining };
    }
    remaining -= length;
    node = walker.nextNode() as Text | null;
  }

  return last
    ? { node: last, offset: last.textContent?.length ?? 0 }
    : null;
}

export function EditorContent({
  ref,
  onInput,
  onUndo,
  onRedo,
}: EditorContentProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isEmpty, setIsEmpty] = useState(true);

  useImperativeHandle(ref, () => ({
    getHtml: () => editorRef.current?.innerHTML ?? "",
    getText: () =>
      editorRef.current ? getPlainText(editorRef.current) : "",
    setHtml: (html: string) => {
      const element = editorRef.current;
      if (!element) {
        return;
      }
      element.innerHTML = html;
      setIsEmpty((element.textContent?.length ?? 0) === 0);
    },
    getSelection: () =>
      editorRef.current
        ? getSelectionOffsets(editorRef.current)
        : { start: 0, end: 0 },
    setSelection: (start: number, end: number) => {
      const element = editorRef.current;
      if (!element) {
        return;
      }

      element.focus();
      const selection = window.getSelection();
      if (!selection) {
        return;
      }

      const range = document.createRange();
      const startPos = textNodeAtOffset(element, start);
      const endPos = textNodeAtOffset(element, end);
      if (!startPos || !endPos) {
        range.selectNodeContents(element);
        range.collapse(true);
      } else {
        range.setStart(startPos.node, startPos.offset);
        range.setEnd(endPos.node, endPos.offset);
      }
      selection.removeAllRanges();
      selection.addRange(range);
    },
    focus: () => editorRef.current?.focus(),
  }));

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.ctrlKey || event.metaKey)) {
      return;
    }

    const key = event.key.toLowerCase();
    if (key === "z") {
      event.preventDefault();
      if (event.shiftKey) {
        onRedo();
      } else {
        onUndo();
      }
    } else if (key === "y") {
      event.preventDefault();
      onRedo();
    }
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-[835px] flex-col px-5 pb-10 pt-6 sm:px-8 sm:pt-7">
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        role="textbox"
        aria-multiline="true"
        aria-label="Text to scan"
        data-placeholder="Place here to scan…"
        data-empty={isEmpty}
        onInput={(event) => {
          const element = event.currentTarget;
          setIsEmpty((element.textContent?.length ?? 0) === 0);
          onInput(
            element.innerHTML,
            getPlainText(element),
            (event.nativeEvent as InputEvent).inputType,
            getSelectionOffsets(element),
          );
        }}
        onKeyDown={handleKeyDown}
        className="editor-placeholder scrollbar-thin min-h-0 w-full flex-1 overflow-y-auto text-[15px] leading-[1.9] tracking-[-0.005em] text-[#2b2b2a] outline-none"
      />
    </div>
  );
}
