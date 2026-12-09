import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { AnalysisDetailModal } from "@/components/AnalysisDetailModal";
import { CoverLetterHistoryGrid } from "@/components/CoverLetterHistoryGrid";
import { CoverLetterModal } from "@/components/CoverLetterModal";
import { ResumePdfPreview } from "@/components/ResumePdfPreview";
import { StructuredEntriesCard } from "@/components/StructuredEntriesCard";
import { useApp } from "@/contexts/AppContext";
import { api, isAbortError } from "@/lib/api";
import {
  formatDate,
  parsePaginated,
  resolveMediaUrl,
} from "@/lib/utils";
import type { ProfileMatch, ResumeAnalysis } from "@/types/api";

type ResumeSubTab = "current" | "history" | "letters";

interface ResumeViewProps {
  onFindCourses: (skill: string) => void;
  onGoInterview: () => void;
}

export function ResumeView({ onFindCourses, onGoInterview }: ResumeViewProps) {
  const {
    authenticated,
    profile,
    localPdfData,
    localPdfName,
    uploadingResume,
    uploadResumeFile,
    openAuthModal,
  } = useApp();

  const [subTab, setSubTab] = useState<ResumeSubTab>("current");
  const [history, setHistory] = useState<ResumeAnalysis[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyReloadNonce, setHistoryReloadNonce] = useState(0);
  const [selectedAnalysis, setSelectedAnalysis] = useState<ResumeAnalysis | null>(
    null,
  );

  const [coverLetters, setCoverLetters] = useState<ProfileMatch[]>([]);
  const [lettersLoading, setLettersLoading] = useState(false);
  const [lettersError, setLettersError] = useState<string | null>(null);
  const [lettersReloadNonce, setLettersReloadNonce] = useState(0);
  const [clModalMatch, setClModalMatch] = useState<ProfileMatch | null>(null);

  useEffect(() => {
    if (subTab !== "history") return;
    if (!authenticated) {
      setHistory([]);
      setHistoryError(null);
      setHistoryLoading(false);
      return;
    }

    const controller = new AbortController();
    setHistoryLoading(true);
    setHistoryError(null);

    api
      .getResumeHistory(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setHistory(parsePaginated(res).items);
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setHistoryError(
          err instanceof Error ? err.message : "Failed to load resume history.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHistoryLoading(false);
        }
      });

    return () => controller.abort();
  }, [authenticated, historyReloadNonce, subTab]);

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

  const score = profile?.readiness_score ?? 0;
  const improvements = profile?.resume_improvements ?? [];
  const projects = profile?.projects ?? [];
  const experience = profile?.experience ?? [];
  const questions = profile?.interview_questions ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "current", label: "Current Analysis & Preview" },
            { id: "history", label: "Analysis History" },
            { id: "letters", label: "Cover Letter History" },
          ] as Array<{ id: ResumeSubTab; label: string }>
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

      {/* 1. Current Analysis */}
      {subTab === "current" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl p-6 border border-indigo-100 shadow-xs flex flex-col items-center justify-center text-center">
              <div className="relative w-28 h-28 mb-3">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#e0e7ff"
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="10"
                    strokeDasharray={`${((profile ? score : 0) / 100) * 251} 251`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-bold text-indigo-700 font-display">
                    {profile ? score : "--"}
                  </span>
                </div>
              </div>
              <div className="font-semibold text-[#0d1b3e]">Resume Score</div>
              <p className="text-xs text-slate-400 mt-1">
                {profile
                  ? `${improvements.length} optimization tips generated`
                  : "Upload a PDF to score your resume"}
              </p>
            </div>

            <div className="lg:col-span-2 bg-[#0d1b3e] rounded-2xl p-6 text-white">
              <div className="font-semibold mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                Resume Presentation Optimizations
              </div>
              {improvements.length > 0 ? (
                <ul className="space-y-2.5">
                  {improvements.map((tip, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded-xl bg-white/10 text-sm text-slate-200 leading-relaxed"
                    >
                      {tip}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-300 leading-relaxed">
                  Upload a PDF resume to generate specific formatting, keyword, and quantified impact improvements tailored to your target role.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ResumePdfPreview
              pdfData={localPdfData}
              fileName={localPdfName}
              uploading={uploadingResume}
              onSelectFile={(file) => void uploadResumeFile(file)}
            />

            <div className="space-y-5">
              <StructuredEntriesCard
                title="Extracted Projects"
                entries={projects}
                emptyMessage="No projects extracted yet."
                showCount
              />
              <StructuredEntriesCard
                title="Extracted Experience"
                entries={experience}
                emptyMessage="No work experience extracted yet."
                showCount
              />

              {questions.length > 0 && (
                <div className="bg-indigo-50 rounded-2xl border border-indigo-100 p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-[#0d1b3e]">
                      {questions.length} Mock Interview Questions Ready
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Practice answering questions generated from your resume.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onGoInterview}
                    className="px-3.5 py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    Practice
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Analysis History */}
      {subTab === "history" && (
        <div>
          {!authenticated ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">
                Sign in to view your resume analysis history.
              </p>
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : historyLoading ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              Loading analysis history...
            </div>
          ) : historyError ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700 flex items-center justify-between gap-4">
              <span>{historyError}</span>
              <button
                type="button"
                onClick={() => setHistoryReloadNonce((n) => n + 1)}
                className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          ) : history.length === 0 ? (
            <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
              <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              No history found yet. Upload a resume to record your analysis timeline.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {history.map((item) => {
                const mediaHref = resolveMediaUrl(item.resume_file);
                const scoreColor =
                  item.readiness_score >= 70
                    ? "text-emerald-600"
                    : item.readiness_score >= 40
                      ? "text-amber-600"
                      : "text-rose-600";

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                          {item.target_role || "General"}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formatDate(item.created_at)}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between mb-3">
                        <span className={`text-3xl font-bold font-display ${scoreColor}`}>
                          {item.readiness_score}%
                        </span>
                        <span className="text-xs font-mono uppercase text-slate-400">
                          Readiness
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(item.current_skills ?? []).slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs"
                          >
                            {skill}
                          </span>
                        ))}
                        {(item.current_skills?.length ?? 0) > 4 && (
                          <span className="text-xs font-medium text-indigo-500 px-1">
                            +{item.current_skills.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setSelectedAnalysis(item)}
                        className="flex-1 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        View Full Analysis →
                      </button>
                      {mediaHref && (
                        <a
                          href={mediaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-indigo-600"
                          title="Open uploaded PDF"
                        >
                          <ExternalLink className="w-4 h-4" />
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

      {/* 3. Cover Letter History */}
      {subTab === "letters" && (
        <CoverLetterHistoryGrid
          authenticated={authenticated}
          letters={coverLetters}
          loading={lettersLoading}
          error={lettersError}
          signInPrompt="Sign in to view your generated cover letters."
          emptyMessage="No cover letters generated yet."
          onSignIn={() => openAuthModal("login")}
          onRetry={() => setLettersReloadNonce((n) => n + 1)}
          onSelectLetter={(match) => setClModalMatch(match)}
        />
      )}

      <AnalysisDetailModal
        analysis={selectedAnalysis}
        onClose={() => setSelectedAnalysis(null)}
        onFindCourses={onFindCourses}
      />

      <CoverLetterModal
        open={Boolean(clModalMatch)}
        opportunityId={clModalMatch?.opportunity.id ?? null}
        opportunityTitle={clModalMatch?.opportunity.title}
        initialText={clModalMatch?.cover_letter}
        onClose={() => setClModalMatch(null)}
      />
    </div>
  );
}
