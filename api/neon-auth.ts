/**
 * Forwards /neon-auth/* to Neon Auth, so the sign-in cookie belongs to this
 * site. A plain rewrite in vercel.json can't do it: Vercel adds an
 * x-forwarded-host header to those, and Neon Auth refuses any it doesn't know.
 */
const PREFIX = "/neon-auth/";
const PATH_PARAM = "__path";

const DROPPED_REQUEST_HEADERS = [
  "host",
  "connection",
  "content-length",
  "transfer-encoding",
  "accept-encoding",
  "forwarded",
  "x-forwarded-host",
];
// fetch has already decoded the body, so these no longer describe it.
const DROPPED_RESPONSE_HEADERS = ["content-encoding", "content-length", "transfer-encoding", "connection"];

function authBase(databaseUrl: string): string {
  const { hostname, pathname } = new URL(databaseUrl);
  const [endpoint, ...rest] = hostname.split(".");
  return `https://${endpoint}.neonauth.${rest.join(".")}${pathname.replace(/\/$/, "")}/auth/`;
}

function targetUrl(requestUrl: string, base: string): URL | null {
  const url = new URL(requestUrl);
  const path = url.pathname.startsWith(PREFIX)
    ? url.pathname.slice(PREFIX.length)
    : (url.searchParams.get(PATH_PARAM) ?? "");
  url.searchParams.delete(PATH_PARAM);

  const target = new URL(base);
  target.pathname += path;
  target.search = url.searchParams.toString();
  // "../" in the path must not reach anything outside Neon Auth.
  return target.href.startsWith(base) ? target : null;
}

async function forward(request: Request): Promise<Response> {
  const databaseUrl = process.env.VITE_NEON_DATABASE_URL;
  if (!databaseUrl) return Response.json({ error: "Accounts aren't set up on this site." }, { status: 404 });

  const target = targetUrl(request.url, authBase(databaseUrl));
  if (!target) return Response.json({ error: "Not found" }, { status: 404 });

  const headers = new Headers(request.headers);
  for (const name of [...headers.keys()]) {
    if (DROPPED_REQUEST_HEADERS.includes(name) || name.startsWith("x-vercel-")) headers.delete(name);
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.arrayBuffer(),
      // The browser has to follow redirects itself, or it misses the cookie.
      redirect: "manual",
    });
  } catch {
    return Response.json({ error: "Sign-in is unavailable right now." }, { status: 502 });
  }

  const responseHeaders = new Headers(upstream.headers);
  for (const name of DROPPED_RESPONSE_HEADERS) responseHeaders.delete(name);
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export const GET = forward;
export const POST = forward;
