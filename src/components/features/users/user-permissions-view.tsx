"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn, RefreshCw, ShieldAlert, WifiOff } from "lucide-react";
import {
  Badge,
  ButtonLink,
  Button,
  Card,
  DataTable,
  EmptyState,
  Field,
  FilterBar,
  PageHeader,
  Select,
  Tooltip,
  type Column,
  type SortState,
} from "@/components/ui";
import { ApiError, type Paginated } from "@/lib/api/client";
import { listUserPermissions, type UserPermissionListParams, type UserPermissionListRow } from "@/lib/api/permissions";
import { listRoles } from "@/lib/api/roles";
import { Avatar } from "./account-list-view";

type Status = "loading" | "ready" | "error";

// Role id 1 = Super Admin: always full access, never edited.
const SUPER_ADMIN_ROLE_ID = 1;

const DEFAULT_PARAMS: UserPermissionListParams = { page_no: 1, limit: 10, search: "", role_id: "", is_active: "", sort_by: "account_code", sort_dir: "asc" };
const STATUS_OPTIONS = [
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];
const EMPTY_PAGE: Paginated<UserPermissionListRow> = { count: 0, page_no: 1, limit: 10, rows: [] };

/** All users with how many screens each can access. Search, filters, sort and pagination run in the API. */
export function UserPermissionsView() {
  const router = useRouter();
  const [params, setParams] = useState<UserPermissionListParams>(DEFAULT_PARAMS);
  const [result, setResult] = useState<Paginated<UserPermissionListRow>>(EMPTY_PAGE);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<ApiError | null>(null);
  const [fetching, setFetching] = useState(false);
  const [applying, setApplying] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Advanced filters: edited here, sent to the API on "Apply".
  const [draftRole, setDraftRole] = useState("");
  const [draftStatus, setDraftStatus] = useState("");
  const [roleOptions, setRoleOptions] = useState<{ value: string; label: string }[]>([]);
  const [rolesState, setRolesState] = useState<"idle" | "loading" | "loaded">("idle");

  // Role names for the Role filter: loaded only when that dropdown is first opened.
  const loadRoleOptions = () => {
    if (rolesState !== "idle") return;
    setRolesState("loading");
    listRoles({ page_no: 1, limit: 100 })
      .then(({ data }) => {
        setRoleOptions(data.rows.map((r) => ({ value: String(r.id), label: r.name })));
        setRolesState("loaded");
      })
      .catch(() => setRolesState("idle"));
  };

  // Any change to search / filters / sort / page / limit loads that page from the API.
  useEffect(() => {
    const controller = new AbortController();
    listUserPermissions(params, controller.signal)
      .then(({ data }) => {
        setResult(data);
        setError(null);
        setStatus("ready");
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

  const update = (patch: Partial<UserPermissionListParams>, fromFilters = false) => {
    setFetching(true);
    setApplying(fromFilters);
    setParams((p) => ({ ...p, ...patch }));
  };

  const retry = () => {
    setStatus("loading");
    setReloadKey((k) => k + 1);
  };

  const applyFilters = () => update({ role_id: draftRole ? Number(draftRole) : "", is_active: draftStatus as UserPermissionListParams["is_active"], page_no: 1 }, true);
  const resetFilters = () => {
    setDraftRole("");
    setDraftStatus("");
    update({ role_id: "", is_active: "", page_no: 1 }, true);
  };

  const sort: SortState = params.sort_by === "account_code" && params.sort_dir === "asc" ? null : { key: params.sort_by ?? "account_code", dir: params.sort_dir ?? "asc" };
  const onSort = (s: SortState) => update({ sort_by: (s?.key as UserPermissionListParams["sort_by"]) ?? "account_code", sort_dir: s?.dir ?? "asc", page_no: 1 });

  const columns: Column<UserPermissionListRow>[] = [
    {
      key: "account_code",
      header: "User",
      sortable: true,
      cell: (u) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={u.username} />
          <div className="min-w-0">
            <p className="truncate font-medium text-fg">{u.account_code}</p>
            <p className="truncate text-xs text-muted">{u.username}</p>
          </div>
        </div>
      ),
    },
    { key: "role", header: "Role", cell: (u) => <Badge tone={u.role_id === SUPER_ADMIN_ROLE_ID ? "primary" : "neutral"}>{u.role_name ?? "—"}</Badge> },
    {
      key: "permissions",
      header: "Screens",
      cell: (u) =>
        u.role_id === SUPER_ADMIN_ROLE_ID ? (
          <span className="font-medium text-success">All</span>
        ) : (
          <span className="tabular-nums text-muted">
            <span className="font-medium text-fg">{u.permissions}</span> with access
          </span>
        ),
    },
    {
      key: "is_active",
      header: "Status",
      cell: (u) => (
        <Badge tone={u.is_active ? "success" : "neutral"} dot>
          {u.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "action",
      header: "",
      align: "right",
      cell: (u) =>
        u.role_id === SUPER_ADMIN_ROLE_ID ? (
          <Tooltip content="Super Admin always has full access">
            <Badge tone="success" dot>
              Full access
            </Badge>
          </Tooltip>
        ) : (
          <ButtonLink href={`/user-permissions/${u.id}`} variant="outline" size="sm" aria-label={`Edit permissions of ${u.account_code}`}>
            <KeyRound />
            Edit permissions
          </ButtonLink>
        ),
    },
  ];

  const filtered = !!(params.search || params.role_id || params.is_active);

  return (
    <>
      <PageHeader
        title="User Permissions"
        description="Each user starts with their role's default permissions. Edit one user here; other users of the same role don't change."
        breadcrumbs={[{ label: "Roles & Permissions" }, { label: "User Permissions" }]}
      />

      {status === "error" && error ? (
        <Card>
          {error.status === 401 ? (
            <EmptyState
              icon={<LogIn />}
              title="Please sign in"
              description="Your session has ended. Sign in again to see the users."
              action={<Button onClick={() => router.push("/sign-in")}>Sign in</Button>}
            />
          ) : error.status === 403 ? (
            <EmptyState icon={<ShieldAlert />} title="Access Denied" description="Only Super Admin can edit user permissions." />
          ) : (
            <EmptyState
              icon={<WifiOff />}
              title="Couldn't load users"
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
      ) : (
        <div className="space-y-6">
          <FilterBar cols={3} searchLabel="Apply" onSearch={applyFilters} onReset={resetFilters} searching={fetching && applying}>
            <Field label="Role">
              <Select options={roleOptions} placeholder="All roles" value={draftRole} onChange={setDraftRole} clearable onOpen={loadRoleOptions} loading={rolesState === "loading"} />
            </Field>
            <Field label="Status">
              <Select options={STATUS_OPTIONS} placeholder="All statuses" value={draftStatus} onChange={setDraftStatus} clearable />
            </Field>
          </FilterBar>

          <DataTable
            columns={columns}
            data={result.rows}
            rowKey={(u) => String(u.id)}
            searchPlaceholder="Search account code, username or email..."
            loading={status === "loading" ? "skeleton" : fetching}
            emptyTitle={filtered ? "No matching users" : "No users"}
            emptyDescription={filtered ? "Change the search or filters." : "Users appear here once accounts are created."}
            server={{
              total: result.count,
              page: result.page_no,
              limit: result.limit,
              search: params.search ?? "",
              sort,
              filtersKey: `${params.role_id}-${params.is_active}`,
              onSearch: (search) => update({ search, page_no: 1 }),
              onPage: (page_no) => update({ page_no }),
              onLimit: (limit) => update({ limit, page_no: 1 }),
              onSort,
            }}
          />
        </div>
      )}
    </>
  );
}
