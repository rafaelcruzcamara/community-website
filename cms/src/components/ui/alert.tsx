"use client";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-[12px] border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default: "glass-frosted text-foreground",
        success:
          "border-emerald-400/30 bg-emerald-500/12 text-emerald-100 backdrop-blur-md",
        destructive:
          "border-red-400/30 bg-red-500/12 text-red-100 backdrop-blur-md",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Alert({
  floating = false,
  children,
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof alertVariants> & { floating?: boolean }) {
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const [closed, setClosed] = React.useState(false);
  React.useEffect(() => {
    if (floating) setHost(document.getElementById("panel-notices"));
  }, [floating]);
  if (closed) return null;
  const notice = (
    <div
      data-slot="alert"
      role={variant === "success" ? "status" : "alert"}
      aria-atomic="true"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {children}
      {floating && (
        <button
          type="button"
          aria-label="Fechar aviso"
          className="absolute right-0 top-0 grid size-12 place-items-center"
          onClick={() => setClosed(true)}
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
  if (!floating) return notice;
  return host ? createPortal(notice, host) : null;
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "col-start-2 line-clamp-1 min-h-4 font-semibold tracking-tight",
        className,
      )}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 grid justify-items-start gap-1 text-sm opacity-90 [&_p]:leading-relaxed",
        className,
      )}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription };
