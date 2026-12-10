import { cn } from "@/utils/cn";

type ScoreRingTone = "green" | "red" | "neutral";

const ringColors: Record<ScoreRingTone, string> = {
  green: "#2f7d5d",
  red: "#b42318",
  neutral: "#cfcfc8",
};

const textColors: Record<ScoreRingTone, string> = {
  green: "text-[#2f7d5d]",
  red: "text-[#b42318]",
  neutral: "text-[#9a9a94]",
};

export function ScoreRing({
  label,
  tone = "green",
}: {
  label: string;
  tone?: ScoreRingTone;
}) {
  const color = ringColors[tone];

  return (
    <div
      className="grid h-[88px] w-[88px] shrink-0 place-items-center rounded-full p-[4px]"
      style={{
        background: `conic-gradient(${color} 0deg 360deg)`,
      }}
    >
      <div className="grid h-full w-full place-items-center rounded-full bg-[#f7fbf8]">
        <span
          className={cn(
            "text-[14px] font-semibold tracking-[-0.02em]",
            textColors[tone],
          )}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
