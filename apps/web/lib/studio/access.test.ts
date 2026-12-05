// @vitest-environment node
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  SYNTHETIC_TENANT_SCOPE,
  isPersonaAllowedInSession,
  issueStudioInvite,
  listStudioLinks,
  revokeStudioLink,
  verifyStudioToken,
} from "./access";

describe("Experience Studio short-lived signed demo access", () => {
  const testStore = path.join(os.tmpdir(), "ekarvo-studio-test-store.json");

  beforeEach(() => {
    process.env.EKARVO_STUDIO_STORE_PATH = testStore;
    if (fs.existsSync(testStore)) fs.unlinkSync(testStore);
    delete (globalThis as Record<string, unknown>).__ekarvoStudioStore__;
  });

  it("issues and verifies a strictly synthetic-scoped HMAC invite token", () => {
    const now = 1_800_000_000_000;
    const { token, record } = issueStudioInvite({
      prospectName: "Northwind Health",
      audience: "COO",
      allowedPersonas: ["OPS_DIRECTOR", "SUPERVISOR"],
      issuedBy: "presenter@ekarvo.ai",
      ttlMinutes: 60,
      now,
    });

    const verified = verifyStudioToken(token, now + 60_000);
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.payload.id).toBe(record.id);
      expect(verified.payload.tenantScope).toBe(SYNTHETIC_TENANT_SCOPE);
      expect(verified.payload.audience).toBe("COO");
      expect(isPersonaAllowedInSession(verified.payload, "OPS_DIRECTOR")).toBe(true);
      expect(isPersonaAllowedInSession(verified.payload, "FINANCE_CONTROLLER")).toBe(false);
    }
  });

  it("rejects tampered tokens and invalid signatures immediately", () => {
    const { token } = issueStudioInvite({
      prospectName: "Contoso",
      audience: "CEO",
      allowedPersonas: ["OPS_DIRECTOR"],
      issuedBy: "presenter@ekarvo.ai",
    });

    const [body, sig] = token.split(".");
    const tamperedBody = Buffer.from(
      JSON.stringify({
        id: "hacked",
        tenantScope: "customer:live-prod-org",
        expiresAt: Date.now() + 9999999,
      }),
    )
      .toString("base64url");

    expect(verifyStudioToken(`${tamperedBody}.${sig}`).ok).toBe(false);
    expect(verifyStudioToken(`${body}.wrongsig`).ok).toBe(false);
  });

  it("rejects expired invitations", () => {
    const now = 1_800_000_000_000;
    const { token } = issueStudioInvite({
      prospectName: "Expired Prospect",
      audience: "CFO",
      allowedPersonas: ["FINANCE_CONTROLLER"],
      issuedBy: "presenter@ekarvo.ai",
      ttlMinutes: 15,
      now,
    });

    const check = verifyStudioToken(token, now + 16 * 60_000);
    expect(check).toEqual({ ok: false, reason: "expired" });
  });

  it("revokes an active invite immediately even before expiration", () => {
    const now = 1_800_000_000_000;
    const { token, record } = issueStudioInvite({
      prospectName: "Revoked Prospect",
      audience: "CIO",
      allowedPersonas: ["OPS_DIRECTOR"],
      issuedBy: "presenter@ekarvo.ai",
      ttlMinutes: 120,
      now,
    });

    expect(verifyStudioToken(token, now + 1000).ok).toBe(true);
    const revoked = revokeStudioLink(record.id, now + 2000);
    expect(revoked?.revokedAt).toBe(now + 2000);
    expect(verifyStudioToken(token, now + 3000)).toEqual({
      ok: false,
      reason: "revoked",
    });
    expect(listStudioLinks()[0]?.revokedAt).toBe(now + 2000);
  });
});
