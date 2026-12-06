"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { initialFormState } from "../form-state";
import { updateGiftWishesAction } from "./actions";
import { GIFT_WISHES_MAX_LENGTH } from "./gift-wishes";

export function GiftWishesForm({ wishlistId, giftWishes }: { wishlistId: string; giftWishes: string | null }) {
  const [state, action, pending] = useActionState(updateGiftWishesAction.bind(null, wishlistId), initialFormState);
  const [value, setValue] = useState(giftWishes ?? "");
  const error = state.errors.giftWishes;
  return (
    <section className="panel owner-gift-wishes" aria-label="Пожелания к подаркам">
      <form className="stack" action={action}>
        <div className="field">
          <label htmlFor="gift-wishes-input">Пожелания к подаркам</label>
          <p id="gift-wishes-help" className="muted">
            Можно без товаров и ссылок. Этот текст увидят все, у кого есть ссылка на список.
          </p>
          <textarea
            className="textarea" id="gift-wishes-input" name="giftWishes" rows={3}
            placeholder="Например: люблю листовой чай. Пожалуйста, без сладкого."
            maxLength={GIFT_WISHES_MAX_LENGTH} value={value} onChange={(event) => setValue(event.target.value)}
            readOnly={pending} aria-invalid={error ? true : undefined}
            aria-describedby={error ? "gift-wishes-help gift-wishes-error" : "gift-wishes-help"}
          />
          {error && <p className="error" id="gift-wishes-error" role="alert">{error}</p>}
        </div>
        {state.message && <p className={state.status === "error" ? "error" : "muted"} role="status">{state.message}</p>}
        <SubmitButton pendingText="Сохраняем…" variant="ghost">Сохранить пожелания</SubmitButton>
      </form>
    </section>
  );
}
