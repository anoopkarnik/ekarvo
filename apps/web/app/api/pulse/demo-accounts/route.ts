import { isPulseDemoSignInEnabled } from "@/lib/pulse/demo-sign-in-enabled";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  if (!isPulseDemoSignInEnabled()) {
    return new Response(null, { status: 404, headers });
  }

  const { getDemoSignIn } = await import("@/lib/pulse/demo-sign-in");
  const accounts = await getDemoSignIn();
  return Response.json(accounts ?? null, { headers });
}
