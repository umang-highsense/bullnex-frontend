"use client";

import { useState } from "react";
import { Coins, Gauge, SlidersHorizontal, Wallet } from "lucide-react";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Field,
  FormGrid,
  MultiSelect,
  SegmentedControl,
  Select,
  TabPanel,
  Tabs,
  type Option,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import type { AccountType, Segment } from "@/lib/mock/common";
import { allAccounts } from "@/lib/mock/users";
import {
  SEGMENT_SCRIPTS,
  newCommissionRow,
  newScriptLimitRow,
  type BrokerCommission,
  type BrokerageType,
  type CommissionRow,
  type MarginMode,
  type MarginType,
  type ScriptLimitRow,
  type SegmentSettings as SegmentSettingsValue,
} from "@/lib/mock/accounts";
import { cn } from "@/lib/utils";
import { AddRowButton, NumInput, RemoveRowButton, SubHeading } from "./form-bits";
import { SEGMENT_CONFIG, brokerageTypeLabel, marginTypeLabel } from "./segment-config";

export interface SegmentSettingsProps {
  segment: Segment;
  value: SegmentSettingsValue;
  onChange: (patch: Partial<SegmentSettingsValue>) => void;
  accountType: AccountType | "";
  marginMode: MarginMode;
  /** Brokers chosen in the Broker Details step (client accounts). */
  brokers: { id: string; label: string }[];
}

const importOptions = allAccounts
  .filter((a) => a.type === "Client" || a.type === "Master")
  .slice(0, 14)
  .map((a) => ({ value: a.loginId, label: `${a.loginId} · ${a.name}` }));

const unitFor = (t: BrokerageType) => (t === "PERCENTAGE" ? "%" : t === "LOT" ? "/lot" : "₹");

/**
 * Brokerage, Margin and Other details for one market segment.
 * Driven by SEGMENT_CONFIG so all 8 segments share this component.
 */
export function SegmentSettings({ segment, value, onChange, accountType, marginMode, brokers }: SegmentSettingsProps) {
  const toast = useToast();
  const [tab, setTab] = useState("brokerage");
  const cfg = SEGMENT_CONFIG[segment];
  const isClient = accountType === "Client" || accountType === "";

  const brokerageTypes = isClient ? cfg.clientBrokerageTypes : cfg.dealerBrokerageTypes;
  const brokerageType = brokerageTypes.includes(value.brokerageType) ? value.brokerageType : brokerageTypes[0];
  const marginTypes: MarginType[] = marginMode === "PRO" ? [...cfg.marginTypes, "leverage"] : cfg.marginTypes;
  const marginType = marginTypes.includes(value.marginType) ? value.marginType : marginTypes[0];
  const scripts = SEGMENT_SCRIPTS[segment];
  const unit = unitFor(brokerageType);

  const importFrom = (code: string) => {
    if (!code) return;
    const n = Number(code.replace(/\D/g, "")) || 1;
    if (tab === "brokerage") {
      onChange({
        deliveryComm: String(((n % 5) + 1) / 100),
        intradayComm: String(((n % 3) + 1) / 100),
        commissions: [{ ...newCommissionRow(), delivery: "0.02", intraday: "0.01" }],
      });
    } else if (tab === "margin") {
      onChange({
        marginValue: String(10 + (n % 20)),
        scriptLimits: [{ ...newScriptLimitRow(), minOrder: "1", maxOrder: String(25 + (n % 50)), positionLimit: "250" }],
      });
    } else {
      onChange({ minRateScriptBlock: String(20 + (n % 30)), scripts: scripts.slice(0, 2), limitOrder: true, shortSell: n % 2 === 0 });
    }
    toast({ title: "Settings imported", description: `${segment} ${tab} settings copied from ${code}`, tone: "info" });
  };

  const importField = (
    <Field label="Import user settings" hint="Copy this section from an existing user">
      <Select options={importOptions} value="" onChange={importFrom} placeholder="Choose a user" />
    </Field>
  );

  const setBrokerCommission = (id: string, patch: Partial<BrokerCommission>) => {
    const current = value.brokerCommissions[id] ?? { delivery: "", intraday: "", rows: [newCommissionRow(`${segment}-${id}-c0`)] };
    onChange({ brokerCommissions: { ...value.brokerCommissions, [id]: { ...current, ...patch } } });
  };

  return (
    <Card>
      <CardHeader
        icon={<SlidersHorizontal />}
        title={`${cfg.label} settings`}
        description={cfg.description}
        actions={
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="primary">{brokerageTypeLabel[brokerageType]} brokerage</Badge>
            <Badge tone="info">{marginTypeLabel[marginType]} margin</Badge>
            <Badge tone={value.scriptAccess === "allow" ? "success" : "danger"}>
              {value.scriptAccess === "allow" ? "Allow" : "Block"} list · {value.scripts.length}
            </Badge>
          </div>
        }
      />
      <CardBody className="space-y-5">
        <Tabs
          variant="pill"
          value={tab}
          onChange={setTab}
          items={[
            { value: "brokerage", label: "Brokerage", icon: <Coins /> },
            { value: "margin", label: "Margin", icon: <Wallet /> },
            { value: "other", label: "Other details", icon: <Gauge /> },
          ]}
        />

        {tab === "brokerage" && (
          <TabPanel value="brokerage" className="space-y-5">
            <FormGrid cols={2}>
              {importField}
              <Field label="Brokerage type">
                <SegmentedControl
                  options={brokerageTypes.map((t) => ({ value: t, label: brokerageTypeLabel[t] }))}
                  value={brokerageType}
                  onChange={(v) => onChange({ brokerageType: v as BrokerageType })}
                  className="w-full"
                />
              </Field>
            </FormGrid>

            {isClient ? (
              <>
                <FormGrid cols={2}>
                  <Field label="Delivery commission">
                    <NumInput min={0} placeholder="0.00" rightSlot={unit} value={value.deliveryComm} onChange={(e) => onChange({ deliveryComm: e.target.value })} />
                  </Field>
                  <Field label="Intraday commission">
                    <NumInput min={0} placeholder="0.00" rightSlot={unit} value={value.intradayComm} onChange={(e) => onChange({ intradayComm: e.target.value })} />
                  </Field>
                </FormGrid>

                <div>
                  <SubHeading>Script-wise commission</SubHeading>
                  <CommissionRows rows={value.commissions} onChange={(rows) => onChange({ commissions: rows })} scripts={scripts} unit={unit} />
                </div>

                {brokers.length > 0 && (
                  <div className="space-y-4">
                    <SubHeading>Broker commission</SubHeading>
                    {brokers.map((b) => {
                      const bc = value.brokerCommissions[b.id] ?? { delivery: "", intraday: "", rows: [newCommissionRow(`${segment}-${b.id}-c0`)] };
                      return (
                        <div key={b.id} className="animate-rise-in rounded-xl border border-line p-4">
                          <p className="mb-3 text-sm font-semibold text-fg">{b.label}</p>
                          <FormGrid cols={2} className="mb-4">
                            <Field label="Delivery commission">
                              <NumInput min={0} placeholder="0.00" rightSlot={unit} value={bc.delivery} onChange={(e) => setBrokerCommission(b.id, { delivery: e.target.value })} />
                            </Field>
                            <Field label="Intraday commission">
                              <NumInput min={0} placeholder="0.00" rightSlot={unit} value={bc.intraday} onChange={(e) => setBrokerCommission(b.id, { intraday: e.target.value })} />
                            </Field>
                          </FormGrid>
                          <CommissionRows rows={bc.rows} onChange={(rows) => setBrokerCommission(b.id, { rows })} scripts={scripts} unit={unit} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                <FormGrid cols={cfg.dealerMinFields ? 3 : 1}>
                  {cfg.dealerMinFields && (
                    <>
                      <Field label="Min % wise brokerage">
                        <NumInput min={0} placeholder="0.00" rightSlot="%" value={value.minPercentBrokerage} onChange={(e) => onChange({ minPercentBrokerage: e.target.value })} />
                      </Field>
                      <Field label="Min lot wise brokerage">
                        <NumInput min={0} placeholder="0" rightSlot="/lot" value={value.minLotBrokerage} onChange={(e) => onChange({ minLotBrokerage: e.target.value })} />
                      </Field>
                    </>
                  )}
                  <Field label={`Min ${brokerageTypeLabel[brokerageType].toLowerCase()} wise brokerage`}>
                    <NumInput min={0} placeholder="0" rightSlot={unit} value={value.minTypeBrokerage} onChange={(e) => onChange({ minTypeBrokerage: e.target.value })} />
                  </Field>
                </FormGrid>
                <div>
                  <SubHeading>Script-wise commission</SubHeading>
                  <CommissionRows rows={value.commissions} onChange={(rows) => onChange({ commissions: rows })} scripts={scripts} unit={unit} />
                </div>
              </>
            )}
          </TabPanel>
        )}

        {tab === "margin" && (
          <TabPanel value="margin" className="space-y-5">
            <FormGrid cols={2}>
              {importField}
              <Field label="Margin type" hint={marginMode === "NORMAL" ? "Leverage is available in Pro mode" : undefined}>
                <SegmentedControl
                  options={marginTypes.map((t) => ({ value: t, label: marginTypeLabel[t] }))}
                  value={marginType}
                  onChange={(v) => onChange({ marginType: v as MarginType })}
                  className="w-full"
                />
              </Field>
            </FormGrid>

            {marginType === "leverage" ? (
              <FormGrid cols={2}>
                <Field label="Total × intraday">
                  <NumInput min={0} placeholder="143998900" value={value.intradayMultiplier} onChange={(e) => onChange({ intradayMultiplier: e.target.value })} />
                </Field>
                <Field label="Total × delivery">
                  <NumInput min={0} placeholder="143998900" value={value.deliveryMultiplier} onChange={(e) => onChange({ deliveryMultiplier: e.target.value })} />
                </Field>
              </FormGrid>
            ) : (
              <FormGrid cols={2}>
                <Field label={marginType === "amount" ? "Total amount wise" : "Total lot wise"}>
                  <NumInput
                    min={0}
                    placeholder={`${segment} ${marginType === "amount" ? "amount" : "lot"} wise`}
                    rightSlot={marginType === "amount" ? "₹" : "lots"}
                    value={value.marginValue}
                    onChange={(e) => onChange({ marginValue: e.target.value })}
                  />
                </Field>
                <Field label="Free space">
                  <NumInput min={0} value={value.freeSpace} onChange={(e) => onChange({ freeSpace: e.target.value })} />
                </Field>
              </FormGrid>
            )}

            <div>
              <SubHeading>Script limits</SubHeading>
              <ScriptLimitRows
                rows={value.scriptLimits}
                onChange={(rows) => onChange({ scriptLimits: rows })}
                scripts={scripts}
                lqv={cfg.lqv}
                strike={cfg.strike}
              />
            </div>
          </TabPanel>
        )}

        {tab === "other" && (
          <TabPanel value="other" className="space-y-5">
            <FormGrid cols={2}>
              {importField}
              <Field label="Min rate script block">
                <NumInput min={0} value={value.minRateScriptBlock} onChange={(e) => onChange({ minRateScriptBlock: e.target.value })} />
              </Field>
              <Field label="Script list type">
                <SegmentedControl
                  options={[
                    { value: "allow", label: "Allow" },
                    { value: "block", label: "Block" },
                  ]}
                  tones={{ allow: "success", block: "danger" }}
                  value={value.scriptAccess}
                  onChange={(v) => onChange({ scriptAccess: v as "allow" | "block" })}
                  className="w-full"
                />
              </Field>
              <Field
                label={`${value.scriptAccess === "allow" ? "Allow" : "Block"} ${segment} scripts`}
                hint={value.scripts.length === 0 ? (value.scriptAccess === "allow" ? "Empty list allows every script" : "No scripts blocked") : undefined}
              >
                <MultiSelect options={scripts} value={value.scripts} onChange={(v) => onChange({ scripts: v })} placeholder="Select scripts" />
              </Field>
            </FormGrid>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-line p-4 sm:grid-cols-2">
              <Checkbox label="Short sell allowed" description="Allow selling without an open buy" checked={value.shortSell} onCheckedChange={(c) => onChange({ shortSell: c })} />
              <Checkbox label="Limit order allowed" description="Accept limit orders" checked={value.limitOrder} onCheckedChange={(c) => onChange({ limitOrder: c })} />
              <Checkbox label="Fresh limit allowed" description="Allow new limit positions" checked={value.freshLimit} onCheckedChange={(c) => onChange({ freshLimit: c })} />
              <Checkbox label="Allowed quantity trading" description="Trade by quantity instead of lots" checked={value.qtyTrading} onCheckedChange={(c) => onChange({ qtyTrading: c })} />
            </div>

            <FormGrid cols={2}>
              <Field label="No. of scripts" hint="Maximum scripts open at once">
                <NumInput min={0} inputMode="numeric" placeholder="0" value={value.noOfScript} onChange={(e) => onChange({ noOfScript: e.target.value })} />
              </Field>
            </FormGrid>
          </TabPanel>
        )}
      </CardBody>
    </Card>
  );
}

/* ---------------- Repeaters ---------------- */

function scriptOptions(scripts: string[], used: string[], current: string): Option[] {
  return [
    { value: "ALL", label: "All scripts" },
    ...scripts.map((s) => ({ value: s, label: s, disabled: s !== current && used.includes(s) })),
  ];
}

function CommissionRows({
  rows,
  onChange,
  scripts,
  unit,
}: {
  rows: CommissionRow[];
  onChange: (rows: CommissionRow[]) => void;
  scripts: string[];
  unit: string;
}) {
  const update = (id: string, patch: Partial<CommissionRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const used = rows.map((r) => r.script);
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={r.id} className="animate-rise-in grid grid-cols-1 items-end gap-3 rounded-lg bg-subtle p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
          <Field label="Script">
            <Select size="sm" options={scriptOptions(scripts, used, r.script)} value={r.script} onChange={(v) => update(r.id, { script: v || "ALL" })} />
          </Field>
          <Field label="Delivery comm.">
            <NumInput size="sm" min={0} placeholder="0.00" rightSlot={unit} value={r.delivery} onChange={(e) => update(r.id, { delivery: e.target.value })} />
          </Field>
          <Field label="Intraday comm.">
            <NumInput size="sm" min={0} placeholder="0.00" rightSlot={unit} value={r.intraday} onChange={(e) => update(r.id, { intraday: e.target.value })} />
          </Field>
          <RemoveRowButton
            label={`Remove row ${i + 1}`}
            onClick={() => onChange(rows.filter((x) => x.id !== r.id))}
            className={cn(rows.length === 1 && "invisible")}
          />
        </div>
      ))}
      <AddRowButton onClick={() => onChange([...rows, newCommissionRow()])}>Add script commission</AddRowButton>
    </div>
  );
}

function ScriptLimitRows({
  rows,
  onChange,
  scripts,
  lqv,
  strike,
}: {
  rows: ScriptLimitRow[];
  onChange: (rows: ScriptLimitRow[]) => void;
  scripts: string[];
  lqv: boolean;
  strike: boolean;
}) {
  const update = (id: string, patch: Partial<ScriptLimitRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const used = rows.map((r) => r.script);
  const extra = (lqv ? 1 : 0) + (strike ? 1 : 0);
  const cols = ["lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto]", "lg:grid-cols-[1.2fr_1fr_1fr_1fr_1fr_auto]", "lg:grid-cols-[1.2fr_1fr_1fr_1fr_1fr_1fr_auto]"][extra];
  return (
    <div className="space-y-3">
      {rows.map((r, i) => {
        const ph = lqv ? r.lqv.toLowerCase() : "lots";
        return (
          <div key={r.id} className={cn("animate-rise-in grid grid-cols-2 items-end gap-3 rounded-lg bg-subtle p-3 sm:grid-cols-3", cols)}>
            <Field label="Script" className="col-span-2 sm:col-span-1">
              <Select size="sm" options={scriptOptions(scripts, used, r.script)} value={r.script} onChange={(v) => update(r.id, { script: v || "ALL" })} />
            </Field>
            {lqv && (
              <Field label="L / Q / V">
                <Select
                  size="sm"
                  options={[
                    { value: "LOT", label: "Lot" },
                    { value: "QTY", label: "Qty" },
                    { value: "VALUE", label: "Value" },
                  ]}
                  value={r.lqv}
                  onChange={(v) => update(r.id, { lqv: (v || "LOT") as ScriptLimitRow["lqv"] })}
                />
              </Field>
            )}
            <Field label="Min order">
              <NumInput size="sm" min={0} placeholder={ph} value={r.minOrder} onChange={(e) => update(r.id, { minOrder: e.target.value })} />
            </Field>
            <Field label="Max order">
              <NumInput size="sm" min={0} placeholder={ph} value={r.maxOrder} onChange={(e) => update(r.id, { maxOrder: e.target.value })} invalid={!!r.minOrder && !!r.maxOrder && Number(r.maxOrder) < Number(r.minOrder)} />
            </Field>
            <Field label="Position limit">
              <NumInput size="sm" min={0} placeholder={ph} value={r.positionLimit} onChange={(e) => update(r.id, { positionLimit: e.target.value })} />
            </Field>
            {strike && (
              <Field label="Strike">
                <NumInput size="sm" min={0} placeholder="Strike" value={r.strike} onChange={(e) => update(r.id, { strike: e.target.value })} />
              </Field>
            )}
            <RemoveRowButton
              label={`Remove limit ${i + 1}`}
              onClick={() => onChange(rows.filter((x) => x.id !== r.id))}
              className={cn("justify-self-end", rows.length === 1 && "invisible")}
            />
          </div>
        );
      })}
      <AddRowButton onClick={() => onChange([...rows, newScriptLimitRow()])}>Add script limit</AddRowButton>
    </div>
  );
}
