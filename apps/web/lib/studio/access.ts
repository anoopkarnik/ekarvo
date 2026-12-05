import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AudienceTrack, DemoPersonaRole } from "./scenarios";

export const STUDIO_COOKIE_NAME = "ekarvo_studio_session";
export const SYNTHETIC_TENANT_SCOPE = "synthetic:meridian-healthcare" as const;

export interface StudioInvitePayload {
  readonly id: string;
  readonly prospectName: string;
  readonly audience: AudienceTrack;
  readonly allowedPersonas: readonly DemoPersonaRole[];
  readonly issuedBy: string;
  readonly issuedAt: number;
  readonly expiresAt: number;
  readonly tenantScope: typeof SYNTHETIC_TENANT_SCOPE;
}

export interface StudioLinkRecord extends StudioInvitePayload {
  readonly revokedAt: number | null;
}

export type VerifyStudioResult =
  | { ok: true; payload: StudioInvitePayload }
  | {
      ok: false;
      reason:
        | "missing_token"
        | "malformed"
        | "invalid_signature"
        | "expired"
        | "revoked"
        | "invalid_scope";
    };

type StudioStoreState = {
  links: Map<string, StudioLinkRecord>;
  revokedIds: Set<string>;
};

const globalStoreKey = "__ekarvoStudioStore__";

function storeFilePath() {
  return (
    process.env.EKARVO_STUDIO_STORE_PATH ||
    path.join(os.tmpdir(), "ekarvo-experience-studio-links.json")
  );
}

function readDiskStore(): { links: StudioLinkRecord[]; revokedIds: string[] } {
  try {
    const file = storeFilePath();
    if (!fs.existsSync(file)) return { links: [], revokedIds: [] };
    const parsed = JSON.parse(fs.readFileSync(file, "utf-8"));
    return {
      links: Array.isArray(parsed.links) ? parsed.links : [],
      revokedIds: Array.isArray(parsed.revokedIds) ? parsed.revokedIds : [],
    };
  } catch {
    return { links: [], revokedIds: [] };
  }
}

function writeDiskStore(state: StudioStoreState) {
  try {
    const payload = {
      links: Array.from(state.links.values()),
      revokedIds: Array.from(state.revokedIds),
    };
    fs.writeFileSync(storeFilePath(), JSON.stringify(payload), {
      mode: 0o600,
    });
  } catch {
    // Non-fatal in read-only test runners; memory state stays authoritative per process.
  }
}

function getStore(): StudioStoreState {
  const g = globalThis as Record<string, unknown>;
  if (!g[globalStoreKey]) {
    const disk = readDiskStore();
    const links = new Map<string, StudioLinkRecord>();
    for (const row of disk.links) links.set(row.id, row);
    const revokedIds = new Set<string>(disk.revokedIds);
    g[globalStoreKey] = { links, revokedIds } satisfies StudioStoreState;
  }
  return g[globalStoreKey] as StudioStoreState;
}

function getSigningSecret(): string {
  const configured =
    process.env.STUDIO_DEMO_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    process.env.AUTH_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "STUDIO_DEMO_SECRET or AUTH_SECRET must be set in production to sign demo sessions.",
    );
  }
  return "ekarvo-local-dev-studio-hmac-secret-do-not-use-in-prod";
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod ? padded + "=".repeat(4 - mod) : padded;
  return Buffer.from(normalized, "base64").toString("utf-8");
}

function signBody(encodedBody: string): string {
  return base64UrlEncode(
    crypto.createHmac("sha256", getSigningSecret()).update(encodedBody).digest(),
  );
}

/**
 * Mints a short-lived, cryptographically signed Experience Studio invitation.
 * Always locked strictly to the synthetic Meridian Healthcare tenant scope.
 */
export function issueStudioInvite(input: {
  prospectName: string;
  audience: AudienceTrack;
  allowedPersonas: readonly DemoPersonaRole[];
  issuedBy: string;
  ttlMinutes?: number;
  now?: number;
}): { token: string; record: StudioLinkRecord } {
  const now = input.now ?? Date.now();
  const ttlMs = Math.min(Math.max(input.ttlMinutes ?? 120, 5), 7 * 24 * 60) * 60_000;
  const payload: StudioInvitePayload = {
    id: crypto.randomUUID(),
    prospectName: input.prospectName.trim().slice(0, 120),
    audience: input.audience,
    allowedPersonas: Array.from(new Set(input.allowedPersonas)),
    issuedBy: input.issuedBy,
    issuedAt: now,
    expiresAt: now + ttlMs,
    tenantScope: SYNTHETIC_TENANT_SCOPE,
  };

  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = signBody(encoded);
  const token = `${encoded}.${sig}`;

  const record: StudioLinkRecord = { ...payload, revokedAt: null };
  const store = getStore();
  store.links.set(record.id, record);
  writeDiskStore(store);
  return { token, record };
}

/** Verifies signature, expiration, tenant isolation scope, and revocation state. */
export function verifyStudioToken(
  token: string | undefined | null,
  now = Date.now(),
): VerifyStudioResult {
  if (!token || typeof token !== "string") {
    return { ok: false, reason: "missing_token" };
  }
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: "malformed" };
  }

  const [encodedBody, providedSig] = parts;
  const expectedSig = signBody(encodedBody);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: "invalid_signature" };
  }

  let parsed: StudioInvitePayload;
  try {
    parsed = JSON.parse(base64UrlDecode(encodedBody));
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (parsed.tenantScope !== SYNTHETIC_TENANT_SCOPE) {
    return { ok: false, reason: "invalid_scope" };
  }
  if (!parsed.expiresAt || parsed.expiresAt <= now) {
    return { ok: false, reason: "expired" };
  }

  const store = getStore();
  // Re-sync from disk when checking revocation so multi-worker dev servers observe revocations immediately.
  const disk = readDiskStore();
  for (const id of disk.revokedIds) store.revokedIds.add(id);

  if (store.revokedIds.has(parsed.id)) {
    return { ok: false, reason: "revoked" };
  }

  return { ok: true, payload: parsed };
}

/** Immediately revokes an Experience Studio link by ID. */
export function revokeStudioLink(id: string, now = Date.now()): StudioLinkRecord | null {
  const store = getStore();
  const disk = readDiskStore();
  for (const row of disk.links) {
    if (!store.links.has(row.id)) store.links.set(row.id, row);
  }
  for (const rId of disk.revokedIds) store.revokedIds.add(rId);

  store.revokedIds.add(id);
  const existing = store.links.get(id);
  const updated = existing ? { ...existing, revokedAt: now } : null;
  if (updated) store.links.set(id, updated);
  writeDiskStore(store);
  return updated;
}

/** Lists all active and revoked links issued for Experience Studio governance. */
export function listStudioLinks(): StudioLinkRecord[] {
  const store = getStore();
  const disk = readDiskStore();
  for (const row of disk.links) store.links.set(row.id, row);
  for (const rId of disk.revokedIds) {
    store.revokedIds.add(rId);
    const existing = store.links.get(rId);
    if (existing && !existing.revokedAt) {
      store.links.set(rId, { ...existing, revokedAt: Date.now() });
    }
  }
  return Array.from(store.links.values()).sort((x, y) => y.issuedAt - x.issuedAt);
}

/** Checks whether a requested persona lens is permitted under the active demo session. */
export function isPersonaAllowedInSession(
  session: StudioInvitePayload,
  requested: DemoPersonaRole,
): boolean {
  return session.allowedPersonas.includes(requested);
}
