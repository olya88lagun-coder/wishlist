import { expect, test } from "vitest";
import { GIFT_WISHES_MAX_LENGTH, parseGiftWishes } from "./gift-wishes";

test("trims outside spaces, keeps paragraphs and clears whitespace-only wishes", () => {
  expect(parseGiftWishes("  Чай\r\n\r\nКниги  ")).toEqual({ ok: true, value: "Чай\n\nКниги" });
  expect(parseGiftWishes("  \n ")).toEqual({ ok: true, value: null });
});

test("checks the length and rejects invalid or missing inputs on the server", () => {
  const max = "ы".repeat(GIFT_WISHES_MAX_LENGTH);
  expect(parseGiftWishes(max)).toEqual({ ok: true, value: max });
  expect(parseGiftWishes(max + "ы")).toMatchObject({ ok: false });
  expect(parseGiftWishes("abc\0def")).toMatchObject({ ok: false });
  expect(parseGiftWishes(null)).toMatchObject({ ok: false });
});
