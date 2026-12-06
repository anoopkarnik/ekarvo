import { cookies, headers } from "next/headers";
import Link from "next/link";
import { auth } from "@workspace/auth/better-auth/auth";
import {
  STUDIO_COOKIE_NAME,
  verifyStudioToken,
  type StudioInvitePayload,
} from "@/lib/studio/access";
import {
  AUDIENCE_PRESETS,
  runSyntheticCapacityCheckpoint,
  type AudienceTrack,
} from "@/lib/studio/scenarios";
import { PresenterWorkspace } from "@/components/studio/PresenterWorkspace";

export const dynamic = "force-dynamic";

export default async function StudioPresentPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string; audience?: string }>;
}) {
  const params = await searchParams;
  const inviteToken = params.invite;
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(STUDIO_COOKIE_NAME)?.value;

  let verifiedSession: StudioInvitePayload | null = null;
  let isAuthorizedPresenter = false;
  let denyReason = "no_valid_invitation";

  if (inviteToken) {
    const check = verifyStudioToken(inviteToken);
    if (check.ok) {
      verifiedSession = check.payload;
    } else {
      denyReason = check.reason;
    }
  } else if (cookieToken) {
    const check = verifyStudioToken(cookieToken);
    if (check.ok) {
      verifiedSession = check.payload;
    } else {
      denyReason = check.reason;
    }
  }

  if (!verifiedSession) {
    const session = await auth.api.getSession({ headers: await headers() });
    if (session?.user && session.user.role !== "guest") {
      isAuthorizedPresenter = true;
      const requestedAudience =
        params.audience && params.audience in AUDIENCE_PRESETS
          ? (params.audience as AudienceTrack)
          : "COO";
      verifiedSession = {
        id: "direct-presenter",
        prospectName: "Meridian Executive Walkthrough",
        audience: requestedAudience,
        allowedPersonas: [
          "OPS_DIRECTOR",
          "FINANCE_CONTROLLER",
          "OUTCOME_REVIEWER",
          "SUPERVISOR",
        ],
        issuedBy: session.user.email ?? session.user.id,
        issuedAt: Date.now(),
        expiresAt: Date.now() + 2 * 60 * 60_000,
        tenantScope: "synthetic:meridian-healthcare",
      };
    }
  }

  if (!verifiedSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#091519] px-6 text-[#eaf7f3]">
        <div className="max-w-md rounded-2xl border border-emerald-200/20 bg-[#0e2229] p-8 text-center">
          <p className="text-xs font-semibold tracking-[0.14em] text-emerald-300 uppercase">
            Ekarvo Experience Studio
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-white">
            Demonstration access is no longer active
          </h1>
          <p className="mt-3 text-sm text-slate-300">
            {denyReason === "revoked"
              ? "This scoped demonstration invitation has been revoked by the presenter."
              : denyReason === "expired"
                ? "This short-lived demonstration invitation has expired."
                : "A valid signed demonstration invitation is required to view this synthetic session."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/landing/contact"
              className="rounded-lg bg-[#97e8d0] px-4 py-2 text-sm font-semibold text-[#092e29]"
            >
              Request private walkthrough
            </Link>
            <Link
              href="/landing"
              className="rounded-lg border border-emerald-200/25 px-4 py-2 text-sm text-emerald-100"
            >
              Return to Ekarvo
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const baselineForecast = runSyntheticCapacityCheckpoint(0);
  const stabilizedForecast = runSyntheticCapacityCheckpoint(200);

  return (
    <PresenterWorkspace
      initialAudience={verifiedSession.audience}
      prospectName={verifiedSession.prospectName}
      allowedPersonas={verifiedSession.allowedPersonas}
      expiresAt={verifiedSession.expiresAt}
      inviteToken={inviteToken}
      baselineForecast={baselineForecast}
      stabilizedForecast={stabilizedForecast}
      isAuthorizedPresenter={isAuthorizedPresenter}
    />
  );
}
