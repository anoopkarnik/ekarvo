import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { supportRouter } from '../../trpc/routers/supportProcedures.js';
import { sendSupportEmail } from '@workspace/email/resend/index';
import { ratelimit, chatRateLimit } from '@/server/ratelimit';
import { auth } from '@workspace/auth/better-auth/auth';

// Mock dependencies
vi.mock('@workspace/email/resend/index', () => ({
  sendSupportEmail: vi.fn(),
}));

vi.mock('@/server/ratelimit', () => ({
  ratelimit: {
    limit: vi.fn(),
  },
  chatRateLimit: {
    limit: vi.fn(),
  },
}));

vi.mock('@workspace/auth/better-auth/auth', () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

// Mock Next.js headers
vi.mock('next/headers', () => ({
  headers: vi.fn(() => ({
    get: vi.fn((key: string) => {
      if (key === 'x-forwarded-for') return '127.0.0.1';
      return null;
    }),
  })),
}));

const createCallerContext = () => ({
  session: null,
  headers: new Headers(),
});

describe('Support Router Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default successful rate limits
    vi.mocked(ratelimit.limit).mockResolvedValue({ success: true } as any);
    vi.mocked(chatRateLimit.limit).mockResolvedValue({ success: true } as any);
    
    // Default session mock (unauthenticated)
    vi.mocked(auth.api.getSession).mockResolvedValue(null as any);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("requestPrivateDemo", () => {
    const valid = {
      name: "Ada Patel",
      email: "ada@example.test",
      organization: "Example Operations",
      role: "Delivery lead",
      product: "operations-os",
      workflow: "Compare staffing coverage for a new queue.",
      requestId: "6bc91648-1895-4a5f-9314-8e239479b119",
      website: "",
    } as const;

    beforeEach(() => {
      vi.stubEnv("NEXT_PUBLIC_EMAIL_CLIENT", "resend");
      vi.stubEnv("NEXT_PUBLIC_SUPPORT_MAIL", "support@example.test");
      vi.stubEnv("RESEND_API_KEY", "mock-only");
      vi.mocked(sendSupportEmail).mockResolvedValue({
        data: { id: "mock-id" },
        error: null,
        headers: null,
      });
    });

    it("accepts a public request and uses the same delivery key on retry", async () => {
      const caller = supportRouter.createCaller(createCallerContext());
      expect(await caller.requestPrivateDemo(valid)).toEqual({ accepted: true });
      expect(await caller.requestPrivateDemo(valid)).toEqual({ accepted: true });
      expect(ratelimit.limit).toHaveBeenCalledWith("private-demo:127.0.0.1");
      expect(sendSupportEmail).toHaveBeenCalledWith(
        "Ekarvo private demo request",
        expect.stringContaining("Area of interest: Ekarvo Pulse"),
        expect.stringMatching(/^private-demo-[a-f0-9]{64}$/),
      );
      expect(vi.mocked(sendSupportEmail).mock.calls[1]).toEqual(
        vi.mocked(sendSupportEmail).mock.calls[0],
      );
    });

    it("rejects missing required fields, invalid interests and honeypot submissions", async () => {
      const caller = supportRouter.createCaller(createCallerContext());
      await expect(caller.requestPrivateDemo({ ...valid, role: " " })).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
      await expect(caller.requestPrivateDemo({ ...valid, product: "invalid" as never })).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
      await expect(caller.requestPrivateDemo({ ...valid, website: "filled" })).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
      expect(sendSupportEmail).not.toHaveBeenCalled();
    });

    it("rejects requests when the limiter denies them or mail is unavailable", async () => {
      const caller = supportRouter.createCaller(createCallerContext());
      vi.mocked(ratelimit.limit).mockResolvedValueOnce({ success: false } as any);
      await expect(caller.requestPrivateDemo(valid)).rejects.toMatchObject({
        code: "TOO_MANY_REQUESTS",
      });
      vi.stubEnv("RESEND_API_KEY", "");
      await expect(caller.requestPrivateDemo(valid)).rejects.toMatchObject({
        code: "PRECONDITION_FAILED",
      });
      expect(sendSupportEmail).not.toHaveBeenCalled();
    });

    it("does not confirm a request rejected by the mail handler", async () => {
      vi.mocked(sendSupportEmail).mockResolvedValueOnce(null);
      const caller = supportRouter.createCaller(createCallerContext());
      await expect(caller.requestPrivateDemo(valid)).rejects.toThrow("Failed to send support message");
    });
  });

  describe('sendSupportMessage', () => {
    it('should successfully send an email when rate limit allows', async () => {
      vi.mocked(sendSupportEmail).mockResolvedValue({ id: 'mock-id' } as any);

      const caller = supportRouter.createCaller(createCallerContext());
      
      const result = await caller.sendSupportMessage({
        subject: 'Test Subject',
        email: 'test@example.com',
        message: 'This is a test message',
      });

      expect(result).toEqual({ success: true });
      expect(sendSupportEmail).toHaveBeenCalledWith(
        'Test Subject from test@example.com for undefined', // NEXT_PUBLIC_SAAS_NAME is undefined in test
        'This is a test message'
      );
    });

    it('should throw an error when rate limit is exceeded', async () => {
      vi.mocked(ratelimit.limit).mockResolvedValue({ success: false } as any);

      const caller = supportRouter.createCaller(createCallerContext());
      
      await expect(
        caller.sendSupportMessage({
          subject: 'Test Subject',
          email: 'test@example.com',
          message: 'This is a test message',
        })
      ).rejects.toThrow('Rate limit exceeded. Please try again later.');
    });

    it('should throw an error when sendSupportEmail returns null', async () => {
      vi.mocked(sendSupportEmail).mockResolvedValue(null as any);

      const caller = supportRouter.createCaller(createCallerContext());
      
      await expect(
        caller.sendSupportMessage({
          subject: 'Test',
          email: 'test@example.com',
          message: 'Test message',
        })
      ).rejects.toThrow('Failed to send support message');
    });
  });

  describe('subscribeToNewsletter', () => {
    it('should successfully subscribe when rate limit allows', async () => {
      // Mock fetch
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true }),
      });
      
      vi.stubEnv('N8N_SUBSCRIBE_NEWSLETTER_WEBHOOK_URL', 'http://mock-webhook.com');

      const caller = supportRouter.createCaller(createCallerContext());
      
      const result = await caller.subscribeToNewsletter({
        email: 'test@example.com',
      });

      expect(result).toEqual({ success: true });
      expect(fetch).toHaveBeenCalledWith('http://mock-webhook.com', expect.any(Object));
    });

    it('should throw an error when rate limit is exceeded', async () => {
      vi.mocked(ratelimit.limit).mockResolvedValue({ success: false } as any);

      const caller = supportRouter.createCaller(createCallerContext());
      
      await expect(
        caller.subscribeToNewsletter({
          email: 'test@example.com',
        })
      ).rejects.toThrow('Rate limit exceeded. Please try again later.');
    });

    it('should throw when N8N_SUBSCRIBE_NEWSLETTER_WEBHOOK_URL is missing', async () => {
      delete process.env.N8N_SUBSCRIBE_NEWSLETTER_WEBHOOK_URL;

      const caller = supportRouter.createCaller(createCallerContext());

      await expect(
        caller.subscribeToNewsletter({ email: 'test@example.com' })
      ).rejects.toThrow('Server misconfigured');
    });

    it('should throw when n8n returns an error response', async () => {
      vi.stubEnv('N8N_SUBSCRIBE_NEWSLETTER_WEBHOOK_URL', 'http://mock-webhook.com');

      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({ error: 'Bad request' }),
      });

      const caller = supportRouter.createCaller(createCallerContext());

      await expect(
        caller.subscribeToNewsletter({ email: 'test@example.com' })
      ).rejects.toThrow('Failed to send support message');
    });
  });

  describe('chatWithSaaSAssistant', () => {
    it('should successfully get a chat reply when rate limit allows', async () => {
      // Mock fetch for n8n response format as described in the code
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([{ output: 'Hello from assistant!' }]),
      });
      
      vi.stubEnv('N8N_SAAS_ASSISTANT_WEBHOOK_URL', 'http://mock-webhook.com');

      const caller = supportRouter.createCaller(createCallerContext());
      
      const result = await caller.chatWithSaaSAssistant({
        message: 'Hello!',
      });

      expect(result).toEqual({ reply: 'Hello from assistant!' });
      expect(fetch).toHaveBeenCalledWith('http://mock-webhook.com', expect.any(Object));
    });

    it('should throw an error when chat rate limit is exceeded', async () => {
      vi.mocked(chatRateLimit.limit).mockResolvedValue({ success: false } as any);

      const caller = supportRouter.createCaller(createCallerContext());
      
      await expect(
        caller.chatWithSaaSAssistant({
          message: 'Hello!',
        })
      ).rejects.toThrow('You are sending messages too quickly. Please slow down.');
    });

    it('should throw when N8N_SAAS_ASSISTANT_WEBHOOK_URL is missing', async () => {
      delete process.env.N8N_SAAS_ASSISTANT_WEBHOOK_URL;

      const caller = supportRouter.createCaller(createCallerContext());

      await expect(
        caller.chatWithSaaSAssistant({ message: 'Hello!' })
      ).rejects.toThrow('Server misconfigured');
    });

    it('should throw when n8n chat returns an error response', async () => {
      vi.stubEnv('N8N_SAAS_ASSISTANT_WEBHOOK_URL', 'http://mock-webhook.com');

      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({ error: 'Internal error' }),
      });

      const caller = supportRouter.createCaller(createCallerContext());

      await expect(
        caller.chatWithSaaSAssistant({ message: 'Hello!' })
      ).rejects.toThrow('Failed to reach assistant');
    });

    it('should return fallback reply when n8n returns unexpected format', async () => {
      vi.stubEnv('N8N_SAAS_ASSISTANT_WEBHOOK_URL', 'http://mock-webhook.com');

      // n8n returns OK but no output field
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ someOther: 'data' }),
      });

      const caller = supportRouter.createCaller(createCallerContext());

      const result = await caller.chatWithSaaSAssistant({ message: 'Hello!' });
      expect(result).toEqual({ reply: "Sorry, I didn't get a response from the assistant." });
    });
  });
});
