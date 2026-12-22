"use client";

import { CalendarOff, Clock, Layers, Timer } from "lucide-react";
import { Badge } from "@/components/ui";
import {
  HOLIDAY_NAMES,
  LOT_TYPES,
  MARKET_OPTIONS,
  MCX_HOLIDAY_TIMES,
  clientSelectOptions,
  holidayRecords,
  holidayTimeRecords,
  lotQtyRecords,
  masterHolidayRecords,
  masterSelectOptions,
  scriptOptionsFor,
  segmentTimingRecords,
} from "@/lib/mock/settings";
import { formatAmount, formatDateTime } from "@/lib/utils";
import type { FieldDef, FormValues } from "./form-fields";
import { SettingsCrudView } from "./settings-crud-view";
import { duplicateCheck, orderCheck } from "./settings-screens";

const str = (v: FormValues[string] | undefined) => (Array.isArray(v) ? v.join(",") : (v ?? ""));
const masterName = (code: string) => masterSelectOptions.find((o) => o.value === code)?.label ?? code;

/* ---------------- Add Holiday ---------------- */

const holidayFields: FieldDef[] = [
  { name: "holiday", label: "Holiday", type: "text", placeholder: "e.g. Christmas", required: true },
  { name: "market", label: "Market", type: "select", options: MARKET_OPTIONS, required: true },
  { name: "session", label: "Session", type: "select", options: ["Full Day", "Morning Session", "Evening Session"], required: true },
  { name: "startDate", label: "Start Date", type: "date", required: true },
  { name: "endDate", label: "End Date", type: "date", required: true },
];

export function AddHolidayView() {
  return (
    <SettingsCrudView
      section="Admin Side"
      title="Add Holiday"
      description="Exchange holidays. Trading is closed for the chosen market and session."
      formTitle="New holiday"
      formDescription="Use Morning or Evening Session for half-day MCX holidays."
      formIcon={<CalendarOff />}
      fields={holidayFields}
      formCols={3}
      submitLabel="Add Holiday"
      entity="holiday"
      initialRows={holidayRecords}
      rowLabel={(r) => `${str(r.values.holiday)} (${str(r.values.market)})`}
      tableTitle="Holiday calendar"
      cells={{
        holiday: (r) => <span className="font-medium text-fg">{str(r.values.holiday)}</span>,
        market: (r) => <Badge tone="primary">{str(r.values.market)}</Badge>,
        session: (r) => <Badge tone={r.values.session === "Full Day" ? "neutral" : "warning"}>{str(r.values.session)}</Badge>,
      }}
      validate={(v, rows, editingId) => ({
        ...orderCheck(v, "startDate", "endDate", "End date must be on or after the start date"),
        ...duplicateCheck(v, rows, editingId, ["market", "startDate", "session"], "startDate", "A holiday already exists for this market and date"),
      })}
    />
  );
}

/* ---------------- Set Master Wise Lot Qty ---------------- */

/** Master-wise lot/qty limit form (backend setMasterWiseQty). Shared with the Lot Qty Data edit modal. */
export const lotQtyFields: FieldDef[] = [
  { name: "market", label: "Market", type: "select", options: MARKET_OPTIONS, required: true, resets: ["script"] },
  { name: "script", label: "Script", type: "select", options: (v) => scriptOptionsFor(str(v.market)), required: true },
  { name: "master", label: "Master", type: "select", options: masterSelectOptions, required: true },
  { name: "client", label: "Client", type: "select", options: clientSelectOptions, placeholder: "All clients", hint: "Empty = every client of the master" },
  { name: "type", label: "L / Q / V", type: "segmented", options: LOT_TYPES, defaultValue: "LOT" },
  { name: "maxOrder", label: "Max Order", type: "number", placeholder: "Enter max order", required: true, min: 1 },
  { name: "positionLimit", label: "Position Limit", type: "number", placeholder: "Enter position limit", required: true, min: 1 },
];

export function lotQtyValidate(v: FormValues): Record<string, string> {
  const max = Number(v.maxOrder);
  const pos = Number(v.positionLimit);
  return max && pos && pos < max ? { positionLimit: "Position limit cannot be lower than max order" } : {};
}

export function SetMasterWiseLotQtyView() {
  return (
    <SettingsCrudView
      section="Admin Side"
      title="Set Master Wise Lot Qty"
      description="Order and position limits per master (and optionally per client), in lots, quantity or value."
      formTitle="New lot / qty limit"
      formDescription="Max Order caps one order; Position Limit caps the open position."
      formIcon={<Layers />}
      fields={lotQtyFields}
      formCols={4}
      submitLabel="Save Limit"
      entity="limit"
      initialRows={lotQtyRecords}
      rowLabel={(r) => `${str(r.values.script)} · ${str(r.values.master)}`}
      tableTitle="Master wise limits"
      tableFields={["master", "client", "market", "script", "type", "maxOrder", "positionLimit"]}
      cells={{
        script: (r) => <span className="font-medium text-fg">{str(r.values.script)}</span>,
        client: (r) => (r.values.client ? str(r.values.client) : <Badge>All clients</Badge>),
        type: (r) => <Badge tone="info">{str(r.values.type)}</Badge>,
        maxOrder: (r) => formatAmount(Number(r.values.maxOrder || 0)),
        positionLimit: (r) => formatAmount(Number(r.values.positionLimit || 0)),
      }}
      validate={(v, rows, editingId) => ({
        ...lotQtyValidate(v),
        ...duplicateCheck(v, rows, editingId, ["market", "script", "master", "client"], "script", "A limit for this script and user already exists"),
      })}
    />
  );
}

/* ---------------- Set Master Wise Holiday Form ---------------- */

const masterHolidayFields: FieldDef[] = [
  { name: "master", label: "Master", type: "select", options: masterSelectOptions, required: true },
  { name: "market", label: "Market", type: "select", options: MARKET_OPTIONS, required: true, resets: ["session"] },
  {
    name: "session",
    label: "MCX Session Time",
    type: "radio",
    options: ["06:00", "09:00"],
    defaultValue: "",
    required: true,
    showIf: (v) => v.market === "MCX",
    hint: "MCX only: when the holiday session starts",
  },
  { name: "holiday", label: "Holiday", type: "text", placeholder: "e.g. Christmas", required: true },
  { name: "date", label: "Date", type: "date", required: true },
];

export function SetHolidayFormView() {
  return (
    <SettingsCrudView
      section="Admin Side"
      title="Set Master Wise Holiday Form"
      description="Holidays that apply only to one master's clients."
      formTitle="New master holiday"
      formDescription="Choosing MCX asks for the session time."
      formIcon={<CalendarOff />}
      fields={masterHolidayFields}
      formCols={4}
      submitLabel="Submit"
      entity="master holiday"
      initialRows={masterHolidayRecords}
      rowLabel={(r) => `${str(r.values.holiday)} · ${str(r.values.master)}`}
      tableTitle="Master holidays"
      tableFields={["master", "market", "holiday", "session", "date"]}
      cells={{
        master: (r) => masterName(str(r.values.master)),
        market: (r) => <Badge tone="primary">{str(r.values.market)}</Badge>,
        holiday: (r) => <span className="font-medium text-fg">{str(r.values.holiday)}</span>,
        session: (r) => (r.values.session ? <span className="tabular-nums">{str(r.values.session)}</span> : <span className="text-faint">—</span>),
      }}
      validate={(v, rows, editingId) =>
        duplicateCheck(v, rows, editingId, ["master", "market", "date"], "date", "This master already has a holiday on this date")
      }
    />
  );
}

/* ---------------- Set Master Wise Holiday Time ---------------- */

const holidayTimeFields: FieldDef[] = [
  { name: "master", label: "Master", type: "select", options: masterSelectOptions, required: true },
  { name: "holiday", label: "Holiday", type: "select", options: HOLIDAY_NAMES, required: true },
  { name: "mcxTime", label: "MCX Time", type: "radio", options: MCX_HOLIDAY_TIMES, defaultValue: "", required: true, hint: "MCX closes at this time on the holiday" },
];

export function SetHolidayTimeView() {
  return (
    <SettingsCrudView
      section="Admin Side"
      title="Set Master Wise Holiday Time"
      description="MCX closing time on a holiday, per master."
      formTitle="Set MCX time"
      formIcon={<Clock />}
      fields={holidayTimeFields}
      formCols={1}
      layout="split"
      submitLabel="Save Time"
      entity="holiday time"
      initialRows={holidayTimeRecords}
      rowLabel={(r) => `${str(r.values.holiday)} · ${str(r.values.master)}`}
      tableTitle="Holiday times"
      cells={{
        master: (r) => masterName(str(r.values.master)),
        mcxTime: (r) => <Badge tone="warning">{str(r.values.mcxTime)}</Badge>,
      }}
      validate={(v, rows, editingId) =>
        duplicateCheck(v, rows, editingId, ["master", "holiday"], "holiday", "A time is already set for this master and holiday")
      }
    />
  );
}

/* ---------------- Set Master Wise Holiday Segment ---------------- */

const segmentTimingFields: FieldDef[] = [
  { name: "segment", label: "Segment", type: "select", options: MARKET_OPTIONS, required: true },
  { name: "startTime", label: "Start Time", type: "time", required: true, minuteStep: 5 },
  { name: "endTime", label: "End Time", type: "time", required: true, minuteStep: 5 },
];

export function SetHolidaySegmentView() {
  return (
    <SettingsCrudView
      section="Admin Side"
      title="Set Master Wise Holiday Segment"
      description="Trading hours per segment (24-hour HH:mm)."
      formTitle="Segment timing"
      formIcon={<Timer />}
      fields={segmentTimingFields}
      formCols={1}
      layout="split"
      submitLabel="Save Timing"
      entity="segment timing"
      initialRows={segmentTimingRecords}
      rowLabel={(r) => str(r.values.segment)}
      tableTitle="Segment timings"
      cells={{
        segment: (r) => <Badge tone="primary">{str(r.values.segment)}</Badge>,
        startTime: (r) => <span className="whitespace-nowrap tabular-nums">{formatDateTime(str(r.values.startTime))}</span>,
        endTime: (r) => <span className="whitespace-nowrap tabular-nums">{formatDateTime(str(r.values.endTime))}</span>,
      }}
      validate={(v, rows, editingId) => ({
        ...(v.startTime && v.endTime && str(v.endTime) <= str(v.startTime) ? { endTime: "End time must be after the start time" } : {}),
        ...duplicateCheck(v, rows, editingId, ["segment"], "segment", "This segment already has a timing; edit it instead"),
      })}
    />
  );
}
