import { auth } from "@clerk/nextjs/server";
import { connection } from "next/server";
import { readAll } from "@/lib/db";

// The data is public, but each row's `mine` flag depends on who is asking, so the response
// is per viewer. `viewer` lets the page tell which session a (possibly cached) copy was for.
export async function GET() {
  await connection(); // always read live data; never prerender at build time
  try {
    const { userId } = await auth();
    return Response.json({ ...(await readAll(userId)), viewer: userId }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error("GET /api/db failed", e);
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }
}
