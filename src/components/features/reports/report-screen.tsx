"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import {
  Button,
  CheckboxGroup,
  DataTable,
  DatePicker,
  DateRangePicker,
  Field,
  FilterBar,
  Input,
  MultiSelect,
  PageHeader,
  SegmentedControl,
  Select,
  StatCard,
  Tabs,
  TabPanel,
  type Column,
  type DateRange,
  type OptionsInput,
  type StatCardProps,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { ExportMenu } from "./report-kit";

/* ------------------------------------------------------------------ */
/* Filter definitions                                                  */
/* ------------------------------------------------------------------ */

export type FilterValue = string | string[] | DateRange;
export type FilterValues = Record<string, FilterValue>;

interface FilterBase {
  key: string;
  label: string;
  /** Hide the field unless this returns true for the current (draft) values. */
  visibleWhen?: (values: FilterValues) => boolean;
  className?: string;
}

export type FilterDef =
  | (FilterBase & { kind: "dateRange"; defaultValue?: DateRange })
  | (FilterBase & { kind: "date"; defaultValue?: string })
  | (FilterBase & { kind: "select"; options: OptionsInput; placeholder?: string; defaultValue?: string })
  | (FilterBase & { kind: "multi"; options: OptionsInput; placeholder?: string })
  | (FilterBase & { kind: "text"; placeholder?: string })
  | (FilterBase & { kind: "segmented"; options: OptionsInput; defaultValue: string })
  | (FilterBase & { kind: "checks"; options: OptionsInput });

function defaultFor(def: FilterDef): FilterValue {
  switch (def.kind) {
    case "dateRange":
      return def.defaultValue ?? { from: "", to: "" };
    case "multi":
    case "checks":
      return [];
    case "segmented":
      return def.defaultValue;
    case "date":
    case "select":
      return def.defaultValue ?? "";
    default:
      return "";
  }
}

export const initialFilterValues = (defs: FilterDef[]): FilterValues =>
  Object.fromEntries(defs.map((d) => [d.key, defaultFor(d)]));

/** Typed readers for filter values inside `filterFn`. */
export const fv = {
  str: (v: FilterValues, k: string) => (typeof v[k] === "string" ? (v[k] as string) : ""),
  arr: (v: FilterValues, k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []),
  range: (v: FilterValues, k: string): DateRange => {
    const x = v[k];
    return x && typeof x === "object" && !Array.isArray(x) ? x : { from: "", to: "" };
  },
};

/** True when `iso` (YYYY-MM-DD, or a "YYYY-MM-DD HH:mm:ss" string) is inside the range. */
export function inRange(iso: string, range: DateRange) {
  const d = iso.slice(0, 10);
  return (!range.from || d >= range.from) && (!range.to || d <= range.to);
}

/** Case-insensitive "contains" across several strings; empty query matches. */
export function matches(query: string, ...hay: string[]) {
  const q = query.trim().toLowerCase();
  return !q || hay.some((h) => h.toLowerCase().includes(q));
}

export function FilterField({
  def,
  value,
  onChange,
}: {
  def: FilterDef;
  value: FilterValue;
  onChange: (v: FilterValue) => void;
}) {
  const str = typeof value === "string" ? value : "";
  const arr = Array.isArray(value) ? value : [];
  let control: React.ReactNode;
  switch (def.kind) {
    case "dateRange":
      control = (
        <DateRangePicker
          value={typeof value === "object" && !Array.isArray(value) ? value : { from: "", to: "" }}
          onChange={onChange}
        />
      );
      break;
    case "date":
      control = <DatePicker value={str} onChange={onChange} clearable />;
      break;
    case "select":
      control = <Select options={def.options} value={str} onChange={onChange} placeholder={def.placeholder} clearable />;
      break;
    case "multi":
      control = <MultiSelect options={def.options} value={arr} onChange={onChange} placeholder={def.placeholder} />;
      break;
    case "text":
      control = (
        <Input
          value={str}
          onChange={(e) => onChange(e.target.value)}
          placeholder={def.placeholder}
          leftIcon={<Search />}
          aria-label={def.label}
        />
      );
      break;
    case "segmented":
      control = <SegmentedControl options={def.options} value={str} onChange={onChange} className="flex w-full" />;
      break;
    case "checks":
      control = <CheckboxGroup options={def.options} value={arr} onChange={onChange} className="flex flex-wrap gap-x-4 gap-y-2 pt-2" />;
      break;
  }
  return (
    <Field label={def.label} className={def.className}>
      {control}
    </Field>
  );
}

/* ------------------------------------------------------------------ */
/* Report screen                                                       */
/* ------------------------------------------------------------------ */

export interface ReportTab<T> {
  value: string;
  label: string;
  predicate?: (row: T) => boolean;
}

export interface ReportScreenProps<T> {
  title: string;
  description?: string;
  section: "Financials" | "Reports" | "Log";
  data: T[];
  rowKey: (row: T) => string;
  columns: Column<T>[];

  filters?: FilterDef[];
  filterCols?: 2 | 3 | 4 | 5 | 6;
  /** Row predicate run with the applied filter values (after Search). */
  filterFn?: (row: T, values: FilterValues) => boolean;

  /** Quick pill tabs above the table, with counts. */
  tabs?: ReportTab<T>[];
  /** KPI tiles computed from the filtered rows. */
  stats?: (rows: T[], values: FilterValues) => StatCardProps[];
  /** Totals row(s) – receives the rows the table currently shows (after search). */
  footer?: (rows: T[]) => React.ReactNode;

  selectable?: boolean;
  /** Extra header buttons, shown before Export. */
  headerActions?: React.ReactNode;
  tableTitle?: (values: FilterValues) => React.ReactNode;
  tableDescription?: (rows: T[], values: FilterValues) => React.ReactNode;
  searchPlaceholder?: string;
  rowClassName?: (row: T) => string | undefined;
  /** Modals and other extras rendered after the table. */
  children?: React.ReactNode;
}

/**
 * Shared screen for every report and log: header + Export, filter bar (draft values,
 * applied on Search), optional KPI tiles, pill tabs and a data table with totals.
 */
export function ReportScreen<T>({
  title,
  description,
  section,
  data,
  rowKey,
  columns,
  filters = [],
  filterCols = 4,
  filterFn,
  tabs,
  stats,
  footer,
  selectable,
  headerActions,
  tableTitle,
  tableDescription,
  searchPlaceholder,
  rowClassName,
  children,
}: ReportScreenProps<T>) {
  const toast = useToast();
  const defaults = useMemo(() => initialFilterValues(filters), [filters]);
  const [draft, setDraft] = useState<FilterValues>(defaults);
  const [applied, setApplied] = useState<FilterValues>(defaults);
  const [run, setRun] = useState(0);
  const [tab, setTab] = useState(tabs?.[0]?.value ?? "all");
  const [selected, setSelected] = useState<(string | number)[]>([]);

  const filtered = useMemo(
    () => (filterFn ? data.filter((r) => filterFn(r, applied)) : data),
    [data, filterFn, applied],
  );
  const activeTab = tabs?.find((t) => t.value === tab);
  const visible = useMemo(
    () => (activeTab?.predicate ? filtered.filter(activeTab.predicate) : filtered),
    [filtered, activeTab],
  );
  const tiles = stats?.(filtered, applied) ?? [];

  // Simulated loading, scoped to this report's stats + table only.
  const initialLoad = useInitialLoad(650);
  const fetching = useSimulatedAction(600);

  const applyFilters = () => {
    const next = { ...draft };
    const count = filterFn ? data.filter((r) => filterFn(r, next)).length : data.length;
    fetching.run(() => {
      setApplied(next);
      setSelected([]);
      setRun((n) => n + 1);
      toast({ title: "Report updated", description: `${count} record${count === 1 ? "" : "s"} found`, tone: "info" });
    });
  };

  const resetFilters = () => {
    setDraft(defaults);
    fetching.run(() => {
      setApplied(defaults);
      setSelected([]);
      setRun((n) => n + 1);
    }, 400);
  };

  const selectedRows = selected.length;

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: section }, { label: title }]}
        actions={
          <>
            {headerActions}
            <ExportMenu title={title} count={visible.length} />
          </>
        }
      />

      <div className="space-y-6">
        {filters.length > 0 && (
          <FilterBar cols={filterCols} onSearch={applyFilters} onReset={resetFilters} searching={fetching.pending}>
            {filters
              .filter((d) => !d.visibleWhen || d.visibleWhen(draft))
              .map((d) => (
                <FilterField
                  key={d.key}
                  def={d}
                  value={draft[d.key]}
                  onChange={(v) => setDraft((cur) => ({ ...cur, [d.key]: v }))}
                />
              ))}
          </FilterBar>
        )}

        {tiles.length > 0 && (
          <div key={`stats-${run}`} className="grid animate-rise-in grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {tiles.map((s) => (
              <StatCard key={s.label} {...s} loading={initialLoad || fetching.pending} />
            ))}
          </div>
        )}

        {tabs && tabs.length > 0 && (
          <Tabs
            variant="pill"
            value={tab}
            onChange={(v) => {
              setTab(v);
              setSelected([]);
            }}
            items={tabs.map((t) => ({
              value: t.value,
              label: t.label,
              count: t.predicate ? filtered.filter(t.predicate).length : filtered.length,
            }))}
          />
        )}

        {selectable && (
          <div className="reveal" data-open={selectedRows > 0}>
            <div>
              <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium text-primary">
                  {selectedRows} row{selectedRows === 1 ? "" : "s"} selected
                </p>
                <div className="flex flex-wrap gap-2">
                  <ExportMenu title={`${title} (selected)`} count={selectedRows} label="Export selected" />
                  <Button variant="ghost" onClick={() => setSelected([])}>
                    <X />
                    Clear
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        <TabPanel value={`${tab}-${run}`}>
          <DataTable
            title={tableTitle?.(applied)}
            description={tableDescription?.(visible, applied)}
            columns={columns}
            data={visible}
            rowKey={rowKey}
            footer={footer}
            selectable={selectable}
            selected={selected}
            onSelectedChange={setSelected}
            searchPlaceholder={searchPlaceholder}
            rowClassName={rowClassName}
            loading={initialLoad ? "skeleton" : fetching.pending}
          />
        </TabPanel>
      </div>

      {children}
    </>
  );
}
