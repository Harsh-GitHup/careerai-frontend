import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { formatOpportunityCost, safeExternalUrl } from "@/lib/utils";
import type { ProfileMatch } from "@/types/api";

interface SavedMatchesTabProps {
  authenticated: boolean;
  allMatches: ProfileMatch[];
  types: string[];
  providers: string[];
  onSignIn: () => void;
  onToggleBookmark: (oppId: number) => Promise<boolean | null>;
  onOpenCoverLetter: (oppId: number, title: string, existingText?: string) => void;
  supportsCoverLetter: (oppType?: string) => boolean;
}

/**
 * Saved/bookmarked opportunities tab extracted from OpportunitiesView.
 */
export function SavedMatchesTab({
  authenticated,
  allMatches,
  types,
  providers,
  onSignIn,
  onToggleBookmark,
  onOpenCoverLetter,
  supportsCoverLetter,
}: SavedMatchesTabProps) {
  const [savedTypeFilter, setSavedTypeFilter] = useState("");
  const [savedProviderFilter, setSavedProviderFilter] = useState("");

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

  if (!authenticated) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-100 p-8 text-center space-y-3">
        <p className="text-sm text-slate-600">
          Sign in to view and manage your saved opportunities.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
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
                      {formatOpportunityCost(opp.stipend_or_cost, opp.is_free)}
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
                    onClick={() => void onToggleBookmark(opp.id)}
                    className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold cursor-pointer"
                  >
                    Unsave
                  </button>

                  {showCl && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCoverLetter(opp.id, opp.title, match.cover_letter)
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
    </div>
  );
}
