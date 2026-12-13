"use client";

import { useState } from "react";
import { Pencil, Save, Trash2 } from "lucide-react";
import { Badge, Button, ConfirmDialog, Modal, Tooltip, enterToNextField, type Column } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import {
  MARKET_OPTIONS,
  clientSelectOptions,
  lotQtyRecords,
  masterSelectOptions,
  type SettingsRecord,
} from "@/lib/mock/settings";
import { formatAmount } from "@/lib/utils";
import { lotQtyFields, lotQtyValidate } from "./admin-side-screens";
import { FieldsGrid, applyChange, displayValue, nowStamp, validateRequired, type FieldDef, type FormValues } from "./form-fields";
import { SettingsListView } from "./settings-list-view";

const s = (v: FormValues[string] | undefined) => (Array.isArray(v) ? v.join(",") : (v ?? ""));

const filters: FieldDef[] = [
  { name: "market", label: "Market", type: "select", options: MARKET_OPTIONS, placeholder: "All markets" },
  { name: "master", label: "Master", type: "select", options: masterSelectOptions, placeholder: "All masters" },
  { name: "client", label: "Client", type: "select", options: clientSelectOptions, placeholder: "All clients" },
  { name: "script", label: "Script", type: "text", placeholder: "Search script" },
];

const match = (r: SettingsRecord, f: FormValues) =>
  (!f.market || r.values.market === f.market) &&
  (!f.master || r.values.master === f.master) &&
  (!f.client || r.values.client === f.client) &&
  (!f.script || s(r.values.script).toLowerCase().includes(s(f.script).toLowerCase()));

const fieldOf = (name: string) => lotQtyFields.find((f) => f.name === name);

export function LotQtyDataView() {
  const toast = useToast();
  const [rows, setRows] = useState<SettingsRecord[]>(() => lotQtyRecords.map((r) => ({ ...r, values: { ...r.values, updatedAt: r.createdAt } })));
  const [editing, setEditing] = useState<SettingsRecord | null>(null);
  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toDelete, setToDelete] = useState<SettingsRecord | null>(null);

  const openEdit = (r: SettingsRecord) => {
    setEditing(r);
    setValues({ ...r.values });
    setErrors({});
  };

  const saveEdit = () => {
    if (!editing) return;
    const found = { ...validateRequired(lotQtyFields, values), ...lotQtyValidate(values) };
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setRows((list) => list.map((r) => (r.id === editing.id ? { ...r, values: { ...values, updatedAt: nowStamp() } } : r)));
    toast({ title: "Limit updated", description: `${s(values.script)} · ${s(values.master)}` });
    setEditing(null);
  };

  const columns: Column<SettingsRecord>[] = [
    ...["master", "client", "market", "script", "type"].map((name) => ({
      key: name,
      header: fieldOf(name)?.label ?? name,
      sortable: true,
      accessor: (r: SettingsRecord) => s(r.values[name]),
      cell: (r: SettingsRecord) => {
        if (name === "market") return <Badge tone="primary">{s(r.values.market)}</Badge>;
        if (name === "type") return <Badge tone="info">{s(r.values.type)}</Badge>;
        if (name === "script") return <span className="font-medium text-fg">{s(r.values.script)}</span>;
        if (name === "client" && !r.values.client) return <Badge>All clients</Badge>;
        return displayValue(fieldOf(name), r.values[name], r.values);
      },
    })),
    ...(["maxOrder", "positionLimit"] as const).map((name) => ({
      key: name,
      header: fieldOf(name)?.label ?? name,
      align: "right" as const,
      sortable: true,
      className: "tabular-nums",
      accessor: (r: SettingsRecord) => Number(r.values[name] || 0),
      cell: (r: SettingsRecord) => formatAmount(Number(r.values[name] || 0)),
    })),
    { key: "updatedAt", header: "Updated", className: "whitespace-nowrap text-muted", accessor: (r) => s(r.values.updatedAt) },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Tooltip content="Edit limit">
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${s(r.values.script)}`} onClick={() => openEdit(r)}>
              <Pencil />
            </Button>
          </Tooltip>
          <Tooltip content="Delete limit">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${s(r.values.script)}`}
              className="hover:bg-danger-soft hover:text-danger"
              onClick={() => setToDelete(r)}
            >
              <Trash2 />
            </Button>
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <SettingsListView
      section="Admin Side"
      title="Set Master Wise Lot Qty Data"
      description="All master-wise lot, quantity and value limits. Filter, edit or export them."
      filters={filters}
      filterCols={4}
      match={match}
      rows={rows}
      columns={columns}
      rowKey={(r) => r.id}
      tableTitle="Lot / qty limits"
      exportName="master-wise-lot-qty"
      exportRow={(r) => ({
        Master: s(r.values.master),
        Client: s(r.values.client) || "All",
        Market: s(r.values.market),
        Script: s(r.values.script),
        Type: s(r.values.type),
        "Max Order": s(r.values.maxOrder),
        "Position Limit": s(r.values.positionLimit),
        Updated: s(r.values.updatedAt),
      })}
    >
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        size="lg"
        title="Edit lot / qty limit"
        description={editing ? `${s(editing.values.script)} · ${s(editing.values.master)}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={saveEdit}>
              <Save />
              Save changes
            </Button>
          </>
        }
      >
        <div onKeyDown={enterToNextField}>
          <FieldsGrid
            fields={lotQtyFields}
            values={values}
            errors={errors}
            cols={2}
            onChange={(name, v) => {
              setValues((cur) => applyChange(lotQtyFields, cur, name, v));
              setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== name)));
            }}
          />
        </div>
      </Modal>

      {toDelete && (
        <ConfirmDialog
          open
          onClose={() => setToDelete(null)}
          title="Delete limit?"
          confirmLabel="Delete"
          description={
            <>
              The limit for <span className="font-medium text-fg">{s(toDelete.values.script)}</span> ({s(toDelete.values.master)}) will be removed.
            </>
          }
          onConfirm={() => {
            setRows((list) => list.filter((r) => r.id !== toDelete.id));
            toast({ title: "Limit deleted", description: s(toDelete.values.script) });
          }}
        />
      )}
    </SettingsListView>
  );
}
