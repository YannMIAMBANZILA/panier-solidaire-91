import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Bouton du design system D : 48 px de haut minimum, forme pilule. */
export const buttonVariants = cva(
  "inline-flex min-h-touch items-center justify-center gap-2 rounded-full px-6 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white hover:bg-primary-hover",
        secondary: "border-2 border-primary bg-white text-primary hover:bg-bg",
        destructive: "bg-error text-white hover:opacity-90",
        ghost: "text-primary hover:bg-white",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary" },
  },
);

export type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, block, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonVariants({ variant, block }), className)} {...props} />
  );
}
