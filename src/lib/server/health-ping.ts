/**
 * Calls HEALTH_PING_URL every minute (or every HEALTH_PING_INTERVAL_MS) from the
 * Node.js server. Started once from src/instrumentation.ts. Server-only.
 */

const DEFAULT_INTERVAL_MS = 60_000;
const TIMEOUT_MS = 10_000;

// Survives dev hot reloads, so only one timer ever runs per server process.
const globalForPing = globalThis as typeof globalThis & { __bullnexHealthPing?: NodeJS.Timeout };

export async function pingHealth(url: string): Promise<void> {
  const started = Date.now();
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    const ms = Date.now() - started;
    if (res.ok) console.log(`[health-ping] ${res.status} ${url} (${ms} ms)`);
    else console.warn(`[health-ping] ${res.status} ${res.statusText} ${url} (${ms} ms)`);
  } catch (err) {
    console.error(`[health-ping] failed ${url}:`, err instanceof Error ? err.message : err);
  }
}

export function startHealthPing(): void {
  const url = process.env.HEALTH_PING_URL?.trim();
  if (!url) {
    console.info("[health-ping] HEALTH_PING_URL is not set; health ping disabled.");
    return;
  }
  if (globalForPing.__bullnexHealthPing) return;

  const configured = Number(process.env.HEALTH_PING_INTERVAL_MS);
  const interval = Number.isFinite(configured) && configured >= 5_000 ? configured : DEFAULT_INTERVAL_MS;

  const timer = setInterval(() => void pingHealth(url), interval);
  timer.unref(); // never keeps the process alive on its own
  globalForPing.__bullnexHealthPing = timer;
  console.info(`[health-ping] calling ${url} every ${interval / 1000}s`);
}
