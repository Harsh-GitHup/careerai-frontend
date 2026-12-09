import { Bookmark, ExternalLink, FileText, Loader2, Sparkles } from "lucide-react";
import { formatOpportunityMeta, safeExternalUrl } from "@/lib/utils";
import type { ProfileMatch } from "@/types/api";

interface MatchedOpportunitiesTabProps {
  authenticated: boolean;
  loading: boolean;
  matches: ProfileMatch[];
  onSignIn: () => void;
  onToggleBookmark: (oppId: number) => Promise<boolean | null>;
  onOpenCoverLetter: (oppId: number, title: string, existingText?: string) => void;
  supportsCoverLetter: (oppType?: string) => boolean;
}

/**
 * AI-Matched opportunities tab extracted from OpportunitiesView.
 */
export function MatchedOpportunitiesTab({
  authenticated,
  loading,
  matches,
  onSignIn,
  onToggleBookmark,
  onOpenCoverLetter,
  supportsCoverLetter,
}: MatchedOpportunitiesTabProps) {
  if (!authenticated) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-100 p-8 text-center space-y-3">
        <Sparkles className="w-8 h-8 text-indigo-500 mx-auto" />
        <p className="text-sm text-slate-600">
          Sign in and upload your resume to view AI-scored opportunity matches.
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

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-100 p-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
        Loading AI recommendations...
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
        No AI recommendations generated yet. Upload your resume to compute matches.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {matches.map((match) => {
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
              <h4 className="font-semibold text-[#0d1b3e] mb-1">{opp.title}</h4>
              <p className="text-xs font-medium text-indigo-600 mb-2">
                {formatOpportunityMeta(opp.provider, opp.mode)}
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
                onClick={() => void onToggleBookmark(opp.id)}
                aria-label={
                  match.is_bookmarked ? "Remove bookmark" : "Bookmark opportunity"
                }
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
                    onOpenCoverLetter(opp.id, opp.title, match.cover_letter)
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
  );
}
