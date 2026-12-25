// One place for every backend call: base URL, auth token, and the backend's { success, data, error } shape.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3002";
const TOKEN_KEY = "bullnex.token";
export const USER_KEY = "bullnex.user";
export const AUTH_EVENT = "bullnex:auth";
// Give up on a request after this long, so buttons and loaders never hang.
const REQUEST_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly field?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// "Remember me" keeps the token in localStorage; otherwise it lasts until the browser tab is closed.
export const authToken = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY)),
  set: (token: string, remember: boolean) => {
    authToken.clear();
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  },
  // Signs out everywhere: token + saved user, then tells listeners (header, sidebar).
  clear: () => {
    for (const store of [localStorage, sessionStorage]) {
      store.removeItem(TOKEN_KEY);
      store.removeItem(USER_KEY);
    }
    window.dispatchEvent(new Event(AUTH_EVENT));
  },
};

const SIGN_IN_PATH = "/sign-in";
let redirecting = false;

// Any 401 (except a wrong password on the sign-in form): sign out and go to sign-in, then come back to this page.
function handleUnauthorized(path: string) {
  authToken.clear();
  if (path === "/api/auth/login" || typeof window === "undefined" || redirecting || window.location.pathname === SIGN_IN_PATH) return;
  redirecting = true;
  const next = `${window.location.pathname}${window.location.search}`;
  window.location.replace(`${SIGN_IN_PATH}?expired=1&next=${encodeURIComponent(next)}`);
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

export async function api<T>(path: string, { method = "GET", body, signal }: Options = {}): Promise<{ data: T; message: string }> {
  const token = authToken.get();
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (signal?.aborted) throw err; // cancelled by the page (e.g. it changed the request): not an error
    if (timeout.aborted) throw new ApiError(0, "The server took too long to respond. Please try again.");
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    if (res.status === 401) handleUnauthorized(path);
    throw new ApiError(res.status, json?.error?.message ?? "Something went wrong. Please try again.", json?.error?.field);
  }
  return { data: json.data as T, message: json.success.message as string };
}

/** One page of a list API: the page_no / limit the backend actually used (see pagination rule). */
export interface Paginated<T> {
  count: number;
  page_no: number;
  limit: number;
  rows: T[];
}

/** Query string from a params object, skipping empty values. */
export function toQuery(params: Record<string, string | number | undefined | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : "";
}

