import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Bookmark,
  ExternalLink,
  GraduationCap,
  Loader2,
  Search,
} from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { api } from "@/lib/api";
import { parsePaginated, safeExternalUrl } from "@/lib/utils";
import type { CourseRecommendationItem, Opportunity } from "@/types/api";

interface CoursesViewProps {
  initialSkillFilter?: string;
}

function normalizeCourseRecs(
  raw:
    | CourseRecommendationItem[]
    | { results?: CourseRecommendationItem[]; courses?: CourseRecommendationItem[] },
): CourseRecommendationItem[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.results)) return raw.results;
  if (Array.isArray(raw.courses)) return raw.courses;
  return [];
}

export function CoursesView({ initialSkillFilter = "" }: CoursesViewProps) {
  const { authenticated, bookmarkedIds, toggleBookmark } = useApp();

  const [searchQuery, setSearchQuery] = useState(initialSkillFilter);
  const [gapsOnly, setGapsOnly] = useState(false);
  const [isFreeFilter, setIsFreeFilter] = useState("");
  const [page, setPage] = useState(1);

  const [curatedCourses, setCuratedCourses] = useState<CourseRecommendationItem[]>([]);
  const [catalogCourses, setCatalogCourses] = useState<Opportunity[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchQuery(initialSkillFilter);
    setPage(1);
  }, [initialSkillFilter]);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recsRes, oppsRes] = await Promise.all([
        api.getCourses({
          skill: searchQuery || undefined,
          gaps_only: authenticated && gapsOnly,
        }),
        api.getOpportunities({
          type: "Course",
          search: searchQuery || undefined,
          is_free: isFreeFilter || undefined,
          page,
        }),
      ]);

      setCuratedCourses(normalizeCourseRecs(recsRes));
      const parsed = parsePaginated(oppsRes);
      setCatalogCourses(parsed.items);
      setHasNext(Boolean(parsed.next));
      setHasPrev(Boolean(parsed.previous));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load courses.",
      );
    } finally {
      setLoading(false);
    }
  }, [authenticated, gapsOnly, isFreeFilter, page, searchQuery]);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    void loadCourses();
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl border border-indigo-100 p-4 flex flex-wrap items-center gap-3 shadow-xs"
      >
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search courses or skill (e.g. Python, Docker, SQL)..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={isFreeFilter}
          onChange={(e) => {
            setIsFreeFilter(e.target.value);
            setPage(1);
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
                setPage(1);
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
          {curatedCourses.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-mono uppercase tracking-wider text-slate-500">
                Curated Skill Courses ({curatedCourses.length})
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
            </div>
          )}

          {/* Catalog Courses (/api/opportunities/?type=Course) */}
          <div className="space-y-3">
            <h3 className="text-sm font-mono uppercase tracking-wider text-slate-500">
              Course Catalog ({catalogCourses.length})
            </h3>
            {catalogCourses.length === 0 ? (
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
                            {opp.stipend_or_cost || (opp.is_free ? "Free" : "Paid")}
                          </span>
                          <span className="text-xs font-mono text-slate-400">
                            {opp.mode} · {opp.location}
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

            {(hasPrev || hasNext) && (
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 disabled:opacity-40 text-sm font-medium cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => setPage((p) => p + 1)}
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
