import { FileText, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { ProfileMatch } from "@/types/api";

interface CoverLetterHistoryGridProps {
  authenticated: boolean;
  letters: ProfileMatch[];
  loading: boolean;
  error: string | null;
  signInPrompt?: string;
  emptyMessage?: string;
  onSignIn: () => void;
  onRetry: () => void;
  onSelectLetter: (match: ProfileMatch) => void;
}

/**
 * Shared grid for generated cover letter history across ResumeView and OpportunitiesView.
 */
export function CoverLetterHistoryGrid({
  authenticated,
  letters,
  loading,
  error,
  signInPrompt = "Sign in to view your generated cover letter history.",
  emptyMessage = "No cover letters generated yet.",
  onSignIn,
  onRetry,
  onSelectLetter,
}: CoverLetterHistoryGridProps) {
  if (!authenticated) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-100 p-8 text-center space-y-3">
        <p className="text-sm text-slate-600">{signInPrompt}</p>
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
        Loading cover letter history...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700 flex items-center justify-between gap-4">
        <span>{error}</span>
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
        >
          Retry
        </button>
      </div>
    );
  }

  if (letters.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
        <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {letters.map((match) => (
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
            onClick={() => onSelectLetter(match)}
            className="w-full py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            Read Full Letter →
          </button>
        </div>
      ))}
    </div>
  );
}
