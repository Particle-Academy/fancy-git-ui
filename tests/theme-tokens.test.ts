import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Added lines and accepted hunks were a fixed green while their red partners read
 * the danger scale, so a theme could restyle only half of a diff.
 */
const css = readFileSync("src/styles.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The stylesheet as the browser reads it: a token a host sets, else its fallback. */
const painted = (tokens: Record<string, string> = {}) =>
  css.replace(/var\((--fancy-[\w-]+),\s*([^()]+)\)/g, (_: string, name: string, fallback: string) => tokens[name] ?? fallback);

const ADDED = (c: string) => `[data-git-diff-line][data-kind="addition"] { background:color-mix(in oklab,${c} 16%,transparent); }`;
const ACCEPTED = (c: string) => `[data-git-hunk][data-hunk-status="accepted"] { box-shadow:inset .1875rem 0 0 ${c}; }`;

describe("added lines and accepted hunks follow the success scale", () => {
  it("with no token set, both are the green they always were", () => {
    expect(painted()).toContain(ADDED("#22c55e"));
    expect(painted()).toContain(ACCEPTED("#22c55e"));
  });

  it("setting --fancy-p-success-500 repaints both", () => {
    const themed = painted({ "--fancy-p-success-500": "#010203" });
    expect(themed).toContain(ADDED("#010203"));
    expect(themed).toContain(ACCEPTED("#010203"));
    expect(themed).not.toContain("#22c55e");
  });
});
