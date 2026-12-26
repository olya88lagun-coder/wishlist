type AnalyticsTrafficContext = {
  location: { search: string };
  sessionStorage: Pick<Storage, "getItem" | "setItem" | "removeItem">;
  __wlAnalyticsTestTraffic?: boolean;
  __wlAnalyticsTestTrafficStorageFailed?: boolean;
};

type MetrikaContext = {
  __wlMetrikaStarted?: boolean;
  __wlMetrikaReady?: boolean;
  ym?: ((id: number, action: string, ...args: unknown[]) => void) & { a?: unknown[] };
};

declare global {
  interface Window {
    __wlAnalyticsTestTraffic?: boolean;
    __wlAnalyticsTestTrafficStorageFailed?: boolean;
    __wlLoadMetrika?: () => void;
    __wlMetrikaStarted?: boolean;
  }
}

// Функция самодостаточна: тот же код выполняется в inline-загрузчике до tag.js.
export function isAnalyticsTestTraffic(target: AnalyticsTrafficContext = window): boolean {
  const marker = new URLSearchParams(target.location.search).get("analytics_test");
  const key = "wl_analytics_test";
  let marked = target.__wlAnalyticsTestTraffic ?? false;
  if (marker === "1" || marker === "0") {
    marked = marker === "1";
    try {
      if (marked) target.sessionStorage.setItem(key, "1");
      else target.sessionStorage.removeItem(key);
      target.__wlAnalyticsTestTrafficStorageFailed = false;
    } catch {
      target.__wlAnalyticsTestTrafficStorageFailed = true;
    }
  } else if (!target.__wlAnalyticsTestTrafficStorageFailed) {
    try { marked = target.sessionStorage.getItem(key) === "1"; }
    catch { target.__wlAnalyticsTestTrafficStorageFailed = true; }
  }
  target.__wlAnalyticsTestTraffic = marked;
  return marked;
}

// Официальное выключение SPA-счётчика: https://yandex.ru/support/metrica/ru/code/counter-spa-setup
// Как и reader выше, эта функция сериализуется в inline-загрузчик без внешних зависимостей.
export function stopMetrikaForTestTraffic(id: number, target: MetrikaContext = window): void {
  const wasStarted = target.__wlMetrikaStarted;
  const wasReady = target.__wlMetrikaReady;
  const hasCounter = Boolean(Reflect.get(target, `yaCounter${id}`));
  target.__wlMetrikaReady = false;
  target.__wlMetrikaStarted = false;
  const ym = target.ym;
  if (typeof ym !== "function") return;
  const buffered = ym.a;
  if (Array.isArray(buffered)) {
    // Меняем массив на месте: загруженная библиотека наблюдает именно за этим ym.a.
    for (let index = buffered.length - 1; index >= 0; index--) {
      const call = buffered[index] as { 0?: unknown } | null | undefined;
      if (call?.[0] === id || call?.[0] === String(id)) buffered.splice(index, 1);
    }
  }
  if (!wasStarted && !wasReady && !hasCounter) return;
  // До загрузки tag.js достаточно убрать init. Отложенный destruct уничтожил бы
  // будущий счётчик при явном analytics_test=0, поэтому его не ставим в очередь.
  if (wasReady || hasCounter || !Array.isArray(buffered)) {
    try { ym(id, "destruct"); }
    catch { /* Аналитика не должна мешать работе страницы. */ }
  }
}

function metrikaPageUrl(raw: string, siteOrigin?: string): string {
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    const campaign = new URLSearchParams();
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id"]) {
      const value = url.searchParams.get(key);
      if (value) campaign.set(key, value);
    }
    let path = url.pathname;
    if (url.origin === siteOrigin) {
      // Never send private list IDs, Santa invitation tokens or personal slugs.
      const root = path.split("/")[1] ?? "";
      if (path.startsWith("/lists/") && path !== "/lists/new") {
        path = path.endsWith("/design") ? "/lists/_/design" : "/lists/_";
      } else if (path.startsWith("/santa/") && path !== "/santa/new") {
        path = path.startsWith("/santa/join/") ? "/santa/join" : "/santa/_";
      } else if (!["", "gifts", "articles", "wishlist", "santa", "lists", "privacy", "oferta", "login", "me", "tg"].includes(root)) {
        path = "/shared-list";
      }
    }
    return url.origin + path + (campaign.size ? `?${campaign}` : "");
  } catch {
    return "";
  }
}

function hasTelegramLaunchData(raw: string): boolean {
  const url = new URL(raw);
  return [url.searchParams, new URLSearchParams(url.hash.slice(1))].some((params) =>
    Array.from(params.keys()).some((key) => key.toLowerCase() === "tgwebappdata"),
  );
}

export function metrikaLoaderScript(id: number): string {
  return `
    (function() {
      var testTraffic = (${isAnalyticsTestTraffic.toString()});
      var stopCounter = (${stopMetrikaForTestTraffic.toString()});
      var pageUrl = (${metrikaPageUrl.toString()});
      var telegramLaunch = (${hasTelegramLaunchData.toString()});
      var lastPage = "";
      function trackingBlocked() {
        return testTraffic(window) || telegramLaunch(window.location.href);
      }
      // Remember readiness even if the suspended React context has not mounted.
      document.addEventListener("yacounter${id}inited", function() {
        if (trackingBlocked()) { stopCounter(${id}, window); return; }
        if (window.__wlMetrikaStarted !== false) window.__wlMetrikaReady = true;
      });
      window.__wlLoadMetrika = function() {
        if (trackingBlocked()) { lastPage = ""; stopCounter(${id}, window); return; }
        var origin = new URL(window.location.href).origin;
        var current = pageUrl(window.location.href, origin);
        if (!current) return;
        if (!window.__wlMetrikaStarted) {
          lastPage = "";
          window.__wlMetrikaStarted = true;
        (function(m,e,t,r,i,k,a){
          m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
          m[i].l=1*new Date();
          for (var j = 0; j < document.scripts.length; j++) {
            if (document.scripts[j].src === r) return;
          }
          k=e.createElement(t),a=e.getElementsByTagName(t)[0],
          k.async=1,k.src=r,k.referrerPolicy="origin",a.parentNode.insertBefore(k,a)
        })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js?id=${id}", "ym");
        window.ym(${id}, "init", {
          ssr: true,
          defer: true,
          triggerEvent: true,
          webvisor: false,
          clickmap: true,
          ecommerce: "dataLayer",
          referrer: pageUrl(document.referrer, origin),
          url: current,
          accurateTrackBounce: true,
          trackLinks: true
        });
        }
        // Explicit SPA hits, including the first view; no duplicate React-effect hits.
        if (current === lastPage) return;
        var referer = lastPage || pageUrl(document.referrer, origin);
        var path = new URL(current).pathname;
        var privatePage = ["/lists", "/santa/", "/shared-list", "/login", "/me", "/tg"].some(function(prefix) { return path.indexOf(prefix) === 0; });
        var options = { referer: referer };
        if (privatePage) options.title = "MyWishList — личный раздел";
        window.ym(${id}, "hit", current, options);
        lastPage = current;
      };
      window.__wlLoadMetrika();
    })();
  `;
}
