import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Bookmark,
  ExternalLink,
  GraduationCap,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { api, isAbortError } from "@/lib/api";
import { useDebouncedSearch } from "@/lib/useDebouncedSearch";
import {
  formatOpportunityCost,
  formatOpportunityMeta,
  parsePaginated,
  safeExternalUrl,
} from "@/lib/utils";
import type { CourseRecommendationItem, Opportunity } from "@/types/api";

interface CoursesViewProps {
  initialSkillFilter?: string;
}

type RawCourseResponse =
  | CourseRecommendationItem[]
  | {
      results?: CourseRecommendationItem[];
      courses?: CourseRecommendationItem[];
      count?: number;
      next?: string | null;
      previous?: string | null;
    };

function normalizeCourseRecs(raw: RawCourseResponse): {
  items: CourseRecommendationItem[];
  count: number;
  next: string | null;
  previous: string | null;
} {
  if (Array.isArray(raw)) {
    return { items: raw, count: raw.length, next: null, previous: null };
  }
  const items = Array.isArray(raw.results)
    ? raw.results
    : Array.isArray(raw.courses)
      ? raw.courses
      : [];
  return {
    items,
    count: typeof raw.count === "number" ? raw.count : items.length,
    next: raw.next ?? null,
    previous: raw.previous ?? null,
  };
}

export function CoursesView({ initialSkillFilter = "" }: CoursesViewProps) {
  const { authenticated, bookmarkedIds, toggleBookmark } = useApp();

  const [activeSkillFilter, setActiveSkillFilter] = useState(initialSkillFilter);
  const [gapsOnly, setGapsOnly] = useState(false);
  const [isFreeFilter, setIsFreeFilter] = useState("");
  const [curatedPage, setCuratedPage] = useState(1);
  const [catalogPage, setCatalogPage] = useState(1);

  const resetPages = useCallback(() => {
    setCuratedPage(1);
    setCatalogPage(1);
  }, []);

  const {
    input: searchInput,
    setInput: setSearchInput,
    committed: committedSearch,
    refreshNonce,
    commitNow,
    resetSearch,
  } = useDebouncedSearch({ onCommit: resetPages });

  const [curatedCourses, setCuratedCourses] = useState<CourseRecommendationItem[]>([]);
  const [curatedCount, setCuratedCount] = useState(0);
  const [curatedHasNext, setCuratedHasNext] = useState(false);
  const [curatedHasPrev, setCuratedHasPrev] = useState(false);
  const [curatedLoading, setCuratedLoading] = useState(true);
  const [curatedError, setCuratedError] = useState<string | null>(null);

  const [catalogCourses, setCatalogCourses] = useState<Opportunity[]>([]);
  const [catalogHasNext, setCatalogHasNext] = useState(false);
  const [catalogHasPrev, setCatalogHasPrev] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  useEffect(() => {
    setActiveSkillFilter(initialSkillFilter);
    resetSearch("");
    setCuratedPage(1);
    setCatalogPage(1);
  }, [initialSkillFilter, resetSearch]);

  useEffect(() => {
    const controller = new AbortController();
    setCuratedLoading(true);
    setCuratedError(null);

    api
      .getCourses(
        {
          skill: activeSkillFilter || undefined,
          search: committedSearch || undefined,
          gaps_only: authenticated && gapsOnly,
          page: curatedPage,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        const parsed = normalizeCourseRecs(res);
        setCuratedCourses(parsed.items);
        setCuratedCount(parsed.count);
        setCuratedHasNext(Boolean(parsed.next));
        setCuratedHasPrev(Boolean(parsed.previous));
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setCuratedError(
          err instanceof Error ? err.message : "Failed to load curated courses.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCuratedLoading(false);
        }
      });

    return () => controller.abort();
  }, [
    activeSkillFilter,
    authenticated,
    committedSearch,
    curatedPage,
    gapsOnly,
    refreshNonce,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    setCatalogLoading(true);
    setCatalogError(null);

    const catalogSearch =
      [activeSkillFilter, committedSearch].filter(Boolean).join(" ").trim() ||
      undefined;

    api
      .getOpportunities(
        {
          type: "Course",
          search: catalogSearch,
          is_free: isFreeFilter || undefined,
          page: catalogPage,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        const parsed = parsePaginated(res);
        setCatalogCourses(parsed.items);
        setCatalogHasNext(Boolean(parsed.next));
        setCatalogHasPrev(Boolean(parsed.previous));
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setCatalogError(
          err instanceof Error ? err.message : "Failed to load catalog courses.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCatalogLoading(false);
        }
      });

    return () => controller.abort();
  }, [
    activeSkillFilter,
    catalogPage,
    committedSearch,
    isFreeFilter,
    refreshNonce,
  ]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    commitNow();
  };

  const loading = curatedLoading && catalogLoading;
  const error = curatedError && catalogError ? curatedError : null;

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl border border-indigo-100 p-4 space-y-3 shadow-xs"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search courses or skill (e.g. Python, Docker, SQL)..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={isFreeFilter}
            onChange={(e) => {
              setIsFreeFilter(e.target.value);
              setCatalogPage(1);
            }}
            aria-label="Filter by cost"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Pricing</option>
            <option value="true">Free Only</option>
            <option value="false">Paid Only</option>
          </select>

          {authenticated && (
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 px-2 cursor-pointer">
              <input
                type="checkbox"
                checked={gapsOnly}
                onChange={(e) => {
                  setGapsOnly(e.target.checked);
                  setCuratedPage(1);
                }}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Match my skill gaps
            </label>
          )}

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white text-sm font-medium hover:bg-[#1a2f5e] transition-colors cursor-pointer"
          >
            Search
          </button>
        </div>

        {activeSkillFilter && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-medium">
              Skill filter: {activeSkillFilter}
              <button
                type="button"
                onClick={() => {
                  setActiveSkillFilter("");
                  resetPages();
                }}
                aria-label="Clear skill filter"
                className="text-indigo-500 hover:text-indigo-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        )}
      </form>

      {loading ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          Loading courses...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <>
          {/* Curated Skill Courses (/api/courses/) */}
          {curatedError ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-sm text-rose-700">
              {curatedError}
            </div>
          ) : curatedLoading ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-8 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              Loading curated skill courses...
            </div>
          ) : curatedCourses.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-sm font-mono uppercase tracking-wider text-slate-500">
                Curated Skill Courses ({curatedCount || curatedCourses.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {curatedCourses.map((course, idx) => {
                  const href = safeExternalUrl(course.url);
                  return (
                    <div
                      key={course.id ?? `${course.skill_name}-${idx}`}
                      className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
                            {course.skill_name}
                          </span>
                          <span className="text-xs font-mono text-slate-400">
                            {course.provider || "Recommended"}
                          </span>
                        </div>
                        <h4 className="font-semibold text-[#0d1b3e]">
                          {course.course_title}
                        </h4>
                      </div>
                      {href && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-2 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
                        >
                          Open Course
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>

              {(curatedHasPrev ||
                curatedHasNext ||
                curatedCount > curatedCourses.length) && (
                <div className="flex justify-center items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={!curatedHasPrev}
                    onClick={() => setCuratedPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 disabled:opacity-40 text-sm font-medium cursor-pointer"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-2 text-xs font-mono text-slate-500">
                    Page {curatedPage}
                  </span>
                  <button
                    type="button"
                    disabled={!curatedHasNext}
                    onClick={() => setCuratedPage((p) => p + 1)}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 disabled:opacity-40 text-sm font-medium cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          ) : null}

          {/* Catalog Courses (/api/opportunities/?type=Course) */}
          <div className="space-y-3">
            <h3 className="text-sm font-mono uppercase tracking-wider text-slate-500">
              Course Catalog ({catalogCourses.length})
            </h3>
            {catalogError ? (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-sm text-rose-700">
                {catalogError}
              </div>
            ) : catalogLoading ? (
              <div className="bg-white rounded-2xl border border-indigo-100 p-8 flex items-center justify-center gap-2 text-slate-500 text-sm">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                Loading catalog courses...
              </div>
            ) : catalogCourses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
                <GraduationCap className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                No catalog courses found matching your filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {catalogCourses.map((opp) => {
                  const href = safeExternalUrl(opp.url);
                  const saved = bookmarkedIds.has(opp.id);
                  return (
                    <div
                      key={opp.id}
                      className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              opp.is_free
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {formatOpportunityCost(opp.stipend_or_cost, opp.is_free)}
                          </span>
                          <span className="text-xs font-mono text-slate-400">
                            {formatOpportunityMeta(undefined, opp.mode, opp.location)}
                          </span>
                        </div>
                        <h4 className="font-semibold text-[#0d1b3e] mb-1">
                          {opp.title}
                        </h4>
                        <p className="text-xs font-medium text-indigo-600 mb-2">
                          {opp.provider}
                        </p>
                        {opp.description && (
                          <p className="text-sm text-slate-500 line-clamp-2">
                            {opp.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => void toggleBookmark(opp.id)}
                          aria-label={saved ? "Unsave course" : "Save course"}
                          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                            saved
                              ? "bg-rose-50 border-rose-200 text-rose-600"
                              : "border-slate-200 text-slate-400 hover:text-rose-500"
                          }`}
                        >
                          <Bookmark
                            className="w-4 h-4"
                            fill={saved ? "currentColor" : "none"}
                          />
                        </button>
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-2 rounded-xl bg-[#0d1b3e] hover:bg-[#1a2f5e] text-white text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
                          >
                            Enroll Now
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {(catalogHasPrev || catalogHasNext) && (
              <div className="flex justify-center items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={!catalogHasPrev}
                  onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 disabled:opacity-40 text-sm font-medium cursor-pointer"
                >
                  Previous
                </button>
                <span className="px-3 py-2 text-xs font-mono text-slate-500">
                  Page {catalogPage}
                </span>
                <button
                  type="button"
                  disabled={!catalogHasNext}
                  onClick={() => setCatalogPage((p) => p + 1)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 disabled:opacity-40 text-sm font-medium cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
