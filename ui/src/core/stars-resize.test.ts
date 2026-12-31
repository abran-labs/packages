import { expect, test } from "bun:test";

import { shouldRegenerateStarField } from "./stars-resize.js";

const phone = { devicePixelRatio: 3, hasStars: true, height: 720, width: 390 };
const desktop = { devicePixelRatio: 2, hasStars: true, height: 720, width: 1200 };

test("keeps the stars when a phone browser shows or hides its bars", () => {
  expect(shouldRegenerateStarField(phone, { ...phone, height: 812 }, "coarse")).toBe(false);
});

test("makes new stars when a phone's height changes by more than its browser bars", () => {
  expect(shouldRegenerateStarField(phone, { ...phone, height: 500 }, "coarse")).toBe(true);
});

test("makes new stars when a desktop window's height changes", () => {
  expect(shouldRegenerateStarField(desktop, { ...desktop, height: 812 }, "fine")).toBe(true);
});

test("makes new stars when the width changes", () => {
  expect(shouldRegenerateStarField(phone, { ...phone, width: 430 }, "coarse")).toBe(true);
});

test("makes new stars when the pixel ratio changes", () => {
  expect(shouldRegenerateStarField(phone, { ...phone, devicePixelRatio: 2 }, "coarse")).toBe(true);
});

test("makes the first stars", () => {
  expect(shouldRegenerateStarField({ ...phone, hasStars: false, height: 0, width: 0 }, phone, "coarse")).toBe(true);
});
