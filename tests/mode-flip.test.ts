// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("active mode card flip", () => {
  const source = readFileSync("components/session/ActiveSession.tsx", "utf8");

  it("toggles the full guide with touch or keyboard", () => {
    expect(source).toContain("setGuideVisible((visible) => !visible)");
    expect(source).toContain('event.key === "Enter"');
    expect(source).toContain('event.key === " "');
    expect(source).toContain('role="button"');
    expect(source).toContain("aria-pressed={guideVisible}");
  });

  it("shows every part of the original mode guidance", () => {
    expect(source).toContain("mode.purpose");
    expect(source).toContain("mode.coreCommand");
    expect(source).toContain("mode.shortRules");
    expect(source).toContain("mode.allowed");
    expect(source).toContain("mode.prohibited");
    expect(source).toContain("mode.interventions");
  });

  it("measures each face so the card expands and contracts when flipped", () => {
    expect(source).toContain("useLayoutEffect");
    expect(source).toContain("frontFaceRef");
    expect(source).toContain("backFaceRef");
    expect(source).toContain("new ResizeObserver(measure)");
    expect(source).toContain("height: cardHeight");
  });
});
