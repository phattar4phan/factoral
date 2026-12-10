"use client";

import {
  ArrowsClockwise,
  CaretDown,
  Export,
  Info,
  SealCheck,
  ThumbsDown,
  ThumbsUp,
} from "@phosphor-icons/react";
import { Orb } from "@yogesharc/thinking-orbs";
import { useState } from "react";
import { GuidanceCard } from "@/components/guidance-card";
import { ScoreRing } from "@/components/score-ring";
import { cn } from "@/utils/cn";
import type { ScanResult } from "@/utils/classifier";

type AnalysisPanelProps = {
  characterCount: number;
  wordCount: number;
  result: ScanResult | null;
  isBusy: boolean;
  isStale: boolean;
  statusText: string;
  scannedText: string | null;
  downloadProgress: number | null;
  error: string | null;
  onRescan: () => void;
};

function ProbabilityPill({
  label,
  value,
  active,
  activeClassName,
}: {
  label: string;
  value: string;
  active: boolean;
  activeClassName: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center justify-center gap-0.5 rounded-lg border px-1.5 py-1.5 text-[10px] sm:gap-1 sm:px-2 sm:text-[11px]",
        active
          ? activeClassName
          : "border-[#d7d7d1] bg-white font-medium text-[#656560]",
      )}
    >
      <span className="truncate">{label}</span>
      <span className="font-semibold">{value}</span>
      <CaretDown size={11} weight="bold" />
    </div>
  );
}

export function AnalysisPanel({
  characterCount,
  wordCount,
  result,
  isBusy,
  isStale,
  statusText,
  scannedText,
  downloadProgress,
  error,
  onRescan,
}: AnalysisPanelProps) {
  const [guidanceOpen, setGuidanceOpen] = useState(false);

  const confidence = result
    ? Math.round(
        Math.max(result.humanProbability, result.aiProbability) * 100,
      )
    : null;
  const ringTone = result
    ? result.label === "human"
      ? "green"
      : "red"
    : "neutral";
  const ringLabel = result
    ? result.label
    : isBusy
      ? "…"
      : "—";
  const labelClassName =
    result?.label === "ai" ? "text-[#b42318]" : "text-[#2f7d5d]";

  const handleExport = () => {
    if (!result || !scannedText) {
      return;
    }

    const payload = {
      text: scannedText,
      label: result.label,
      confident: `${Math.round(
        Math.max(result.humanProbability, result.aiProbability) * 100,
      )}%`,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "export.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <aside className="flex w-full min-w-0 shrink-0 flex-col border-t border-[#e3e3df] bg-[#f8f8f5] xl:border-l xl:border-t-0">
      <div className="flex h-[52px] shrink-0 items-stretch border-b border-[#e3e3df] bg-[#f8f8f5]">
        <div className="relative flex flex-1 items-center justify-center gap-1.5 border-b-2 border-[#4d4d49] px-1 text-[10px] font-medium text-[#2c2c2a] sm:px-2 sm:text-[11px]">
          <ArrowsClockwise size={14} className="hidden sm:block" />
          <span className="truncate">Advanced</span>
        </div>
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
        <section className="mx-auto w-full max-w-[660px] px-4 pt-4 sm:px-5">
          <div className="flex items-center gap-2">
            <h2 className="shrink-0 whitespace-nowrap text-[15px] font-semibold tracking-[-0.01em] text-[#242422]">
              Basic Scan
            </h2>
            <button
              type="button"
              aria-label="Helpful"
              className="grid h-6 w-6 place-items-center rounded-md text-[#777771] hover:bg-white hover:text-[#30302d]"
            >
              <ThumbsUp size={14} />
            </button>
            <button
              type="button"
              aria-label="Not helpful"
              className="grid h-6 w-6 place-items-center rounded-md text-[#777771] hover:bg-white hover:text-[#30302d]"
            >
              <ThumbsDown size={14} />
            </button>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                    disabled={!result}
                    className="flex items-center gap-1 rounded-lg border border-[#d9d9d3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3f3f3a] shadow-sm disabled:cursor-default disabled:opacity-50"
              >
                <Export size={14} />
                Export
              </button>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-5 rounded-[14px] border border-[#f0c9c4] bg-[#fdf3f2] p-4"
            >
              <p className="text-[13px] font-semibold text-[#b42318]">
                Scan failed
              </p>
              <p className="mt-1 text-[12px] leading-5 text-[#7a4a44]">
                {error}
              </p>
            </div>
          ) : (
            <div className="mt-5 flex items-start gap-4">
              <ScoreRing label={ringLabel} tone={ringTone} />
              <div className="min-w-0 pt-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#62625c]">
                  <SealCheck
                    size={15}
                    className={
                      result?.label === "ai"
                        ? "text-[#b42318]"
                        : "text-[#2f7d5d]"
                    }
                    weight="fill"
                  />
                  <span className="font-medium">Factoral AI Detection</span>
                  <span className="rounded-full border border-[#dcdcd5] bg-white px-1.5 py-0.5 text-[9px] font-medium text-[#6b6b64]">
                    fine-tuned RoBERTa
                  </span>
                </div>

                {result ? (
                  <p className="mt-2 text-[13px] leading-5 text-[#3d3d38]">
                    This text is likely{" "}
                    <span
                      className={cn(
                        "font-medium underline decoration-[#8fc3a9] underline-offset-2",
                        labelClassName,
                        result.label === "ai" && "decoration-[#e5a49c]",
                      )}
                    >
                      {result.label}
                    </span>{" "}
                    ({confidence}% confident).
                    <span className="ml-1 inline-flex align-middle text-[#8a8a83]">
                      <Info size={13} />
                    </span>
                    {isStale ? (
                      <span className="mt-1 block text-[11px] text-[#8a651c]">
                        Text changed since this scan — press Scan again.
                      </span>
                    ) : null}
                  </p>
                ) : isBusy ? (
                  <p className="mt-2 flex items-center gap-2 text-[13px] leading-5 text-[#3d3d38]">
                    <Orb
                      state="working"
                      size={18}
                      label="Working"
                      className="text-[#55534e]"
                    />
                    <span aria-live="polite">{statusText}</span>
                  </p>
                ) : (
                  <p className="mt-2 text-[13px] leading-5 text-[#3d3d38]">
                    No scan yet. Paste text in the editor and press Scan.
                    <span className="mt-1 block text-[11px] leading-4 text-[#777771]">
                      Runs locally in your browser, first scan might take
                      longer.
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}

          {downloadProgress !== null ? (
            <div className="mt-4">
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(downloadProgress)}
                aria-label="Model download progress"
                className="h-1.5 overflow-hidden rounded-full bg-[#e4e4de]"
              >
                <div
                  className="h-full rounded-full bg-[#2f7d5d] transition-[width] duration-200 ease-linear"
                  style={{ width: `${downloadProgress}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-[#777771]">
                Downloading model… {Math.round(downloadProgress)}% (first
                scan only, ~120 MB)
              </p>
            </div>
          ) : null}

          <p className="mt-5 text-[11px] font-medium text-[#666660]">
            Chance this entire text is...
          </p>

          <div className="mt-2 flex gap-2">
            <ProbabilityPill
              label="AI"
              value={
                result ? `${Math.round(result.aiProbability * 100)}%` : "--%"
              }
              active={result?.label === "ai"}
              activeClassName="border-[#e6c26e] bg-[#fdf9ef] font-medium text-[#8a651c]"
            />
            <ProbabilityPill
              label="Human"
              value={
                result
                  ? `${Math.round(result.humanProbability * 100)}%`
                  : "--%"
              }
              active={result?.label === "human"}
              activeClassName="border-[#2f7d5d] bg-[#f4fbf7] font-medium text-[#2f7d5d]"
            />
          </div>

        </section>

        <GuidanceCard
          open={guidanceOpen}
          onToggle={() => setGuidanceOpen((current) => !current)}
        />
      </div>

      <div className="shrink-0 border-t border-[#e3e3df] bg-[#f8f8f5] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#3b3b36]">
              {statusText}
            </p>
            <p className="mt-0.5 text-[10px] text-[#777771]">
              {characterCount.toLocaleString()} characters ·{" "}
              {wordCount.toLocaleString()} words
            </p>
          </div>

          <button
            type="button"
            onClick={onRescan}
            disabled={isBusy}
            aria-busy={isBusy}
            className="ml-auto flex items-center gap-1.5 rounded-full bg-[#333330] px-4 py-2 text-[11px] font-semibold text-white shadow-sm transition-colors hover:bg-[#242422] disabled:cursor-default"
          >
            {isBusy ? (
              <>
                <Orb state="working" size={18} label="Working" />
                Working
              </>
            ) : (
              <>
                Re-scan
                <ArrowsClockwise size={14} weight="bold" />
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
