import { beforeEach, describe, it, expect, vi } from "vitest";

const load = async (config: unknown) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(config), { status: 200 })),
  );
  const client = await import("./client");
  await client.configure();
  return client;
};

describe("runtime configuration", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it("gives the configured values to the code that reads them later", async () => {
    const client = await load({
      apiBase: "",
      idleMinutes: 5,
      simulatorCustomerCount: 3,
    });
    expect(client.getIdleMinutes()).toBe(5);
    expect(client.getSimulatorCustomerCount()).toBe(3);
  });

  it("keeps the defaults when a value is out of range", async () => {
    const client = await load({
      apiBase: "",
      idleMinutes: 600,
      simulatorCustomerCount: 0,
    });
    expect(client.getIdleMinutes()).toBe(15);
    expect(client.getSimulatorCustomerCount()).toBe(1000);
  });
});
