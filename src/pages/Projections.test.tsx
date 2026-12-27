import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Projections, { FIGURE } from "./Projections";

describe("Projections page", () => {
  const html = renderToStaticMarkup(<Projections />);

  it("says that frauds are over-represented, with both ratios", () => {
    expect(html).toContain("frauds are over-represented");
    expect(html).toContain("1 fraud for 50");
    expect(html).toContain("1 in");
    expect(html).toContain("580");
    expect(html).toContain("not prevalence");
  });

  it("shows the figure from the same origin, with a text alternative", () => {
    expect(FIGURE.startsWith("/")).toBe(true);
    expect(html).toContain(`src="${FIGURE}"`);
    expect(html).toMatch(/alt="Three scatter plots[^"]+"/);
  });

  it("warns that V1 to V28 are already principal components", () => {
    expect(html).toContain("already principal components");
  });
});
