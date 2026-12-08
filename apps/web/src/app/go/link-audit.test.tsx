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

const ADMITAD = "https://ad.example/g/CODE/?erid=ERID&ulp={url}";

async function htmlFor(slug: string): Promise<string> {
  return renderToStaticMarkup(await GiftPage({ params: Promise.resolve({ slug }) }));
}

function sitemapPaths(): string[] {
  return sitemap().map((item) => new URL(item.url).pathname);
}

test("lists the Admitad offers the owner still has to join, and keeps Yandex Market referral optional", () => {
  expect(offersToJoin().map((offer) => `${offer.title} → ${offer.env}`)).toEqual([
    "Такпродам — Ozon → AFFILIATE_OZON_TEMPLATE",
    "Такпродам — Wildberries → AFFILIATE_WILDBERRIES_TEMPLATE",
    "Такпродам — Яндекс Маркет → AFFILIATE_YANDEX_MARKET_TEMPLATE",
    "Золотое Яблоко → AFFILIATE_GOLDAPPLE_TEMPLATE",
    "Ormatek → AFFILIATE_ORMATEK_TEMPLATE",
    "ЛЭТУАЛЬ → AFFILIATE_LETUAL_TEMPLATE",
    "Sela → AFFILIATE_SELA_TEMPLATE",
  ]);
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
  expect(mom?.links.every((link) => link.href.startsWith("/go/search"))).toBe(true);
  expect(mom?.links).toHaveLength(42);
}, 60_000);

test("with the programs already on the site, mom keeps 5 wrapped links and 42 plain marketplace searches", async () => {
  clearTemplates();
  process.env.AFFILIATE_CHITAIGOROD_TEMPLATE = ADMITAD;
  process.env.AFFILIATE_SPORTMASTER_TEMPLATE = ADMITAD;
  process.env.AFFILIATE_DEPARFUM_TEMPLATE = ADMITAD;
  process.env.AFFILIATE_TEFAL_TEMPLATE = ADMITAD;

  const before = auditPages([{ path: "/gifts/for-mom", html: await htmlFor("for-mom") }]);
  expect(before.totals).toMatchObject({ productLinks: 47, wrapped: 5, plain: 42, directStore: 0, broken: 0 });
  expect(before.totals.byStore.ozon).toMatchObject({ wrapped: 0, plain: 14 });
  expect(before.totals.byStore.wildberries).toMatchObject({ wrapped: 0, plain: 14 });
  expect(before.totals.byStore.yandex_market).toMatchObject({ wrapped: 0, plain: 14 });

  process.env.AFFILIATE_OZON_TEMPLATE = ADMITAD;
  process.env.AFFILIATE_WILDBERRIES_TEMPLATE = ADMITAD;
  process.env.AFFILIATE_YANDEX_MARKET_TEMPLATE = ADMITAD;
  const after = auditPages([{ path: "/gifts/for-mom", html: await htmlFor("for-mom") }]);
  expect(after.totals).toMatchObject({ productLinks: 47, wrapped: 47, plain: 0, directStore: 0, broken: 0 });
});

test("a perfume idea gains a working Золотое Яблоко link once its Admitad template is set", async () => {
  clearTemplates();
  process.env.AFFILIATE_GOLDAPPLE_TEMPLATE = ADMITAD;
  const report = auditPages([{ path: "/gifts/for-mom", html: await htmlFor("for-mom") }]);
  const gold = report.pages[0]!.links.filter((link) => link.store === "goldapple");
  expect(gold.length).toBeGreaterThan(0);
  expect(gold.every((link) => link.kind === "wrapped" && link.resolves)).toBe(true);
});
