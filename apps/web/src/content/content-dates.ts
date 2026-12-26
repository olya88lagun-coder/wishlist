// Даты содержательных изменений, подтверждённые git history.
// Обновлять при правке соответствующего содержимого, не при сборке или запросе.

import { NEW_YEAR_CONTENT_UPDATED, NEW_YEAR_LANDING_SLUGS } from "./new-year-landings";

// 778f6af: на главной появился видимый блок подборок подарков.
// 2026-10-22: новый заголовок, поле AI-подбора на первом экране и блок вопросов.
// 2026-11-25: бренд в первом экране, новый основной CTA и перенос примера списка ниже героя (#130).
// 2026-12-26: основной CTA ведёт к созданию на сайте, уточнены H1, сниппет, поводы и FAQ.
export const HOME_CONTENT_UPDATED = "2026-12-26";

// ad8cc75: в навигацию хаба добавлена подборка спортивных подарков.
// 2026-10-22: новый заголовок про AI-подбор и блок вопросов.
export const GIFTS_HUB_CONTENT_UPDATED = "2026-10-22";

// c3c2cc9: общий шаблон обычных подборок получил пояснение о примерных ценах.
// Изменение относится ко всем этим подборкам, включая книги, спорт и бюджеты.
// Детские страницы используют отдельный шаблон и CHILDREN_CONTENT_UPDATED.
// 2026-10-22: общий шаблон получил ссылки на соседние подборки и разметку FAQPage.
export const GIFT_COLLECTION_CONTENT_UPDATED = "2026-10-22";

// 2026-11-05: новогодняя подборка и подборка для Тайного Санты обновлены под 2027 год.
// 2026-12-09: у новогоднего хаба появились страницы по человеку и бюджету.
const GIFT_COLLECTION_UPDATES: Partial<Record<string, string>> = {
  "new-year": NEW_YEAR_CONTENT_UPDATED,
  "secret-santa": "2026-11-05",
  ...Object.fromEntries(NEW_YEAR_LANDING_SLUGS.map((slug) => [slug, NEW_YEAR_CONTENT_UPDATED])),
};

export function giftCollectionUpdated(slug: string): string {
  return GIFT_COLLECTION_UPDATES[slug] ?? GIFT_COLLECTION_CONTENT_UPDATED;
}

// 2026-11-05: открытая для поиска страница игры «Тайный Санта онлайн».
export const SANTA_LANDING_UPDATED = "2026-11-05";
