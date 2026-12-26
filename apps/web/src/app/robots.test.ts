import { expect, test } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";
import { metadata as listsMetadata } from "./lists/layout";
import { metadata as guestMetadata } from "./[slug]/layout";
import { metadata as santaPrivateMetadata } from "./santa/layout";
import { metadata as santaPublicMetadata } from "./santa/page";
import { metadata as loginMetadata } from "./login/layout";
import { metadata as profileMetadata } from "./me/layout";
import { metadata as telegramMetadata } from "./tg/layout";

test("robots references the canonical sitemap and does not block public pages", () => {
  const data = robots();
  const rules = Array.isArray(data.rules) ? data.rules : [data.rules];
  const rule = rules.find((item) => item.userAgent === "*")!;
  expect(rule.allow).toBe("/");
  expect(data.sitemap).toBe(new URL("/sitemap.xml", sitemap()[0]!.url).href);
  const raw = rule.disallow;
  const disallowed = typeof raw === "string" ? [raw] : raw ?? [];
  expect(disallowed).toEqual(expect.arrayContaining(["/api/", "/go/", "/lists", "/login", "/me", "/tg"]));
  for (const entry of sitemap()) {
    expect(disallowed.some((path) => new URL(entry.url).pathname.startsWith(path))).toBe(false);
  }
});

test("private and shared-by-link areas retain their noindex metadata", () => {
  for (const metadata of [listsMetadata, guestMetadata, santaPrivateMetadata, loginMetadata, profileMetadata, telegramMetadata]) {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  }
  // The editorial Santa landing is public; game routes inherit noindex from layout.
  expect(santaPublicMetadata.robots).toEqual({ index: true, follow: true });
});
