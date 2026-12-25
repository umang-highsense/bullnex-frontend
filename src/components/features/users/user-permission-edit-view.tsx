"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, ChevronDown, Eraser, LogIn, RefreshCw, RotateCcw, Save, Search, ShieldAlert, ShieldCheck, UserX, WifiOff } from "lucide-react";
import { Badge, Button, Card, Checkbox, EmptyState, Field, Input, PageHeader, SkeletonBlock, Tooltip } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { ApiError } from "@/lib/api/client";
import {
  PERMISSION_ACTIONS,
  getCatalogue,
  getRolePermissions,
  getUserPermissions,
  saveUserPermissions,
  type CatalogueModule,
  type CatalogueScreen,
  type PermissionAction,
  type PermissionRow,
  type UserPermissionUser,
} from "@/lib/api/permissions";
import { cn } from "@/lib/utils";
import { Avatar } from "./account-list-view";

// Role id 1 = Super Admin: always full access, never edited.
const SUPER_ADMIN_ROLE_ID = 1;
const actionLabel: Record<PermissionAction, string> = { view: "View", create: "Create", edit: "Edit", delete: "Delete" };

const key = (permissionId: number, action: PermissionAction) => `${permissionId}:${action}`;
const supports = (s: CatalogueScreen, a: PermissionAction) => s[`has_${a}`];
const screenKeys = (s: CatalogueScreen, only?: PermissionAction) => PERMISSION_ACTIONS.filter((a) => supports(s, a) && (!only || a === only)).map((a) => key(s.id, a));
const moduleKeys = (m: CatalogueModule, only?: PermissionAction) => m.permissions.flatMap((s) => screenKeys(s, only));

/** Rows from the API -> set of "permissionId:action" keys (only actions the screen supports). */
function toKeys(rows: PermissionRow[]) {
  return new Set(rows.flatMap((r) => PERMISSION_ACTIONS.filter((a) => r[`can_${a}`]).map((a) => key(r.permission_id, a))));
}

/** Set of keys -> rows for the API (screens with no action are left out). */
function toRows(keys: Set<string>, modules: CatalogueModule[]): PermissionRow[] {
  return modules
    .flatMap((m) => m.permissions)
    .map((s) => ({
      permission_id: s.id,
      can_view: keys.has(key(s.id, "view")),
      can_create: keys.has(key(s.id, "create")),
      can_edit: keys.has(key(s.id, "edit")),
      can_delete: keys.has(key(s.id, "delete")),
    }))
    .filter((r) => r.can_view || r.can_create || r.can_edit || r.can_delete);
}

const sameKeys = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((k) => b.has(k));

type Status = "loading" | "ready" | "error";

/** One user's permissions: screens x view / create / edit / delete, saved to the API. Only this user changes. */
export function UserPermissionEditView({ userId }: { userId: number }) {
  const toast = useToast();
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [modules, setModules] = useState<CatalogueModule[]>([]);
  const [user, setUser] = useState<UserPermissionUser | null>(null);
  const [baseline, setBaseline] = useState<Set<string>>(new Set());
  const [granted, setGranted] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getCatalogue(controller.signal), getUserPermissions(userId, controller.signal)])
      .then(([catalogue, mine]) => {
        const keys = toKeys(mine.data.permissions);
        setModules(catalogue.data);
        setUser(mine.data.user);
        setBaseline(keys);
        setGranted(new Set(keys));
        setError(null);
        setStatus("ready");
      })
      .catch((err) => {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof ApiError ? err : new ApiError(0, "Something went wrong. Please try again."));
        setStatus("error");
      });
    return () => controller.abort();
  }, [userId, reloadKey]);

  const allKeys = useMemo(() => modules.flatMap((m) => moduleKeys(m)), [modules]);
  const dirty = !sameKeys(granted, baseline);
  const busy = saving || resetting;

  const toggleKeys = (keys: string[], on: boolean) =>
    setGranted((current) => {
      const next = new Set(current);
      for (const k of keys) if (on) next.add(k);
      else next.delete(k);
      return next;
    });

  const q = query.trim().toLowerCase();
  const visibleModules = modules
    .map((m) => ({ ...m, permissions: m.name.toLowerCase().includes(q) ? m.permissions : m.permissions.filter((s) => s.name.toLowerCase().includes(q)) }))
    .filter((m) => m.permissions.length > 0);

  const save = async () => {
    if (!user || busy) return;
    setSaving(true);
    try {
      const next = new Set(granted);
      const { data } = await saveUserPermissions(user.id, toRows(next, modules));
      setBaseline(next);
      toast({ title: "Permissions saved", description: `${user.account_code} now has access to ${data.permissions} screen${data.permissions === 1 ? "" : "s"}` });
    } catch (err) {
      toast({ title: "Couldn't save permissions", description: err instanceof ApiError ? err.message : "Please try again.", tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  // Loads the role's default set into the grid (saved only on "Save").
  const resetToRole = async () => {
    if (!user || busy) return;
    setResetting(true);
    try {
      const { data } = await getRolePermissions(user.role_id);
      setGranted(toKeys(data.permissions));
      toast({ title: "Role defaults loaded", description: `Press Save to apply the ${user.role_name ?? "role"} defaults to ${user.account_code}.`, tone: "info" });
    } catch (err) {
      toast({ title: "Couldn't load role defaults", description: err instanceof ApiError ? err.message : "Please try again.", tone: "error" });
    } finally {
      setResetting(false);
    }
  };

  const breadcrumbs = [{ label: "Roles & Permissions" }, { label: "User Permissions", href: "/user-permissions" }, ...(user ? [{ label: user.account_code }] : [])];

  if (status === "error" && error) {
    return (
      <>
        <PageHeader title="User Permissions" breadcrumbs={breadcrumbs} />
        <Card>
          {error.status === 401 ? (
            <EmptyState icon={<LogIn />} title="Please sign in" description="Your session has ended. Sign in again." action={<Button onClick={() => router.push("/sign-in")}>Sign in</Button>} />
          ) : error.status === 403 ? (
            <EmptyState icon={<ShieldAlert />} title="Access Denied" description="Only Super Admin can edit user permissions." />
          ) : error.status === 404 || error.status === 400 ? (
            <EmptyState icon={<UserX />} title="User not found" description="This user doesn't exist." action={<Button variant="outline" onClick={() => router.push("/user-permissions")}>Back to users</Button>} />
          ) : (
            <EmptyState
              icon={<WifiOff />}
              title="Couldn't load permissions"
              description={error.message}
              action={
                <Button variant="outline" onClick={() => { setStatus("loading"); setReloadKey((k) => k + 1); }}>
                  <RefreshCw />
                  Try again
                </Button>
              }
            />
          )}
        </Card>
      </>
    );
  }

  const isSuperAdmin = user?.role_id === SUPER_ADMIN_ROLE_ID;

  return (
    <>
      <PageHeader
        title="User Permissions"
        description={user ? `Choose what ${user.account_code} can view, create, edit and delete. Changes apply to this user only.` : "Loading user..."}
        breadcrumbs={breadcrumbs}
        actions={
          status === "ready" &&
          !isSuperAdmin && (
            <>
              <Button variant="outline" disabled={!dirty || busy} onClick={() => setGranted(new Set(baseline))}>
                <RotateCcw />
                Discard
              </Button>
              <Button onClick={save} loading={saving} disabled={(!dirty && !saving) || resetting}>
                {!saving && <Save />}
                Save permissions
              </Button>
            </>
          )
        }
      />

      <div className="space-y-6">
        <Card className="p-4 sm:p-5">
          {status === "loading" || !user ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_auto]">
              <SkeletonBlock className="h-10" />
              <SkeletonBlock className="h-10" />
              <SkeletonBlock className="h-10 w-64" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                <Field label="User">
                  <div className="flex h-10 items-center gap-3 rounded-lg border border-line bg-subtle/60 px-3">
                    <Avatar name={user.username} className="size-7 text-[11px]" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-fg">
                      {user.account_code} <span className="font-normal text-muted">· {user.username}</span>
                    </span>
                    <Badge tone={isSuperAdmin ? "primary" : "neutral"}>{user.role_name ?? "—"}</Badge>
                  </div>
                </Field>
                {!isSuperAdmin && (
                  <>
                    <Field label="Search screens">
                      <Input placeholder="Search e.g. Trades, Ledger" leftIcon={<Search />} value={query} onChange={(e) => setQuery(e.target.value)} />
                    </Field>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="secondary" disabled={busy} onClick={() => toggleKeys(allKeys, true)}>
                        <CheckCheck />
                        Grant all
                      </Button>
                      <Button variant="ghost" disabled={busy} onClick={() => toggleKeys(allKeys, false)}>
                        <Eraser />
                        Clear all
                      </Button>
                      <Tooltip content={`Replace with the ${user.role_name ?? "role"} role's default permissions`}>
                        <Button variant="outline" onClick={resetToRole} loading={resetting} disabled={saving}>
                          {!resetting && <RotateCcw />}
                          Reset to role defaults
                        </Button>
                      </Tooltip>
                    </div>
                  </>
                )}
              </div>
              {!isSuperAdmin && (
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
                  <span className="text-muted">
                    <span className="font-semibold text-fg tabular-nums">{granted.size}</span> of {allKeys.length} permissions granted
                  </span>
                  <div className="h-1.5 w-40 overflow-hidden rounded-full bg-subtle">
                    <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${allKeys.length ? (granted.size / allKeys.length) * 100 : 0}%` }} />
                  </div>
                  {dirty && (
                    <Badge tone="warning" dot>
                      Unsaved changes
                    </Badge>
                  )}
                </div>
              )}
            </>
          )}
        </Card>

        {status === "loading" ? (
          [0, 1, 2].map((i) => (
            <Card key={i} className="space-y-3 p-5">
              <SkeletonBlock className="h-5 w-40" />
              <SkeletonBlock className="h-24" />
            </Card>
          ))
        ) : isSuperAdmin ? (
          <Card>
            <EmptyState icon={<ShieldCheck />} title="Full access" description="Super Admin always has every permission. Nothing to edit here." />
          </Card>
        ) : visibleModules.length === 0 ? (
          <Card>
            <EmptyState icon={<Search />} title="No screens match" description={`Nothing matches "${query}".`} action={<Button variant="outline" onClick={() => setQuery("")}>Clear search</Button>} />
          </Card>
        ) : (
          visibleModules.map((m) => {
            const keys = moduleKeys(m);
            const on = keys.filter((k) => granted.has(k)).length;
            const isOpen = !collapsed.includes(m.id) || !!q;
            return (
              <Card key={m.id} className="animate-rise-in overflow-hidden" loading={saving} loadingLabel="Saving...">
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={keys.length > 0 && on === keys.length}
                      onCheckedChange={(c) => toggleKeys(keys, c)}
                      aria-label={`Select all ${m.name} permissions`}
                      label={<span className="text-base font-semibold">{m.name}</span>}
                    />
                    <Badge tone={on === keys.length ? "success" : on > 0 ? "primary" : "neutral"}>
                      {on}/{keys.length}
                    </Badge>
                  </div>
                  <Tooltip content={isOpen ? "Collapse" : "Expand"}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${isOpen ? "Collapse" : "Expand"} ${m.name}`}
                      aria-expanded={isOpen}
                      onClick={() => setCollapsed((list) => (list.includes(m.id) ? list.filter((x) => x !== m.id) : [...list, m.id]))}
                    >
                      <ChevronDown className={cn("transition-transform", !isOpen && "-rotate-90")} />
                    </Button>
                  </Tooltip>
                </div>
                <div className="reveal" data-open={isOpen}>
                  <div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[620px] text-sm">
                        <thead className="bg-subtle text-xs text-muted">
                          <tr>
                            <th className="px-4 py-2.5 text-left font-medium sm:px-5">Screen</th>
                            {PERMISSION_ACTIONS.map((a) => {
                              const colKeys = moduleKeys(m, a);
                              return (
                                <th key={a} className="px-3 py-2.5 text-center font-medium">
                                  <div className="flex flex-col items-center gap-1.5">
                                    {actionLabel[a]}
                                    <Checkbox
                                      aria-label={`${actionLabel[a]} for all ${m.name} screens`}
                                      checked={colKeys.length > 0 && colKeys.every((k) => granted.has(k))}
                                      disabled={colKeys.length === 0}
                                      onCheckedChange={(c) => toggleKeys(colKeys, c)}
                                    />
                                  </div>
                                </th>
                              );
                            })}
                            <th className="px-3 py-2.5 text-center font-medium">All</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {m.permissions.map((s) => {
                            const rowKeys = screenKeys(s);
                            return (
                              <tr key={s.id} className="transition-colors hover:bg-subtle/60">
                                <td className="px-4 py-2.5 font-medium text-fg sm:px-5">{s.name}</td>
                                {PERMISSION_ACTIONS.map((a) => (
                                  <td key={a} className="px-3 py-2.5 text-center">
                                    {supports(s, a) ? (
                                      <Checkbox aria-label={`${actionLabel[a]} ${s.name}`} checked={granted.has(key(s.id, a))} onCheckedChange={(c) => toggleKeys([key(s.id, a)], c)} />
                                    ) : (
                                      <span className="text-faint">—</span>
                                    )}
                                  </td>
                                ))}
                                <td className="px-3 py-2.5 text-center">
                                  <Checkbox aria-label={`All permissions for ${s.name}`} checked={rowKeys.length > 0 && rowKeys.every((k) => granted.has(k))} onCheckedChange={(c) => toggleKeys(rowKeys, c)} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </>
  );
}
