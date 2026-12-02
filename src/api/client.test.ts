import { beforeEach, describe, it, expect, vi } from "vitest";
const token = (name: string) =>
  `${name}.${btoa(JSON.stringify({ sub: "1" }))}.signature`;
const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
describe("in-memory session refresh", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });
  it("rotates once for concurrent 401s and replays with the new access token", async () => {
    let rotations = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string, options: RequestInit) => {
        if (path.endsWith("/login"))
          return response({
            accessToken: token("old"),
            refreshToken: "r1",
            role: "ADMIN",
          });
        if (path.endsWith("/refresh")) {
          rotations++;
          await new Promise((r) => setTimeout(r, 15));
          return response({
            accessToken: token("new"),
            refreshToken: "r2",
            role: "ADMIN",
          });
        }
        return options.headers &&
          new Headers(options.headers).get("Authorization") ===
            "Bearer " + token("new")
          ? response({ ok: true })
          : response({}, 401);
      }),
    );
    const client = await import("./client");
    await client.login("admin", "password");
    const results = await Promise.all([
      client.api("/api/data"),
      client.api("/api/data"),
    ]);
    expect(rotations).toBe(1);
    expect(results).toEqual([{ ok: true }, { ok: true }]);
  });
  it("does not resurrect a session when refresh completes after logout", async () => {
    let finish: (value: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) => {
        if (path.endsWith("/login"))
          return response({
            accessToken: token("old"),
            refreshToken: "r1",
            role: "ADMIN",
          });
        if (path.endsWith("/refresh"))
          return new Promise<Response>((r) => {
            finish = r;
          });
        if (path.endsWith("/logout"))
          return new Response(null, { status: 204 });
        return response({}, 401);
      }),
    );
    const client = await import("./client");
    await client.login("admin", "password");
    const pending = client.api("/api/data").catch((e) => e);
    await new Promise((r) => setTimeout(r, 5));
    await client.logout();
    finish(
      response({
        accessToken: token("new"),
        refreshToken: "r2",
        role: "ADMIN",
      }),
    );
    expect(((await pending) as { status: number }).status).toBe(401);
    expect(client.getSession()).toBe(null);
  });
});
