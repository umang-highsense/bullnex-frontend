"use client";

import { useState } from "react";
import { ArrowRight, History, PencilLine, ShieldCheck, Users } from "lucide-react";
import { Badge, Button, KeyValue, Modal, TabPanel, Tabs, Tooltip, type Column } from "@/components/ui";
import { DateTimeCell, formatDateTime, PersonCell } from "@/components/features/reports/report-kit";
import { clientCodeFilter, clientFilter, dateRangeFilter, matchesClient } from "@/components/features/reports/filter-presets";
import { fv, inRange, ReportScreen, type FilterDef } from "@/components/features/reports/report-screen";
import { ADMIN_USERS, personLabel } from "@/lib/mock/finance";
import { userEditLogs, type UserEditLog } from "@/lib/mock/logs";
import { cn } from "@/lib/utils";

type DiffTab = "diff" | "old" | "new";

const filters: FilterDef[] = [
  clientFilter,
  { kind: "select", key: "by", label: "Changed By", options: ADMIN_USERS, placeholder: "Anyone" },
  dateRangeFilter(),
  clientCodeFilter,
];

export function UserEditLogsView() {
  const [open, setOpen] = useState<{ log: UserEditLog; tab: DiffTab } | null>(null);

  const columns: Column<UserEditLog>[] = [
    { key: "client", header: "Client", sortable: true, cell: (r) => <PersonCell code={r.client} /> },
    {
      key: "changes",
      header: "Change Logs",
      accessor: (r) => r.changes.map((c) => c.field).join(", "),
      cell: (r) => (
        <div className="flex max-w-xs flex-wrap gap-1">
          {r.changes.map((c) => (
            <Badge key={c.field} tone="primary">
              {c.field}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: "values",
      header: "Values",
      cell: (r) => (
        <div className="flex gap-1.5">
          <Tooltip content="Values before the change">
            <Button size="sm" variant="outline" onClick={() => setOpen({ log: r, tab: "old" })}>
              Old
            </Button>
          </Tooltip>
          <Tooltip content="Values after the change">
            <Button size="sm" variant="secondary" onClick={() => setOpen({ log: r, tab: "new" })}>
              New
            </Button>
          </Tooltip>
        </div>
      ),
    },
    { key: "changedBy", header: "Changed By", sortable: true, cell: (r) => <span className="text-muted">{r.changedBy}</span> },
    { key: "ip", header: "IP Address", cell: (r) => <span className="font-mono text-xs text-muted">{r.ip}</span> },
    { key: "dateTime", header: "Date Time", sortable: true, cell: (r) => <DateTimeCell value={r.dateTime} /> },
  ];

  const log = open?.log;

  return (
    <ReportScreen
      title="User Edit Logs"
      description="Who changed which client settings, with old and new values."
      section="Log"
      data={userEditLogs}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterFn={(r, v) => {
        const by = fv.str(v, "by");
        return (!by || r.changedBy === by) && inRange(r.dateTime, fv.range(v, "dates")) && matchesClient(r.client, v);
      }}
      stats={(rows) => [
        { label: "Edits", value: String(rows.length), icon: <History />, tone: "info" },
        { label: "Fields Changed", value: String(rows.reduce((s, r) => s + r.changes.length, 0)), icon: <PencilLine />, tone: "primary" },
        { label: "Clients Affected", value: String(new Set(rows.map((r) => r.client)).size), icon: <Users />, tone: "warning" },
        { label: "Editors", value: String(new Set(rows.map((r) => r.changedBy)).size), icon: <ShieldCheck />, tone: "success" },
      ]}
      searchPlaceholder="Search client, field, IP..."
    >
      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        size="lg"
        title="Change details"
        description={log ? `${personLabel(log.client)} · ${formatDateTime(log.dateTime)}` : undefined}
        footer={<Button onClick={() => setOpen(null)}>Close</Button>}
      >
        {log && open && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-x-6 rounded-xl border border-line bg-subtle/50 px-4 py-1 sm:grid-cols-2">
              <KeyValue label="Changed by" value={log.changedBy} />
              <KeyValue label="IP address" value={<span className="font-mono text-xs">{log.ip}</span>} />
            </div>
            <Tabs
              value={open.tab}
              onChange={(t) => setOpen({ log, tab: t as DiffTab })}
              items={[
                { value: "diff", label: "Diff", count: log.changes.length },
                { value: "old", label: "Old values" },
                { value: "new", label: "New values" },
              ]}
            />
            <TabPanel value={open.tab}>
              {open.tab === "diff" ? (
                <ul className="space-y-2">
                  {log.changes.map((c) => (
                    <li key={c.field} className="rounded-xl border border-line p-3">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{c.field}</p>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <span className="flex-1 rounded-md bg-danger-soft px-2.5 py-1.5 text-sm text-danger line-through decoration-danger/60">
                          {c.old}
                        </span>
                        <ArrowRight className="hidden size-4 shrink-0 text-faint sm:block" aria-hidden />
                        <span className="flex-1 rounded-md bg-success-soft px-2.5 py-1.5 text-sm font-medium text-success">{c.new}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="divide-y divide-line rounded-xl border border-line">
                  {log.changes.map((c) => (
                    <KeyValue
                      key={c.field}
                      className="px-4"
                      label={c.field}
                      value={
                        <span className={cn(open.tab === "old" ? "text-danger" : "text-success")}>
                          {open.tab === "old" ? c.old : c.new}
                        </span>
                      }
                    />
                  ))}
                </div>
              )}
            </TabPanel>
          </div>
        )}
      </Modal>
    </ReportScreen>
  );
}
