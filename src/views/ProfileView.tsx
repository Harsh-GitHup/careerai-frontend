import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  Edit3,
  GraduationCap,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { ResumePdfPreview } from "@/components/ResumePdfPreview";
import { useApp } from "@/contexts/AppContext";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/api";
import { formatStructuredEntry } from "@/lib/utils";
import type { AcademicRecord } from "@/types/api";

export function ProfileView() {
  const {
    authenticated,
    user,
    profile,
    setProfile,
    localPdfData,
    localPdfName,
    uploadingResume,
    uploadResumeFile,
    updateTargetRole,
    openAuthModal,
    t,
  } = useApp();
  const { showToast } = useToast();

  const [editingRole, setEditingRole] = useState(false);
  const [roleDraft, setRoleDraft] = useState(profile?.target_role ?? "");
  const [savingRole, setSavingRole] = useState(false);

  const [academics, setAcademics] = useState<AcademicRecord[]>(
    profile?.academics ?? [],
  );
  const [academicsLoading, setAcademicsLoading] = useState(false);

  const [showAddAcademic, setShowAddAcademic] = useState(false);
  const [editingAcademicId, setEditingAcademicId] = useState<number | null>(null);
  const [degree, setDegree] = useState("");
  const [institution, setInstitution] = useState("");
  const [graduationYear, setGraduationYear] = useState(
    String(new Date().getFullYear()),
  );
  const [cgpa, setCgpa] = useState("");
  const [savingAcademic, setSavingAcademic] = useState(false);

  useEffect(() => {
    setRoleDraft(profile?.target_role ?? "");
    setAcademics(profile?.academics ?? []);
  }, [profile]);

  const handleSaveRole = async (e: FormEvent) => {
    e.preventDefault();
    setSavingRole(true);
    const ok = await updateTargetRole(roleDraft);
    setSavingRole(false);
    if (ok) setEditingRole(false);
  };

  const resetAcademicForm = () => {
    setDegree("");
    setInstitution("");
    setGraduationYear(String(new Date().getFullYear()));
    setCgpa("");
    setEditingAcademicId(null);
    setShowAddAcademic(false);
  };

  const startEditAcademic = (record: AcademicRecord) => {
    setEditingAcademicId(record.id);
    setDegree(record.degree);
    setInstitution(record.institution);
    setGraduationYear(String(record.graduation_year));
    setCgpa(String(record.cgpa));
    setShowAddAcademic(true);
  };

  const reloadProfileAndAcademics = async () => {
    setAcademicsLoading(true);
    try {
      const me = await api.getAuthMe();
      if (me.authenticated && me.profile) {
        setProfile(me.profile);
        setAcademics(me.profile.academics ?? []);
      }
    } catch (err) {
      console.error("Failed to reload academics:", err);
    } finally {
      setAcademicsLoading(false);
    }
  };

  const handleSaveAcademic = async (e: FormEvent) => {
    e.preventDefault();
    if (!authenticated) {
      openAuthModal("login");
      return;
    }
    const yearNum = Number.parseInt(graduationYear, 10);
    const cgpaNum = Number.parseFloat(cgpa);
    if (!degree.trim() || !institution.trim() || Number.isNaN(yearNum) || Number.isNaN(cgpaNum)) {
      showToast("Please complete all academic record fields accurately.", "error");
      return;
    }

    setSavingAcademic(true);
    try {
      const payload = {
        degree: degree.trim(),
        institution: institution.trim(),
        graduation_year: yearNum,
        cgpa: cgpaNum,
      };
      if (editingAcademicId !== null) {
        await api.updateAcademic(editingAcademicId, payload);
        showToast("Academic record updated.", "success");
      } else {
        await api.createAcademic(payload);
        showToast("Academic record added.", "success");
      }
      resetAcademicForm();
      await reloadProfileAndAcademics();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save academic record.",
        "error",
      );
    } finally {
      setSavingAcademic(false);
    }
  };

  const handleDeleteAcademic = async (id: number) => {
    if (!authenticated) return;
    try {
      await api.deleteAcademic(id);
      showToast("Academic record removed.", "info");
      await reloadProfileAndAcademics();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete academic record.",
        "error",
      );
    }
  };

  const skills = profile?.current_skills ?? [];
  const gaps = profile?.skill_gaps ?? [];
  const totalSkills = skills.length + gaps.length;
  const skillCoverage =
    totalSkills > 0 ? Math.round((skills.length / totalSkills) * 100) : 0;
  const readiness = profile?.readiness_score ?? 0;

  return (
    <div className="space-y-6">
      {!authenticated && !profile && (
        <div className="bg-white rounded-2xl p-6 border border-indigo-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-[#0d1b3e] font-display text-lg">
              {t.uploadPromptTitle}
            </h3>
            <p className="text-sm text-slate-500 mt-1">{t.uploadPromptDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => openAuthModal("login")}
            className="px-4 py-2.5 rounded-xl bg-[#0d1b3e] text-white text-sm font-medium hover:bg-[#1a2f5e] transition-colors shrink-0 cursor-pointer"
          >
            {t.signInRegister}
          </button>
        </div>
      )}

      {/* Top Grid: Profile Overview + Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-[#0d1b3e] rounded-2xl p-6 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-[11px] font-mono uppercase tracking-wider mb-3">
                  {t.targetCareerPath}
                </span>
                {!editingRole ? (
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-2xl sm:text-3xl font-bold font-display">
                      {profile?.target_role || "Not Set"}
                    </h3>
                    {authenticated && profile?.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setRoleDraft(profile.target_role ?? "");
                          setEditingRole(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {t.editRole}
                      </button>
                    )}
                  </div>
                ) : (
                  <form
                    onSubmit={handleSaveRole}
                    className="flex flex-wrap items-center gap-2 mt-1"
                  >
                    <input
                      type="text"
                      value={roleDraft}
                      onChange={(e) => setRoleDraft(e.target.value)}
                      placeholder="e.g. Machine Learning Engineer"
                      className="px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="submit"
                      disabled={savingRole}
                      className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {savingRole ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      {t.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingRole(false)}
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      {t.cancel}
                    </button>
                  </form>
                )}
              </div>

              <div className="text-right hidden sm:block">
                <div className="text-xs font-mono text-slate-400 uppercase">
                  Candidate
                </div>
                <div className="text-sm font-semibold text-emerald-300 mt-0.5">
                  {profile?.full_name || user?.username || "Guest"}
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-300 mt-4 leading-relaxed">
              {profile?.bio
                ? profile.bio
                : "Upload your resume PDF to extract your summary, core skills, skill gaps, projects, and academic history."}
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10">
            <div className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
              Verified Skills ({skills.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {skills.length > 0 ? (
                skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-medium"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">
                  No skills extracted yet.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Readiness Score Card */}
        <div className="bg-white rounded-2xl p-6 border border-indigo-100 shadow-xs flex flex-col justify-between">
          <div>
            <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              {t.readinessScore}
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-5xl font-bold text-indigo-600 font-display">
                {profile ? readiness : "--"}
              </span>
              {profile && (
                <span className="text-sm font-mono text-slate-400">/ 100</span>
              )}
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${profile ? Math.min(100, readiness) : 0}%` }}
              />
            </div>
          </div>

          <div className="space-y-3 mt-5 pt-4 border-t border-slate-100">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Skill Coverage</span>
              <span className="font-mono font-semibold text-[#0d1b3e]">
                {profile ? `${skillCoverage}%` : "--"}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Skill Gaps</span>
              <span className="font-mono font-semibold text-rose-600">
                {profile ? gaps.length : "--"}
              </span>
            </div>
            {profile?.employability_score !== null &&
              profile?.employability_score !== undefined && (
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Employability Index</span>
                  <span className="font-mono font-semibold text-emerald-600">
                    {profile.employability_score}%
                  </span>
                </div>
              )}
          </div>
        </div>
      </div>

      {/* Middle Grid: Academic Records CRUD + PDF Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Academic Records */}
        <div className="bg-white rounded-2xl border border-indigo-100 shadow-xs p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-[#0d1b3e]">
                  {t.academicsTitle}
                </h3>
                <p className="text-xs text-slate-400">
                  Manage degrees, institutions, and CGPA
                </p>
              </div>
            </div>
            {authenticated && (
              <button
                type="button"
                onClick={() => {
                  if (showAddAcademic) {
                    resetAcademicForm();
                  } else {
                    setEditingAcademicId(null);
                    setShowAddAcademic(true);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.addAcademic}
              </button>
            )}
          </div>

          {showAddAcademic && authenticated && (
            <form
              onSubmit={handleSaveAcademic}
              className="mb-4 p-4 rounded-xl bg-[#f5f7ff] border border-indigo-100 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="Degree (e.g. B.Tech CSE)"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-indigo-500"
                  required
                />
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Institution"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-indigo-500"
                  required
                />
                <input
                  type="number"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  placeholder="Graduation Year"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-indigo-500"
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  placeholder="CGPA (e.g. 8.40)"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetAcademicForm}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-xs font-medium cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingAcademic}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0d1b3e] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {savingAcademic && <Loader2 className="w-3 h-3 animate-spin" />}
                  {editingAcademicId !== null ? "Update" : t.save}
                </button>
              </div>
            </form>
          )}

          {academicsLoading ? (
            <div className="py-10 flex items-center justify-center text-slate-400 text-sm gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading records...
            </div>
          ) : academics.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
              <p className="text-sm">{t.noAcademics}</p>
              {!authenticated && (
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="mt-3 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  Sign in to add or edit academic records
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {academics.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-xl bg-[#f5f7ff] border border-indigo-100 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#0d1b3e] truncate">
                      {rec.degree}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {rec.institution} · Class of {rec.graduation_year}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-indigo-100 text-xs font-mono font-semibold text-indigo-700">
                      {rec.cgpa} CGPA
                    </span>
                    {authenticated && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditAcademic(rec)}
                          aria-label={`Edit ${rec.degree}`}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-white transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAcademic(rec.id)}
                          aria-label={`Delete ${rec.degree}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Resume PDF Preview */}
        <ResumePdfPreview
          pdfData={localPdfData}
          fileName={localPdfName}
          uploading={uploadingResume}
          onSelectFile={(file) => void uploadResumeFile(file)}
        />
      </div>

      {/* Extracted Projects & Experience */}
      {((profile?.projects?.length ?? 0) > 0 ||
        (profile?.experience?.length ?? 0) > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(profile?.projects?.length ?? 0) > 0 && (
            <div className="bg-white rounded-2xl border border-indigo-100 shadow-xs p-6">
              <h3 className="font-semibold text-[#0d1b3e] mb-3">
                Extracted Projects
              </h3>
              <div className="space-y-3">
                {profile!.projects.map((proj, idx) => {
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

          {(profile?.experience?.length ?? 0) > 0 && (
            <div className="bg-white rounded-2xl border border-indigo-100 shadow-xs p-6">
              <h3 className="font-semibold text-[#0d1b3e] mb-3">
                Work Experience
              </h3>
              <div className="space-y-3">
                {profile!.experience.map((exp, idx) => {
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
    </div>
  );
}
