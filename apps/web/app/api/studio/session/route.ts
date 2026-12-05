import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@workspace/auth/better-auth/auth";
import {
  STUDIO_COOKIE_NAME,
  SYNTHETIC_TENANT_SCOPE,
  verifyStudioToken,
} from "@/lib/studio/access";
import {
  AUDIENCE_PRESETS,
  MERIDIAN_SYNTHETIC_SCENARIO,
  runSyntheticCapacityCheckpoint,
} from "@/lib/studio/scenarios";

const headers = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const cookieStore = await cookies();
  const demoCookie = cookieStore.get(STUDIO_COOKIE_NAME)?.value;

  if (demoCookie) {
    const check = verifyStudioToken(demoCookie);
    if (check.ok) {
      return NextResponse.json(
        {
          mode: "INVITED_DEMO",
          session: check.payload,
          scenario: MERIDIAN_SYNTHETIC_SCENARIO,
          preset: AUDIENCE_PRESETS[check.payload.audience],
          baselineForecast: runSyntheticCapacityCheckpoint(0),
        },
        { headers },
      );
    }
  }

  const session = await auth.api.getSession({ headers: req.headers });
  if (session?.user && session.user.role !== "guest") {
    return NextResponse.json(
      {
        mode: "AUTHORIZED_PRESENTER",
        session: {
          id: "direct-presenter",
          prospectName: "Live Presenter Preview",
          audience: "COO",
          allowedPersonas: [
            "OPS_DIRECTOR",
            "FINANCE_CONTROLLER",
            "OUTCOME_REVIEWER",
            "SUPERVISOR",
          ],
          issuedBy: session.user.email ?? session.user.id,
          issuedAt: Date.now(),
          expiresAt: Date.now() + 2 * 60 * 60_000,
          tenantScope: SYNTHETIC_TENANT_SCOPE,
        },
        scenario: MERIDIAN_SYNTHETIC_SCENARIO,
        preset: AUDIENCE_PRESETS.COO,
        baselineForecast: runSyntheticCapacityCheckpoint(0),
      },
      { headers },
    );
  }

  return NextResponse.json(
    { error: "No valid Experience Studio session." },
    { status: 401, headers },
  );
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true }, { headers });
  res.cookies.delete(STUDIO_COOKIE_NAME);
  return res;
}
