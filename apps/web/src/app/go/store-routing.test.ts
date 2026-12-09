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

  test("does not confuse a t-shirt with football or a power tool with a phone battery", () => {
    expect(commissionStoreForIdea({ name: "Футболка", query: "футболка мужская" }, ENABLED)).toBe("lamoda");
    expect(commissionStoreForIdea({ name: "Футболочка", query: "футболочка детская" }, ENABLED)).toBe("lamoda");
    expect(commissionStoreForIdea({ name: "Футбольный мяч", query: "футбольный мяч" }, ENABLED)).toBe("sportmaster");
    expect(commissionStoreForIdea({ name: "Аккумуляторная отвёртка", query: "аккумуляторная отвертка" }, ENABLED)).toBe("aliexpress");
    expect(commissionStoreForIdea({ name: "Портативный аккумулятор", query: "повербанк 20000" }, ENABLED)).toBe("mts");
  });

  test("keeps trips and memberships off shop search, and follows the query rather than the title", () => {
    expect(commissionStoreForIdea({ name: "Поездка на несколько дней", query: "тур на выходные" }, ENABLED)).toBeNull();
    expect(commissionStoreForIdea({ name: "Поездка на выходные", query: "поездка на выходные" }, ENABLED)).toBeNull();
    expect(commissionStoreForIdea({ name: "Поездка на лыжах", query: "поездка на лыжах" }, ENABLED)).toBeNull();
    expect(commissionStoreForIdea({ name: "Романтическая поездка", query: "романтическая поездка" }, ENABLED)).toBeNull();
    expect(commissionStoreForIdea({ name: "Роман", query: "роман подарочное издание" }, ENABLED)).toBe("chitaigorod");
    expect(commissionStoreForIdea({ name: "Плед в дорогу", query: "плед в поездку" }, ENABLED)).toBe("ormatek");
    expect(commissionStoreForIdea({ name: "Наушники для дороги", query: "наушники для поездки" }, ENABLED)).toBe("mts");
    expect(commissionStoreForIdea({ name: "Книга о путешествии", query: "книга о поездке" }, ENABLED)).toBe("chitaigorod");
    expect(commissionStoreForIdea({ name: "Наушники про дорогу", query: "наушники про поездку" }, ENABLED)).toBe("mts");
    expect(commissionStoreForIdea({ name: "Годовой абонемент", query: "абонемент в фитнес клуб" }, ENABLED)).toBeNull();
    expect(commissionStoreForIdea({ name: "Брелок или держатель для наушников", query: "брелок кожаный" }, ENABLED)).toBe("aliexpress");
    expect(commissionStoreForIdea({ name: "Ароматический диффузор или свеча", query: "ароматический диффузор для дома" }, ENABLED)).toBe("aliexpress");
    expect(commissionStoreForIdea({ name: "Шёлковый платок", query: "шелковый платок" }, ENABLED)).toBe("lamoda");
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
  // 554 идеи. 474 идут в один магазин с комиссией, 80 остаются на трёх маркетплейсах (240 ссылок).
  expect(counts).toEqual({
    marketplace: 80,
    ormatek: 20,
    aliexpress: 190,
    letual: 9,
    mts: 73,
    deparfum: 16,
    lamoda: 65,
    sportmaster: 29,
    chitaigorod: 72,
  });
});
