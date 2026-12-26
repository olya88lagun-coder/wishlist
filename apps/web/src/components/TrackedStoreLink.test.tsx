import type { MouseEvent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { trackEvent } from "@/lib/analytics";
import { TrackedStoreLink } from "./TrackedStoreLink";

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

const base = {
  href: "/go/search?store=mts&q=private-query", store: "mts", source: "gifts/birthday", 
  placement: "editorial_search" as const, isPartner: true, children: "В магазин",
};

beforeEach(() => { vi.clearAllMocks(); });

test("tracks a sponsored editorial search without the query or href", () => {
  const link = TrackedStoreLink(base);
  link.props.onClick();
  expect(trackEvent).toHaveBeenCalledTimes(1);
  expect(trackEvent).toHaveBeenCalledWith("partner_product_click", { store: "mts", source: "gifts/birthday", placement: "editorial_search" });
  const html = renderToStaticMarkup(link);
  expect(html).toContain('rel="sponsored nofollow noopener noreferrer"');
  expect(html).toContain('target="_blank"');
  expect(html).toContain('/go/search?store=mts&amp;q=private-query');
});

test("does not count an ordinary editorial search as a partner click", () => {
  TrackedStoreLink({ ...base, isPartner: false }).props.onClick();
  expect(trackEvent).not.toHaveBeenCalled();
});

test("preserves the finder goal and adds partner intent only for sponsored stores", () => {
  TrackedStoreLink({ ...base, placement: "finder_search", isPartner: false }).props.onClick();
  expect(trackEvent).toHaveBeenCalledWith("gift_finder_product_click", { store: "mts" });
  vi.clearAllMocks();
  TrackedStoreLink({ ...base, placement: "finder_search" }).props.onClick();
  expect(trackEvent).toHaveBeenCalledTimes(2);
  expect(trackEvent).toHaveBeenCalledWith("partner_product_click", { store: "mts", source: "gifts/birthday", placement: "finder_search" });
});

test("brand offer reports its public ID, and middle click is tracked but right click is not", () => {
  const link = TrackedStoreLink({ ...base, placement: "brand_catalog", product: "mts-iphone" });
  link.props.onAuxClick({ button: 2 } as MouseEvent<HTMLAnchorElement>);
  expect(trackEvent).not.toHaveBeenCalled();
  link.props.onAuxClick({ button: 1 } as MouseEvent<HTMLAnchorElement>);
  expect(trackEvent).toHaveBeenCalledWith("partner_product_click", { store: "mts", source: "gifts/birthday", placement: "brand_catalog", product: "mts-iphone" });
});
