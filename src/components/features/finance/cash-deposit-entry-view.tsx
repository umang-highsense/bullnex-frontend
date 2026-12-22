"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarSearch, Eraser, Eye, IndianRupee, ListChecks, Save, Scale, Trash2, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  DataTable,
  DatePicker,
  enterToNextField,
  Field,
  formatDate,
  Input,
  KeyValue,
  Modal,
  PageHeader,
  RadioGroup,
  SegmentedControl,
  Select,
  StatCard,
  Textarea,
  Tooltip,
  TotalsRow,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { Amount, CrDr, DateTimeCell, ExportMenu, PersonCell, sum } from "@/components/features/reports/report-kit";
import {
  ACCOUNT_BALANCES,
  allClientOptions,
  CASH_MODES,
  cashEntries,
  ENTRY_TYPES,
  IPS,
  personLabel,
  personName,
  TODAY,
  type CashEntry,
  type CashMode,
  type EntryType,
} from "@/lib/mock/finance";
import { formatAmount, formatDateTime } from "@/lib/utils";
import { useAutofocus } from "./use-autofocus";

interface FormState {
  type: EntryType;
  mode: CashMode;
  date: string;
  account: string;
  amount: string;
  remark: string;
}

type Errors = Partial<Record<"account" | "amount" | "remark" | "date", string>>;

const emptyForm: FormState = { type: "Receive", mode: "Cash", date: TODAY, account: "", amount: "", remark: "" };

const pad = (n: number) => String(n).padStart(2, "0");
const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export function CashDepositEntryView() {
  const toast = useToast();
  const formRef = useRef<HTMLDivElement>(null);
  useAutofocus(formRef);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Errors>({});
  const [rows, setRows] = useState<CashEntry[]>(cashEntries);
  const [balances, setBalances] = useState<Record<string, number>>(ACCOUNT_BALANCES);
  const [typeFilter, setTypeFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState<string | null>(null);
  const [viewing, setViewing] = useState<CashEntry | null>(null);
  const [deleting, setDeleting] = useState<CashEntry | null>(null);
  // Simulated loading, scoped: Save button + day tiles while saving, table
  // skeleton on first load, table dimmed while an entry is deleted or the date filter applies.
  const initialLoad = useInitialLoad(600);
  const saveAction = useSimulatedAction(450);
  const saving = saveAction.pending;
  const deleteAction = useSimulatedAction(500);
  const filtering = useSimulatedAction(400);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (k in errors) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!form.account) e.account = "Account is required.";
    const amt = Number(form.amount.replace(/,/g, ""));
    if (!form.amount || !Number.isFinite(amt) || amt <= 0) e.amount = "Enter a valid amount greater than 0.";
    if (!form.remark.trim()) e.remark = "Remark is required.";
    if (!form.date) e.date = "Date is required.";
    return e;
  };

  const clearForm = () => {
    setForm((f) => ({ ...emptyForm, type: f.type, mode: f.mode, date: f.date }));
    setErrors({});
  };

  const save = () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      toast({ title: "Check the form", description: "Some required fields are missing.", tone: "error" });
      return;
    }
    if (saving) return;
    const amount = Math.round(Number(form.amount.replace(/,/g, "")) * 100) / 100;
    const entry: CashEntry = {
      id: `ce-new-${rows.length + 1}-${form.account}`,
      account: form.account,
      type: form.type,
      mode: form.mode,
      date: form.date,
      time: nowTime(),
      amount,
      remark: form.remark.trim(),
      addedBy: "admin",
      ip: IPS[0],
    };
    saveAction.run(() => {
      setRows((list) => [entry, ...list]);
      setBalances((b) => ({ ...b, [entry.account]: (b[entry.account] ?? 0) + (entry.type === "Receive" ? amount : -amount) }));
      toast({
        title: `${entry.type === "Receive" ? "Receipt" : "Payment"} saved`,
        description: `${formatAmount(amount)} · ${entry.mode} · ${personLabel(entry.account)}`,
      });
      clearForm();
    });
  };

  const remove = (r: CashEntry) => {
    deleteAction.run(() => {
      setRows((list) => list.filter((x) => x.id !== r.id));
      setBalances((b) => ({ ...b, [r.account]: (b[r.account] ?? 0) - (r.type === "Receive" ? r.amount : -r.amount) }));
      toast({ title: "Entry deleted", description: `${formatAmount(r.amount)} · ${personLabel(r.account)}` });
    });
  };

  const showDate = (d: string | null) => filtering.run(() => setDateFilter(d));

  const visible = useMemo(
    () => rows.filter((r) => (typeFilter === "All" || r.type === typeFilter) && (!dateFilter || r.date === dateFilter)),
    [rows, typeFilter, dateFilter],
  );

  const dayRows = rows.filter((r) => r.date === form.date);
  const dayIn = sum(dayRows.filter((r) => r.type === "Receive"), (r) => r.amount);
  const dayOut = sum(dayRows.filter((r) => r.type === "Payment"), (r) => r.amount);

  const columns: Column<CashEntry>[] = [
    { key: "account", header: "Account", sortable: true, accessor: (r) => `${r.account} ${personName(r.account)}`, cell: (r) => <PersonCell code={r.account} /> },
    { key: "type", header: "Type", cell: (r) => <Badge tone={r.type === "Receive" ? "success" : "danger"} dot>{r.type}</Badge> },
    { key: "mode", header: "Payment Mode", cell: (r) => <Badge>{r.mode}</Badge> },
    { key: "date", header: "Date Time", sortable: true, accessor: (r) => `${r.date} ${r.time}`, cell: (r) => <DateTimeCell value={`${r.date} ${r.time}`} /> },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      sortable: true,
      cell: (r) => <Amount value={r.amount} tone={r.type === "Receive" ? "cr" : "dr"} className="font-medium" />,
    },
    { key: "remark", header: "Remark", cell: (r) => <span className="block max-w-56 truncate text-muted">{r.remark}</span> },
    { key: "addedBy", header: "Added By", cell: (r) => <span className="text-muted">{r.addedBy}</span> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Tooltip content="View entry">
            <Button variant="ghost" size="icon-sm" aria-label="View entry" onClick={() => setViewing(r)}>
              <Eye />
            </Button>
          </Tooltip>
          <Tooltip content="Delete entry">
            <Button variant="ghost" size="icon-sm" aria-label="Delete entry" className="hover:text-danger" onClick={() => setDeleting(r)}>
              <Trash2 />
            </Button>
          </Tooltip>
        </div>
      ),
    },
  ];

  const balance = form.account ? balances[form.account] ?? 0 : null;

  return (
    <>
      <PageHeader
        title="Cash and Deposit Entry"
        description="Record money received from or paid to a client account."
        breadcrumbs={[{ label: "Financials" }, { label: "Cash and Deposit Entry" }]}
        actions={<ExportMenu title="Cash & deposit entries" count={visible.length} />}
      />

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-7">
            <CardHeader title="New entry" description="Press Enter to move to the next field." icon={<IndianRupee />} />
            <div ref={formRef} onKeyDown={enterToNextField}>
              <CardBody className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Account" required error={errors.account} hint={balance != null ? <span>Balance: <CrDr value={balance} /></span> : "Pick the client account"}>
                    <div data-autofocus>
                      <Select options={allClientOptions} value={form.account} onChange={(v) => set("account", v)} placeholder="Select account" invalid={!!errors.account} />
                    </div>
                  </Field>
                  <Field label="Date" required error={errors.date}>
                    <div className="flex gap-2">
                      <DatePicker value={form.date} onChange={(v) => set("date", v)} className="flex-1" invalid={!!errors.date} />
                      <Tooltip content="Show entries for this date">
                        <Button
                          variant="outline"
                          size="icon"
                          aria-label="Show entries for this date"
                          loading={filtering.pending}
                          onClick={() => showDate(form.date || null)}
                        >
                          {!filtering.pending && <CalendarSearch />}
                        </Button>
                      </Tooltip>
                    </div>
                  </Field>
                  <Field label="Entry Type">
                    <SegmentedControl options={ENTRY_TYPES} value={form.type} onChange={(v) => set("type", v as EntryType)} tones={{ Receive: "success", Payment: "danger" }} className="flex w-full" />
                  </Field>
                  <Field label="Payment Mode">
                    <RadioGroup options={CASH_MODES} value={form.mode} onChange={(v) => set("mode", v as CashMode)} className="flex flex-wrap gap-x-4 gap-y-2 pt-2" />
                  </Field>
                  <Field label="Amount" required error={errors.amount} className="sm:col-span-2">
                    <Input
                      inputMode="decimal"
                      value={form.amount}
                      onChange={(e) => set("amount", e.target.value.replace(/[^\d.,]/g, ""))}
                      placeholder="Enter amount"
                      leftIcon={<IndianRupee />}
                      invalid={!!errors.amount}
                    />
                  </Field>
                  <Field label="Remark" required error={errors.remark} className="sm:col-span-2">
                    <Textarea value={form.remark} onChange={(e) => set("remark", e.target.value)} placeholder="e.g. NEFT from HDFC Bank" rows={3} />
                  </Field>
                </div>
              </CardBody>
              <CardFooter>
                <Button variant="outline" onClick={clearForm} disabled={saving}>
                  <Eraser />
                  Clear
                </Button>
                <Button onClick={save} loading={saving} variant={form.type === "Receive" ? "success" : "danger"}>
                  {!saving && <Save />}
                  Save {form.type === "Receive" ? "receipt" : "payment"}
                </Button>
              </CardFooter>
            </div>
          </Card>

          <div className="grid grid-cols-1 content-start gap-4 sm:grid-cols-2 xl:col-span-5 xl:grid-cols-1 2xl:grid-cols-2">
            <StatCard label="Received" value={formatAmount(dayIn)} icon={<ArrowDownLeft />} tone="success" hint={formatDate(form.date)} loading={initialLoad || saving || deleteAction.pending} />
            <StatCard label="Paid" value={formatAmount(dayOut)} icon={<ArrowUpRight />} tone="danger" hint={formatDate(form.date)} loading={initialLoad || saving || deleteAction.pending} />
            <StatCard label="Net for the day" value={`${formatAmount(Math.abs(dayIn - dayOut))} ${dayIn - dayOut >= 0 ? "Cr" : "Dr"}`} icon={<Scale />} tone={dayIn - dayOut >= 0 ? "success" : "danger"} loading={initialLoad || saving || deleteAction.pending} />
            <StatCard label="Entries" value={String(dayRows.length)} icon={<ListChecks />} tone="info" hint="on selected date" loading={initialLoad || saving || deleteAction.pending} />
          </div>
        </div>

        <DataTable
          title="Transactions"
          description={
            dateFilter ? (
              <span className="inline-flex items-center gap-2">
                Showing entries for {formatDate(dateFilter)}
                <Tooltip content="Show all dates">
                  <button type="button" onClick={() => showDate(null)} aria-label="Show all dates" className="rounded-md p-0.5 text-muted hover:bg-subtle hover:text-fg">
                    <X className="size-3.5" />
                  </button>
                </Tooltip>
              </span>
            ) : (
              "All recent cash, deposit and settlement entries"
            )
          }
          actions={<SegmentedControl size="sm" options={["All", ...ENTRY_TYPES]} value={typeFilter} onChange={setTypeFilter} />}
          columns={columns}
          data={visible}
          rowKey={(r) => r.id}
          searchPlaceholder="Search account, remark..."
          loading={initialLoad ? "skeleton" : saving || deleteAction.pending || filtering.pending}
          footer={(list) => {
            const net = sum(list, (r) => (r.type === "Receive" ? r.amount : -r.amount));
            return (
              <TotalsRow
                aligns={["left", "left", "left", "left", "right"]}
                cells={[`Net (${list.length})`, "", "", "", <CrDr key="n" value={net} />]}
              />
            );
          }}
        />
      </div>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Entry details"
        description={viewing ? personLabel(viewing.account) : undefined}
        footer={<Button onClick={() => setViewing(null)}>Close</Button>}
      >
        {viewing && (
          <div className="divide-y divide-line">
            <KeyValue label="Type" value={<Badge tone={viewing.type === "Receive" ? "success" : "danger"}>{viewing.type}</Badge>} />
            <KeyValue label="Payment Mode" value={viewing.mode} />
            <KeyValue label="Date & time" value={formatDateTime(`${viewing.date} ${viewing.time}`)} />
            <KeyValue label="Amount" value={<Amount value={viewing.amount} tone={viewing.type === "Receive" ? "cr" : "dr"} />} />
            <KeyValue label="Remark" value={viewing.remark} />
            <KeyValue label="Added by" value={viewing.addedBy} />
            <KeyValue label="IP address" value={<span className="font-mono text-xs">{viewing.ip}</span>} />
            <KeyValue label="Current balance" value={<CrDr value={balances[viewing.account] ?? 0} />} />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove(deleting)}
        title="Delete entry?"
        confirmLabel="Delete"
        description={
          deleting ? (
            <>
              {deleting.type} of <span className="font-medium text-fg">{formatAmount(deleting.amount)}</span> for{" "}
              <span className="font-medium text-fg">{personLabel(deleting.account)}</span> will be removed and the balance reversed.
            </>
          ) : undefined
        }
      />
    </>
  );
}
