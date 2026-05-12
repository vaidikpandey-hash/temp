import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
        // Status variants
        approved:
          "border-success/20 bg-success/10 text-success",
        denied:
          "border-destructive/20 bg-destructive/10 text-destructive",
        pending:
          "border-warning/20 bg-warning/10 text-warning",
        review:
          "border-info/20 bg-info/10 text-info",
        // Confidence variants
        confidenceHigh:
          "border-success/20 bg-success/10 text-success",
        confidenceMedium:
          "border-warning/20 bg-warning/10 text-warning",
        confidenceLow:
          "border-destructive/20 bg-destructive/10 text-destructive",
        // Document type
        docType:
          "border-accent/20 bg-accent/10 text-accent",
        // Gold/highlight
        gold:
          "border-gold/20 bg-gold/10 text-gold",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
