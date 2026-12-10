"use client";

import type { Icon } from "@phosphor-icons/react";
import { GearSix, Plus, X } from "@phosphor-icons/react";
import { cn } from "@/utils/cn";

type NavItem = {
  label: string;
  icon: Icon;
};

const primaryItems: NavItem[] = [{ label: "New Scan", icon: Plus }];

const utilityItems: NavItem[] = [{ label: "Settings", icon: GearSix }];

function FactoralMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      role="img"
      aria-label="Factoral"
    >
      <rect width="96" height="96" rx="21" fill="#242424" />
      <rect x="29" y="24" width="12" height="48" fill="#f3f3f0" />
      <rect x="29" y="24" width="28" height="12" fill="#f3f3f0" />
      <rect x="29" y="44" width="25" height="12" fill="#f3f3f0" />
      <rect x="62" y="23.5" width="13" height="13" rx="2" fill="#a5dfc6" />
    </svg>
  );
}

type DesktopNavItemProps = NavItem & {
  active: boolean;
  onClick: () => void;
};

function DesktopNavItem({
  icon: IconComponent,
  label,
  active,
  onClick,
}: DesktopNavItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className="group flex w-full flex-col items-center gap-1 rounded-2xl py-1 text-[10px] leading-tight transition-colors"
    >
      <span
        className={cn(
          "grid h-10 w-10 place-items-center rounded-2xl transition-all",
          active
            ? "bg-white text-[#3478f6] shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
            : "text-[#6d6d68] group-hover:bg-white/70 group-hover:text-[#30302e]",
        )}
      >
        <IconComponent size={21} weight={active ? "fill" : "regular"} />
      </span>
      <span
        className={cn(
          "max-w-[76px] text-center text-[9px] leading-[1.15]",
          active
            ? "font-semibold text-[#252523]"
            : "font-medium text-[#6d6d68]",
        )}
      >
        {label}
      </span>
    </button>
  );
}

type SidebarProps = {
  activeItem: string;
  mobileOpen: boolean;
  onClose: () => void;
  onSelect: (label: string) => void;
};

export function Sidebar({
  activeItem,
  mobileOpen,
  onClose,
  onSelect,
}: SidebarProps) {
  const select = (label: string) => {
    onSelect(label);
    onClose();
  };

  return (
    <>
      <aside className="hidden w-[88px] shrink-0 flex-col items-center overflow-y-auto border-r border-[#e3e3df] bg-[#f1f1ee] px-2 py-3 md:flex">
        <FactoralMark className="h-12 w-12 shrink-0" />

        <nav className="mt-4 flex w-full flex-col items-center gap-0.5">
          {primaryItems.map((item) => (
            <DesktopNavItem
              key={item.label}
              {...item}
              active={activeItem === item.label}
              onClick={() => onSelect(item.label)}
            />
          ))}
        </nav>

        <div className="mt-auto w-full shrink-0 pt-2">
          <div className="mb-2 w-full border-t border-[#d8d8d2]" />
          <div className="flex w-full flex-col items-center gap-0.5">
            {utilityItems.map((item) => (
              <DesktopNavItem
                key={item.label}
                {...item}
                active={activeItem === item.label}
                onClick={() => onSelect(item.label)}
              />
            ))}
          </div>
        </div>
      </aside>

      <div
        className={cn(
          "fixed inset-0 z-50 md:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className={cn(
            "absolute inset-0 bg-black/25 transition-opacity",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
        />

        <aside
          className={cn(
            "absolute inset-y-0 left-0 flex w-[282px] flex-col bg-[#f1f1ee] p-4 shadow-2xl transition-transform duration-200",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FactoralMark className="h-10 w-10 shrink-0" />
              <span className="text-sm font-semibold tracking-[-0.01em]">
                Factoral
              </span>
            </div>
            <button
              type="button"
              aria-label="Close menu"
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-full text-[#5f5f5a] hover:bg-white/70"
            >
              <X size={19} />
            </button>
          </div>

          <nav className="mt-6 flex flex-col gap-1">
            {primaryItems.map((item) => {
              const IconComponent = item.icon;
              const active = activeItem === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => select(item.label)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium transition-colors",
                    active
                      ? "bg-white text-[#242422] shadow-sm"
                      : "text-[#5f5f5a] hover:bg-white/60",
                  )}
                >
                  <IconComponent
                    size={20}
                    weight={active ? "fill" : "regular"}
                    className={active ? "text-[#3478f6]" : ""}
                  />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto flex flex-col gap-1 border-t border-[#deded8] pt-3">
            {utilityItems.map((item) => {
              const IconComponent = item.icon;
              const active = activeItem === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => select(item.label)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium transition-colors",
                    active
                      ? "bg-white text-[#242422] shadow-sm"
                      : "text-[#5f5f5a] hover:bg-white/60",
                  )}
                >
                  <IconComponent size={20} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </>
  );
}
