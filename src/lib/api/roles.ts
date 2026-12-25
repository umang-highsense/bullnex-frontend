import { api, toQuery, type Paginated } from "./client";

export interface ApiRole {
  id: number;
  name: string;
  slug: string;
  level: number;
  is_active: boolean;
  users: number;
  permissions: number;
}

export interface RoleListParams {
  page_no: number;
  limit: number;
  search?: string;
  is_active?: "true" | "false" | "";
  has_users?: "true" | "false" | "";
  sort_by?: "name" | "level";
  sort_dir?: "asc" | "desc";
}

export const listRoles = (params: RoleListParams, signal?: AbortSignal) => api<Paginated<ApiRole>>(`/api/roles${toQuery({ ...params })}`, { signal });

export const renameRole = (id: number, name: string) => api<{ id: number; name: string }>(`/api/roles/${id}`, { method: "PATCH", body: { name } });

export const syncRoles = () => api<{ created: string[]; existing: number }>("/api/roles/sync", { method: "POST" });
