import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-[11px] border border-white/[0.13] bg-white/[0.045] px-3.5 py-2 text-sm text-foreground backdrop-blur-md transition-colors outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[#9da3b4] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:border-[#ffd500] focus-visible:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25",
        "aria-invalid:border-red-500/70 aria-invalid:ring-red-500/20",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
