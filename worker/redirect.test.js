import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./index.js";

test("www redirects to the apex domain, keeping path and query", async () => {
  const res = await worker.fetch(new Request("https://www.echeloncommunity.ca/programs/pickleball/?a=1"), {});
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), "https://echeloncommunity.ca/programs/pickleball/?a=1");
});

test("apex requests are served from assets", async () => {
  const env = { ASSETS: { fetch: () => new Response("ok") } };
  const res = await worker.fetch(new Request("https://echeloncommunity.ca/"), env);
  assert.equal(await res.text(), "ok");
});
