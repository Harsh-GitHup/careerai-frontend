import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Bookmark, ExternalLink, Landmark, Loader2, Search } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { api, isAbortError } from "@/lib/api";
import { useDebouncedSearch } from "@/lib/useDebouncedSearch";
import {
  formatDate,
  formatOpportunityCost,
  formatOpportunityMeta,
  parsePaginated,
  safeExternalUrl,
} from "@/lib/utils";
import type { Opportunity } from "@/types/api";

export function GovernmentView() {
  const { authenticated, recommendations, bookmarkedIds, toggleBookmark } = useApp();

  const [page, setPage] = useState(1);
  const resetPage = useCallback(() => setPage(1), []);
  const {
    input: searchInput,
    setInput: setSearchInput,
    committed: committedSearch,
    refreshNonce,
    commitNow,
  } = useDebouncedSearch({ onCommit: resetPage });

  const [schemes, setSchemes] = useState<Opportunity[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .getOpportunities(
        {
          type: "Scheme",
          search: committedSearch || undefined,
          page,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        const parsed = parsePaginated(res);
        setSchemes(parsed.items);
        setHasNext(Boolean(parsed.next));
        setHasPrev(Boolean(parsed.previous));
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load government schemes.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [committedSearch, page, refreshNonce]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    commitNow();
  };

  const recommendedSchemes = authenticated ? recommendations.schemes : [];

  return (
    <div className="space-y-6">
      <div className="bg-[#0d1b3e] rounded-2xl p-5 text-white flex items-start gap-3.5">
        <div className="p-2.5 rounded-xl bg-white/10 text-amber-400">
          <Landmark className="w-6 h-6" />
        </div>
        <div>
          <div className="font-semibold mb-1">
            Government Schemes, Fellowships &amp; Public Sector Opportunities
          </div>
          <p className="text-sm text-slate-300">
            Browse government programs and eligibility details synced directly from the CareerAI catalog.
          </p>
        </div>
      </div>

      {/* Personalized Scheme Matches */}
      {recommendedSchemes.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-indigo-600">
            AI-Matched Schemes For Your Profile ({recommendedSchemes.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendedSchemes.map((match) => {
              const opp = match.opportunity;
              const href = safeExternalUrl(opp.url);
              return (
                <div
                  key={match.id}
                  className="bg-white rounded-2xl p-5 border border-indigo-200 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-mono font-semibold">
                      Match: {Math.round(match.relevance_score)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleBookmark(opp.id)}
                      aria-label={
                        match.is_bookmarked
                          ? "Remove scheme bookmark"
                          : "Bookmark scheme"
                      }
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        match.is_bookmarked
                          ? "bg-rose-50 border-rose-200 text-rose-600"
                          : "border-slate-200 text-slate-400"
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={match.is_bookmarked ? "currentColor" : "none"}
                      />
                    </button>
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#0d1b3e]">{opp.title}</h4>
                    <p className="text-xs text-indigo-600 font-medium mt-0.5">
                      {opp.provider}
                    </p>
                  </div>
                  {match.reasoning && (
                    <p className="text-xs text-slate-600 bg-indigo-50/60 p-3 rounded-xl">
                      {match.reasoning}
                    </p>
                  )}
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      View Scheme
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-white rounded-2xl border border-indigo-100 p-4 flex flex-wrap gap-3 shadow-xs"
      >
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search schemes, ministries, or fellowships..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>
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
          Loading government opportunities...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : schemes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
          No government schemes found matching your query.
        </div>
      ) : (
        <div className="space-y-4">
          {schemes.map((item) => {
            const href = safeExternalUrl(item.url);
            const saved = bookmarkedIds.has(item.id);

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-5 border border-indigo-100 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-[#0d1b3e] text-base">
                      {item.title}
                    </h4>
                    <p className="text-sm text-indigo-600 font-medium mt-0.5">
                      {item.provider}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleBookmark(item.id)}
                    aria-label={saved ? "Unsave scheme" : "Save scheme"}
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
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="text-[11px] font-mono text-slate-400 uppercase">
                      Eligibility
                    </div>
                    <div className="text-xs font-medium text-[#0d1b3e] mt-0.5">
                      {item.eligibility || "See official portal"}
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="text-[11px] font-mono text-slate-400 uppercase">
                      Benefit / Stipend
                    </div>
                    <div className="text-xs font-medium text-[#0d1b3e] mt-0.5">
                      {formatOpportunityCost(item.stipend_or_cost, item.is_free)}
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="text-[11px] font-mono text-slate-400 uppercase">
                      Mode / Location
                    </div>
                    <div className="text-xs font-medium text-[#0d1b3e] mt-0.5">
                      {formatOpportunityMeta(undefined, item.mode, item.location)}
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="text-[11px] font-mono text-slate-400 uppercase">
                      Deadline
                    </div>
                    <div className="text-xs font-medium text-[#0d1b3e] mt-0.5">
                      {item.deadline ? formatDate(item.deadline) : "Ongoing / Check portal"}
                    </div>
                  </div>
                </div>

                {item.description && (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                )}

                {href && (
                  <div className="flex justify-end">
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2.5 rounded-xl bg-[#0d1b3e] hover:bg-[#1a2f5e] text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
                    >
                      Apply / Official Details
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            );
          })}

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
      )}
    </div>
  );
}
