export async function GET() {
  // eslint-disable-next-line turbo/no-undeclared-env-vars -- Next.js sets NODE_ENV.
  if (process.env.NODE_ENV !== "development") {
    return new Response(null, { status: 404 });
  }

  const { getDemoSignIn } = await import("@/lib/pulse/demo-sign-in");
  const accounts = await getDemoSignIn();
  return Response.json(accounts ?? null, { headers: { "Cache-Control": "no-store" } });
}
