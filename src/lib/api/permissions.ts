import { api, toQuery, type Paginated } from "./client";

export const PERMISSION_ACTIONS = ["view", "create", "edit", "delete"] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

/** One screen and the actions it supports. */
export interface CatalogueScreen {
  id: number;
  module_id: number;
  name: string;
  slug: string;
  has_view: boolean;
  has_create: boolean;
  has_edit: boolean;
  has_delete: boolean;
}

export interface CatalogueModule {
  id: number;
  name: string;
  slug: string;
  permissions: CatalogueScreen[];
}

/** What a user / role may do on one screen (as sent to and from the API). */
export interface PermissionRow {
  permission_id: number;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface UserPermissionUser {
  id: number;
  account_code: string;
  username: string;
  email?: string;
  role_id: number;
  role_name: string | null;
  is_active: boolean;
}

export interface UserPermissionListRow extends UserPermissionUser {
  /** Number of screens the user can access. */
  permissions: number;
}

export interface UserPermissionListParams {
  page_no: number;
  limit: number;
  search?: string;
  role_id?: number | "";
  is_active?: "true" | "false" | "";
  sort_by?: "account_code" | "username" | "created_at";
  sort_dir?: "asc" | "desc";
}

export const getCatalogue = (signal?: AbortSignal) => api<CatalogueModule[]>("/api/permissions/catalogue", { signal });

export const listUserPermissions = (params: UserPermissionListParams, signal?: AbortSignal) =>
  api<Paginated<UserPermissionListRow>>(`/api/user-permissions${toQuery({ ...params })}`, { signal });

export const getUserPermissions = (userId: number, signal?: AbortSignal) =>
  api<{ user: UserPermissionUser; permissions: PermissionRow[] }>(`/api/users/${userId}/permissions`, { signal });

export const saveUserPermissions = (userId: number, permissions: PermissionRow[]) =>
  api<{ user_id: number; permissions: number }>(`/api/users/${userId}/permissions`, { method: "PUT", body: { permissions } });

export const getRolePermissions = (roleId: number) => api<{ role_id: number; permissions: PermissionRow[] }>(`/api/roles/${roleId}/permissions`);
