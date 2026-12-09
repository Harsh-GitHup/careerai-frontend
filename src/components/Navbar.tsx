import { useRef, type ChangeEvent } from "react";
import { LogOut, Upload, User } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import type { AppView } from "@/types/api";

interface NavbarProps {
  view: AppView;
  onNav: (view: AppView) => void;
  onAfterUpload?: () => void;
}

export function Navbar({ view, onNav, onAfterUpload }: NavbarProps) {
  const {
    language,
    setLanguage,
    t,
    authenticated,
    user,
    profile,
    uploadingResume,
    uploadResumeFile,
    openAuthModal,
    logoutUser,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const result = await uploadResumeFile(file);
    if (result) {
      onNav("dashboard");
      onAfterUpload?.();
    }
  };

  const displayName = profile?.full_name || user?.username || "Student";

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNav("landing")}
          className="flex items-center gap-2.5 group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-[#0d1b3e] flex items-center justify-center shadow-sm">
            <span className="text-white text-sm font-bold font-display">🎓</span>
          </div>
          <div className="text-left">
            <span className="font-semibold text-[#0d1b3e] text-lg font-display block leading-none">
              CareerAI
            </span>
            <span className="text-[10px] font-mono text-indigo-500 uppercase tracking-widest hidden sm:block">
              {t.brandTagline}
            </span>
          </div>
        </button>

        {view === "landing" && (
          <div className="hidden md:flex items-center gap-8">
            <a
              href="#features"
              className="text-sm text-slate-500 hover:text-[#0d1b3e] transition-colors"
            >
              {t.navFeatures}
            </a>
            <a
              href="#modules"
              className="text-sm text-slate-500 hover:text-[#0d1b3e] transition-colors"
            >
              {t.navForInstitutions}
            </a>
            <button
              type="button"
              onClick={() => onNav("dashboard")}
              className="text-sm text-slate-500 hover:text-[#0d1b3e] transition-colors cursor-pointer"
            >
              {t.navPortal}
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* EN / HI Language Toggle */}
          <div
            role="group"
            aria-label="Language toggle"
            className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0"
          >
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`px-2 sm:px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                language === "en"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage("hi")}
              className={`px-2 sm:px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                language === "hi"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              HI
            </button>
          </div>

          {/* Resume Upload Action */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={handleFileChange}
            aria-label="Upload resume PDF"
          />
          <button
            type="button"
            disabled={uploadingResume}
            onClick={() => fileInputRef.current?.click()}
            aria-label={t.uploadResume}
            className="px-2.5 sm:px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className={`w-4 h-4 ${uploadingResume ? "animate-bounce" : ""}`} />
            <span className="hidden sm:inline">
              {uploadingResume ? t.uploadingResume : t.uploadResume}
            </span>
          </button>

          {view === "landing" && (
            <button
              type="button"
              onClick={() => onNav("dashboard")}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-lg bg-[#0d1b3e] text-white text-xs sm:text-sm font-medium hover:bg-[#1a2f5e] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authenticated ? t.openDashboard : t.getStarted}
            </button>
          )}

          {authenticated ? (
            <div className="flex items-center gap-1.5 sm:gap-2 pl-0.5 shrink-0">
              <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-100">
                <User className="w-3.5 h-3.5 text-indigo-600" />
                <span className="text-xs font-semibold text-[#0d1b3e] max-w-[120px] truncate">
                  {displayName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void logoutUser()}
                title={t.logout}
                aria-label={t.logout}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="px-2.5 sm:px-3 py-2 rounded-lg border border-indigo-200 text-[#0d1b3e] hover:bg-indigo-50 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signInRegister}
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
