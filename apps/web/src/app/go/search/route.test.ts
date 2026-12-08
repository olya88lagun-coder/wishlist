import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { storeSearchUrl } from "../store-search";

vi.mock("@wishlist/db", async () => {
  const actual = await vi.importActual<typeof import("@wishlist/db")>("@wishlist/db");
  return { ...actual, recordStoreSearchClick: vi.fn(async () => undefined) };
});
vi.mock("@/server/db", () => ({ getDb: vi.fn(() => ({})) }));

const { GET } = await import("./route");
const original = { ...process.env };

const request = (store: string, query: string) => new NextRequest(
  `https://my-wish-list.online/go/search?store=${store}&q=${encodeURIComponent(query)}&from=gifts%2Ffor-mom`,
);

describe("GET /go/search", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    process.env = { ...original };
  });

  test("opens Золотое Яблоко search instead of answering 400", async () => {
    delete process.env.AFFILIATE_GOLDAPPLE_TEMPLATE;

    const response = await GET(request("goldapple", "духи"));

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://goldapple.ru/catalogsearch/result?q=%D0%B4%D1%83%D1%85%D0%B8");
  });

  test("wraps Золотое Яблоко in the Admitad template when it is set", async () => {
    process.env.AFFILIATE_GOLDAPPLE_TEMPLATE = "https://ad.example/g/CODE/?erid=ERID&ulp={url}";
    const target = "https://goldapple.ru/catalogsearch/result?q=%D0%BA%D1%80%D0%B5%D0%BC";

    const response = await GET(request("goldapple", "крем"));

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(`https://ad.example/g/CODE/?erid=ERID&ulp=${encodeURIComponent(target)}`);
  });

  test("wraps Ozon, Wildberries and Yandex Market when their Admitad templates are set", async () => {
    process.env.AFFILIATE_OZON_TEMPLATE = "https://ad.example/ozon/?ulp={url}";
    process.env.AFFILIATE_WILDBERRIES_TEMPLATE = "https://ad.example/wb/?ulp={url}";
    process.env.AFFILIATE_YANDEX_MARKET_TEMPLATE = "https://ad.example/ym/?ulp={url}";

    const ozon = await GET(request("ozon", "плед"));
    const wb = await GET(request("wildberries", "плед"));
    const market = await GET(request("yandex_market", "плед"));

    expect(ozon.headers.get("location")).toContain("https://ad.example/ozon/?ulp=");
    expect(wb.headers.get("location")).toContain("https://ad.example/wb/?ulp=");
    expect(market.headers.get("location")).toContain("https://ad.example/ym/?ulp=");
  });

  test("wraps each connected shop search in its default Admitad template", async () => {
    for (const name of [
      "AFFILIATE_LAMODA_TEMPLATE", "AFFILIATE_SPORTMASTER_TEMPLATE", "AFFILIATE_CHITAIGOROD_TEMPLATE",
      "AFFILIATE_DEPARFUM_TEMPLATE", "AFFILIATE_RESTORE_TEMPLATE", "AFFILIATE_MTS_TEMPLATE", "AFFILIATE_ALIEXPRESS_TEMPLATE",
    ]) delete process.env[name];

    const samples = [
      ["lamoda", "платье"],
      ["sportmaster", "мяч"],
      ["chitaigorod", "книга"],
      ["deparfum", "парфюмерная вода женская"],
      ["restore", "iphone"],
      ["mts", "наушники"],
      ["aliexpress", "термокружка"],
    ] as const;

    for (const [store, query] of samples) {
      const response = await GET(request(store, query));
      const location = response.headers.get("location") ?? "";
      const target = storeSearchUrl(store, query);
      expect(response.status, store).toBe(302);
      expect(new URL(location).searchParams.get("ulp"), store).toBe(target);
      expect(location, store).not.toBe(target);
    }
  });

  test("keeps an unknown store on 400", async () => {
    const response = await GET(request("avito", "плед"));
    expect(response.status).toBe(400);
  });
});
