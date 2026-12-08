import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import App from "@/App";
import { api } from "@/lib/api";

const originalFetch = globalThis.fetch;

beforeEach(() => {
  globalThis.window = {
    location: { origin: "https://careerai.vercel.app" },
    scrollTo: () => undefined,
  } as unknown as Window & typeof globalThis;
  globalThis.localStorage = {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
    clear: () => undefined,
    key: () => null,
    length: 0,
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("API client integration tests", () => {
  it("sends credentials=include and formats query params on getOpportunities", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return jsonResponse({ count: 0, next: null, previous: null, results: [] });
    }) as typeof fetch;

    await api.getOpportunities({
      page: 2,
      search: "django",
      type: "Job",
      is_free: "true",
      ordering: "deadline",
    });

    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].url,
      "/api/opportunities/?page=2&search=django&type=Job&is_free=true&ordering=deadline",
    );
    assert.equal(calls[0].init?.credentials, "include");
  });

  it("handles 204 responses on deleteAcademic", async () => {
    let methodUsed = "";
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      methodUsed = init?.method ?? "GET";
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    await api.deleteAcademic(12);
    assert.equal(methodUsed, "DELETE");
  });
});

describe("Component integration rendering tests", () => {
  it("renders root App shell with providers, landing view, navbar, and floating assistant", () => {
    const html = renderToStaticMarkup(createElement(App));
    assert.match(html, /CareerAI/);
    assert.match(html, /Your Career,/);
    assert.match(html, /Analyze My Profile/);
    assert.match(html, /Login \/ Register/);
  });
});
