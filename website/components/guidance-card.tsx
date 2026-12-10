"use client";

import { BookOpenText, CaretDown } from "@phosphor-icons/react";
import { cn } from "@/utils/cn";

type GuidanceCardProps = {
  open: boolean;
  onToggle: () => void;
};

export function GuidanceCard({ open, onToggle }: GuidanceCardProps) {
  return (
    <div className="border-t border-[#e3e3df]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-5 py-4 text-left"
      >
        <BookOpenText size={17} className="text-[#6d6d68]" />
        <span className="text-[12px] font-semibold text-[#3f3f3c]">
          Guidance for Teachers and reviewers
        </span>
        <CaretDown
          size={15}
          className={cn(
            "ml-auto text-[#6d6d68] transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="px-5 pb-5 text-[12px] leading-6 text-[#62625d]">
          <p>
            AI detector are indicator, not proof. Use the result alongside
            context and proper context with the writer. A human label means
            the text is likely human-written; authorship is not guaranteed.
          </p>
          <p className="mt-2">
            This is experimental! Do not use for actual proof in any
            circumstances. Do not use the score as the sole basis for an
            academic integrity decision nor for any decision that might have
            consequences.
          </p>
        </div>
      ) : null}
    </div>
  );
}
