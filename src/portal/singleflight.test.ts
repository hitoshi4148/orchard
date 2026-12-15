import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizePortalUrl } from "./edge-cache";
import { singleflight } from "./singleflight";

describe("singleflight", () => {
  it("runs the producer once and gives each caller its own body", async () => {
    let runs = 0;
    const pending = Array.from({ length: 5 }, () =>
      singleflight("weather-test", async () => {
        runs += 1;
        await new Promise((resolve) => setTimeout(resolve, 30));
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      })
    );

    const bodies = await Promise.all(
      pending.map(async (responsePromise) => {
        const response = await responsePromise;
        return response.json();
      })
    );

    assert.equal(runs, 1);
    assert.deepEqual(
      bodies,
      Array.from({ length: 5 }, () => ({ ok: true }))
    );
  });

  it("does not leave later callers waiting on a flight that never finishes", async () => {
    let runs = 0;
    const hung = singleflight(
      "weather-test-hung",
      () => new Promise(() => {}),
      { joinMs: 40 }
    );
    const hungResult = hung.then(
      () => "resolved",
      (error: Error) => error.name
    );

    await new Promise((resolve) => setTimeout(resolve, 60));

    const fresh = await singleflight(
      "weather-test-hung",
      async () => {
        runs += 1;
        return new Response("ok");
      },
      { joinMs: 40 }
    );

    assert.equal(await fresh.text(), "ok");
    assert.equal(runs, 1);
    assert.equal(await hungResult, "TimeoutError");
  });

  it("starts a new run after the previous one settles", async () => {
    let runs = 0;
    const once = () =>
      singleflight("weather-test-2", async () => {
        runs += 1;
        return new Response("a");
      });

    assert.equal(await (await once()).text(), "a");
    assert.equal(await (await once()).text(), "a");
    assert.equal(runs, 2);
  });
});

describe("normalizePortalUrl", () => {
  it("rounds coordinates and sorts query params", () => {
    const request = new Request(
      "https://orchard.example/portal/api/weather?lon=139.06049&crop=apple&lat=36.39051"
    );
    const normalized = new URL(normalizePortalUrl(request));
    assert.equal(normalized.searchParams.get("lat"), "36.391");
    assert.equal(normalized.searchParams.get("lon"), "139.060");
    assert.equal(
      normalized.search,
      "?crop=apple&lat=36.391&lon=139.060"
    );
  });
});
