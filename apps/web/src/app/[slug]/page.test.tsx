import type { PublicWishlistView } from "@wishlist/db";
import { getDesignAccess, getPublicWishlist } from "@wishlist/db";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";

vi.mock("@wishlist/db", () => ({ getPublicWishlist: vi.fn(), getDesignAccess: vi.fn(), isAffiliateStore: vi.fn(() => false) }));
vi.mock("@/server/db", () => ({ getDb: vi.fn() }));
vi.mock("@/server/viewer", () => ({ readViewer: vi.fn() }));
vi.mock("@/server/env", () => ({
  getEnv: () => ({
    APP_URL: "http://localhost:3000",
    TELEGRAM_BOT_USERNAME: "wishlist_test_bot",
    SESSION_SECRET: "local-test-secret-local-test-secret",
  }),
}));
vi.mock("./actions", () => ({ reserveAction: vi.fn(), cancelAction: vi.fn(), cancelFormAction: vi.fn() }));

import { readViewer } from "@/server/viewer";
import PublicWishlistPage from "./page";

function wishlist(status: PublicWishlistView["items"][number]["status"], isOwner = false): PublicWishlistView {
  return {
    wishlist: { id: "test-list", title: "Тестовый праздник", occasion: "birthday", eventDate: null, slug: "abcdefghij", giftWishes: null },
    ownerName: "Тестовый владелец",
    isOwner,
    items: [{
      id: "test-gift", title: "Тестовый подарок", sourceUrl: null, store: null,
      priceKopecks: null, currency: "RUB", note: null, isMustHave: false,
      imageKey: null, status, remindReservationId: null,
    }],
  };
}

beforeEach(() => {
  vi.mocked(getDesignAccess).mockResolvedValue({ theme: "journal", children: false, invitation: false, newYear: false, letter: false, celebration: false });
  vi.mocked(readViewer).mockResolvedValue({ viewer: { userId: null, guestToken: "test-guest" }, user: null });
});

test("renders the purchased pink theme without changing gifts or reservation controls", async () => {
  vi.mocked(getPublicWishlist).mockResolvedValue(wishlist("free"));
  vi.mocked(getDesignAccess).mockResolvedValue({ theme: "children-pink", children: true, invitation: false, newYear: false, letter: false, celebration: false });
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));
  expect(html).toContain('data-theme="children-pink"');
  expect(html).toContain("Тестовый подарок");
  expect(html).toContain("Я подарю");
});

test("shows one invitation before the gifts only when this guest has a reservation", async () => {
  vi.mocked(getPublicWishlist).mockResolvedValue(wishlist("reserved_by_me"));
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));

  expect(html.match(/aria-label="Свой вишлист"/g)).toHaveLength(1);
  expect(html.indexOf('aria-label="Свой вишлист"')).toBeLessThan(html.indexOf('aria-label="Подарки"'));
  expect(html).toContain('href="/login?returnTo=%2Flists"');
  expect(html).toContain("Создать свой список");
  expect(html).toContain("Снять бронь");
});

test("New Year styling preserves the real gift and reservation action", async () => {
  vi.mocked(getPublicWishlist).mockResolvedValue(wishlist("free"));
  vi.mocked(getDesignAccess).mockResolvedValue({ theme: "new-year", children: false, invitation: false, newYear: true, letter: false, celebration: false });
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));
  expect(html).toContain('data-theme="new-year"');
  expect(html).toContain("Тестовый подарок");
  expect(html).toContain("Я подарю");
});

test("celebration cover shows the real title and date and preserves guest reservations", async () => {
  const view = wishlist("free");
  view.wishlist.eventDate = "2026-12-12";
  vi.mocked(getPublicWishlist).mockResolvedValue(view);
  vi.mocked(getDesignAccess).mockResolvedValue({ theme: "celebration", children: false, invitation: false, newYear: false, letter: false, celebration: true });
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));
  expect(html).toContain('data-theme="celebration"');
  expect(html).toContain('class="celebration-heading"');
  expect(html).toMatch(/datetime="2026-12-12"/i);
  expect(html).toContain("12 декабря");
  expect(html).toContain("Тестовый праздник");
  expect(html).toContain("Тестовый владелец");
  expect(html).toContain("Тестовый подарок");
  expect(html).toContain("Я подарю");
  expect(html.match(/<h1 /g)).toHaveLength(1);
});

test.each(["free", "reserved_by_other"] as const)("keeps the invitation after the gifts for status %s", async (status) => {
  vi.mocked(getPublicWishlist).mockResolvedValue(wishlist(status));
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));

  expect(html.match(/aria-label="Свой вишлист"/g)).toHaveLength(1);
  expect(html.indexOf('aria-label="Свой вишлист"')).toBeGreaterThan(html.indexOf('aria-label="Подарки"'));
});

test("does not invite the owner to create another list while viewing their own gifts", async () => {
  vi.mocked(getPublicWishlist).mockResolvedValue(wishlist("free", true));
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));
  expect(html).not.toContain('aria-label="Свой вишлист"');
});

test("renders text-only wishes instead of the empty state on a shared list", async () => {
  const view = wishlist("free");
  vi.mocked(getPublicWishlist).mockResolvedValue({
    ...view, items: [], wishlist: { ...view.wishlist, giftWishes: "Люблю чай.\nМожно выбрать любой сорт." },
  } as PublicWishlistView);
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));
  expect(html).toContain("Люблю чай.");
  expect(html).toContain("Можно выбрать любой сорт.");
  expect(html).not.toContain("Пока пусто");
  expect(html).not.toContain("Я подарю");
});

test("keeps the wishes above gifts and renders the text literally", async () => {
  const view = wishlist("free");
  vi.mocked(getPublicWishlist).mockResolvedValue({
    ...view, wishlist: { ...view.wishlist, giftWishes: "<b>Люблю книги</b>" },
  } as PublicWishlistView);
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));
  expect(html).toContain("&lt;b&gt;Люблю книги&lt;/b&gt;");
  expect(html.indexOf("Люблю книги")).toBeLessThan(html.indexOf('aria-label="Подарки"'));
  expect(html).toContain("Я подарю");
});

test("retains the empty state if a list has neither wishes nor gifts", async () => {
  vi.mocked(getPublicWishlist).mockResolvedValue({ ...wishlist("free"), items: [] });
  const html = renderToStaticMarkup(await PublicWishlistPage({ params: Promise.resolve({ slug: "abcdefghij" }) }));
  expect(html).toContain("Пока пусто");
  expect(html).not.toContain('id="gift-wishes-heading"');
});
