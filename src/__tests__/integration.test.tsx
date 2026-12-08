import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import App from "@/App";
import { api, ApiError } from "@/lib/api";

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
  it("sends credentials=include, formats query params, and cancels via AbortSignal", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return jsonResponse({ count: 0, next: null, previous: null, results: [] });
    }) as typeof fetch;

    const controller = new AbortController();
    await api.getOpportunities(
      { page: 2, search: "django", type: "Job", is_free: "true", ordering: "deadline" },
      controller.signal,
    );

    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].url,
      "/api/opportunities/?page=2&search=django&type=Job&is_free=true&ordering=deadline",
    );
    assert.equal(calls[0].init?.credentials, "include");
    assert.equal(calls[0].init?.signal, controller.signal);
  });

  it("uploads resume FormData without client user_id spoofing or overriding multipart header", async () => {
    let capturedBody: BodyInit | null | undefined;
    let capturedHeaders: Headers | undefined;

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedBody = init?.body;
      capturedHeaders = new Headers(init?.headers);
      return jsonResponse({
        profile_id: 7,
        full_name: "Test Student",
        target_role: "Backend Engineer",
        readiness_score: 82,
        extracted_skills: ["Python", "Django"],
        skill_gaps: ["Redis"],
        recommended_courses: [],
        resume_improvements: [],
        interview_questions: [],
        bio: "Python backend developer.",
        projects: [],
        experience: [],
        academic_records: [],
      });
    }) as typeof fetch;

    const file = new File(["%PDF-1.4"], "resume.pdf", { type: "application/pdf" });
    const res = await api.uploadResume(file);

    assert.equal(res.profile_id, 7);
    assert.ok(capturedBody instanceof FormData);
    assert.equal(capturedBody.has("resume"), true);
    assert.equal(capturedBody.has("user_id"), false);
    assert.equal(capturedHeaders?.has("Content-Type"), false);
  });

  it("flattens DRF field validation errors into readable ApiError messages", async () => {
    globalThis.fetch = (async () =>
      jsonResponse(
        {
          password: ["Ensure this field has at least 6 characters."],
          non_field_errors: ["Unable to register."],
        },
        400,
      )) as typeof fetch;

    await assert.rejects(
      () => api.register({ username: "alice", password: "123" }),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, 400);
        assert.match(err.message, /password: Ensure this field has at least 6 characters\./);
        assert.match(err.message, /Unable to register\./);
        return true;
      },
    );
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
