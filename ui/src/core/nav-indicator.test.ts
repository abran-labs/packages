import { expect, test } from "bun:test";

import { isNavLinkActive } from "./nav-indicator.js";

test("the home link matches only the home page", () => {
  expect(isNavLinkActive("/", { href: "/" })).toBe(true);
  expect(isNavLinkActive("/docs/", { href: "/" })).toBe(false);
});

test("a link matches its page and the pages below it, with or without a slash", () => {
  expect(isNavLinkActive("/docs", { href: "/docs/" })).toBe(true);
  expect(isNavLinkActive("/docs/start/", { href: "/docs" })).toBe(true);
  expect(isNavLinkActive("/docs-old/", { href: "/docs/" })).toBe(false);
});

test("an exact link does not match the pages below it", () => {
  expect(isNavLinkActive("/dashboard/123", { href: "/dashboard", exact: true })).toBe(false);
});
