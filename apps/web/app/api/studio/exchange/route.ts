import { NextResponse } from "next/server";
import { z } from "zod";
import { STUDIO_COOKIE_NAME, verifyStudioToken } from "@/lib/studio/access";

const headers = { "Cache-Control": "no-store" };

const exchangeSchema = z.object({
  token: z.string().min(16).max(4096),
});

export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  const parsed = exchangeSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invitation token missing or malformed." },
      { status: 400, headers },
    );
  }

  const check = verifyStudioToken(parsed.data.token);
  if (!check.ok) {
    return NextResponse.json(
      { error: "Demonstration invitation is invalid, expired, or revoked.", reason: check.reason },
      { status: 401, headers },
    );
  }

  const maxAgeSeconds = Math.max(
    60,
    Math.floor((check.payload.expiresAt - Date.now()) / 1000),
  );
  const res = NextResponse.json(
    {
      ok: true,
      session: check.payload,
    },
    { headers },
  );
  res.cookies.set(STUDIO_COOKIE_NAME, parsed.data.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
