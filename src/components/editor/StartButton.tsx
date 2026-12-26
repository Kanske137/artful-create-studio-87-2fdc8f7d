// Den stora startknappen överst på tavlan. Panelfliken räcker inte som ingång:
// på mobilen ligger den under tavlan, och många hittade aldrig dit.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  icon: ReactNode;
  title: string;
  hint: string;
  onClick: () => void;
  /** Lite längre ned, när tavlans rubrik står överst. */
  low?: boolean;
  children?: ReactNode;
}

export function StartButton({ icon, title, hint, onClick, low, children }: Props) {
  return (
    <div className={cn("absolute inset-x-0 top-0 z-20 flex justify-center pointer-events-none", low ? "pt-32 md:pt-44" : "pt-6 md:pt-8")}>
      {children}
      <button
        type="button"
        onClick={onClick}
        className="pointer-events-auto flex flex-col items-center gap-0.5 rounded-2xl bg-primary px-6 py-3 text-primary-foreground shadow-lg ring-1 ring-black/10 transition-transform hover:scale-[1.03] active:scale-[0.98]"
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          {icon}
          {title}
        </span>
        <span className="text-[11px] opacity-90">{hint}</span>
      </button>
    </div>
  );
}
