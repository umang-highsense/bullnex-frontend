"use client";

import { useRef, useState } from "react";
import { ListPlus, Plus, SlidersHorizontal } from "lucide-react";
import { Badge, Button, Drawer, Field, Select } from "@/components/ui";
import { cn } from "@/lib/utils";
import { NumInput, RemoveRowButton } from "./form-bits";

type Opt = { value: string; label: string };
type BaseRow = { id: string; script: string };

/** One script-wise parameter (a column of the row). */
export interface ScriptField<R> {
  key: Exclude<keyof R, "id" | "script"> & string;
  label: string;
  /** Number input (default) or a select with `options`. */
  options?: Opt[];
  suffix?: string;
  /** Shown inside the input on the left (e.g. a currency sign). */
  prefix?: React.ReactNode;
}

export interface ScriptSettingsProps<R extends BaseRow> {
  /** Drawer title, e.g. "NSE · Brokerage scripts". */
  title: string;
  description?: string;
  /** Text on the card row, e.g. "Script-wise brokerage". */
  label: string;
  scripts: Opt[];
  fields: ScriptField<R>[];
  rows: R[];
  onChange: (rows: R[]) => void;
  /** Builds a full row from the add form's values. */
  makeRow: (values: Record<string, string>) => R;
  /** Default values of the add form (per field key). */
  defaults?: Record<string, string>;
  /** Extra check before adding; return the error text. */
  validate?: (values: Record<string, string>) => string | undefined;
}

const ROW_COLS: Record<number, string> = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" };
const get = (r: object, k: string) => (r as Record<string, string>)[k] ?? "";
const scriptLabel = (opts: Opt[], v: string) => opts.find((o) => o.value === v)?.label ?? v;

/** Card row with a "Script Settings" button; the drawer holds the add form and the added scripts. */
export function ScriptSettings<R extends BaseRow>({ title, description, label, scripts, fields, rows, onChange, makeRow, defaults = {}, validate }: ScriptSettingsProps<R>) {
  const [open, setOpen] = useState(false);
  const names = rows.map((r) => scriptLabel(scripts, r.script));
  const summary = names.length ? `${names.slice(0, 3).join(", ")}${names.length > 3 ? ` +${names.length - 3}` : ""}` : "No scripts added yet";

  return (
    <>
      <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-line-strong/70 px-3 py-2.5 transition-colors hover:border-primary/40">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium text-fg">
            {label}
            {rows.length > 0 && <Badge tone="primary">{rows.length}</Badge>}
          </p>
          <p className="truncate text-xs text-muted">{summary}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className="shrink-0">
          <SlidersHorizontal />
          Script Settings
        </Button>
      </div>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
        footer={<Button onClick={() => setOpen(false)}>Done</Button>}
      >
        <ScriptSettingsBody scripts={scripts} fields={fields} rows={rows} onChange={onChange} makeRow={makeRow} defaults={defaults} validate={validate} />
      </Drawer>
    </>
  );
}

/** The add form + added-scripts list on its own, for panels that hold more than script rows. */
export function ScriptSettingsBody<R extends BaseRow>({
  scripts,
  fields,
  rows,
  onChange,
  makeRow,
  defaults,
  validate,
}: Pick<ScriptSettingsProps<R>, "scripts" | "fields" | "rows" | "onChange" | "makeRow" | "validate"> & { defaults: Record<string, string> }) {
  const blank = () => ({ script: "", ...defaults });
  const [draft, setDraft] = useState<Record<string, string>>(blank);
  const [error, setError] = useState<string>();
  const [fresh, setFresh] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);

  const used = new Set(rows.map((r) => r.script));
  const free = scripts.filter((s) => !used.has(s.value));
  const cols = fields.length + 1 > 4 ? "sm:grid-cols-3" : "sm:grid-cols-2";

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.script) return setError("Select a script");
    const msg = validate?.(draft);
    if (msg) return setError(msg);
    const row = makeRow(draft);
    onChange([row, ...rows]);
    setFresh(row.id);
    setDraft(blank());
    setError(undefined);
    formRef.current?.querySelector<HTMLElement>("button, input")?.focus();
  };

  const patch = (id: string, key: string, v: string) => onChange(rows.map((r) => (r.id === id ? ({ ...r, [key]: v } as R) : r)));

  const input = (f: ScriptField<R>, value: string, set: (v: string) => void, compact = false) =>
    f.options ? (
      <Select size="sm" options={f.options} value={value} onChange={(v) => set(v || f.options![0].value)} aria-label={compact ? f.label : undefined} />
    ) : (
      <NumInput size="sm" min={0} value={value} leftIcon={f.prefix} rightSlot={f.suffix} placeholder={compact ? "—" : "0"} onChange={(e) => set(e.target.value)} aria-label={compact ? f.label : undefined} />
    );

  return (
    <div className="space-y-6">
      {/* Add form */}
      <form ref={formRef} onSubmit={add} className="rounded-xl border border-line bg-subtle/40 p-4">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-fg">
          <ListPlus className="size-4 text-primary" />
          Add script
        </p>
        <div className={cn("grid grid-cols-2 gap-3", cols)}>
          <Field label="Script" required className="col-span-2 sm:col-span-full" error={error}>
            <Select
              size="sm"
              options={free}
              value={draft.script}
              onChange={(v) => {
                setDraft((d) => ({ ...d, script: v }));
                setError(undefined);
              }}
              placeholder={free.length ? "Select script" : "All scripts added"}
              disabled={!free.length}
              invalid={!!error}
            />
          </Field>
          {fields.map((f) => (
            <Field key={f.key} label={f.label}>
              {input(f, draft[f.key] ?? "", (v) => setDraft((d) => ({ ...d, [f.key]: v })))}
            </Field>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <Button type="submit" size="sm" disabled={!free.length}>
            <Plus />
            Add Script
          </Button>
        </div>
      </form>

      {/* Added scripts */}
      <div>
        <p className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
          Added scripts
          <span className="rounded-full bg-subtle px-1.5 py-px text-[10px] text-muted">{rows.length}</span>
        </p>
        {rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center">
            <p className="text-sm font-medium text-fg">No scripts yet</p>
            <p className="mt-1 text-xs text-muted">Add a script above to give it its own values.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {rows.map((r) => (
              <li
                key={r.id}
                className={cn(
                  "rounded-xl border border-line p-3 transition-colors hover:border-line-strong",
                  r.id === fresh && "animate-rise-in border-primary/40 bg-primary-soft/30",
                )}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Badge tone="primary">{scriptLabel(scripts, r.script)}</Badge>
                  <RemoveRowButton label={`Remove ${scriptLabel(scripts, r.script)}`} onClick={() => onChange(rows.filter((x) => x.id !== r.id))} />
                </div>
                <div className={cn("grid grid-cols-2 gap-2", ROW_COLS[Math.min(fields.length, 3)])}>
                  {fields.map((f) => (
                    <label key={f.key} className="min-w-0 space-y-1">
                      <span className="block truncate text-[11px] font-medium text-muted">{f.label}</span>
                      {input(f, get(r, f.key), (v) => patch(r.id, f.key, v), true)}
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
