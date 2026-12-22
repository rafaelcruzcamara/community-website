import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-[0.72rem] font-medium whitespace-nowrap transition-colors [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default:
          "bg-[#ffd500]/16 text-[#ffd500] border-[#ffd500]/32 backdrop-blur-md",
        secondary:
          "bg-white/[0.08] text-[#d5d9e6] border-white/[0.12] backdrop-blur-md",
        success:
          "bg-emerald-500/16 text-emerald-200 border-emerald-400/30 backdrop-blur-md",
        destructive:
          "bg-red-500/16 text-red-200 border-red-400/30 backdrop-blur-md",
        outline:
          "border-white/18 text-[#d5d9e6] bg-white/[0.03] backdrop-blur-md",
        ghost: "text-muted-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
