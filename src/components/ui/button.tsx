import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94B7F]/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#D94B7F] text-white shadow-sm hover:bg-[#BF3668] active:scale-[0.98]",
        outline:
          "border border-[#CFD5DC] bg-white text-[#24181E] hover:border-[#D94B7F] hover:text-[#9E2A55] hover:bg-[#FFF8FA]",
        blush:
          "bg-[#FCEEF3] text-[#9E2A55] border border-[#F0B4CA]/60 hover:bg-[#F8D8E4]",
        ghost:
          "text-[#4A3740] hover:bg-[#FCEEF3] hover:text-[#9E2A55]",
        danger:
          "bg-rose-600 text-white hover:bg-rose-700",
        dark:
          "bg-[#24181E] text-white hover:bg-[#3A2831]",
      },
      size: {
        sm: "h-8 px-3.5 text-xs",
        md: "h-10 px-5 text-sm",
        lg: "h-12 px-7 text-sm font-semibold tracking-wide",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = "Button";
