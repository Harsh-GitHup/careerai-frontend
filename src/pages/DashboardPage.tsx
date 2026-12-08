import { useApp } from "@/contexts/AppContext";
import type { DashboardTab } from "@/types/api";

interface DashboardPageProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
}

const TABS: DashboardTab[] = [
  "profile",
  "careers",
  "skills",
  "courses",
  "jobs",
  "resume",
  "interview",
  "government",
];

export function DashboardPage({ activeTab, onTabChange }: DashboardPageProps) {
  const { user, profile, t } = useApp();
  const displayName = profile?.full_name || user?.username || "Student";

  return (
    <div className="min-h-screen bg-[#f5f7ff] pt-20 px-4 sm:px-6 pb-10">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="bg-white rounded-2xl border border-indigo-100 p-3 space-y-1 h-fit">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                activeTab === id
                  ? "bg-[#0d1b3e] text-white"
                  : "text-slate-600 hover:bg-indigo-50"
              }`}
            >
              {t.tabs[id]}
            </button>
          ))}
        </aside>
        <section className="lg:col-span-3 bg-white rounded-2xl border border-indigo-100 p-6">
          <h2 className="text-xl font-bold text-[#0d1b3e] font-display">
            {t.tabs[activeTab]}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Workspace shell ready for {displayName}.
          </p>
        </section>
      </div>
    </div>
  );
}
