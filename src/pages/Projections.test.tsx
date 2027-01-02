import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Projections, { FIGURES } from "./Projections";

describe("Projections page", () => {
  const html = renderToStaticMarkup(<Projections />);

  it("says that frauds are over-represented, and where the real ratio comes from", () => {
    expect(html).toContain("frauds are over-represented");
    expect(html).toContain("1 fraud for 50");
    expect(html).toMatch(/1 in\s+580 in the original ULB/);
    expect(html).toContain("not prevalence");
  });

  it("shows the three figures of the research report", () => {
    expect(FIGURES.map((figure) => figure.title)).toEqual([
      "Class separation",
      "Model errors",
      "Risk score",
    ]);
  });

  it.each(FIGURES)("$title: same origin, text alternative", ({ src, alt }) => {
    expect(src.startsWith("/visualizations/")).toBe(true);
    expect(html).toContain(`src="${src}"`);
    expect(html).toContain(`alt="${alt}"`);
  });

  it("warns that V1 to V28 are already principal components", () => {
    expect(html).toContain("already principal components");
  });
});
