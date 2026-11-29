import { isTrafficEvent, type TrafficEvent } from "@wishlist/core";
import { isSameOrigin } from "./http";

const MAX_BYTES = 32;
type TrafficDeps = { appUrl: string; allow(): boolean; record(event: TrafficEvent): Promise<void> };
const response = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function handleTrafficRequest(request: Request, deps: TrafficDeps): Promise<Response> {
  if (!isSameOrigin(request, deps.appUrl)) return response(403);
  if (!deps.allow()) return response(429);
  if (request.headers.get("content-type")?.split(";")[0] !== "text/plain" || !request.body) return response(400);
  const reader = request.body.getReader();
  let text = "";
  let bytes = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) { await reader.cancel(); return response(400); }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } catch { return response(400); }
  finally { reader.releaseLock(); }
  if (!isTrafficEvent(text)) return response(400);
  try { await deps.record(text); }
  catch { return response(503); }
  return response(204);
}
