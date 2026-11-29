import { recordTrafficEvent } from "@wishlist/db";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { createRateLimiter } from "@/server/rate-limit";
import { handleTrafficRequest } from "@/server/traffic-request";

// Общий бюджет процесса; IP и fingerprint для ограничения не используются.
const limiter = createRateLimiter({ limit: 600, windowMs: 60_000 });

export async function POST(request: Request): Promise<Response> {
  return handleTrafficRequest(request, {
    appUrl: getEnv().APP_URL,
    allow: () => limiter.allow("traffic"),
    record: event => recordTrafficEvent(getDb(), event),
  });
}
