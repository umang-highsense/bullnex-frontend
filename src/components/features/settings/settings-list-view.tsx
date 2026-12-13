"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import {
  Button,
  DataTable,
  Field,
  FilterBar,
  PageHeader,
  useInitialLoad,
  useSimulatedAction,
  type Column,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { FieldControl, applyChange, downloadCsv, emptyValues, type FieldDef, type FormValues } from "./form-fields";
import type { SettingsSection } from "./settings-crud-view";

export interface SettingsListViewProps<T> {
  section: SettingsSection;
  title: string;
  description?: string;
  /** Filter controls (applied on Search). */
  filters: FieldDef[];
  filterCols?: 2 | 3 | 4 | 5 | 6;
  match: (row: T, filters: FormValues) => boolean;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  tableTitle: string;
  /** Rows for the CSV export (omit to hide Export). */
  exportRow?: (row: T) => Record<string, string | number>;
  exportName?: string;
  /** Controls above the table (tabs, stats...). Receives the filtered rows. */
  toolbar?: (rows: T[]) => React.ReactNode;
  /** Extra filter applied after the FilterBar (e.g. a status tab). */
  postFilter?: (row: T) => boolean;
  tableActions?: React.ReactNode;
  selectable?: boolean;
  selected?: (string | number)[];
  onSelectedChange?: (keys: (string | number)[]) => void;
  footer?: (rows: T[]) => React.ReactNode;
  headerActions?: React.ReactNode;
  children?: React.ReactNode;
  /** Change this (e.g. the active tab) to fade the table content in again. */
  tableKey?: string;
}

/** Shared "filters + table + export" screen (logs and read-mostly lists). */
export function SettingsListView<T>({
  section,
  title,
  description,
  filters,
  filterCols = 4,
  match,
  rows,
  columns,
  rowKey,
  tableTitle,
  exportRow,
  exportName,
  toolbar,
  postFilter,
  tableActions,
  selectable,
  selected,
  onSelectedChange,
  footer,
  headerActions,
  children,
  tableKey,
}: SettingsListViewProps<T>) {
  const toast = useToast();
  const [draft, setDraft] = useState<FormValues>(() => emptyValues(filters));
  const [applied, setApplied] = useState<FormValues>(() => emptyValues(filters));

  // Simulated loading, scoped to this table.
  const initialLoad = useInitialLoad(600);
  const fetching = useSimulatedAction(550);
  const filtered = useMemo(() => rows.filter((r) => match(r, applied)), [rows, match, applied]);
  const visible = postFilter ? filtered.filter(postFilter) : filtered;

  const exportCsv = () => {
    if (!exportRow) return;
    const ok = downloadCsv(`${exportName ?? title.toLowerCase().replace(/\s+/g, "-")}.csv`, visible.map(exportRow));
    toast(
      ok
        ? { title: "Export ready", description: `${visible.length} rows downloaded as CSV` }
        : { title: "Nothing to export", description: "No rows match the current filters", tone: "error" },
    );
  };

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: section }, { label: title }]}
        actions={
          <>
            {headerActions}
            {exportRow && (
              <Button variant="outline" onClick={exportCsv}>
                <Download />
                Export
              </Button>
            )}
          </>
        }
      />

      <div className="space-y-6">
        <FilterBar
          cols={filterCols}
          searching={fetching.pending}
          onSearch={() => {
            const next = draft;
            const count = rows.filter((r) => match(r, next)).length;
            fetching.run(() => {
              setApplied(next);
              toast({ title: "Filters applied", description: `${count} matching ${count === 1 ? "row" : "rows"}`, tone: "info" });
            });
          }}
          onReset={() => {
            const empty = emptyValues(filters);
            setDraft(empty);
            fetching.run(() => {
              setApplied(empty);
              toast({ title: "Filters cleared", tone: "info" });
            }, 350);
          }}
        >
          {filters
            .filter((f) => !f.showIf || f.showIf(draft))
            .map((f) => (
              <Field key={f.name} label={f.label} htmlFor={`f-${f.name}`}>
                <FieldControl
                  field={f}
                  value={draft[f.name]}
                  values={draft}
                  onChange={(v) => setDraft((d) => applyChange(filters, d, f.name, v))}
                />
              </Field>
            ))}
        </FilterBar>

        {toolbar?.(filtered)}

        <div key={tableKey} className={tableKey ? "animate-rise-in" : undefined}>
        <DataTable
          title={tableTitle}
          description={`${visible.length} of ${rows.length} rows`}
          columns={columns}
          data={visible}
          rowKey={rowKey}
          actions={tableActions}
          selectable={selectable}
          selected={selected}
          onSelectedChange={onSelectedChange}
          footer={footer}
          emptyTitle="No matching rows"
          emptyDescription="Change or reset the filters to see more."
          loading={initialLoad ? "skeleton" : fetching.pending}
        />
        </div>

        {children}
      </div>
    </>
  );
}
