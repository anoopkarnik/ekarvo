const DEFAULT_AUTH_COOKIE_PREFIX = "better-auth";

const normalizeCookiePrefix = (value?: string | null) => {
  if (!value) return undefined;

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || undefined;
};

// WebKit drops Secure cookies on plain HTTP. Give the loopback-only preview
// its own cookie names so it never collides with another app on localhost.
export const localPulsePreview =
  process.env.NODE_ENV === "development" &&
  process.env.PULSE_LOCAL_PREVIEW === "true" &&
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(process.env.NEXT_PUBLIC_URL ?? "");

export const authCookiePrefix = localPulsePreview
  ? "orbit-preview"
  : normalizeCookiePrefix(process.env.NEXT_PUBLIC_SAAS_NAME) || DEFAULT_AUTH_COOKIE_PREFIX;

export const authSessionCookieName = `${authCookiePrefix}.session_token`;
export const secureAuthSessionCookieName = `__Secure-${authSessionCookieName}`;
