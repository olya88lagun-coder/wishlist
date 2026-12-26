import type { AnalyticsEvent, AnalyticsParams } from "./analytics-events";

export type ConfirmedDesignPurchase = { id: string; product: string; amountKopecks: number };

// This is a browser observation of an already confirmed database purchase,
// not a ledger. The order identifier is local only and is never sent to Metrika.
const KEY = "wl_reported_design_purchases";
export function reportConfirmedDesignPurchase(
  storage: Pick<Storage, "getItem" | "setItem">,
  order: ConfirmedDesignPurchase,
  track: (event: AnalyticsEvent, params?: AnalyticsParams) => void,
): boolean {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(KEY) ?? "[]");
    const ids = Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string").slice(-200) : [];
    if (ids.includes(order.id)) return false;
    // Persist before tracking to suppress repeat page loads/React effects.
    storage.setItem(KEY, JSON.stringify([...ids, order.id].slice(-200)));
    track("design_payment_succeeded", { product: order.product, amount_kopecks: order.amountKopecks });
    return true;
  } catch {
    // If storage is blocked, don't emit an event that would repeat on refresh.
    return false;
  }
}
