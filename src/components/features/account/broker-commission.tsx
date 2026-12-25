"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Badge, Button, Drawer, FloatingField } from "@/components/ui";
import { Avatar } from "@/components/features/users/account-list-view";
import type { BrokerCommission, CommissionRow } from "@/lib/mock/accounts";
import { cn } from "@/lib/utils";
import { NumInput } from "./form-bits";
import { ScriptSettingsBody, type ScriptField } from "./script-settings";

interface BrokerCommissionRowProps {
  segment: string;
  /** "B-2001 · Hardik Joshi" */
  label: string;
  value: BrokerCommission;
  onChange: (patch: Partial<BrokerCommission>) => void;
  scripts: { value: string; label: string }[];
  fields: ScriptField<CommissionRow>[];
  makeRow: (values: Record<string, string>) => CommissionRow;
  /** Unit inside the Delivery / Intraday inputs (% or a currency sign). */
  unit: { rightSlot?: React.ReactNode; leftIcon?: React.ReactNode };
}

/** One linked broker: a compact summary row; "Set commission" opens a side panel with all of it. */
export function BrokerCommissionRow({ segment, label, value, onChange, scripts, fields, makeRow, unit }: BrokerCommissionRowProps) {
  const [open, setOpen] = useState(false);
  const name = label.split("·").pop()?.trim() || label;
  const set = value.delivery !== "" || value.intraday !== "";
  const summary = set ? `Delivery ${value.delivery || "0"} · Intraday ${value.intraday || "0"}` : "Commission not set";

  return (
    <>
      <div className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 transition-colors hover:border-line-strong">
        <Avatar name={name} className="size-8 text-[11px]" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg">{label}</p>
          <p className={cn("flex items-center gap-1.5 truncate text-xs", set ? "text-muted" : "text-faint")}>
            {summary}
            {value.rows.length > 0 && <Badge tone="primary">{value.rows.length} script{value.rows.length === 1 ? "" : "s"}</Badge>}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className="shrink-0">
          <SlidersHorizontal />
          Set commission
        </Button>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title={`${segment} · ${label}`} description="What this broker earns in this market." footer={<Button onClick={() => setOpen(false)}>Done</Button>}>
        <div className="space-y-6">
          <section className="space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">Commission</p>
            <div className="grid grid-cols-2 gap-3">
              <FloatingField label="Delivery">
                <NumInput min={0} placeholder="0" {...unit} value={value.delivery} onChange={(e) => onChange({ delivery: e.target.value })} />
              </FloatingField>
              <FloatingField label="Intraday">
                <NumInput min={0} placeholder="0" {...unit} value={value.intraday} onChange={(e) => onChange({ intraday: e.target.value })} />
              </FloatingField>
            </div>
          </section>
          <section className="space-y-3 border-t border-line pt-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">Per script</p>
              <p className="mt-0.5 text-xs text-muted">Different commission for chosen scripts.</p>
            </div>
            <ScriptSettingsBody scripts={scripts} fields={fields} rows={value.rows} onChange={(rows) => onChange({ rows })} makeRow={makeRow} defaults={{}} />
          </section>
        </div>
      </Drawer>
    </>
  );
}
