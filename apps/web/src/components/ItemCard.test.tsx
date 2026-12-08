import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ItemCard } from "./ItemCard";

test("marks a partner store link as sponsored and leaves an ordinary link without that mark", () => {
  const partner = renderToStaticMarkup(
    <ItemCard adLabel item={{ title: "Плед", sourceUrl: "https://www.ozon.ru/product/1/", priceKopecks: null, note: null, isMustHave: false, linkHref: "/go/item-1" }} />,
  );
  const plain = renderToStaticMarkup(
    <ItemCard item={{ title: "Плед", sourceUrl: "https://www.ozon.ru/product/1/", priceKopecks: null, note: null, isMustHave: false, linkHref: "/go/item-1" }} />,
  );

  expect(partner).toContain('rel="sponsored nofollow noopener noreferrer"');
  expect(plain).toContain('rel="noopener noreferrer nofollow"');
  expect(plain).not.toContain("sponsored");
});
