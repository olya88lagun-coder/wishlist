import { describe, expect, test } from "vitest";
import { GIFT_IDEAS } from "@/content/gift-ideas";
import { COMMISSION_STORES, commissionStoreForIdea, priceRange } from "./store-routing";

const ENABLED = [...COMMISSION_STORES];

describe("priceRange", () => {
  test("reads ranges with thin and no-break spaces", () => {
    expect(priceRange("1 500–5 000 ₽")).toEqual({ min: 1500, max: 5000 });
    expect(priceRange("500–1 500 ₽")).toEqual({ min: 500, max: 1500 });
  });

  test("open ranges and single prices", () => {
    expect(priceRange("от 2 000 ₽")).toEqual({ min: 2000, max: null });
    expect(priceRange("800 ₽")).toEqual({ min: 800, max: 800 });
    expect(priceRange("по договорённости")).toBeNull();
  });
});

describe("commissionStoreForIdea", () => {
  test("sends books and board games to Читай-город, and keeps custom photo books on marketplaces", () => {
    expect(commissionStoreForIdea({ name: "Книга-рецепты", query: "книга рецептов подарочная" }, ENABLED)).toBe("chitaigorod");
    expect(commissionStoreForIdea({ name: "Настольная игра для компании", query: "настольная игра" }, ENABLED)).toBe("chitaigorod");
    expect(commissionStoreForIdea({ name: "Фотокнига с семейными снимками", query: "фотокнига на заказ" }, ENABLED)).toBeNull();
  });

  test("sends clothes to Lamoda and sport to Спортмастер", () => {
    expect(commissionStoreForIdea({ name: "Шарф из шерсти", query: "шарф женский", price: "300–450 ₽" }, ENABLED)).toBe("lamoda");
    expect(commissionStoreForIdea({ name: "Рюкзак для ноутбука", query: "рюкзак" }, ENABLED)).toBe("lamoda");
    expect(commissionStoreForIdea({ name: "Коврик для йоги", query: "коврик для йоги" }, ENABLED)).toBe("sportmaster");
    expect(commissionStoreForIdea({ name: "Футбольный мяч", query: "футбольный мяч" }, ENABLED)).toBe("sportmaster");
  });

  test("sends perfume to Де-Парфюм and cosmetics to ЛЭТУАЛЬ when that program is available", () => {
    expect(commissionStoreForIdea({ name: "Парфюм", query: "парфюмерная вода женская" }, ENABLED)).toBe("deparfum");
    expect(commissionStoreForIdea({ name: "Набор уходовой косметики", query: "подарочный набор уходовой косметики" }, ENABLED)).toBe("letual");
    expect(commissionStoreForIdea({ name: "Набор уходовой косметики", query: "подарочный набор уходовой косметики" }, ENABLED.filter((store) => store !== "letual"))).toBe("deparfum");
  });

  test("sends Apple to re:Store, other gadgets to МТС, and bedding to Ormatek", () => {
    expect(commissionStoreForIdea({ name: "Наушники Apple AirPods", query: "apple airpods" }, ENABLED)).toBe("restore");
    expect(commissionStoreForIdea({ name: "Беспроводные наушники", query: "беспроводные наушники" }, ENABLED)).toBe("mts");
    expect(commissionStoreForIdea({ name: "Электронная книга с подсветкой", query: "электронная книга с подсветкой" }, ENABLED)).toBe("mts");
    expect(commissionStoreForIdea({ name: "Плед", query: "плед хлопок подарок" }, ENABLED)).toBe("ormatek");
    expect(commissionStoreForIdea({ name: "Плед", query: "плед хлопок подарок" }, ENABLED.filter((store) => store !== "ormatek"))).toBe("aliexpress");
    expect(commissionStoreForIdea({ name: "Подушка на кресло", query: "ортопедическая подушка на стул" }, ENABLED)).toBe("aliexpress");
  });

  test("sends other goods to AliExpress and leaves experiences on the marketplaces", () => {
    expect(commissionStoreForIdea({ name: "Термокружка", query: "термокружка" }, ENABLED)).toBe("aliexpress");
    expect(commissionStoreForIdea({ name: "Робот-пылесос", query: "робот пылесос" }, ENABLED)).toBe("aliexpress");
    expect(commissionStoreForIdea({ name: "Сертификат в спа", query: "подарочный сертификат спа" }, ENABLED)).toBeNull();
    expect(commissionStoreForIdea({ name: "Кулон с гравировкой", query: "кулон с гравировкой" }, ENABLED)).toBeNull();
  });

  test("does not send a banned AliExpress query to AliExpress", () => {
    expect(commissionStoreForIdea({ name: "Конструктор LEGO", query: "набор lego" }, ENABLED)).toBeNull();
  });
});

test("counts gift-guide ideas by the shop that will earn the commission", () => {
  const counts: Record<string, number> = { marketplace: 0 };
  for (const content of Object.values(GIFT_IDEAS)) {
    for (const idea of content!.groups.flatMap((group) => group.ideas)) {
      const shop = commissionStoreForIdea(idea, ENABLED) ?? "marketplace";
      counts[shop] = (counts[shop] ?? 0) + 1;
    }
  }
  // 369 идей. Раньше у каждой было 3 ссылки на маркетплейсы (1 107). Теперь 291 идея — одна ссылка в магазин с комиссией, 78 идей — по-прежнему 3 маркетплейса (234 ссылки).
  expect(counts).toEqual({
    marketplace: 78,
    ormatek: 11,
    aliexpress: 128,
    deparfum: 9,
    letual: 5,
    mts: 53,
    chitaigorod: 34,
    sportmaster: 26,
    lamoda: 25,
  });
});
