import { getActiveOrganizationId } from "@/trpc/org";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@workspace/auth/better-auth/auth";
import { getEnterpriseWorkspaceSnapshot } from "@/lib/ekarvo/workspace-service";
import { EnterpriseWorkspaceShell } from "@/components/workspace/EnterpriseWorkspaceShell";

export const dynamic = "force-dynamic";

export default async function EnterpriseWorkspacePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    redirect("/sign-in?next=/workspace");
  }

  const snapshot = await getEnterpriseWorkspaceSnapshot({
    userId: session.user.id,
    organizationId: await getActiveOrganizationId(session.session.id),
    email: session.user.email ?? "",
    name: session.user.name ?? session.user.email ?? "Enterprise Operator",
    platformRole: session.user.role,
  });

  return <EnterpriseWorkspaceShell snapshot={snapshot} />;
}
