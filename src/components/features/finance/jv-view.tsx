"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowLeftRight, ArrowRight, Eraser, Eye, IndianRupee, Save, Trash2 } from "lucide-react";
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
  SegmentedControl,
  Select,
  Textarea,
  Tooltip,
  TotalsRow,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { Amount, CrDr, ExportMenu, PersonCell, sum } from "@/components/features/reports/report-kit";
import {
  ACCOUNT_BALANCES,
  ENTRY_TYPES,
  IPS,
  jvAccountOptions,
  jvHistory,
  personLabel,
  personName,
  TODAY,
  type EntryType,
  type JvEntry,
} from "@/lib/mock/finance";
import { cn, formatAmount } from "@/lib/utils";
import { useAutofocus } from "./use-autofocus";

interface FormState {
  type: EntryType;
  from: string;
  to: string;
  date: string;
  amount: string;
  remark: string;
}
type Errors = Partial<Record<keyof FormState, string>>;

const emptyForm: FormState = { type: "Payment", from: "", to: "", date: TODAY, amount: "", remark: "" };
const parseAmount = (s: string) => Math.round(Number(s.replace(/,/g, "")) * 100) / 100;

export function JvView() {
  const toast = useToast();
  const formRef = useRef<HTMLDivElement>(null);
  useAutofocus(formRef);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Errors>({});
  const [rows, setRows] = useState<JvEntry[]>(jvHistory);
  const [balances, setBalances] = useState(ACCOUNT_BALANCES);
  const [viewing, setViewing] = useState<JvEntry | null>(null);
  const [deleting, setDeleting] = useState<JvEntry | null>(null);

  // Simulated loading, scoped: Post button + preview card while posting,
  // history table skeleton on first load and dimmed while posting/deleting.
  const initialLoad = useInitialLoad(600);
  const posting = useSimulatedAction(550);
  const deleteAction = useSimulatedAction(500);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const amount = parseAmount(form.amount);
  const validAmount = Number.isFinite(amount) && amount > 0;

  const validate = () => {
    const e: Errors = {};
    if (!form.from) e.from = "From account is required.";
    if (!form.to) e.to = "To account is required.";
    else if (form.to === form.from) e.to = "Choose a different account.";
    if (!form.date) e.date = "Date is required.";
    if (!validAmount) e.amount = "Enter a valid amount greater than 0.";
    if (!form.remark.trim()) e.remark = "Remark is required.";
    return e;
  };

  const clearForm = () => {
    setForm((f) => ({ ...emptyForm, type: f.type, date: f.date }));
    setErrors({});
  };

  const save = () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      toast({ title: "Check the voucher", description: "Some fields need attention.", tone: "error" });
      return;
    }
    if (posting.pending) return;
    const next = rows.reduce((m, r) => Math.max(m, Number(r.voucher.slice(3))), 100) + 1;
    const entry: JvEntry = {
      id: `jv-${next}`,
      voucher: `JV-${String(next).padStart(4, "0")}`,
      from: form.from,
      to: form.to,
      date: form.date,
      type: form.type,
      amount,
      remark: form.remark.trim(),
      ip: IPS[0],
      addedBy: "admin",
    };
    posting.run(() => {
      setRows((list) => [entry, ...list]);
      setBalances((b) => ({ ...b, [entry.from]: (b[entry.from] ?? 0) - amount, [entry.to]: (b[entry.to] ?? 0) + amount }));
      toast({ title: `${entry.voucher} posted`, description: `${formatAmount(amount)} · ${entry.from} → ${entry.to}` });
      clearForm();
    });
  };

  const remove = (r: JvEntry) => {
    deleteAction.run(() => {
      setRows((list) => list.filter((x) => x.id !== r.id));
      setBalances((b) => ({ ...b, [r.from]: (b[r.from] ?? 0) + r.amount, [r.to]: (b[r.to] ?? 0) - r.amount }));
      toast({ title: `${r.voucher} deleted`, description: "Balances were reversed." });
    });
  };

  const columns: Column<JvEntry>[] = [
    { key: "voucher", header: "Voucher", sortable: true, cell: (r) => <span className="font-mono text-xs font-medium">{r.voucher}</span> },
    { key: "from", header: "From Account", sortable: true, accessor: (r) => `${r.from} ${personName(r.from)}`, cell: (r) => <PersonCell code={r.from} /> },
    { key: "to", header: "To Account", sortable: true, accessor: (r) => `${r.to} ${personName(r.to)}`, cell: (r) => <PersonCell code={r.to} /> },
    { key: "date", header: "Date", sortable: true, cell: (r) => formatDate(r.date) },
    { key: "type", header: "Type", cell: (r) => <Badge tone={r.type === "Receive" ? "success" : "danger"}>{r.type}</Badge> },
    { key: "amount", header: "Amount", align: "right", sortable: true, cell: (r) => <Amount value={r.amount} className="font-medium" /> },
    { key: "remark", header: "Remark", cell: (r) => <span className="block max-w-52 truncate text-muted">{r.remark}</span> },
    { key: "ip", header: "IP Address", cell: (r) => <span className="font-mono text-xs text-muted">{r.ip}</span> },
    { key: "addedBy", header: "Added By", cell: (r) => <span className="text-muted">{r.addedBy}</span> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Tooltip content="View voucher">
            <Button variant="ghost" size="icon-sm" aria-label={`View ${r.voucher}`} onClick={() => setViewing(r)}>
              <Eye />
            </Button>
          </Tooltip>
          <Tooltip content="Delete voucher">
            <Button variant="ghost" size="icon-sm" aria-label={`Delete ${r.voucher}`} className="hover:text-danger" onClick={() => setDeleting(r)}>
              <Trash2 />
            </Button>
          </Tooltip>
        </div>
      ),
    },
  ];

  const toOptions = jvAccountOptions.map((o) => (o.value === form.from ? { ...o, disabled: true } : o));
  const showPreview = !!form.from && !!form.to && form.from !== form.to;
  const delta = validAmount ? amount : 0;

  return (
    <>
      <PageHeader
        title="JV"
        description="Journal voucher: move an amount from one account to another."
        breadcrumbs={[{ label: "Financials" }, { label: "JV" }]}
        actions={<ExportMenu title="JV history" count={rows.length} />}
      />

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-7">
            <CardHeader title="New voucher" description="Press Enter to move to the next field." icon={<ArrowLeftRight />} />
            <div ref={formRef} onKeyDown={enterToNextField}>
              <CardBody>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr]">
                  <Field label="Account From" required error={errors.from} hint={form.from ? <span>Balance: <CrDr value={balances[form.from] ?? 0} /></span> : undefined}>
                    <div data-autofocus>
                      <Select options={jvAccountOptions} value={form.from} onChange={(v) => set("from", v)} placeholder="Select from account" invalid={!!errors.from} />
                    </div>
                  </Field>
                  <div className="flex items-start justify-center sm:pt-7">
                    <Tooltip content="Swap accounts">
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Swap from and to accounts"
                        onClick={() => setForm((f) => ({ ...f, from: f.to, to: f.from }))}
                      >
                        <ArrowLeftRight className="rotate-90 sm:rotate-0" />
                      </Button>
                    </Tooltip>
                  </div>
                  <Field label="Account To" required error={errors.to} hint={form.to ? <span>Balance: <CrDr value={balances[form.to] ?? 0} /></span> : undefined}>
                    <Select options={toOptions} value={form.to} onChange={(v) => set("to", v)} placeholder="Select to account" invalid={!!errors.to} />
                  </Field>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Type">
                    <SegmentedControl options={ENTRY_TYPES} value={form.type} onChange={(v) => set("type", v as EntryType)} tones={{ Receive: "success", Payment: "danger" }} className="flex w-full" />
                  </Field>
                  <Field label="Date" required error={errors.date}>
                    <DatePicker value={form.date} onChange={(v) => set("date", v)} invalid={!!errors.date} />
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
                    <Textarea value={form.remark} onChange={(e) => set("remark", e.target.value)} placeholder="Reason for the transfer" rows={3} />
                  </Field>
                </div>
              </CardBody>
              <CardFooter>
                <Button variant="outline" onClick={clearForm} disabled={posting.pending}>
                  <Eraser />
                  Clear
                </Button>
                <Button onClick={save} loading={posting.pending}>
                  {!posting.pending && <Save />}
                  Post voucher
                </Button>
              </CardFooter>
            </div>
          </Card>

          <Card className="xl:col-span-5" loading={posting.pending} loadingLabel="Posting voucher...">
            <CardHeader title="Transfer preview" description="Balances before and after this voucher." />
            <CardBody>
              <div className="reveal" data-open={showPreview}>
                <div>
                  <div className="flex flex-col items-stretch gap-3">
                    <PreviewAccount label="From" code={form.from} before={balances[form.from] ?? 0} after={(balances[form.from] ?? 0) - delta} />
                    <div className="flex items-center justify-center gap-2 text-sm font-semibold text-primary">
                      <ArrowDown className="size-4" />
                      {formatAmount(delta)}
                    </div>
                    <PreviewAccount label="To" code={form.to} before={balances[form.to] ?? 0} after={(balances[form.to] ?? 0) + delta} />
                  </div>
                </div>
              </div>
              {!showPreview && (
                <p className="py-10 text-center text-sm text-muted">Pick a from and a to account to preview the transfer.</p>
              )}
            </CardBody>
          </Card>
        </div>

        <DataTable
          title="JV history"
          description="Posted journal vouchers"
          columns={columns}
          data={rows}
          rowKey={(r) => r.id}
          searchPlaceholder="Search voucher, account, remark..."
          loading={initialLoad ? "skeleton" : posting.pending || deleteAction.pending}
          footer={(list) => (
            <TotalsRow
              aligns={["left", "left", "left", "left", "left", "right"]}
              cells={[`Total (${list.length})`, "", "", "", "", <Amount key="a" value={sum(list, (r) => r.amount)} />]}
            />
          )}
        />
      </div>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? `Voucher ${viewing.voucher}` : "Voucher"}
        description={viewing ? formatDate(viewing.date) : undefined}
        footer={<Button onClick={() => setViewing(null)}>Close</Button>}
      >
        {viewing && (
          <div className="divide-y divide-line">
            <KeyValue label="From account" value={personLabel(viewing.from)} />
            <KeyValue label="To account" value={personLabel(viewing.to)} />
            <KeyValue label="Type" value={<Badge tone={viewing.type === "Receive" ? "success" : "danger"}>{viewing.type}</Badge>} />
            <KeyValue label="Amount" value={formatAmount(viewing.amount)} />
            <KeyValue label="Remark" value={viewing.remark} />
            <KeyValue label="IP address" value={<span className="font-mono text-xs">{viewing.ip}</span>} />
            <KeyValue label="Added by" value={viewing.addedBy} />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove(deleting)}
        title="Delete voucher?"
        confirmLabel="Delete"
        description={
          deleting ? (
            <>
              <span className="font-medium text-fg">{deleting.voucher}</span> ({formatAmount(deleting.amount)}) will be deleted and both balances reversed.
            </>
          ) : undefined
        }
      />
    </>
  );
}

function PreviewAccount({ label, code, before, after }: { label: string; code: string; before: number; after: number }) {
  return (
    <div className="rounded-xl border border-line bg-subtle/50 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
        {code && <span className="truncate text-sm font-medium text-fg">{code ? personLabel(code) : ""}</span>}
      </div>
      <div className="flex items-center justify-between gap-2 text-sm">
        <CrDr value={before} />
        <ArrowRight className="size-4 text-faint" aria-hidden />
        <CrDr value={after} className={cn("text-base")} />
      </div>
    </div>
  );
}
