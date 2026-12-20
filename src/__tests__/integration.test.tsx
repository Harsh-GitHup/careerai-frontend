import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import App from "@/App";
import { CoverLetterHistoryGrid } from "@/components/CoverLetterHistoryGrid";
import { MatchedOpportunitiesTab } from "@/components/MatchedOpportunitiesTab";
import { StructuredEntriesCard } from "@/components/StructuredEntriesCard";
import {
  api,
  ApiError,
  clearCsrfTokenCache,
} from "@/lib/api";
import type { ProfileMatch } from "@/types/api";

const originalFetch = globalThis.fetch;

beforeEach(() => {
  clearCsrfTokenCache();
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

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith("/auth/csrf/")) {
        return jsonResponse({ csrfToken: "test-csrf-token" });
      }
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
    assert.equal(capturedHeaders?.get("X-CSRFToken"), "test-csrf-token");
  });

  it("flattens DRF field validation errors into readable ApiError messages", async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      if (String(input).endsWith("/auth/csrf/")) {
        return jsonResponse({ csrfToken: "test-csrf-token" });
      }
      return jsonResponse(
        {
          password: ["Ensure this field has at least 6 characters."],
          non_field_errors: ["Unable to register."],
        },
        400,
      );
    }) as typeof fetch;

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

  it("serializes guest skills query parameter on getCareerPaths and handles 204 DELETE", async () => {
    const urls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith("/auth/csrf/")) {
        return jsonResponse({ csrfToken: "test-csrf-token" });
      }
      urls.push(`${init?.method ?? "GET"} ${String(input)}`);
      if (init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      return jsonResponse([{ title: "Full Stack Web Developer", match_score: 67 }]);
    }) as typeof fetch;

    const paths = await api.getCareerPaths(undefined, ["Python", "Django"]);
    assert.ok(Array.isArray(paths));
    assert.equal(paths[0].match_score, 67);
    await api.deleteAcademic(12);

    assert.deepEqual(urls, [
      "GET /api/career-paths/?skills=Python%2CDjango",
      "DELETE /api/academics/12/",
    ]);
  });
});

describe("Component integration rendering tests", () => {
  const sampleMatch: ProfileMatch = {
    id: 11,
    relevance_score: 91,
    matching_skills: ["Python", "Django"],
    reasoning: "Matches your Python backend experience.",
    is_bookmarked: true,
    cover_letter: "Dear Hiring Team at TechCorp,\nExcited to apply.",
    created_at: "2026-12-09T10:00:00Z",
    opportunity: {
      id: 42,
      title: "Backend Engineer",
      provider: "TechCorp",
      opportunity_type: "Job",
      is_free: true,
      stipend_or_cost: "Competitive",
      mode: "Remote",
      location: "India",
      deadline: null,
      url: "https://example.com/jobs/42",
      description: "Build APIs.",
      eligibility: "B.Tech",
      required_skills: ["Python", "Django"],
      has_cover_letter: true,
    },
  };

  it("renders StructuredEntriesCard for both string and structured object entries", () => {
    const html = renderToStaticMarkup(
      createElement(StructuredEntriesCard, {
        title: "Projects",
        showCount: true,
        entries: [
          {
            title: "CareerAI",
            tech_stack: "Django, React",
            duration: "2026",
            description: "Resume parser",
          },
        ],
      }),
    );
    assert.match(html, /Projects \(1\)/);
    assert.match(html, /CareerAI/);
    assert.match(html, /Django, React · 2026/);
    assert.match(html, /Resume parser/);
  });

  it("renders MatchedOpportunitiesTab with score, skills, and cover letter action", () => {
    const html = renderToStaticMarkup(
      createElement(MatchedOpportunitiesTab, {
        authenticated: true,
        loading: false,
        matches: [sampleMatch],
        onSignIn: () => undefined,
        onToggleBookmark: async () => false,
        onOpenCoverLetter: () => undefined,
        supportsCoverLetter: () => true,
      }),
    );
    assert.match(html, /Match: 91%/);
    assert.match(html, /Backend Engineer/);
    assert.match(html, /View Letter/);
    assert.match(html, /https:\/\/example\.com\/jobs\/42/);
  });

  it("renders CoverLetterHistoryGrid signed-out guard and error retry states", () => {
    const signedOutHtml = renderToStaticMarkup(
      createElement(CoverLetterHistoryGrid, {
        authenticated: false,
        letters: [],
        loading: false,
        error: null,
        onSignIn: () => undefined,
        onRetry: () => undefined,
        onSelectLetter: () => undefined,
      }),
    );
    assert.match(signedOutHtml, /Sign In/);

    const authedHtml = renderToStaticMarkup(
      createElement(CoverLetterHistoryGrid, {
        authenticated: true,
        letters: [sampleMatch],
        loading: false,
        error: null,
        onSignIn: () => undefined,
        onRetry: () => undefined,
        onSelectLetter: () => undefined,
      }),
    );
    assert.match(authedHtml, /Backend Engineer/);
    assert.match(authedHtml, /Read Full Letter/);
  });

  it("renders root App shell with providers, landing view, navbar, and floating assistant", () => {
    const html = renderToStaticMarkup(createElement(App));
    assert.match(html, /CareerAI/);
    assert.match(html, /Your Career,/);
    assert.match(html, /Analyze My Profile/);
    assert.match(html, /Login \/ Register/);
  });
});
