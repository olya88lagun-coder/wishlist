import { expect, test } from "@playwright/test";
import { blockMetrika } from "./analytics-counter";

test("only the organizer can delete a game, cancellation preserves it and deletion preserves wishes", async ({ page, browser }) => {
  test.setTimeout(90_000);
  await blockMetrika(page.context());
  await page.goto(`/api/dev/login?name=Santa-delete-${Date.now()}`);
  await page.goto("/santa/new");
  await page.getByLabel("Название игры").fill("Ошибочная игра");
  await page.getByLabel("Бюджет").fill("до 2000 ₽");
  await page.getByLabel("Дата обмена").fill("2026-12-25");
  await page.getByLabel("Ваше имя в игре").fill("Организатор");
  await page.getByRole("button", { name: "Создать игру" }).click();
  await expect(page).toHaveURL(/\/santa\/[0-9a-f-]{36}$/, { timeout: 15_000 });
  const gameUrl = page.url();
  const wishlistUrl = await page.getByRole("link", { name: "Мой список желаний", exact: true }).getAttribute("href");
  const joinLink = await page.getByLabel("Ссылка для участников").inputValue();

  const guestContext = await browser.newContext();
  await blockMetrika(guestContext);
  const guest = await guestContext.newPage();
  await guest.goto(joinLink);
  await guest.getByLabel("Ваше имя").fill("Участник");
  await guest.getByRole("button", { name: "Вступить в игру" }).click();
  const personalLink = await guest.getByLabel("Ваша личная ссылка").inputValue();
  await guest.getByRole("link", { name: "Перейти к игре" }).click();
  await expect(guest.getByRole("heading", { name: "Ошибочная игра", exact: true })).toBeVisible();
  await expect(guest.getByRole("button", { name: "Удалить игру", exact: true })).toHaveCount(0);

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Удалить игру", exact: true }).click();
  await expect(page).toHaveURL(gameUrl);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Ошибочная игра", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  page.once("dialog", async (dialog) => {
    expect(dialog.message()).toContain("Списки желаний участников сохранятся");
    await dialog.accept();
  });
  await page.getByRole("button", { name: "Удалить игру", exact: true }).click();
  await expect(page).toHaveURL(/\/lists$/);
  await expect(page.locator(`a[href="${new URL(gameUrl).pathname}"]`)).toHaveCount(0);
  await page.goto(wishlistUrl!);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Тайный Санта: Ошибочная игра");
  expect((await guest.goto(gameUrl))?.status()).toBe(404);
  expect((await guest.goto(joinLink))?.status()).toBe(404);
  expect((await guest.goto(personalLink))?.status()).toBe(404);
  await guestContext.close();
});
