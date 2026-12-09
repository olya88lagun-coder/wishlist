"use client";

import { useEffect, useRef, useState } from "react";
import { readCookieConsent, writeCookieConsent } from "@/lib/cookie-consent";
import { createTrafficReporter } from "@/lib/traffic-reporter";
import "./cookie-consent.css";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const traffic = useRef<ReturnType<typeof createTrafficReporter> | null>(null);

  useEffect(() => {
    const consent = readCookieConsent();
    traffic.current ??= createTrafficReporter(window);
    traffic.current.entry(consent);
    setVisible(consent === null);
  }, []);

  if (!visible) return null;

  const acknowledge = () => {
    traffic.current?.choice("accepted");
    writeCookieConsent("accepted");
    setVisible(false);
  };

  return (
    <div className="cookie-consent" role="dialog" aria-label="Уведомление о cookie" aria-live="polite">
      <p className="cookie-consent__copy">
        Мы используем cookie и Яндекс Метрику для аналитики.{" "}
        <a href="/privacy">Подробнее</a>
      </p>
      <div className="cookie-consent__actions">
        <button type="button" className="cookie-consent__btn" onClick={acknowledge}>
          Понятно
        </button>
      </div>
    </div>
  );
}
