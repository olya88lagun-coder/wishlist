"use client";

import { Link2, NotebookPen } from "lucide-react";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { initialFormState } from "../form-state";
import { updateGiftWishesAction } from "./actions";
import { GIFT_WISHES_MAX_LENGTH } from "./gift-wishes";
import styles from "./gift-wishes-form.module.css";

export function GiftWishesForm({ wishlistId, giftWishes }: { wishlistId: string; giftWishes: string | null }) {
  const [state, action, pending] = useActionState(updateGiftWishesAction.bind(null, wishlistId), initialFormState);
  const [value, setValue] = useState(giftWishes ?? "");
  const error = state.errors.giftWishes;
  const message = state.status === "success" && (pending || value.trim() !== (giftWishes ?? "")) ? null : state.message;
  return (
    <section className={styles.note} aria-labelledby="gift-wishes-title">
      <header className={styles.intro}>
        <span className={styles.mark} aria-hidden="true"><NotebookPen size={20} strokeWidth={1.6} /></span>
        <h2 id="gift-wishes-title"><label htmlFor="gift-wishes-input">Пожелания к подаркам</label></h2>
        <p id="gift-wishes-help">Подскажите, что вас порадует. Можно без товаров и ссылок.</p>
      </header>
      <form className={styles.form} action={action}>
        <textarea
          className={`textarea ${styles.textarea}`} id="gift-wishes-input" name="giftWishes" rows={3}
          placeholder="Например: люблю листовой чай, а сладкого лучше не дарить."
          maxLength={GIFT_WISHES_MAX_LENGTH} value={value} onChange={(event) => setValue(event.target.value)}
          readOnly={pending} aria-invalid={error ? true : undefined}
          aria-describedby={`gift-wishes-help gift-wishes-visibility${error ? " gift-wishes-error" : ""}`}
        />
        <p className={styles.counter} aria-hidden="true">{`${value.length} / ${GIFT_WISHES_MAX_LENGTH}`}</p>
        {error && <p className="error" id="gift-wishes-error" role="alert">{error}</p>}
        <div className={styles.footer}>
          <p id="gift-wishes-visibility" className={styles.visibility}>
            <Link2 size={15} strokeWidth={1.7} aria-hidden="true" />
            Видно всем, у кого есть ссылка на список.
          </p>
          <SubmitButton pendingText="Сохраняем…">Сохранить пожелания</SubmitButton>
        </div>
        {message && <p className={`${styles.message} ${state.status === "error" ? "error" : "muted"}`} role="status">{message}</p>}
      </form>
    </section>
  );
}
