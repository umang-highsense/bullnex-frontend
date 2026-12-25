"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn, Pencil, RefreshCw, ShieldAlert, ShieldCheck, WifiOff } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Field,
  FilterBar,
  Input,
  Modal,
  PageHeader,
  Select,
  Tooltip,
  type Column,
  type SortState,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { ApiError, type Paginated } from "@/lib/api/client";
import { listRoles, renameRole, syncRoles, type ApiRole, type RoleListParams } from "@/lib/api/roles";

type Status = "loading" | "ready" | "error";

// Role id 1 = Super Admin: always full access, never edited.
const SUPER_ADMIN_ROLE_ID = 1;

const DEFAULT_PARAMS: RoleListParams = { page_no: 1, limit: 10, search: "", is_active: "", has_users: "", sort_by: "level", sort_dir: "asc" };
const STATUS_OPTIONS = [
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];
const USERS_OPTIONS = [
  { value: "true", label: "Has users" },
  { value: "false", label: "No users" },
];
const EMPTY_PAGE: Paginated<ApiRole> = { count: 0, page_no: 1, limit: 10, rows: [] };

/** Fixed roles from the backend. Search, filters, sort and pagination all run in the API. */
export function RoleView() {
  const toast = useToast();
  const router = useRouter();
  const [params, setParams] = useState<RoleListParams>(DEFAULT_PARAMS);
  const [result, setResult] = useState<Paginated<ApiRole>>(EMPTY_PAGE);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<ApiError | null>(null);
  const [fetching, setFetching] = useState(false);
  const [applying, setApplying] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Advanced filters: edited here, sent to the API on "Apply".
  const [draftStatus, setDraftStatus] = useState("");
  const [draftUsers, setDraftUsers] = useState("");

  const [editing, setEditing] = useState<ApiRole | null>(null);
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverNameError, setServerNameError] = useState("");

  // Any change to search / filters / sort / page / limit loads that page from the API.
  useEffect(() => {
    const controller = new AbortController();
    listRoles(params, controller.signal)
      .then(({ data }) => {
        setResult(data);
        setError(null);
        setStatus("ready");
        // The API may correct page_no / limit (past the last page, over the max): follow it.
        if (data.page_no !== params.page_no || data.limit !== params.limit) setParams((p) => ({ ...p, page_no: data.page_no, limit: data.limit }));
      })
      .catch((err) => {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof ApiError ? err : new ApiError(0, "Something went wrong. Please try again."));
        setStatus("error");
      })
      .finally(() => {
        if (!controller.signal.aborted) setFetching(false);
      });
    return () => controller.abort();
  }, [params, reloadKey]);

  const update = (patch: Partial<RoleListParams>, fromFilters = false) => {
    setFetching(true);
    setApplying(fromFilters);
    setParams((p) => ({ ...p, ...patch }));
  };

  const retry = () => {
    setStatus("loading");
    setReloadKey((k) => k + 1);
  };

  const applyFilters = () => update({ is_active: draftStatus as RoleListParams["is_active"], has_users: draftUsers as RoleListParams["has_users"], page_no: 1 }, true);
  const resetFilters = () => {
    setDraftStatus("");
    setDraftUsers("");
    update({ is_active: "", has_users: "", page_no: 1 }, true);
  };

  const sort: SortState = params.sort_by === "level" && params.sort_dir === "asc" ? null : { key: params.sort_by ?? "level", dir: params.sort_dir ?? "asc" };
  const onSort = (s: SortState) => update({ sort_by: (s?.key as RoleListParams["sort_by"]) ?? "level", sort_dir: s?.dir ?? "asc", page_no: 1 });

  const trimmed = name.trim();
  const nameError = !trimmed
    ? "Role name is required"
    : trimmed.length < 2
      ? "Role name must be at least 2 characters"
      : result.rows.some((r) => r.id !== editing?.id && r.name.toLowerCase() === trimmed.toLowerCase())
        ? "A role with this name already exists"
        : serverNameError || undefined;

  const openEdit = (r: ApiRole) => {
    setEditing(r);
    setName(r.name);
    setSubmitted(false);
    setServerNameError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!editing || nameError || saving) return;
    const target = editing;
    setSaving(true);
    try {
      const { data } = await renameRole(target.id, trimmed);
      setResult((res) => ({ ...res, rows: res.rows.map((r) => (r.id === data.id ? { ...r, name: data.name } : r)) }));
      toast({ title: "Role renamed", description: `${target.name} → ${data.name}` });
      setEditing(null);
    } catch (err) {
      if (err instanceof ApiError && err.field === "name") setServerNameError(err.message);
      else toast({ title: "Couldn't rename the role", description: err instanceof ApiError ? err.message : "Please try again.", tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const sync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const { data, message } = await syncRoles();
      toast({ title: "Roles synced", description: data.created.length ? `${message}: ${data.created.join(", ")}` : message, tone: "info" });
      if (data.created.length) {
        setFetching(true);
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      toast({ title: "Couldn't sync roles", description: err instanceof ApiError ? err.message : "Please try again.", tone: "error" });
    } finally {
      setSyncing(false);
    }
  };

  const columns: Column<ApiRole>[] = [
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
            <p className="font-mono text-xs text-muted">{r.slug}</p>
          </div>
        </div>
      ),
    },
    { key: "level", header: "Level", align: "right", sortable: true, cell: (r) => <Badge tone="neutral">{r.level}</Badge> },
    { key: "users", header: "Users", align: "right", cell: (r) => <span className="tabular-nums">{r.users}</span> },
    {
      key: "permissions",
      header: "Permissions",
      align: "right",
      cell: (r) => (r.id === SUPER_ADMIN_ROLE_ID ? <span className="font-medium text-success">All</span> : <span className="tabular-nums">{r.permissions}</span>),
    },
    {
      key: "is_active",
      header: "Status",
      cell: (r) => (
        <Badge tone={r.is_active ? "success" : "neutral"} dot>
          {r.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) =>
        r.id === SUPER_ADMIN_ROLE_ID ? (
          <Tooltip content="Super Admin always has full access">
            <Badge tone="success" dot>
              Full access
            </Badge>
          </Tooltip>
        ) : (
          <div className="flex items-center justify-end gap-1">
            <Tooltip content="Edit role name">
              <Button variant="ghost" size="icon-sm" aria-label={`Edit ${r.name}`} onClick={() => openEdit(r)}>
                <Pencil />
              </Button>
            </Tooltip>
            <Tooltip content="Role permissions">
              <Button variant="ghost" size="icon-sm" aria-label={`Permissions of ${r.name}`} onClick={() => router.push(`/assign-permission/${r.id}`)}>
                <KeyRound />
              </Button>
            </Tooltip>
          </div>
        ),
    },
  ];

  const errorState = error && (
    <Card>
      {error.status === 401 ? (
        <EmptyState
          icon={<LogIn />}
          title="Please sign in"
          description="Your session has ended. Sign in again to see the roles."
          action={<Button onClick={() => router.push("/sign-in")}>Sign in</Button>}
        />
      ) : error.status === 403 ? (
        <EmptyState icon={<ShieldAlert />} title="Access Denied" description="Only Super Admin can manage roles." />
      ) : (
        <EmptyState
          icon={<WifiOff />}
          title="Couldn't load roles"
          description={error.message}
          action={
            <Button variant="outline" onClick={retry}>
              <RefreshCw />
              Try again
            </Button>
          }
        />
      )}
    </Card>
  );

  const filtered = !!(params.search || params.is_active || params.has_users);

  return (
    <>
      <PageHeader
        title="Roles"
        description="The roles are fixed. You can rename a role and set its default permissions."
        breadcrumbs={[{ label: "Roles & Permissions" }, { label: "Roles" }]}
        actions={
          status === "ready" && (
            <Tooltip content="Create any missing role; existing roles are not changed">
              <Button variant="outline" onClick={sync} loading={syncing}>
                {!syncing && <RefreshCw />}
                Sync roles
              </Button>
            </Tooltip>
          )
        }
      />

      {status === "error" ? (
        errorState
      ) : (
        <div className="space-y-6">
          <FilterBar cols={3} searchLabel="Apply" onSearch={applyFilters} onReset={resetFilters} searching={fetching && applying}>
            <Field label="Status">
              <Select options={STATUS_OPTIONS} placeholder="All statuses" value={draftStatus} onChange={setDraftStatus} clearable />
            </Field>
            <Field label="Users">
              <Select options={USERS_OPTIONS} placeholder="Any" value={draftUsers} onChange={setDraftUsers} clearable />
            </Field>
          </FilterBar>

          <DataTable
            columns={columns}
            data={result.rows}
            rowKey={(r) => String(r.id)}
            searchPlaceholder="Search role name or slug..."
            loading={status === "loading" ? "skeleton" : fetching}
            emptyTitle={filtered ? "No matching roles" : "No roles"}
            emptyDescription={filtered ? "Change the search or filters." : "Press Sync roles to create them."}
            server={{
              total: result.count,
              page: result.page_no,
              limit: result.limit,
              search: params.search ?? "",
              sort,
              filtersKey: `${params.is_active}-${params.has_users}`,
              onSearch: (search) => update({ search, page_no: 1 }),
              onPage: (page_no) => update({ page_no }),
              onLimit: (limit) => update({ limit, page_no: 1 }),
              onSort,
            }}
          />
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => !saving && setEditing(null)}
        title="Edit Role"
        description="Only the name can be changed."
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="role-form" loading={saving}>
              Save
            </Button>
          </>
        }
      >
        {editing && (
          <form id="role-form" onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Role name" required error={submitted ? nameError : undefined}>
              <Input
                data-autofocus
                value={name}
                maxLength={50}
                onChange={(e) => {
                  setName(e.target.value);
                  setServerNameError("");
                }}
                invalid={submitted && !!nameError}
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Slug">
                <Input value={editing.slug} disabled readOnly />
              </Field>
              <Field label="Level">
                <Input value={String(editing.level)} disabled readOnly />
              </Field>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
