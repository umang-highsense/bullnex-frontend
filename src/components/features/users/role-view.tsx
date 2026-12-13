"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Layers, Pencil, Plus, ShieldCheck, Trash2, UserCheck } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tooltip,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { coreRoles, getRolePermissions, roles as initialRoles, type Role } from "@/lib/mock/accounts";

interface Draft {
  id?: string;
  name: string;
  parentId: string;
}

export function RoleView() {
  const toast = useToast();
  const router = useRouter();
  const [rows, setRows] = useState<Role[]>(initialRoles);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [toDelete, setToDelete] = useState<Role | null>(null);

  // Simulated loading, scoped: Save button in the modal, table skeleton on first
  // load and dimmed rows while a role is saved or deleted.
  const initialLoad = useInitialLoad(600);
  const saving = useSimulatedAction(500);
  const deleting = useSimulatedAction(500);

  const nameOf = (id: string | null) => rows.find((r) => r.id === id)?.name ?? coreRoles.find((r) => r.id === id)?.name;

  const parentOptions = [
    ...coreRoles,
    ...rows.filter((r) => !coreRoles.some((c) => c.id === r.id)),
  ]
    .filter((r) => r.id !== draft?.id)
    .map((r) => ({ value: r.id, label: r.name }));

  const nameError = !draft
    ? undefined
    : !draft.name.trim()
      ? "Role name is required"
      : rows.some((r) => r.id !== draft.id && r.name.toLowerCase() === draft.name.trim().toLowerCase())
        ? "A role with this name already exists"
        : undefined;
  const parentError = draft && !draft.parentId ? "Parent role is required" : undefined;

  const open = (d: Draft) => {
    setDraft(d);
    setSubmitted(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!draft || nameError || parentError || saving.pending) return;
    const d = draft;
    const name = d.name.trim();
    const parentName = nameOf(d.parentId);
    saving.run(() => {
      if (d.id) {
        setRows((list) => list.map((r) => (r.id === d.id ? { ...r, name, parentId: d.parentId } : r)));
        toast({ title: "Role updated", description: name });
      } else {
        const id = `r-${Date.now().toString(36)}`;
        setRows((list) => [...list, { id, name, parentId: d.parentId, users: 0, createdAt: "12 Dec 2026" }]);
        toast({ title: "Role added", description: `${name} under ${parentName}` });
      }
      setDraft(null);
    });
  };

  const columns: Column<Role>[] = [
    {
      key: "name",
      header: "Role Name",
      sortable: true,
      cell: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary [&_svg]:size-4">
            <ShieldCheck />
          </span>
          <div>
            <p className="font-medium text-fg">{r.name}</p>
            <p className="text-xs text-muted">Created {r.createdAt}</p>
          </div>
        </div>
      ),
    },
    {
      key: "parent",
      header: "Parent Role",
      accessor: (r) => nameOf(r.parentId) ?? "None",
      sortable: true,
      cell: (r) => (r.parentId ? <Badge tone="neutral">{nameOf(r.parentId)}</Badge> : <span className="text-faint">None</span>),
    },
    { key: "users", header: "Users", align: "right", sortable: true, accessor: (r) => r.users },
    {
      key: "perms",
      header: "Permissions",
      align: "right",
      accessor: (r) => getRolePermissions(r.id).length,
      cell: (r) => <span className="tabular-nums">{getRolePermissions(r.id).length}</span>,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Tooltip content="Edit role">
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${r.name}`} onClick={() => open({ id: r.id, name: r.name, parentId: r.parentId ?? "" })}>
              <Pencil />
            </Button>
          </Tooltip>
          <Tooltip content="Assign permissions">
            <Button variant="ghost" size="icon-sm" aria-label={`Assign permissions to ${r.name}`} onClick={() => router.push(`/assign-permission/${r.id}`)}>
              <KeyRound />
            </Button>
          </Tooltip>
          <Tooltip content={r.users > 0 ? `In use by ${r.users} user${r.users > 1 ? "s" : ""}` : "Delete role"}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${r.name}`}
              aria-disabled={r.users > 0}
              className={r.users > 0 ? "cursor-not-allowed opacity-40" : "hover:bg-danger-soft hover:text-danger"}
              onClick={() =>
                r.users > 0
                  ? toast({ title: "Role in use", description: `Move ${r.users} user(s) to another role first`, tone: "error" })
                  : setToDelete(r)
              }
            >
              <Trash2 />
            </Button>
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Roles"
        description="Define roles, their hierarchy and what each one can access."
        breadcrumbs={[{ label: "User" }, { label: "Roles" }]}
        actions={
          <Button onClick={() => open({ name: "", parentId: "" })}>
            <Plus />
            Add Role
          </Button>
        }
      />

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Roles" value={rows.length} icon={<Layers />} loading={initialLoad} />
          <StatCard label="Users assigned" value={rows.reduce((s, r) => s + r.users, 0)} icon={<UserCheck />} tone="success" loading={initialLoad} />
          <StatCard label="Unused roles" value={rows.filter((r) => r.users === 0).length} icon={<ShieldCheck />} tone="warning" hint="can be deleted" loading={initialLoad} />
        </div>

        <DataTable
          columns={columns}
          data={rows}
          rowKey={(r) => r.id}
          searchPlaceholder="Search roles..."
          loading={initialLoad ? "skeleton" : saving.pending || deleting.pending}
        />
      </div>

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit Role" : "Add New Role"}
        description="Roles inherit their place in the hierarchy from the parent role."
        footer={
          <>
            <Button variant="outline" onClick={() => setDraft(null)} disabled={saving.pending}>
              Cancel
            </Button>
            <Button type="submit" form="role-form" loading={saving.pending}>
              {draft?.id ? "Save" : "Add Role"}
            </Button>
          </>
        }
      >
        {draft && (
          <form id="role-form" onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Role name" required error={submitted ? nameError : undefined}>
              <Input
                data-autofocus
                placeholder="e.g. Risk Manager"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                invalid={submitted && !!nameError}
              />
            </Field>
            <Field label="Parent role" required error={submitted ? parentError : undefined}>
              <Select
                options={parentOptions}
                value={draft.parentId}
                onChange={(v) => setDraft({ ...draft, parentId: v })}
                placeholder="Select parent role"
                invalid={submitted && !!parentError}
              />
            </Field>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Confirm deletion"
        description={
          <>
            Are you sure you want to delete the role <span className="font-medium text-fg">{toDelete?.name}</span>?
          </>
        }
        confirmLabel="Delete"
        onConfirm={() => {
          if (!toDelete) return;
          const target = toDelete;
          deleting.run(() => {
            setRows((list) => list.filter((r) => r.id !== target.id));
            toast({ title: "Role deleted", description: target.name });
          });
        }}
      />
    </>
  );
}
