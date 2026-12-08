// Список партнёрских программ. У части магазинов deeplink уже лежит в коде
// (packages/db/src/affiliate.ts) и переменная окружения только заменяет его.

export const YANDEX_MARKET_REFERRAL_ENV = "YANDEX_MARKET_REFERRAL_TEMPLATE";

export type AffiliateOfferAction = "join" | "connected" | "optional" | "skip";

export type AffiliateOffer = {
  env: string;
  store: string | null;
  title: string;
  action: AffiliateOfferAction;
  note: string;
};

// «connected» — на сайте 8 декабря 2026 карточки или поиск этого магазина уже уходили в Admitad.
// Это наблюдение с публичных страниц, а не проверка кабинета.
export const AFFILIATE_OFFERS: readonly AffiliateOffer[] = [
  {
    env: "AFFILIATE_OZON_TEMPLATE",
    store: "ozon",
    title: "Такпродам — Ozon",
    action: "skip",
    note: "У Такпродам нет deeplink на страницу поиска. Подборки больше не ведут в поиск Ozon, кроме идей, которым не подошёл ни один магазин с комиссией. Готовые ссылки на отдельные товары остаются.",
  },
  {
    env: "AFFILIATE_WILDBERRIES_TEMPLATE",
    store: "wildberries",
    title: "Такпродам — Wildberries",
    action: "skip",
    note: "Поиск Wildberries на подборках заменён магазином, который платит комиссию. Переменную можно не заполнять.",
  },
  {
    env: "AFFILIATE_YANDEX_MARKET_TEMPLATE",
    store: "yandex_market",
    title: "Такпродам — Яндекс Маркет",
    action: "skip",
    note: "Поиск Яндекс Маркета на подборках заменён магазином с комиссией. Свой кабинет Маркета не нужен.",
  },
  {
    env: "AFFILIATE_GOLDAPPLE_TEMPLATE",
    store: "goldapple",
    title: "Золотое Яблоко",
    action: "skip",
    note: "Парфюм и косметика в подборках идут в Де-Парфюм и ЛЭТУАЛЬ. Отдельный оффер Золотого Яблока не нужен.",
  },
  {
    env: "AFFILIATE_ORMATEK_TEMPLATE",
    store: "ormatek",
    title: "Ormatek",
    action: "connected",
    note: "Шаблон уже лежит в .env на сервере. В код его не копировали. Постельные идеи ведут в поиск Ormatek, когда эта переменная задана.",
  },
  {
    env: "AFFILIATE_LETUAL_TEMPLATE",
    store: "letual",
    title: "ЛЭТУАЛЬ",
    action: "connected",
    note: "Шаблон уже лежит в .env на сервере. Косметика в подборках ведёт сюда, а если переменная пустая — в Де-Парфюм.",
  },
  {
    env: "AFFILIATE_SELA_TEMPLATE",
    store: "sela",
    title: "Sela",
    action: "connected",
    note: "Шаблон уже лежит в .env на сервере. Одежда в подборках ведёт в Lamoda: у неё есть проверенный deeplink в коде.",
  },
  {
    env: "AFFILIATE_CHITAIGOROD_TEMPLATE",
    store: "chitaigorod",
    title: "Читай-город",
    action: "connected",
    note: "На сайте уже уходит в Admitad.",
  },
  {
    env: "AFFILIATE_LAMODA_TEMPLATE",
    store: "lamoda",
    title: "Lamoda",
    action: "connected",
    note: "На сайте уже уходит в Admitad.",
  },
  {
    env: "AFFILIATE_TEFAL_TEMPLATE",
    store: "tefal",
    title: "Tefal",
    action: "connected",
    note: "На сайте уже уходит в Admitad.",
  },
  {
    env: "AFFILIATE_KRUPS_TEMPLATE",
    store: "krups",
    title: "KRUPS",
    action: "connected",
    note: "На сайте уже уходит в Admitad.",
  },
  {
    env: "AFFILIATE_MTS_TEMPLATE",
    store: "mts",
    title: "МТС Shop",
    action: "connected",
    note: "На сайте уже уходит в Admitad.",
  },
  {
    env: "AFFILIATE_SPORTMASTER_TEMPLATE",
    store: "sportmaster",
    title: "Спортмастер",
    action: "connected",
    note: "На сайте уже уходит в Admitad.",
  },
  {
    env: "AFFILIATE_DEPARFUM_TEMPLATE",
    store: "deparfum",
    title: "Де-Парфюм",
    action: "connected",
    note: "На сайте уже уходит в Admitad.",
  },
  {
    env: "AFFILIATE_ALIEXPRESS_TEMPLATE",
    store: "aliexpress",
    title: "AliExpress WW",
    action: "connected",
    note: "Deeplink программы AliExpress WW (aliexpress.com) записан в коде. Программу RU&CIS по-прежнему не собираем шаблоном.",
  },
  {
    env: "AFFILIATE_RESTORE_TEMPLATE",
    store: "restore",
    title: "re:Store",
    action: "connected",
    note: "Deeplink записан в коде. Техника Apple в подборках ведёт в поиск re-store.ru.",
  },
  {
    env: "AFFILIATE_OTHER_TEMPLATE",
    store: "other",
    title: "Остальные магазины",
    action: "skip",
    note: "Общий шаблон. Пустой, пока нет одной программы на все прочие сайты.",
  },
  {
    env: YANDEX_MARKET_REFERRAL_ENV,
    store: "yandex_market",
    title: "Реферальная программа Яндекс Маркета",
    action: "optional",
    note: "optional: register in Яндекс Маркет partner program. Свой кабинет Маркета не нужен: поиск Маркета пойдёт через Admitad, когда заполнен AFFILIATE_YANDEX_MARKET_TEMPLATE. Эту переменную оставьте пустой. Реферальная программа выдаёт ссылку на каждый товар отдельно, универсального кода в репозитории нет.",
  },
];

export function offersToJoin(): readonly AffiliateOffer[] {
  return AFFILIATE_OFFERS.filter((offer) => offer.action === "join");
}

export function optionalAffiliateOffers(): readonly AffiliateOffer[] {
  return AFFILIATE_OFFERS.filter((offer) => offer.action === "optional");
}
