import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rule = (selector: string) =>
  css.split("}").find((block) => block.slice(0, block.indexOf("{")).trim() === selector)?.split("{")[1] ?? "";

describe("diff line-number spacing", () => {
  it("insets both edges without changing the inherited alignment or colours", () => {
    const numbers = rule("[data-git-line-no]");
    expect(numbers).toContain("padding-inline:.75rem");
    expect(numbers).not.toMatch(/text-align|color|background/);
  });

  it.each([
    ["unified", "[data-git-diff-line]", "calc(5ch + 1.5rem) calc(5ch + 1.5rem) minmax(max-content,1fr)"],
    ["split", '[data-git-diff-lines="split"] [data-git-diff-line]', "calc(5ch + 1.5rem) minmax(max-content,1fr)"],
  ])("reserves five digits plus both insets in %s mode", (_mode, selector, tracks) => {
    expect(rule(selector)).toContain(`grid-template-columns:${tracks}`);
  });
});
