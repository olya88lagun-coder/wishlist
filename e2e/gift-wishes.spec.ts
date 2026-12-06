import { expect, test } from "@playwright/test";
import { blockMetrika } from "./analytics-counter";

test("an owner shares text-only wishes, then edits and clears them", async ({ page, browser, viewport }) => {
  await blockMetrika(page.context());
  const stamp = Date.now().toString(36);
  const title = `Пожелания ${stamp}`;
  const first = "Люблю листовой чай.\nПожалуйста, без сладкого.";
  await page.goto(`/api/dev/login?name=Wishes-${stamp}`);
  await expect(page).toHaveURL(/\/lists$/);
  if (!(await page.getByLabel("Название", { exact: true }).isVisible())) await page.getByText("Новый список").click();
  await page.getByLabel("Название", { exact: true }).fill(title);
  await page.getByRole("button", { name: "Создать список" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  const text = page.getByRole("textbox", { name: "Пожелания к подаркам" });
  const save = page.getByRole("button", { name: "Сохранить пожелания" });
  await text.fill(first);
  await save.click();
  await expect(page.getByRole("status").filter({ hasText: "Пожелания сохранены" })).toBeVisible();
  await page.reload();
  await expect(text).toHaveValue(first);

  const href = await page.getByRole("link", { name: "Как видят гости" }).getAttribute("href");
  expect(href).toMatch(/^\/[A-Za-z0-9]{10}$/);
  const guest = await browser.newContext({ viewport });
  try {
    await blockMetrika(guest);
    const visitor = await guest.newPage();
    await visitor.goto(href!);
    const wishes = visitor.getByRole("region", { name: "Пожелания к подаркам" });
    await expect(wishes).toContainText("Люблю листовой чай.");
    await expect(wishes).toContainText("Пожалуйста, без сладкого.");
    await expect(visitor.getByText("Пока пусто")).toHaveCount(0);
    await expect(visitor.getByRole("button", { name: "Я подарю" })).toHaveCount(0);
    await expect(visitor.getByRole("textbox", { name: "Пожелания к подаркам" })).toHaveCount(0);

    await page.bringToFront();
    const edited = "Лучше сертификат в книжный.";
    await text.fill(edited);
    await expect(page.getByRole("region", { name: "Пожелания к подаркам" }).getByText(`${edited.length} / 600`, { exact: true })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Пожелания сохранены" })).toHaveCount(0);
    await save.click();
    await expect(page.getByRole("status").filter({ hasText: "Пожелания сохранены" })).toBeVisible();
    await visitor.reload();
    await expect(wishes).toContainText("Лучше сертификат в книжный.");
    await expect(wishes).not.toContainText("Люблю листовой чай.");

    await text.fill("");
    await save.click();
    await expect(page.getByRole("status").filter({ hasText: "Пожелания удалены" })).toBeVisible();
    await visitor.reload();
    await expect(wishes).toHaveCount(0);
    await expect(visitor.getByText("Пока пусто")).toBeVisible();
  } finally {
    await guest.close();
  }
});
