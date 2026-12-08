import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Bookmark,
  Briefcase,
  ExternalLink,
  FileText,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import { CoverLetterModal } from "@/components/CoverLetterModal";
import { useApp } from "@/contexts/AppContext";
import { api } from "@/lib/api";
import { formatDate, parsePaginated, safeExternalUrl } from "@/lib/utils";
import type { Opportunity, ProfileMatch } from "@/types/api";

type OppSubTab = "browse" | "matched" | "saved" | "letters";

export function OpportunitiesView() {
  const {
    authenticated,
    recommendations,
    recommendationsLoading,
    bookmarkedIds,
    toggleBookmark,
    refreshRecommendations,
    openAuthModal,
  } = useApp();

  const [subTab, setSubTab] = useState<OppSubTab>("browse");

  // Browse filters
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("");
  const [isFree, setIsFree] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [page, setPage] = useState(1);

  const [types, setTypes] = useState<string[]>([]);
  const [providers, setProviders] = useState<string[]>([]);

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loadingOpps, setLoadingOpps] = useState(true);
  const [oppsError, setOppsError] = useState<string | null>(null);

  // Saved filters
  const [savedTypeFilter, setSavedTypeFilter] = useState("");
  const [savedProviderFilter, setSavedProviderFilter] = useState("");

  // Cover letter history
  const [coverLetters, setCoverLetters] = useState<ProfileMatch[]>([]);
  const [lettersLoading, setLettersLoading] = useState(false);
  const [lettersError, setLettersError] = useState<string | null>(null);

  // Cover letter modal
  const [clModalOpen, setClModalOpen] = useState(false);
  const [clOppId, setClOppId] = useState<number | null>(null);
  const [clOppTitle, setClOppTitle] = useState<string>("");
  const [clInitialText, setClInitialText] = useState<string | undefined>(undefined);

  useEffect(() => {
    Promise.all([
      api.getOpportunityTypes().catch(() => []),
      api.getOpportunityProviders().catch(() => []),
    ]).then(([tList, pList]) => {
      if (Array.isArray(tList)) setTypes(tList);
      if (Array.isArray(pList)) setProviders(pList);
    });
  }, []);

  const loadOpportunities = useCallback(async () => {
    setLoadingOpps(true);
    setOppsError(null);
    try {
      const data = await api.getOpportunities({
        page,
        search: search || undefined,
        type: selectedType || undefined,
        provider: selectedProvider || undefined,
        is_free: isFree || undefined,
        ordering,
      });
      const parsed = parsePaginated(data);
      setOpportunities(parsed.items);
      setTotalCount(parsed.count);
      setHasNext(Boolean(parsed.next));
      setHasPrev(Boolean(parsed.previous));
    } catch (err) {
      setOppsError(
        err instanceof Error ? err.message : "Failed to load opportunities.",
      );
    } finally {
      setLoadingOpps(false);
    }
  }, [isFree, ordering, page, search, selectedProvider, selectedType]);

  useEffect(() => {
    if (subTab === "browse") {
      void loadOpportunities();
    }
  }, [loadOpportunities, subTab]);

  const loadCoverLetterHistory = useCallback(async () => {
    if (!authenticated) {
      setCoverLetters([]);
      return;
    }
    setLettersLoading(true);
    setLettersError(null);
    try {
      const res = await api.getCoverLetterHistory();
      setCoverLetters(parsePaginated(res).items);
    } catch (err) {
      setLettersError(
        err instanceof Error ? err.message : "Failed to load cover letter history.",
      );
    } finally {
      setLettersLoading(false);
    }
  }, [authenticated]);

  useEffect(() => {
    if (subTab === "letters") {
      void loadCoverLetterHistory();
    }
  }, [loadCoverLetterHistory, subTab]);

  const allMatches = useMemo(
    () => [...recommendations.opportunities, ...recommendations.schemes],
    [recommendations.opportunities, recommendations.schemes],
  );

  const savedMatches = useMemo(() => {
    return allMatches.filter((m) => {
      if (!m.is_bookmarked) return false;
      if (savedTypeFilter && m.opportunity.opportunity_type !== savedTypeFilter) {
        return false;
      }
      if (
        savedProviderFilter &&
        !(m.opportunity.provider || "")
          .toLowerCase()
          .startsWith(savedProviderFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [allMatches, savedProviderFilter, savedTypeFilter]);

  const openCoverLetter = (oppId: number, title: string, existingText?: string) => {
    if (!authenticated) {
      openAuthModal("login");
      return;
    }
    setClOppId(oppId);
    setClOppTitle(title);
    setClInitialText(existingText || undefined);
    setClModalOpen(true);
  };

  const handleCoverLetterGenerated = useCallback(
    (oppId: number) => {
      setOpportunities((prev) =>
        prev.map((o) => (o.id === oppId ? { ...o, has_cover_letter: true } : o)),
      );
      void refreshRecommendations();
      if (subTab === "letters") {
        void loadCoverLetterHistory();
      }
    },
    [loadCoverLetterHistory, refreshRecommendations, subTab],
  );

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    void loadOpportunities();
  };

  const supportsCoverLetter = (oppType?: string) =>
    ["job", "internship"].includes((oppType || "").toLowerCase());

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "browse", label: "All Opportunities" },
              { id: "matched", label: `AI Matched (${allMatches.length})` },
              { id: "saved", label: `Saved Matches (${bookmarkedIds.size})` },
              { id: "letters", label: "Cover Letters" },
            ] as Array<{ id: OppSubTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                subTab === tab.id
                  ? "bg-[#0d1b3e] text-white"
                  : "bg-white border border-indigo-100 text-slate-600 hover:bg-indigo-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {subTab === "browse" && (
          <span className="text-xs font-mono text-slate-400">
            {totalCount} total listings
          </span>
        )}
      </div>

      {/* 1. Browse All */}
      {subTab === "browse" && (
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
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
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
                <option value="">Free & Paid</option>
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
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700">
              {oppsError}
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
                          {opp.stipend_or_cost || (opp.is_free ? "Free" : "Paid")}
                        </span>
                        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                          {opp.opportunity_type || "Opportunity"}
                        </span>
                      </div>

                      <h4 className="font-semibold text-[#0d1b3e] text-base leading-snug mb-1">
                        {opp.title}
                      </h4>
                      <p className="text-xs font-medium text-indigo-600 mb-2">
                        {opp.provider} · {opp.mode} · {opp.location}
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
                        onClick={() => void toggleBookmark(opp.id)}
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
                          onClick={() => openCoverLetter(opp.id, opp.title)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                            opp.has_cover_letter
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                              : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {opp.has_cover_letter ? "View Letter" : "Cover Letter"}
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
      )}

      {/* 2. AI Matched */}
      {subTab === "matched" && (
        <div className="space-y-4">
          {!authenticated ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-8 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-indigo-500 mx-auto" />
              <p className="text-sm text-slate-600">
                Sign in and upload your resume to view AI-scored opportunity matches.
              </p>
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : recommendationsLoading ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              Loading AI recommendations...
            </div>
          ) : allMatches.length === 0 ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
              No AI recommendations generated yet. Upload your resume to compute matches.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allMatches.map((match) => {
                const opp = match.opportunity;
                const href = safeExternalUrl(opp.url);
                const showCl = supportsCoverLetter(opp.opportunity_type);

                return (
                  <div
                    key={match.id}
                    className="bg-white rounded-2xl p-5 border border-indigo-100 shadow-xs flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-mono font-semibold">
                          Match: {Math.round(match.relevance_score)}%
                        </span>
                        <span className="text-[11px] font-mono uppercase text-slate-400">
                          {opp.opportunity_type}
                        </span>
                      </div>
                      <h4 className="font-semibold text-[#0d1b3e] mb-1">
                        {opp.title}
                      </h4>
                      <p className="text-xs font-medium text-indigo-600 mb-2">
                        {opp.provider} · {opp.mode}
                      </p>
                      {match.reasoning && (
                        <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900 mb-2">
                          {match.reasoning}
                        </div>
                      )}
                      {match.matching_skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {match.matching_skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleBookmark(opp.id)}
                        className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          match.is_bookmarked
                            ? "bg-rose-50 border-rose-200 text-rose-600"
                            : "border-slate-200 text-slate-400 hover:text-rose-500"
                        }`}
                      >
                        <Bookmark
                          className="w-4 h-4"
                          fill={match.is_bookmarked ? "currentColor" : "none"}
                        />
                      </button>

                      {showCl && (
                        <button
                          type="button"
                          onClick={() =>
                            openCoverLetter(opp.id, opp.title, match.cover_letter)
                          }
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                            match.cover_letter
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                              : "bg-indigo-50 border-indigo-200 text-indigo-700"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {match.cover_letter ? "View Letter" : "Cover Letter"}
                        </button>
                      )}

                      {href && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-2 px-3 rounded-xl bg-[#0d1b3e] hover:bg-[#1a2f5e] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5"
                        >
                          View
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. Saved Matches */}
      {subTab === "saved" && (
        <div className="space-y-4">
          {!authenticated ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">
                Sign in to view and manage your saved opportunities.
              </p>
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-3 justify-end">
                <select
                  value={savedTypeFilter}
                  onChange={(e) => setSavedTypeFilter(e.target.value)}
                  aria-label="Filter saved by type"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                >
                  <option value="">All Saved Types</option>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={savedProviderFilter}
                  onChange={(e) => setSavedProviderFilter(e.target.value)}
                  aria-label="Filter saved by provider"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                >
                  <option value="">All Providers</option>
                  {providers.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {savedMatches.length === 0 ? (
                <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
                  No saved matches yet. Bookmark any opportunity to see it here.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedMatches.map((match) => {
                    const opp = match.opportunity;
                    const href = safeExternalUrl(opp.url);
                    const showCl = supportsCoverLetter(opp.opportunity_type);

                    return (
                      <div
                        key={match.id}
                        className="bg-white rounded-2xl p-5 border border-rose-100 shadow-xs flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                              {opp.stipend_or_cost || "Not specified"}
                            </span>
                            <span className="text-[11px] font-mono uppercase text-slate-400">
                              {opp.opportunity_type}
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

                        <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleBookmark(opp.id)}
                            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold cursor-pointer"
                          >
                            Unsave
                          </button>

                          {showCl && (
                            <button
                              type="button"
                              onClick={() =>
                                openCoverLetter(opp.id, opp.title, match.cover_letter)
                              }
                              className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold cursor-pointer"
                            >
                              {match.cover_letter ? "View Letter" : "Cover Letter"}
                            </button>
                          )}

                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2 px-3 rounded-xl bg-[#0d1b3e] text-white text-xs font-medium flex items-center justify-center gap-1.5"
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
            </>
          )}
        </div>
      )}

      {/* 4. Cover Letter History */}
      {subTab === "letters" && (
        <div className="space-y-4">
          {!authenticated ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">
                Sign in to view your generated cover letter history.
              </p>
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : lettersLoading ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              Loading cover letter history...
            </div>
          ) : lettersError ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700">
              {lettersError}
            </div>
          ) : coverLetters.length === 0 ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
              No cover letters generated yet. Click &ldquo;Cover Letter&rdquo; on any Job or Internship to generate one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {coverLetters.map((match) => (
                <div
                  key={match.id}
                  className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                        Cover Letter
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatDate(match.created_at, true)}
                      </span>
                    </div>
                    <h4 className="font-semibold text-[#0d1b3e]">
                      {match.opportunity.title}
                    </h4>
                    <p className="text-xs text-indigo-600 font-medium mb-3">
                      {match.opportunity.provider}
                    </p>
                    <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-3 line-clamp-3">
                      {match.cover_letter}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openCoverLetter(
                        match.opportunity.id,
                        match.opportunity.title,
                        match.cover_letter,
                      )
                    }
                    className="w-full py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Read Full Letter →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <CoverLetterModal
        open={clModalOpen}
        opportunityId={clOppId}
        opportunityTitle={clOppTitle}
        initialText={clInitialText}
        onClose={() => setClModalOpen(false)}
        onGenerated={handleCoverLetterGenerated}
      />
    </div>
  );
}
