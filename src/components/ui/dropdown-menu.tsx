"use client";

import { useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover } from "./popover";

export interface MenuItem {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  tone?: "default" | "danger";
  /** Draw a divider above this item. */
  separator?: boolean;
  disabled?: boolean;
}

/** Action menu. Default trigger is a "..." icon button (row actions). */
export function DropdownMenu({
  items,
  trigger,
  align = "end",
  label = "Actions",
  className,
}: {
  items: MenuItem[];
  trigger?: React.ReactNode;
  align?: "start" | "end";
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <div className={cn("relative inline-block", className)}>
      <button
        ref={anchorRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={trigger ? undefined : label}
        className={cn(
          !trigger &&
            "flex size-8 items-center justify-center rounded-lg text-muted transition-all duration-150 hover:bg-subtle hover:text-fg active:scale-95",
          open && !trigger && "bg-subtle text-fg",
        )}
      >
        {trigger ?? <MoreHorizontal className="size-4" />}
      </button>
      <Popover anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} width="auto" align={align}>
        <div role="menu" className="min-w-44 p-1">
          {items.map((item) => (
            <div key={item.label}>
              {item.separator && <div className="my-1 h-px bg-line" />}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  item.onClick?.();
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors disabled:opacity-40 [&_svg]:size-4",
                  item.tone === "danger" ? "text-danger hover:bg-danger-soft" : "text-fg hover:bg-subtle",
                )}
              >
                {item.icon}
                {item.label}
              </button>
            </div>
          ))}
        </div>
      </Popover>
    </div>
  );
}
