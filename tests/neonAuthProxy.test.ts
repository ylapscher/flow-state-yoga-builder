import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET, POST } from "../api/neon-auth";

const SITE = "https://yoga.example";
const NEON = "https://ep-one.neonauth.c-1.us-east-1.aws.neon.tech/neondb/auth";
const fetchMock = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>();

beforeEach(() => {
  vi.stubEnv("VITE_NEON_DATABASE_URL", "https://ep-one.c-1.us-east-1.aws.neon.tech/neondb");
  vi.stubGlobal("fetch", fetchMock.mockReset().mockImplementation(async () => new Response("null")));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const sentTo = () => String(fetchMock.mock.calls[0][0]);
const sentHeaders = () => fetchMock.mock.calls[0][1].headers as Headers;

test("reaches the same Neon address whichever form of the URL Vercel passes", async () => {
  for (const url of ["/neon-auth/magic-link/verify?token=a", "/api/neon-auth?__path=magic-link/verify&token=a"]) {
    fetchMock.mockClear();
    await GET(new Request(SITE + url));
    expect(sentTo()).toBe(`${NEON}/magic-link/verify?token=a`);
  }
});

test("hides the header Neon refuses and keeps the ones sign-in needs", async () => {
  await GET(
    new Request(`${SITE}/neon-auth/get-session`, {
      headers: { "x-forwarded-host": "yoga.example", "x-vercel-id": "x", cookie: "session=1", origin: SITE },
    }),
  );
  expect(sentHeaders().has("x-forwarded-host")).toBe(false);
  expect(sentHeaders().has("x-vercel-id")).toBe(false);
  expect(sentHeaders().get("cookie")).toBe("session=1");
  expect(sentHeaders().get("origin")).toBe(SITE);
});

test("passes the body on", async () => {
  await POST(new Request(`${SITE}/neon-auth/sign-in/magic-link`, { method: "POST", body: '{"email":"a@example.com"}' }));
  const { method, body } = fetchMock.mock.calls[0][1];
  expect(method).toBe("POST");
  expect(new TextDecoder().decode(body as ArrayBuffer)).toBe('{"email":"a@example.com"}');
});

test("hands redirects and every cookie back to the browser", async () => {
  const headers = new Headers({ location: `${SITE}/flows` });
  headers.append("set-cookie", "session=1; Secure");
  headers.append("set-cookie", "cache=2; Secure");
  fetchMock.mockResolvedValue(new Response(null, { status: 302, headers }));

  const response = await GET(new Request(`${SITE}/neon-auth/magic-link/verify?token=a`));
  expect(fetchMock.mock.calls[0][1].redirect).toBe("manual");
  expect(response.status).toBe(302);
  expect(response.headers.get("location")).toBe(`${SITE}/flows`);
  expect(response.headers.getSetCookie()).toEqual(["session=1; Secure", "cache=2; Secure"]);
});

test("can't be steered outside Neon Auth", async () => {
  const response = await GET(new Request(`${SITE}/api/neon-auth?__path=../../other`));
  expect(response.status).toBe(404);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("does nothing when the site has no accounts", async () => {
  vi.stubEnv("VITE_NEON_DATABASE_URL", "");
  expect((await GET(new Request(`${SITE}/neon-auth/get-session`))).status).toBe(404);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("says so when Neon can't be reached", async () => {
  fetchMock.mockRejectedValue(new Error("offline"));
  expect((await GET(new Request(`${SITE}/neon-auth/get-session`))).status).toBe(502);
});
