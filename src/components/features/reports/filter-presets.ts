import { brokerOptions, masterOptions, SEGMENTS, scriptOptions, VALANS } from "@/lib/mock/common";
import { allClientOptions, CASH_MODES, CLIENT_DIRECTORY, MONTH_RANGE, personName } from "@/lib/mock/finance";
import { fv, matches, type FilterDef, type FilterValues } from "./report-screen";

/* Filter definitions reused across the report and log screens. */

export const dateRangeFilter = (label = "Date Range"): FilterDef => ({
  kind: "dateRange",
  key: "dates",
  label,
  defaultValue: MONTH_RANGE,
});

export const bookFilter: FilterDef = {
  kind: "segmented",
  key: "book",
  label: "Report Type",
  options: CASH_MODES,
  defaultValue: "Cash",
};

export const clientCodeFilter: FilterDef = {
  kind: "text",
  key: "q",
  label: "Client Code",
  placeholder: "Search code or name",
};

export const clientFilter: FilterDef = {
  kind: "select",
  key: "client",
  label: "Client",
  options: allClientOptions,
  placeholder: "All clients",
};

export const masterFilter: FilterDef = {
  kind: "select",
  key: "master",
  label: "Master",
  options: masterOptions,
  placeholder: "All masters",
};

export const brokerFilter: FilterDef = {
  kind: "select",
  key: "broker",
  label: "Broker",
  options: brokerOptions,
  placeholder: "All brokers",
};

export const marketFilter: FilterDef = {
  kind: "multi",
  key: "market",
  label: "Market",
  options: SEGMENTS,
  placeholder: "All markets",
};

export const scriptFilter: FilterDef = {
  kind: "select",
  key: "script",
  label: "Script",
  options: scriptOptions,
  placeholder: "All scripts",
};

export const valanFilter: FilterDef = {
  kind: "select",
  key: "valan",
  label: "Valan",
  options: VALANS,
  defaultValue: VALANS[0],
  placeholder: "All valans",
};

const MASTER_OF = new Map(CLIENT_DIRECTORY.map((c) => [c.code, c.master]));
const BROKER_OF = new Map(CLIENT_DIRECTORY.map((c) => [c.code, c.broker]));

/** Shared client-side predicate: client code search, client, master and broker selects. */
export function matchesClient(code: string, v: FilterValues) {
  const client = fv.str(v, "client");
  const master = fv.str(v, "master");
  const broker = fv.str(v, "broker");
  return (
    matches(fv.str(v, "q"), code, personName(code)) &&
    (!client || client === code) &&
    (!master || MASTER_OF.get(code) === master) &&
    (!broker || BROKER_OF.get(code) === broker)
  );
}
