"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, Gauge, Handshake, Plus, Save, ShieldCheck, Sparkles, UserCog, Wallet } from "lucide-react";
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  CheckboxGroup,
  DateTimePicker,
  EmptyState,
  Field,
  Input,
  MultiSelect,
  PageHeader,
  RadioGroup,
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
import { SEGMENTS, brokerOptions, type AccountType, type Segment } from "@/lib/mock/common";
import { CREATABLE_BY, allAccounts } from "@/lib/mock/users";
import {
  SEGMENT_SCRIPTS,
  USER_TOGGLES,
  emptyAccountForm,
  newCommissionRow,
  newScriptLimitRow,
  rowId,
  type AccountFormValues,
  type BrokerCommission,
  type BrokerageType,
  type CommissionRow,
  type MarginMode,
  type MarginType,
  type SegmentSettings,
  type TxnType,
} from "@/lib/mock/accounts";
import { cn } from "@/lib/utils";
import { NumInput, PasswordInput, RemoveRowButton } from "./form-bits";
import { SEGMENT_CONFIG, brokerageTypeLabel, marginTypeLabel } from "./segment-config";
import { validateAccount } from "./account-validation";

/**
 * "Old create design": the previous Bullnex create-account layout (one page:
 * Normal / Pro switch, Account · User · Broker panels side by side, Create User,
 * then market tabs with Brokerage / Margin / Other cards), rebuilt with our theme.
 */
export function OldCreateAccountView() {
  const { viewer } = useViewer();
  const allowed = CREATABLE_BY[viewer.role];
  if (allowed.length === 0) {
    return (
      <>
        <PageHeader title="Create Account" breadcrumbs={[{ label: "User" }, { label: "Old Create Design" }]} />
        <Card>
          <EmptyState title="You can't create accounts" description={`A ${viewer.role} login has no account types to create.`} />
        </Card>
      </>
    );
  }
  return <OldForm key={viewer.role} allowed={allowed} createdUnder={`${viewer.name} (${viewer.loginId}) · ${viewer.role}`} />;
}

const MAX_BROKERS = 3;
const importOptions = allAccounts
  .filter((a) => a.type === "Client" || a.type === "Master")
  .slice(0, 14)
  .map((a) => ({ value: a.loginId, label: `${a.loginId} · ${a.name}` }));

function OldForm({ allowed, createdUnder }: { allowed: AccountType[]; createdUnder: string }) {
  const toast = useToast();
  const router = useRouter();
  const [values, setValues] = useState<AccountFormValues>(() => emptyAccountForm(allowed.length === 1 ? allowed[0] : ""));
  const [submitted, setSubmitted] = useState(false);
  const [activeSeg, setActiveSeg] = useState<Segment | "">("");
  const save = useSimulatedAction(800);

  const t = values.accountType;
  const set = (patch: Partial<AccountFormValues>) => setValues((v) => ({ ...v, ...patch }));
  const errors = useMemo(() => validateAccount(values, "create"), [values]);
  const err = (k: string) => (submitted ? errors[k] : undefined);

  const isClient = t === "Client";
  const isBroker = t === "Broker";
  const mode: MarginMode = isClient ? values.marginMode : "NORMAL";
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
      toast({ title: "User created", description: `${values.name} (${values.code}) · ${t}` });
      router.push("/admin_side_user");
    });
  };

  const createButton = (
    <Button onClick={submit} loading={save.pending}>
      {!save.pending && <Save />}
      Create User
    </Button>
  );

  const brokersChosen = values.brokers.filter((b) => b.broker).map((b) => ({ id: b.id, label: brokerOptions.find((o) => o.value === b.broker)?.label ?? b.broker }));

  return (
    <>
      <PageHeader
        title="Create Account"
        description="Previous Bullnex layout: every setting on one page."
        breadcrumbs={[{ label: "User" }, { label: "Old Create Design" }]}
        actions={
          <ButtonLink href="/createaccount" variant="outline">
            <Sparkles />
            Open new design
          </ButtonLink>
        }
      />

      <div className="space-y-5" onKeyDown={enterToNextField}>
        {/* Mode switch */}
        <SegmentedControl
          options={isClient ? [{ value: "NORMAL", label: "Normal Mode" }, { value: "PRO", label: "Pro Mode" }] : [{ value: "NORMAL", label: "Normal Mode" }]}
          value={mode}
          onChange={(v) => set({ marginMode: v as MarginMode })}
        />

        {/* Top 3 panels */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Panel A: Account Setting */}
          <Card className="animate-rise-in">
            <CardHeader icon={<UserCog />} title="Account Setting" />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Account Type" required error={err("accountType")} hint={`Created under ${createdUnder}`} className="sm:col-span-2">
                  <Select
                    size="sm"
                    options={allowed}
                    value={t}
                    onChange={(v) => set({ accountType: v as AccountType | "" })}
                    placeholder="Select Type"
                    disabled={allowed.length === 1}
                    invalid={!!err("accountType")}
                  />
                </Field>
                <Field label="Account Code" required error={err("code")}>
                  <Input size="sm" data-autofocus placeholder="Ex: AC3344" maxLength={15} value={values.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} invalid={!!err("code")} />
                </Field>
                <Field label="Account Name" required error={err("name")}>
                  <Input size="sm" placeholder="Ex: Test" value={values.name} onChange={(e) => set({ name: e.target.value })} invalid={!!err("name")} />
                </Field>
                <Field label="Password" required error={err("password")}>
                  <PasswordInput size="sm" placeholder="Abc@1123" autoComplete="new-password" value={values.password} onChange={(e) => set({ password: e.target.value })} invalid={!!err("password")} />
                </Field>
                <Field label="Default Password" required error={err("defaultPassword")} hint="Used by Reset password">
                  <PasswordInput size="sm" placeholder="Bull@123" autoComplete="new-password" value={values.defaultPassword} onChange={(e) => set({ defaultPassword: e.target.value })} invalid={!!err("defaultPassword")} />
                </Field>
                {t && !isClient && (
                  <>
                    <Field label="My Partnership %" error={err("myPartnership")}>
                      <NumInput size="sm" min={0} max={100} placeholder="10" value={values.myPartnership} onChange={(e) => set({ myPartnership: e.target.value })} invalid={!!err("myPartnership")} />
                    </Field>
                    <Field label="Downline Partnership %" error={err("downlinePartnership")}>
                      <NumInput size="sm" min={0} max={100} placeholder="90" value={values.downlinePartnership} onChange={(e) => set({ downlinePartnership: e.target.value })} invalid={!!err("downlinePartnership")} />
                    </Field>
                  </>
                )}
                <Field label="Opening Balance" error={err("openingBalance")} className="sm:col-span-2">
                  <div className="flex gap-2">
                    <SegmentedControl
                      size="sm"
                      options={[{ value: "CREDIT", label: "Credit" }, { value: "DEBIT", label: "Debit" }]}
                      tones={{ CREDIT: "success", DEBIT: "danger" }}
                      value={values.txnType}
                      onChange={(v) => set({ txnType: v as TxnType })}
                    />
                    <NumInput size="sm" min={0} placeholder="Enter Balance" value={values.openingBalance} onChange={(e) => set({ openingBalance: e.target.value })} invalid={!!err("openingBalance")} />
                  </div>
                </Field>
                <Field label="User Notes">
                  <Input size="sm" placeholder="Enter Remark" value={values.notes} onChange={(e) => set({ notes: e.target.value })} />
                </Field>
                {t && !isClient && !isBroker && (
                  <Field label="Account Limit" error={err("accountLimit")}>
                    <NumInput size="sm" min={0} inputMode="numeric" placeholder="1" value={values.accountLimit} onChange={(e) => set({ accountLimit: e.target.value })} invalid={!!err("accountLimit")} />
                  </Field>
                )}
              </div>
              {!isBroker && (
                <Field label="Market Access" required error={err("marketAccess")}>
                  <MarketChecks options={SEGMENTS} value={values.marketAccess} onChange={(v) => setMarkets(v as Segment[])} />
                </Field>
              )}
            </CardBody>
          </Card>

          {/* Panel B: User Setting */}
          {!isBroker && (
            <Card className="animate-rise-in [animation-delay:40ms]">
              <CardHeader icon={<ShieldCheck />} title="User Setting" />
              <CardBody className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2.5">
                    {USER_TOGGLES.map((tg) => (
                      <Switch
                        key={tg.key}
                        size="sm"
                        tone="status"
                        label={<span className="text-xs">{tg.label}</span>}
                        checked={values.toggles[tg.key]}
                        onCheckedChange={(c) => set({ toggles: { ...values.toggles, [tg.key]: c } })}
                      />
                    ))}
                  </div>
                  <div className="space-y-3">
                    <Field label="Order Limit" error={err("orderLimit")}>
                      <div className="flex gap-2">
                        <NumInput size="sm" min={0} placeholder="Min" aria-label="Order limit min" value={values.orderLimitMin} onChange={(e) => set({ orderLimitMin: e.target.value })} invalid={!!err("orderLimit")} />
                        <NumInput size="sm" min={0} placeholder="Max" aria-label="Order limit max" value={values.orderLimitMax} onChange={(e) => set({ orderLimitMax: e.target.value })} invalid={!!err("orderLimit")} />
                      </div>
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Alert %" error={err("alertPct")}>
                        <NumInput size="sm" min={0} max={100} placeholder="100" value={values.alertPct} onChange={(e) => set({ alertPct: e.target.value })} invalid={!!err("alertPct")} />
                      </Field>
                      <Field label="Beep on Alert %" error={err("beepPct")}>
                        <NumInput size="sm" min={0} max={100} placeholder="100" value={values.beepPct} onChange={(e) => set({ beepPct: e.target.value })} invalid={!!err("beepPct")} />
                      </Field>
                      <Field label="M2M Loss" error={err("m2mLoss")}>
                        <NumInput size="sm" min={0} placeholder="1000" value={values.m2mLoss} onChange={(e) => set({ m2mLoss: e.target.value })} invalid={!!err("m2mLoss")} />
                      </Field>
                      <Field label="M2M Profit" error={err("m2mProfit")}>
                        <NumInput size="sm" min={0} placeholder="1000" value={values.m2mProfit} onChange={(e) => set({ m2mProfit: e.target.value })} invalid={!!err("m2mProfit")} />
                      </Field>
                    </div>
                    <Field label="Account Expiry">
                      <DateTimePicker value={values.expiryDateTime} onChange={(v) => set({ expiryDateTime: v })} placeholder="Select date & time" />
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Today" hint={!values.toggles.btstStbt ? "Enable BTST/STBT" : undefined}>
                        <TimePicker value={values.todayTime} onChange={(v) => set({ todayTime: v })} minuteStep={5} disabled={!values.toggles.btstStbt} />
                      </Field>
                      <Field label="Tomorrow">
                        <TimePicker value={values.tomorrowTime} onChange={(v) => set({ tomorrowTime: v })} minuteStep={5} disabled={!values.toggles.btstStbt} />
                      </Field>
                    </div>
                    <Field label="Trade Square Time">
                      <NumInput size="sm" min={0} inputMode="numeric" placeholder="1000" rightSlot="sec" value={values.tradeSquareTime} onChange={(e) => set({ tradeSquareTime: e.target.value })} />
                    </Field>
                  </div>
                </div>
                <Field label="Market Access (user)" hint={markets.length ? undefined : "Choose markets in Account Setting first"}>
                  <MarketChecks options={markets} value={values.userMarketAccess} onChange={(v) => set({ userMarketAccess: v as Segment[] })} />
                </Field>
                <div className="rounded-lg border border-line p-3">
                  <p className="mb-2 text-sm font-medium text-fg">All Segment Main Margin</p>
                  {mode === "NORMAL" ? (
                    <NumInput size="sm" min={0} placeholder="500000" aria-label="All segment main margin" value={values.segmentMargin} onChange={(e) => set({ segmentMargin: e.target.value })} invalid={!!err("segmentMargin")} />
                  ) : (
                    <div className="grid animate-rise-in grid-cols-2 gap-2">
                      <Field label="Intraday Margin" required>
                        <NumInput size="sm" min={0} placeholder="500000" value={values.intradayMargin} onChange={(e) => set({ intradayMargin: e.target.value })} />
                      </Field>
                      <Field label="Delivery Margin" required>
                        <NumInput size="sm" min={0} placeholder="250000" value={values.deliveryMargin} onChange={(e) => set({ deliveryMargin: e.target.value })} />
                      </Field>
                    </div>
                  )}
                </div>
              </CardBody>
            </Card>
          )}

          {/* Panel C: Broker Details (clients only) */}
          {isClient && (
            <Card className="animate-rise-in [animation-delay:80ms]">
              <CardHeader
                icon={<Handshake />}
                title="Broker Details"
                actions={
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={values.brokers.length >= MAX_BROKERS}
                    onClick={() => set({ brokers: [...values.brokers, { id: rowId("broker"), broker: "", partnership: "", active: true }] })}
                  >
                    <Plus />
                    Add Broker
                  </Button>
                }
              />
              <CardBody className="space-y-3">
                {values.brokers.map((b, i) => (
                  <div key={b.id} className="animate-rise-in rounded-lg border border-line p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted">Broker {i + 1}</p>
                      {values.brokers.length > 1 && (
                        <RemoveRowButton label={`Remove broker ${i + 1}`} onClick={() => set({ brokers: values.brokers.filter((x) => x.id !== b.id) })} />
                      )}
                    </div>
                    <div className="grid grid-cols-[1fr_7rem] gap-2">
                      <Field label="Broker" error={err(`broker-${b.id}`)}>
                        <Select
                          size="sm"
                          options={brokerOptions}
                          placeholder={`Select Broker ${i + 1}`}
                          value={b.broker}
                          onChange={(v) => set({ brokers: values.brokers.map((x) => (x.id === b.id ? { ...x, broker: v } : x)) })}
                          invalid={!!err(`broker-${b.id}`)}
                        />
                      </Field>
                      <Field label="Partnership %" error={err(`brokerPct-${b.id}`)}>
                        <NumInput
                          size="sm"
                          min={1}
                          max={100}
                          placeholder="20"
                          value={b.partnership}
                          onChange={(e) => set({ brokers: values.brokers.map((x) => (x.id === b.id ? { ...x, partnership: e.target.value } : x)) })}
                          invalid={!!err(`brokerPct-${b.id}`)}
                        />
                      </Field>
                    </div>
                    <Switch
                      className="mt-3"
                      size="sm"
                      tone="status"
                      label={<span className="text-xs">Active</span>}
                      checked={b.active}
                      onCheckedChange={(c) => set({ brokers: values.brokers.map((x) => (x.id === b.id ? { ...x, active: c } : x)) })}
                    />
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </div>

        <div className="flex justify-end">{createButton}</div>

        {/* Market section */}
        {!isBroker && seg && (
          <div className="space-y-4">
            <Tabs value={seg} onChange={(v) => setActiveSeg(v as Segment)} items={markets.map((m) => ({ value: m, label: m }))} />
            <MarketCards
              key={seg}
              segment={seg}
              value={values.segments[seg]}
              onChange={(p) => setSegment(seg, p)}
              isClient={isClient}
              mode={mode}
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

interface MarketCardsProps {
  segment: Segment;
  value: SegmentSettings;
  onChange: (patch: Partial<SegmentSettings>) => void;
  isClient: boolean;
  mode: MarginMode;
  brokers: { id: string; label: string }[];
}

function MarketCards({ segment, value, onChange, isClient, mode, brokers }: MarketCardsProps) {
  const toast = useToast();
  const cfg = SEGMENT_CONFIG[segment];
  const brokerageTypes = isClient ? cfg.clientBrokerageTypes : cfg.dealerBrokerageTypes;
  const brokerageType = brokerageTypes.includes(value.brokerageType) ? value.brokerageType : brokerageTypes[0];
  const marginTypes: MarginType[] = mode === "PRO" ? [...cfg.marginTypes, "leverage"] : cfg.marginTypes;
  const marginType = marginTypes.includes(value.marginType) ? value.marginType : marginTypes[0];
  const scriptOptions = ["ALL", ...SEGMENT_SCRIPTS[segment]].map((s) => ({ value: s, label: s === "ALL" ? "All" : s }));

  const importFrom = (what: string) => (code: string) => {
    if (!code) return;
    const n = Number(code.replace(/\D/g, "")) || 1;
    if (what === "Brokerage") onChange({ deliveryComm: String(((n % 5) + 1) / 100), intradayComm: String(((n % 3) + 1) / 100) });
    if (what === "Margin") onChange({ marginValue: String(10 + (n % 20)) });
    if (what === "Other") onChange({ minRateScriptBlock: String(20 + (n % 30)), limitOrder: true });
    toast({ title: "Settings imported", description: `${segment} ${what.toLowerCase()} copied from ${code}`, tone: "info" });
  };
  const importField = (what: string) => (
    <Field label="Import User Settings">
      <Select size="sm" options={importOptions} value="" onChange={importFrom(what)} placeholder="Choose a user" />
    </Field>
  );

  const setBroker = (id: string, patch: Partial<BrokerCommission>) => {
    const cur = value.brokerCommissions[id] ?? { delivery: "", intraday: "", rows: [newCommissionRow(`${segment}-${id}-c0`)] };
    onChange({ brokerCommissions: { ...value.brokerCommissions, [id]: { ...cur, ...patch } } });
  };

  return (
    <div className="grid animate-rise-in grid-cols-1 gap-4 xl:grid-cols-3">
      {/* Brokerage Details */}
      <Card>
        <CardHeader icon={<Coins />} title="Brokerage Details" description={cfg.description} />
        <CardBody className="space-y-4">
          {importField("Brokerage")}
          {!isClient && cfg.dealerMinFields && (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Min % Wise Brokerage">
                <NumInput size="sm" min={0} value={value.minPercentBrokerage} onChange={(e) => onChange({ minPercentBrokerage: e.target.value })} />
              </Field>
              <Field label="Min Lot Wise Brokerage">
                <NumInput size="sm" min={0} value={value.minLotBrokerage} onChange={(e) => onChange({ minLotBrokerage: e.target.value })} />
              </Field>
            </div>
          )}
          <Field label="Brokerage Type">
            <RadioGroup
              name={`${segment}-brokerage`}
              options={brokerageTypes.map((b) => ({ value: b, label: brokerageTypeLabel[b] }))}
              value={brokerageType}
              onChange={(v) => onChange({ brokerageType: v as BrokerageType })}
              className="flex flex-wrap gap-4"
            />
          </Field>
          {isClient ? (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Delivery Commission">
                <NumInput size="sm" min={0} value={value.deliveryComm} onChange={(e) => onChange({ deliveryComm: e.target.value })} />
              </Field>
              <Field label="Intraday Commission">
                <NumInput size="sm" min={0} value={value.intradayComm} onChange={(e) => onChange({ intradayComm: e.target.value })} />
              </Field>
            </div>
          ) : (
            <Field label={`Min ${brokerageTypeLabel[brokerageType]} Wise Brokerage`}>
              <NumInput size="sm" min={0} value={value.minTypeBrokerage} onChange={(e) => onChange({ minTypeBrokerage: e.target.value })} />
            </Field>
          )}
          <CommissionRows rows={value.commissions} scripts={scriptOptions} onChange={(rows) => onChange({ commissions: rows })} />
          {isClient &&
            brokers.map((b) => {
              const bc = value.brokerCommissions[b.id] ?? { delivery: "", intraday: "", rows: [newCommissionRow(`${segment}-${b.id}-c0`)] };
              return (
                <div key={b.id} className="space-y-3 rounded-lg border border-line p-3">
                  <p className="text-sm font-semibold text-fg">{b.label}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Delivery Commission">
                      <NumInput size="sm" min={0} value={bc.delivery} onChange={(e) => setBroker(b.id, { delivery: e.target.value })} />
                    </Field>
                    <Field label="Intraday Commission">
                      <NumInput size="sm" min={0} value={bc.intraday} onChange={(e) => setBroker(b.id, { intraday: e.target.value })} />
                    </Field>
                  </div>
                  <CommissionRows rows={bc.rows} scripts={scriptOptions} onChange={(rows) => setBroker(b.id, { rows })} />
                </div>
              );
            })}
        </CardBody>
      </Card>

      {/* Margin Details */}
      <Card>
        <CardHeader icon={<Wallet />} title="Margin Details" />
        <CardBody className="space-y-4">
          {importField("Margin")}
          <Field label="Type">
            <RadioGroup
              name={`${segment}-margin`}
              options={marginTypes.map((m) => ({ value: m, label: marginTypeLabel[m] }))}
              value={marginType}
              onChange={(v) => onChange({ marginType: v as MarginType })}
              className="flex flex-wrap gap-4"
            />
          </Field>
          {marginType !== "leverage" ? (
            <div className="grid grid-cols-12 gap-2">
              <Field label={`Total ${marginTypeLabel[marginType]} Wise`} className="col-span-7">
                <NumInput size="sm" min={0} placeholder={`${segment} ${marginTypeLabel[marginType]} Wise`} value={value.marginValue} onChange={(e) => onChange({ marginValue: e.target.value })} />
              </Field>
              <Field label="Free Space" className="col-span-5">
                <NumInput size="sm" min={0} value={value.freeSpace} onChange={(e) => onChange({ freeSpace: e.target.value })} />
              </Field>
            </div>
          ) : (
            <div className="grid animate-rise-in grid-cols-2 gap-2">
              <Field label="Total × Intraday">
                <NumInput size="sm" min={0} value={value.intradayMultiplier} onChange={(e) => onChange({ intradayMultiplier: e.target.value })} />
              </Field>
              <Field label="Total × Delivery">
                <NumInput size="sm" min={0} value={value.deliveryMultiplier} onChange={(e) => onChange({ deliveryMultiplier: e.target.value })} />
              </Field>
            </div>
          )}
          <div className="space-y-2">
            {value.scriptLimits.map((r, i) => {
              const patch = (p: Partial<typeof r>) => onChange({ scriptLimits: value.scriptLimits.map((x) => (x.id === r.id ? { ...x, ...p } : x)) });
              return (
                <div key={r.id} className="relative animate-rise-in rounded-lg bg-subtle/50 p-2.5">
                  {i > 0 && <RemoveRowButton className="absolute right-1 top-1" label="Remove script limit" onClick={() => onChange({ scriptLimits: value.scriptLimits.filter((x) => x.id !== r.id) })} />}
                  <div className={cn("grid grid-cols-2 gap-2", i > 0 && "pr-8")}>
                    <Field label="Select Script">
                      <Select size="sm" options={scriptOptions} value={r.script} onChange={(v) => patch({ script: v || "ALL" })} />
                    </Field>
                    {cfg.lqv && (
                      <Field label="L/Q/V">
                        <Select size="sm" options={[{ value: "LOT", label: "Lot" }, { value: "QTY", label: "Qty" }, { value: "VALUE", label: "Value" }]} value={r.lqv} onChange={(v) => patch({ lqv: (v || "LOT") as typeof r.lqv })} />
                      </Field>
                    )}
                    <Field label="Min Order">
                      <NumInput size="sm" min={0} value={r.minOrder} onChange={(e) => patch({ minOrder: e.target.value })} />
                    </Field>
                    <Field label="Max Order">
                      <NumInput size="sm" min={0} value={r.maxOrder} onChange={(e) => patch({ maxOrder: e.target.value })} />
                    </Field>
                    <Field label="Position Limit">
                      <NumInput size="sm" min={0} value={r.positionLimit} onChange={(e) => patch({ positionLimit: e.target.value })} />
                    </Field>
                    {cfg.strike && (
                      <Field label="Strike">
                        <NumInput size="sm" min={0} value={r.strike} onChange={(e) => patch({ strike: e.target.value })} />
                      </Field>
                    )}
                  </div>
                </div>
              );
            })}
            <Button variant="secondary" size="sm" onClick={() => onChange({ scriptLimits: [...value.scriptLimits, newScriptLimitRow()] })}>
              <Plus />
              Add
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Other Details */}
      <Card>
        <CardHeader icon={<Gauge />} title="Other Details" />
        <CardBody className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {importField("Other")}
            <Field label="Min Rate Script Block">
              <NumInput size="sm" min={0} value={value.minRateScriptBlock} onChange={(e) => onChange({ minRateScriptBlock: e.target.value })} />
            </Field>
          </div>
          <Field label="Type">
            <RadioGroup
              name={`${segment}-access`}
              options={[{ value: "allow", label: "Allow" }, { value: "block", label: "Block" }]}
              value={value.scriptAccess}
              onChange={(v) => onChange({ scriptAccess: v as "allow" | "block" })}
              className="flex gap-4"
            />
          </Field>
          <Field label={`${value.scriptAccess === "allow" ? "Allow" : "Block"} ${segment} Scripts`}>
            <MultiSelect size="sm" options={SEGMENT_SCRIPTS[segment]} value={value.scripts} onChange={(v) => onChange({ scripts: v })} placeholder="Select a script" />
          </Field>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Checkbox label="Short sell allowed?" checked={value.shortSell} onCheckedChange={(c) => onChange({ shortSell: c })} />
            <Checkbox label="Limit order allowed?" checked={value.limitOrder} onCheckedChange={(c) => onChange({ limitOrder: c })} />
            <Checkbox label="Fresh limit allowed?" checked={value.freshLimit} onCheckedChange={(c) => onChange({ freshLimit: c })} />
            <Checkbox label="Allowed quantity trading?" checked={value.qtyTrading} onCheckedChange={(c) => onChange({ qtyTrading: c })} />
          </div>
          <Field label="No Of Script">
            <NumInput size="sm" min={0} inputMode="numeric" value={value.noOfScript} onChange={(e) => onChange({ noOfScript: e.target.value })} />
          </Field>
        </CardBody>
      </Card>
    </div>
  );
}

/** Selected Script + Delivery / Intraday commission rows, with Add. */
function CommissionRows({
  rows,
  scripts,
  onChange,
}: {
  rows: CommissionRow[];
  scripts: { value: string; label: string }[];
  onChange: (rows: CommissionRow[]) => void;
}) {
  return (
    <div className="space-y-2">
      {rows.map((r, i) => {
        const patch = (p: Partial<CommissionRow>) => onChange(rows.map((x) => (x.id === r.id ? { ...x, ...p } : x)));
        return (
          <div key={r.id} className="relative animate-rise-in rounded-lg bg-subtle/50 p-2.5">
            {i > 0 && <RemoveRowButton className="absolute right-1 top-1" label="Remove commission row" onClick={() => onChange(rows.filter((x) => x.id !== r.id))} />}
            <div className={cn("grid grid-cols-3 gap-2", i > 0 && "pr-8")}>
              <Field label="Selected Script">
                <Select size="sm" options={scripts} value={r.script} onChange={(v) => patch({ script: v || "ALL" })} />
              </Field>
              <Field label="Delivery Comm">
                <NumInput size="sm" min={0} value={r.delivery} onChange={(e) => patch({ delivery: e.target.value })} />
              </Field>
              <Field label="Intraday Comm">
                <NumInput size="sm" min={0} value={r.intraday} onChange={(e) => patch({ intraday: e.target.value })} />
              </Field>
            </div>
          </div>
        );
      })}
      <Button variant="secondary" size="sm" onClick={() => onChange([...rows, newCommissionRow()])}>
        <Plus />
        Add
      </Button>
    </div>
  );
}
