"use client";

import Link from "next/link";
import { trackEvent } from "@/lib/analytics";

export function SantaWishlistLink({ href, signedIn }: { href: string; signedIn: boolean }) {
  return (
    <Link
      className="button"
      href={href}
      onClick={() => trackEvent("guest_wishlist_cta_click", { destination: "site", placement: "santa_game", signed_in: signedIn })}
    >
      Добавить желания
    </Link>
  );
}
