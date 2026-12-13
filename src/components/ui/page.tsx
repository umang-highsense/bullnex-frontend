"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Card } from "./card";

/* ---------------- Page header ---------------- */

export interface Crumb {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  /** Breadcrumb trail, e.g. [{label:"User"}, {label:"Master"}]. Home is added automatically. */
  breadcrumbs?: Crumb[];
  /** Primary actions on the right (Add, Export...). */
  actions?: React.ReactNode;
  className?: string;
}

/** Title block at the top of every screen. */
export function PageHeader({ title, description, breadcrumbs, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-1.5 flex flex-wrap items-center gap-1 text-xs text-muted">
            <Link href="/" className="hover:text-fg">
              Home
            </Link>
            {breadcrumbs.map((c, i) => (
              <span key={`${i}-${c.label}`} className="flex items-center gap-1">
                <ChevronRight className="size-3 text-faint" />
                {c.href ? (
                  <Link href={c.href} className="hover:text-fg">
                    {c.label}
                  </Link>
                ) : (
                  <span>{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Vertical spacing between page sections. */
export function PageSection({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("space-y-6", className)} {...props} />;
}

/* ---------------- Filter bar ---------------- */

export interface FilterBarProps {
  /** Filter fields (wrap each in <Field>). */
  children: React.ReactNode;
  onSearch?: () => void;
  onReset?: () => void;
  searchLabel?: string;
  /** Extra buttons next to Search/Reset. */
  extraActions?: React.ReactNode;
  /** Desktop columns for the fields. */
  cols?: 2 | 3 | 4 | 5 | 6;
  /** Start collapsed on mobile (always open on desktop). */
  collapsibleOnMobile?: boolean;
  /** Search in progress: spinner on the Search button. */
  searching?: boolean;
  className?: string;
}

/** Card holding a screen's filters plus Search / Reset buttons. */
export function FilterBar({
  children,
  onSearch,
  onReset,
  searchLabel = "Search",
  extraActions,
  cols = 4,
  collapsibleOnMobile = true,
  searching,
  className,
}: FilterBarProps) {
  const [open, setOpen] = useState(false);
  const colClass = {
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
    5: "lg:grid-cols-5",
    6: "lg:grid-cols-6",
  }[cols];

  return (
    <Card className={cn("p-4 sm:p-5", className)}>
      {collapsibleOnMobile && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between text-sm font-medium text-fg sm:hidden"
          aria-expanded={open}
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-muted" />
            Filters
          </span>
          <ChevronRight className={cn("size-4 text-muted transition-transform", open && "rotate-90")} />
        </button>
      )}
      <div
        data-open={open}
        className={cn(collapsibleOnMobile && "reveal sm:!grid-rows-[1fr] sm:!opacity-100")}
      >
        <div>
        <div className={cn("grid grid-cols-1 gap-4 p-0.5 sm:grid-cols-2", collapsibleOnMobile && "pt-4 sm:pt-0.5", colClass)}>{children}</div>
        {(onSearch || onReset || extraActions) && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
            {extraActions}
            {onReset && (
              <Button variant="outline" onClick={onReset}>
                <RotateCcw />
                Reset
              </Button>
            )}
            {onSearch && (
              <Button onClick={onSearch} loading={searching}>
                {!searching && <Search />}
                {searchLabel}
              </Button>
            )}
          </div>
        )}
        </div>
      </div>
    </Card>
  );
}

/* ---------------- Stat card ---------------- */

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  /** e.g. "+12.4%" with a tone. */
  change?: { value: string; tone: "success" | "danger" | "neutral" };
  hint?: React.ReactNode;
  tone?: "primary" | "success" | "danger" | "warning" | "info";
  /** Makes the whole tile clickable (keyboard accessible). */
  onClick?: () => void;
  /** Shimmer placeholder for the value while it loads. */
  loading?: boolean;
  className?: string;
}

const iconTone = {
  primary: "bg-primary-soft text-primary",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
};

/** KPI tile: label, big number, optional change and icon. */
export function StatCard({ label, value, icon, change, hint, tone = "primary", onClick, loading, className }: StatCardProps) {
  const clickable = onClick
    ? {
        role: "button" as const,
        tabIndex: 0,
        onClick,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        },
      }
    : {};
  return (
    <Card interactive={!!onClick} className={cn("p-4 sm:p-5", onClick && "cursor-pointer", className)} {...clickable}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted">{label}</p>
          {loading ? (
            <span className="mt-1.5 flex h-7 items-center sm:h-8">
              <span className="skeleton block h-5 w-28 rounded-md sm:h-6" />
            </span>
          ) : (
            <p key={String(value)} className="mt-1.5 animate-fade-in truncate text-xl font-semibold tracking-tight text-fg tabular-nums sm:text-2xl">
              {value}
            </p>
          )}
        </div>
        {icon && (
          <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5", iconTone[tone])}>
            {icon}
          </span>
        )}
      </div>
      {(change || hint) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {change && (
            <span
              className={cn(
                "font-medium tabular-nums",
                change.tone === "success" && "text-success",
                change.tone === "danger" && "text-danger",
                change.tone === "neutral" && "text-muted",
              )}
            >
              {change.value}
            </span>
          )}
          {hint && <span className="text-muted">{hint}</span>}
        </div>
      )}
    </Card>
  );
}

/** Label/value pair for summary panels and detail views. */
export function KeyValue({
  label,
  value,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4 py-2 text-sm", className)}>
      <span className="text-muted">{label}</span>
      <span className="font-medium text-fg tabular-nums">{value}</span>
    </div>
  );
}
