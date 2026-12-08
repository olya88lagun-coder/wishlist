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
  ["мастер", "класс"], ["на", "заказ"], ["гравиров"], ["фотокниг"],
];
const BOOK_TERMS = [
  ["книг"], ["роман"], ["комикс"], ["манг"], ["энциклопед"], ["раскраск"], ["ежедневник"], ["блокнот"], ["пазл"], ["канцеляр"],
  ["настольн", "игр"],
];
const SPORT_TERMS = [
  ["спорт"], ["трениров"], ["фитнес"], ["йог"], ["гантел"], ["тренаж"], ["сноуборд"], ["лыж"], ["коньк"],
  ["ракетк"], ["мяч"], ["самокат"], ["ролик"], ["палатк"], ["коврик"], ["футбол"], ["баскет"], ["волейбол"],
  ["бокс"], ["плаван"], ["велосипед"], ["походн"], ["бег"],
];
const FASHION_TERMS = [
  ["плать"], ["юбк"], ["блуз"], ["рубашк"], ["футболк"], ["свитер"], ["кардиган"], ["джемпер"], ["худи"], ["толстовк"],
  ["джинс"], ["брюк"], ["пальто"], ["куртк"], ["пуховик"], ["кроссовк"], ["ботинк"], ["туфл"], ["сапог"], ["сумк"], ["рюкзак"],
  ["шарф"], ["перчатк"], ["ремень"], ["ремн"], ["кошелек"], ["кошельк"], ["картхолдер"], ["шапк"], ["пижам"], ["халат"],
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
  ["повербанк"], ["пауэрбанк"], ["аккумулятор"], ["зарядк"], ["фоторамк"], ["фотокамер"], ["камер"],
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

function fits(store: string, idea: IdeaForRouting, enabled: readonly string[]): boolean {
  return enabled.includes(store) && !violatesPartnerRules(store, [idea.name, idea.query]);
}

// Один магазин, который платит комиссию за этот запрос. null — оставить поиск по маркетплейсам.
export function commissionStoreForIdea(idea: IdeaForRouting, enabled: readonly string[]): CommissionStore | null {
  const words = tokens(`${idea.name} ${idea.query}`);
  const queryWords = tokens(idea.query);
  const candidates: CommissionStore[] = [];

  // Кнопка ищет именно query. Сертификат в названии не уводит в маркетплейс, если запрос — про вещь.
  if (hasTerm(queryWords, EXPERIENCE_TERMS)) return null;
  if (hasTerm(words, [["электронн", "книг"]])) candidates.push("mts");
  else if (hasTerm(words, BOOK_TERMS)) candidates.push("chitaigorod");
  if (hasTerm(words, SPORT_TERMS)) candidates.push("sportmaster");
  if (hasTerm(words, FASHION_TERMS)) candidates.push("lamoda");
  if (hasTerm(words, PERFUME_TERMS)) candidates.push("deparfum");
  if (hasTerm(words, CANDLE_TERMS)) candidates.push("deparfum");
  if (hasTerm(words, BEAUTY_TERMS)) candidates.push("letual", "deparfum");
  if (hasTerm(words, APPLE_TERMS)) candidates.push("restore");
  if (hasTerm(words, GADGET_TERMS)) candidates.push("mts");
  // «подушка на стул» — это не постельная принадлежность Ormatek
  if (hasTerm(words, SLEEP_TERMS) && !hasTerm(words, [["стул"], ["кресл"]])) candidates.push("ormatek");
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
