import { ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import { useApp } from "@/contexts/AppContext";

interface SkillGapsViewProps {
  onLearnSkill: (skill: string) => void;
}

export function SkillGapsView({ onLearnSkill }: SkillGapsViewProps) {
  const { profile, openAuthModal, authenticated } = useApp();

  const currentSkills = profile?.current_skills ?? [];
  const skillGaps = profile?.skill_gaps ?? [];
  const readiness = profile?.readiness_score ?? 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl p-5 bg-emerald-50 border border-emerald-100 text-center">
          <div className="text-3xl font-bold text-emerald-600 font-display">
            {currentSkills.length}
          </div>
          <div className="text-sm text-slate-600 mt-1">Skills Verified</div>
        </div>
        <div className="rounded-2xl p-5 bg-rose-50 border border-rose-100 text-center">
          <div className="text-3xl font-bold text-rose-600 font-display">
            {skillGaps.length}
          </div>
          <div className="text-sm text-slate-600 mt-1">Gaps Identified</div>
        </div>
        <div className="rounded-2xl p-5 bg-indigo-50 border border-indigo-100 text-center">
          <div className="text-3xl font-bold text-indigo-600 font-display">
            {profile ? `${readiness}%` : "--"}
          </div>
          <div className="text-sm text-slate-600 mt-1">Readiness Score</div>
        </div>
      </div>

      {!profile ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-8 text-center space-y-3">
          <p className="text-sm text-slate-600">
            Upload your resume PDF to detect missing skills for your target role.
          </p>
          {!authenticated && (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold cursor-pointer"
            >
              Sign in to view saved profile
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Missing Skills */}
          <div className="bg-white rounded-2xl border border-indigo-100 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <h3 className="font-semibold text-[#0d1b3e]">
                  Missing Skills for {profile.target_role || "Target Role"}
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {skillGaps.length} gaps
              </span>
            </div>

            {skillGaps.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No skill gaps detected for your current profile.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {skillGaps.map((gap) => (
                  <div
                    key={gap}
                    className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-medium">
                        Missing
                      </span>
                      <span className="font-medium text-[#0d1b3e]">{gap}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLearnSkill(gap)}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      Learn now
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Proficient Skills */}
          <div className="bg-white rounded-2xl border border-indigo-100 shadow-xs p-5">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <h3 className="font-semibold text-[#0d1b3e]">Current Skills</h3>
            </div>
            {currentSkills.length === 0 ? (
              <p className="text-sm text-slate-400">No skills recorded yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {currentSkills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-100"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
