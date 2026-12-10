"use client";

import { ChartBar, PencilSimple } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { AnalysisPanel } from "@/components/analysis-panel";
import { EditorPane } from "@/components/editor-pane";
import type {
  FormatKind,
  ScanButtonState,
} from "@/components/format-toolbar";
import { Sidebar } from "@/components/sidebar";
import { TopBar } from "@/components/top-bar";
import { classifyText, type ScanResult } from "@/utils/classifier";
import type { EditorHandle } from "@/components/editor-content";
import { cn } from "@/utils/cn";

type MobileView = "editor" | "analysis";

type HistoryEntry = { html: string; start: number; end: number };

export function Dashboard() {
  const [documentText, setDocumentText] = useState("");
  const [activeNav, setActiveNav] = useState("New Scan");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileView, setMobileView] = useState<MobileView>("editor");
  const [scanId, setScanId] = useState(0);
  const [scanState, setScanState] = useState<ScanButtonState>("idle");
  const [scanProgress, setScanProgress] = useState<number | null>(null);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scannedText, setScannedText] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [pastStack, setPastStack] = useState<HistoryEntry[]>([]);
  const [futureStack, setFutureStack] = useState<HistoryEntry[]>([]);
  const editorRef = useRef<EditorHandle>(null);
  const lastEditRef = useRef<{ type: string; time: number } | null>(null);
  const lastHtmlRef = useRef("");
  const lastSelRef = useRef({ start: 0, end: 0 });

  const characterCount = documentText.length;
  const wordCount = documentText.trim()
    ? documentText.trim().split(/\s+/).length
    : 0;
  const documentTitle =
    documentText.trim().split(/\r?\n/)[0] || "Untitled scan";

  const isBusy = scanState !== "idle";
  const isStale =
    scanResult !== null && scannedText !== null && scannedText !== documentText;

  const statusText = scanError
    ? "Scan failed"
    : scanState === "loading"
      ? scanProgress !== null
        ? `Downloading model… ${Math.round(scanProgress)}%`
        : "Downloading model…"
      : scanState === "analyzing"
        ? "Analyzing locally…"
        : scanResult
          ? isStale
            ? "Text changed — scan again"
            : "Text up-to-date"
          : "Not scanned yet";

  const snapshot = (): HistoryEntry => ({
    html: lastHtmlRef.current,
    start: lastSelRef.current.start,
    end: lastSelRef.current.end,
  });

  const pushPast = (entry: HistoryEntry) => {
    setPastStack((prev) => [...prev.slice(-99), entry]);
    setFutureStack([]);
  };

  // Typing bursts coalesce into one history entry; paste/format
  // always start a new entry, so one Undo removes a whole paste.
  const handleEditorInput = (
    html: string,
    plainText: string,
    inputType?: string,
    selection?: { start: number; end: number },
  ) => {
    if (html === lastHtmlRef.current) {
      return;
    }

    const now = Date.now();
    const last = lastEditRef.current;
    const coalescable =
      inputType === "insertText" ||
      inputType === "deleteContentBackward" ||
      inputType === "deleteContentForward";
    const merge =
      coalescable &&
      last !== null &&
      last.type === inputType &&
      now - last.time < 800;

    if (!merge) {
      pushPast(snapshot());
    } else {
      setFutureStack([]);
    }
    lastEditRef.current = coalescable ? { type: inputType, time: now } : null;
    lastHtmlRef.current = html;
    if (selection) {
      lastSelRef.current = selection;
    }
    setDocumentText(plainText);
  };

  const restoreEntry = (entry: HistoryEntry) => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    editor.setHtml(entry.html);
    editor.setSelection(entry.start, entry.end);
    lastHtmlRef.current = entry.html;
    lastSelRef.current = { start: entry.start, end: entry.end };
    lastEditRef.current = null;
    setDocumentText(editor.getText());
  };

  const handleUndo = () => {
    const entry = pastStack[pastStack.length - 1];
    if (!entry) {
      return;
    }
    // Capture before restoreEntry mutates the refs; state updaters
    // run later and would snapshot the restored content instead.
    const current = snapshot();
    setPastStack(pastStack.slice(0, -1));
    setFutureStack((prev) => [...prev.slice(-99), current]);
    restoreEntry(entry);
  };

  const handleRedo = () => {
    const entry = futureStack[futureStack.length - 1];
    if (!entry) {
      return;
    }
    const current = snapshot();
    setFutureStack(futureStack.slice(0, -1));
    setPastStack((prev) => [...prev.slice(-99), current]);
    restoreEntry(entry);
  };

  const handleFormat = (kind: FormatKind) => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }

    editor.focus();
    const prevHtml = editor.getHtml();
    const prevSelection = editor.getSelection();
    if (!document.execCommand(kind, false, undefined)) {
      return;
    }

    const nextHtml = editor.getHtml();
    if (nextHtml === prevHtml) {
      return;
    }

    pushPast({
      html: prevHtml,
      start: prevSelection.start,
      end: prevSelection.end,
    });
    lastHtmlRef.current = nextHtml;
    lastSelRef.current = editor.getSelection();
    lastEditRef.current = null;
    setDocumentText(editor.getText());
  };

  const handleScan = async () => {
    const text = documentText.trim();

    if (!text) {
      setScanError("Paste some text first, then press Scan.");
      return;
    }

    setScanError(null);
    setScanProgress(null);
    setScanState("loading");

    try {
      const result = await classifyText(documentText, {
        onProgress: (percent) => {
          setScanProgress(percent);
          setScanState("loading");
        },
        onAnalyzing: () => setScanState("analyzing"),
      });
      setScanResult(result);
      setScannedText(documentText);
    } catch (error) {
      console.error("Local scan failed:", error);
      setScanError(
        "Could not run the local model. Check your connection (first scan downloads ~120 MB) and try again.",
      );
    } finally {
      setScanState("idle");
      setScanProgress(null);
      setPastStack([]);
      setFutureStack([]);
      lastEditRef.current = null;
      lastHtmlRef.current = "";
      lastSelRef.current = { start: 0, end: 0 };
    }
  };

  const handleNavSelect = (label: string) => {
    setActiveNav(label);

    if (label === "New Scan") {
      setDocumentText("");
      setMobileView("editor");
      setScanId((current) => current + 1);
      setScanResult(null);
      setScannedText(null);
      setScanError(null);
      setScanState("idle");
      setScanProgress(null);
      setPastStack([]);
      setFutureStack([]);
      lastEditRef.current = null;
    }
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#f3f3f0] text-[#242424]">
      <Sidebar
        activeItem={activeNav}
        mobileOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelect={handleNavSelect}
      />

      <div className="flex min-w-0 flex-1 flex-col" inert={sidebarOpen}>
        <TopBar
          title={documentTitle}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <div className="shrink-0 border-b border-[#e3e3df] bg-[#f4f4f1] px-3 py-2 xl:hidden">
          <div className="grid grid-cols-2 rounded-xl bg-[#e9e9e4] p-1">
            <button
              type="button"
              aria-pressed={mobileView === "editor"}
              onClick={() => setMobileView("editor")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold transition-colors",
                mobileView === "editor"
                  ? "bg-white text-[#252523] shadow-sm"
                  : "text-[#686862]",
              )}
            >
              <PencilSimple size={15} />
              Editor
            </button>
            <button
              type="button"
              aria-pressed={mobileView === "analysis"}
              onClick={() => setMobileView("analysis")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold transition-colors",
                mobileView === "analysis"
                  ? "bg-white text-[#252523] shadow-sm"
                  : "text-[#686862]",
              )}
            >
              <ChartBar size={15} />
              Analysis
              <span className="h-1.5 w-1.5 rounded-full bg-[#2f7d5d]" />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          <div
            className={cn(
              "min-w-0 flex-1",
              mobileView === "analysis" ? "hidden xl:flex" : "flex",
            )}
          >
            <EditorPane
              text={documentText}
              onTextChange={handleEditorInput}
              editorRef={editorRef}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={pastStack.length > 0}
              canRedo={futureStack.length > 0}
              onFormat={handleFormat}
              scanId={scanId}
              scanState={scanState}
              progress={scanProgress}
              onScan={handleScan}
            />
          </div>

          <div
            className={cn(
              "flex min-h-0 w-full shrink-0 xl:w-[40%] xl:min-w-[440px] xl:max-w-[660px]",
              mobileView === "editor" ? "hidden xl:flex" : "flex",
            )}
          >
            <AnalysisPanel
              key={scanId}
              characterCount={characterCount}
              wordCount={wordCount}
              result={scanResult}
              isBusy={isBusy}
              isStale={isStale}
              statusText={statusText}
              scannedText={scanResult ? scannedText : null}
              downloadProgress={scanState === "loading" ? scanProgress : null}
              error={scanError}
              onRescan={handleScan}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
