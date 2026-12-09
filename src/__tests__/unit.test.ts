import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { ApiError, isAbortError } from "@/lib/api";
import { translations } from "@/lib/i18n";
import {
  formatDate,
  formatFeedbackParts,
  formatOpportunityCost,
  formatOpportunityMeta,
  formatStructuredEntry,
  parsePaginated,
  resolveMediaUrl,
  safeExternalUrl,
} from "@/lib/utils";
import type { DashboardTab } from "@/types/api";

beforeEach(() => {
  globalThis.window = {
    location: { origin: "https://careerai.vercel.app" },
  } as unknown as Window & typeof globalThis;
});

describe("utils unit tests", () => {
  it("sanitizes external URLs and blocks javascript/data protocols", () => {
    assert.equal(safeExternalUrl("https://example.com/jobs"), "https://example.com/jobs");
    assert.equal(safeExternalUrl("http://localhost:8000/a"), "http://localhost:8000/a");
    assert.equal(safeExternalUrl("javascript:alert(1)"), null);
    assert.equal(safeExternalUrl("data:text/html,<script>"), null);
    assert.equal(safeExternalUrl(null), null);
  });

  it("normalizes media URLs safely for relative paths and strips protocol-relative URLs", () => {
    assert.equal(resolveMediaUrl("//evil.example/a.pdf"), null);
    assert.equal(resolveMediaUrl("media/resumes/cv.pdf"), "/media/resumes/cv.pdf");
    assert.equal(
      resolveMediaUrl("http://127.0.0.1:8000/media/resumes/cv.pdf?v=1"),
      "/media/resumes/cv.pdf?v=1",
    );
    assert.equal(
      resolveMediaUrl("https://cdn.example.com/files/cv.pdf"),
      "https://cdn.example.com/files/cv.pdf",
    );
  });

  it("formats opportunity cost and metadata with fallbacks", () => {
    assert.equal(formatOpportunityCost("Not Specified", true), "Free");
    assert.equal(formatOpportunityCost("", false), "Paid");
    assert.equal(formatOpportunityCost("₹25,000/month", false), "₹25,000/month");
    assert.equal(
      formatOpportunityMeta("AICTE", "Not Specified", "Remote"),
      "AICTE · Remote",
    );
    assert.equal(formatOpportunityMeta(null, "", "not specified"), "CareerAI Partner");
  });

  it("parses paginated and flat array API payloads uniformly", () => {
    const arr = parsePaginated([{ id: 1 }, { id: 2 }]);
    assert.equal(arr.count, 2);
    assert.equal(arr.items.length, 2);
    assert.equal(arr.next, null);

    const drf = parsePaginated({
      count: 42,
      next: "/api/opportunities/?page=2",
      previous: null,
      results: [{ id: 10 }],
    });
    assert.equal(drf.count, 42);
    assert.equal(drf.next, "/api/opportunities/?page=2");
    assert.deepEqual(drf.items, [{ id: 10 }]);

    assert.deepEqual(parsePaginated(undefined), {
      items: [],
      count: 0,
      next: null,
      previous: null,
    });
  });

  it("formats structured project/experience objects and markdown bold feedback", () => {
    assert.deepEqual(formatStructuredEntry("Built REST API"), {
      title: "Built REST API",
    });
    assert.deepEqual(
      formatStructuredEntry({
        title: "CareerAI",
        tech_stack: "Django, React",
        duration: "2025",
        description: ["Parsed resumes", "Scored skills"],
      }),
      {
        title: "CareerAI",
        subtitle: "Django, React · 2025",
        details: "Parsed resumes • Scored skills",
      },
    );

    const parsedFeedback = formatFeedbackParts("**Rating:** 8/10\nStrong API examples.");
    assert.equal(parsedFeedback.length, 2);
    assert.deepEqual(parsedFeedback[0].segments, [
      { text: "Rating:", bold: true },
      { text: " 8/10", bold: false },
    ]);
    assert.equal(formatDate("invalid-date"), "Date unavailable");
  });
});

describe("i18n and error helper unit tests", () => {
  it("provides complete EN and HI labels for all 8 dashboard tabs", () => {
    const tabs: DashboardTab[] = [
      "profile",
      "careers",
      "skills",
      "courses",
      "jobs",
      "resume",
      "interview",
      "government",
    ];
    for (const tab of tabs) {
      assert.ok(translations.en.tabs[tab].length > 0);
      assert.ok(translations.hi.tabs[tab].length > 0);
      assert.ok(translations.en.shortTabs[tab].length > 0);
      assert.ok(translations.hi.shortTabs[tab].length > 0);
    }
  });

  it("constructs ApiError and identifies AbortError instances", () => {
    const err = new ApiError("Invalid credentials", 401, { detail: "Invalid credentials" });
    assert.equal(err.name, "ApiError");
    assert.equal(err.status, 401);
    assert.equal(err.message, "Invalid credentials");

    const domAbort = new DOMException("Aborted", "AbortError");
    const stdAbort = new Error("Aborted");
    stdAbort.name = "AbortError";
    assert.equal(isAbortError(domAbort), true);
    assert.equal(isAbortError(stdAbort), true);
    assert.equal(isAbortError(new Error("Other")), false);
  });
});
