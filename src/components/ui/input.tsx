import { forwardRef } from "react";
import { cn } from "@/lib/utils";

/** Base look shared by Input, Select, Textarea and custom dropdown triggers. */
export const controlClass =
  "w-full rounded-lg border border-line-strong bg-surface text-sm text-fg placeholder:text-faint " +
  "transition-[border-color,box-shadow,background-color] duration-150 enabled:hover:border-faint focus:border-primary enabled:focus:border-primary focus:outline-none focus:ring-4 focus:ring-ring " +
  "disabled:cursor-not-allowed disabled:bg-subtle disabled:text-faint " +
  "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/20";

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  /** Icon shown inside the field on the left. */
  leftIcon?: React.ReactNode;
  /** Element shown inside the field on the right (icon, unit, button). */
  rightSlot?: React.ReactNode;
  size?: "sm" | "md";
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { leftIcon, rightSlot, size = "md", invalid, className, ...props },
  ref,
) {
  const height = size === "sm" ? "h-8 text-xs" : "h-10";
  return (
    <div className="relative w-full">
      {leftIcon && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-faint [&_svg]:size-4">
          {leftIcon}
        </span>
      )}
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          controlClass,
          height,
          "px-3",
          leftIcon && "pl-9",
          rightSlot && "pr-10",
          "tabular-nums",
          className,
        )}
        {...props}
      />
      {rightSlot && (
        <span className="absolute inset-y-0 right-2 flex items-center text-faint [&_svg]:size-4">
          {rightSlot}
        </span>
      )}
    </div>
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, rows = 3, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(controlClass, "min-h-20 px-3 py-2.5", className)}
      {...props}
    />
  );
});
