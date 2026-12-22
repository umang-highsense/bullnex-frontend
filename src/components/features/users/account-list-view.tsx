"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Eraser, KeyRound, LayoutGrid, List, Pencil, Plus, Search, Users } from "lucide-react";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmDialog,
  DataTable,
  DatePicker,
  EmptyState,
  Field,
  FilterBar,
  Input,
  PageHeader,
  Select,
  SkeletonBlock,
  StatusBadge,
  Switch,
  Tabs,
  Tooltip,
  formatDate,
  type BadgeTone,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { useViewer } from "@/components/providers/viewer-provider";
import type { AccountType } from "@/lib/mock/common";
import { CREATABLE_BY, downlineOf, scopeFor, typeLabel, uplineOf, type Account } from "@/lib/mock/users";
import { cn, splitDateTime } from "@/lib/utils";
import { DownlineModal } from "./downline-modal";

export interface AccountListViewProps {
  title: string;
  description?: string;
  /** Only this account type; omit for every type (All User). */
  type?: AccountType;
  defaultView?: "table" | "cards";
}

export const TYPE_TONE: Record<AccountType | "Super Admin", BadgeTone> = {
  "Super Admin": "danger",
  "Sub Admin": "primary",
  "Super Master": "info",
  Master: "warning",
  Dealer: "success",
  Broker: "neutral",
  Client: "neutral",
};

/**
 * Shared screen for every account list. Shows only the logged-in user's downline:
 * name + code, full upline chain, role, join date, last trade, downline count
 * (opens the downline), status and Edit / Reset password / Clear log.
 */
export function AccountListView({ title, description, type, defaultView = "table" }: AccountListViewProps) {
  const toast = useToast();
  const { viewer } = useViewer();
  // Local edits (status toggles) on top of the mock data.
  const [patches, setPatches] = useState<Record<string, Partial<Account>>>({});
  const [view, setView] = useState(defaultView);
  const [status, setStatus] = useState("all");
  const [code, setCode] = useState("");
  const [upline, setUpline] = useState("");
  const [userType, setUserType] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const initialLoad = useInitialLoad(600);
  const fetching = useSimulatedAction(550);
  const listLoading = initialLoad || fetching.pending;
  const [confirm, setConfirm] = useState<{ kind: "reset" | "clear"; row: Account } | null>(null);
  const [downlineFor, setDownlineFor] = useState<Account | null>(null);

  const scope = useMemo(() => scopeFor(viewer), [viewer]);
  const rows = useMemo(
    () => scope.filter((a) => !type || a.type === type).map((a) => (patches[a.id] ? { ...a, ...patches[a.id] } : a)),
    [scope, type, patches],
  );
  const downlineCount = useMemo(() => new Map(rows.map((r) => [r.id, downlineOf(r.id).length])), [rows]);

  const uplineOptions = useMemo(
    () =>
      scope
        .filter((a) => a.type !== "Client" && a.type !== "Broker" && (!type || a.type !== type))
        .map((a) => ({ value: a.id, label: `${a.loginId} · ${a.name}`, description: typeLabel(a.type) })),
    [scope, type],
  );
  const typeOptions = useMemo(
    () => [...new Set(scope.map((a) => a.type))].map((t) => ({ value: t, label: typeLabel(t) })),
    [scope],
  );

  const visible = useMemo(
    () =>
      rows.filter(
        (r) =>
          (status === "all" || (status === "active" ? r.active : !r.active)) &&
          (!code || r.loginId.toLowerCase().includes(code.toLowerCase())) &&
          (!upline || uplineOf(r).some((u) => u.id === upline)) &&
          (!userType || r.type === userType) &&
          (!fromDate || r.joinDate >= fromDate) &&
          (!toDate || r.joinDate <= toDate),
      ),
    [rows, status, code, upline, userType, fromDate, toDate],
  );

  const update = (id: string, patch: Partial<Account>) => setPatches((p) => ({ ...p, [id]: { ...p[id], ...patch } }));
  const setActive = (r: Account, v: boolean) => {
    update(r.id, { active: v });
    toast({ title: v ? "Account activated" : "Account deactivated", description: `${r.name} (${r.loginId})` });
  };

  // "Add" only when this login may create the listed type.
  const creatable = CREATABLE_BY[viewer.role];
  const canAdd = type ? creatable.includes(type) : creatable.length > 0;
  const addHref = type ? `/createaccount?type=${encodeURIComponent(type)}` : "/createaccount";

  const columns: Column<Account>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      accessor: (r) => `${r.name} ${r.loginId}`,
      cell: (r) => <NameCell account={r} />,
    },
    {
      key: "upline",
      header: "Upline",
      accessor: (r) => uplineOf(r).map((u) => `${u.name} ${u.loginId}`).join(" ") || "Super Admin",
      cell: (r) => <UplineChain account={r} />,
      className: "min-w-[220px]",
    },
    ...(!type
      ? [{ key: "type", header: "Account Type", sortable: true, accessor: (r: Account) => typeLabel(r.type), cell: (r: Account) => <TypeBadge type={r.type} /> }]
      : []),
    { key: "joinDate", header: "Join Date", sortable: true, cell: (r) => <span className="whitespace-nowrap">{formatDate(r.joinDate)}</span> },
    { key: "lastTrade", header: "Last Trade", sortable: true, cell: (r) => <LastTrade value={r.lastTrade} /> },
    ...(type !== "Client" && type !== "Broker"
      ? [
          {
            key: "downline",
            header: "Downline",
            align: "center" as const,
            sortable: true,
            accessor: (r: Account) => downlineCount.get(r.id) ?? 0,
            cell: (r: Account) => <DownlineButton count={downlineCount.get(r.id) ?? 0} onClick={() => setDownlineFor(r)} name={r.name} />,
          },
        ]
      : []),
    {
      key: "active",
      header: "Status",
      accessor: (r) => (r.active ? "Active" : "Inactive"),
      cell: (r) => (
        <div className="flex items-center gap-2">
          <Switch size="sm" tone="status" checked={r.active} onCheckedChange={(v) => setActive(r, v)} aria-label={`Status of ${r.loginId}`} />
          <StatusBadge status={r.active ? "Active" : "Inactive"} />
        </div>
      ),
    },
    { key: "actions", header: "Action", align: "right", cell: (r) => <RowActions account={r} onReset={() => setConfirm({ kind: "reset", row: r })} onClear={() => setConfirm({ kind: "clear", row: r })} /> },
  ];

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: "User" }, { label: title }]}
        actions={
          canAdd ? (
            <ButtonLink href={addHref}>
              <Plus />
              Add {type ? typeLabel(type) : "Account"}
            </ButtonLink>
          ) : undefined
        }
      />

      <div className="space-y-6">
        <ScopeNote role={viewer.role} name={viewer.name} code={viewer.loginId} count={rows.length} />

        <FilterBar
          cols={4}
          searching={fetching.pending}
          onSearch={() => fetching.run(() => toast({ title: "Filters applied", description: `${visible.length} matching accounts`, tone: "info" }))}
          onReset={() => {
            fetching.run(undefined, 350);
            setUpline("");
            setCode("");
            setStatus("all");
            setUserType("");
            setFromDate("");
            setToDate("");
          }}
        >
          {uplineOptions.length > 0 && (
            <Field label="Upline">
              <Select options={uplineOptions} placeholder="Any upline" value={upline} onChange={setUpline} clearable />
            </Field>
          )}
          {!type && (
            <Field label="Account Type">
              <Select options={typeOptions} placeholder="All types" value={userType} onChange={setUserType} clearable />
            </Field>
          )}
          <Field label="Join Date From">
            <DatePicker value={fromDate} onChange={setFromDate} max={toDate || undefined} clearable />
          </Field>
          <Field label="Join Date To">
            <DatePicker value={toDate} onChange={setToDate} min={fromDate || undefined} clearable />
          </Field>
          <Field label="Account Code">
            <Input placeholder="Search account code" leftIcon={<Search />} value={code} onChange={(e) => setCode(e.target.value)} />
          </Field>
        </FilterBar>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            variant="pill"
            value={status}
            onChange={setStatus}
            items={[
              { value: "all", label: "All", count: rows.length },
              { value: "active", label: "Active", count: rows.filter((r) => r.active).length },
              { value: "inactive", label: "Inactive", count: rows.filter((r) => !r.active).length },
            ]}
          />
          <div className="inline-flex self-start rounded-lg border border-line bg-surface p-0.5">
            {(
              [
                ["table", List, "Table view"],
                ["cards", LayoutGrid, "Card view"],
              ] as const
            ).map(([v, Icon, label]) => (
              <Tooltip key={v} content={label}>
                <button
                  type="button"
                  onClick={() => setView(v)}
                  aria-label={label}
                  aria-pressed={view === v}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-md transition-colors",
                    view === v ? "bg-primary-soft text-primary" : "text-muted hover:text-fg",
                  )}
                >
                  <Icon className="size-4" />
                </button>
              </Tooltip>
            ))}
          </div>
        </div>

        <div key={`${view}-${status}-${viewer.role}`} className="animate-rise-in">
          {view === "table" ? (
            <DataTable
              columns={columns}
              data={visible}
              rowKey={(r) => r.id}
              searchPlaceholder="Search name, code, upline..."
              loading={initialLoad ? "skeleton" : fetching.pending}
              emptyTitle="No accounts"
              emptyDescription={canAdd ? "Nothing matches yet. Add one or change the filters." : "No accounts in your downline match these filters."}
            />
          ) : listLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading accounts">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="space-y-4 p-4">
                  <div className="flex items-center gap-3">
                    <SkeletonBlock className="size-9 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <SkeletonBlock className="h-3.5 w-1/2" />
                      <SkeletonBlock className="h-3 w-1/3" />
                    </div>
                  </div>
                  <SkeletonBlock className="h-10" />
                  <div className="grid grid-cols-2 gap-3">
                    <SkeletonBlock className="h-8" />
                    <SkeletonBlock className="h-8" />
                  </div>
                </Card>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <Card>
              <EmptyState />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.slice(0, 60).map((r, i) => (
                <Card key={r.id} interactive className="animate-rise-in p-4" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                  <div className="flex items-start justify-between gap-3">
                    <NameCell account={r} />
                    <TypeBadge type={r.type} />
                  </div>
                  <div className="mt-3 rounded-lg bg-subtle/60 px-3 py-2">
                    <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-faint">Upline</p>
                    <UplineChain account={r} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <Detail label="Join Date" value={formatDate(r.joinDate)} />
                    <Detail label="Last Trade" value={<LastTrade value={r.lastTrade} />} />
                  </dl>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                    <div className="flex items-center gap-2">
                      <Switch size="sm" tone="status" checked={r.active} onCheckedChange={(v) => setActive(r, v)} aria-label={`Status of ${r.loginId}`} />
                      <StatusBadge status={r.active ? "Active" : "Inactive"} />
                    </div>
                    <div className="flex items-center gap-1">
                      {r.type !== "Client" && r.type !== "Broker" && (
                        <DownlineButton count={downlineCount.get(r.id) ?? 0} onClick={() => setDownlineFor(r)} name={r.name} />
                      )}
                      <RowActions account={r} onReset={() => setConfirm({ kind: "reset", row: r })} onClear={() => setConfirm({ kind: "clear", row: r })} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
          {view === "cards" && !listLoading && visible.length > 60 && (
            <p className="mt-4 text-center text-xs text-muted">Showing 60 of {visible.length}. Use the filters or the table view to see the rest.</p>
          )}
        </div>
      </div>

      {confirm && (
        <ConfirmDialog
          open
          onClose={() => setConfirm(null)}
          title={confirm.kind === "reset" ? "Reset password?" : "Clear log?"}
          tone={confirm.kind === "reset" ? "primary" : "danger"}
          confirmLabel={confirm.kind === "reset" ? "Reset password" : "Clear log"}
          description={
            confirm.kind === "reset" ? (
              <>
                The password of <span className="font-medium text-fg">{confirm.row.name} ({confirm.row.loginId})</span> will be set to the
                default password from its Account setting tab. The user must sign in again.
              </>
            ) : (
              <>
                All activity logs of <span className="font-medium text-fg">{confirm.row.name} ({confirm.row.loginId})</span> will be cleared.
                Trades and ledger are not affected.
              </>
            )
          }
          onConfirm={() =>
            toast(
              confirm.kind === "reset"
                ? { title: "Password reset", description: `${confirm.row.loginId} → default password (${mask(confirm.row.defaultPassword)})` }
                : { title: "Log cleared", description: `${confirm.row.name} (${confirm.row.loginId})` },
            )
          }
        />
      )}

      <DownlineModal account={downlineFor} onClose={() => setDownlineFor(null)} />
    </>
  );
}

const mask = (p: string) => `${p.slice(0, 2)}${"•".repeat(Math.max(0, p.length - 2))}`;

/* ---------------- Cells ---------------- */

export function NameCell({ account }: { account: Account }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={account.name} />
      <div className="min-w-0">
        <p className="truncate font-medium text-fg">{account.name}</p>
        <p className="text-xs text-muted tabular-nums">{account.loginId}</p>
      </div>
    </div>
  );
}

export function TypeBadge({ type }: { type: AccountType | "Super Admin" }) {
  return <Badge tone={TYPE_TONE[type]}>{typeLabel(type)}</Badge>;
}

/** Super Admin › Sub Admin › ... › direct parent, each with name, code and role. */
export function UplineChain({ account }: { account: Account }) {
  const chain = uplineOf(account);
  if (chain.length === 0)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm">
        <span className="font-medium text-fg">Super Admin</span>
        <TypeBadge type="Super Admin" />
      </span>
    );
  return (
    <ol className="flex flex-wrap items-center gap-x-1 gap-y-1" aria-label="Upline">
      {chain.map((u, i) => (
        <li key={u.id} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="size-3 text-faint" aria-hidden />}
          <Tooltip content={`${u.name} · ${u.loginId} · ${typeLabel(u.type)}`}>
            <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-xs">
              <span className="font-medium text-fg">{u.name.split(" ")[0]}</span>
              <span className="text-faint">{shortRole(u.type)}</span>
            </span>
          </Tooltip>
        </li>
      ))}
    </ol>
  );
}

const shortRole = (t: AccountType) => ({ "Sub Admin": "SA", "Super Master": "SM", Master: "M", Dealer: "D", Broker: "B", Client: "C" })[t];

export function LastTrade({ value }: { value: string }) {
  if (!value) return <span className="text-faint">No trades</span>;
  const { date, time } = splitDateTime(value);
  return (
    <div className="whitespace-nowrap">
      <p className="text-fg">{date}</p>
      {time && <p className="text-xs text-muted tabular-nums">{time}</p>}
    </div>
  );
}

export function DownlineButton({ count, onClick, name }: { count: number; onClick: () => void; name: string }) {
  if (count === 0) return <span className="text-sm text-faint tabular-nums">0</span>;
  return (
    <Tooltip content={`View ${name}'s downline`}>
      <Button variant="secondary" size="sm" onClick={onClick} className="tabular-nums" aria-label={`View downline of ${name}, ${count} accounts`}>
        <Users />
        {count}
      </Button>
    </Tooltip>
  );
}

function RowActions({ account, onReset, onClear }: { account: Account; onReset: () => void; onClear: () => void }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Tooltip content="Edit">
        <ButtonLink href={`/createaccountEdit/${account.id}`} variant="ghost" size="icon-sm" aria-label={`Edit ${account.loginId}`}>
          <Pencil />
        </ButtonLink>
      </Tooltip>
      <Tooltip content="Reset password">
        <Button variant="ghost" size="icon-sm" onClick={onReset} aria-label={`Reset password of ${account.loginId}`}>
          <KeyRound />
        </Button>
      </Tooltip>
      <Tooltip content="Clear log">
        <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label={`Clear log of ${account.loginId}`} className="hover:text-danger">
          <Eraser />
        </Button>
      </Tooltip>
    </div>
  );
}

function ScopeNote({ role, name, code, count }: { role: string; name: string; code: string; count: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs text-muted">
      <span className="size-1.5 rounded-full bg-primary" aria-hidden />
      {role === "Super Admin" ? (
        <span>
          Logged in as <span className="font-medium text-fg">Super Admin</span>: showing every account ({count}).
        </span>
      ) : (
        <span>
          Logged in as <span className="font-medium text-fg">{name} ({code})</span> · {role}: showing{" "}
          {role === "Broker" ? "your linked clients" : "your downline"} only ({count}).
        </span>
      )}
      <span className="ml-auto text-faint">Demo: switch login from the account menu</span>
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary", className)}>
      {initials}
    </span>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="truncate font-medium text-fg">{value}</dd>
    </div>
  );
}
