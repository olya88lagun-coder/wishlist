// Считает товарные ссылки на собранных страницах: партнёрские, через /go/ и прямые в магазин.
// Редирект /go/ не открывает, чтобы не создавать партнёрские клики.
// Запуск: node scripts/audit-affiliate-links.ts
// Другой сайт: SITE_URL=http://127.0.0.1:3000 node scripts/audit-affiliate-links.ts

const origin = (process.env.SITE_URL ?? "https://my-wish-list.online").replace(/\/$/, "");
const STORE_HOSTS = [
  "ozon.ru", "wildberries.ru", "wb.ru", "market.yandex.ru", "goldapple.ru", "lamoda.ru",
  "chitai-gorod.ru", "aliexpress.ru", "aliexpress.com", "tefal.ru", "krups.ru", "shop.mts.ru",
  "sportmaster.ru", "de-parfum.ru", "ormatek.com", "letu.ru", "sela.ru", "re-store.ru",
];

function hostOf(href: string): string | null {
  try {
    return new URL(href, origin).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function isStoreHost(host: string): boolean {
  return STORE_HOSTS.some((store) => host === store || host.endsWith(`.${store}`));
}

function classify(href: string): "affiliate" | "go" | "store" | null {
  const url = new URL(href, origin);
  if (url.origin === new URL(origin).origin && url.pathname.startsWith("/go/")) return "go";
  const host = hostOf(href);
  if (!host) return null;
  if (host === "takprdm.ru" || host.endsWith(".takprdm.ru") || host.includes("admitad")) return "affiliate";
  if (href.startsWith("http") && new URL(href).searchParams.has("ulp")) return "affiliate";
  if (isStoreHost(host)) return "store";
  return null;
}

const sitemapResponse = await fetch(`${origin}/sitemap.xml`);
if (!sitemapResponse.ok) {
  console.error(`sitemap.xml ответил ${sitemapResponse.status}`);
  process.exit(1);
}
const locs = [...(await sitemapResponse.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]!);
const pages = locs.filter((loc) => {
  const path = new URL(loc).pathname;
  return path === "/santa" || path === "/gifts" || path.startsWith("/gifts/");
});

let affiliate = 0;
let go = 0;
let store = 0;
const perPage: string[] = [];

for (const page of pages) {
  const response = await fetch(page);
  if (!response.ok) {
    console.error(`${page} ответил ${response.status}`);
    process.exit(1);
  }
  const hrefs = [...(await response.text()).matchAll(/href="([^"]+)"/g)].map((match) => match[1]!.replaceAll("&amp;", "&"));
  const counts = { affiliate: 0, go: 0, store: 0 };
  for (const href of hrefs) {
    const kind = classify(href);
    if (!kind) continue;
    counts[kind] += 1;
  }
  affiliate += counts.affiliate;
  go += counts.go;
  store += counts.store;
  perPage.push(`${new URL(page).pathname}: партнёрских ${counts.affiliate}, через /go/ ${counts.go}, напрямую в магазин ${counts.store}`);
}

console.log(perPage.join("\n"));
console.log("---");
console.log(`Страниц: ${pages.length}`);
console.log(`Уже партнёрские в HTML: ${affiliate}`);
console.log(`Через /go/ (метка подставляется на сервере, если шаблон программы задан): ${go}`);
console.log(`Напрямую в магазин: ${store}`);
console.log("Метку на /go/ даёт переменная программы в /opt/wishlist/.env. Пустая переменная — обычная ссылка. Список программ: docs/monetization/admitad-setup.md");
