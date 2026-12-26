import type { Page, Route } from "@playwright/test";

/**
 * Stands in for Neon in the browser tests: enough of the auth and Data API to
 * run the real client code. Access rules are NOT tested here. db/test.sh does
 * that against a real Postgres.
 */
export class FakeNeon {
  signedIn = false;
  linkRequests: { email: string; callbackURL: string; errorCallbackURL: string }[] = [];
  flows: Record<string, unknown>[] = [];
  sessions: Record<string, unknown>[] = [];
  failWrites = false;

  async attach(page: Page) {
    await page.route("**/neon-auth/**", (r) => this.auth(r));
    await page.route("https://ep-test.apirest.us-east-2.aws.neon.tech/**", (r) => this.data(r));
  }

  private token(role: string) {
    const part = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
    const exp = Math.floor(Date.now() / 1000) + 900;
    return `${part({ alg: "none" })}.${part({ sub: "user-1", role, exp })}.x`;
  }

  private async auth(route: Route) {
    const path = new URL(route.request().url()).pathname.replace("/neon-auth", "");
    const json = (body: unknown, status = 200) => route.fulfill({ status, json: body });
    if (path === "/sign-in/magic-link") {
      this.linkRequests.push(route.request().postDataJSON());
      return json({ status: true });
    }
    if (path === "/sign-out") { this.signedIn = false; return json({ success: true }); }
    if (path === "/token/anonymous") return json({ token: this.token("anonymous"), expires_at: Math.floor(Date.now() / 1000) + 900 });
    if (path === "/token") return this.signedIn ? json({ token: this.token("authenticated") }) : json({}, 401);
    if (path === "/get-session") {
      if (!this.signedIn) return json(null);
      const now = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 864e5).toISOString();
      return json({
        session: { id: "s1", userId: "user-1", token: this.token("authenticated"), createdAt: now, updatedAt: now, expiresAt },
        user: { id: "user-1", email: "sam@example.com", name: "", emailVerified: true, createdAt: now, updatedAt: now },
      });
    }
    return json({ message: `Unhandled ${path}` }, 404);
  }

  private async data(route: Route) {
    const request = route.request();
    const headers = {
      "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*",
    };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const url = new URL(request.url());
    const table = url.pathname.split("/rest/v1/")[1];
    const id = url.searchParams.get("id")?.replace("eq.", "");
    const body = request.postDataJSON();
    const single = request.headers()["accept"]?.includes("vnd.pgrst.object");
    const json = (value: unknown, status = 200) => route.fulfill({ status, headers, json: value });
    const rows = (list: unknown[]) => json(single ? list[0] ?? null : list);

    if (table === "rpc/get_shared_flow") {
      return json(this.flows.find((f) => f.share_token === body.token) ?? null);
    }
    if (!this.signedIn) return json({ message: "permission denied" }, 403);
    if (table === "rpc/set_flow_sharing") {
      const flow = this.flows.find((f) => f.id === body.flow_id)!;
      flow.share_token = body.enabled ? "a".repeat(32) : null;
      return json(flow.share_token);
    }
    if (request.method() !== "GET" && this.failWrites) return json({ message: "offline" }, 500);
    if (table === "practice_sessions") {
      if (request.method() === "GET") return json(this.sessions);
      this.sessions.unshift({ id: `p${this.sessions.length}`, completed_at: new Date().toISOString(), ...body });
      return route.fulfill({ status: 201, headers });
    }
    if (request.method() === "POST") {
      const row = { id: `00000000-0000-4000-8000-00000000000${this.flows.length}`, share_token: null, updated_at: new Date().toISOString(), ...body };
      this.flows.unshift(row);
      return rows([row]);
    }
    const found = this.flows.filter((f) => !id || f.id === id);
    if (request.method() === "PATCH") found.forEach((f) => Object.assign(f, body));
    if (request.method() === "DELETE") this.flows = this.flows.filter((f) => !found.includes(f));
    return rows(found);
  }
}
