import { NextResponse } from "next/server";
import { z } from "zod";
import { guardRoute } from "@/server/routeGuard";
import { revokeStudioLink } from "@/lib/studio/access";

const headers = { "Cache-Control": "no-store" };
const revokeBodySchema = z.object({}).optional();

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await guardRoute(req, "/api/studio/links/[id]/revoke");
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status, headers });
  }

  const raw = await req.json().catch(() => ({}));
  const parsed = revokeBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400, headers });
  }

  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json({ error: "Invalid link id" }, { status: 400, headers });
  }

  const record = revokeStudioLink(id);
  return NextResponse.json({ ok: true, id, record }, { headers });
}
