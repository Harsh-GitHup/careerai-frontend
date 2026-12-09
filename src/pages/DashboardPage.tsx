import { useState } from "react";
import {
  Briefcase,
  Compass,
  FileText,
  GraduationCap,
  Landmark,
  Mic,
  TrendingUp,
  User,
  type LucideIcon,
} from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { CareerPathsView } from "@/views/CareerPathsView";
import { CoursesView } from "@/views/CoursesView";
import { GovernmentView } from "@/views/GovernmentView";
import { InterviewView } from "@/views/InterviewView";
import { OpportunitiesView } from "@/views/OpportunitiesView";
import { ProfileView } from "@/views/ProfileView";
import { ResumeView } from "@/views/ResumeView";
import { SkillGapsView } from "@/views/SkillGapsView";
import type { DashboardTab } from "@/types/api";

interface DashboardPageProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
}

const TAB_CONFIG: Array<{ id: DashboardTab; Icon: LucideIcon }> = [
  { id: "profile", Icon: User },
  { id: "careers", Icon: Compass },
  { id: "skills", Icon: TrendingUp },
  { id: "courses", Icon: GraduationCap },
  { id: "jobs", Icon: Briefcase },
  { id: "resume", Icon: FileText },
  { id: "interview", Icon: Mic },
  { id: "government", Icon: Landmark },
];

export function DashboardPage({ activeTab, onTabChange }: DashboardPageProps) {
  const { user, profile, t } = useApp();
  const [courseSkillFilter, setCourseSkillFilter] = useState("");

  const handleLearnSkill = (skill: string) => {
    setCourseSkillFilter(skill);
    onTabChange("courses");
  };

  const readiness = profile?.readiness_score ?? 0;
  const displayName = profile?.full_name || user?.username || "Student";
  const subtitleTarget = profile?.target_role || "Career Readiness Workspace";
  const currentTabConfig = TAB_CONFIG.find((item) => item.id === activeTab);
  const ActiveIcon = currentTabConfig?.Icon ?? User;

  return (
    <div className="min-h-screen bg-[#f5f7ff] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-white border-r border-indigo-100 pt-20 pb-6 fixed h-full z-20">
        <div className="px-4 mb-3">
          <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider px-3">
            Navigation
          </div>
        </div>

        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
          {TAB_CONFIG.map(({ id, Icon }) => {
            const label = t.tabs[id];
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#0d1b3e] text-white shadow-xs"
                    : "text-slate-600 hover:bg-indigo-50 hover:text-[#0d1b3e]"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 pt-4 border-t border-slate-100 mx-2">
          <div className="bg-indigo-600 rounded-xl p-4 text-white">
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-100 mb-1">
              {t.readinessScore}
            </div>
            <div className="text-3xl font-bold font-display">
              {profile ? readiness : "--"}
              {profile && (
                <span className="text-sm font-normal text-indigo-200">/100</span>
              )}
            </div>
            <div className="mt-2 h-1.5 bg-indigo-500 rounded-full overflow-hidden">
              <div
                className="h-full bg-white/85 rounded-full transition-all"
                style={{ width: `${profile ? Math.min(100, readiness) : 0}%` }}
              />
            </div>
            <p className="text-[11px] text-indigo-100 mt-2 leading-snug">
              {profile
                ? `${profile.skill_gaps?.length ?? 0} skill gaps identified`
                : t.closeGapsHint}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Tabs */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-indigo-100 z-40 flex overflow-x-auto pb-[env(safe-area-inset-bottom)]"
      >
        {TAB_CONFIG.map(({ id, Icon }) => {
          const shortLabel = t.shortTabs[id];
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`flex flex-col items-center justify-center gap-1 px-2.5 py-2 min-w-[68px] shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? "text-indigo-700 font-semibold bg-indigo-50/70"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] leading-none whitespace-nowrap">
                {shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className="flex-1 lg:ml-60 pt-20 pb-28 lg:pb-10 min-w-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white border border-indigo-100 shadow-xs text-indigo-600 shrink-0">
              <ActiveIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-[#0d1b3e] font-display leading-tight">
                {t.tabs[activeTab]}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5 truncate">
                {displayName} · {subtitleTarget}
              </p>
            </div>
          </div>

          {activeTab === "profile" && <ProfileView />}
          {activeTab === "careers" && <CareerPathsView />}
          {activeTab === "skills" && (
            <SkillGapsView onLearnSkill={handleLearnSkill} />
          )}
          {activeTab === "courses" && (
            <CoursesView initialSkillFilter={courseSkillFilter} />
          )}
          {activeTab === "jobs" && <OpportunitiesView />}
          {activeTab === "resume" && (
            <ResumeView
              onFindCourses={handleLearnSkill}
              onGoInterview={() => onTabChange("interview")}
            />
          )}
          {activeTab === "interview" && <InterviewView />}
          {activeTab === "government" && <GovernmentView />}
        </div>
      </main>
    </div>
  );
}
