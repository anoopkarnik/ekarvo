import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@workspace/auth/better-auth/auth";
import { listStudioLinks } from "@/lib/studio/access";
import { StudioConfigurator } from "@/components/studio/StudioConfigurator";

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role === "guest") {
    redirect("/sign-in?next=/studio");
  }

  const initialLinks = listStudioLinks();

  return (
    <StudioConfigurator
      initialLinks={initialLinks}
      presenterEmail={session.user.email ?? session.user.name ?? "Presenter"}
    />
  );
}
