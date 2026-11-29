import { trafficDay, type TrafficEvent } from "@wishlist/core";
import { and, gte, lte, sql } from "drizzle-orm";
import { trafficDaily } from "./schema";
import type { Database } from "./types";

export type TrafficStats = {
  from: string; to: string; entries: number;
  atEntry: { unset: number; accepted: number; rejected: number };
  choices: { accepted: number; rejected: number };
};

export async function recordTrafficEvent(db: Database, event: TrafficEvent, at = new Date()): Promise<void> {
  await db.insert(trafficDaily).values({ day: trafficDay(at), event, count: 1 }).onConflictDoUpdate({
    target: [trafficDaily.day, trafficDaily.event], set: { count: sql`${trafficDaily.count} + 1` },
  });
}

export async function trafficStats(db: Database, from: string, to: string): Promise<TrafficStats> {
  const rows = await db.select({ event: trafficDaily.event, count: sql<number>`sum(${trafficDaily.count})::int` })
    .from(trafficDaily).where(and(gte(trafficDaily.day, from), lte(trafficDaily.day, to))).groupBy(trafficDaily.event);
  const count = (event: TrafficEvent) => Number(rows.find(row => row.event === event)?.count ?? 0);
  const atEntry = { unset: count("entry_unset"), accepted: count("entry_accepted"), rejected: count("entry_rejected") };
  return { from, to, entries: atEntry.unset + atEntry.accepted + atEntry.rejected, atEntry,
    choices: { accepted: count("choice_accepted"), rejected: count("choice_rejected") } };
}
