"use client";

import { useRef, useState } from "react";
import { Pencil, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  DataTable,
  DropdownMenu,
  PageHeader,
  StatusBadge,
  Switch,
  Tooltip,
  enterToNextField,
  useInitialLoad,
  useSimulatedAction,
  type Column,
  type MenuItem,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { IP_ADDRESSES, type SettingsRecord } from "@/lib/mock/settings";
import { cn } from "@/lib/utils";
import {
  FieldsGrid,
  applyChange,
  displayValue,
  emptyValues,
  focusFirstField,
  nowStamp,
  validateRequired,
  type FieldDef,
  type FormValues,
} from "./form-fields";

export type SettingsSection = "Settings" | "Admin Side" | "Log";

export interface CrudApi {
  update: (id: string, patch: Partial<SettingsRecord> | ((row: SettingsRecord) => Partial<SettingsRecord>)) => void;
  remove: (id: string) => void;
  toast: ReturnType<typeof useToast>;
}

export interface SettingsCrudViewProps {
  section: SettingsSection;
  title: string;
  description?: string;
  headerActions?: React.ReactNode;

  /** Form card. */
  formTitle: string;
  formDescription?: string;
  formIcon?: React.ReactNode;
  fields: FieldDef[];
  formCols?: 1 | 2 | 3 | 4;
  submitLabel?: string;
  /** Extra checks on top of required fields; return field errors. */
  validate?: (values: FormValues, rows: SettingsRecord[], editingId: string | null) => Record<string, string>;
  /** Rendered under the form fields, gets the live values (e.g. a preview). */
  renderPreview?: (values: FormValues) => React.ReactNode;
  /** "stack" = form above the table, "split" = form beside the table on large screens. */
  layout?: "stack" | "split";

  /** List. */
  initialRows: SettingsRecord[];
  /** Singular noun used in toasts and dialogs, e.g. "expiry". */
  entity: string;
  /** Row label in toasts/dialogs. */
  rowLabel?: (row: SettingsRecord) => string;
  tableTitle?: string;
  tableDescription?: string;
  /** Which form fields become columns (default: all except textareas). */
  tableFields?: string[];
  /** Custom cell renderers by field name. */
  cells?: Record<string, (row: SettingsRecord) => React.ReactNode>;
  /** Extra columns placed after the field columns. */
  extraColumns?: Column<SettingsRecord>[];
  /** IP / Added By / Date-Time columns. */
  showMeta?: boolean;
  /** Toggle column bound to `row.active`. */
  statusToggle?: { header: string; on: string; off: string; tone?: "primary" | "status" };
  /** More row actions in an overflow menu. */
  extraActions?: (row: SettingsRecord, api: CrudApi) => MenuItem[];
  children?: React.ReactNode;
}

/**
 * Shared "form + list" screen for Settings / Admin Side entries.
 * Add, edit (fills the form), delete (confirm) and status toggle all run on local state.
 */
export function SettingsCrudView({
  section,
  title,
  description,
  headerActions,
  formTitle,
  formDescription,
  formIcon,
  fields,
  formCols = 3,
  submitLabel = "Save",
  validate,
  renderPreview,
  layout = "stack",
  initialRows,
  entity,
  rowLabel,
  tableTitle,
  tableDescription,
  tableFields,
  cells = {},
  extraColumns = [],
  showMeta = true,
  statusToggle,
  extraActions,
  children,
}: SettingsCrudViewProps) {
  const toast = useToast();
  const formRef = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(initialRows);
  const [values, setValues] = useState<FormValues>(() => emptyValues(fields));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<SettingsRecord | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);

  const labelOf = (row: SettingsRecord) => rowLabel?.(row) ?? displayValue(fields[0], row.values[fields[0]?.name], row.values);

  const api: CrudApi = {
    update: (id, patch) =>
      setRows((list) => list.map((r) => (r.id === id ? { ...r, ...(typeof patch === "function" ? patch(r) : patch) } : r))),
    remove: (id) => setRows((list) => list.filter((r) => r.id !== id)),
    toast,
  };

  const reset = () => {
    setValues(emptyValues(fields));
    setErrors({});
    setEditingId(null);
    focusFirstField(formRef.current, fields);
  };

  const onChange = (name: string, value: FormValues[string]) => {
    setValues((v) => applyChange(fields, v, name, value));
    if (errors[name]) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== name)));
  };

  // Simulated loading, scoped: Save button while saving, table skeleton on first load.
  const saving = useSimulatedAction(450);
  const initialLoad = useInitialLoad(600);

  const submit = () => {
    const found = { ...validateRequired(fields, values), ...(validate?.(values, rows, editingId) ?? {}) };
    if (Object.keys(found).length) {
      setErrors(found);
      toast({ title: "Please fix the highlighted fields", description: Object.values(found)[0], tone: "error" });
      return;
    }
    // Hidden fields are saved empty so stale values don't linger.
    const clean: FormValues = Object.fromEntries(
      fields.map((f) => [f.name, f.showIf && !f.showIf(values) ? "" : values[f.name]]),
    );
    saving.run(() => commit(clean));
  };

  const commit = (clean: FormValues) => {
    if (editingId) {
      api.update(editingId, (r) => ({ values: { ...r.values, ...clean } }));
      setFlashId(editingId);
      toast({ title: `${capitalize(entity)} updated`, description: displayValue(fields[0], clean[fields[0].name], clean) });
    } else {
      const id = `new-${Date.now()}`;
      const row: SettingsRecord = {
        id,
        values: clean,
        ipAddress: IP_ADDRESSES[0],
        addedBy: "Admin",
        createdAt: nowStamp(),
        active: true,
      };
      setRows((list) => [row, ...list]);
      setFlashId(id);
      toast({ title: `${capitalize(entity)} added`, description: displayValue(fields[0], clean[fields[0].name], clean) });
    }
    reset();
  };

  const startEdit = (row: SettingsRecord) => {
    setEditingId(row.id);
    setErrors({});
    setValues({ ...emptyValues(fields), ...pick(row.values, fields) });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => focusFirstField(formRef.current, fields), 250);
  };

  const fieldColumns: Column<SettingsRecord>[] = (tableFields ?? fields.filter((f) => f.type !== "textarea").map((f) => f.name))
    .map((name) => fields.find((f) => f.name === name))
    .filter((f): f is FieldDef => !!f)
    .map((f) => ({
      key: f.name,
      header: f.label,
      sortable: f.type !== "multiselect" && f.type !== "checkboxes",
      align: f.type === "number" ? ("right" as const) : undefined,
      className: f.type === "number" ? "tabular-nums" : undefined,
      accessor: (r: SettingsRecord) =>
        f.type === "number" ? Number(r.values[f.name] || 0) : f.type === "date" ? String(r.values[f.name] ?? "") : displayValue(f, r.values[f.name], r.values),
      cell: cells[f.name] ?? ((r: SettingsRecord) => displayValue(f, r.values[f.name], r.values) || <span className="text-faint">—</span>),
    }));

  const columns: Column<SettingsRecord>[] = [
    ...fieldColumns,
    ...extraColumns,
    ...(statusToggle
      ? [
          {
            key: "active",
            header: statusToggle.header,
            accessor: (r: SettingsRecord) => (r.active ? statusToggle.on : statusToggle.off),
            cell: (r: SettingsRecord) => (
              <div className="flex items-center gap-2">
                <Switch
                  size="sm"
                  tone={statusToggle.tone ?? "status"}
                  checked={r.active}
                  onCheckedChange={(v) => {
                    api.update(r.id, { active: v });
                    toast({ title: `${labelOf(r)}: ${v ? statusToggle.on : statusToggle.off}`, tone: "info" });
                  }}
                />
                <StatusBadge status={r.active ? statusToggle.on : statusToggle.off} />
              </div>
            ),
          },
        ]
      : []),
    ...(showMeta
      ? [
          { key: "ipAddress", header: "IP Address", className: "tabular-nums text-muted" },
          { key: "addedBy", header: "Added By", sortable: true },
          { key: "createdAt", header: "Date / Time", className: "whitespace-nowrap text-muted" },
        ]
      : []),
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Tooltip content={`Edit ${entity}`}>
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${labelOf(r)}`} onClick={() => startEdit(r)}>
              <Pencil />
            </Button>
          </Tooltip>
          <Tooltip content={`Delete ${entity}`}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${labelOf(r)}`}
              className="hover:bg-danger-soft hover:text-danger"
              onClick={() => setToDelete(r)}
            >
              <Trash2 />
            </Button>
          </Tooltip>
          {extraActions && <DropdownMenu items={extraActions(r, api)} />}
        </div>
      ),
    },
  ];

  const editing = editingId ? rows.find((r) => r.id === editingId) : null;

  const form = (
    <div ref={formRef} className="scroll-mt-24">
      <Card className={cn("transition-shadow", editing && "ring-2 ring-primary/40")}>
        <CardHeader
          title={editing ? `Edit ${entity}` : formTitle}
          description={editing ? `Editing ${labelOf(editing)}. Save to apply the change.` : formDescription}
          icon={editing ? <Pencil /> : (formIcon ?? <Plus />)}
          actions={editing ? <Badge tone="warning" dot>Editing</Badge> : undefined}
        />
        <CardBody>
          <form
            onKeyDown={enterToNextField}
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            id={`form-${entity.replace(/\s+/g, "-")}`}
          >
            <FieldsGrid fields={fields} values={values} onChange={onChange} errors={errors} cols={formCols} />
          </form>
          {renderPreview && <div className="mt-5">{renderPreview(values)}</div>}
        </CardBody>
        <CardFooter>
          {editing ? (
            <Button variant="outline" onClick={reset}>
              <X />
              Cancel
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                reset();
                toast({ title: "Form cleared", tone: "info" });
              }}
            >
              <RotateCcw />
              Clear
            </Button>
          )}
          <Button type="submit" form={`form-${entity.replace(/\s+/g, "-")}`} loading={saving.pending}>
            {!saving.pending && (editing ? <Save /> : <Plus />)}
            {editing ? "Update" : submitLabel}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );

  const table = (
    <DataTable
      title={tableTitle ?? `${capitalize(entity)} list`}
      description={tableDescription ?? `${rows.length} ${rows.length === 1 ? "entry" : "entries"}`}
      columns={columns}
      data={rows}
      rowKey={(r) => r.id}
      rowClassName={(r) => cn(r.id === flashId && "animate-rise-in bg-primary-soft/40", r.id === editingId && "bg-warning-soft/40")}
      emptyTitle={`No ${entity} entries yet`}
      emptyDescription="Use the form above to add the first one."
      loading={initialLoad ? "skeleton" : saving.pending}
    />
  );

  return (
    <>
      <PageHeader title={title} description={description} breadcrumbs={[{ label: section }, { label: title }]} actions={headerActions} />

      {layout === "split" ? (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          <div className="xl:sticky xl:top-20 xl:col-span-4">{form}</div>
          <div className="min-w-0 xl:col-span-8">{table}</div>
        </div>
      ) : (
        <div className="space-y-6">
          {form}
          {table}
        </div>
      )}

      {children}

      {toDelete && (
        <ConfirmDialog
          open
          onClose={() => setToDelete(null)}
          title={`Delete ${entity}?`}
          confirmLabel="Delete"
          description={
            <>
              This will remove <span className="font-medium text-fg">{labelOf(toDelete)}</span> from the list.
            </>
          }
          onConfirm={() => {
            api.remove(toDelete.id);
            if (editingId === toDelete.id) reset();
            toast({ title: `${capitalize(entity)} deleted`, description: labelOf(toDelete) });
          }}
        />
      )}
    </>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function pick(values: FormValues, fields: FieldDef[]): FormValues {
  return Object.fromEntries(fields.filter((f) => values[f.name] !== undefined).map((f) => [f.name, values[f.name]]));
}
