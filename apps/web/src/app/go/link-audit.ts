import { getAffiliateUrl } from "@wishlist/db";
import { brandOfferById } from "@/content/brand-offers";
import { isSearchStore, storeSearchUrl } from "./store-search";

const STORE_HOSTS = [
  "ozon.ru", "wildberries.ru", "wb.ru", "market.yandex.ru", "goldapple.ru", "lamoda.ru",
  "chitai-gorod.ru", "aliexpress.ru", "aliexpress.com", "tefal.ru", "krups.ru", "shop.mts.ru",
  "sportmaster.ru", "de-parfum.ru", "ormatek.com", "letu.ru", "sela.ru", "re-store.ru",
];

export type AuditedLink = {
  href: string;
  via: "go" | "direct";
  kind: "wrapped" | "plain";
  store: string | null;
  // false — /go/search или /go/brand не знает магазин и ответит 400
  resolves: boolean;
};

function hostOf(href: string): string | null {
  try {
    return new URL(href, "https://my-wish-list.online").hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function isStoreHost(host: string): boolean {
  return STORE_HOSTS.some((store) => host === store || host.endsWith(`.${store}`));
}

export function extractHrefs(html: string): string[] {
  return [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]!.replaceAll("&amp;", "&"));
}

export function isProductHref(href: string): boolean {
  if (href.startsWith("/go/")) return true;
  const host = hostOf(href);
  if (!host) return false;
  if (host === "takprdm.ru" || host.endsWith(".takprdm.ru")) return true;
  if (isStoreHost(host)) return true;
  try {
    return new URL(href).searchParams.has("ulp");
  } catch {
    return false;
  }
}

function directKind(href: string): "wrapped" | "plain" {
  const host = hostOf(href);
  if (!host || isStoreHost(host)) return "plain";
  if (host === "takprdm.ru" || host.endsWith(".takprdm.ru") || host.includes("admitad")) return "wrapped";
  try {
    if (new URL(href).searchParams.has("ulp")) return "wrapped";
  } catch {
    return "plain";
  }
  return "plain";
}

// Куда реально уйдёт человек: /go/ подставляет шаблон из окружения, готовые ссылки Такпродам уже с меткой.
export function classifyProductHref(href: string): AuditedLink | null {
  if (!isProductHref(href)) return null;
  const url = new URL(href, "https://my-wish-list.online");

  if (url.pathname === "/go/search") {
    const store = url.searchParams.get("store") ?? "";
    const query = url.searchParams.get("q") ?? "";
    const target = isSearchStore(store) ? storeSearchUrl(store, query) : null;
    if (!target) return { href, via: "go", kind: "plain", store: store || null, resolves: false };
    const finalUrl = getAffiliateUrl(target, store, query);
    return { href, via: "go", kind: finalUrl === target ? "plain" : "wrapped", store, resolves: true };
  }

  if (url.pathname === "/go/brand") {
    const offer = brandOfferById(url.searchParams.get("offer") ?? "");
    if (!offer) return { href, via: "go", kind: "plain", store: null, resolves: false };
    const finalUrl = getAffiliateUrl(offer.target, offer.brand);
    return { href, via: "go", kind: finalUrl === offer.target ? "plain" : "wrapped", store: offer.brand, resolves: true };
  }

  if (url.pathname.startsWith("/go/")) {
    return { href, via: "go", kind: "plain", store: null, resolves: true };
  }

  return { href, via: "direct", kind: directKind(url.href), store: null, resolves: true };
}

export type AuditTotals = {
  pages: number;
  productLinks: number;
  wrapped: number;
  plain: number;
  directStore: number;
  broken: number;
  byStore: Record<string, { wrapped: number; plain: number }>;
};

export function auditPages(pages: readonly { path: string; html: string }[]): { totals: AuditTotals; pages: { path: string; links: AuditedLink[] }[] } {
  const totals: AuditTotals = { pages: pages.length, productLinks: 0, wrapped: 0, plain: 0, directStore: 0, broken: 0, byStore: {} };
  const audited = pages.map((page) => {
    const links = extractHrefs(page.html).flatMap((href) => {
      const link = classifyProductHref(href);
      return link ? [link] : [];
    });
    for (const link of links) {
      totals.productLinks += 1;
      totals[link.kind] += 1;
      if (link.via === "direct" && link.kind === "plain") totals.directStore += 1;
      if (!link.resolves) totals.broken += 1;
      const store = link.store ?? (link.via === "direct" ? "direct" : "other");
      const bucket = totals.byStore[store] ?? { wrapped: 0, plain: 0 };
      bucket[link.kind] += 1;
      totals.byStore[store] = bucket;
    }
    return { path: page.path, links };
  });
  return { totals, pages: audited };
}

export function formatAudit(totals: AuditTotals): string {
  const stores = Object.entries(totals.byStore)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([store, counts]) => `${store}: партнёрских ${counts.wrapped}, обычных ${counts.plain}`)
    .join("\n");
  return [
    `Страниц: ${totals.pages}`,
    `Товарных ссылок: ${totals.productLinks}`,
    `С партнёрской меткой: ${totals.wrapped}`,
    `Без метки: ${totals.plain}`,
    `Напрямую в магазин, мимо /go/: ${totals.directStore}`,
    `Не открываются (ответ 400): ${totals.broken}`,
    stores,
  ].filter(Boolean).join("\n");
}
