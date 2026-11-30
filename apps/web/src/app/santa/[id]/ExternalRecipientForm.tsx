"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { assignSantaRecipientAction } from "../actions";

export function ExternalRecipientForm({ gameId, participants, initialRecipientId = "" }: {
  gameId: string;
  participants: { id: string; displayName: string }[];
  initialRecipientId?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [recipientId, setRecipientId] = useState(initialRecipientId);

  return (
    <form className="santa-form" onSubmit={(event) => {
      event.preventDefault();
      setMessage(null);
      startTransition(async () => {
        const result = await assignSantaRecipientAction(gameId, recipientId);
        if (!result.ok) setMessage(result.message);
        else router.refresh();
      });
    }}>
      <p className="santa-note">{"\u0423\u043a\u0430\u0436\u0438 \u0447\u0435\u043b\u043e\u0432\u0435\u043a\u0430, \u043a\u043e\u0442\u043e\u0440\u043e\u0433\u043e \u0442\u0435\u0431\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0438\u043b\u0438 \u043f\u0440\u0438 \u0436\u0435\u0440\u0435\u0431\u044c\u0451\u0432\u043a\u0435. \u042d\u0442\u043e\u0442 \u0432\u044b\u0431\u043e\u0440 \u0432\u0438\u0434\u0435\u043d \u0442\u043e\u043b\u044c\u043a\u043e \u0442\u0435\u0431\u0435."}</p>
      <div className="field">
        <label htmlFor="santa-external-recipient">{"\u041a\u043e\u043c\u0443 \u0442\u044b \u0434\u0430\u0440\u0438\u0448\u044c?"}</label>
        <select id="santa-external-recipient" className="input" value={recipientId} onChange={(event) => setRecipientId(event.target.value)} required>
          <option value="">{"\u0412\u044b\u0431\u0435\u0440\u0438 \u0443\u0447\u0430\u0441\u0442\u043d\u0438\u043a\u0430"}</option>
          {participants.map((participant) => <option key={participant.id} value={participant.id}>{participant.displayName}</option>)}
        </select>
      </div>
      {message && <p className="error" role="alert">{message}</p>}
      <button type="submit" className="button" disabled={pending || !recipientId}>{pending ? "\u0421\u043e\u0445\u0440\u0430\u043d\u044f\u0435\u043c\u2026" : initialRecipientId ? "\u0418\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u043f\u0430\u0440\u0443" : "\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043c\u043e\u0439 \u0432\u044b\u0431\u043e\u0440"}</button>
    </form>
  );
}
