"use client";

import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ArrowLineUpRight,
  Check,
  Copy,
  Info,
  TextB,
  TextItalic,
  TextUnderline,
} from "@phosphor-icons/react";
import { Orb } from "@yogesharc/thinking-orbs";
import type { MouseEvent } from "react";
import { useEffect, useState } from "react";

const iconClass =
  "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#676762] transition-colors hover:bg-[#f0f0ec] hover:text-[#242424] disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";
const formatClass =
  "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#676762] transition-colors hover:bg-[#f0f0ec] hover:text-[#242424]";

export type ScanButtonState = "idle" | "loading" | "analyzing";
export type FormatKind = "bold" | "italic" | "underline";

const HELP_TEXT =
  "This is experimental! Do not use for actual proof in any circumstances. Do not use the score as the sole basis for an academic integrity decision nor for any decision that might have consequences.";

type FormatToolbarProps = {
  text: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFormat: (kind: FormatKind) => void;
  scanState: ScanButtonState;
  progress: number | null;
  onScan: () => void;
};

export function FormatToolbar({
  text,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onFormat,
  scanState,
  progress,
  onScan,
}: FormatToolbarProps) {
  const [copied, setCopied] = useState(false);
  const isBusy = scanState !== "idle";

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    if (!text) {
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const fallback = document.createElement("textarea");
      fallback.value = text;
      document.body.appendChild(fallback);
      fallback.select();
      document.execCommand("copy");
      fallback.remove();
    }
    setCopied(true);
  };

  // Keep the editor selection/focus alive when clicking format buttons.
  const keepSelection = (event: MouseEvent) => {
    event.preventDefault();
  };

  return (
    <div className="flex h-[54px] shrink-0 items-stretch border-t border-[#e3e3df] bg-[#fbfbf9]">
      <div className="scrollbar-thin flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto px-2 sm:px-4">
        <button
          type="button"
          aria-label="Copy"
          onClick={handleCopy}
          disabled={!text}
          className={iconClass}
        >
          {copied ? (
            <Check size={18} weight="bold" className="text-[#2f7d5d]" />
          ) : (
            <Copy size={18} />
          )}
        </button>
        <button
          type="button"
          aria-label="Undo"
          onClick={onUndo}
          disabled={!canUndo}
          className={iconClass}
        >
          <ArrowCounterClockwise size={18} />
        </button>
        <button
          type="button"
          aria-label="Redo"
          onClick={onRedo}
          disabled={!canRedo}
          className={iconClass}
        >
          <ArrowClockwise size={18} />
        </button>

        <span className="mx-2 h-5 w-px bg-[#e3e3df]" />

        <button
          type="button"
          aria-label="Bold"
          onMouseDown={keepSelection}
          onClick={() => onFormat("bold")}
          className={formatClass}
        >
          <TextB size={18} weight="bold" />
        </button>
        <button
          type="button"
          aria-label="Italic"
          onMouseDown={keepSelection}
          onClick={() => onFormat("italic")}
          className={formatClass}
        >
          <TextItalic size={18} />
        </button>
        <button
          type="button"
          aria-label="Underline"
          onMouseDown={keepSelection}
          onClick={() => onFormat("underline")}
          className={formatClass}
        >
          <TextUnderline size={18} />
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-2 px-2 sm:px-4">
        <button
          type="button"
          onClick={onScan}
          disabled={isBusy}
          aria-busy={isBusy}
          className="flex min-w-[96px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#333330] px-4 py-2 text-[11px] font-semibold text-white shadow-sm transition-colors hover:bg-[#242422] disabled:cursor-default disabled:bg-[#333330]"
        >
          {isBusy ? (
            <>
              <Orb state="working" size={20} label="Working" />
              <span aria-live="polite">
                Working
                {scanState === "loading" && progress !== null
                  ? ` ${Math.round(progress)}%`
                  : ""}
              </span>
            </>
          ) : (
            <>
              Scan
              <ArrowLineUpRight size={14} weight="bold" />
            </>
          )}
        </button>
        <span className="group relative flex shrink-0">
          <button
            type="button"
            aria-label="About this experimental detector"
            aria-describedby="toolbar-help-tooltip"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#676762] transition-colors hover:bg-[#f0f0ec] hover:text-[#242424]"
          >
            <Info size={17} />
          </button>
          <span
            id="toolbar-help-tooltip"
            role="tooltip"
            className="invisible absolute right-0 bottom-full z-50 mb-2 w-[240px] rounded-lg bg-[#333330] px-3 py-2 text-[11px] font-normal leading-4 text-white opacity-0 shadow-lg group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
          >
            {HELP_TEXT}
          </span>
        </span>
      </div>
    </div>
  );
}
