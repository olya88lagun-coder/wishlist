"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

type Props = {
  href: string;
  store: string;
  source: string;
  placement: "brand_catalog" | "editorial_search" | "finder_search";
  isPartner: boolean;
  product?: string;
  className?: string;
  children: ReactNode;
};

// The goal measures outbound intent, not a sale. Never forward a search query,
// user-entered interests or a destination URL to analytics.
export function TrackedStoreLink({ href, store, source, placement, isPartner, product, className, children }: Props) {
  function track() {
    if (placement === "finder_search") trackEvent("gift_finder_product_click", { store });
    if (isPartner) trackEvent("partner_product_click", { store, source, placement, ...(product ? { product } : {}) });
  }

  return (
    <a className={className} href={href} target="_blank" rel="sponsored nofollow noopener noreferrer"
      onClick={track} onAuxClick={(event) => { if (event.button === 1) track(); }}>
      {children}
    </a>
  );
}
