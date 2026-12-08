import { violatesPartnerRules } from "../../../../../packages/db/src/partner-rules";

// Куда вести поиск подарка. Ozon, Wildberries и Яндекс Маркет остаются только если ни один
// подключённый магазин не подходит: у них нет deeplink на страницу поиска.
export const COMMISSION_STORES = [
  "chitaigorod", "sportmaster", "lamoda", "deparfum", "letual", "restore", "mts", "ormatek", "sela", "aliexpress",
] as const;
export type CommissionStore = (typeof COMMISSION_STORES)[number];

export type IdeaForRouting = { name: string; query: string; price?: string; budget?: number };

const EXPERIENCE_TERMS = [
  ["сертификат"], ["подписк"], ["билет"], ["фотосесс"], ["картинг"], ["отель"], ["пополнен"],
  ["абонемент"],
  ["мастер", "класс"], ["на", "заказ"], ["гравиров"], ["фотокниг"],
];
const BOOK_TERMS = [
  ["книг"], ["комикс"], ["манг"], ["энциклопед"], ["раскраск"], ["ежедневник"], ["блокнот"], ["пазл"], ["канцеляр"],
  ["настольн", "игр"],
];
const SPORT_TERMS = [
  ["спорт"], ["трениров"], ["фитнес"], ["йог"], ["гантел"], ["тренаж"], ["сноуборд"], ["лыж"], ["коньк"],
  ["ракетк"], ["мяч"], ["самокат"], ["ролик"], ["палатк"], ["коврик"], ["баскет"], ["волейбол"],
  ["бокс"], ["плаван"], ["велосипед"], ["походн"], ["бег"],
];
const FASHION_TERMS = [
  ["плать"], ["юбк"], ["блуз"], ["рубашк"], ["футболк"], ["футболоч"], ["свитер"], ["кардиган"], ["джемпер"], ["худи"], ["толстовк"],
  ["джинс"], ["брюк"], ["пальто"], ["куртк"], ["пуховик"], ["кроссовк"], ["ботинк"], ["туфл"], ["сапог"], ["сумк"], ["рюкзак"],
  ["шарф"], ["платок"], ["платк"], ["перчатк"], ["ремень"], ["ремн"], ["кошелек"], ["кошельк"], ["картхолдер"], ["шапк"], ["пижам"], ["халат"],
  ["носк"], ["тапочк"], ["шаль"], ["жилет"], ["косметичк"], ["костюм"],
];
const PERFUME_TERMS = [
  ["парфюм"], ["туалетн", "вод"],
];
const BEAUTY_TERMS = [
  ["косметик"], ["шампунь"], ["помада"], ["сыворотк"], ["лосьон"], ["фен"], ["стайлер"],
  ["уход", "за", "лицом"], ["уход", "за", "кожей"], ["уход", "за", "волосами"],
];
const CANDLE_TERMS = [["свеч"]];
const APPLE_TERMS = [
  ["iphone"], ["айфон"], ["ipad"], ["айпад"], ["airpods"], ["macbook"], ["макбук"], ["apple"],
];
const GADGET_TERMS = [
  ["наушник"], ["колонк"], ["смартфон"], ["телефон"], ["планшет"], ["ноутбук"], ["геймпад"],
  ["повербанк"], ["пауэрбанк"], ["зарядк"], ["фоторамк"], ["фотокамер"], ["камер"],
  ["ламп"], ["фонар"], ["радиоприем"], ["радиоприём"], ["электронн", "книг"], ["лупа"], ["мышь"], ["мышк"],
];
const SLEEP_TERMS = [
  ["матрас"], ["подушк"], ["одеял"], ["постельн"], ["наматрас"], ["наволочк"], ["плед"], ["пододеяльник"], ["простын"],
];

function tokens(text: string): string[] {
  return text.toLowerCase().replaceAll("ё", "е").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function hasTerm(words: readonly string[], terms: readonly (readonly string[])[]): boolean {
  return terms.some((term) => words.some((_, start) => term.every((stem, offset) => words[start + offset]?.startsWith(stem))));
}

// «футбол» и «футбольный» — спорт. «футболка» и «футболочка» — одежда.
function isFootball(words: readonly string[]): boolean {
  return words.some((word) => word.startsWith("футбол") && !word.startsWith("футболк") && !word.startsWith("футболоч"));
}

// «роман» — книга. «романтическая» — нет.
function isNovel(words: readonly string[]): boolean {
  return words.some((word) => (word === "роман" || word.startsWith("роман")) && !word.startsWith("романти"));
}

// «тур на выходные» — поездка. «турбо», «турник» и «туризм» — нет.
function isShortTrip(words: readonly string[]): boolean {
  return words.some((word) => word === "тур" || word === "тура" || word === "туру" || word === "туром" || word === "туре" || word === "туры" || word === "туров" || word === "турам" || word === "турами" || word === "турах");
}

// «поездка на лыжах» — сама поездка. «плед в поездку» и «книга о поездке» — вещь.
// Предлог берётся только отдельным словом, чтобы «окна» не считалось «на».
function isTheTrip(query: string): boolean {
  const text = query.toLowerCase().replaceAll("ё", "е");
  if (!/(?:^|[^\p{L}])поездк/u.test(text)) return false;
  return !/(?:^|[^\p{L}])(?:для|во|в|на|ко|к|перед|после|об|о|про)\s+поездк/u.test(text);
}

function fits(store: string, idea: IdeaForRouting, enabled: readonly string[]): boolean {
  return enabled.includes(store) && !violatesPartnerRules(store, [idea.name, idea.query]);
}

// Один магазин, который платит комиссию за этот запрос. null — оставить поиск по маркетплейсам.
// Смотрим только текст запроса: кнопка ищет его, а не заголовок идеи.
export function commissionStoreForIdea(idea: IdeaForRouting, enabled: readonly string[]): CommissionStore | null {
  const queryWords = tokens(idea.query);
  const candidates: CommissionStore[] = [];

  if (hasTerm(queryWords, EXPERIENCE_TERMS) || isShortTrip(queryWords) || isTheTrip(idea.query)) return null;
  if (hasTerm(queryWords, [["электронн", "книг"]])) candidates.push("mts");
  else if (hasTerm(queryWords, BOOK_TERMS) || isNovel(queryWords)) candidates.push("chitaigorod");
  if (hasTerm(queryWords, SPORT_TERMS) || isFootball(queryWords)) candidates.push("sportmaster");
  if (hasTerm(queryWords, FASHION_TERMS)) candidates.push("lamoda");
  if (hasTerm(queryWords, PERFUME_TERMS)) candidates.push("deparfum");
  if (hasTerm(queryWords, CANDLE_TERMS)) candidates.push("deparfum");
  if (hasTerm(queryWords, BEAUTY_TERMS)) candidates.push("letual", "deparfum");
  if (hasTerm(queryWords, APPLE_TERMS)) candidates.push("restore");
  if (hasTerm(queryWords, GADGET_TERMS)) candidates.push("mts");
  // «подушка на стул» — это не постельная принадлежность Ormatek
  if (hasTerm(queryWords, SLEEP_TERMS) && !hasTerm(queryWords, [["стул"], ["кресл"]])) candidates.push("ormatek");
  candidates.push("aliexpress");

  for (const store of candidates) {
    if (fits(store, idea, enabled)) return store;
  }
  return null;
}

// «1 500–5 000 ₽» → { min: 1500, max: 5000 }; «от 2 000 ₽» → { min: 2000, max: null }
export function priceRange(price: string): { min: number; max: number | null } | null {
  const numbers = (price.replace(/[\s  ]/g, "").match(/\d+/g) ?? []).map(Number);
  const [first] = numbers;
  if (first === undefined) return null;
  if (numbers.length === 1) return { min: first, max: /^от/i.test(price.trim()) ? null : first };
  return { min: Math.min(...numbers), max: Math.max(...numbers) };
}
