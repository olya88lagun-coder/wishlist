import { expect, test } from "vitest";
import { createTestDb } from "./testing";
import { recordTrafficEvent, trafficStats } from "./traffic";

test("concurrent openings are added atomically and report all consent categories", async () => {
  const db = await createTestDb();
  const at = new Date("2026-11-29T12:00:00Z");
  await Promise.all(Array.from({ length: 8 }, () => recordTrafficEvent(db, "entry_unset", at)));
  await recordTrafficEvent(db, "entry_accepted", at);
  await recordTrafficEvent(db, "choice_rejected", at);
  expect(await trafficStats(db, "2026-11-29", "2026-11-29")).toEqual({
    from: "2026-11-29", to: "2026-11-29", entries: 9,
    atEntry: { unset: 8, accepted: 1, rejected: 0 }, choices: { accepted: 0, rejected: 1 },
  });
});

test("days follow Yekaterinburg midnight and the range excludes other days", async () => {
  const db = await createTestDb();
  await recordTrafficEvent(db, "entry_rejected", new Date("2026-11-28T18:59:59Z"));
  await recordTrafficEvent(db, "entry_accepted", new Date("2026-11-28T19:00:00Z"));
  expect((await trafficStats(db, "2026-11-29", "2026-11-29")).atEntry).toEqual({ unset: 0, accepted: 1, rejected: 0 });
  expect((await trafficStats(db, "2026-12-01", "2026-12-07")).entries).toBe(0);
});
