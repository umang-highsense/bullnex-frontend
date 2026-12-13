"use client";

import { CalendarClock, ListPlus, RefreshCw, ShieldBan } from "lucide-react";
import { Badge } from "@/components/ui";
import {
  MARKET_OPTIONS,
  allowBlockRecords,
  brokerRefreshRecords,
  brokerSelectOptions,
  clientSelectOptions,
  expiryRecords,
  masterSelectOptions,
  scriptListRecords,
  scriptOptionsFor,
  valanSelectOptions,
  type SettingsRecord,
} from "@/lib/mock/settings";
import { nowStamp, type FieldDef, type FormValues } from "./form-fields";
import { SettingsCrudView } from "./settings-crud-view";

/* ---------------- shared checks ---------------- */

const str = (v: FormValues[string] | undefined) => (Array.isArray(v) ? v.join(",") : (v ?? ""));

/** End must not be before start (ISO dates or HH:mm compare as strings). */
export function orderCheck(values: FormValues, from: string, to: string, message: string): Record<string, string> {
  const a = str(values[from]);
  const b = str(values[to]);
  return a && b && b < a ? { [to]: message } : {};
}

/** Error when another row already has the same values for `keys`. */
export function duplicateCheck(
  values: FormValues,
  rows: SettingsRecord[],
  editingId: string | null,
  keys: string[],
  field: string,
  message: string,
): Record<string, string> {
  const dup = rows.some((r) => r.id !== editingId && keys.every((k) => str(r.values[k]) === str(values[k])));
  return dup ? { [field]: message } : {};
}

const marketField = (resets: string[] = ["script"], name = "market", label = "Market"): FieldDef => ({
  name,
  label,
  type: "select",
  options: MARKET_OPTIONS,
  required: true,
  resets,
});

const scriptField = (marketKey = "market"): FieldDef => ({
  name: "script",
  label: "Script",
  type: "select",
  options: (v) => scriptOptionsFor(str(v[marketKey])),
  required: true,
  placeholder: "Select script",
});

/* ---------------- Add Expiry ---------------- */

const expiryFields: FieldDef[] = [
  marketField(["script"], "segment", "Segment"),
  scriptField("segment"),
  { name: "startDate", label: "Start Date", type: "date", required: true },
  { name: "endDate", label: "End Date", type: "date", required: true },
  { name: "expiryDate", label: "Expiry Date", type: "date", required: true },
];

export function AddExpiryView() {
  return (
    <SettingsCrudView
      section="Settings"
      title="Add Expiry"
      description="Set the trading window and expiry date for each script."
      formTitle="New expiry"
      formDescription="Pick a segment and script, then its start, end and expiry dates."
      formIcon={<CalendarClock />}
      fields={expiryFields}
      formCols={3}
      submitLabel="Add Expiry"
      entity="expiry"
      initialRows={expiryRecords}
      rowLabel={(r) => `${str(r.values.script)} (${str(r.values.segment)})`}
      tableTitle="Expiry list"
      cells={{ segment: (r) => <Badge tone="primary">{str(r.values.segment)}</Badge> }}
      validate={(v, rows, editingId) => ({
        ...orderCheck(v, "startDate", "endDate", "End date must be on or after the start date"),
        ...orderCheck(v, "startDate", "expiryDate", "Expiry must be on or after the start date"),
        ...duplicateCheck(v, rows, editingId, ["segment", "script", "expiryDate"], "expiryDate", "This expiry already exists for the script"),
      })}
    />
  );
}

/* ---------------- Script List ---------------- */

const scriptListFields: FieldDef[] = [
  marketField([], "segment", "Market"),
  { name: "script", label: "Script (Name + Expiry)", type: "text", placeholder: "NIFTY 31JUL2025", required: true },
  { name: "expiryDate", label: "Expiry Date", type: "date", required: true },
  { name: "lotSize", label: "Lot Size", type: "number", placeholder: "Lot size", required: true, min: 1 },
];

export function ScriptListView() {
  return (
    <SettingsCrudView
      section="Settings"
      title="Script List"
      description="Scripts available for trading, with their expiry and lot size."
      formTitle="Add script"
      formDescription="Lot size is used to convert lots to quantity on every order."
      formIcon={<ListPlus />}
      fields={scriptListFields}
      formCols={4}
      submitLabel="Add Script"
      entity="script"
      initialRows={scriptListRecords}
      rowLabel={(r) => str(r.values.script)}
      tableTitle="Scripts"
      cells={{
        segment: (r) => <Badge tone="primary">{str(r.values.segment)}</Badge>,
        script: (r) => <span className="font-medium text-fg">{str(r.values.script)}</span>,
      }}
      validate={(v, rows, editingId) =>
        duplicateCheck(v, rows, editingId, ["segment", "script"], "script", "This script is already in the list")
      }
    />
  );
}

/* ---------------- Broker Refresh ---------------- */

const brokerRefreshFields: FieldDef[] = [
  { name: "mode", label: "Mode", type: "segmented", options: ["NORMAL", "PRO"] },
  { name: "client", label: "Client", type: "select", options: clientSelectOptions, required: true, placeholder: "Search client" },
  { name: "broker", label: "Broker", type: "select", options: brokerSelectOptions, required: true, placeholder: "Search broker" },
  { name: "market", label: "Market", type: "select", options: MARKET_OPTIONS, required: true },
  { name: "valan", label: "Valan", type: "select", options: valanSelectOptions, required: true },
];

export function BrokerRefreshView() {
  return (
    <SettingsCrudView
      section="Settings"
      title="Broker Refresh"
      description="Recalculate brokerage for a client and broker over a valan."
      formTitle="New brokerage refresh"
      formDescription="NORMAL or PRO decides which brokerage slab is applied."
      formIcon={<RefreshCw />}
      fields={brokerRefreshFields}
      formCols={3}
      submitLabel="Add Refresh"
      entity="broker refresh"
      initialRows={brokerRefreshRecords}
      rowLabel={(r) => `${str(r.values.client)} / ${str(r.values.broker)}`}
      tableTitle="Refresh history"
      tableFields={["mode", "market", "valan", "client", "broker"]}
      cells={{
        mode: (r) => <Badge tone={r.values.mode === "PRO" ? "warning" : "info"}>{str(r.values.mode)}</Badge>,
      }}
      extraColumns={[
        {
          key: "refreshCount",
          header: "Refreshes",
          align: "right",
          className: "tabular-nums",
          sortable: true,
          accessor: (r) => Number(r.values.refreshCount || 0),
        },
        { key: "lastUpdate", header: "Last Update", className: "whitespace-nowrap", accessor: (r) => str(r.values.lastUpdate) || "—" },
      ]}
      extraActions={(r, api) => [
        {
          label: "Refresh brokerage now",
          icon: <RefreshCw />,
          onClick: () => {
            api.update(r.id, (row) => ({
              values: { ...row.values, refreshCount: String(Number(row.values.refreshCount || 0) + 1), lastUpdate: nowStamp() },
            }));
            api.toast({ title: "Brokerage refreshed", description: `${str(r.values.client)} · ${str(r.values.valan)}` });
          },
        },
      ]}
    />
  );
}

/* ---------------- Allow Block Script ---------------- */

const allowBlockFields: FieldDef[] = [
  marketField(),
  scriptField(),
  { name: "master", label: "Master", type: "select", options: masterSelectOptions, required: true, placeholder: "Select master" },
  {
    name: "client",
    label: "Client",
    type: "select",
    options: clientSelectOptions,
    placeholder: "All clients of the master",
    hint: "Leave empty to apply to every client",
  },
];

export function AllowBlockScriptView() {
  return (
    <SettingsCrudView
      section="Settings"
      title="Allow Block Script"
      description="Block a script for a master, or for one of its clients. Turn the switch off to allow it again."
      formTitle="Block a script"
      formDescription="New rules start as Blocked."
      formIcon={<ShieldBan />}
      fields={allowBlockFields}
      formCols={4}
      submitLabel="Block Script"
      entity="rule"
      initialRows={allowBlockRecords}
      rowLabel={(r) => `${str(r.values.script)} for ${str(r.values.client) || str(r.values.master)}`}
      tableTitle="Script rules"
      cells={{
        script: (r) => <span className="font-medium text-fg">{str(r.values.script)}</span>,
        client: (r) =>
          r.values.client ? (
            (clientSelectOptions.find((o) => o.value === r.values.client)?.label ?? str(r.values.client))
          ) : (
            <Badge>All clients</Badge>
          ),
      }}
      statusToggle={{ header: "Status", on: "Blocked", off: "Allowed", tone: "primary" }}
      validate={(v, rows, editingId) =>
        duplicateCheck(v, rows, editingId, ["market", "script", "master", "client"], "script", "A rule for this script and user already exists")
      }
    />
  );
}
