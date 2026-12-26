import type { DesignAccess, WishlistTheme } from "@wishlist/db";

// Выбор цвета в студии меняет только предпросмотр; на странице он сохраняется кнопкой «Применить».
export function isUnsavedSelection(selected: WishlistTheme, saved: WishlistTheme, purchased: boolean): boolean {
  return purchased && selected !== saved;
}

// Только отображение выбранного тарифа. Сумму заказа повторно определяет сервер.
export function getDesignCheckoutPrice(product: string, access: Pick<DesignAccess, "children" | "newYear">): number {
  if (product === "children_invitation") return access.children ? 50 : 199;
  if (product === "new_year_letter") return access.newYear ? 50 : 199;
  return 149;
}
