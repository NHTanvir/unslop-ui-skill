import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "../lib/utils";

const buttonStyles = cva(
  "inline-flex items-center gap-2 rounded-md font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50",
  {
    variants: {
      look: { solid: "bg-brand text-white hover:bg-brand-dark", outline: "border border-slate-300 hover:bg-slate-50" },
      size: { sm: "h-8 px-3 text-sm", md: "h-10 px-4" },
    },
    defaultVariants: { look: "solid", size: "md" },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles>;

export function Button({ look, size, className, ...props }: Props) {
  return <button type="button" className={cn(buttonStyles({ look, size }), className)} {...props} />;
}
