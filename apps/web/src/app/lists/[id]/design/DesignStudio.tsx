"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { EXTRA_DESIGNS, orderedThemes, type CatalogThemeId } from "@wishlist/core";
import { Check, CreditCard, Palette } from "lucide-react";
import type { DesignAccess, WishlistTheme as Theme } from "@wishlist/db";
import { WishlistTheme } from "@/components/WishlistTheme";
import { CelebrationHeading } from "@/components/CelebrationHeading";
import { trackEvent } from "@/lib/analytics";
import { isAnalyticsTestTraffic } from "@/lib/analytics-test-traffic";
import { reportConfirmedDesignPurchase, type ConfirmedDesignPurchase } from "@/lib/design-analytics";
import { checkDesignPaymentAction, checkoutDesignAction, selectThemeAction } from "./actions";
import { getDesignCheckoutPrice, isUnsavedSelection } from "./design-state";

export function DesignStudio({ wishlistId, title, eventDate, access, salesEnabled, testMode, offerUrl, receiptByProvider = false, publicHref, preview, invitationEditor, letterEditor, defaultTheme = "children", initialTheme, checkOnReturn = false, confirmedPurchase }: {
  wishlistId: string; title: string; eventDate?: string | null; access: DesignAccess; salesEnabled: boolean; testMode: boolean; offerUrl: string | null; receiptByProvider?: boolean; publicHref?: string; preview: ReactNode; invitationEditor?: ReactNode; letterEditor?: ReactNode; defaultTheme?: Theme; initialTheme?: Theme; checkOnReturn?: boolean; confirmedPurchase?: ConfirmedDesignPurchase | null;
}) {
  // initialTheme: переход по ссылке «Написать ответ» сразу открывает новогоднюю тему с формой письма
  const startTheme = initialTheme ?? (access.children || access.newYear || access.celebration || access.additionalThemes?.length ? access.theme : defaultTheme);
  const [theme, setTheme] = useState<Theme>(startTheme);
  const [product, setProduct] = useState("children_invitation");
  const [holidayProduct, setHolidayProduct] = useState("new_year_letter");
  const [checkout, buy, buying] = useActionState(checkoutDesignAction.bind(null, wishlistId), { message: "" });
  const [selection, select, saving] = useActionState(selectThemeAction.bind(null, wishlistId), { message: "" });
  const viewedList = useRef<string | null>(null);
  useEffect(() => {
    if (viewedList.current === wishlistId) return;
    viewedList.current = wishlistId;
    trackEvent("design_studio_open");
  }, [wishlistId]);
  useEffect(() => {
    if (!confirmedPurchase || isAnalyticsTestTraffic()) return;
    try {
      reportConfirmedDesignPurchase(window.localStorage, confirmedPurchase, trackEvent);
    } catch { /* Analytics must never interfere with payment confirmation. */ }
  }, [confirmedPurchase]);
  useEffect(() => { setTheme(startTheme); }, [startTheme]);
  useEffect(() => {
    if (checkOnReturn) void checkDesignPaymentAction(wishlistId).catch(() => {});
  }, [checkOnReturn, wishlistId]);
  const extra = EXTRA_DESIGNS.find((design) => design.id === theme);
  const celebration = theme === "celebration";
  const holiday = theme === "new-year";
  const child = theme === "children" || theme === "children-pink";
  const purchased = extra ? Boolean(access.additionalThemes?.includes(extra.id)) : celebration ? access.celebration : holiday ? access.newYear : child ? access.children : true;
  const unsaved = isUnsavedSelection(theme, access.theme, purchased);
  const selectedProduct = extra ? extra.id : celebration ? "celebration" : holiday ? (access.newYear ? "new_year_letter" : holidayProduct) : (access.children ? "children_invitation" : product);
  const checkoutPrice = getDesignCheckoutPrice(selectedProduct, access);

  /** Куплена ли конкретная тема каталога (для карточек). */
  const isPurchased = (id: CatalogThemeId): boolean => {
    if (id === "journal") return true;
    if (id === "children" || id === "children-pink") return access.children;
    if (id === "celebration") return access.celebration;
    if (id === "new-year") return access.newYear;
    return Boolean(access.additionalThemes?.includes(id));
  };

  const choose = (id: Theme) => {
    if (id === theme) return;
    setTheme(id);
    trackEvent("design_theme_select", { theme: id });
  };

  return <><section className="design-studio" aria-label="Оформление списка">
    <div className="design-choice">
      <form action={select}>
        <fieldset><legend>Тема и цвет</legend>
          <p className="muted">Выберите любую тему — пример вашего списка обновится бесплатно. Тема «Журнал» остаётся бесплатной.</p>
          <div className="design-theme-grid">
            {orderedThemes().map(({ entry, badge }) => {
              const active = theme === entry.id;
              const owned = isPurchased(entry.id);
              return <label key={entry.id} className={`design-theme-card${active ? " design-theme-card--active" : ""}`}>
                <input type="radio" name="theme" value={entry.id} checked={active} onChange={() => choose(entry.id)} className="visually-hidden" aria-label={entry.label} />
                {badge && <span className="design-theme-card__badge">{badge}</span>}
                {active && <span className="design-theme-card__check" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>}
                <span className="design-theme-card__thumb" data-theme={entry.id} aria-hidden="true" />
                <span className="design-theme-card__meta">
                  <span className="design-theme-card__name">{entry.label}</span>
                  {entry.price === 0
                    ? <span className="design-theme-card__price design-theme-card__price--free">Бесплатно</span>
                    : owned
                      ? <span className="design-theme-card__price design-theme-card__price--owned">Куплено</span>
                      : <span className="design-theme-card__price">{entry.price} ₽</span>}
                </span>
              </label>;
            })}
          </div>
        </fieldset>
        {!purchased && <p className="muted">Платная тема доступна для бесплатного предпросмотра. Гости пока видят сохранённое оформление.</p>}
        {unsaved && <p className="design-status" role="status">Это пока только предпросмотр. Нажмите «Применить», чтобы список стал таким.</p>}
        <button className={unsaved ? "button" : "button button--ghost"} disabled={saving || !purchased}><Palette aria-hidden="true" />{saving ? "Сохраняем…" : "Применить"}</button>
        {selection.message && <p role="status">{selection.message}</p>}
        {publicHref && !unsaved && <p><a href={publicHref} target="_blank" rel="noopener noreferrer">Посмотреть, как список видят гости</a></p>}
      </form>
    </div>
    <div className="design-preview"><p className="design-preview__label">Бесплатный предпросмотр · так будет выглядеть список</p><WishlistTheme theme={theme}>{theme !== "journal" ? <CelebrationHeading theme={theme} title={title} eventDate={eventDate} preview /> : <h2>{title}</h2>}{preview}</WishlistTheme></div>
    <div className="design-payment">
      {((extra && !purchased) || (celebration && !access.celebration) || (holiday && !access.letter) || (child && !access.invitation)) && <form action={buy} className="design-checkout" onSubmit={(event) => trackEvent("design_theme_pay_click", { theme, product: String(new FormData(event.currentTarget).get("product") ?? "") })}>
        <fieldset><legend>{extra ? `${extra.label} — 149 ₽` : celebration ? "Праздник — 149 ₽" : holiday ? access.newYear ? "Письмо от Деда Мороза" : "Новогоднее оформление" : access.children ? "Приглашение" : "Детское оформление"}</legend>
          {extra ? <label className="design-plan"><input type="radio" name="product" value={extra.id} checked readOnly /><span><strong>{extra.label}</strong><small>{extra.description}. Обложка и фон всей страницы. Без приглашения.</small></span><strong className="design-price">149 ₽</strong></label> : celebration ? <label className="design-plan"><input type="radio" name="product" value="celebration" checked readOnly /><span><strong>Праздник</strong><small>Золотое конфетти и праздничный фон. Для любого возраста.</small></span><strong className="design-price">149 ₽</strong></label> : holiday ? <>
            {!access.newYear && <label className="design-plan"><input type="radio" name="product" value="new_year" checked={holidayProduct === "new_year"} onChange={() => setHolidayProduct("new_year")} /><span><strong>Оформление</strong><small>Новогодний фон списка</small></span><strong className="design-price">149 ₽</strong></label>}
            <label className="design-plan"><input type="radio" name="product" value="new_year_letter" checked={access.newYear || holidayProduct === "new_year_letter"} onChange={() => setHolidayProduct("new_year_letter")} /><span><strong>{access.newYear ? "Добавить письмо от Деда Мороза" : "Оформление + письмо от Деда Мороза"}</strong><small>Именное письмо A4 для печати</small></span><strong className="design-price">{access.newYear ? "50 ₽" : "199 ₽"}</strong></label>
          </> : <>
            {!access.children && <label className="design-plan"><input type="radio" name="product" value="children" checked={product === "children"} onChange={() => setProduct("children")} /><span><strong>Оформление</strong><small>Голубая и розовая расцветки</small></span><strong className="design-price">149 ₽</strong></label>}
            <label className="design-plan"><input type="radio" name="product" value="children_invitation" checked={access.children || product === "children_invitation"} onChange={() => setProduct("children_invitation")} /><span><strong>{access.children ? "Добавить приглашение" : "Оформление + приглашение"}</strong><small>PNG для MAX, Telegram и ВК</small></span><strong className="design-price">{access.children ? "50 ₽" : "199 ₽"}</strong></label>
          </>}
        </fieldset>
        <p className="muted">Разовая покупка для этого списка. Без подписки.</p>
        {salesEnabled ? <>
          {testMode && <p className="design-status">Тестовая оплата. Платные функции не активируются.</p>}
          <div className="field ym-hide-content"><label htmlFor="design-email">{receiptByProvider ? "Email для чека" : "Email для связи по заказу"}</label><input id="design-email" name="email" type="email" required maxLength={254} autoComplete="email" className="input ym-disable-keys" />
            {!receiptByProvider && <p className="muted">Чек самозанятого из «Мой налог» оформляется после оплаты.</p>}</div>
          <label className="checkbox"><input type="checkbox" name="consent" required /><span>Принимаю <a href={offerUrl!} target="_blank" rel="noopener noreferrer">условия покупки</a></span></label>
          <button className="button" disabled={buying}><CreditCard aria-hidden="true" />{buying ? "Переходим к оплате…" : `Перейти к оплате — ${checkoutPrice} ₽`}</button>
        </> : <button className="button" disabled>Оплата пока недоступна</button>}
        {checkout.message && <p className="error" role="alert">{checkout.message}</p>}
      </form>}
      {extra && purchased && <p className="row"><Check size={18} aria-hidden="true" />Оформление «{extra.label}» куплено</p>}
      {celebration && access.celebration && <p className="row"><Check size={18} aria-hidden="true" />Оформление «Праздник» куплено</p>}
      {holiday && access.newYear && <p className="row"><Check size={18} aria-hidden="true" />{access.letter ? "Новогоднее оформление и письмо куплены" : "Новогоднее оформление куплено"}</p>}
      {child && access.invitation && <p className="row"><Check size={18} aria-hidden="true" />Оформление и приглашение куплены</p>}
    </div>
  </section>{child && invitationEditor}{holiday && letterEditor}</>;
}
