import { expect, test } from "bun:test";

import { checkTheme, themeBlocks, type Theme } from "./themes.js";

const tokens = new Map([
  ["background", "oklch(0.175 0.006 270)"],
  ["border", "oklch(0.305 0.008 270)"],
]);
const good: Theme = {
  name: "test",
  label: "Test",
  description: "A test.",
  primary: "oklch(0.7 0.1 258)",
  primaryForeground: "oklch(0.16 0.014 258)",
  accent: "oklch(0.26 0.03 258)",
  accentForeground: "oklch(0.88 0.038 258)",
};
const check = (change: object) => checkTheme("test.json", { ...good, ...change } as Theme, tokens).join("\n");

test("accepts a valid theme", () => {
  expect(check({})).toBe("");
  expect(check({ gradient: { dark: "#000", bright: "#fff" }, tokens: { border: "#333" } })).toBe("");
});

test("rejects missing and unknown fields", () => {
  expect(check({ label: undefined })).toContain('"label" is missing');
  expect(check({ primry: "#fff" })).toContain('"primry" is not a theme field');
  expect(check({ name: "other" })).toContain("but the file is test.json");
});

test("rejects values that are not colours", () => {
  expect(check({ primary: "blurple" })).toContain('"primary" is not a colour');
  expect(check({ primary: "#fff; } body { display: none" })).toContain('"primary" is not a colour');
  expect(check({ primary: "#ffffff80" })).toContain("must not be see-through");
  expect(check({ gradient: { dark: "#000" } })).toContain('"gradient.bright" is not a colour');
  expect(check({ tokens: { boarder: "#333" } })).toContain('"tokens.boarder" is not a colour in tokens.css');
});

test("rejects text that is hard to read", () => {
  const red = { primary: "oklch(0.575 0.217 21.6)", primaryForeground: "oklch(0.985 0.006 20)" };
  expect(check({ primaryForeground: "#ffffff" })).toContain("primaryForeground on primary is");
  expect(check(red)).toContain("set primaryText");
  expect(check({ ...red, primaryText: "#ff4258" })).toBe("");
  expect(check({ tokens: { background: "#777777" } })).toContain("as text on the background");
});

test("a token one theme changes is put back by the others", () => {
  const blocks = themeBlocks([good, { ...good, name: "other", tokens: { border: "#333" } }], tokens);
  expect(blocks.get("other")).toContain("--ui-border: #333;");
  expect(blocks.get("test")).toContain("--ui-border: oklch(0.305 0.008 270);");
});
