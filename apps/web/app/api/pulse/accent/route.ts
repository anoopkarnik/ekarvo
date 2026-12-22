import { auth } from "@workspace/auth/better-auth/auth";
import { localPulsePreview } from "@workspace/auth/better-auth/cookies";
import { z } from "zod";
import { runLocalVoice } from "@/lib/pulse/voice";

const headers = {
  "Cache-Control": "private, no-store",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const reply = z.object({
  status: z.enum(["ready", "empty", "converted", "uncertain", "heard"]),
  transcript: z.string().max(500).optional(),
  wav: z.string().max(1600000).optional(),
  processingMs: z.number().optional(),
});
function error(status: number) {
  return new Response(null, { status, headers });
}

// Even a signed-in user on a hosted site must never stream their mic to a
// remote server. This endpoint exists only in the loopback preview.
export async function POST(req: Request) {
  const host = req.headers.get("host");
  if (
    !localPulsePreview ||
    !host ||
    !/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host) ||
    req.headers.get("origin") !== "http://" + host ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return error(403);
  if (req.headers.get("content-type") !== "application/octet-stream")
    return error(415);
  const size = Number(req.headers.get("content-length") ?? -1);
  if (!Number.isInteger(size) || size < 0 || size > 576000 || size % 2)
    return error(413);
  const user = (await auth.api.getSession({ headers: req.headers }))?.user;
  if (!user || user.role === "guest") return error(401);
  const kind = req.headers.get("x-pulse-mode");
  if (kind !== "probe" && kind !== "speech" && kind !== "caption")
    return error(400);
  const captions =
    kind === "caption" || req.headers.get("x-pulse-text") === "1";
  const strength = Number(req.headers.get("x-pulse-strength") ?? ".85");
  if (!(strength >= 0 && strength <= 1)) return error(400);
  try {
    const input = Buffer.from(await req.arrayBuffer());
    if (size !== input.length || (kind === "probe" ? size !== 0 : size < 9600))
      return error(400);
    const request =
      kind === "probe"
        ? { kind: "phrase-status" }
        : {
            kind: "phrase",
            pcm: input.toString("base64"),
            strength,
            captions,
            convert: kind === "speech",
          };
    input.fill(0);
    const data = await runLocalVoice(user.id, request, reply);
    if (!captions) delete data.transcript;
    return Response.json(data, { headers });
  } catch {
    return error(503);
  }
}
