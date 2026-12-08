import type { StoreId } from "@wishlist/core";

export const MESSENGER_USER_AGENT = "WhatsApp/2.23.20.0";
export const LINK_PREVIEW_USER_AGENT = "TelegramBot (like TwitterBot)";
export const VK_PREVIEW_USER_AGENT = "vkShare; +http://vk.com/dev/Share";

// any — цена из любого источника; jsonld — только из Offer в JSON-LD (в тексте страницы чужие цены); none — не брать
export type PriceSource = "any" | "jsonld" | "none";
export type StoreStrategy = { fetch: boolean; userAgent: string; priceFrom: PriceSource };

// Спайк 2026-09-14 с московского VPS (спека 4.4); Маркет перепроверен 2026-09-15: на TelegramBot UA он отдаёт капчу
export const STORE_STRATEGIES: Record<StoreId, StoreStrategy> = {
  wildberries: { fetch: true, userAgent: MESSENGER_USER_AGENT, priceFrom: "any" },
  goldapple: { fetch: true, userAgent: MESSENGER_USER_AGENT, priceFrom: "any" },
  yandex_market: { fetch: true, userAgent: VK_PREVIEW_USER_AGENT, priceFrom: "jsonld" },
  // shop.mts.ru отвечал 401 на запрос с User-Agent Telegram 2026-10-14: страницу не загружаем, название берём из ссылки
  mts: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  // chitai-gorod.ru отвечал 403, у AliExpress страница не содержит og-разметки для ссылочного превью (проверено 2026-10-14)
  aliexpress: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  chitaigorod: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  // Магазины бренда: страницу не загружаем, название берём из ссылки
  tefal: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  krups: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  sportmaster: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  deparfum: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  ormatek: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  // ЛЭТУАЛЬ и Sela раньше шли как other и загружались так же: поведение парсера не меняем
  letual: { fetch: true, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "any" },
  sela: { fetch: true, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "any" },
  lamoda: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  restore: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  ozon: { fetch: false, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "none" },
  other: { fetch: true, userAgent: LINK_PREVIEW_USER_AGENT, priceFrom: "any" },
};
