import { afterEach, expect, test, vi } from "vitest";
import sitemap from "./sitemap";
import { ARTICLES } from "@/content/articles";
import { GIFT_IDEAS } from "@/content/gift-ideas";
import { WISHLIST_LANDINGS } from "@/content/wishlist-landings";

afterEach(() => vi.useRealTimers());

test("the sitemap lists the books gift page once", () => {
  const urls = sitemap().map((entry) => entry.url);
  expect(urls.filter((url) => url.endsWith("/gifts/books"))).toHaveLength(1);
});

test("the sitemap lists each new year landing once", () => {
  const urls = sitemap().map((entry) => entry.url);
  for (const slug of ["new-year-for-mom", "new-year-for-dad", "new-year-for-husband", "new-year-for-wife", "new-year-for-friend", "new-year-for-child", "new-year-for-colleague", "new-year-under-1000", "new-year-under-3000", "new-year-under-5000"]) {
    expect(urls.filter((url) => url.endsWith(`/gifts/${slug}`))).toHaveLength(1);
  }
});

test("the sitemap lists the sport gift page once", () => {
  const urls = sitemap().map((entry) => entry.url);
  expect(urls.filter((url) => url.endsWith("/gifts/sport"))).toHaveLength(1);
});

test("article sitemap dates match their content and the hub uses the latest update", () => {
  const entries = sitemap();
  for (const article of ARTICLES) {
    const entry = entries.find((item) => item.url.endsWith(`/articles/${article.slug}`));
    expect(new Date(entry!.lastModified!).toISOString().slice(0, 10)).toBe(article.updatedAt);
    expect(article.updatedAt >= article.publishedAt).toBe(true);
  }
  const latest = ARTICLES.map((article) => article.updatedAt).sort().at(-1)!;
  const hub = entries.find((item) => item.url.endsWith("/articles"));
  expect(new Date(hub!.lastModified!).toISOString().slice(0, 10)).toBe(latest);
});

test.each([
  ["/gifts", "2026-10-22"],
  ["/gifts/for-mom", "2026-10-22"],
  ["/gifts/under-3000", "2026-10-22"],
  ["/gifts/books", "2026-10-22"],
  ["/gifts/sport", "2026-10-22"],
  ["/gifts/new-year", "2026-12-09"],
  ["/wishlist/birthday", "2026-12-26"],
  ["/wishlist/wedding", "2026-12-26"],
  ["/wishlist/new-year", "2026-11-05"],
  ["/gifts/secret-santa", "2026-11-05"],
  ["/gifts/for-children", "2026-10-08"],
  ["/gifts/for-child-3-years", "2026-10-08"],
])("%s uses its last substantive content change (%s)", (path, expectedDate) => {
  const entry = sitemap().find((item) => item.url.endsWith(path));
  expect(entry).toBeDefined();
  expect(new Date(entry!.lastModified!).toISOString().slice(0, 10)).toBe(expectedDate);
});

test("all ordinary collections include the shared related links and FAQ markup updated on October 22", () => {
  const collections = sitemap().filter((entry) => entry.url.includes("/gifts/")
    && !entry.url.includes("/gifts/for-child") && !/\/gifts\/(?:new-year|secret-santa)(?:-|$)/.test(entry.url));
  for (const entry of collections) {
    const slug = entry.url.split("/").at(-1)!;
    expect(GIFT_IDEAS[slug]).toBeDefined();
    expect(new Date(entry.lastModified!).toISOString().slice(0, 10)).toBe("2026-10-22");
  }
});

test("sitemap content dates do not advance with the build or request date", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-20T10:00:00Z"));
  const first = sitemap();
  vi.setSystemTime(new Date("2027-02-01T10:00:00Z"));
  expect(sitemap()).toEqual(first);
});

test("the sitemap lists the Secret Santa landing but no private game pages", () => {
  const urls = sitemap().map((entry) => entry.url);
  expect(urls.filter((url) => /\/santa(\/|$)/.test(url))).toEqual(["https://my-wish-list.online/santa"]);
});

test("only canonical public paths occur in sitemap, with unique URLs", () => {
  const urls = sitemap().map((entry) => new URL(entry.url));
  const paths = urls.map((url) => url.pathname);
  expect(new Set(urls.map((url) => url.href)).size).toBe(urls.length);
  expect(paths.filter((path) => path === "/")).toHaveLength(1);
  expect(sitemap()[0]!.url).toMatch(/\/$/);
  for (const url of urls) {
    expect(url.search).toBe("");
    expect(url.hash).toBe("");
    expect(url.pathname).toMatch(/^\/(?:$|santa$|wishlist\/[^/]+$|gifts(?:\/[^/]+)?$|articles(?:\/[^/]+)?$)/);
  }
  expect(paths.filter((path) => path.startsWith("/wishlist/")).sort()).toEqual(
    Object.keys(WISHLIST_LANDINGS).map((slug) => `/wishlist/${slug}`).sort(),
  );
});
