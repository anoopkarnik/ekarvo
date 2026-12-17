/** Validates that live integration tests only run against an isolated local PostgreSQL database. */
export function requireDisposablePulseDatabase(
  rawUrl = process.env.DATABASE_URL ?? "",
): URL {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error(
      "Pulse live integration tests require a valid local PostgreSQL DATABASE_URL.",
    );
  }
  const host = url.hostname.toLowerCase();
  const isLocalHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(
    host,
  );
  const isDisposableName = /^\/(?:pulse|pul63|pul66)[a-z0-9_-]*$/i.test(
    url.pathname,
  );
  const looksProduction = /prod/i.test(url.pathname) || /prod/i.test(host);
  if (!isLocalHost || !isDisposableName || looksProduction) {
    throw new Error(
      `Refusing non-disposable database target (${url.hostname}${url.pathname}). Use a local disposable pulse*/pul63*/pul66* PostgreSQL database.`,
    );
  }
  return url;
}
