import { createConnection } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { scopeSchema } from "./schemas";
import { accountAccess } from "./access";

export const voiceInput = scopeSchema.extend({
  request: z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("listen"),
      pcm: z.string().min(1).max(854000).base64(),
    }),
    z.object({
      kind: z.literal("say"),
      text: z.string().trim().min(1).max(500),
      spokenSeconds: z.number().positive().max(20).optional(),
      profile: z.enum(["pulse", "us", "uk", "low"]),
    }),
  ]),
});

const result = z.union([
  z.object({
    transcript: z.string(),
    spokenSeconds: z.number().positive().max(20).optional(),
  }),
  z.object({ wav: z.string() }),
]);
const active = new Set<string>();
export async function voice(user: string, input: z.infer<typeof voiceInput>) {
  await accountAccess(
    user,
    input.organizationId,
    input.accountId,
    undefined,
    undefined,
    { allowOperator: true },
  );
  return runLocalVoice(user, input.request, result);
}
export async function runLocalVoice<T>(
  user: string,
  request: object,
  schema: z.ZodType<T>,
) {
  if (active.has(user) || active.size >= 4)
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: "Voice is busy. Try again shortly.",
    });
  active.add(user);
  try {
    return await new Promise<T>((resolve, reject) => {
      const socket = createConnection(
        join(homedir(), ".local/share/ekarvo-voice/runtime.sock"),
      );
      const fail = () => {
        socket.destroy();
        reject(
          new TRPCError({
            code: "SERVICE_UNAVAILABLE",
            message: "Local voice unavailable. You can still type.",
          }),
        );
      };
      const timer = setTimeout(fail, 45000);
      socket.once("close", () => clearTimeout(timer));
      socket.once("error", fail);
      socket.once("connect", () =>
        socket.write(JSON.stringify(request) + "\n"),
      );
      let buffer = "";
      socket.setEncoding("utf8");
      socket.on("data", (part) => {
        buffer += part;
        if (buffer.length > 8_000_000) fail();
      });
      socket.once("end", () => {
        try {
          resolve(schema.parse(JSON.parse(buffer)));
        } catch {
          fail();
        }
      });
    });
  } finally {
    active.delete(user);
  }
}
