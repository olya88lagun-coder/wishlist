import { expect, test } from "vitest";
import { getDesignCheckoutPrice, isUnsavedSelection } from "./design-state";

test("a purchased colour that differs from the saved one is unsaved", () => {
  expect(isUnsavedSelection("children-pink", "children", true)).toBe(true);
  expect(isUnsavedSelection("journal", "children", true)).toBe(true);
});

test("the saved theme itself is not flagged", () => {
  expect(isUnsavedSelection("children", "children", true)).toBe(false);
});

test("a theme that is not bought cannot be applied, so there is nothing to save", () => {
  expect(isUnsavedSelection("new-year", "journal", false)).toBe(false);
});

test("checkout displays the selected price including bundle upgrades", () => {
  const none = { children: false, newYear: false };
  for (const product of ["children", "new_year", "celebration", "wedding", "quiet-luxury"]) {
    expect(getDesignCheckoutPrice(product, none)).toBe(149);
  }
  expect(getDesignCheckoutPrice("children_invitation", none)).toBe(199);
  expect(getDesignCheckoutPrice("new_year_letter", none)).toBe(199);
  expect(getDesignCheckoutPrice("children_invitation", { ...none, children: true })).toBe(50);
  expect(getDesignCheckoutPrice("new_year_letter", { ...none, newYear: true })).toBe(50);
});
