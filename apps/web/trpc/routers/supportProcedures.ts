import { createTRPCRouter, baseProcedure } from "@/trpc/init";
import { createHash } from "node:crypto";
import { sendEmail } from "@workspace/email/jobs";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { auth } from "@workspace/auth/better-auth/auth";
import { headers } from "next/headers";
import { ratelimit, chatRateLimit } from "@/server/ratelimit";
import { privateDemoRequestSchema } from "@/lib/marketing/request-schema";

const interests = {
  "operations-os": "Ekarvo Pulse",
  "autonomous-execution": "Ekarvo Drive",
  platform: "The Ekarvo platform",
  partnership: "Enterprise partnership",
  "not-sure": "Other",
} as const;

async function getRateLimitIdentifier() {
  const head = await headers();
  const session = await auth.api.getSession({
    headers: head,
  });

  if (session?.user?.id) return session.user.id;

  const ip = head.get("x-forwarded-for")?.split(",")[0] ?? "127.0.0.1";
  return ip;
}

export const supportRouter = createTRPCRouter({
  requestPrivateDemo: baseProcedure
    .input(privateDemoRequestSchema)
    .mutation(async ({ input }) => {
      const identifier = await getRateLimitIdentifier();
      const { success } = await ratelimit.limit(`private-demo:${identifier}`);
      if (!success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Too many requests. Wait a minute and try again.",
        });
      }
      if (
        process.env.NEXT_PUBLIC_EMAIL_CLIENT !== "resend" ||
        !process.env.RESEND_API_KEY?.trim() ||
        !process.env.NEXT_PUBLIC_SUPPORT_MAIL?.trim()
      ) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "The demo request service is temporarily unavailable.",
        });
      }

      const { name, email, organization, role, product, workflow, criteria } = input;
      const interest = interests[product];
      const body = [
        `Name: ${name}`,
        `Business email: ${email}`,
        `Organization: ${organization}`,
        `Role: ${role}`,
        `Area of interest: ${interest}`,
        "",
        "Operational problem:",
        workflow,
        ...(criteria ? ["", "Additional details:", criteria] : []),
      ].join("\n");
      const digest = createHash("sha256")
        .update(JSON.stringify(input))
        .digest("hex");
      await sendEmail({
        template: "support",
        subject: "Ekarvo private demo request",
        body,
        idempotencyKey: `private-demo-${digest}`,
      });
      return { accepted: true };
    }),
    sendSupportMessage: baseProcedure
    .input(
      z.object({
        subject: z.string().min(1, "Subject is required"),
        email: z.string().email().min(1, "Email is required"),
        message: z.string().min(1, "Message is required"),
      })
    )
    .mutation(async ({ input }) => {
      const identifier = await getRateLimitIdentifier();
      const { success } = await ratelimit.limit(identifier);
      if (!success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Rate limit exceeded. Please try again later.",
        });
      }

      const { subject, email, message } = input;
      const newSubject = subject + " from " + email + " for " + process.env.NEXT_PUBLIC_SAAS_NAME ; 
      await sendEmail({ template: "support", subject: newSubject, body: message });

      return { success: true };
    }),
   subscribeToNewsletter: baseProcedure
    .input(
      z.object({

        email: z.string().email().min(1, "Email is required"),
      })
    )
    .mutation(async ({ input }) => {
      const identifier = await getRateLimitIdentifier();
      const { success } = await ratelimit.limit(identifier);
      if (!success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Rate limit exceeded. Please try again later.",
        });
      }

      const { email } = input;

      const webhookUrl = process.env.N8N_SUBSCRIBE_NEWSLETTER_WEBHOOK_URL;
      if (!webhookUrl) {
        console.error("Missing N8N_SUBSCRIBE_NEWSLETTER_WEBHOOK_URL");
        throw new Error("Server misconfigured");
      }

      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        cache: "no-store",
      });

      const raw = await res.json();

      if (!res.ok) {
        console.error("n8n error", raw);
        throw new Error("Failed to send support message");
      }

      return { success: true };
    }),
    chatWithSaaSAssistant: baseProcedure
    .input(
      z.object({
        message: z.string().min(1, "Message is required"),
      })
    )
    .mutation(async ({ input }) => {
      const identifier = await getRateLimitIdentifier();
      // Use higher limit for chat
      const { success } = await chatRateLimit.limit(identifier);
      if (!success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "You are sending messages too quickly. Please slow down.",
        });
      }

      const { message } = input;

      const webhookUrl = process.env.N8N_SAAS_ASSISTANT_WEBHOOK_URL;
      if (!webhookUrl) {
        console.error("Missing N8N_SAAS_ASSISTANT_WEBHOOK_URL");
        throw new Error("Server misconfigured");
      }

      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        cache: "no-store",
      });

      const raw = await res.json(); // you said n8n returns [{ output: "..." }]

      if (!res.ok) {
        console.error("n8n error", raw);
        throw new Error("Failed to reach assistant");
      }

      let reply: string | null = null;

      // Adjust this depending on your actual n8n response shape
      if (Array.isArray(raw) && raw[0]?.output) {
        reply = raw[0].output as string;
      }

      if (!reply) {
        reply = "Sorry, I didn't get a response from the assistant.";
      }

      return { reply };
    }),
});
