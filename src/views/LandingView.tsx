import {
  ArrowRight,
  Brain,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  GraduationCap,
  Landmark,
  Mic,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import type { DashboardTab } from "@/types/api";

interface LandingViewProps {
  onEnterDashboard: (tab?: DashboardTab) => void;
}

export function LandingView({ onEnterDashboard }: LandingViewProps) {
  const { authenticated, profile, openAuthModal, t } = useApp();

  const stats = [
    { n: "8 Modules", label: "End-to-End Career Tools" },
    { n: "PDF + AI", label: "Instant Resume Extraction" },
    { n: "Live API", label: "Jobs, Courses & Schemes" },
    { n: "EN / HI", label: "Bilingual Interface" },
  ];

  const features: Array<{
    Icon: LucideIcon;
    accent: string;
    title: string;
    desc: string;
    tab: DashboardTab;
  }> = [
    {
      Icon: Brain,
      accent: "bg-indigo-50 text-indigo-600",
      title: "AI Profile Analysis",
      desc: "Extract skills, academics, projects, and experience from your resume PDF in seconds.",
      tab: "profile",
    },
    {
      Icon: Compass,
      accent: "bg-emerald-50 text-emerald-600",
      title: "Career Path Mapping",
      desc: "Compare your current skills against industry roles ranked by compatibility score.",
      tab: "careers",
    },
    {
      Icon: TrendingUp,
      accent: "bg-amber-50 text-amber-600",
      title: "Skill Gap Detection",
      desc: "Identify missing competencies for your target role and jump directly to relevant courses.",
      tab: "skills",
    },
    {
      Icon: GraduationCap,
      accent: "bg-violet-50 text-violet-600",
      title: "Course Recommendations",
      desc: "Explore curated certifications and learning paths filtered to your exact skill gaps.",
      tab: "courses",
    },
    {
      Icon: Briefcase,
      accent: "bg-sky-50 text-sky-600",
      title: "Job & Internship Match",
      desc: "Search live opportunities, save bookmarks, and generate tailored AI cover letters.",
      tab: "jobs",
    },
    {
      Icon: FileText,
      accent: "bg-indigo-50 text-indigo-600",
      title: "AI Resume & History",
      desc: "Review quantified improvement tips, preview your PDF, and inspect past analyses.",
      tab: "resume",
    },
    {
      Icon: Mic,
      accent: "bg-rose-50 text-rose-600",
      title: "Mock Interviews",
      desc: "Answer role-specific questions via text or voice dictation and receive AI feedback.",
      tab: "interview",
    },
    {
      Icon: Landmark,
      accent: "bg-amber-50 text-amber-600",
      title: "Govt. Schemes & Jobs",
      desc: "Discover government schemes, fellowships, and public-sector opportunities in one place.",
      tab: "government",
    },
  ];

  const hasProfile = authenticated && profile;
  const previewSkillsCount = profile?.current_skills?.length ?? 0;
  const previewGapsCount = profile?.skill_gaps?.length ?? 0;
  const totalSkills = previewSkillsCount + previewGapsCount;
  const completeness =
    totalSkills > 0
      ? Math.round((previewSkillsCount / totalSkills) * 100)
      : hasProfile
        ? 0
        : 65;

  return (
    <div className="min-h-screen bg-[#f5f7ff]">
      {/* Hero */}
      <div className="relative overflow-hidden pt-28 pb-24">
        <div className="absolute inset-0 hidden lg:flex">
          <div className="w-1/2 bg-[#0d1b3e]" />
          <div className="w-1/2 bg-[#f5f7ff]" />
        </div>
        <div className="absolute inset-0 lg:hidden bg-[#0d1b3e]" />

        <div className="relative max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left dark panel */}
          <div className="text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-400/30 bg-indigo-500/10 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-mono text-indigo-300 uppercase tracking-widest">
                {t.heroBadge}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6 font-display">
              {t.heroTitleLine1}
              <br />
              <em className="text-emerald-400 not-italic">{t.heroTitleHighlight}</em>
              <br />
              {t.heroTitleLine2}
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed mb-8 max-w-md">
              {t.heroSubtitle}
            </p>

            <div className="flex flex-wrap gap-3.5">
              <button
                type="button"
                onClick={() => onEnterDashboard("profile")}
                className="px-6 py-3 rounded-xl bg-emerald-500 text-white font-semibold hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-900/30 flex items-center gap-2 cursor-pointer"
              >
                {t.analyzeMyProfile}
              </button>
              {authenticated ? (
                <button
                  type="button"
                  onClick={() => onEnterDashboard("jobs")}
                  className="px-6 py-3 rounded-xl border border-white/25 text-white/90 font-medium hover:border-white/50 hover:text-white transition-all cursor-pointer"
                >
                  {t.exploreOpportunities}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="px-6 py-3 rounded-xl border border-white/25 text-white/90 font-medium hover:border-white/50 hover:text-white transition-all cursor-pointer"
                >
                  {t.signInRegister}
                </button>
              )}
            </div>
          </div>

          {/* Right light panel */}
          <div className="bg-white rounded-2xl shadow-2xl shadow-indigo-900/10 p-6 border border-indigo-100">
            <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-indigo-50 border-2 border-emerald-400 flex items-center justify-center text-indigo-700 font-bold font-display text-lg">
                  {(hasProfile ? profile.full_name : "CareerAI").slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold text-[#0d1b3e]">
                    {hasProfile ? profile.full_name || "Your Profile" : "Career Readiness Preview"}
                  </div>
                  <div className="text-xs text-slate-500">
                    {hasProfile
                      ? profile.target_role || "Target role not set"
                      : "Sample workspace snapshot · Sign in or upload a PDF"}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-mono font-medium">
                {hasProfile ? "Live Profile" : "Preview"}
              </span>
            </div>

            <div className="space-y-3">
              {[
                {
                  label: "Target Role",
                  value: hasProfile ? profile.target_role || "Not Set" : "ML Engineer",
                  score: hasProfile ? profile.readiness_score : 86,
                  color: "bg-emerald-500",
                },
                {
                  label: "Readiness Score",
                  value: hasProfile ? `${profile.readiness_score} / 100` : "74 / 100",
                  score: hasProfile ? profile.readiness_score : 74,
                  color: "bg-indigo-500",
                },
                {
                  label: "Skill Coverage",
                  value: hasProfile ? `${completeness}%` : "65%",
                  score: completeness,
                  color: "bg-amber-500",
                },
              ].map((item) => (
                <div key={item.label} className="bg-slate-50 rounded-xl p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">
                      {item.label}
                    </span>
                    <span className="text-sm font-semibold text-[#0d1b3e]">
                      {item.value}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full transition-all`}
                      style={{ width: `${Math.min(100, Math.max(0, item.score))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 p-3.5 bg-indigo-50 rounded-xl border border-indigo-100 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <p className="text-xs text-indigo-800 leading-relaxed">
                {hasProfile
                  ? `You have ${previewSkillsCount} verified skills and ${previewGapsCount} identified skill gaps. Open your dashboard to explore matched roles and courses.`
                  : "Upload your resume PDF in the dashboard to extract skills, discover skill gaps, practice mock interviews, and generate cover letters."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-6 -mt-8 mb-16 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="bg-white rounded-xl p-5 shadow-xs border border-indigo-100 text-center"
            >
              <div className="text-2xl sm:text-3xl font-bold text-[#0d1b3e] font-display">
                {s.n}
              </div>
              <div className="text-xs sm:text-sm text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Features grid */}
      <div id="features" className="max-w-7xl mx-auto px-6 pb-24">
        <div id="modules" className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0d1b3e] mb-3 font-display">
            Everything you need to land your dream role
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto text-sm sm:text-base">
            Eight integrated career intelligence modules connected directly to live recommendations, resume analytics, and mock interview coaching.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => {
            const Icon = f.Icon;
            return (
              <button
                key={f.title}
                type="button"
                onClick={() => onEnterDashboard(f.tab)}
                className="text-left bg-white rounded-2xl p-5 border border-indigo-100 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-100/60 transition-all cursor-pointer group flex flex-col"
              >
                <div
                  className={`w-10 h-10 rounded-xl ${f.accent} flex items-center justify-center mb-4`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-[#0d1b3e] mb-2 group-hover:text-indigo-700 transition-colors">
                  {f.title}
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed flex-1">
                  {f.desc}
                </p>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 opacity-80 group-hover:opacity-100">
                  Open module <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>

        <div className="text-center mt-12 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onEnterDashboard("profile")}
            className="px-8 py-4 rounded-xl bg-[#0d1b3e] text-white font-semibold text-base hover:bg-[#1a2f5e] transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            {authenticated ? "Go to My Dashboard" : "Start Your Career Journey"}
          </button>
        </div>
      </div>

      <footer className="border-t border-indigo-100 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-[#0d1b3e] text-white font-display font-bold flex items-center justify-center text-xs">
              C
            </div>
            <span className="font-semibold text-[#0d1b3e]">CareerAI</span>
            <span className="text-slate-300">·</span>
            <span>AI Career Intelligence Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#features" className="hover:text-[#0d1b3e] transition-colors">
              Features
            </a>
            <button
              type="button"
              onClick={() => onEnterDashboard("jobs")}
              className="hover:text-[#0d1b3e] transition-colors cursor-pointer"
            >
              Opportunities
            </button>
            <button
              type="button"
              onClick={() => onEnterDashboard("government")}
              className="hover:text-[#0d1b3e] transition-colors cursor-pointer"
            >
              Govt. Schemes
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
