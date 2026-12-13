"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CandlestickChart,
  Check,
  ClipboardCheck,
  Copy,
  Handshake,
  IndianRupee,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCog,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  CheckboxGroup,
  ConfirmDialog,
  DateTimePicker,
  EmptyState,
  Field,
  FormGrid,
  Input,
  KeyValue,
  PageHeader,
  SegmentedControl,
  Select,
  StatusBadge,
  Switch,
  TabPanel,
  Tabs,
  Textarea,
  TimePicker,
  Tooltip,
  enterToNextField,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { useViewer } from "@/components/providers/viewer-provider";
import { CREATABLE_BY } from "@/lib/mock/users";
import { Avatar } from "@/components/features/users/account-list-view";
import { BROKERS, SEGMENTS, brokerOptions, type AccountType, type Segment } from "@/lib/mock/common";
import {
  USER_TOGGLES,
  emptyAccountForm,
  rowId,
  type AccountFormValues,
  type BrokerRow,
  type MarginMode,
  type SegmentSettings as SegmentSettingsValue,
  type TxnType,
} from "@/lib/mock/accounts";
import { cn, formatAmount } from "@/lib/utils";
import { NumInput, PasswordInput, RemoveRowButton, SubHeading } from "./form-bits";
import { SegmentSettings } from "./segment-settings";
import { SEGMENT_CONFIG, brokerageTypeLabel, marginTypeLabel } from "./segment-config";
import { stepOf, validateAccount, type StepId } from "./account-validation";

export interface AccountFormViewProps {
  mode: "create" | "edit";
  initialValues: AccountFormValues;
  accountId?: string;
}

const STEP_META: Record<StepId, { title: string; description: string; icon: React.ReactNode }> = {
  account: { title: "Account setting", description: "Type, identity, balance & access", icon: <UserCog /> },
  user: { title: "User setting", description: "Risk toggles, limits & timings", icon: <ShieldCheck /> },
  brokers: { title: "Broker details", description: "Up to 3 brokers & partnership", icon: <Handshake /> },
  markets: { title: "Market settings", description: "Brokerage, margin & scripts", icon: <CandlestickChart /> },
  review: { title: "Review & save", description: "Check everything before saving", icon: <ClipboardCheck /> },
};

const TYPE_HINTS: Record<AccountType, string> = {
  "Sub Admin": "Creates super masters, masters, dealers, brokers and clients",
  "Super Master": "Creates masters, dealers, brokers and clients",
  Master: "Creates dealers, brokers and clients",
  Dealer: "Creates clients",
  Broker: "Earns brokerage share on linked clients",
  Client: "Trading account",
};

const MAX_BROKERS = 3;

/**
 * Applies the logged-in role's rules: Super Admin creates only Sub Admin,
 * Sub Admin creates Super Master / Master / Dealer / Broker / Client, and so on down.
 */
export function AccountFormView(props: AccountFormViewProps) {
  const { viewer } = useViewer();
  const allowed = CREATABLE_BY[viewer.role];
  const isCreate = props.mode === "create";
  if (isCreate && allowed.length === 0) {
    return (
      <>
        <PageHeader title="Create Account" breadcrumbs={[{ label: "User" }, { label: "Create Account" }]} />
        <Card>
          <EmptyState title="You can't create accounts" description={`A ${viewer.role} login has no account types to create.`} />
        </Card>
      </>
    );
  }
  const preset = props.initialValues.accountType;
  const initialValues =
    isCreate && !(preset && allowed.includes(preset))
      ? { ...props.initialValues, accountType: allowed.length === 1 ? allowed[0] : ("" as const) }
      : props.initialValues;
  // Remount when the demo login changes so the form picks up the new rules.
  return <AccountFormInner key={viewer.role} {...props} initialValues={initialValues} allowed={allowed} createdUnder={`${viewer.name} (${viewer.loginId}) · ${viewer.role}`} />;
}

function AccountFormInner({
  mode,
  initialValues,
  accountId,
  allowed,
  createdUnder,
}: AccountFormViewProps & { allowed: AccountType[]; createdUnder: string }) {
  const toast = useToast();
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [baseline, setBaseline] = useState(initialValues);
  const [step, setStep] = useState<StepId>("account");
  const [shown, setShown] = useState<StepId[]>([]);
  const [activeSeg, setActiveSeg] = useState<Segment>(initialValues.marketAccess[0] ?? "NSE");
  // Save spinner on the Save button only (timer cleared on unmount by the hook).
  const saveAction = useSimulatedAction(700);
  const saving = saveAction.pending;
  const [saved, setSaved] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const t = values.accountType;
  const isEdit = mode === "edit";
  const steps = useMemo(
    () =>
      (["account", t !== "Broker" && "user", t === "Client" && "brokers", t !== "Broker" && "markets", "review"] as const).filter(
        (s): s is StepId => Boolean(s),
      ),
    [t],
  );
  const current: StepId = steps.includes(step) ? step : "account";
  const stepIndex = steps.indexOf(current);

  const errors = useMemo(() => validateAccount(values, mode), [values, mode]);
  const errorKeys = Object.keys(errors).filter((k) => steps.includes(stepOf(k)));
  const err = (key: string) => (shown.includes(stepOf(key)) ? errors[key] : undefined);
  const stepErrors = (s: StepId) => errorKeys.filter((k) => stepOf(k) === s).length;

  const marginMode: MarginMode = t === "Client" ? values.marginMode : "NORMAL";
  const markets = SEGMENTS.filter((s) => values.marketAccess.includes(s));
  const seg = markets.includes(activeSeg) ? activeSeg : markets[0];
  const userMarkets = values.userMarketAccess.filter((s) => values.marketAccess.includes(s));
  const chosenBrokers = values.brokers
    .filter((b) => b.broker)
    .map((b) => ({ id: b.id, label: BROKERS.find((x) => x.code === b.broker)?.name ?? b.broker }));
  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(baseline), [values, baseline]);

  /* ---------- updates ---------- */
  const set = (patch: Partial<AccountFormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    setSaved(false);
  };
  const setSegment = (s: Segment, patch: Partial<SegmentSettingsValue>) => {
    setValues((v) => ({ ...v, segments: { ...v.segments, [s]: { ...v.segments[s], ...patch } } }));
    setSaved(false);
  };
  const setMarkets = (next: string[]) => {
    const added = next.find((s) => !values.marketAccess.includes(s as Segment)) as Segment | undefined;
    set({ marketAccess: SEGMENTS.filter((s) => next.includes(s)) });
    if (added) setActiveSeg(added);
  };
  const setBroker = (id: string, patch: Partial<BrokerRow>) => set({ brokers: values.brokers.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
  const setPartnership = (key: "myPartnership" | "downlinePartnership", raw: string) => {
    const other = key === "myPartnership" ? "downlinePartnership" : "myPartnership";
    const n = Number(raw);
    set(raw !== "" && n >= 0 && n <= 100 ? { [key]: raw, [other]: String(100 - n) } : { [key]: raw });
  };

  const go = (s: StepId) => {
    setStep(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const next = () => {
    setShown((list) => (list.includes(current) ? list : [...list, current]));
    const count = stepErrors(current);
    if (count > 0) {
      toast({ title: `${count} field${count > 1 ? "s" : ""} need attention`, description: STEP_META[current].title, tone: "error" });
      return;
    }
    if (stepIndex < steps.length - 1) go(steps[stepIndex + 1]);
  };

  const save = () => {
    setShown(steps);
    if (errorKeys.length > 0) {
      const first = steps.find((s) => stepErrors(s) > 0) ?? "account";
      go(first);
      toast({ title: "Please fix the highlighted fields", description: `${errorKeys.length} issue${errorKeys.length > 1 ? "s" : ""} found`, tone: "error" });
      return;
    }
    if (saving) return;
    const snapshot = values;
    saveAction.run(() => {
      setSaved(true);
      setBaseline(snapshot);
      toast({
        title: isEdit ? "Changes saved" : "Account created",
        description: `${snapshot.name} (${snapshot.code.toUpperCase()}) · ${snapshot.accountType}`,
      });
    });
  };

  const startNew = () => {
    const fresh = emptyAccountForm(values.accountType);
    setValues(fresh);
    setBaseline(fresh);
    setShown([]);
    setSaved(false);
    go("account");
  };

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$";
    const pwd = Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    set({ password: pwd });
    toast({ title: "Password generated", description: "Use the eye icon to view it", tone: "info" });
  };

  const copySegmentToAll = () => {
    if (!seg) return;
    const src = values.segments[seg];
    setValues((v) => ({
      ...v,
      segments: Object.fromEntries(
        SEGMENTS.map((s) => [s, markets.includes(s) && s !== seg ? { ...src, brokerageType: src.brokerageType } : v.segments[s]]),
      ) as Record<Segment, SegmentSettingsValue>,
    }));
    toast({ title: "Settings copied", description: `${seg} settings applied to ${markets.length - 1} other segment${markets.length > 2 ? "s" : ""}` });
  };

  const title = isEdit ? "Edit Account" : "Create Account";

  return (
    <>
      <PageHeader
        title={title}
        description={isEdit ? `Update settings for ${initialValues.name} (${initialValues.code}).` : "Set up a new account step by step. Fields marked * are required."}
        breadcrumbs={[{ label: "User" }, { label: "All User", href: "/admin_side_user" }, { label: title }]}
        actions={
          <>
            <Button variant="ghost" onClick={() => (dirty ? setConfirmReset(true) : toast({ title: "Nothing to reset", tone: "info" }))}>
              <RotateCcw />
              Reset
            </Button>
            <Button variant="outline" onClick={() => (dirty ? setConfirmLeave(true) : router.push("/admin_side_user"))}>
              <X />
              Cancel
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Step navigation + live summary */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-2">
            <nav aria-label="Form steps" className="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col">
              {steps.map((s, i) => {
                const count = shown.includes(s) ? stepErrors(s) : 0;
                const isCurrent = s === current;
                const done = i < stepIndex && count === 0;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => go(s)}
                    aria-current={isCurrent ? "step" : undefined}
                    className={cn(
                      "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                      isCurrent ? "bg-primary-soft" : "hover:bg-subtle",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors [&_svg]:size-4",
                        count > 0
                          ? "bg-danger-soft text-danger"
                          : done
                            ? "bg-success-soft text-success"
                            : isCurrent
                              ? "bg-primary text-primary-fg"
                              : "bg-subtle text-muted",
                      )}
                    >
                      {count > 0 ? <AlertCircle /> : done ? <Check /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block text-sm font-medium", isCurrent ? "text-primary" : "text-fg")}>{STEP_META[s].title}</span>
                      <span className="hidden text-xs text-muted lg:block">
                        {count > 0 ? `${count} issue${count > 1 ? "s" : ""}` : STEP_META[s].description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </Card>

          <Card className="hidden p-4 lg:block">
            <div className="flex items-center gap-3">
              <Avatar name={values.name.trim() || "New Account"} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-fg">{values.name.trim() || "New account"}</p>
                <p className="truncate text-xs text-muted">{values.code.trim().toUpperCase() || "No code yet"}</p>
              </div>
            </div>
            <div className="mt-3 divide-y divide-line">
              <KeyValue label="Type" value={t ? <Badge tone="primary">{t}</Badge> : "—"} />
              <KeyValue
                label="Opening"
                value={
                  <span className={values.txnType === "CREDIT" ? "text-success" : "text-danger"}>
                    ₹{formatAmount(Number(values.openingBalance) || 0)} {values.txnType === "CREDIT" ? "Cr" : "Dr"}
                  </span>
                }
              />
              {t !== "Broker" && <KeyValue label="Markets" value={markets.length ? markets.length : "—"} />}
              {t === "Client" && <KeyValue label="Brokers" value={chosenBrokers.length || "—"} />}
              {t === "Client" && <KeyValue label="Mode" value={marginMode === "PRO" ? "Pro" : "Normal"} />}
            </div>
            {markets.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {markets.map((m) => (
                  <Badge key={m} tone="neutral">
                    {m}
                  </Badge>
                ))}
              </div>
            )}
          </Card>
        </aside>

        {/* Step content */}
        <div className="min-w-0 space-y-6" onKeyDown={enterToNextField}>
          {current === "account" && (
            <TabPanel value="account" className="space-y-6">
              <Card>
                <CardHeader icon={<UserCog />} title="Account setting" description="Who this account is and how it starts." />
                <CardBody className="space-y-5">
                  <FormGrid cols={3}>
                    <Field
                      label="Account type"
                      required
                      error={err("accountType")}
                      hint={isEdit ? "Type cannot be changed" : `Created under ${createdUnder}`}
                    >
                      <Select
                        options={(isEdit && t ? [t] : allowed).map((a) => ({ value: a, label: a, description: TYPE_HINTS[a] }))}
                        value={t}
                        onChange={(v) => set({ accountType: v as AccountType | "" })}
                        placeholder="Select type"
                        invalid={!!err("accountType")}
                        disabled={isEdit || allowed.length === 1}
                      />
                    </Field>
                    <Field label="Account code" required error={err("code")} hint={isEdit ? "Code cannot be changed" : "Used as the login ID"}>
                      <Input
                        data-autofocus
                        placeholder="Ex: AC3344"
                        value={values.code}
                        onChange={(e) => set({ code: e.target.value.toUpperCase() })}
                        disabled={isEdit}
                        invalid={!!err("code")}
                        maxLength={15}
                      />
                    </Field>
                    <Field label="Account name" required error={err("name")}>
                      <Input placeholder="Ex: Mehul Kanani" value={values.name} onChange={(e) => set({ name: e.target.value })} invalid={!!err("name")} />
                    </Field>
                    {!isEdit && (
                      <Field
                        label="Password"
                        required
                        error={err("password")}
                        hint={
                          <button type="button" onClick={generatePassword} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                            <Sparkles className="size-3" />
                            Generate strong password
                          </button>
                        }
                      >
                        <PasswordInput placeholder="Abc@1123" value={values.password} onChange={(e) => set({ password: e.target.value })} invalid={!!err("password")} autoComplete="new-password" />
                      </Field>
                    )}
                    <Field label="Default password" required error={err("defaultPassword")} hint="Applied when “Reset password” is used from the user list">
                      <PasswordInput
                        placeholder="Bull@123"
                        value={values.defaultPassword}
                        onChange={(e) => set({ defaultPassword: e.target.value })}
                        invalid={!!err("defaultPassword")}
                        autoComplete="new-password"
                      />
                    </Field>
                    <Field label="Opening balance" error={err("openingBalance")}>
                      <div className="flex gap-2">
                        <SegmentedControl
                          options={[
                            { value: "CREDIT", label: "Credit" },
                            { value: "DEBIT", label: "Debit" },
                          ]}
                          tones={{ CREDIT: "success", DEBIT: "danger" }}
                          value={values.txnType}
                          onChange={(v) => set({ txnType: v as TxnType })}
                          className="shrink-0"
                        />
                        <NumInput
                          min={0}
                          placeholder="Enter balance"
                          leftIcon={<IndianRupee />}
                          value={values.openingBalance}
                          onChange={(e) => set({ openingBalance: e.target.value })}
                          invalid={!!err("openingBalance")}
                        />
                      </div>
                    </Field>
                  </FormGrid>

                  <div className="reveal" data-open={!!t && t !== "Client"}>
                    <div>
                      <FormGrid cols={3} className="p-0.5">
                        <Field label="My partnership" required error={err("myPartnership")} hint="Your share of P&L">
                          <NumInput min={0} max={100} placeholder="10" rightSlot="%" value={values.myPartnership} onChange={(e) => setPartnership("myPartnership", e.target.value)} invalid={!!err("myPartnership")} />
                        </Field>
                        <Field label="Downline partnership" required error={err("downlinePartnership")} hint="Auto-fills to total 100%">
                          <NumInput min={0} max={100} placeholder="90" rightSlot="%" value={values.downlinePartnership} onChange={(e) => setPartnership("downlinePartnership", e.target.value)} invalid={!!err("downlinePartnership")} />
                        </Field>
                        {t !== "Broker" && (
                          <Field label="Account limit" error={err("accountLimit")} hint="Max accounts this user can create">
                            <NumInput min={0} inputMode="numeric" placeholder="1" value={values.accountLimit} onChange={(e) => set({ accountLimit: e.target.value })} invalid={!!err("accountLimit")} />
                          </Field>
                        )}
                      </FormGrid>
                    </div>
                  </div>

                  <Field label="User notes">
                    <Textarea placeholder="Enter remark" rows={2} value={values.notes} onChange={(e) => set({ notes: e.target.value })} />
                  </Field>
                </CardBody>
              </Card>

              <div className="reveal" data-open={t !== "Broker"}>
                <div>
                  <Card>
                    <CardHeader
                      icon={<CandlestickChart />}
                      title="Market access"
                      description="Segments this account can use. Each one gets its own market settings."
                      actions={<Badge tone={markets.length ? "primary" : "neutral"}>{markets.length} / {SEGMENTS.length}</Badge>}
                    />
                    <CardBody>
                      <Field error={err("marketAccess")}>
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                          <Checkbox
                            label="All"
                            checked={markets.length === SEGMENTS.length}
                            onCheckedChange={(c) => setMarkets(c ? [...SEGMENTS] : [])}
                            className="shrink-0 sm:border-r sm:border-line sm:pr-5"
                          />
                          <CheckboxGroup options={SEGMENTS} value={values.marketAccess} onChange={setMarkets} />
                        </div>
                      </Field>
                    </CardBody>
                  </Card>
                </div>
              </div>
            </TabPanel>
          )}

          {current === "user" && (
            <TabPanel value="user" className="space-y-6">
              <Card>
                <CardHeader icon={<ShieldCheck />} title="Risk controls" description="Trading rules applied to this user." />
                <CardBody>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {USER_TOGGLES.map((tg) => (
                      <Switch
                        key={tg.key}
                        label={tg.label}
                        description={tg.description}
                        checked={values.toggles[tg.key]}
                        onCheckedChange={(c) => set({ toggles: { ...values.toggles, [tg.key]: c } })}
                        className={cn(
                          "rounded-lg border p-3 transition-colors",
                          values.toggles[tg.key] ? "border-primary/40 bg-primary-soft/40" : "border-line",
                        )}
                      />
                    ))}
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardHeader title="Limits & alerts" description="Order sizes, M2M limits and alert thresholds." />
                <CardBody className="space-y-5">
                  <FormGrid cols={3}>
                    <Field label="Order limit" error={err("orderLimit")} hint="Min / max lots per order">
                      <div className="flex gap-2">
                        <NumInput min={0} placeholder="Min" aria-label="Order limit min" value={values.orderLimitMin} onChange={(e) => set({ orderLimitMin: e.target.value })} invalid={!!err("orderLimit")} />
                        <NumInput min={0} placeholder="Max" aria-label="Order limit max" value={values.orderLimitMax} onChange={(e) => set({ orderLimitMax: e.target.value })} invalid={!!err("orderLimit")} />
                      </div>
                    </Field>
                    <Field label="Alert %" error={err("alertPct")}>
                      <NumInput min={0} max={100} placeholder="100" rightSlot="%" value={values.alertPct} onChange={(e) => set({ alertPct: e.target.value })} invalid={!!err("alertPct")} />
                    </Field>
                    <Field label="Beep on alert %" error={err("beepPct")}>
                      <NumInput min={0} max={100} placeholder="100" rightSlot="%" value={values.beepPct} onChange={(e) => set({ beepPct: e.target.value })} invalid={!!err("beepPct")} />
                    </Field>
                    <Field label="M2M loss" error={err("m2mLoss")}>
                      <NumInput min={0} placeholder="1000" leftIcon={<IndianRupee />} value={values.m2mLoss} onChange={(e) => set({ m2mLoss: e.target.value })} invalid={!!err("m2mLoss")} />
                    </Field>
                    <Field label="M2M profit" error={err("m2mProfit")}>
                      <NumInput min={0} placeholder="1000" leftIcon={<IndianRupee />} value={values.m2mProfit} onChange={(e) => set({ m2mProfit: e.target.value })} invalid={!!err("m2mProfit")} />
                    </Field>
                    <Field label="Trade square time" hint="Seconds before a trade can be squared off">
                      <NumInput min={0} inputMode="numeric" placeholder="1000" rightSlot="sec" value={values.tradeSquareTime} onChange={(e) => set({ tradeSquareTime: e.target.value })} />
                    </Field>
                    <Field label="Account expiry" hint="Trading stops after this date and time">
                      <DateTimePicker value={values.expiryDateTime} onChange={(v) => set({ expiryDateTime: v })} placeholder="Select date & time" />
                    </Field>
                  </FormGrid>

                  <div className="rounded-xl border border-line p-4">
                    <Switch
                      label="BTST / STBT square-off times"
                      description="Carry-forward positions are squared off at these times"
                      checked={values.toggles.btstStbt}
                      onCheckedChange={(c) => set({ toggles: { ...values.toggles, btstStbt: c } })}
                    />
                    <div className="reveal" data-open={values.toggles.btstStbt}>
                      <div>
                        <FormGrid cols={2} className="p-0.5 pt-4">
                          <Field label="Today">
                            <TimePicker value={values.todayTime} onChange={(v) => set({ todayTime: v })} minuteStep={5} />
                          </Field>
                          <Field label="Tomorrow">
                            <TimePicker value={values.tomorrowTime} onChange={(v) => set({ tomorrowTime: v })} minuteStep={5} />
                          </Field>
                        </FormGrid>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Card>
                  <CardHeader
                    title="Segment margin"
                    description="Main margin shared by all segments."
                    actions={
                      <SegmentedControl
                        size="sm"
                        options={t === "Client" ? [{ value: "NORMAL", label: "Normal" }, { value: "PRO", label: "Pro" }] : [{ value: "NORMAL", label: "Normal" }]}
                        value={marginMode}
                        onChange={(v) => set({ marginMode: v as MarginMode })}
                      />
                    }
                  />
                  <CardBody>
                    {marginMode === "NORMAL" ? (
                      <Field label="All segment main margin" error={err("segmentMargin")} hint={t !== "Client" ? "Pro mode (separate intraday / delivery) is for client accounts" : undefined}>
                        <NumInput min={0} placeholder="500000" leftIcon={<IndianRupee />} value={values.segmentMargin} onChange={(e) => set({ segmentMargin: e.target.value })} invalid={!!err("segmentMargin")} />
                      </Field>
                    ) : (
                      <FormGrid cols={2} className="animate-rise-in">
                        <Field label="Intraday margin" required>
                          <NumInput min={0} placeholder="500000" leftIcon={<IndianRupee />} value={values.intradayMargin} onChange={(e) => set({ intradayMargin: e.target.value })} />
                        </Field>
                        <Field label="Delivery margin" required>
                          <NumInput min={0} placeholder="250000" leftIcon={<IndianRupee />} value={values.deliveryMargin} onChange={(e) => set({ deliveryMargin: e.target.value })} />
                        </Field>
                      </FormGrid>
                    )}
                  </CardBody>
                </Card>

                <Card>
                  <CardHeader title="User market access" description="Segments this user may trade (from the account's market access)." />
                  <CardBody>
                    {markets.length === 0 ? (
                      <div className="flex flex-col items-start gap-3 text-sm text-muted">
                        No markets selected for this account yet.
                        <Button variant="secondary" size="sm" onClick={() => go("account")}>
                          Choose markets
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <Checkbox
                          label="All"
                          checked={userMarkets.length === markets.length}
                          onCheckedChange={(c) => set({ userMarketAccess: c ? [...markets] : [] })}
                          className="shrink-0 sm:border-r sm:border-line sm:pr-5"
                        />
                        <CheckboxGroup options={markets} value={userMarkets} onChange={(v) => set({ userMarketAccess: v as Segment[] })} />
                      </div>
                    )}
                  </CardBody>
                </Card>
              </div>
            </TabPanel>
          )}

          {current === "brokers" && (
            <TabPanel value="brokers">
              <Card>
                <CardHeader
                  icon={<Handshake />}
                  title="Broker details"
                  description="Brokers who share this client's brokerage."
                  actions={
                    <>
                      <Badge tone="neutral">
                        {values.brokers.length} / {MAX_BROKERS}
                      </Badge>
                      <Button
                        size="sm"
                        disabled={values.brokers.length >= MAX_BROKERS}
                        onClick={() => set({ brokers: [...values.brokers, { id: rowId("broker"), broker: "", partnership: "", active: true }] })}
                      >
                        <Plus />
                        Add broker
                      </Button>
                    </>
                  }
                />
                <CardBody className="space-y-4">
                  {values.brokers.map((b, i) => {
                    const used = values.brokers.filter((x) => x.id !== b.id).map((x) => x.broker);
                    return (
                      <div key={b.id} className="animate-rise-in rounded-xl border border-line p-4">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-fg">Broker {i + 1}</p>
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-2 text-xs text-muted">
                              <Switch size="sm" tone="status" checked={b.active} onCheckedChange={(c) => setBroker(b.id, { active: c })} />
                              {b.active ? "Active" : "Inactive"}
                            </span>
                            {values.brokers.length > 1 && (
                              <RemoveRowButton label={`Remove broker ${i + 1}`} onClick={() => set({ brokers: values.brokers.filter((x) => x.id !== b.id) })} />
                            )}
                          </div>
                        </div>
                        <FormGrid cols={2}>
                          <Field label={`Broker ${i + 1}`} required error={err(`broker-${b.id}`)}>
                            <Select
                              options={brokerOptions.map((o) => ({ ...o, disabled: used.includes(o.value) }))}
                              value={b.broker}
                              onChange={(v) => setBroker(b.id, { broker: v })}
                              placeholder={`Select broker ${i + 1}`}
                              invalid={!!err(`broker-${b.id}`)}
                            />
                          </Field>
                          <Field label="Broker partnership" required error={err(`brokerPct-${b.id}`)}>
                            <NumInput min={1} max={100} placeholder="Enter broker partnership" rightSlot="%" value={b.partnership} onChange={(e) => setBroker(b.id, { partnership: e.target.value })} invalid={!!err(`brokerPct-${b.id}`)} />
                          </Field>
                        </FormGrid>
                      </div>
                    );
                  })}
                  <PartnershipMeter brokers={values.brokers} error={err("brokersTotal")} />
                </CardBody>
              </Card>
            </TabPanel>
          )}

          {current === "markets" && (
            <TabPanel value="markets" className="space-y-4">
              {markets.length === 0 || !seg ? (
                <Card>
                  <EmptyState
                    icon={<CandlestickChart />}
                    title="No markets selected"
                    description="Pick the segments this account can trade in Account setting → Market access."
                    action={
                      <Button onClick={() => go("account")}>
                        <ArrowLeft />
                        Choose markets
                      </Button>
                    }
                  />
                </Card>
              ) : (
                <>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <Tabs
                      value={seg}
                      onChange={(v) => setActiveSeg(v as Segment)}
                      items={markets.map((m) => ({
                        value: m,
                        label: (
                          <span className="flex items-center gap-1.5">
                            {m}
                            {err(`seg-${m}`) && <span className="size-1.5 rounded-full bg-danger" />}
                          </span>
                        ),
                      }))}
                      className="min-w-0 flex-1"
                    />
                    {markets.length > 1 && (
                      <Tooltip content={`Apply ${seg} brokerage, margin and script settings to every selected segment`} side="left">
                        <Button variant="outline" size="sm" onClick={copySegmentToAll}>
                          <Copy />
                          Copy {seg} to all
                        </Button>
                      </Tooltip>
                    )}
                  </div>
                  {err(`seg-${seg}`) && (
                    <p className="flex items-center gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
                      <AlertCircle className="size-4" />
                      {err(`seg-${seg}`)}
                    </p>
                  )}
                  <TabPanel value={seg}>
                    <SegmentSettings
                      segment={seg}
                      value={values.segments[seg]}
                      onChange={(patch) => setSegment(seg, patch)}
                      accountType={t}
                      marginMode={marginMode}
                      brokers={t === "Client" ? chosenBrokers : []}
                    />
                  </TabPanel>
                </>
              )}
            </TabPanel>
          )}

          {current === "review" && (
            <TabPanel value="review" className="space-y-6">
              {errorKeys.length > 0 && (
                <Card className="border-danger/40">
                  <CardHeader icon={<AlertCircle />} title={`${errorKeys.length} issue${errorKeys.length > 1 ? "s" : ""} to fix`} description="Click an item to jump to it." />
                  <CardBody>
                    <ul className="space-y-1.5">
                      {errorKeys.map((k) => (
                        <li key={k}>
                          <button
                            type="button"
                            onClick={() => {
                              setShown(steps);
                              go(stepOf(k));
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-subtle"
                          >
                            <span className="text-danger">{errors[k]}</span>
                            <span className="text-xs text-muted">{STEP_META[stepOf(k)].title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </CardBody>
                </Card>
              )}

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <ReviewCard title="Account" onEdit={() => go("account")}>
                  <KeyValue label="Account type" value={t || "—"} />
                  <KeyValue label="Code" value={values.code.toUpperCase() || "—"} />
                  <KeyValue label="Name" value={values.name || "—"} />
                  {t && t !== "Client" && <KeyValue label="Partnership" value={`${values.myPartnership || 0}% / ${values.downlinePartnership || 0}%`} />}
                  <KeyValue
                    label="Opening balance"
                    value={
                      <span className="flex items-center gap-2">
                        ₹{formatAmount(Number(values.openingBalance) || 0)}
                        <StatusBadge status={values.txnType === "CREDIT" ? "Cr" : "Dr"} />
                      </span>
                    }
                  />
                  {t && t !== "Client" && t !== "Broker" && <KeyValue label="Account limit" value={values.accountLimit || "—"} />}
                  {t !== "Broker" && <KeyValue label="Market access" value={markets.join(", ") || "—"} />}
                </ReviewCard>

                {t !== "Broker" && (
                  <ReviewCard title="User setting" onEdit={() => go("user")}>
                    <div className="flex flex-wrap gap-1.5 py-2">
                      {USER_TOGGLES.filter((tg) => values.toggles[tg.key]).map((tg) => (
                        <Badge key={tg.key} tone="success" dot>
                          {tg.label}
                        </Badge>
                      ))}
                      {USER_TOGGLES.every((tg) => !values.toggles[tg.key]) && <span className="text-sm text-muted">No rules enabled</span>}
                    </div>
                    <KeyValue label="Order limit" value={values.orderLimitMin || values.orderLimitMax ? `${values.orderLimitMin || 0} – ${values.orderLimitMax || "∞"}` : "—"} />
                    <KeyValue label="M2M loss / profit" value={`₹${formatAmount(Number(values.m2mLoss) || 0)} / ₹${formatAmount(Number(values.m2mProfit) || 0)}`} />
                    <KeyValue label="Margin mode" value={marginMode === "PRO" ? `Pro · ₹${formatAmount(Number(values.intradayMargin) || 0)} / ₹${formatAmount(Number(values.deliveryMargin) || 0)}` : `Normal · ₹${formatAmount(Number(values.segmentMargin) || 0)}`} />
                    {values.toggles.btstStbt && <KeyValue label="BTST square-off" value={`${values.todayTime} today · ${values.tomorrowTime} tomorrow`} />}
                    <KeyValue label="Expiry" value={values.expiryDateTime ? values.expiryDateTime.replace("T", " ") : "—"} />
                  </ReviewCard>
                )}

                {t === "Client" && (
                  <ReviewCard title="Brokers" onEdit={() => go("brokers")}>
                    {values.brokers.map((b, i) => (
                      <KeyValue
                        key={b.id}
                        label={`Broker ${i + 1}`}
                        value={
                          <span className="flex items-center gap-2">
                            {BROKERS.find((x) => x.code === b.broker)?.name ?? "Not selected"} · {b.partnership || 0}%
                            <StatusBadge status={b.active ? "Active" : "Inactive"} />
                          </span>
                        }
                      />
                    ))}
                  </ReviewCard>
                )}

                {t !== "Broker" && markets.length > 0 && (
                  <ReviewCard title="Market settings" onEdit={() => go("markets")} className="xl:col-span-2">
                    <div className="-mx-1 overflow-x-auto">
                      <table className="w-full min-w-[560px] text-sm">
                        <thead>
                          <tr className="text-left text-xs text-muted">
                            <th className="px-1 py-2 font-medium">Segment</th>
                            <th className="px-1 py-2 font-medium">Brokerage</th>
                            <th className="px-1 py-2 text-right font-medium">Delivery / Intraday</th>
                            <th className="px-1 py-2 font-medium">Margin</th>
                            <th className="px-1 py-2 text-right font-medium">Limits</th>
                            <th className="px-1 py-2 font-medium">Scripts</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {markets.map((m) => {
                            const s = values.segments[m];
                            const cfg = SEGMENT_CONFIG[m];
                            const types = t === "Client" || !t ? cfg.clientBrokerageTypes : cfg.dealerBrokerageTypes;
                            const bt = types.includes(s.brokerageType) ? s.brokerageType : types[0];
                            return (
                              <tr key={m}>
                                <td className="px-1 py-2 font-medium text-fg">{m}</td>
                                <td className="px-1 py-2">{brokerageTypeLabel[bt]}</td>
                                <td className="px-1 py-2 text-right tabular-nums">
                                  {s.deliveryComm || "—"} / {s.intradayComm || "—"}
                                </td>
                                <td className="px-1 py-2">
                                  {marginTypeLabel[s.marginType === "leverage" && marginMode === "NORMAL" ? "lot" : s.marginType]} {s.marginValue && `· ${s.marginValue}`}
                                </td>
                                <td className="px-1 py-2 text-right tabular-nums">{s.scriptLimits.length}</td>
                                <td className="px-1 py-2">
                                  <Badge tone={s.scriptAccess === "allow" ? "success" : "danger"}>
                                    {s.scriptAccess === "allow" ? "Allow" : "Block"} · {s.scripts.length || "all"}
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </ReviewCard>
                )}
              </div>
            </TabPanel>
          )}
        </div>
      </div>

      {/* Sticky actions bar */}
      <div className="sticky bottom-3 z-20 mt-6">
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface/95 p-3 shadow-pop backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 text-xs sm:justify-start">
              <span className="font-medium text-fg">
                Step {stepIndex + 1} of {steps.length} · {STEP_META[current].title}
              </span>
              {saved ? (
                <span className="flex items-center gap-1 text-success">
                  <Check className="size-3.5" />
                  Saved
                </span>
              ) : dirty ? (
                <span className="flex items-center gap-1.5 text-warning">
                  <span className="size-1.5 rounded-full bg-current" />
                  Unsaved changes
                </span>
              ) : null}
            </div>
            <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {saved && !isEdit && (
              <Button variant="ghost" onClick={startNew}>
                <Plus />
                Create another
              </Button>
            )}
            {isEdit && saved && accountId && (
              <Button variant="ghost" onClick={() => router.push("/admin_side_user")}>
                Back to list
              </Button>
            )}
            <Button variant="outline" onClick={() => go(steps[stepIndex - 1])} disabled={stepIndex === 0}>
              <ArrowLeft />
              Back
            </Button>
            {stepIndex < steps.length - 1 && (
              <Button variant="secondary" onClick={next}>
                Next
                <ArrowRight />
              </Button>
            )}
            <Button onClick={save} loading={saving}>
              {!saving && <Save />}
              {isEdit ? "Save Changes" : "Create Account"}
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        onConfirm={() => router.push("/admin_side_user")}
        title="Discard changes?"
        description="You have unsaved changes on this form. Leaving now will lose them."
        confirmLabel="Discard & leave"
      />
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          setValues(baseline);
          setShown([]);
          toast({ title: "Form reset", description: "All fields are back to their last saved values", tone: "info" });
        }}
        title="Reset form?"
        description="All unsaved changes will be cleared."
        confirmLabel="Reset"
      />
    </>
  );
}

/* ---------------- Pieces ---------------- */

function ReviewCard({ title, onEdit, className, children }: { title: string; onEdit: () => void; className?: string; children: React.ReactNode }) {
  return (
    <Card className={className}>
      <CardHeader
        title={title}
        actions={
          <Button variant="ghost" size="sm" onClick={onEdit}>
            Edit
          </Button>
        }
      />
      <CardBody className="divide-y divide-line py-2">{children}</CardBody>
    </Card>
  );
}

function PartnershipMeter({ brokers, error }: { brokers: BrokerRow[]; error?: string }) {
  const total = brokers.reduce((s, b) => s + (Number(b.partnership) || 0), 0);
  return (
    <div className="rounded-xl bg-subtle p-4">
      <SubHeading
        className="mb-2"
        action={<span className={cn("text-sm font-semibold tabular-nums", total > 100 ? "text-danger" : "text-fg")}>{total}%</span>}
      >
        Total broker partnership
      </SubHeading>
      <div className="h-2 overflow-hidden rounded-full bg-surface">
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", total > 100 ? "bg-danger" : "bg-primary")}
          style={{ width: `${Math.min(total, 100)}%` }}
        />
      </div>
      {error ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-danger">
          <Trash2 className="size-3.5" />
          {error}
        </p>
      ) : (
        <p className="mt-2 text-xs text-muted">Combined share must stay at or below 100%.</p>
      )}
    </div>
  );
}
