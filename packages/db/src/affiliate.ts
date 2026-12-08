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
  restore: "AFFILIATE_RESTORE_TEMPLATE",
  other: "AFFILIATE_OTHER_TEMPLATE",
};

// Публичные deeplink площадки MyWishList (Admitad, id 3008039). erid — маркер рекламы.
// Непустая переменная окружения заменяет эту строку. Tefal и SUNLIGHT сюда не входят: их шаблоны не проверены.
const DEFAULT_AFFILIATE_TEMPLATES: Partial<Record<string, string>> = {
  lamoda: "https://giiuz.com/g/3f2779c2d4b11d9eb1b34e8640d77b/?erid=F7NfYUJRWmqqH7eNuaVh&ulp={url}",
  sportmaster: "https://iatjw.com/g/ih21ujqkwfb11d9eb1b3b09e931874/?erid=25H8d7vbP8SRTvFafQupqm&ulp={url}",
  chitaigorod: "https://kjuzv.com/g/q6gfnfvsq0b11d9eb1b3a804937a48/?erid=MvGzQC98w3Z1gMq1kx5ACoy5&ulp={url}",
  deparfum: "https://ujhjj.com/g/qiqwpsjogqb11d9eb1b3bb1652b9cd/?erid=2bL9aMPo2e49hMef4rrTkdaLKn&ulp={url}",
  restore: "https://kdbov.com/g/eff06bcc62b11d9eb1b32c9175ee84/?erid=25H8d7vbP8SRTvFZm1hsVL&ulp={url}",
  mts: "https://zejcl.com/g/eca1415c7db11d9eb1b31ebfd6fcfa/?erid=F7NfYUJRWmqqH7eNuash&ulp={url}",
  aliexpress: "https://rzekl.com/g/1e8d114494b11d9eb1b316525dc3e8/?ulp={url}",
};

function readTemplate(envName: string | undefined, store?: string | null): string | undefined {
  const fromEnv = envName ? process.env[envName]?.trim() : undefined;
  if (fromEnv) return fromEnv;
  return store ? DEFAULT_AFFILIATE_TEMPLATES[store] : undefined;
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
  if (readTemplate(AFFILIATE_ENV_BY_STORE[store], store)) return true;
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

  const admitad = readTemplate(store ? AFFILIATE_ENV_BY_STORE[store] : undefined, store);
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
