// Список партнёрских программ сайта. Коды площадок и erid здесь не хранятся:
// их вписывают в переменные окружения на сервере. Пустая переменная — ссылка идёт в магазин как есть.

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
    action: "join",
    note: "Поиск Ozon на подборках открывается без партнёрской метки. В Admitad подключите программу Такпродам для Ozon, откройте deeplink и в шаблоне замените адрес страницы на {url}. Готовые ссылки takprdm.ru на отдельные товары шаблоном не являются: у каждой свой код.",
  },
  {
    env: "AFFILIATE_WILDBERRIES_TEMPLATE",
    store: "wildberries",
    title: "Такпродам — Wildberries",
    action: "join",
    note: "Поиск Wildberries тоже открывается без метки. Нужна программа Такпродам для Wildberries и её deeplink в эту переменную, с {url} вместо адреса страницы.",
  },
  {
    env: "AFFILIATE_YANDEX_MARKET_TEMPLATE",
    store: "yandex_market",
    title: "Такпродам — Яндекс Маркет",
    action: "join",
    note: "В сентябре 2026 Такпродам запустил Яндекс Маркет. Если в кабинете программа называется отдельно «Яндекс Маркет», подключайте её. Deeplink вставьте сюда. Пока переменная пустая, поиск Маркета открывается напрямую.",
  },
  {
    env: "AFFILIATE_GOLDAPPLE_TEMPLATE",
    store: "goldapple",
    title: "Золотое Яблоко",
    action: "join",
    note: "Подключите программу «Золотое Яблоко» в Admitad и вставьте deeplink. После этого на идеях про парфюм и косметику появится кнопка магазина, а ссылки из вишлистов гостей пойдут через Admitad. Запрещённые бренды программы по-прежнему открываются без метки.",
  },
  {
    env: "AFFILIATE_ORMATEK_TEMPLATE",
    store: "ormatek",
    title: "Ormatek",
    action: "join",
    note: "Карточки уже есть в подборках, но скрыты, пока шаблон пуст. Подключите программу Ormatek и вставьте deeplink.",
  },
  {
    env: "AFFILIATE_LETUAL_TEMPLATE",
    store: "letual",
    title: "ЛЭТУАЛЬ",
    action: "join",
    note: "10 ноября 2026 программу уже выбирали в кабинете. Если deeplink ещё не вписан на сервере, впишите его: иначе ссылки гостей на letu.ru идут без комиссии. Запрещённые бренды открываются без метки.",
  },
  {
    env: "AFFILIATE_SELA_TEMPLATE",
    store: "sela",
    title: "Sela",
    action: "join",
    note: "10 ноября 2026 программу уже выбирали в кабинете. Если deeplink ещё не вписан на сервере, впишите его: иначе ссылки гостей на sela.ru идут без комиссии. Правила программы в код ещё не перенесены — прочитайте карточку перед включением.",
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
    title: "AliExpress",
    action: "skip",
    note: "Не подключаем: с 17 октября 2026 deeplink этой программы нельзя собирать шаблоном.",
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
