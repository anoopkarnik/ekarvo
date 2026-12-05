import { NextResponse } from "next/server";
import { z } from "zod";
import { guardRoute } from "@/server/routeGuard";
import { issueStudioInvite, listStudioLinks } from "@/lib/studio/access";

const headers = { "Cache-Control": "no-store" };

const createInviteSchema = z.object({
  prospectName: z.string().trim().min(2).max(120),
  audience: z.enum(["CEO", "COO", "CFO", "CIO", "BPO_LEADER"]),
  allowedPersonas: z
    .array(
      z.enum([
        "OPS_DIRECTOR",
        "FINANCE_CONTROLLER",
        "OUTCOME_REVIEWER",
        "SUPERVISOR",
      ]),
    )
    .min(1),
  ttlMinutes: z.number().int().min(5).max(10080).optional(),
});

export async function GET(req: Request) {
  const guard = await guardRoute(req, "/api/studio/links");
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status, headers });
  }

  return NextResponse.json({ links: listStudioLinks() }, { headers });
}

export async function POST(req: Request) {
  const guard = await guardRoute(req, "/api/studio/links");
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status, headers });
  }

  const raw = await req.json().catch(() => null);
  const parsed = createInviteSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Studio invitation payload" },
      { status: 400, headers },
    );
  }

  const { token, record } = issueStudioInvite({
    ...parsed.data,
    issuedBy: guard.session.user.email ?? guard.session.user.id,
  });

  return NextResponse.json(
    {
      id: record.id,
      token,
      record,
      presentPath: `/studio/present?invite=${encodeURIComponent(token)}`,
    },
    { status: 201, headers },
  );
}
