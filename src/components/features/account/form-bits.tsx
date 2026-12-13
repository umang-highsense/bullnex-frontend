"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff, Plus, X } from "lucide-react";
import { Button, Input, Tooltip, type InputProps } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Number input that ignores the mouse wheel (no accidental changes while scrolling). */
export const NumInput = forwardRef<HTMLInputElement, Omit<InputProps, "type">>(function NumInput(
  { onWheel, inputMode = "decimal", ...props },
  ref,
) {
  return (
    <Input
      ref={ref}
      type="number"
      inputMode={inputMode}
      onWheel={(e) => {
        e.currentTarget.blur();
        onWheel?.(e);
      }}
      {...props}
    />
  );
});

/** Password input with a show/hide eye button. */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, "type" | "rightSlot">>(
  function PasswordInput(props, ref) {
    const [show, setShow] = useState(false);
    return (
      <Input
        ref={ref}
        type={show ? "text" : "password"}
        rightSlot={
          <Tooltip content={show ? "Hide password" : "Show password"}>
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
              aria-pressed={show}
              className="flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-fg"
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </Tooltip>
        }
        {...props}
      />
    );
  },
);

/** Small "x" button for removing a repeatable row. */
export function RemoveRowButton({ onClick, label, className }: { onClick: () => void; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex", className)}>
      <Tooltip content={label}>
        <Button variant="ghost" size="icon-sm" onClick={onClick} aria-label={label} className="text-muted hover:bg-danger-soft hover:text-danger">
          <X />
        </Button>
      </Tooltip>
    </span>
  );
}

/** Dashed "+ Add row" button under a repeater. */
export function AddRowButton({
  onClick,
  children,
  disabled,
  className,
}: {
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong py-2 text-sm font-medium text-muted transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
        className,
      )}
    >
      <Plus />
      {children}
    </button>
  );
}

/** Small uppercase heading inside a card body. */
export function SubHeading({ children, action, className }: { children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">{children}</h4>
      {action}
    </div>
  );
}
