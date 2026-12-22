import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type GlassIconTone =
  | "gold"
  | "blue"
  | "emerald"
  | "coral"
  | "violet"
  | "neutral";

export type GlassIconSize = "xs" | "sm" | "md" | "lg";

const BACK_GRADIENT: Record<GlassIconTone, string> = {
  gold: "from-[#ffd500] to-[#f59e0b]",
  blue: "from-[#60a5fa] to-[#2563eb]",
  emerald: "from-[#34d399] to-[#059669]",
  coral: "from-[#fb923c] to-[#f43f5e]",
  violet: "from-[#c084fc] to-[#7c3aed]",
  neutral: "from-[#94a3b8] to-[#475569]",
};

const SIZE_CLASSES: Record<
  GlassIconSize,
  {
    wrapper: string;
    back: string;
    front: string;
    icon: string;
  }
> = {
  xs: {
    wrapper: "size-6",
    back: "size-[18px] rounded-[6px] translate-x-[3px] -translate-y-[2px]",
    front: "size-[19px] rounded-[6px] -translate-x-[2px] translate-y-[2px]",
    icon: "size-2.5",
  },
  sm: {
    wrapper: "size-9",
    back: "size-6 rounded-[8px] translate-x-[4px] -translate-y-[3px]",
    front: "size-7 rounded-[9px] -translate-x-[2px] translate-y-[2px]",
    icon: "size-3.5",
  },
  md: {
    wrapper: "size-11",
    back: "size-8 rounded-[10px] translate-x-[5px] -translate-y-[4px]",
    front: "size-9 rounded-[11px] -translate-x-[3px] translate-y-[3px]",
    icon: "size-4",
  },
  lg: {
    wrapper: "size-14",
    back: "size-10 rounded-[13px] translate-x-[6px] -translate-y-[5px]",
    front: "size-11 rounded-[14px] -translate-x-[3px] translate-y-[3px]",
    icon: "size-5",
  },
};

export function GlassIcon({
  icon: Icon,
  tone = "gold",
  size = "md",
  className,
  iconClassName,
}: {
  icon: LucideIcon;
  tone?: GlassIconTone;
  size?: GlassIconSize;
  className?: string;
  iconClassName?: string;
}) {
  const dims = SIZE_CLASSES[size];

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center select-none",
        dims.wrapper,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute -rotate-[9deg] bg-gradient-to-br opacity-95 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.55)]",
          dims.back,
          BACK_GRADIENT[tone],
        )}
      />
      <span
        className={cn(
          "relative z-10 inline-flex items-center justify-center border border-white/40 bg-white/[0.2] text-white backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),0_4px_12px_rgba(0,0,0,0.28)]",
          dims.front,
        )}
      >
        <Icon
          className={cn(
            dims.icon,
            "drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]",
            iconClassName,
          )}
          strokeWidth={2.2}
          aria-hidden="true"
        />
      </span>
    </span>
  );
}
