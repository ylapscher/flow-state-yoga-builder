import { createClient } from "@neon/neon-js";

/**
 * Auth goes through this app's own address (see api/neon-auth.ts and vite.config.ts)
 * so the sign-in cookie is first-party. Safari blocks it otherwise, and people
 * would be signed out on every reload.
 */
const AUTH_PATH = "/neon-auth";

function dataApiUrl(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  const [endpoint, ...rest] = url.hostname.split(".");
  return `https://${endpoint}.apirest.${rest.join(".")}${url.pathname.replace(/\/$/, "")}/rest/v1`;
}

function connect(databaseUrl: string) {
  return createClient({
    auth: { url: `${window.location.origin}${AUTH_PATH}`, allowAnonymous: true },
    dataApi: { url: dataApiUrl(databaseUrl) },
  });
}

const databaseUrl = import.meta.env.VITE_NEON_DATABASE_URL;

/** Null when no backend is configured. Building and practicing still work. */
export const neon = databaseUrl ? connect(databaseUrl) : null;
export const accountsEnabled = neon !== null;

export function requireNeon() {
  if (!neon) throw new Error("Accounts aren't set up on this site yet.");
  return neon;
}
