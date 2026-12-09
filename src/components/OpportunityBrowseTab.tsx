import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Bookmark,
  Briefcase,
  ExternalLink,
  FileText,
  Loader2,
  Search,
} from "lucide-react";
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

interface OpportunityBrowseTabProps {
  types: string[];
  providers: string[];
  bookmarkedIds: Set<number>;
  generatedLetterOppIds: Set<number>;
  onToggleBookmark: (oppId: number) => Promise<boolean | null>;
  onOpenCoverLetter: (oppId: number, title: string, existingText?: string) => void;
  supportsCoverLetter: (oppType?: string) => boolean;
  onTotalCountChange?: (count: number) => void;
}

/**
 * Browse-all tab for OpportunitiesView with debounced search and abortable fetches.
 */
export function OpportunityBrowseTab({
  types,
  providers,
  bookmarkedIds,
  generatedLetterOppIds,
  onToggleBookmark,
  onOpenCoverLetter,
  supportsCoverLetter,
  onTotalCountChange,
}: OpportunityBrowseTabProps) {
  const [selectedType, setSelectedType] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("");
  const [isFree, setIsFree] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [page, setPage] = useState(1);

  const resetPage = useCallback(() => setPage(1), []);
  const {
    input: searchInput,
    setInput: setSearchInput,
    committed: committedSearch,
    refreshNonce,
    commitNow,
  } = useDebouncedSearch({ onCommit: resetPage });

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loadingOpps, setLoadingOpps] = useState(true);
  const [oppsError, setOppsError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingOpps(true);
    setOppsError(null);

    api
      .getOpportunities(
        {
          page,
          search: committedSearch || undefined,
          type: selectedType || undefined,
          provider: selectedProvider || undefined,
          is_free: isFree || undefined,
          ordering,
        },
        controller.signal,
      )
      .then((data) => {
        if (controller.signal.aborted) return;
        const parsed = parsePaginated(data);
        setOpportunities(parsed.items);
        onTotalCountChange?.(parsed.count);
        setHasNext(Boolean(parsed.next));
        setHasPrev(Boolean(parsed.previous));
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setOppsError(
          err instanceof Error ? err.message : "Failed to load opportunities.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingOpps(false);
        }
      });

    return () => controller.abort();
  }, [
    committedSearch,
    isFree,
    onTotalCountChange,
    ordering,
    page,
    refreshNonce,
    selectedProvider,
    selectedType,
  ]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    commitNow();
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl border border-indigo-100 p-4 space-y-3 shadow-xs"
      >
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search roles, skills, or companies..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by opportunity type"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={selectedProvider}
            onChange={(e) => {
              setSelectedProvider(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by provider"
            className="max-w-[180px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Providers</option>
            {providers.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={isFree}
            onChange={(e) => {
              setIsFree(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by free or paid"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="">Free &amp; Paid</option>
            <option value="true">Free</option>
            <option value="false">Paid</option>
          </select>

          <select
            value={ordering}
            onChange={(e) => {
              setOrdering(e.target.value);
              setPage(1);
            }}
            aria-label="Sort opportunities"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="-created_at">Newest First</option>
            <option value="title">Title A–Z</option>
            <option value="deadline">Deadline</option>
          </select>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white text-sm font-medium hover:bg-[#1a2f5e] transition-colors cursor-pointer"
          >
            Apply
          </button>
        </div>
      </form>

      {loadingOpps ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          Loading opportunities...
        </div>
      ) : oppsError ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700 flex items-center justify-between gap-4">
          <span>{oppsError}</span>
          <button
            type="button"
            onClick={commitNow}
            className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      ) : opportunities.length === 0 ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
          <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          No opportunities found matching these filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {opportunities.map((opp) => {
            const saved = bookmarkedIds.has(opp.id);
            const href = safeExternalUrl(opp.url);
            const showCl = supportsCoverLetter(opp.opportunity_type);
            const hasLetter =
              opp.has_cover_letter || generatedLetterOppIds.has(opp.id);

            return (
              <div
                key={opp.id}
                className="bg-white rounded-2xl p-5 border border-indigo-100 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        opp.is_free
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {formatOpportunityCost(opp.stipend_or_cost, opp.is_free)}
                    </span>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      {opp.opportunity_type || "Opportunity"}
                    </span>
                  </div>

                  <h4 className="font-semibold text-[#0d1b3e] text-base leading-snug mb-1">
                    {opp.title}
                  </h4>
                  <p className="text-xs font-medium text-indigo-600 mb-2">
                    {formatOpportunityMeta(opp.provider, opp.mode, opp.location)}
                  </p>
                  {opp.description && (
                    <p className="text-sm text-slate-500 line-clamp-2 mb-3">
                      {opp.description}
                    </p>
                  )}
                  {opp.required_skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {opp.required_skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                  {(opp.created_at || opp.deadline) && (
                    <div className="text-[11px] font-mono text-slate-400">
                      {opp.created_at && `Posted ${formatDate(opp.created_at)}`}
                      {opp.created_at && opp.deadline && " · "}
                      {opp.deadline && `Deadline ${formatDate(opp.deadline)}`}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onToggleBookmark(opp.id)}
                    aria-label={saved ? "Remove bookmark" : "Bookmark opportunity"}
                    className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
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

                  {showCl && (
                    <button
                      type="button"
                      onClick={() => onOpenCoverLetter(opp.id, opp.title)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                        hasLetter
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                          : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {hasLetter ? "View Letter" : "Cover Letter"}
                    </button>
                  )}

                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 px-3 rounded-xl bg-[#0d1b3e] hover:bg-[#1a2f5e] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
                    >
                      Apply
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
          <span className="px-3 py-2 text-xs font-mono text-slate-500">
            Page {page}
          </span>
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
  );
}
