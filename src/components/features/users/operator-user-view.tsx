"use client";

import { useMemo, useState } from "react";
import { Globe, Monitor, Plus, Search, Smartphone, Users } from "lucide-react";
import {
  Badge,
  ButtonLink,
  DataTable,
  DatePicker,
  Field,
  FilterBar,
  Input,
  PageHeader,
  StatCard,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { operatorLogs, type OperatorLog } from "@/lib/mock/accounts";

const deviceIcon = { Web: <Monitor />, Android: <Smartphone />, iOS: <Smartphone /> };

function formatTime(iso: string) {
  const [d, t] = iso.split("T");
  const [y, m, day] = d.split("-");
  return `${day}-${m}-${y} ${t}`;
}

export function OperatorUserView() {
  const toast = useToast();
  const [client, setClient] = useState("");
  const [clientCode, setClientCode] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  // Simulated loading, scoped to the tiles + activity table (first load and Search).
  const initialLoad = useInitialLoad(600);
  const fetching = useSimulatedAction(550);
  const listLoading = initialLoad || fetching.pending;

  const rows = useMemo(
    () =>
      operatorLogs.filter((r) => {
        const day = r.time.slice(0, 10);
        return (
          (!client || r.client.includes(client.trim())) &&
          (!clientCode || r.code.toLowerCase().includes(clientCode.trim().toLowerCase())) &&
          (!from || day >= from) &&
          (!to || day <= to)
        );
      }),
    [client, clientCode, from, to],
  );

  const columns: Column<OperatorLog>[] = [
    {
      key: "client",
      header: "Client",
      sortable: true,
      cell: (r) => (
        <span className="font-medium text-fg tabular-nums">
          {r.client} <span className="text-muted">· {r.code.slice(0, 5)}</span>
        </span>
      ),
    },
    { key: "code", header: "Code", sortable: true },
    {
      key: "ip",
      header: "User IP",
      cell: (r) => (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-fg">
          <Globe className="size-3.5 text-faint" />
          {r.ip}
        </span>
      ),
    },
    {
      key: "device",
      header: "Device",
      cell: (r) => (
        <Badge tone={r.device === "Web" ? "info" : "primary"} className="[&_svg]:size-3">
          {deviceIcon[r.device]}
          {r.device}
        </Badge>
      ),
    },
    { key: "time", header: "O.Time", sortable: true, align: "right", accessor: (r) => r.time, cell: (r) => <span className="tabular-nums">{formatTime(r.time)}</span> },
  ];

  const uniqueClients = new Set(rows.map((r) => r.client)).size;
  const uniqueIps = new Set(rows.map((r) => r.ip)).size;

  return (
    <>
      <PageHeader
        title="Operator User Log"
        description="Logins and actions performed by operators on client accounts."
        breadcrumbs={[{ label: "Log" }, { label: "Operator User Log" }]}
        actions={
          <ButtonLink href="/createaccount">
            <Plus />
            Add Account
          </ButtonLink>
        }
      />

      <div className="space-y-6">
        <FilterBar
          cols={4}
          searching={fetching.pending}
          onSearch={() => {
            const n = rows.length;
            fetching.run(() => toast({ title: "Filters applied", description: `${n} log entries`, tone: "info" }));
          }}
          onReset={() => {
            setClient("");
            setClientCode("");
            setFrom("");
            setTo("");
            fetching.run(undefined, 350);
          }}
        >
          <Field label="Client">
            <Input placeholder="Search client" value={client} onChange={(e) => setClient(e.target.value)} />
          </Field>
          <Field label="Start Date">
            <DatePicker value={from} onChange={setFrom} max={to || undefined} clearable />
          </Field>
          <Field label="End Date">
            <DatePicker value={to} onChange={setTo} min={from || undefined} clearable />
          </Field>
          <Field label="Client Code">
            <Input placeholder="Search client code" leftIcon={<Search />} value={clientCode} onChange={(e) => setClientCode(e.target.value)} />
          </Field>
        </FilterBar>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Log entries" value={rows.length} icon={<Monitor />} loading={listLoading} />
          <StatCard label="Clients" value={uniqueClients} icon={<Users />} tone="info" loading={listLoading} />
          <StatCard label="Unique IPs" value={uniqueIps} icon={<Globe />} tone="warning" hint="distinct addresses" loading={listLoading} />
        </div>

        <DataTable
          title="Activity"
          description="Most recent first"
          columns={columns}
          data={[...rows].sort((a, b) => b.time.localeCompare(a.time))}
          rowKey={(r) => r.id}
          searchPlaceholder="Search IP, code..."
          loading={initialLoad ? "skeleton" : fetching.pending}
        />
      </div>
    </>
  );
}
