import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "primary" | "success" | "danger" | "warning" | "info";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-subtle text-muted",
  primary: "bg-primary-soft text-primary",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
};

export function Badge({
  tone = "neutral",
  dot,
  className,
  children,
}: {
  tone?: BadgeTone;
  /** Small coloured dot before the text. */
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** Common status words mapped to a tone, so every screen colours them the same way. */
const statusTone: Record<string, BadgeTone> = {
  active: "success",
  approved: "success",
  executed: "success",
  completed: "success",
  open: "info",
  pending: "warning",
  inactive: "neutral",
  closed: "neutral",
  blocked: "danger",
  banned: "danger",
  rejected: "danger",
  cancelled: "danger",
  failed: "danger",
  buy: "success",
  sell: "danger",
  credit: "success",
  debit: "danger",
  cr: "success",
  dr: "danger",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={statusTone[status.toLowerCase()] ?? "neutral"} dot className={className}>
      {status}
    </Badge>
  );
}
