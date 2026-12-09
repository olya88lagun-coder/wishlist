import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { countGiftIdeas, GIFT_IDEAS } from "@/content/gift-ideas";
import { NEW_YEAR_LANDINGS, NEW_YEAR_LANDING_SLUGS } from "@/content/new-year-landings";
import sitemap from "../../sitemap";
import GiftRecipientPage, { generateMetadata } from "./page";

vi.mock("@/server/viewer", () => ({
  readViewer: vi.fn().mockResolvedValue({ user: null }),
}));

vi.mock("@/server/db", () => ({
  getDb: vi.fn(),
}));

vi.mock("@wishlist/db", async () => ({
  listWishlistsForOwner: vi.fn(),
  isAffiliateStore: (await vi.importActual<typeof import("@wishlist/db")>("@wishlist/db")).isAffiliateStore,
}));

describe("new year gift pages", () => {
  test("publishes a hub and ten indexable pages with their own copy", async () => {
    expect(NEW_YEAR_LANDING_SLUGS).toHaveLength(10);
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const headings = new Set<string>();

    for (const landing of NEW_YEAR_LANDINGS) {
      const metadata = await generateMetadata({ params: Promise.resolve({ slug: landing.slug }) });
      const title = String(metadata.title);
      expect(title).toContain(landing.heading.replace("?", ""));
      expect(metadata.description).toBe(landing.description);
      expect(metadata.alternates?.canonical).toBe(`/gifts/${landing.slug}`);
      expect(JSON.stringify(metadata.robots ?? {})).not.toContain("noindex");
      expect(titles.has(title)).toBe(false);
      expect(descriptions.has(String(metadata.description))).toBe(false);
      expect(headings.has(landing.heading)).toBe(false);
      titles.add(title);
      descriptions.add(String(metadata.description));
      headings.add(landing.heading);

      const ideas = GIFT_IDEAS[landing.slug]!;
      expect(countGiftIdeas(ideas)).toBeGreaterThanOrEqual(15);
      expect(countGiftIdeas(ideas)).toBeLessThanOrEqual(30);
      const entry = sitemap().find((item) => item.url.endsWith(`/gifts/${landing.slug}`));
      expect(entry).toBeDefined();
      expect(new Date(entry!.lastModified!).toISOString().slice(0, 10)).toBe("2026-12-09");
    }
  });

  test("renders mom, child and budget pages with shop links, a wishlist CTA and sibling links", async () => {
    for (const slug of ["new-year-for-mom", "new-year-for-child", "new-year-under-1000", "new-year"]) {
      const html = renderToStaticMarkup(await GiftRecipientPage({ params: Promise.resolve({ slug }) }));
      expect(html).not.toContain("noindex");
      expect(html).toContain('href="/go/search?');
      expect(html).toContain("Реклама · найти:");
      expect(html).toContain("Создать вишлист из этих идей");
      expect(html).toContain("Кому подарить на Новый год и на какую сумму");
      expect(html).not.toContain(`href="/gifts/${slug}"`);
    }

    const mom = renderToStaticMarkup(await GiftRecipientPage({ params: Promise.resolve({ slug: "new-year-for-mom" }) }));
    expect(mom).toMatch(/<h1[^>]*>Что подарить маме на Новый год 2027\?/);
    expect(mom).toContain('href="/gifts/new-year-for-dad"');
    expect(mom).toContain('href="/gifts/new-year"');
    expect(mom).toContain('option value="new-year" selected=""');
    expect(mom).toContain('"dateModified":"2026-12-09"');

    const budget = renderToStaticMarkup(await GiftRecipientPage({ params: Promise.resolve({ slug: "new-year-under-3000" }) }));
    expect(budget).toMatch(/<h1[^>]*>Подарки на Новый год до 3000 рублей/);
    expect(budget).toContain('option value="3000" selected=""');

    const child = renderToStaticMarkup(await GiftRecipientPage({ params: Promise.resolve({ slug: "new-year-for-child" }) }));
    expect(child).toContain('href="/gifts/for-children"');

    const hub = renderToStaticMarkup(await GiftRecipientPage({ params: Promise.resolve({ slug: "new-year" }) }));
    expect(hub).toContain('href="/gifts/new-year-for-colleague"');
    expect(hub).toContain('href="/wishlist/new-year"');
    expect(hub).toContain('href="/gifts/secret-santa"');
  });
});
