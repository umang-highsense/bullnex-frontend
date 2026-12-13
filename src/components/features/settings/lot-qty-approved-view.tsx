"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Badge, Button, Tabs, formatDate, type Column } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { MARKET_OPTIONS, approvedScripts, type ApprovedScript, type FormValues } from "@/lib/mock/settings";
import { cn } from "@/lib/utils";
import type { FieldDef } from "./form-fields";
import { SettingsListView } from "./settings-list-view";

const filters: FieldDef[] = [
  { name: "market", label: "Segment", type: "select", options: MARKET_OPTIONS, placeholder: "All segments" },
  { name: "script", label: "Script Name", type: "text", placeholder: "Search script" },
  { name: "expiry", label: "Expiry Between", type: "daterange", placeholder: "Any expiry" },
];

const match = (r: ApprovedScript, f: FormValues) => {
  const [from, to] = Array.isArray(f.expiry) ? f.expiry : ["", ""];
  const q = typeof f.script === "string" ? f.script.toLowerCase() : "";
  return (
    (!f.market || r.segment === f.market) &&
    (!q || r.scriptName.toLowerCase().includes(q)) &&
    (!from || r.expiryDate >= from) &&
    (!to || r.expiryDate <= to)
  );
};

export function LotQtyApprovedView() {
  const toast = useToast();
  const [rows, setRows] = useState(approvedScripts);
  const [tab, setTab] = useState("all");
  const [selected, setSelected] = useState<(string | number)[]>([]);

  const setApproved = (ids: (string | number)[], approved: boolean) => {
    setRows((list) => list.map((r) => (ids.includes(r.id) ? { ...r, approved } : r)));
  };

  const toggle = (r: ApprovedScript) => {
    setApproved([r.id], !r.approved);
    toast({ title: r.approved ? "Script disapproved" : "Script approved", description: r.scriptName, tone: r.approved ? "error" : "success" });
  };

  const bulk = (approved: boolean) => {
    setApproved(selected, approved);
    toast({ title: approved ? "Scripts approved" : "Scripts disapproved", description: `${selected.length} selected scripts updated` });
    setSelected([]);
  };

  const columns: Column<ApprovedScript>[] = [
    { key: "segment", header: "Segment", sortable: true, cell: (r) => <Badge tone="primary">{r.segment}</Badge> },
    { key: "scriptName", header: "Script Name", sortable: true, cell: (r) => <span className="font-medium text-fg">{r.scriptName}</span> },
    { key: "endDate", header: "End Date", sortable: true, cell: (r) => formatDate(r.endDate) },
    { key: "expiryDate", header: "Expiry Date", sortable: true, cell: (r) => formatDate(r.expiryDate) },
    { key: "expiryFormat", header: "Expiry Format", className: "font-mono text-xs text-muted" },
    { key: "lotSize", header: "Lot Size", align: "right", sortable: true, className: "tabular-nums" },
    {
      key: "approved",
      header: "Status",
      accessor: (r) => (r.approved ? "Approved" : "Disapproved"),
      cell: (r) => (
        <button
          type="button"
          onClick={() => toggle(r)}
          aria-label={`${r.approved ? "Disapprove" : "Approve"} ${r.scriptName}`}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-200",
            r.approved ? "bg-success-soft text-success hover:bg-success/20" : "bg-danger-soft text-danger hover:bg-danger/20",
          )}
        >
          {r.approved ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
          {r.approved ? "Approved" : "Disapproved"}
        </button>
      ),
    },
  ];

  return (
    <SettingsListView
      section="Admin Side"
      title="Set Master Wise Lot Qty Approved"
      description="New and removed scripts waiting for approval. Click a status to switch it."
      filters={filters}
      filterCols={3}
      match={match}
      rows={rows}
      columns={columns}
      rowKey={(r) => r.id}
      tableTitle="Scripts"
      postFilter={(r) => tab === "all" || (tab === "approved" ? r.approved : !r.approved)}
      selectable
      selected={selected}
      onSelectedChange={setSelected}
      tableActions={
        selected.length > 0 && (
          <div className="flex animate-fade-in flex-wrap gap-2">
            <Button size="sm" variant="success" onClick={() => bulk(true)}>
              <CheckCircle2 />
              Approve ({selected.length})
            </Button>
            <Button size="sm" variant="danger" onClick={() => bulk(false)}>
              <XCircle />
              Disapprove
            </Button>
          </div>
        )
      }
      toolbar={(filtered) => (
        <Tabs
          variant="pill"
          value={tab}
          onChange={setTab}
          items={[
            { value: "all", label: "All", count: filtered.length },
            { value: "approved", label: "Approved", count: filtered.filter((r) => r.approved).length },
            { value: "disapproved", label: "Disapproved", count: filtered.filter((r) => !r.approved).length },
          ]}
        />
      )}
      tableKey={tab}
      exportName="approved-scripts"
      exportRow={(r) => ({
        Segment: r.segment,
        "Script Name": r.scriptName,
        "End Date": r.endDate,
        "Expiry Date": r.expiryDate,
        "Expiry Format": r.expiryFormat,
        "Lot Size": r.lotSize,
        Status: r.approved ? "Approved" : "Disapproved",
      })}
    />
  );
}
