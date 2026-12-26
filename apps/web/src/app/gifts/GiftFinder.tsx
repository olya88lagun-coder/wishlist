"use client";

import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from "react";
import type { WishlistSummary } from "@wishlist/db";
import { addGiftToWishlist } from "./actions";
import { announceGiftAdded } from "./SavedIdeasDock";
import { trackEvent } from "@/lib/analytics";
import { TrackedStoreLink } from "@/components/TrackedStoreLink";
import { commissionStoreForIdea } from "@/app/go/store-routing";
import { SEARCH_STORES, STORE_LABELS, storeSearchHref } from "@/app/go/store-search";

import { FINDER_DRAFT_KEY, readFinderDraft, type GiftIdea as Result } from "./finder-draft";

const PEOPLE = [["mom","Мама"],["dad","Папа"],["girlfriend","Девушка"],["boyfriend","Парень"],["wife","Жена"],["husband","Муж"],["friend","Друг / подруга"],["colleague","Коллега"],["sister","Сестра"],["brother","Брат"],["grandma","Бабушка"],["grandpa","Дедушка"],["daughter","Дочь"],["son","Сын"],["teacher","Учитель / учительница"],["boss","Руководитель"],["other","Другой человек"]] as const;
const OCCASIONS = [["valentines-day","День святого Валентина"],["march-8","8 Марта"],["february-23","23 Февраля"],["birthday","День рождения"],["new-year","Новый год"],["anniversary","Годовщина"],["wedding","Свадьба"],["housewarming","Новоселье"],["secret-santa","Тайный Санта"],["just-because","Просто так"],["other","Другой повод"]] as const;
const BUDGETS = [["1000","до 1 000 ₽"],["3000","до 3 000 ₽"],["5000","до 5 000 ₽"],["10000","до 10 000 ₽"],["15000","до 15 000 ₽"],["20000","до 20 000 ₽"],["custom","свой бюджет"]] as const;

type Person = (typeof PEOPLE)[number][0];

function makeIdeas(person: string, occasion: string, interests: string): Result[] {
  const interest = interests.trim() || "любимые занятия";
  const who = PEOPLE.find(([value]) => value === person)?.[1] ?? "этого человека";
  const occasionName = OCCASIONS.find(([value]) => value === occasion)?.[1] ?? "особого повода";
  return [
    { title: `Подарок, связанный с ${interest}`, reason: `Для ${who.toLowerCase()}: идея учитывает ${interest} и подходит для ${occasionName.toLowerCase()}.`, type: "персональный", searchQuery: `${interest} подарок` },
    { title: "Подарок-впечатление", reason: `Подойдёт, если у человека уже многое есть: выберите впечатление вокруг ${interest}.`, type: "впечатление", searchQuery: `подарочный сертификат ${interest}` },
    { title: "Апгрейд любимого занятия", reason: `Практичная вещь для ${interest}, которую приятно получить к ${occasionName.toLowerCase()}.`, type: "практичный", searchQuery: `${interest} полезный аксессуар подарок` },
  ];
}

export function GiftFinder({ wishlists, isAuthenticated = false, adStores = [], commissionStores = [], initialPerson = "mom", initialBudget = "5000", initialOccasion = "birthday", initialInterests = "", returnPath = "/gifts" }: { wishlists: WishlistSummary[]; isAuthenticated?: boolean; adStores?: readonly string[]; commissionStores?: readonly string[]; initialPerson?: Person; initialBudget?: string; initialOccasion?: string; initialInterests?: string; returnPath?: string }) {
  const [person, setPerson] = useState<Person>(initialPerson);
  const [occasion, setOccasion] = useState(OCCASIONS.some(([value]) => value === initialOccasion) ? initialOccasion : "birthday");
  const [interests, setInterests] = useState(initialInterests);
  const [budget, setBudget] = useState<string>(initialBudget);
  const [customBudget, setCustomBudget] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [addingTitle, setAddingTitle] = useState<string | null>(null);
  const [addedItems, setAddedItems] = useState<Record<string, string>>({});
  const [addError, setAddError] = useState("");
  const [openWishlistFor, setOpenWishlistFor] = useState<string | null>(null);
  const [resumedTitle, setResumedTitle] = useState<string | null>(null);

  useEffect(() => {
    try {
      const draft = readFinderDraft(sessionStorage.getItem(FINDER_DRAFT_KEY), returnPath);
      if (!draft || !PEOPLE.some(([value]) => value === draft.person) || !OCCASIONS.some(([value]) => value === draft.occasion) || !BUDGETS.some(([value]) => value === draft.budget)) return;
      setPerson(draft.person as Person);
      setOccasion(draft.occasion);
      setInterests(draft.interests);
      setBudget(draft.budget);
      setCustomBudget(draft.customBudget);
      setResults(draft.results);
      setSubmitted(true);
      setOpenWishlistFor(draft.selectedTitle);
      setResumedTitle(draft.selectedTitle);
    } catch { /* Недоступное хранилище не мешает новой подборке. */ }
  }, [returnPath]);

  function rememberIdea(result: Result, event: MouseEvent<HTMLAnchorElement>) {
    try {
      const draft = { path: returnPath, savedAt: Date.now(), person, occasion, interests, budget, customBudget, results: results.filter((idea) => !Object.prototype.hasOwnProperty.call(addedItems, idea.title)), selectedTitle: result.title };
      const serialized = JSON.stringify(draft);
      if (!readFinderDraft(serialized, returnPath)) throw new Error("invalid draft");
      sessionStorage.setItem(FINDER_DRAFT_KEY, serialized);
    } catch {
      event.preventDefault();
      setAddError("Браузер не разрешает сохранить подборку. Разрешите хранилище сайта и попробуйте ещё раз.");
    }
  }

  const continuation = `?returnTo=${encodeURIComponent(returnPath)}`;

  const effectiveBudget = budget === "custom" ? customBudget || "свой бюджет" : budget;
  const ideas = useMemo(() => makeIdeas(person, occasion, interests), [person, occasion, interests]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSubmitted(false);
    setResumedTitle(null);
    try { sessionStorage.removeItem(FINDER_DRAFT_KEY); } catch { /* Хранилище необязательно для новой подборки. */ }
    trackEvent("gift_finder_submit", { person, occasion, budget: effectiveBudget });
    try {
      const response = await fetch("/api/gifts/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ person, occasion, interests, budget: effectiveBudget }),
      });
      const payload = await response.json();
      if (!response.ok) {
        if (payload.code === "AI_NOT_CONFIGURED") {
          setResults(ideas);
          setSubmitted(true);
          trackEvent("gift_finder_result", { count: ideas.length, source: "demo" });
          setError("AI ещё не подключён в окружении. Показываем демо-подборку.");
        } else {
          throw new Error(payload.error || "Не удалось подобрать подарки");
        }
      } else {
        setResults(payload.ideas);
        setSubmitted(true);
        trackEvent("gift_finder_result", { count: payload.ideas.length, source: "ai" });
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось подобрать подарки");
    } finally {
      setLoading(false);
    }
  }

  async function addToWishlist(result: Result, wishlistId: string) {
    setAddingTitle(result.title);
    setAddError("");
    try {
      const response = await addGiftToWishlist({
        wishlistId,
        title: result.title,
        productUrl: null,
        note: `${result.reason} Поиск: ${result.searchQuery}`,
      });
      if (!response.ok) {
        setAddError(response.message);
        return;
      }
      setAddedItems((current) => ({ ...current, [result.title]: response.itemId }));
      announceGiftAdded({ wishlistId, title: result.title });
      trackEvent("gift_finder_save", { store: "search" });
      trackEvent("wishlist_item_added", { source: "finder" });
      setOpenWishlistFor(null);
      setResumedTitle(null);
      try { sessionStorage.removeItem(FINDER_DRAFT_KEY); } catch { /* Подарок уже сохранён на сервере. */ }
    } catch {
      setAddError("Не удалось добавить подарок. Проверьте соединение и попробуйте ещё раз.");
    } finally { setAddingTitle(null); }
  }

  function saveButton(result: Result) {
    if (Object.prototype.hasOwnProperty.call(addedItems, result.title)) {
      return <span className="button button--small" aria-label="Подарок уже добавлен">✓ Добавлено</span>;
    }
    if (wishlists.length === 0) {
      return isAuthenticated
        ? <a className="button button--small" href={`/lists${continuation}`} onClick={(event) => rememberIdea(result, event)}>Создать вишлист</a>
        : <a className="button button--small" href={`/login${continuation}`} onClick={(event) => rememberIdea(result, event)}>Войти и сохранить</a>;
    }
    return (
      <div className="gift-card__save">
        <button
          className="button button--small"
          type="button"
          onClick={() => setOpenWishlistFor(openWishlistFor === result.title ? null : result.title)}
        >
          Добавить в вишлист
        </button>
        {openWishlistFor === result.title && (
          <div className="gift-card__wishlists" role="group" aria-label={`Выберите вишлист для «${result.title}»`}>
            <span className="muted">Куда добавить?</span>
            {wishlists.map((wishlist) => (
              <button
                key={wishlist.id}
                className="button button--ghost button--small"
                type="button"
                disabled={addingTitle === result.title}
                onClick={() => addToWishlist(result, wishlist.id)}
              >
                {wishlist.title}
              </button>
            ))}
            <a className="muted gift-card__new-list" href={`/lists${continuation}`} onClick={(event) => rememberIdea(result, event)}>+ Создать новый вишлист</a>
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="gift-finder" id="gift-finder" tabIndex={-1} aria-label="Подбор подарка по интересам">
      <form className="panel gift-finder__form" onSubmit={submit}>
        <div className="gift-finder__intro">
          <span className="sticker sticker--countdown">AI gift finder</span>
          <p className="muted" style={{ margin: 0 }}>4 коротких шага · без регистрации</p>
        </div>

        <div className="field">
          <label htmlFor="gift-person">Для кого подарок?</label>
          <select id="gift-person" className="select" value={person} onChange={(e) => setPerson(e.target.value as Person)}>
            {PEOPLE.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        <div className="field">
          <label htmlFor="gift-occasion">Какой повод?</label>
          <select id="gift-occasion" className="select" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
            {OCCASIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        <div className="field gift-finder__interests">
          <label htmlFor="gift-interests">Что человек любит и чем занимается?</label>
          <textarea id="gift-interests" className="textarea" required minLength={3} value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="Например: дача, рыбалка, шитьё, книги, бег" />
          <p className="muted" style={{ margin: "6px 0 0" }}>Напишите 2–5 интересов, хобби или привычек — это поможет AI подобрать действительно персональные идеи.</p>
        </div>

        <div className="field">
          <label htmlFor="gift-budget">Бюджет</label>
          <select id="gift-budget" className="select" value={budget} onChange={(e) => setBudget(e.target.value)}>
            {BUDGETS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        {budget === "custom" && (
          <div className="field">
            <label htmlFor="gift-custom-budget">Ваш бюджет</label>
            <input id="gift-custom-budget" className="input" inputMode="numeric" value={customBudget} onChange={(e) => setCustomBudget(e.target.value)} placeholder="Например, 7000 ₽" />
          </div>
        )}

        <button className="button button--block" type="submit" disabled={loading}>{loading ? "Придумываем…" : "Подобрать подарок"}</button>
        {error && <p className="error" role="status">{error}</p>}
      </form>

      {submitted && (
        <section className="gift-finder__results" aria-live="polite">
          {resumedTitle && <p role="status">Подборка восстановлена. {wishlists.length ? `Выберите список для «${resumedTitle}».` : isAuthenticated ? `Создайте вишлист, чтобы сохранить «${resumedTitle}».` : `Войдите, чтобы сохранить «${resumedTitle}».`}</p>}
          <div className="row row--between">
            <div>
              <p className="eyebrow">Подборка</p>
              <h2 className="gift-finder__title">Вот что можно подарить</h2>
            </div>
            <span className="sticker sticker--reserved">{results.length} идей</span>
          </div>
          {addError && <p className="error" role="status">{addError}</p>}
          <div className="gift-finder__cards">
            {results.map((result) => {
              const shop = commissionStoreForIdea({ name: result.title, query: result.searchQuery, budget: Number(effectiveBudget) || undefined }, commissionStores);
              const stores = shop ? [shop] : SEARCH_STORES;
              return (
              <article className="panel gift-card" key={result.title}>
                <h3>{result.title}</h3>
                <p className="muted">{result.reason}</p>
                <p className="card__meta">{stores.some((store) => adStores.includes(store)) ? "Реклама · поиск в магазинах: " : "Поиск в магазинах: "}{result.searchQuery}</p>
                <div className="card__actions">
                  {stores.map((store) => (
                    <TrackedStoreLink
                      key={store}
                      className="button button--ghost button--small"
                      href={storeSearchHref(store, result.searchQuery, "finder")}
                      store={store}
                      source={returnPath.replace(/^\//, "")}
                      placement="finder_search"
                      isPartner={adStores.includes(store)}
                    >
                      {STORE_LABELS[store] ?? store}
                    </TrackedStoreLink>
                  ))}
                  {saveButton(result)}
                  <button className="button button--ghost button--small" type="button" onClick={() => { trackEvent("gift_finder_dismiss", { store: "search" }); setResults((current) => current.filter((item) => item.title !== result.title)); }}>Не моё</button>
                </div>
                {addingTitle === result.title && <p className="muted" role="status">Добавляем…</p>}
              </article>
              );
            })}
          </div>
          <p className="muted gift-finder__note">Это идеи подарков, а не конкретные товары. Кнопка откроет поиск по идее в магазине; цена и наличие зависят от магазина.</p>
        </section>
      )}
    </section>
  );
}
