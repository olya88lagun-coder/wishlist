import { expect, test, vi } from "vitest";
import { reportConfirmedDesignPurchase } from "./design-analytics";

test("confirmed purchase is reported once per browser, without order identifiers", () => {
  const data = new Map<string, string>();
  const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
  const track = vi.fn();
  const order = { id: "order-private", product: "celebration", amountKopecks: 14900 };
  expect(reportConfirmedDesignPurchase(storage, order, track)).toBe(true);
  expect(reportConfirmedDesignPurchase(storage, order, track)).toBe(false);
  expect(track).toHaveBeenCalledExactlyOnceWith("design_payment_succeeded", { product: "celebration", amount_kopecks: 14900 });
  expect(reportConfirmedDesignPurchase(storage, { ...order, id: "other" }, track)).toBe(true);
  expect(track).toHaveBeenCalledTimes(2);
});

test("unavailable storage cannot crash checkout or emit repeated goals", () => {
  const track = vi.fn();
  expect(reportConfirmedDesignPurchase({ getItem: () => null, setItem: () => { throw Error("blocked"); } }, { id: "order", product: "children", amountKopecks: 14900 }, track)).toBe(false);
  expect(track).not.toHaveBeenCalled();
});
