import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { offersToJoin, optionalAffiliateOffers } from "@wishlist/db";
import SantaLandingPage from "@/app/santa/page";
import GiftsHubPage from "@/app/gifts/page";
import GiftPage from "@/app/gifts/[slug]/page";
import sitemap from "@/app/sitemap";
import { auditPages, formatAudit } from "./link-audit";

vi.mock("@/server/viewer", () => ({ readViewer: vi.fn(async () => ({ user: null })) }));
vi.mock("@/server/db", () => ({ getDb: vi.fn() }));
vi.mock("@wishlist/db", async () => {
  const actual = await vi.importActual<typeof import("@wishlist/db")>("@wishlist/db");
  return { ...actual, listWishlistsForOwner: vi.fn(async () => []) };
});

const TEMPLATE_ENVS = [
  "AFFILIATE_OZON_TEMPLATE", "AFFILIATE_WILDBERRIES_TEMPLATE", "AFFILIATE_YANDEX_MARKET_TEMPLATE",
  "AFFILIATE_GOLDAPPLE_TEMPLATE", "AFFILIATE_CHITAIGOROD_TEMPLATE", "AFFILIATE_LAMODA_TEMPLATE",
  "AFFILIATE_TEFAL_TEMPLATE", "AFFILIATE_KRUPS_TEMPLATE", "AFFILIATE_MTS_TEMPLATE",
  "AFFILIATE_SPORTMASTER_TEMPLATE", "AFFILIATE_DEPARFUM_TEMPLATE", "AFFILIATE_ORMATEK_TEMPLATE",
  "AFFILIATE_LETUAL_TEMPLATE", "AFFILIATE_SELA_TEMPLATE", "AFFILIATE_ALIEXPRESS_TEMPLATE",
  "AFFILIATE_OTHER_TEMPLATE", "YANDEX_MARKET_REFERRAL_TEMPLATE",
];

const original = { ...process.env };
afterEach(() => {
  process.env = { ...original };
});

function clearTemplates() {
  for (const name of TEMPLATE_ENVS) delete process.env[name];
}

async function htmlFor(slug: string): Promise<string> {
  return renderToStaticMarkup(await GiftPage({ params: Promise.resolve({ slug }) }));
}

function sitemapPaths(): string[] {
  return sitemap().map((item) => new URL(item.url).pathname);
}

test("does not ask the owner to join a new Admitad program, and keeps Yandex Market referral optional", () => {
  expect(offersToJoin()).toEqual([]);
  expect(optionalAffiliateOffers().map((offer) => offer.env)).toEqual(["YANDEX_MARKET_REFERRAL_TEMPLATE"]);
  expect(optionalAffiliateOffers()[0]?.note.startsWith("optional: register in Яндекс Маркет partner program")).toBe(true);
});

test("gift, children and santa pages send shop links through /go/ or an existing partner url", async () => {
  clearTemplates();
  const pages = [
    { path: "/gifts", html: renderToStaticMarkup(await GiftsHubPage({ searchParams: Promise.resolve({}) })) },
    ...await Promise.all(
      sitemapPaths()
        .filter((path) => path.startsWith("/gifts/") && path !== "/gifts/")
        .map(async (path) => ({ path, html: await htmlFor(path.slice("/gifts/".length)) })),
    ),
    { path: "/santa", html: renderToStaticMarkup(<SantaLandingPage />) },
  ];
  const report = auditPages(pages);
  console.log(formatAudit(report.totals));

  expect(report.totals.directStore).toBe(0);
  expect(report.totals.broken).toBe(0);
  expect(report.pages.find((page) => page.path === "/santa")?.links).toEqual([]);
  const mom = report.pages.find((page) => page.path === "/gifts/for-mom");
  expect(mom?.links.every((link) => link.href.startsWith("/go/"))).toBe(true);
  expect(mom?.links.some((link) => link.store === "ozon")).toBe(true);
  expect(mom?.links.some((link) => link.kind === "wrapped")).toBe(true);
  expect((mom?.links.filter((link) => link.store === "ozon").length ?? 0)).toBeLessThan(14);
}, 60_000);
