import type { ReactElement } from "react";
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const auth = vi.hoisted(() => ({ session: null as object | null }));
vi.mock("../auth/Auth", () => ({ useSession: () => auth.session }));

import Customers from "./Customers";
import Login from "./Login";
import Rules from "./Rules";
import Simulator from "./Simulator";
import Transactions from "./Transactions";

const render = (page: ReactElement) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  );

// The button that sends each form, by its text: it must say so itself.
const submits = (html: string, text: string) =>
  [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].filter(
    ([, attributes, content]) =>
      content.includes(text) && attributes.includes('type="submit"'),
  ).length;

describe("form buttons", () => {
  it.each([
    ["Find customer", <Customers />],
    ["Open workspace", <Login />],
    ["Publish rules", <Rules />],
    ["Start execution", <Simulator />],
    ["Submit transaction", <Simulator />],
    ["Apply filter", <Transactions />],
  ])("%s submits its form", (text, page) => {
    // the login page redirects when a session exists, the others need one
    auth.session =
      text === "Open workspace" ? null : { role: "ADMIN", subject: "1" };
    expect(submits(render(page), text)).toBe(1);
  });
});
