import { ExternalLink, FileText, X } from "lucide-react";
import {
  formatDate,
  formatFeedbackParts,
  formatStructuredEntry,
  resolveMediaUrl,
} from "@/lib/utils";
import type { ResumeAnalysis } from "@/types/api";

interface AnalysisDetailModalProps {
  analysis: ResumeAnalysis | null;
  onClose: () => void;
  onFindCourses: (skill: string) => void;
}

export function AnalysisDetailModal({
  analysis,
  onClose,
  onFindCourses,
}: AnalysisDetailModalProps) {
  if (!analysis) return null;

  const pdfHref = resolveMediaUrl(analysis.resume_file);
  const scoreColor =
    analysis.readiness_score >= 70
      ? "text-emerald-600"
      : analysis.readiness_score >= 40
        ? "text-amber-600"
        : "text-rose-600";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="analysis-modal-title"
      className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-indigo-100 shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
          <div>
            <h3
              id="analysis-modal-title"
              className="text-xl font-bold text-[#0d1b3e] font-display"
            >
              Detailed Analysis Report
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Analyzed on {formatDate(analysis.created_at, true)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close analysis modal"
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <span className="text-xs font-mono text-indigo-600 uppercase tracking-wider">
                Target Role
              </span>
              <h4 className="text-2xl font-bold text-[#0d1b3e] font-display mt-0.5">
                {analysis.target_role || "General Role"}
              </h4>
            </div>
            <div className="text-right">
              <div className={`text-4xl font-bold font-display ${scoreColor}`}>
                {analysis.readiness_score}%
              </div>
              <div className="text-xs font-mono text-slate-400 uppercase">
                Readiness Score
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h5 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-2.5">
                Detected Skills ({analysis.current_skills?.length ?? 0})
              </h5>
              <div className="flex flex-wrap gap-2">
                {(analysis.current_skills ?? []).length > 0 ? (
                  analysis.current_skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">None detected</span>
                )}
              </div>
            </div>

            <div>
              <h5 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-2.5">
                Skill Gaps ({analysis.skill_gaps?.length ?? 0})
              </h5>
              <div className="flex flex-wrap gap-2">
                {(analysis.skill_gaps ?? []).length > 0 ? (
                  analysis.skill_gaps.map((gap) => (
                    <button
                      key={gap}
                      type="button"
                      onClick={() => {
                        onFindCourses(gap);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium transition-colors cursor-pointer"
                      title={`Find courses for ${gap}`}
                    >
                      {gap} →
                    </button>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No gaps identified</span>
                )}
              </div>
            </div>
          </div>

          {(analysis.resume_improvements ?? []).length > 0 && (
            <div>
              <h5 className="text-sm font-semibold text-[#0d1b3e] mb-3">
                Resume Optimization Suggestions
              </h5>
              <ul className="space-y-2">
                {analysis.resume_improvements.map((tip, idx) => (
                  <li
                    key={idx}
                    className="p-3.5 rounded-xl bg-indigo-50/70 border-l-4 border-indigo-500 text-sm text-[#0d1b3e]"
                  >
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {((analysis.projects ?? []).length > 0 ||
            (analysis.experience ?? []).length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(analysis.projects ?? []).length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-[#0d1b3e] mb-2.5">
                    Extracted Projects
                  </h5>
                  <div className="space-y-2.5">
                    {analysis.projects.map((proj, idx) => {
                      const item = formatStructuredEntry(proj);
                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-[#f5f7ff] border border-indigo-100"
                        >
                          <div className="font-medium text-sm text-[#0d1b3e]">
                            {item.title}
                          </div>
                          {item.subtitle && (
                            <div className="text-xs text-indigo-600 mt-0.5">
                              {item.subtitle}
                            </div>
                          )}
                          {item.details && (
                            <p className="text-xs text-slate-600 mt-1">
                              {item.details}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(analysis.experience ?? []).length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-[#0d1b3e] mb-2.5">
                    Extracted Experience
                  </h5>
                  <div className="space-y-2.5">
                    {analysis.experience.map((exp, idx) => {
                      const item = formatStructuredEntry(exp);
                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-[#f5f7ff] border border-indigo-100"
                        >
                          <div className="font-medium text-sm text-[#0d1b3e]">
                            {item.title}
                          </div>
                          {item.subtitle && (
                            <div className="text-xs text-indigo-600 mt-0.5">
                              {item.subtitle}
                            </div>
                          )}
                          {item.details && (
                            <p className="text-xs text-slate-600 mt-1">
                              {item.details}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {(analysis.interview_questions ?? []).length > 0 && (
            <div>
              <h5 className="text-sm font-semibold text-[#0d1b3e] mb-3">
                Interview Questions & Saved Feedback
              </h5>
              <div className="space-y-3">
                {analysis.interview_questions.map((question, idx) => {
                  const saved = analysis.interview_feedbacks?.[question];
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-indigo-100 bg-white"
                    >
                      <div className="text-xs font-mono text-indigo-500 uppercase mb-1">
                        Question {idx + 1}
                      </div>
                      <p className="text-sm font-medium text-[#0d1b3e]">
                        {question}
                      </p>
                      {saved && (
                        <div className="mt-3 p-3 rounded-lg bg-emerald-50 border border-emerald-100 text-xs text-emerald-900 space-y-2">
                          <div>
                            <span className="font-semibold">Your Answer: </span>
                            {saved.answer}
                          </div>
                          <div className="space-y-1">
                            {formatFeedbackParts(saved.feedback).map((para, pIdx) => (
                              <p key={pIdx}>
                                {para.segments.map((seg, sIdx) =>
                                  seg.bold ? (
                                    <strong key={sIdx}>{seg.text}</strong>
                                  ) : (
                                    <span key={sIdx}>{seg.text}</span>
                                  ),
                                )}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {pdfHref && (
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 uppercase">
                <FileText className="w-4 h-4 text-indigo-500" />
                Original Resume Document
              </div>
              <a
                href={pdfHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                Open PDF
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
