import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getConfirmedDesignPurchase, getDesignAccess, getOwnerWishlistView, getPendingDesignOrders } from "@wishlist/db";
import { ItemCard } from "@/components/ItemCard";
import { imageUrlFor } from "@/components/item-image";
import { InvitationEditor } from "@/components/InvitationEditor";
import { DedMorozLetterEditor } from "@/components/DedMorozLetterEditor";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { readPaymentConfig } from "@/server/design-payments";
import { freeDesignTelegramIds } from "@/server/free-designs";
import { requireUser } from "@/server/viewer";
import { DesignStudio } from "./DesignStudio";
import { checkDesignPaymentAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Оформление вишлиста", robots: { index: false, follow: false } };

export default async function DesignPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ payment?: string; letter?: string; order?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const view = await getOwnerWishlistView(getDb(), user.id, id);
  if (!view) notFound();
  const access = await getDesignAccess(getDb(), id, freeDesignTelegramIds());
  const pending = await getPendingDesignOrders(getDb(), user.id, id);
  const config = readPaymentConfig();
  const query = await searchParams;
  const returned = query.payment === "return";
  const confirmed = returned && typeof query.order === "string" ? await getConfirmedDesignPurchase(getDb(), user.id, id, query.order) : null;
  const shareUrl = new URL(`/${view.wishlist.slug}`, getEnv().APP_URL).toString();
  return <main className="page page--wide design-page">
    <Link href={`/lists/${id}`}>Вернуться к списку</Link>
    <h1>Оформление списка</h1>
    {(pending.length > 0 || returned) && <div className="design-status" role="status">
      <p>{confirmed ? "Покупка подтверждена" : pending.length ? "Ожидаем подтверждение оплаты" : "Проверьте статус оплаченного оформления в каталоге"}</p>
      <form action={checkDesignPaymentAction.bind(null, id)}><button className="button button--ghost button--small">Проверить оплату</button></form>
    </div>}
    <DesignStudio wishlistId={id} title={view.wishlist.title} eventDate={view.wishlist.eventDate} access={access} salesEnabled={Boolean(config)} testMode={config?.YOOKASSA_TEST_MODE === "true"} offerUrl={config?.YOOKASSA_OFFER_URL ?? null} receiptByProvider={Boolean(config?.YOOKASSA_VAT_CODE)} publicHref={`/${view.wishlist.slug}`} checkOnReturn={returned && pending.length > 0} confirmedPurchase={confirmed}
      defaultTheme={view.wishlist.occasion === "new_year" ? "new-year" : "celebration"}
      initialTheme={query.letter === "1" ? "new-year" : undefined}
      letterEditor={<DedMorozLetterEditor wishlistId={id} enabled={access.letter} giftHint={view.items[0]?.title} />}
      invitationEditor={<InvitationEditor wishlistId={id} title={view.wishlist.title} eventDate={view.wishlist.eventDate} shareUrl={shareUrl} enabled={access.invitation} />}
      preview={<div className="grid">{view.items.slice(0, 2).map(item => <ItemCard key={item.id} item={{ ...item, imageUrl: imageUrlFor(item.imageKey, getEnv().S3_PUBLIC_BASE_URL) }} />)}{view.items.length === 0 && <p className="muted">Пока без подарков</p>}</div>} />
  </main>;
}
