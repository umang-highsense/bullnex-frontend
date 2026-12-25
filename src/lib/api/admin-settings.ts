import { api } from "./client";

/** System settings (Super Admin). The hashed copy stays on the server. */
export interface AdminSettings {
  default_password: string;
}

export const getAdminSettings = (signal?: AbortSignal) => api<AdminSettings>("/api/admin-settings", { signal });

export const updateAdminSettings = (body: AdminSettings) => api<AdminSettings>("/api/admin-settings", { method: "PATCH", body });
