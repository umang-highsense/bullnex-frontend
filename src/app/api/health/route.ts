import { connection } from "next/server";

const startedAt = Date.now();

/** GET /api/health: liveness check. Always computed per request (never prerendered). */
export async function GET() {
  await connection();
  return Response.json(
    {
      status: "ok",
      service: "bullnex-frontend",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** HEAD /api/health: same check without a body (for uptime monitors). */
export async function HEAD() {
  await connection();
  return new Response(null, { status: 200, headers: { "Cache-Control": "no-store" } });
}
