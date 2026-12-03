"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { trackEvent } from "@/lib/analytics";
import { playSantaDraw } from "@/lib/santa-draw";
import { CopyLinkField } from "../CopyLinkField";
import { deleteSantaGameAction, drawSantaGameAction, issueRecoveryLinkAction, removeSantaParticipantAction } from "../actions";

export function DeleteGameButton({ gameId, title }: { gameId: string; title: string }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div>
      <button type="button" className="link-button link-button--danger" disabled={pending} onClick={() => {
        if (!window.confirm(`Удалить игру «${title}»? Участники потеряют доступ к игре и её парам. Списки желаний участников сохранятся. Восстановить игру будет нельзя.`)) return;
        setMessage(null);
        start(async () => {
          const result = await deleteSantaGameAction(gameId);
          setMessage(result.message);
        });
      }}>{pending ? "Удаляем…" : "Удалить игру"}</button>
      {message && <p className="error" role="alert">{message}</p>}
    </div>
  );
}

export function DrawButton({ gameId, participants }: { gameId: string; participants: number }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="santa-draw">
      <button type="button" className="button" disabled={pending} onClick={() => start(async () => {
        if (!window.confirm("После жеребьёвки вступить в игру будет нельзя. Провести?")) return;
        const result = await drawSantaGameAction(gameId);
        if (result.ok) playSantaDraw(participants);
        setMessage(result.ok ? null : result.message);
      })}>Провести жеребьёвку</button>
      {message && <p className="error" role="alert">{message}</p>}
    </div>
  );
}

export function ParticipantControls({ gameId, participantId, canRecover }: { gameId: string; participantId: string; canRecover: boolean }) {
  const [pending, start] = useTransition();
  const [link, setLink] = useState<string | null>(null);
  return (
    <div className="santa-person__controls">
      <div className="santa-person__actions">
        {canRecover && (
          <button type="button" className="link-button" disabled={pending} onClick={() => start(async () => setLink(await issueRecoveryLinkAction(gameId, participantId)))}>
            Ссылка для возврата
          </button>
        )}
        <button type="button" className="link-button link-button--danger" disabled={pending} onClick={() => start(async () => {
          if (window.confirm("Удалить участника из игры?")) await removeSantaParticipantAction(gameId, participantId);
        })}>Удалить</button>
      </div>
      {link && <CopyLinkField key={link} label="Одноразовая ссылка для возврата" value={link} />}
    </div>
  );
}

export function RecipientLink({ href }: { href: string }) {
  return <Link className="button" href={href} onClick={() => trackEvent("santa_recipient_opened")}>Открыть список получателя</Link>;
}
