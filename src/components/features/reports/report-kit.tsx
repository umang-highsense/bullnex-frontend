"use client";

import { Download, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { buttonVariants, DropdownMenu, formatDate } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { personName } from "@/lib/mock/finance";
import { cn, formatAmount } from "@/lib/utils";

/* ---------------- Number / text cells ---------------- */

/** Signed balance as "1,23,456.00 Cr" (green) / "1,23,456.00 Dr" (red). Positive = Cr. */
export function CrDr({ value, className }: { value: number; className?: string }) {
  if (Math.abs(value) < 0.005) return <span className={cn("text-muted tabular-nums", className)}>0.00</span>;
  const cr = value > 0;
  return (
    <span className={cn("font-medium tabular-nums", cr ? "text-success" : "text-danger", className)}>
      {formatAmount(Math.abs(value))} <span className="text-xs">{cr ? "Cr" : "Dr"}</span>
    </span>
  );
}

/** Plain amount. tone "cr"/"dr" colours it, "signed" colours by sign; zero shows muted dash. */
export function Amount({
  value,
  tone,
  className,
}: {
  value: number;
  tone?: "cr" | "dr" | "signed";
  className?: string;
}) {
  if (value === 0 && tone !== "signed") return <span className="text-faint">–</span>;
  const colour =
    tone === "cr" ? "text-success" : tone === "dr" ? "text-danger" : tone === "signed" ? (value > 0 ? "text-success" : value < 0 ? "text-danger" : "text-muted") : "";
  return <span className={cn("tabular-nums", colour, className)}>{formatAmount(value)}</span>;
}

/** Code on top, name below. */
export function PersonCell({ code, name }: { code: string; name?: string }) {
  return (
    <div className="min-w-0">
      <p className="font-medium text-fg">{name ?? personName(code)}</p>
      <p className="text-xs text-muted">{code}</p>
    </div>
  );
}

/** "2026-12-10 10:42:15" -> "10 Dec 2026, 10:42:15" */
export function formatDateTime(s: string) {
  if (!s) return "";
  const [d, t] = s.split(" ");
  return t ? `${formatDate(d)}, ${t}` : formatDate(d);
}

export function DateTimeCell({ value }: { value: string }) {
  if (!value) return <span className="text-faint">–</span>;
  const [d, t] = value.split(" ");
  return (
    <div>
      <p className="text-fg">{formatDate(d)}</p>
      {t && <p className="text-xs text-muted tabular-nums">{t}</p>}
    </div>
  );
}

export const sum = <T,>(rows: T[], fn: (r: T) => number) => rows.reduce((s, r) => s + fn(r), 0);

/* ---------------- Export menu ---------------- */

/** "Export" dropdown with PDF / Excel / Print. Static UI: each choice shows a toast. */
export function ExportMenu({ title, count, label = "Export" }: { title: string; count?: number; label?: string }) {
  const toast = useToast();
  const what = count != null ? `${count} record${count === 1 ? "" : "s"}` : title;
  return (
    <DropdownMenu
      align="end"
      trigger={
        <span className={buttonVariants({ variant: "outline" })}>
          <Download />
          {label}
        </span>
      }
      items={[
        {
          label: "Export as PDF",
          icon: <FileText />,
          onClick: () => toast({ title: "PDF ready", description: `${title} · ${what} exported to PDF` }),
        },
        {
          label: "Export as Excel",
          icon: <FileSpreadsheet />,
          onClick: () => toast({ title: "Excel ready", description: `${title} · ${what} exported to .xlsx` }),
        },
        {
          label: "Print",
          icon: <Printer />,
          separator: true,
          onClick: () => toast({ title: "Sent to printer", description: `${title} · ${what}`, tone: "info" }),
        },
      ]}
    />
  );
}
