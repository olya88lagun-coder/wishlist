// Поиск по магазину строится на сервере из белого списка: снаружи приходит только текст запроса,
// поэтому увести человека на произвольный адрес через этот редирект нельзя.
const STORE_SEARCH: Record<string, (query: string) => string> = {
  ozon: (q) => `https://www.ozon.ru/search/?text=${q}`,
  wildberries: (q) => `https://www.wildberries.ru/catalog/0/search.aspx?search=${q}`,
  yandex_market: (q) => `https://market.yandex.ru/search?text=${q}`,
  // Дополнительные магазины: показываются только к подходящим идеям и когда для них задан партнёрский шаблон
  chitaigorod: (q) => `https://www.chitai-gorod.ru/search?phrase=${q}`,
  lamoda: (q) => `https://www.lamoda.ru/catalogsearch/result/?q=${q}`,
  sportmaster: (q) => `https://www.sportmaster.ru/search/?q=${q}`,
  // Программа AliExpress WW считает переходы на aliexpress.com, не на aliexpress.ru.
  aliexpress: (q) => `https://www.aliexpress.com/wholesale?SearchText=${q}`,
  // У Де-Парфюм нет адреса поиска: на сайте стоит виджет. Ведём в раздел каталога, как в карточках бренда.
  deparfum: (q) => deparfumCatalog(q),
  letual: (q) => `https://www.letu.ru/search?Ntt=${q}`,
  sela: (q) => `https://www.sela.ru/search/?q=${q}`,
  ormatek: (q) => `https://ormatek.com/search/?q=${q}`,
  restore: (q) => `https://re-store.ru/search/?q=${q}`,
  mts: (q) => `https://shop.mts.ru/search/?q=${q}`,
  // Золотое Яблоко: поиск каталога. Кнопка на странице больше не ставится, но старый адрес не должен отвечать 400.
  goldapple: (q) => `https://goldapple.ru/catalogsearch/result?q=${q}`,
};

function deparfumCatalog(encodedQuery: string): string {
  let text = encodedQuery;
  try {
    text = decodeURIComponent(encodedQuery);
  } catch {
    // оставляем как есть
  }
  const query = text.toLowerCase().replaceAll("ё", "е");
  if (query.includes("муж")) return "https://de-parfum.ru/catalog/muzhskaya-parfyumeriya/";
  if (query.includes("свеч")) return "https://de-parfum.ru/catalog/aromaticheskie-svechi/";
  if (query.includes("набор")) return "https://de-parfum.ru/catalog/podarochnye-nabory/";
  return "https://de-parfum.ru/catalog/zhenskaya-parfyumeriya/";
}

// Три основных магазина показываем всегда; дополнительные — см. store-routing.ts
export const SEARCH_STORES = ["ozon", "wildberries", "yandex_market"];

export const STORE_LABELS: Record<string, string> = {
  ozon: "Ozon",
  wildberries: "Wildberries",
  yandex_market: "Яндекс Маркет",
  chitaigorod: "Читай-город",
  lamoda: "Lamoda",
  sportmaster: "Спортмастер",
  aliexpress: "AliExpress",
  deparfum: "Де-Парфюм",
  letual: "ЛЭТУАЛЬ",
  sela: "Sela",
  ormatek: "Ormatek",
  restore: "re:Store",
  mts: "МТС",
  goldapple: "Золотое Яблоко",
};

export function isSearchStore(store: string): boolean {
  return store in STORE_SEARCH;
}

export function storeSearchUrl(store: string, query: string): string | null {
  const build = STORE_SEARCH[store];
  const text = query.trim();
  if (!build || !text) return null;
  return build(encodeURIComponent(text));
}

// Адрес перехода: сам поиск остаётся видимым в ссылке, чтобы человек понимал, куда идёт
export function storeSearchHref(store: string, query: string, source: string): string {
  const params = new URLSearchParams({ store, q: query, from: source });
  return `/go/search?${params.toString()}`;
}
