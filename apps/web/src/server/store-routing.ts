import { isAffiliateStore } from "@wishlist/db";
import { COMMISSION_STORES, type CommissionStore } from "@/app/go/store-routing";
import { SEARCH_STORES } from "@/app/go/store-search";

// Магазины с deeplink: шаблон в коде или в переменной окружения на сервере.
export function enabledCommissionStores(): CommissionStore[] {
  return COMMISSION_STORES.filter((store) => isAffiliateStore(store));
}

// Рядом с этими магазинами нужна пометка «Реклама».
export function affiliateSearchStores(): string[] {
  return [...COMMISSION_STORES, ...SEARCH_STORES].filter((store) => isAffiliateStore(store));
}
