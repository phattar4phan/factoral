import type { Ref } from "react";
import {
  EditorContent,
  type EditorHandle,
} from "@/components/editor-content";
import {
  FormatToolbar,
  type FormatKind,
  type ScanButtonState,
} from "@/components/format-toolbar";

type EditorPaneProps = {
  text: string;
  onTextChange: (
    html: string,
    plainText: string,
    inputType?: string,
    selection?: { start: number; end: number },
  ) => void;
  editorRef: Ref<EditorHandle>;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onFormat: (kind: FormatKind) => void;
  scanId: number;
  scanState: ScanButtonState;
  progress: number | null;
  onScan: () => void;
};

export function EditorPane({
  text,
  onTextChange,
  editorRef,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onFormat,
  scanId,
  scanState,
  progress,
  onScan,
}: EditorPaneProps) {
  return (
    <main className="flex min-w-0 flex-1 flex-col bg-[#fbfbf9]">
      <div className="min-h-0 flex-1">
        <EditorContent
          key={scanId}
          ref={editorRef}
          onInput={onTextChange}
          onUndo={onUndo}
          onRedo={onRedo}
        />
      </div>
      <FormatToolbar
        key={scanId}
        text={text}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={onUndo}
        onRedo={onRedo}
        onFormat={onFormat}
        scanState={scanState}
        progress={progress}
        onScan={onScan}
      />
    </main>
  );
}
