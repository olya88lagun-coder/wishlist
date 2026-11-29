import { expect, test } from "vitest";
import { createTrafficReporter } from "./traffic-reporter";

function browser(url = "https://my-wish-list.online/private-list?secret=hidden") {
  const sent: { url: string; options: RequestInit }[] = [];
  return { sent, target: {
    location: new URL(url),
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    fetch: async (url: string, options: RequestInit) => { sent.push({ url, options }); return new Response(null, { status: 204 }); },
  } };
}

test("one document opening is reported before consent without credentials or referrer", () => {
  const { sent, target } = browser();
  const reporter = createTrafficReporter(target);
  reporter.entry(null);
  reporter.entry(null);
  reporter.choice("accepted");
  expect(sent.map(x => x.options.body)).toEqual(["entry_unset", "choice_accepted"]);
  expect(sent[0]).toEqual({ url: "/api/traffic", options: {
    method: "POST", body: "entry_unset", headers: { "Content-Type": "text/plain" },
    credentials: "omit", referrerPolicy: "no-referrer", keepalive: true, cache: "no-store",
  } });
  expect(JSON.stringify(sent)).not.toContain("secret");
});

test.each(["https://preview.test/", "https://my-wish-list.online/?analytics_test=1", "https://my-wish-list.online/?tgWebAppData=private", "https://my-wish-list.online/#tgWebAppData=private"])("excludes preview, QA and Telegram launch: %s", (url) => {
  const { sent, target } = browser(url);
  const reporter = createTrafficReporter(target);
  reporter.entry("rejected"); reporter.choice("rejected");
  expect(sent).toEqual([]);
});

test("saved refusal is counted separately from a new choice; network failure is harmless", async () => {
  const { sent, target } = browser();
  createTrafficReporter(target).entry("rejected");
  expect(sent.map(x => x.options.body)).toEqual(["entry_rejected"]);
  const broken = { ...target, fetch: async () => { throw Error("offline"); } };
  expect(() => createTrafficReporter(broken).entry(null)).not.toThrow();
  await new Promise(resolve => setTimeout(resolve, 0));
});

test("removing Telegram launch data from the address does not start counting that document", () => {
  const { sent, target } = browser("https://my-wish-list.online/?tgWebAppData=private");
  const reporter = createTrafficReporter(target);
  reporter.entry(null);
  target.location.search = "";
  reporter.choice("accepted");
  expect(sent).toEqual([]);
});
