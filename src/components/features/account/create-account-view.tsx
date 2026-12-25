"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, Gauge, Handshake, Plus, Save, ShieldCheck, UserCog, Wallet } from "lucide-react";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  CheckboxGroup,
  DateTimePicker,
  EmptyState,
  FloatingField,
  Input,
  MultiSelect,
  PageHeader,
  SegmentedControl,
  Select,
  Switch,
  Tabs,
  TimePicker,
  enterToNextField,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { useViewer } from "@/components/providers/viewer-provider";
import { ACCOUNT_TYPES, SEGMENTS, brokerDefaultPartnership, brokerOptions, type AccountType, type Segment } from "@/lib/mock/common";
import { CREATABLE_BY, ROLE_SHORT, allAccounts } from "@/lib/mock/users";
import {
  SEGMENT_SCRIPTS,
  USER_TOGGLES,
  newCommissionRow,
  newScriptLimitRow,
  rowId,
  type AccountFormValues,
  type BrokerCommission,
  type BrokerRow,
  type BrokerageType,
  type CommissionRow,
  type MarginType,
  type ScriptLimitRow,
  type SegmentSettings,
  type TimeUnit,
  type TxnType,
} from "@/lib/mock/accounts";
import { cn } from "@/lib/utils";
import { NumInput, PasswordInput, RemoveRowButton } from "./form-bits";
import { SEGMENT_CONFIG, brokerageTypeLabel, marginTypeLabel } from "./segment-config";
import { hasMainMargin, segmentMarginCheck, validateAccount, type SegmentMarginInfo } from "./account-validation";
import { getAdminSettings } from "@/lib/api/admin-settings";
import { ScriptSettings, type ScriptField } from "./script-settings";
import { BrokerCommissionRow } from "./broker-commission";

export interface CreateAccountViewProps {
  mode: "create" | "edit";
  initialValues: AccountFormValues;
  accountId?: string;
}

/**
 * Create / edit account: the Bullnex layout (one page: Account · User · Broker panels side by side,
 * Create User, then market tabs with Brokerage / Margin / Other cards).
 */
export function CreateAccountView({ mode, initialValues }: CreateAccountViewProps) {
  const { viewer } = useViewer();
  const allowed = CREATABLE_BY[viewer.role];
  if (mode === "create" && allowed.length === 0) {
    return (
      <>
        <PageHeader title="Create Account" breadcrumbs={[{ label: "User" }, { label: "Create Account" }]} />
        <Card>
          <EmptyState title="You can't create accounts" description={`A ${viewer.role} login has no account types to create.`} />
        </Card>
      </>
    );
  }
  return <AccountForm key={viewer.role} mode={mode} initialValues={initialValues} allowed={allowed} createdUnder={`${viewer.loginId} (${ROLE_SHORT[viewer.role]})`} />;
}

const MAX_BROKERS = 3;

/**
 * For now (frontend only) every account type can be picked on Create Account, whatever the login.
 * The hierarchy rule is CREATABLE_BY in lib/mock/users.ts: use `allowed` here again to bring it back.
 */
const ACCOUNT_TYPE_OPTIONS = [...ACCOUNT_TYPES];

const SPANS: Record<number, string> = { 2: "sm:col-span-2", 3: "sm:col-span-3", 4: "sm:col-span-4", 5: "sm:col-span-5", 6: "sm:col-span-6", 7: "sm:col-span-7" };
/** Column span in the 12-column field grid: full width on phones (half when `pair`), `n` columns from sm up. */
const span = (n: number, pair = false) => cn(pair ? "col-span-6" : "col-span-12", SPANS[n]);

type ToggleKey = (typeof USER_TOGGLES)[number]["key"];
/** Toggles that can only be on while another toggle is on (child → parent). */
const TOGGLE_REQUIRES: Partial<Record<ToggleKey, ToggleKey>> = { rolloverInSquareMode: "onlyPositionSquareoff" };

const BROKER_COLORS = ["bg-primary", "bg-success", "bg-warning"];

/** Stacked bar: each active broker's share, and what is left for the client side. */
function BrokerShareBar({ brokers, labelOf }: { brokers: BrokerRow[]; labelOf: (code: string) => string | undefined }) {
  const parts = brokers.map((b, i) => ({ b, i, pct: b.active ? Math.max(0, Number(b.partnership) || 0) : 0 }));
  const total = parts.reduce((s, p) => s + p.pct, 0);
  const over = total > 100;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-fg">Brokerage share</span>
        <span className={cn("tabular-nums", over ? "font-medium text-danger" : "text-muted")}>
          Brokers {total}% · {over ? `${total - 100}% over the limit` : `Remaining ${100 - total}%`}
        </span>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-subtle" aria-hidden>
        {parts.map(({ b, i, pct }) => (
          <span
            key={b.id}
            className={cn("h-full transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]", over ? "bg-danger" : BROKER_COLORS[i % BROKER_COLORS.length])}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
        {parts.map(({ b, i, pct }) => (
          <span key={b.id} className={cn("flex items-center gap-1.5", !b.active && "opacity-50")}>
            <span className={cn("size-1.5 rounded-full", BROKER_COLORS[i % BROKER_COLORS.length])} />
            {labelOf(b.broker) ?? `Broker ${i + 1}`} · {pct}%
          </span>
        ))}
      </div>
    </div>
  );
}

/** Downline share for a given "my" share: 100 − my, or "" while my is empty / invalid. */
const downlineFor = (my: string) => {
  const n = Number(my);
  return my === "" || Number.isNaN(n) || n < 0 || n > 100 ? "" : String(Number((100 - n).toFixed(2)));
};

/** Two-colour bar showing how 100% is split between me and the downline. */
function PartnershipBar({ my, className }: { my: string; className?: string }) {
  const n = Number(my);
  const valid = my !== "" && !Number.isNaN(n) && n >= 0 && n <= 100;
  const mine = valid ? n : 0;
  return (
    <div className={cn("-mt-1.5 space-y-1", className)} aria-hidden>
      <div className="flex h-1.5 overflow-hidden rounded-full bg-subtle">
        <span className="bg-primary transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: `${mine}%` }} />
        <span className="bg-success/70 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: valid ? `${100 - mine}%` : "0%" }} />
      </div>
      <p className="flex justify-between text-[11px] text-muted">
        <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-primary" />My {valid ? `${mine}%` : "—"}</span>
        <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-success/70" />Downline {valid ? `${downlineFor(my)}%` : "—"}</span>
      </p>
    </div>
  );
}

const TIME_UNITS = [{ value: "sec", label: "sec" }, { value: "min", label: "min" }, { value: "hr", label: "hr" }];

function GroupTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">{children}</p>;
}
const importOptions = allAccounts
  .filter((a) => a.type === "Client" || a.type === "Master")
  .slice(0, 14)
  .map((a) => ({ value: a.loginId, label: `${a.loginId} · ${a.name}` }));

function AccountForm({
  mode,
  initialValues,
  allowed,
  createdUnder,
}: {
  mode: "create" | "edit";
  initialValues: AccountFormValues;
  allowed: AccountType[];
  createdUnder: string;
}) {
  const toast = useToast();
  const router = useRouter();
  const isEdit = mode === "edit";
  const [values, setValues] = useState<AccountFormValues>(() =>
    !isEdit && !initialValues.accountType && allowed.length === 1 ? { ...initialValues, accountType: allowed[0] } : initialValues,
  );
  const [submitted, setSubmitted] = useState(false);
  const [activeSeg, setActiveSeg] = useState<Segment | "">("");
  // Which way the market tabs moved, so the cards slide in from that side.
  const [segDir, setSegDir] = useState<"next" | "prev">("next");
  const save = useSimulatedAction(800);

  // New account: pre-fill Password with the default password from Settings (only if nothing typed yet).
  // Edit has no Password field, so it makes no call. If it can't be read, the field just stays empty.
  useEffect(() => {
    if (isEdit) return;
    const ctrl = new AbortController();
    getAdminSettings(ctrl.signal)
      .then(({ data }) => setValues((v) => (v.password ? v : { ...v, password: data.default_password })))
      .catch(() => {});
    return () => ctrl.abort();
  }, [isEdit]);

  const t = values.accountType;
  const set = (patch: Partial<AccountFormValues>) => setValues((v) => ({ ...v, ...patch }));
  const errors = useMemo(() => validateAccount(values, mode), [values, mode]);
  // Shown live (not only after submit), so the user sees how much margin is left while typing.
  const segMargins = useMemo(() => segmentMarginCheck(values), [values]);
  const err = (k: string) => (submitted ? errors[k] : undefined);

  const isClient = t === "Client";
  const isBroker = t === "Broker";
  /** Account Limit only exists for accounts that create downline accounts. */
  const hasLimit = !!t && !isClient && !isBroker;
  /** Password, Account Limit, My and Downline partnership all on one row. */
  const fourCols = hasLimit && !isEdit;
  const markets = SEGMENTS.filter((s) => values.marketAccess.includes(s));
  const seg = activeSeg && markets.includes(activeSeg) ? activeSeg : markets[0];

  const setMarkets = (next: Segment[]) => {
    const added = next.find((s) => !values.marketAccess.includes(s));
    set({ marketAccess: next, userMarketAccess: values.userMarketAccess.filter((s) => next.includes(s)) });
    if (added) setActiveSeg(added);
  };
  const setSegment = (s: Segment, patch: Partial<SegmentSettings>) =>
    setValues((v) => ({ ...v, segments: { ...v.segments, [s]: { ...v.segments[s], ...patch } } }));

  const submit = () => {
    setSubmitted(true);
    const keys = Object.keys(errors);
    if (keys.length) {
      toast({ title: "Check the form", description: `${keys.length} field${keys.length === 1 ? "" : "s"} need attention`, tone: "danger" });
      return;
    }
    save.run(() => {
      toast({ title: isEdit ? "Changes saved" : "User created", description: `${values.name} (${values.code}) · ${t}` });
      router.push("/admin_side_user");
    });
  };

  const createButton = (
    <Button onClick={submit} loading={save.pending}>
      {!save.pending && <Save />}
      {isEdit ? "Save Changes" : "Create User"}
    </Button>
  );

  const brokersChosen = values.brokers.filter((b) => b.broker).map((b) => ({ id: b.id, label: brokerOptions.find((o) => o.value === b.broker)?.label ?? b.broker }));

  return (
    <>
      <PageHeader
        title={isEdit ? "Edit Account" : "Create Account"}
        description={isEdit ? `Update settings for ${initialValues.name} (${initialValues.code}).` : "Every setting on one page."}
        breadcrumbs={[{ label: "User" }, { label: isEdit ? "Edit Account" : "Create Account" }]}
      />

      <div className="space-y-5" onKeyDown={enterToNextField}>
        {/* Two columns: Account Setting (+ Broker Details) | User Setting */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {/* Left column: Account Setting, then Broker Details for clients */}
          <div className="space-y-4">
            {/* Panel A: Account Setting */}
            <Card className="animate-rise-in">
              <CardHeader icon={<UserCog />} title="Account Setting" />
              <CardBody className="space-y-5">
                {/* Same look as User Setting: labels on the border, 40px fields, small group titles. */}
                <div>
                  <GroupTitle>Account details</GroupTitle>
                  <div className="grid grid-cols-12 gap-x-3 gap-y-4">
                    <FloatingField label="Account Type" required error={err("accountType")} hint={isEdit ? "Can't be changed" : `Created under ${createdUnder}`} className={span(4)}>
                      <Select
                        options={isEdit && t ? [t] : ACCOUNT_TYPE_OPTIONS}
                        value={t}
                        onChange={(v) => set({ accountType: v as AccountType | "" })}
                        placeholder="Select type"
                        disabled={isEdit}
                        invalid={!!err("accountType")}
                      />
                    </FloatingField>
                    <FloatingField label="Account Code" required error={err("code")} hint={isEdit ? "Can't be changed" : undefined} className={span(4)}>
                      <Input data-autofocus placeholder="Ex: AC3344" maxLength={15} value={values.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} invalid={!!err("code")} disabled={isEdit} />
                    </FloatingField>
                    <FloatingField label="Account Name" required error={err("name")} className={span(4)}>
                      <Input placeholder="Ex: Test" value={values.name} onChange={(e) => set({ name: e.target.value })} invalid={!!err("name")} />
                    </FloatingField>
                  </div>
                </div>

                {(!isEdit || t !== "Client") && (
                  <div>
                    <GroupTitle>{t && !isClient ? "Login & partnership" : "Login"}</GroupTitle>
                    {/* With Account Limit: own column sizes so Password gets more room and the limit only what its label needs. */}
                    <div className={fourCols ? "grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-[1.4fr_0.9fr_1fr_1fr]" : "grid grid-cols-12 gap-x-3 gap-y-4"}>
                      {!isEdit && (
                        <FloatingField label="Password" required error={err("password")} className={fourCols ? "col-span-2 sm:col-span-1" : span(isClient || !t ? 6 : 4)}>
                          <PasswordInput placeholder="Abc@1123" autoComplete="new-password" value={values.password} onChange={(e) => set({ password: e.target.value })} invalid={!!err("password")} />
                        </FloatingField>
                      )}
                                          {hasLimit && (
                        <FloatingField label="Account Limit" error={err("accountLimit")} className={fourCols ? "col-span-2 sm:col-span-1" : span(3, true)}>
                          <Input inputMode="numeric" maxLength={6} placeholder="1" value={values.accountLimit} onChange={(e) => set({ accountLimit: e.target.value.replace(/\D/g, "") })} invalid={!!err("accountLimit")} />
                        </FloatingField>
                      )}
                      {t && !isClient && (
                        <>
                          {/* Downline is always 100 − My, so only My is typed. */}
                          <FloatingField label="My Partnership" required error={err("myPartnership")} className={fourCols ? "col-span-1" : span(4, true)}>
                            <NumInput
                              min={0}
                              max={100}
                              placeholder="10"
                              rightSlot="%"
                              value={values.myPartnership}
                              onChange={(e) => set({ myPartnership: e.target.value, downlinePartnership: downlineFor(e.target.value) })}
                              invalid={!!err("myPartnership")}
                            />
                          </FloatingField>
                          <FloatingField label="Downline (auto)" className={fourCols ? "col-span-1" : span(4, true)}>
                            <Input readOnly tabIndex={-1} aria-label="Downline partnership, filled automatically" rightSlot="%" placeholder="90" value={downlineFor(values.myPartnership)} className="cursor-default bg-subtle text-muted focus:ring-0" />
                          </FloatingField>
                          <PartnershipBar my={values.myPartnership} className={fourCols ? "col-span-2 sm:col-start-3" : "col-span-12 sm:col-start-5 sm:col-span-8"} />
                        </>
                      )}
                      {isBroker && (
                        <FloatingField label="Default Partnership" required error={err("defaultPartnership")} hint="Used by default when this broker is linked to a client." className={span(4)}>
                          <NumInput min={1} max={100} placeholder="20" rightSlot="%" value={values.defaultPartnership} onChange={(e) => set({ defaultPartnership: e.target.value })} invalid={!!err("defaultPartnership")} />
                        </FloatingField>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <GroupTitle>Balance &amp; notes</GroupTitle>
                  <div className="grid grid-cols-12 gap-x-3 gap-y-4">
                    <FloatingField label="Opening Balance" error={err("openingBalance")} className={span(6)}>
                      <div className="flex gap-2">
                        <NumInput min={0} placeholder="0" value={values.openingBalance} onChange={(e) => set({ openingBalance: e.target.value })} invalid={!!err("openingBalance")} />
                        <SegmentedControl
                          size="sm"
                          className="h-10 shrink-0"
                          aria-label="Credit or debit"
                          options={[{ value: "CREDIT", label: "Credit" }, { value: "DEBIT", label: "Debit" }]}
                          tones={{ CREDIT: "success", DEBIT: "danger" }}
                          value={values.txnType}
                          onChange={(v) => set({ txnType: v as TxnType })}
                        />
                      </div>
                    </FloatingField>
                    <FloatingField label="User Notes" className={span(6)}>
                      <Input placeholder="Enter remark" value={values.notes} onChange={(e) => set({ notes: e.target.value })} />
                    </FloatingField>
                  </div>
                </div>

                {!isBroker && (
                  <div>
                    <GroupTitle>
                      Market access <span className="text-danger">*</span>
                    </GroupTitle>
                    <MarketChecks options={SEGMENTS} value={values.marketAccess} onChange={(v) => setMarkets(v as Segment[])} />
                    {err("marketAccess") && <p className="mt-1.5 text-xs text-danger">{err("marketAccess")}</p>}
                  </div>
                )}
              </CardBody>
            </Card>

            {/* Broker Details (clients only): under Account Setting, filling the left column */}
            {isClient && (
              <Card className="animate-rise-in [animation-delay:80ms]">
                <CardHeader icon={<Handshake />} title="Broker Details" description="Brokers linked to this client and their share of the brokerage." />
                <CardBody className="space-y-4">
                  <BrokerShareBar brokers={values.brokers} labelOf={(code) => brokerOptions.find((o) => o.value === code)?.label} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {values.brokers.map((b, i) => {
                      const patch = (p: Partial<BrokerRow>) => set({ brokers: values.brokers.map((x) => (x.id === b.id ? { ...x, ...p } : x)) });
                      const label = brokerOptions.find((o) => o.value === b.broker)?.label;
                      const takenByOthers = new Set(values.brokers.filter((x) => x.id !== b.id).map((x) => x.broker));
                      return (
                        <div
                          key={b.id}
                          className={cn(
                            "flex animate-rise-in flex-col gap-4 rounded-xl border p-4 transition-[background-color,border-color,opacity] duration-200",
                            b.active ? "border-line bg-surface" : "border-dashed border-line bg-subtle/40",
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className={cn("size-2.5 shrink-0 rounded-full", BROKER_COLORS[i % BROKER_COLORS.length], !b.active && "opacity-40")} aria-hidden />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-fg">{label ?? `Broker ${i + 1}`}</p>
                              <p className="text-xs text-muted">{b.active ? "Active" : "Inactive: earns nothing"}</p>
                            </div>
                            <Switch size="sm" tone="status" aria-label={`Broker ${i + 1} active`} checked={b.active} onCheckedChange={(c) => patch({ active: c })} />
                            {values.brokers.length > 1 && (
                              <RemoveRowButton label={`Remove broker ${i + 1}`} onClick={() => set({ brokers: values.brokers.filter((x) => x.id !== b.id) })} />
                            )}
                          </div>
                          <FloatingField label="Broker" required error={err(`broker-${b.id}`)}>
                            <Select
                              options={brokerOptions.map((o) => ({ ...o, disabled: takenByOthers.has(o.value) }))}
                              placeholder="Select broker"
                              value={b.broker}
                              // Picking a broker fills in its Default Partnership (only if no share typed yet).
                              onChange={(v) => patch({ broker: v, partnership: b.partnership || brokerDefaultPartnership(v) })}
                              invalid={!!err(`broker-${b.id}`)}
                            />
                          </FloatingField>
                          <FloatingField label="Partnership" required error={err(`brokerPct-${b.id}`)} hint={err(`brokerPct-${b.id}`) || !b.broker ? undefined : "Filled from the broker's default; change if needed."}>
                            <NumInput min={1} max={100} placeholder="20" rightSlot="%" value={b.partnership} onChange={(e) => patch({ partnership: e.target.value })} invalid={!!err(`brokerPct-${b.id}`)} />
                          </FloatingField>
                        </div>
                      );
                    })}
                    {values.brokers.length < MAX_BROKERS && (
                      <button
                        type="button"
                        onClick={() => set({ brokers: [...values.brokers, { id: rowId("broker"), broker: "", partnership: "", active: true }] })}
                        className="group flex min-h-[11rem] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong/70 text-sm font-medium text-muted transition-colors duration-200 hover:border-primary/50 hover:bg-primary-soft/30 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
                      >
                        <span className="flex size-9 items-center justify-center rounded-full bg-subtle transition-colors group-hover:bg-primary-soft">
                          <Plus className="size-4" />
                        </span>
                        Add broker
                        <span className="text-xs font-normal text-faint">{MAX_BROKERS - values.brokers.length} more allowed</span>
                      </button>
                    )}
                  </div>
                  {err("brokersTotal") && <p className="text-xs text-danger">{err("brokersTotal")}</p>}
                </CardBody>
              </Card>
            )}
          </div>

          {/* Panel B: User Setting */}
          {!isBroker && (
            <Card className="animate-rise-in [animation-delay:40ms]">
              <CardHeader icon={<ShieldCheck />} title="User Setting" />
              <CardBody className="space-y-5">
                <div>
                  <GroupTitle>Trading rules</GroupTitle>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {USER_TOGGLES.map((tg) => {
                      const parent = TOGGLE_REQUIRES[tg.key];
                      const locked = !!parent && !values.toggles[parent];
                      const on = values.toggles[tg.key] && !locked;
                      return (
                        <Switch
                          key={tg.key}
                          size="sm"
                          tone="status"
                          disabled={locked}
                          className={cn(
                            "rounded-lg border px-3 py-2 transition-[background-color,border-color,opacity] duration-200",
                            on ? "border-success/30 bg-success-soft/40" : "border-line",
                            locked ? "cursor-not-allowed opacity-60" : !on && "hover:bg-subtle/60",
                          )}
                          label={
                            <span className="block text-xs leading-snug">
                              {tg.label}
                              {parent && (
                                // Hint folds away smoothly once the parent toggle is on.
                                <span className="reveal" data-open={locked}>
                                  <span>
                                    <span className="block pt-0.5 text-[11px] text-faint">Turn on &ldquo;{USER_TOGGLES.find((x) => x.key === parent)?.label}&rdquo; first</span>
                                  </span>
                                </span>
                              )}
                            </span>
                          }
                          checked={on}
                          onCheckedChange={(c) => {
                            const next = { ...values.toggles, [tg.key]: c };
                            // Turning a parent off also turns off the toggles that depend on it.
                            if (!c) for (const [child, p] of Object.entries(TOGGLE_REQUIRES)) if (p === tg.key) next[child as ToggleKey] = false;
                            set({ toggles: next });
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <GroupTitle>Limits &amp; alerts</GroupTitle>
                  {/* Labels sit on the field border */}
                  <div className="grid grid-cols-12 gap-x-3 gap-y-4">
                    <FloatingField label="Alert" error={err("alertPct")} className={span(3, true)}>
                      <NumInput min={0} max={100} placeholder="100" rightSlot="%" value={values.alertPct} onChange={(e) => set({ alertPct: e.target.value })} invalid={!!err("alertPct")} />
                    </FloatingField>
                    <FloatingField label="Beep on Alert" error={err("beepPct")} className={span(3, true)}>
                      <NumInput min={0} max={100} placeholder="100" rightSlot="%" value={values.beepPct} onChange={(e) => set({ beepPct: e.target.value })} invalid={!!err("beepPct")} />
                    </FloatingField>
                    <FloatingField label="M2M Loss" error={err("m2mLoss")} className={span(3, true)}>
                      <NumInput min={0} placeholder="1000" value={values.m2mLoss} onChange={(e) => set({ m2mLoss: e.target.value })} invalid={!!err("m2mLoss")} />
                    </FloatingField>
                    <FloatingField label="M2M Profit" error={err("m2mProfit")} className={span(3, true)}>
                      <NumInput min={0} placeholder="1000" value={values.m2mProfit} onChange={(e) => set({ m2mProfit: e.target.value })} invalid={!!err("m2mProfit")} />
                    </FloatingField>
                    <FloatingField label="All Segment Main Margin" error={err("segmentMargin")} className={span(6)}>
                      <NumInput min={0} placeholder="500000" value={values.segmentMargin} onChange={(e) => set({ segmentMargin: e.target.value })} invalid={!!err("segmentMargin")} />
                    </FloatingField>
                  </div>
                </div>

                <div>
                  <GroupTitle>Timing</GroupTitle>
                  <div className="grid grid-cols-12 gap-x-3 gap-y-4">
                    <FloatingField label="Account Expiry" className={span(6)}>
                      <DateTimePicker value={values.expiryDateTime} onChange={(v) => set({ expiryDateTime: v })} placeholder="Select date & time" />
                    </FloatingField>
                    <FloatingField label="BTST Today" hint={!values.toggles.btstStbt ? "Enable BTST / STBT" : undefined} className={span(3, true)}>
                      <TimePicker value={values.todayTime} onChange={(v) => set({ todayTime: v })} minuteStep={5} disabled={!values.toggles.btstStbt} />
                    </FloatingField>
                    <FloatingField label="Tomorrow" className={span(3, true)}>
                      <TimePicker value={values.tomorrowTime} onChange={(v) => set({ tomorrowTime: v })} minuteStep={5} disabled={!values.toggles.btstStbt} />
                    </FloatingField>
                    <FloatingField label="Trade Square Time" className={span(6)}>
                      <div className="flex gap-2">
                        <NumInput min={0} inputMode="numeric" placeholder="1000" value={values.tradeSquareTime} onChange={(e) => set({ tradeSquareTime: e.target.value })} />
                        <Select className="w-24 shrink-0" options={TIME_UNITS} value={values.tradeSquareUnit} onChange={(v) => set({ tradeSquareUnit: (v || "sec") as TimeUnit })} aria-label="Time unit" />
                      </div>
                    </FloatingField>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

        </div>

        <div className="flex justify-end">{createButton}</div>

        {/* Market section */}
        {!isBroker && seg && (
          <div className="space-y-4">
            <Tabs
              value={seg}
              onChange={(v) => {
                setSegDir(markets.indexOf(v as Segment) < markets.indexOf(seg) ? "prev" : "next");
                setActiveSeg(v as Segment);
              }}
              items={markets.map((m) => ({ value: m, label: m }))}
            />
            <MarketCards
              key={seg}
              dir={segDir}
              segment={seg}
              value={values.segments[seg]}
              onChange={(p) => setSegment(seg, p)}
              orderLimitError={err(`orderLimit-${seg}`)}
              segMargin={segMargins[seg]?.afterSubmit && !submitted ? { ...segMargins[seg], error: undefined } : segMargins[seg]}
              mainMargin={values.segmentMargin}
              isClient={isClient}
              brokers={brokersChosen}
            />
            <div className="flex justify-end">{createButton}</div>
          </div>
        )}
      </div>
    </>
  );
}

/** "All" + one checkbox per market, in one row. */
function MarketChecks({ options, value, onChange }: { options: readonly string[]; value: string[]; onChange: (v: string[]) => void }) {
  if (options.length === 0) return <p className="text-xs text-faint">No markets</p>;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Checkbox label="All" checked={value.length === options.length} onCheckedChange={(c) => onChange(c ? [...options] : [])} />
      <CheckboxGroup options={options} value={value} onChange={onChange} className="flex flex-wrap gap-x-4 gap-y-2" />
    </div>
  );
}

/* ---------------- Market cards: Brokerage / Margin / Other ---------------- */

/** Card body split into titled sections with a hairline between them. */
const SECTIONS = "divide-y divide-line/70 [&>section]:py-4 [&>section:first-child]:pt-0 [&>section:last-child]:pb-0";

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">{title}</p>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Currency sign inside money inputs; undefined for segments without one. */
const currencySign = (c?: string) => (c ? <span className="text-[13px] font-medium text-muted">{c}</span> : undefined);
const LQV_OPTIONS = [{ value: "LOT", label: "Lot" }, { value: "QTY", label: "Qty" }, { value: "VALUE", label: "Value" }];

interface MarketCardsProps {
  /** Slide direction when the market tab changes. */
  dir: "next" | "prev";
  segment: Segment;
  value: SegmentSettings;
  onChange: (patch: Partial<SegmentSettings>) => void;
  orderLimitError?: string;
  /** Live check of this segment's share of the All Segment Main Margin. */
  segMargin?: SegmentMarginInfo;
  mainMargin: string;
  isClient: boolean;
  brokers: { id: string; label: string }[];
}

function MarketCards({ dir, segment, value, onChange, orderLimitError, segMargin, mainMargin, isClient, brokers }: MarketCardsProps) {
  const toast = useToast();
  const cfg = SEGMENT_CONFIG[segment];
  const brokerageTypes = isClient ? cfg.clientBrokerageTypes : cfg.dealerBrokerageTypes;
  const brokerageType = brokerageTypes.includes(value.brokerageType) ? value.brokerageType : brokerageTypes[0];
  const marginTypes = cfg.marginTypes;
  const marginType = marginTypes.includes(value.marginType) ? value.marginType : marginTypes[0];
  const isMarginPct = marginType === "percentage";
  const slide = dir === "next" ? "animate-tab-next" : "animate-tab-prev";
  const money = currencySign(cfg.currency);
  // Commission is a rate when the brokerage type is Percentage, else money.
  const commMoney = brokerageType === "PERCENTAGE" ? undefined : money;
  const commissionFields: ScriptField<CommissionRow>[] = [
    { key: "delivery", label: "Delivery Comm", prefix: commMoney },
    { key: "intraday", label: "Intraday Comm", prefix: commMoney },
  ];
  const marginPctError = isMarginPct && value.marginValue !== "" && (Number(value.marginValue) < 0 || Number(value.marginValue) > 100) ? "Between 0 and 100" : undefined;
  const limitFields: ScriptField<ScriptLimitRow>[] = [
    ...(cfg.lqv ? [{ key: "lqv" as const, label: "L/Q/V", options: LQV_OPTIONS }] : []),
    { key: "minOrder", label: "Min Order" },
    { key: "maxOrder", label: "Max Order" },
    { key: "positionLimit", label: "Position Limit" },
    ...(cfg.strike ? [{ key: "strike" as const, label: "Strike" }] : []),
  ];
  const scriptOptions = ["ALL", ...SEGMENT_SCRIPTS[segment]].map((s) => ({ value: s, label: s === "ALL" ? "All" : s }));

  const importFrom = (what: string) => (code: string) => {
    if (!code) return;
    const n = Number(code.replace(/\D/g, "")) || 1;
    if (what === "Brokerage") onChange({ deliveryComm: String(((n % 5) + 1) / 100), intradayComm: String(((n % 3) + 1) / 100) });
    if (what === "Margin") onChange({ marginValue: String(10 + (n % 20)) });
    if (what === "Other") onChange({ minRateScriptBlock: String(20 + (n % 30)), orderLimitMin: "1", orderLimitMax: String(50 + (n % 5) * 10), limitOrder: true });
    toast({ title: "Settings imported", description: `${segment} ${what.toLowerCase()} copied from ${code}`, tone: "info" });
  };
  const importAction = (what: string) => (
    <Select size="sm" className="w-40" options={importOptions} value="" onChange={importFrom(what)} placeholder="Copy from user" aria-label={`Copy ${what.toLowerCase()} settings from a user`} />
  );
  const commUnit = brokerageType === "PERCENTAGE" ? { rightSlot: "%" } : { leftIcon: money };
  const permissions = [
    { key: "shortSell", label: "Short sell" },
    { key: "limitOrder", label: "Limit orders" },
    { key: "freshLimit", label: "Fresh limit orders" },
    { key: "qtyTrading", label: "Quantity trading" },
  ] as const;

  const setBroker = (id: string, patch: Partial<BrokerCommission>) => {
    const cur = value.brokerCommissions[id] ?? { delivery: "", intraday: "", rows: [] };
    onChange({ brokerCommissions: { ...value.brokerCommissions, [id]: { ...cur, ...patch } } });
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      {/* Brokerage Details */}
      <Card className={slide}>
        <CardHeader icon={<Coins />} title="Brokerage" description={cfg.description} actions={importAction("Brokerage")} />
        <CardBody className={SECTIONS}>
          <Section title="Brokerage type" hint="How commission is charged on each trade.">
            <SegmentedControl
              block
              aria-label="Brokerage type"
              options={brokerageTypes.map((b) => ({ value: b, label: brokerageTypeLabel[b] }))}
              value={brokerageType}
              onChange={(v) => onChange({ brokerageType: v as BrokerageType })}
            />
          </Section>
          {isClient ? (
            <Section title="Commission" hint={brokerageType === "PERCENTAGE" ? "Percent of the trade value." : `Charged per ${brokerageType === "LOT" ? "lot" : "trade"}.`}>
              <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                <FloatingField label="Delivery">
                  <NumInput min={0} placeholder="0" {...commUnit} value={value.deliveryComm} onChange={(e) => onChange({ deliveryComm: e.target.value })} />
                </FloatingField>
                <FloatingField label="Intraday">
                  <NumInput min={0} placeholder="0" {...commUnit} value={value.intradayComm} onChange={(e) => onChange({ intradayComm: e.target.value })} />
                </FloatingField>
              </div>
            </Section>
          ) : (
            <Section title="Minimum brokerage" hint="The least brokerage charged on a trade.">
              <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                <FloatingField label={`${brokerageTypeLabel[brokerageType]} wise`} className="col-span-2">
                  <NumInput min={0} placeholder="0" {...commUnit} value={value.minTypeBrokerage} onChange={(e) => onChange({ minTypeBrokerage: e.target.value })} />
                </FloatingField>
                {cfg.dealerMinFields && (
                  <>
                    <FloatingField label="Min % wise">
                      <NumInput min={0} placeholder="0" rightSlot="%" value={value.minPercentBrokerage} onChange={(e) => onChange({ minPercentBrokerage: e.target.value })} />
                    </FloatingField>
                    <FloatingField label="Min Lot wise">
                      <NumInput min={0} placeholder="0" leftIcon={money} value={value.minLotBrokerage} onChange={(e) => onChange({ minLotBrokerage: e.target.value })} />
                    </FloatingField>
                  </>
                )}
              </div>
            </Section>
          )}
          <Section title="Per script" hint="Different commission for chosen scripts.">
            <ScriptSettings
              label="Script-wise brokerage"
              title={`${segment} · Brokerage scripts`}
              description="Delivery and intraday commission per script."
              scripts={scriptOptions}
              fields={commissionFields}
              rows={value.commissions}
              onChange={(rows) => onChange({ commissions: rows })}
              makeRow={(d) => ({ ...newCommissionRow(), ...d })}
            />
          </Section>
          {isClient && brokers.length > 0 && (
            <Section title="Broker commission" hint="What each linked broker earns.">
              <div className="space-y-2">
                {brokers.map((b) => (
                  <BrokerCommissionRow
                    key={b.id}
                    segment={segment}
                    label={b.label}
                    value={value.brokerCommissions[b.id] ?? { delivery: "", intraday: "", rows: [] }}
                    onChange={(patch) => setBroker(b.id, patch)}
                    scripts={scriptOptions}
                    fields={commissionFields}
                    makeRow={(d) => ({ ...newCommissionRow(), ...d })}
                    unit={commUnit}
                  />
                ))}
              </div>
            </Section>
          )}
        </CardBody>
      </Card>

      {/* Margin Details */}
      <Card className={cn(slide, "[animation-delay:50ms]")}>
        <CardHeader icon={<Wallet />} title="Margin" description="Trading limit" actions={importAction("Margin")} />
        <CardBody className={SECTIONS}>
          <Section
            title="Segment margin"
            hint={hasMainMargin(mainMargin) ? `${segment}'s share of the All Segment Main Margin (${Number(mainMargin).toLocaleString("en-IN")}).` : "Enter All Segment Main Margin in User Setting first."}
          >
            <FloatingField
              label="Segment Margin"
              error={segMargin?.error}
              hint={
                segMargin?.error || segMargin?.available == null
                  ? undefined
                  : `Left after this: ${Math.max(0, segMargin.available - (Number(value.allocatedMargin) || 0)).toLocaleString("en-IN")} of ${segMargin.available.toLocaleString("en-IN")} available`
              }
            >
              <NumInput min={0} placeholder="0" value={value.allocatedMargin} onChange={(e) => onChange({ allocatedMargin: e.target.value })} invalid={!!segMargin?.error} disabled={!hasMainMargin(mainMargin)} />
            </FloatingField>
          </Section>
          {marginTypes.length > 1 && (
            <Section title="Margin type" hint="What the total margin is counted in.">
              <SegmentedControl
                block
                aria-label="Margin type"
                options={marginTypes.map((m) => ({ value: m, label: marginTypeLabel[m] }))}
                value={marginType}
                onChange={(v) => onChange({ marginType: v as MarginType })}
              />
            </Section>
          )}
          <Section title="Margin limit" hint={isMarginPct ? "Percent of the balance usable as margin." : `Total margin allowed, in ${marginTypeLabel[marginType].toLowerCase()}s.`}>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <FloatingField label={`Total (${marginTypeLabel[marginType]})`} error={marginPctError}>
                <NumInput min={0}
                  max={isMarginPct ? 100 : undefined}
                  rightSlot={isMarginPct ? "%" : undefined}
                  leftIcon={isMarginPct ? undefined : money}
                  placeholder="0"
                  value={value.marginValue}
                  onChange={(e) => onChange({ marginValue: e.target.value })}
                  invalid={!!marginPctError}
                />
              </FloatingField>
              <FloatingField label="Free space">
                <NumInput min={0} leftIcon={money} value={value.freeSpace} onChange={(e) => onChange({ freeSpace: e.target.value })} />
              </FloatingField>
            </div>
          </Section>
          <Section title="Per script" hint="Order size and position limits for chosen scripts.">
            <ScriptSettings
              label="Script-wise limits"
              title={`${segment} · Margin scripts`}
              description="Order size and position limits per script."
              scripts={scriptOptions}
              fields={limitFields}
              rows={value.scriptLimits}
              onChange={(rows) => onChange({ scriptLimits: rows })}
              makeRow={(d) => ({ ...newScriptLimitRow(), ...d }) as ScriptLimitRow}
              defaults={cfg.lqv ? { lqv: "LOT" } : undefined}
              validate={(d) => (d.minOrder !== "" && d.maxOrder !== "" && Number(d.maxOrder) < Number(d.minOrder) ? "Max order can't be below min order" : undefined)}
            />
          </Section>
        </CardBody>
      </Card>

      {/* Other Details */}
      <Card className={cn(slide, "[animation-delay:100ms]")}>
        <CardHeader icon={<Gauge />} title="Trading rules" description="Limits & access" actions={importAction("Other")} />
        <CardBody className={SECTIONS}>
          <Section title="Order limits" hint="Smallest and largest single order.">
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <FloatingField label="Min order" error={orderLimitError}>
                <NumInput min={0} placeholder="Min" value={value.orderLimitMin} onChange={(e) => onChange({ orderLimitMin: e.target.value })} invalid={!!orderLimitError} />
              </FloatingField>
              <FloatingField label="Max order">
                <NumInput min={0} placeholder="Max" value={value.orderLimitMax} onChange={(e) => onChange({ orderLimitMax: e.target.value })} invalid={!!orderLimitError} />
              </FloatingField>
              <FloatingField label="Min rate script block">
                <NumInput min={0} leftIcon={money} value={value.minRateScriptBlock} onChange={(e) => onChange({ minRateScriptBlock: e.target.value })} />
              </FloatingField>
              <FloatingField label="No. of scripts">
                <NumInput min={0} inputMode="numeric" placeholder="No limit" value={value.noOfScript} onChange={(e) => onChange({ noOfScript: e.target.value })} />
              </FloatingField>
            </div>
          </Section>
          <Section title="Script access" hint={value.scriptAccess === "allow" ? "Only the scripts below can be traded." : "The scripts below can't be traded."}>
            <div className="flex items-center gap-2">
              <SegmentedControl
                size="sm"
                className="h-10 w-40"
                aria-label="Script access"
                options={[{ value: "allow", label: "Allow" }, { value: "block", label: "Block" }]}
                tones={{ allow: "success", block: "danger" }}
                value={value.scriptAccess}
                onChange={(v) => onChange({ scriptAccess: v as "allow" | "block" })}
              />
              <MultiSelect
                className="min-w-0 flex-1"
                options={SEGMENT_SCRIPTS[segment]}
                value={value.scripts}
                onChange={(v) => onChange({ scripts: v })}
                placeholder={value.scriptAccess === "allow" ? "All scripts allowed" : "No scripts blocked"}
                aria-label={`${value.scriptAccess === "allow" ? "Allowed" : "Blocked"} ${segment} scripts`}
              />
            </div>
          </Section>
          <Section title="Permissions">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              {permissions.map((pm) => (
                <Switch
                  key={pm.key}
                  size="sm"
                  tone="status"
                  className={cn(
                    "rounded-lg border px-3 py-2 transition-colors duration-200",
                    value[pm.key] ? "border-success/30 bg-success-soft/40" : "border-line hover:bg-subtle/60",
                  )}
                  label={<span className="text-xs leading-snug">{pm.label}</span>}
                  checked={value[pm.key]}
                  onCheckedChange={(c) => onChange({ [pm.key]: c })}
                />
              ))}
            </div>
          </Section>
        </CardBody>
      </Card>
    </div>
  );
}
