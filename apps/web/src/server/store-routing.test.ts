import { afterEach, expect, test } from "vitest";
import { enabledCommissionStores } from "./store-routing";

const original = { ...process.env };
afterEach(() => {
  process.env = { ...original };
});

test("shops with a built-in deeplink are offered even when the env template is empty", () => {
  for (const name of ["AFFILIATE_CHITAIGOROD_TEMPLATE", "AFFILIATE_LAMODA_TEMPLATE", "AFFILIATE_ALIEXPRESS_TEMPLATE", "AFFILIATE_ORMATEK_TEMPLATE", "AFFILIATE_LETUAL_TEMPLATE", "AFFILIATE_SELA_TEMPLATE"]) {
    delete process.env[name];
  }
  expect(enabledCommissionStores()).toEqual([
    "chitaigorod", "sportmaster", "lamoda", "deparfum", "restore", "mts", "aliexpress",
  ]);

  process.env.AFFILIATE_ORMATEK_TEMPLATE = "https://ad.example/g/CODE/?ulp={url}";
  process.env.AFFILIATE_LETUAL_TEMPLATE = "https://ad.example/g/CODE2/?ulp={url}";
  expect(enabledCommissionStores()).toEqual([
    "chitaigorod", "sportmaster", "lamoda", "deparfum", "letual", "restore", "mts", "ormatek", "aliexpress",
  ]);
});
