"use client";

import { useRef, useState } from "react";
import { Eraser, Eye, Handshake, Send, Users, Wallet } from "lucide-react";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  DataTable,
  DatePicker,
  EmptyState,
  enterToNextField,
  Field,
  formatDate,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tooltip,
  TotalsRow,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { Amount, CrDr, ExportMenu, PersonCell, sum } from "@/components/features/reports/report-kit";
import { brokerOptions } from "@/lib/mock/common";
import { brokerClients, IPS, jvBrokerHistory, personLabel, personName, TODAY, type BrokerClient, type JvBrokerEntry } from "@/lib/mock/finance";
import { formatAmount } from "@/lib/utils";
import { useAutofocus } from "./use-autofocus";

const clientColumns: Column<BrokerClient>[] = [
  { key: "code", header: "Code", sortable: true, cell: (r) => <span className="font-mono text-xs font-medium">{r.code}</span> },
  { key: "name", header: "Name", sortable: true },
  { key: "balance", header: "Balance", align: "right", sortable: true, cell: (r) => <CrDr value={r.balance} /> },
  {
    key: "transfer",
    header: "Transferable",
    align: "right",
    accessor: (r) => Math.max(0, r.balance),
    cell: (r) => <Amount value={Math.max(0, r.balance)} tone="cr" />,
  },
];

export function JvBrokerView() {
  const toast = useToast();
  const formRef = useRef<HTMLDivElement>(null);
  useAutofocus(formRef);

  const [broker, setBroker] = useState("");
  const [date, setDate] = useState(TODAY);
  const [remark, setRemark] = useState("");
  const [clients, setClients] = useState(brokerClients);
  const [selected, setSelected] = useState<(string | number)[]>([]);
  const [history, setHistory] = useState<JvBrokerEntry[]>(jvBrokerHistory);
  const [confirm, setConfirm] = useState(false);
  const [viewing, setViewing] = useState<JvBrokerEntry | null>(null);

  // Simulated loading, scoped: client table skeleton when a broker is picked,
  // Process button + tiles + client table while processing, history skeleton on first load.
  const initialLoad = useInitialLoad(600);
  const loadingClients = useSimulatedAction(500);
  const processing = useSimulatedAction(700);

  const list = broker ? clients[broker] ?? [] : [];
  const picked = list.filter((c) => selected.includes(c.code));
  const transferable = sum(picked, (c) => Math.max(0, c.balance));

  const chooseBroker = (b: string) => {
    setBroker(b);
    setSelected([]);
    if (b) loadingClients.run();
  };

  const process = () => {
    if (!broker) {
      toast({ title: "Select a broker", description: "Choose the broker that should receive the balances.", tone: "error" });
      return;
    }
    if (picked.length === 0) {
      toast({ title: "No clients selected", description: "Tick the clients whose balance should move to the broker.", tone: "error" });
      return;
    }
    if (transferable <= 0) {
      toast({ title: "Nothing to transfer", description: "The selected clients have no credit balance.", tone: "error" });
      return;
    }
    setConfirm(true);
  };

  const commit = () => {
    if (processing.pending) return;
    const target = broker;
    const ids = selected;
    const amount = transferable;
    const note = remark.trim() || "Client balances moved to broker";
    const moved = picked.filter((c) => c.balance > 0).map((c) => ({ code: c.code, amount: c.balance }));
    const entry: JvBrokerEntry = {
      id: `jvb-new-${history.length + 1}`,
      broker: target,
      date,
      amount,
      remark: note,
      ip: IPS[0],
      addedBy: "admin",
      clients: moved,
    };
    processing.run(() => {
      setHistory((h) => [entry, ...h]);
      setClients((all) => ({
        ...all,
        [target]: all[target].map((c) => (ids.includes(c.code) && c.balance > 0 ? { ...c, balance: 0 } : c)),
      }));
      setSelected([]);
      setRemark("");
      toast({ title: "JV processed", description: `${formatAmount(amount)} moved from ${moved.length} client(s) to ${personName(target)}` });
    });
  };

  const clear = () => {
    setBroker("");
    setDate(TODAY);
    setRemark("");
    setSelected([]);
  };

  const historyColumns: Column<JvBrokerEntry>[] = [
    { key: "broker", header: "Broker", sortable: true, accessor: (r) => `${r.broker} ${personName(r.broker)}`, cell: (r) => <PersonCell code={r.broker} /> },
    { key: "clients", header: "Clients", align: "center", accessor: (r) => r.clients.length, cell: (r) => r.clients.length },
    { key: "remark", header: "Remark", cell: (r) => <span className="text-muted">{r.remark}</span> },
    { key: "date", header: "Date", sortable: true, cell: (r) => formatDate(r.date) },
    { key: "amount", header: "Amount", align: "right", sortable: true, cell: (r) => <Amount value={r.amount} tone="cr" className="font-medium" /> },
    { key: "addedBy", header: "Added By", cell: (r) => <span className="text-muted">{r.addedBy}</span> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <Tooltip content="View client breakdown">
          <Button variant="ghost" size="icon-sm" aria-label="View client breakdown" onClick={() => setViewing(r)}>
            <Eye />
          </Button>
        </Tooltip>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="JV Broker"
        description="Move the credit balance of selected clients to their broker in one voucher."
        breadcrumbs={[{ label: "Financials" }, { label: "JV Broker" }]}
        actions={<ExportMenu title="JV broker history" count={history.length} />}
      />

      <div className="space-y-6">
        <Card>
          <CardHeader title="Broker JV" description="Pick a broker, tick clients, then process." icon={<Handshake />} />
          <div ref={formRef} onKeyDown={enterToNextField}>
            <CardBody>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Broker" required>
                  <div data-autofocus>
                    <Select options={brokerOptions} value={broker} onChange={chooseBroker} placeholder="Select broker" />
                  </div>
                </Field>
                <Field label="Date" required>
                  <DatePicker value={date} onChange={setDate} />
                </Field>
                <Field label="Remark">
                  <Input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Optional note" />
                </Field>
              </div>
            </CardBody>
            <CardFooter>
              <Button variant="outline" onClick={clear} disabled={processing.pending}>
                <Eraser />
                Clear
              </Button>
              <Button onClick={process} loading={processing.pending}>
                {!processing.pending && <Send />}
                Process
              </Button>
            </CardFooter>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Clients under broker" value={String(list.length)} icon={<Users />} tone="info" loading={loadingClients.pending} />
          <StatCard label="Selected clients" value={String(picked.length)} icon={<Users />} tone="primary" loading={loadingClients.pending || processing.pending} />
          <StatCard label="Amount to transfer" value={formatAmount(transferable)} icon={<Wallet />} tone="success" loading={loadingClients.pending || processing.pending} />
        </div>

        {broker ? (
          <div key={broker} className="animate-rise-in">
            <DataTable
              title={`Clients of ${personName(broker)}`}
              description="Only credit balances are moved; debit balances stay with the client."
              columns={clientColumns}
              data={list}
              rowKey={(r) => r.code}
              selectable
              selected={selected}
              onSelectedChange={setSelected}
              pageSize={false}
              searchPlaceholder="Search client..."
              loading={loadingClients.pending ? "skeleton" : processing.pending}
              footer={(rows) => (
                <TotalsRow
                  leadingEmpty={1}
                  aligns={["left", "left", "right", "right"]}
                  cells={[
                    `Total (${rows.length})`,
                    "",
                    <CrDr key="b" value={sum(rows, (r) => r.balance)} />,
                    <Amount key="t" value={sum(rows, (r) => Math.max(0, r.balance))} tone="cr" />,
                  ]}
                />
              )}
            />
          </div>
        ) : (
          <Card>
            <EmptyState icon={<Handshake className="size-6" />} title="Select a broker" description="The broker's clients and balances will appear here." />
          </Card>
        )}

        <DataTable
          title="JV broker history"
          columns={historyColumns}
          data={history}
          rowKey={(r) => r.id}
          searchPlaceholder="Search broker, remark..."
          loading={initialLoad ? "skeleton" : processing.pending}
          footer={(rows) => (
            <TotalsRow
              aligns={["left", "center", "left", "left", "right"]}
              cells={[`Total (${rows.length})`, sum(rows, (r) => r.clients.length), "", "", <Amount key="a" value={sum(rows, (r) => r.amount)} tone="cr" />]}
            />
          )}
        />
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={commit}
        tone="primary"
        title="Process broker JV?"
        confirmLabel="Process"
        description={
          <>
            <span className="font-medium text-fg">{formatAmount(transferable)}</span> from {picked.length} client(s) will move to{" "}
            <span className="font-medium text-fg">{broker ? personLabel(broker) : ""}</span>.
          </>
        }
      />

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Client breakdown"
        description={viewing ? `${personLabel(viewing.broker)} · ${formatDate(viewing.date)}` : undefined}
        footer={<Button onClick={() => setViewing(null)}>Close</Button>}
      >
        {viewing && (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {viewing.clients.map((c) => (
              <li key={c.code} className="flex items-center justify-between gap-4 px-4 py-3">
                <PersonCell code={c.code} />
                <Amount value={c.amount} tone="cr" className="font-medium" />
              </li>
            ))}
            <li className="flex items-center justify-between gap-4 bg-subtle/60 px-4 py-3 text-sm font-semibold">
              <span>Total</span>
              <Amount value={viewing.amount} tone="cr" />
            </li>
          </ul>
        )}
      </Modal>
    </>
  );
}
