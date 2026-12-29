import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex h-10 w-full rounded-xl border border-[#CFD5DC] bg-white px-3.5 py-2 text-sm text-[#24181E] placeholder:text-[#9A8790] transition-colors focus:border-[#D94B7F] focus:outline-none focus:ring-2 focus:ring-[#D94B7F]/15 disabled:cursor-not-allowed disabled:bg-[#F8F9FA]",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[84px] w-full rounded-xl border border-[#CFD5DC] bg-white px-3.5 py-2.5 text-sm text-[#24181E] placeholder:text-[#9A8790] transition-colors focus:border-[#D94B7F] focus:outline-none focus:ring-2 focus:ring-[#D94B7F]/15",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border border-[#CFD5DC] bg-white px-3.5 py-2 text-sm text-[#24181E] transition-colors focus:border-[#D94B7F] focus:outline-none focus:ring-2 focus:ring-[#D94B7F]/15",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export function Label({
  className,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-xs font-semibold tracking-wide text-[#4A3740]", className)}
      {...props}
    >
      {children}
    </label>
  );
}
