"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, CheckCheck, Eraser, RotateCcw, Save, Search, ShieldCheck } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  TableSkeleton,
  Tooltip,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import {
  PERMISSION_ACTIONS,
  getRolePermissions,
  permKey,
  permissionGroups,
  roles,
  type PermissionAction,
  type PermissionGroup,
} from "@/lib/mock/accounts";
import { cn } from "@/lib/utils";

const actionLabel: Record<PermissionAction, string> = { view: "View", create: "Create", edit: "Edit", delete: "Delete" };
const allKeys = permissionGroups.flatMap((g) => g.modules.flatMap((m) => m.actions.map((a) => permKey(m.id, a))));
const groupKeys = (g: PermissionGroup, action?: PermissionAction) =>
  g.modules.flatMap((m) => m.actions.filter((a) => !action || a === action).map((a) => permKey(m.id, a)));

export function AssignPermissionView({ roleId }: { roleId: string }) {
  const toast = useToast();
  const router = useRouter();
  const role = roles.find((r) => r.id === roleId);
  const roleName = role?.name ?? "New role";
  const [baseline, setBaseline] = useState<string[]>(() => (role ? getRolePermissions(role.id) : []));
  const [granted, setGranted] = useState<string[]>(baseline);
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  // Simulated loading, scoped: Save button + permission cards while saving,
  // skeleton rows in each permission table on first load.
  const initialLoad = useInitialLoad(600);
  const saveAction = useSimulatedAction(600);
  const saving = saveAction.pending;

  const has = useMemo(() => new Set(granted), [granted]);
  const dirty = granted.length !== baseline.length || granted.some((k) => !baseline.includes(k));

  const toggleKeys = (keys: string[], on: boolean) =>
    setGranted((list) => (on ? Array.from(new Set([...list, ...keys])) : list.filter((k) => !keys.includes(k))));

  const q = query.trim().toLowerCase();
  const groups = permissionGroups
    .map((g) => ({
      ...g,
      modules: g.name.toLowerCase().includes(q) ? g.modules : g.modules.filter((m) => m.name.toLowerCase().includes(q)),
    }))
    .filter((g) => g.modules.length > 0);

  const save = () => {
    if (saving) return;
    const next = granted;
    saveAction.run(() => {
      setBaseline(next);
      toast({ title: "Permissions saved", description: `${next.length} permissions granted to ${roleName}` });
    });
  };


  return (
    <>
      <PageHeader
        title="Assign Permissions"
        description={`Choose what the ${roleName} role can view, create, edit and delete.`}
        breadcrumbs={[{ label: "User" }, { label: "Roles", href: "/roles" }, { label: roleName }]}
        actions={
          <>
            <Button variant="outline" disabled={!dirty || saving} onClick={() => setGranted(baseline)}>
              <RotateCcw />
              Discard
            </Button>
            <Button onClick={save} loading={saving} disabled={!dirty && !saving}>
              {!saving && <Save />}
              Save permissions
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        <Card className="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <Field label="Role">
              <Select
                options={roles.map((r) => ({ value: r.id, label: r.name }))}
                value={role?.id ?? ""}
                placeholder="Select role"
                onChange={(v) => v && router.push(`/assign-permission/${v}`)}
              />
            </Field>
            <Field label="Search modules">
              <Input placeholder="Search e.g. Trades, Ledger" leftIcon={<Search />} value={query} onChange={(e) => setQuery(e.target.value)} />
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" disabled={saving || initialLoad} onClick={() => toggleKeys(allKeys, true)}>
                <CheckCheck />
                Grant all
              </Button>
              <Button variant="ghost" disabled={saving || initialLoad} onClick={() => toggleKeys(allKeys, false)}>
                <Eraser />
                Clear all
              </Button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
            <span className="text-muted">
              <span className="font-semibold text-fg tabular-nums">{granted.length}</span> of {allKeys.length} permissions granted
            </span>
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-subtle">
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${(granted.length / allKeys.length) * 100}%` }} />
            </div>
            {dirty && <Badge tone="warning" dot>Unsaved changes</Badge>}
          </div>
        </Card>

        {groups.length === 0 ? (
          <Card>
            <EmptyState icon={<Search />} title="No modules match" description={`Nothing matches "${query}".`} action={<Button variant="outline" onClick={() => setQuery("")}>Clear search</Button>} />
          </Card>
        ) : (
          groups.map((g) => {
            const keys = groupKeys(g);
            const on = keys.filter((k) => has.has(k)).length;
            const isOpen = !collapsed.includes(g.id) || !!q;
            return (
              <Card key={g.id} className="animate-rise-in overflow-hidden" loading={saving} loadingLabel="Saving...">
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={keys.length > 0 && on === keys.length}
                      onCheckedChange={(c) => toggleKeys(keys, c)}
                      aria-label={`Select all ${g.name} permissions`}
                      label={<span className="text-base font-semibold">{g.name}</span>}
                    />
                    <Badge tone={on === keys.length ? "success" : on > 0 ? "primary" : "neutral"}>
                      {on}/{keys.length}
                    </Badge>
                  </div>
                  <Tooltip content={isOpen ? "Collapse" : "Expand"}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${isOpen ? "Collapse" : "Expand"} ${g.name}`}
                      aria-expanded={isOpen}
                      onClick={() => setCollapsed((list) => (list.includes(g.id) ? list.filter((x) => x !== g.id) : [...list, g.id]))}
                    >
                      <ChevronDown className={cn("transition-transform", !isOpen && "-rotate-90")} />
                    </Button>
                  </Tooltip>
                </div>
                <div className="reveal" data-open={isOpen}>
                  <div>
                    {initialLoad ? (
                      <TableSkeleton rows={g.modules.length + 1} cols={6} />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[620px] text-sm">
                          <thead className="bg-subtle text-xs text-muted">
                            <tr>
                              <th className="px-4 py-2.5 text-left font-medium sm:px-5">Module</th>
                              {PERMISSION_ACTIONS.map((a) => {
                                const colKeys = groupKeys(g, a);
                                return (
                                  <th key={a} className="px-3 py-2.5 text-center font-medium">
                                    <div className="flex flex-col items-center gap-1.5">
                                      {actionLabel[a]}
                                      <Checkbox
                                        aria-label={`${actionLabel[a]} for all ${g.name} modules`}
                                        checked={colKeys.length > 0 && colKeys.every((k) => has.has(k))}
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
                            {g.modules.map((m) => {
                              const rowKeys = m.actions.map((a) => permKey(m.id, a));
                              return (
                                <tr key={m.id} className="transition-colors hover:bg-subtle/60">
                                  <td className="px-4 py-2.5 font-medium text-fg sm:px-5">{m.name}</td>
                                  {PERMISSION_ACTIONS.map((a) => (
                                    <td key={a} className="px-3 py-2.5 text-center">
                                      {m.actions.includes(a) ? (
                                        <Checkbox
                                          aria-label={`${actionLabel[a]} ${m.name}`}
                                          checked={has.has(permKey(m.id, a))}
                                          onCheckedChange={(c) => toggleKeys([permKey(m.id, a)], c)}
                                        />
                                      ) : (
                                        <span className="text-faint">—</span>
                                      )}
                                    </td>
                                  ))}
                                  <td className="px-3 py-2.5 text-center">
                                    <Checkbox
                                      aria-label={`All permissions for ${m.name}`}
                                      checked={rowKeys.every((k) => has.has(k))}
                                      onCheckedChange={(c) => toggleKeys(rowKeys, c)}
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}

        {!role && (
          <p className="flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="size-4" />
            This role was created in this session, so it starts with no permissions.
          </p>
        )}
      </div>
    </>
  );
}
