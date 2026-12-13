"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Button, DataTable, Modal, StatusBadge, Tabs, type Column } from "@/components/ui";
import { childrenOf, downlineOf, typeLabel, type Account } from "@/lib/mock/users";
import { DownlineButton, LastTrade, NameCell, TypeBadge } from "./account-list-view";

/**
 * Downline of one account: every account below it, with role tabs.
 * Accounts that have their own downline can be opened in place (drill-down with Back).
 */
export function DownlineModal({ account, onClose }: { account: Account | null; onClose: () => void }) {
  return (
    <Modal open={!!account} onClose={onClose} size="xl" title="Downline" description={account ? `${account.name} (${account.loginId}) · ${typeLabel(account.type)}` : undefined}>
      {account && <DownlineBody key={account.id} root={account} />}
    </Modal>
  );
}

function DownlineBody({ root }: { root: Account }) {
  const [stack, setStack] = useState<Account[]>([root]);
  const [tab, setTab] = useState("all");
  const current = stack[stack.length - 1];
  const rows = useMemo(() => downlineOf(current.id), [current]);
  const counts = useMemo(() => new Map(rows.map((r) => [r.id, downlineOf(r.id).length])), [rows]);
  const types = [...new Set(rows.map((r) => r.type))];
  const shown = tab === "all" ? rows : rows.filter((r) => r.type === tab);
  const directIds = new Set(childrenOf(current.id).map((c) => c.id));

  const open = (a: Account) => {
    setStack((s) => [...s, a]);
    setTab("all");
  };

  const columns: Column<Account>[] = [
    { key: "name", header: "Name", sortable: true, accessor: (r) => `${r.name} ${r.loginId}`, cell: (r) => <NameCell account={r} /> },
    { key: "type", header: "Account Type", sortable: true, accessor: (r) => typeLabel(r.type), cell: (r) => <TypeBadge type={r.type} /> },
    {
      key: "parent",
      header: "Direct Upline",
      accessor: (r) => r.parentId ?? "",
      cell: (r) =>
        directIds.has(r.id) ? <span className="text-xs text-muted">Direct</span> : <span className="text-xs tabular-nums text-fg">{r.parentId}</span>,
    },
    { key: "lastTrade", header: "Last Trade", sortable: true, cell: (r) => <LastTrade value={r.lastTrade} /> },
    {
      key: "downline",
      header: "Downline",
      align: "center",
      accessor: (r) => counts.get(r.id) ?? 0,
      sortable: true,
      cell: (r) => <DownlineButton count={counts.get(r.id) ?? 0} name={r.name} onClick={() => open(r)} />,
    },
    { key: "active", header: "Status", accessor: (r) => (r.active ? "Active" : "Inactive"), cell: (r) => <StatusBadge status={r.active ? "Active" : "Inactive"} /> },
  ];

  return (
    <div className="space-y-4">
      {stack.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 animate-rise-in">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setStack((s) => s.slice(0, -1));
              setTab("all");
            }}
          >
            <ArrowLeft />
            Back
          </Button>
          <nav aria-label="Downline path" className="flex flex-wrap items-center gap-1 text-xs text-muted">
            {stack.map((a, i) => (
              <span key={`${i}-${a.id}`} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3 text-faint" />}
                <button
                  type="button"
                  disabled={i === stack.length - 1}
                  onClick={() => setStack((s) => s.slice(0, i + 1))}
                  className="rounded px-1 hover:text-fg disabled:font-medium disabled:text-fg"
                >
                  {a.name} ({a.loginId})
                </button>
              </span>
            ))}
          </nav>
        </div>
      )}
      <Tabs
        variant="pill"
        value={tab}
        onChange={setTab}
        items={[
          { value: "all", label: "All", count: rows.length },
          ...types.map((t) => ({ value: t, label: typeLabel(t), count: rows.filter((r) => r.type === t).length })),
        ]}
      />
      <div key={`${current.id}-${tab}`} className="animate-rise-in">
        <DataTable bare columns={columns} data={shown} rowKey={(r) => r.id} pageSize={8} pageSizeOptions={[8, 25, 50]} searchPlaceholder="Search downline..." />
      </div>
    </div>
  );
}
