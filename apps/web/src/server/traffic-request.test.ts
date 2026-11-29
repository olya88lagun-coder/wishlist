import { expect, test } from "vitest";
import { handleTrafficRequest } from "./traffic-request";

const appUrl = "https://my-wish-list.online";
function request(body: string, origin = appUrl) {
  return new Request(`${appUrl}/api/traffic`, { method: "POST", headers: { origin, "content-type": "text/plain" }, body });
}

test("only a fixed event reaches storage; no URL or identity is accepted", async () => {
  const stored: string[] = [];
  const deps = { appUrl, allow: () => true, record: async (event: string) => { stored.push(event); } };
  expect((await handleTrafficRequest(request("entry_unset"), deps)).status).toBe(204);
  expect((await handleTrafficRequest(request('{"event":"entry_unset","url":"/private"}'), deps)).status).toBe(400);
  expect(stored).toEqual(["entry_unset"]);
});

test("foreign requests, exhausted budget and failed storage do not count", async () => {
  const stored: string[] = [];
  const deps = { appUrl, allow: () => true, record: async (event: string) => { stored.push(event); } };
  expect((await handleTrafficRequest(request("entry_unset", "https://other.test"), deps)).status).toBe(403);
  expect((await handleTrafficRequest(request("entry_unset"), { ...deps, allow: () => false })).status).toBe(429);
  expect((await handleTrafficRequest(request("entry_unset"), { ...deps, record: async () => { throw Error("private database details"); } })).status).toBe(503);
  expect(stored).toEqual([]);
});

test("streamed oversized bodies are stopped without relying on Content-Length", async () => {
  let canceled = false;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) { controller.enqueue(new Uint8Array(33)); },
    cancel() { canceled = true; },
  });
  const req = new Request(`${appUrl}/api/traffic`, { method: "POST", headers: { origin: appUrl, "content-type": "text/plain" }, body, duplex: "half" } as RequestInit);
  const response = await handleTrafficRequest(req, { appUrl, allow: () => true, record: async () => { throw Error("must not write"); } });
  expect(response.status).toBe(400);
  expect(canceled).toBe(true);
});
