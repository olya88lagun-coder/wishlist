import { EXTRA_DESIGNS } from "@wishlist/core";
import Link from "next/link";
import type { DesignAccess } from "@wishlist/db";

const EXTRA_NAMES = Object.fromEntries(EXTRA_DESIGNS.map((design) => [design.id, `Оформление «${design.label}»`]));
const THEME_NAMES: Partial<Record<DesignAccess["theme"], string>> = {
  ...EXTRA_NAMES,
  celebration: "Оформление «Праздник»",
  children: "Голубое оформление",
  "children-pink": "Розовое оформление",
  "new-year": "Новогоднее оформление",
};

// Заметная карточка над инструментами списка: оформление раньше пряталось внизу страницы, под настройками.
export function DesignPromo({ wishlistId, access, newYear = false }: { wishlistId: string; access: DesignAccess; newYear?: boolean }) {
  const owned = access.children || access.newYear || access.celebration || Boolean(access.additionalThemes?.length);
  const themeName = THEME_NAMES[access.theme];
  const href = `/lists/${wishlistId}/design`;
  return (
    <section className="owner-design-promo" aria-label="Оформление списка">
      <div className="owner-design-promo__copy">
        <p className="owner-section-kicker">{owned ? "Оформление" : "От 149 ₽ · без подписки"}</p>
        <h2>{!owned ? "Оформите список" : themeName ?? "Оформление куплено, но не применено"}</h2>
        <p>
          {!owned
            ? newYear
              ? "Новогодний фон для страницы, которую увидят гости, и именное письмо от Деда Мороза для печати."
              : "Выберите праздничную тему, например золотую, свадебную или цветочную. Гости увидят оформленную страницу списка. Для детского праздника можно добавить приглашение."
            : themeName ? access.invitation ? "Можно сменить цвет или создать приглашение." : "Оформление уже видно гостям. Здесь можно выбрать другую тему." : "Выберите цвет и нажмите «Применить»."}
        </p>
        {!owned && <p>Примерьте оформление бесплатно. Покупка разовая, для одного списка.</p>}
      </div>
      <div className="owner-design-promo__action">
        <span className="owner-design-promo__swatches" aria-hidden="true">
          <i className="design-swatch design-swatch--celebration" /><i className="design-swatch design-swatch--blue" /><i className="design-swatch design-swatch--pink" /><i className="design-swatch design-swatch--new-year" />
        </span>
        <Link className={owned ? "button button--ghost" : "button"} href={href}>{owned ? access.invitation ? "Цвет и приглашение" : "Настроить оформление" : "Посмотреть оформление"}</Link>
      </div>
    </section>
  );
}
