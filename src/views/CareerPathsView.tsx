import { useEffect, useState } from "react";
import { CheckCircle2, Compass, Loader2, RefreshCw } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { api, isAbortError } from "@/lib/api";
import type { CareerPathItem } from "@/types/api";

function normalizeCareerPaths(
  raw: CareerPathItem[] | { results?: CareerPathItem[]; career_paths?: CareerPathItem[] },
): CareerPathItem[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.results)) return raw.results;
  if (Array.isArray(raw.career_paths)) return raw.career_paths;
  return [];
}

function getMatchScore(item: CareerPathItem): number {
  const score = item.match_score ?? item.match_percentage ?? item.match ?? 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function CareerPathsView() {
  const { profile, updateTargetRole } = useApp();
  const [paths, setPaths] = useState<CareerPathItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingTitle, setUpdatingTitle] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const guestSkills =
      profile?.current_skills && profile.current_skills.length > 0
        ? profile.current_skills
        : undefined;

    api
      .getCareerPaths(controller.signal, guestSkills)
      .then((data) => {
        if (controller.signal.aborted) return;
        setPaths(normalizeCareerPaths(data));
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setError(
          err instanceof Error ? err.message : "Failed to load career paths.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [profile?.current_skills, refreshNonce]);

  const reloadPaths = () => setRefreshNonce((n) => n + 1);

  const handleSetTarget = async (title: string) => {
    setUpdatingTitle(title);
    await updateTargetRole(title);
    setUpdatingTitle(null);
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#0d1b3e] rounded-2xl p-5 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-white/10 text-emerald-400">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <div className="font-semibold">AI Career Matching Engine</div>
            <p className="text-sm text-slate-300">
              Roles scored against your extracted skills. Set any role as your target path.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={reloadPaths}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          Evaluating career paths...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={reloadPaths}
            className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : paths.length === 0 ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
          No career paths are currently configured on the server.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paths.map((role) => {
            const match = getMatchScore(role);
            const isCurrentTarget =
              profile?.target_role?.toLowerCase() === role.title.toLowerCase();
            const hasExtractedSkills = (profile?.current_skills?.length ?? 0) > 0;
            const matching = role.matching_skills ?? [];
            const missing = hasExtractedSkills ? (role.missing_skills ?? []) : [];
            const required =
              role.required_skills && role.required_skills.length > 0
                ? role.required_skills
                : (role.missing_skills ?? []);

            return (
              <div
                key={role.id ?? role.title}
                className={`bg-white rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                  isCurrentTarget
                    ? "border-emerald-400 shadow-md shadow-emerald-100/60"
                    : "border-indigo-100 hover:border-indigo-300 shadow-xs"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="font-semibold text-[#0d1b3e] text-lg font-display">
                      {role.title}
                    </h3>
                    {isCurrentTarget && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Target
                      </span>
                    )}
                  </div>

                  {role.description && (
                    <p className="text-sm text-slate-500 mb-4 leading-relaxed">
                      {role.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          match >= 70
                            ? "bg-emerald-500"
                            : match >= 40
                              ? "bg-indigo-500"
                              : "bg-amber-500"
                        }`}
                        style={{ width: `${match}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold font-mono text-indigo-700">
                      {match}%
                    </span>
                  </div>

                  {matching.length > 0 && (
                    <div className="mb-3">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 mb-1.5">
                        Matching Skills
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {matching.map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {missing.length > 0 && (
                    <div className="mb-3">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-rose-600 mb-1.5">
                        Missing Skills
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {missing.map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {matching.length === 0 && missing.length === 0 && required.length > 0 && (
                    <div className="mb-3">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                        Required Skills
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {required.map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isCurrentTarget || updatingTitle === role.title}
                  onClick={() => void handleSetTarget(role.title)}
                  className={`mt-4 w-full py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                    isCurrentTarget
                      ? "bg-emerald-50 text-emerald-700 cursor-default"
                      : "bg-[#0d1b3e] hover:bg-[#1a2f5e] text-white"
                  }`}
                >
                  {updatingTitle === role.title && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  {isCurrentTarget
                    ? "Selected Target Role"
                    : `Set "${role.title}" as Target →`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
