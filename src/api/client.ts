import type { Role } from "./types";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public traceId = "",
    public retryAfter?: string,
  ) {
    super(message);
  }
}
interface Tokens {
  accessToken: string;
  refreshToken: string;
  role: Role;
  expiresIn: number;
}
export interface Session {
  role: Role;
  subject: string;
}
let tokens: Tokens | null = null;
let session: Session | null = null;
let generation = 0;
let refreshing: Promise<void> | null = null;
let base = "";
const listeners = new Set<() => void>();
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getSession = () => session;
let idleMinutes = 15;
let simulatorCustomerCount = 1000;
export const getIdleMinutes = () => idleMinutes;
export const getSimulatorCustomerCount = () => simulatorCustomerCount;
function clear() {
  generation++;
  tokens = null;
  session = null;
  for (const listener of listeners) listener();
}
export async function configure() {
  const response = await fetch("/config.json", { cache: "no-store" });
  if (!response.ok)
    throw new Error("Console configuration could not be loaded.");
  const config = await response.json();
  // Same-origin API only; do not send credentials to a runtime-configured external host.
  if (
    typeof config.apiBase !== "string" ||
    (config.apiBase !== "" && !/^\/(?!\/)[A-Za-z0-9/_-]*$/.test(config.apiBase))
  )
    throw new Error("Invalid API configuration.");
  if (Number.isInteger(config.simulatorCustomerCount) && config.simulatorCustomerCount >= 1 && config.simulatorCustomerCount <= 1000)
    simulatorCustomerCount = config.simulatorCustomerCount;
  base = config.apiBase.replace(/\/$/, "");
  if (
    Number.isFinite(config.idleMinutes) &&
    config.idleMinutes >= 1 &&
    config.idleMinutes <= 60
  )
    idleMinutes = config.idleMinutes;
}
async function decode(response: Response) {
  const data =
    response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(
      response.status,
      data?.message || "The request could not be completed.",
      data?.traceId || response.headers.get("X-Trace-Id") || "",
      response.headers.get("Retry-After") || undefined,
    );
  return data;
}
async function raw(path: string, body: unknown) {
  return decode(
    await fetch(base + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Trace-Id": crypto.randomUUID(),
      },
      body: JSON.stringify(body),
    }),
  );
}
export async function login(email: string, password: string) {
  const epoch = ++generation;
  const value: Tokens = await raw("/api/v1/auth/login", { email, password });
  if (epoch !== generation) return;
  if (!["ADMIN", "ANALYST"].includes(value.role))
    throw new ApiError(
      403,
      "This console is available to administrators and analysts.",
    );
  const encoded = value.accessToken
    .split(".")[1]
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const claims = JSON.parse(atob(encoded)); // Display identity only; every API independently verifies JWTs.
  tokens = value;
  session = { role: value.role, subject: String(claims.sub) };
  for (const listener of listeners) listener();
}
async function refresh() {
  if (refreshing) return refreshing;
  if (!tokens) throw new ApiError(401, "Sign in to continue.");
  const epoch = generation;
  const refreshToken = tokens.refreshToken;
  refreshing = (async () => {
    try {
      const value: Tokens = await raw("/api/v1/auth/refresh", { refreshToken });
      if (epoch !== generation) throw new ApiError(401, "Session ended.");
      if (value.role !== session?.role)
        throw new ApiError(401, "Your role changed. Sign in again.");
      tokens = value;
    } catch (error) {
      if (epoch === generation) clear();
      throw error;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  if (!tokens) throw new ApiError(401, "Sign in to continue.");
  const epoch = generation;
  const send = (token: string) =>
    fetch(base + path, {
      method: options.method || "GET",
      signal: options.signal,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        "X-Trace-Id": crypto.randomUUID(),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  const original = tokens.accessToken;
  let response = await send(original);
  if (response.status === 401) {
    if (epoch !== generation) throw new ApiError(401, "Session ended.");
    if (tokens?.accessToken === original) await refresh();
    if (!tokens || epoch !== generation)
      throw new ApiError(401, "Sign in to continue.");
    response = await send(tokens.accessToken);
  }
  if (epoch !== generation) throw new ApiError(401, "Session ended.");
  if (response.status === 401) clear();
  if (response.status === 403) window.dispatchEvent(new Event("api-forbidden"));
  return decode(response);
}
export async function logout() {
  const value = tokens;
  try {
    if (value)
      await api("/api/v1/auth/logout", {
        method: "POST",
        body: { refreshToken: value.refreshToken },
      });
  } finally {
    clear();
  }
}
