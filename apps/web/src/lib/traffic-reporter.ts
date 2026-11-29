import type { TrafficEvent } from "@wishlist/core";
import type { CookieConsentValue } from "./cookie-consent";
import { isAnalyticsTestTraffic } from "./analytics-test-traffic";

type TrafficBrowser = {
  location: { hostname: string; protocol: string; search: string; hash: string };
  sessionStorage: Pick<Storage, "getItem" | "setItem" | "removeItem">;
  fetch(url: string, options: RequestInit): Promise<unknown>;
};

export function createTrafficReporter(target: TrafficBrowser) {
  let entered = false;
  let excluded = false;
  const send = (event: TrafficEvent) => {
    if (excluded) return;
    if (target.location.hostname !== "my-wish-list.online" || target.location.protocol !== "https:") return;
    const launchData = [new URLSearchParams(target.location.search), new URLSearchParams(target.location.hash.slice(1))]
      .some(params => Array.from(params.keys()).some(key => key.toLowerCase() === "tgwebappdata"));
    if (launchData || isAnalyticsTestTraffic(target)) { excluded = true; return; }
    try {
      void target.fetch("/api/traffic", {
        method: "POST", body: event, headers: { "Content-Type": "text/plain" },
        credentials: "omit", referrerPolicy: "no-referrer", keepalive: true, cache: "no-store",
      }).catch(() => {});
    } catch { /* Диагностика не влияет на вход и выбор cookie. */ }
  };
  return {
    entry(choice: CookieConsentValue | null) {
      if (entered) return;
      entered = true;
      send(choice === null ? "entry_unset" : choice === "accepted" ? "entry_accepted" : "entry_rejected");
    },
    choice(value: CookieConsentValue) { send(value === "accepted" ? "choice_accepted" : "choice_rejected"); },
  };
}
