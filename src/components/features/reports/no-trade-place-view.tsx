"use client";

import { BellRing, CalendarX2, Clock, Wallet } from "lucide-react";
import { Badge, Button, TotalsRow, type Column } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { personName } from "@/lib/mock/finance";
import { noTradeRows, type NoTradeRow } from "@/lib/mock/reports";
import { formatAmount, formatDateTime } from "@/lib/utils";
import { brokerFilter, clientCodeFilter, masterFilter, matchesClient, valanFilter } from "./filter-presets";
import { CrDr, PersonCell, sum } from "./report-kit";
import { fv, ReportScreen, type FilterDef } from "./report-screen";

const filters: FilterDef[] = [valanFilter, masterFilter, brokerFilter, clientCodeFilter];

const idleTone = (d: number) => (d > 30 ? "danger" : d > 14 ? "warning" : "neutral");

export function NoTradePlaceView() {
  const toast = useToast();

  const columns: Column<NoTradeRow>[] = [
    { key: "code", header: "Client", sortable: true, accessor: (r) => `${r.code} ${personName(r.code)}`, cell: (r) => <PersonCell code={r.code} /> },
    { key: "master", header: "Master", accessor: (r) => personName(r.master), cell: (r) => <span className="text-muted">{personName(r.master)}</span> },
    { key: "broker", header: "Broker", accessor: (r) => personName(r.broker), cell: (r) => <span className="text-muted">{personName(r.broker)}</span> },
    { key: "lastTrade", header: "Last Trade", sortable: true, cell: (r) => formatDateTime(r.lastTrade) },
    { key: "daysIdle", header: "Idle", align: "center", sortable: true, cell: (r) => <Badge tone={idleTone(r.daysIdle)}>{r.daysIdle} days</Badge> },
    { key: "balance", header: "Balance", align: "right", sortable: true, cell: (r) => <CrDr value={r.balance} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toast({ title: "Reminder sent", description: `${personName(r.code)} was notified to resume trading` })}
        >
          <BellRing />
          Remind
        </Button>
      ),
    },
  ];

  return (
    <ReportScreen
      title="No Trade Place"
      description="Clients who did not place a single trade in the selected valan."
      section="Reports"
      data={noTradeRows}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterFn={(r, v) => {
        const valan = fv.str(v, "valan");
        return (!valan || r.valan === valan) && matchesClient(r.code, v);
      }}
      selectable
      stats={(rows) => {
        const idle = rows.length ? Math.round(sum(rows, (r) => r.daysIdle) / rows.length) : 0;
        return [
          { label: "Clients Without Trades", value: String(rows.length), icon: <CalendarX2 />, tone: "warning" },
          { label: "Average Idle", value: `${idle} days`, icon: <Clock />, tone: "info" },
          { label: "Idle 30+ Days", value: String(rows.filter((r) => r.daysIdle > 30).length), icon: <CalendarX2 />, tone: "danger" },
          { label: "Balance Held", value: formatAmount(sum(rows, (r) => r.balance)), icon: <Wallet />, tone: "primary" },
        ];
      }}
      tableTitle={(v) => fv.str(v, "valan") || "All valans"}
      searchPlaceholder="Search client..."
      footer={(rows) => (
        <TotalsRow
          leadingEmpty={1}
          aligns={["left", "left", "left", "left", "center", "right", "right"]}
          cells={[`Total (${rows.length})`, "", "", "", "", <CrDr key="b" value={sum(rows, (r) => r.balance)} />, ""]}
        />
      )}
    />
  );
}
