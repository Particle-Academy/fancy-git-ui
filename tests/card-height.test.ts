import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** What `overflow` computes to on an element: the last declaration of every rule that names it alone. */
const overflow = (handle: string) =>
  css
    .replace(/^\s*@layer components\s*\{/, "")
    .split("}")
    .filter((block) => block.slice(0, block.indexOf("{")).split(",").some((selector) => selector.trim() === handle))
    .flatMap((block) => [...block.matchAll(/overflow:\s*([a-z]+)/g)].map((match) => match[1]))
    .at(-1);

describe("a card in a column that is shorter than it", () => {
  // `hidden` makes the card a scroll container, whose automatic minimum height
  // in a flex column is 0: it shrinks and cuts off its last rows and buttons.
  it.each([
    "[data-git-working-tree]",
    "[data-git-commit-history]",
    "[data-git-review-list]",
    "[data-git-repository-browser]",
    "[data-git-diff]",
  ])("%s keeps its height, so its end can be reached", (handle) => {
    expect(overflow(handle)).toBe("clip");
  });
});
