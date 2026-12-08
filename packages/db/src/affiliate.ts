import { and, eq, isNull } from "drizzle-orm";
import { YANDEX_MARKET_REFERRAL_ENV } from "./affiliate-offers";
import { isUuid } from "./errors";
import { violatesPartnerRules } from "./partner-rules";
import { affiliateClicks, items, storeSearchClicks, wishlists } from "./schema";
import type { Database } from "./types";

export type GoTarget = { itemId: string; ownerId: string; sourceUrl: string; store: string | null };
export { AFFILIATE_OFFERS, YANDEX_MARKET_REFERRAL_ENV, offersToJoin, optionalAffiliateOffers } from "./affiliate-offers";
export type { AffiliateOffer, AffiliateOfferAction } from "./affiliate-offers";

const AFFILIATE_ENV_BY_STORE: Record<string, string> = {
  wildberries: "AFFILIATE_WILDBERRIES_TEMPLATE",
  ozon: "AFFILIATE_OZON_TEMPLATE",
  goldapple: "AFFILIATE_GOLDAPPLE_TEMPLATE",
  lamoda: "AFFILIATE_LAMODA_TEMPLATE",
  yandex_market: "AFFILIATE_YANDEX_MARKET_TEMPLATE",
  mts: "AFFILIATE_MTS_TEMPLATE",
  aliexpress: "AFFILIATE_ALIEXPRESS_TEMPLATE",
  chitaigorod: "AFFILIATE_CHITAIGOROD_TEMPLATE",
  tefal: "AFFILIATE_TEFAL_TEMPLATE",
  krups: "AFFILIATE_KRUPS_TEMPLATE",
  sportmaster: "AFFILIATE_SPORTMASTER_TEMPLATE",
  deparfum: "AFFILIATE_DEPARFUM_TEMPLATE",
  ormatek: "AFFILIATE_ORMATEK_TEMPLATE",
  letual: "AFFILIATE_LETUAL_TEMPLATE",
  sela: "AFFILIATE_SELA_TEMPLATE",
  other: "AFFILIATE_OTHER_TEMPLATE",
};

function readTemplate(envName: string | undefined): string | undefined {
  const value = envName ? process.env[envName]?.trim() : undefined;
  return value || undefined;
}

function applyTemplate(template: string, sourceUrl: string): string | null {
  try {
    const affiliateUrl = template.replaceAll("{url}", encodeURIComponent(sourceUrl));
    const parsed = new URL(affiliateUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

// Ссылка рекламная, только если для магазина задан шаблон Admitad.
// Для Яндекс Маркета достаточно и необязательного реферального шаблона, если Admitad ещё пуст.
export function isAffiliateStore(store: string | null): boolean {
  if (!store) return false;
  if (readTemplate(AFFILIATE_ENV_BY_STORE[store])) return true;
  return store === "yandex_market" && Boolean(readTemplate(YANDEX_MARKET_REFERRAL_ENV));
}

export async function getGoTarget(db: Database, itemId: string): Promise<GoTarget | null> {
  if (!isUuid(itemId)) return null;
  const [row] = await db
    .select({ itemId: items.id, ownerId: wishlists.ownerId, sourceUrl: items.sourceUrl, store: items.store })
    .from(items)
    .innerJoin(wishlists, eq(wishlists.id, items.wishlistId))
    .where(and(eq(items.id, itemId), isNull(items.deletedAt)));
  return row?.sourceUrl ? { ...row, sourceUrl: row.sourceUrl } : null;
}

// Сначала deeplink Admitad ({url} в шаблоне программы). Для Яндекс Маркета, если Admitad пуст,
// можно подставить необязательный шаблон реферальной программы. Иначе человек идёт по обычному адресу.
// context — текст, который попадёт в рекламную ссылку (поисковая фраза): по нему проверяем запреты программы.
export function getAffiliateUrl(sourceUrl: string, store: string | null, context = ""): string {
  if (violatesPartnerRules(store, [sourceUrl, context])) return sourceUrl;

  const admitad = readTemplate(store ? AFFILIATE_ENV_BY_STORE[store] : undefined);
  if (admitad) return applyTemplate(admitad, sourceUrl) ?? sourceUrl;

  if (store === "yandex_market") {
    const referral = readTemplate(YANDEX_MARKET_REFERRAL_ENV);
    if (referral) return applyTemplate(referral, sourceUrl) ?? sourceUrl;
  }

  return sourceUrl;
}

// Статистика: только подарок и магазин, никаких данных о том, кто перешёл.
export async function recordAffiliateClick(db: Database, p: { itemId: string; store: string | null }): Promise<void> {
  await db.insert(affiliateClicks).values(p);
}

// Статистика по переходам из подборщика и блоков идей: магазин, страница и сам поисковый запрос.
// Данных о госте нет, запрос — это текст идеи подарка, а не то, что человек написал о себе.
export async function recordStoreSearchClick(db: Database, p: { store: string; source: string; query: string }): Promise<void> {
  await db.insert(storeSearchClicks).values({ store: p.store, source: p.source.slice(0, 60), query: p.query.slice(0, 160) });
}
