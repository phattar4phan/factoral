import { List } from "@phosphor-icons/react";

type TopBarProps = {
  title: string;
  onOpenSidebar: () => void;
};

export function TopBar({ title, onOpenSidebar }: TopBarProps) {
  return (
    <header className="flex h-[60px] shrink-0 items-center gap-3 border-b border-[#e3e3df] bg-[#f4f4f1] px-4 md:h-[68px] md:gap-6 md:px-6">
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Open navigation"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#3b3b37] shadow-sm md:hidden"
      >
        <List size={19} weight="bold" />
      </button>

      <p className="min-w-0 truncate text-[12px] font-medium tracking-[-0.01em] text-[#373735] md:text-[13px]">
        {title}
      </p>
    </header>
  );
}
