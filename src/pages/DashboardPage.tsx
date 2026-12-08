import { useState } from "react";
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

const TAB_CONFIG: Array<{ id: DashboardTab; icon: string }> = [
  { id: "profile", icon: "👤" },
  { id: "careers", icon: "🎯" },
  { id: "skills", icon: "📈" },
  { id: "courses", icon: "🎓" },
  { id: "jobs", icon: "💼" },
  { id: "resume", icon: "📄" },
  { id: "interview", icon: "🎙️" },
  { id: "government", icon: "🏛️" },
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
          {TAB_CONFIG.map((item) => {
            const label = t.tabs[item.id];
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#0d1b3e] text-white"
                    : "text-slate-600 hover:bg-indigo-50 hover:text-[#0d1b3e]"
                }`}
              >
                <span className="text-base">{item.icon}</span>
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
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-indigo-100 z-40 flex overflow-x-auto">
        {TAB_CONFIG.map((item) => {
          const label = t.tabs[item.id];
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-2 min-w-[70px] transition-colors cursor-pointer ${
                isActive ? "text-indigo-700 font-semibold" : "text-slate-400"
              }`}
            >
              <span className="text-base">{item.icon}</span>
              <span className="text-[10px] truncate w-full text-center">
                {label.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 lg:ml-60 pt-20 pb-24 lg:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-[#0d1b3e] font-display">
              {currentTabConfig?.icon} {t.tabs[activeTab]}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {displayName} · {subtitleTarget}
            </p>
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
