import { useCallback, useEffect, useMemo, useState } from "react";
import { CoverLetterHistoryGrid } from "@/components/CoverLetterHistoryGrid";
import { CoverLetterModal } from "@/components/CoverLetterModal";
import { MatchedOpportunitiesTab } from "@/components/MatchedOpportunitiesTab";
import { OpportunityBrowseTab } from "@/components/OpportunityBrowseTab";
import { SavedMatchesTab } from "@/components/SavedMatchesTab";
import { useApp } from "@/contexts/AppContext";
import { api, isAbortError } from "@/lib/api";
import { parsePaginated } from "@/lib/utils";
import type { ProfileMatch } from "@/types/api";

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
  const [totalCount, setTotalCount] = useState(0);

  const [types, setTypes] = useState<string[]>([]);
  const [providers, setProviders] = useState<string[]>([]);

  // Cover letter history
  const [coverLetters, setCoverLetters] = useState<ProfileMatch[]>([]);
  const [lettersLoading, setLettersLoading] = useState(false);
  const [lettersError, setLettersError] = useState<string | null>(null);
  const [lettersReloadNonce, setLettersReloadNonce] = useState(0);
  const [generatedLetterOppIds, setGeneratedLetterOppIds] = useState<Set<number>>(
    () => new Set(),
  );

  // Cover letter modal
  const [clModalOpen, setClModalOpen] = useState(false);
  const [clOppId, setClOppId] = useState<number | null>(null);
  const [clOppTitle, setClOppTitle] = useState<string>("");
  const [clInitialText, setClInitialText] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api.getOpportunityTypes(controller.signal).catch((err) => {
        if (isAbortError(err)) throw err;
        return [];
      }),
      api.getOpportunityProviders(controller.signal).catch((err) => {
        if (isAbortError(err)) throw err;
        return [];
      }),
    ])
      .then(([tList, pList]) => {
        if (controller.signal.aborted) return;
        if (Array.isArray(tList)) setTypes(tList);
        if (Array.isArray(pList)) setProviders(pList);
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!authenticated) {
      setGeneratedLetterOppIds(new Set());
    }
  }, [authenticated]);

  useEffect(() => {
    if (subTab !== "letters") return;
    if (!authenticated) {
      setCoverLetters([]);
      setLettersError(null);
      setLettersLoading(false);
      return;
    }

    const controller = new AbortController();
    setLettersLoading(true);
    setLettersError(null);

    api
      .getCoverLetterHistory(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setCoverLetters(parsePaginated(res).items);
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setLettersError(
          err instanceof Error
            ? err.message
            : "Failed to load cover letter history.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLettersLoading(false);
        }
      });

    return () => controller.abort();
  }, [authenticated, lettersReloadNonce, subTab]);

  const allMatches = useMemo(
    () => [...recommendations.opportunities, ...recommendations.schemes],
    [recommendations.opportunities, recommendations.schemes],
  );

  const openCoverLetter = useCallback(
    (oppId: number, title: string, existingText?: string) => {
      if (!authenticated) {
        openAuthModal("login");
        return;
      }
      setClOppId(oppId);
      setClOppTitle(title);
      setClInitialText(existingText || undefined);
      setClModalOpen(true);
    },
    [authenticated, openAuthModal],
  );

  const handleCoverLetterGenerated = useCallback(
    (oppId: number) => {
      setGeneratedLetterOppIds((prev) => {
        const next = new Set(prev);
        next.add(oppId);
        return next;
      });
      void refreshRecommendations();
      if (subTab === "letters") {
        setLettersReloadNonce((n) => n + 1);
      }
    },
    [refreshRecommendations, subTab],
  );

  const supportsCoverLetter = useCallback(
    (oppType?: string) =>
      ["job", "internship"].includes((oppType || "").toLowerCase()),
    [],
  );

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

      {subTab === "browse" && (
        <OpportunityBrowseTab
          types={types}
          providers={providers}
          bookmarkedIds={bookmarkedIds}
          generatedLetterOppIds={generatedLetterOppIds}
          onToggleBookmark={toggleBookmark}
          onOpenCoverLetter={openCoverLetter}
          supportsCoverLetter={supportsCoverLetter}
          onTotalCountChange={setTotalCount}
        />
      )}

      {subTab === "matched" && (
        <MatchedOpportunitiesTab
          authenticated={authenticated}
          loading={recommendationsLoading}
          matches={allMatches}
          onSignIn={() => openAuthModal("login")}
          onToggleBookmark={toggleBookmark}
          onOpenCoverLetter={openCoverLetter}
          supportsCoverLetter={supportsCoverLetter}
        />
      )}

      {subTab === "saved" && (
        <SavedMatchesTab
          authenticated={authenticated}
          allMatches={allMatches}
          types={types}
          providers={providers}
          onSignIn={() => openAuthModal("login")}
          onToggleBookmark={toggleBookmark}
          onOpenCoverLetter={openCoverLetter}
          supportsCoverLetter={supportsCoverLetter}
        />
      )}

      {subTab === "letters" && (
        <CoverLetterHistoryGrid
          authenticated={authenticated}
          letters={coverLetters}
          loading={lettersLoading}
          error={lettersError}
          emptyMessage='No cover letters generated yet. Click "Cover Letter" on any Job or Internship to generate one.'
          onSignIn={() => openAuthModal("login")}
          onRetry={() => setLettersReloadNonce((n) => n + 1)}
          onSelectLetter={(match) =>
            openCoverLetter(
              match.opportunity.id,
              match.opportunity.title,
              match.cover_letter,
            )
          }
        />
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
