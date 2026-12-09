import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useToast } from "@/contexts/ToastContext";
import { api, ApiError, isAbortError } from "@/lib/api";
import { translations, type TranslationDictionary } from "@/lib/i18n";
import type {
  AcademicRecord,
  Language,
  RecommendationsResponse,
  StudentProfile,
  UploadResumeResponse,
} from "@/types/api";

export interface AuthUser {
  user_id: number;
  username: string;
  email: string | null;
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationDictionary;
  authenticated: boolean;
  authLoading: boolean;
  user: AuthUser | null;
  profile: StudentProfile | null;
  setProfile: (profile: StudentProfile | null) => void;
  recommendations: RecommendationsResponse;
  recommendationsLoading: boolean;
  bookmarkedIds: Set<number>;
  localPdfData: ArrayBuffer | null;
  localPdfName: string | null;
  uploadingResume: boolean;
  authModalOpen: boolean;
  authModalMode: "login" | "register";
  openAuthModal: (mode?: "login" | "register") => void;
  closeAuthModal: () => void;
  refreshAuthMe: (signal?: AbortSignal) => Promise<void>;
  refreshRecommendations: (signal?: AbortSignal) => Promise<void>;
  uploadResumeFile: (file: File) => Promise<UploadResumeResponse | null>;
  toggleBookmark: (oppId: number) => Promise<boolean | null>;
  updateTargetRole: (targetRole: string) => Promise<boolean>;
  logoutUser: () => Promise<void>;
}

const emptyRecommendations: RecommendationsResponse = {
  schemes: [],
  opportunities: [],
};

const AppContext = createContext<AppContextValue | null>(null);

function normalizeAcademics(res: UploadResumeResponse): AcademicRecord[] {
  if (Array.isArray(res.academics) && res.academics.length > 0) {
    return res.academics;
  }
  return (res.academic_records ?? []).map((r, idx) => ({
    id: r.id ?? idx + 1,
    degree: r.degree,
    institution: r.institution,
    graduation_year: r.graduation_year,
    cgpa: r.cgpa,
  }));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("careerai_lang");
    return saved === "hi" ? "hi" : "en";
  });

  const [authenticated, setAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [recommendations, setRecommendations] =
    useState<RecommendationsResponse>(emptyRecommendations);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  const [localPdfData, setLocalPdfData] = useState<ArrayBuffer | null>(null);
  const [localPdfName, setLocalPdfName] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("careerai_lang", lang);
  }, []);

  const openAuthModal = useCallback((mode: "login" | "register" = "login") => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const refreshRecommendations = useCallback(async (signal?: AbortSignal) => {
    setRecommendationsLoading(true);
    try {
      const data = await api.getRecommendations(signal);
      if (signal?.aborted) return;
      setRecommendations({
        schemes: Array.isArray(data.schemes) ? data.schemes : [],
        opportunities: Array.isArray(data.opportunities) ? data.opportunities : [],
      });
    } catch (err) {
      if (signal?.aborted || isAbortError(err)) return;
      if (!(err instanceof ApiError && (err.status === 401 || err.status === 403))) {
        console.error("Failed to fetch recommendations:", err);
      }
    } finally {
      if (!signal?.aborted) {
        setRecommendationsLoading(false);
      }
    }
  }, []);

  const refreshAuthMe = useCallback(
    async (signal?: AbortSignal) => {
      setAuthLoading(true);
      try {
        const me = await api.getAuthMe(signal);
        if (signal?.aborted) return;
        if (me.authenticated && me.user_id && me.username) {
          setAuthenticated(true);
          setUser({
            user_id: me.user_id,
            username: me.username,
            email: me.email,
          });
          setProfile(me.profile ?? null);
          void refreshRecommendations(signal);
        } else {
          setAuthenticated(false);
          setUser(null);
          setProfile(null);
          setRecommendations(emptyRecommendations);
        }
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        console.error("Session hydration failed:", err);
        setAuthenticated(false);
        setUser(null);
        setProfile(null);
        setRecommendations(emptyRecommendations);
      } finally {
        if (!signal?.aborted) {
          setAuthLoading(false);
        }
      }
    },
    [refreshRecommendations],
  );

  useEffect(() => {
    const controller = new AbortController();
    void refreshAuthMe(controller.signal);
    return () => controller.abort();
  }, [refreshAuthMe]);

  const bookmarkedIds = useMemo(() => {
    const ids = new Set<number>();
    for (const match of [...recommendations.schemes, ...recommendations.opportunities]) {
      if (match.is_bookmarked && match.opportunity?.id) {
        ids.add(match.opportunity.id);
      }
    }
    return ids;
  }, [recommendations]);

  const uploadResumeFile = useCallback(
    async (file: File): Promise<UploadResumeResponse | null> => {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        showToast("Please select a valid PDF file.", "error");
        return null;
      }

      setUploadingResume(true);
      try {
        const buffer = await file.arrayBuffer();
        setLocalPdfData(buffer);
        setLocalPdfName(file.name);

        const res = await api.uploadResume(file);
        const skills = res.current_skills ?? res.extracted_skills ?? [];
        const academics = normalizeAcademics(res);

        setProfile((prev) => ({
          id: res.profile_id,
          first_name: prev?.first_name,
          last_name: prev?.last_name,
          full_name: res.full_name || prev?.full_name || user?.username || "Student",
          bio: res.bio ?? "",
          target_role: res.target_role ?? "Junior Analyst",
          current_skills: skills,
          skill_gaps: res.skill_gaps ?? [],
          resume_improvements: res.resume_improvements ?? [],
          interview_questions: res.interview_questions ?? [],
          interview_feedbacks: {},
          projects: res.projects ?? [],
          experience: res.experience ?? [],
          readiness_score: res.readiness_score ?? 50,
          employability_score: prev?.employability_score ?? null,
          academics,
        }));

        showToast("Resume analyzed successfully!", "success");
        if (authenticated) {
          void refreshRecommendations();
          // Re-sync persisted academic IDs when logged in
          void api
            .getAuthMe()
            .then((me) => {
              if (me.authenticated && me.profile) {
                setProfile(me.profile);
              }
            })
            .catch(() => undefined);
        }
        return res;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to analyze uploaded resume.";
        showToast(msg, "error");
        return null;
      } finally {
        setUploadingResume(false);
      }
    },
    [authenticated, refreshRecommendations, showToast, user?.username],
  );

  const toggleBookmark = useCallback(
    async (oppId: number): Promise<boolean | null> => {
      if (!authenticated) {
        showToast("Please sign in to bookmark opportunities.", "info");
        openAuthModal("login");
        return null;
      }
      try {
        const res = await api.toggleBookmark(oppId);
        showToast(
          res.is_bookmarked
            ? "Opportunity saved to Saved Matches."
            : "Opportunity removed from Saved Matches.",
          res.is_bookmarked ? "success" : "info",
        );
        await refreshRecommendations();
        return res.is_bookmarked;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to update bookmark.",
          "error",
        );
        return null;
      }
    },
    [authenticated, openAuthModal, refreshRecommendations, showToast],
  );

  const updateTargetRole = useCallback(
    async (targetRole: string): Promise<boolean> => {
      if (!authenticated || !profile?.id) {
        showToast("Please sign in to save your target role.", "info");
        openAuthModal("login");
        return false;
      }
      const trimmed = targetRole.trim();
      if (!trimmed) {
        showToast("Target role cannot be empty.", "error");
        return false;
      }
      try {
        const updated = await api.updateProfile(profile.id, { target_role: trimmed });
        setProfile(updated);
        showToast(`Target role updated to "${updated.target_role}".`, "success");
        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to update target role.",
          "error",
        );
        return false;
      }
    },
    [authenticated, openAuthModal, profile?.id, showToast],
  );

  const logoutUser = useCallback(async () => {
    try {
      await api.logout();
      setAuthenticated(false);
      setUser(null);
      setProfile(null);
      setRecommendations(emptyRecommendations);
      setLocalPdfData(null);
      setLocalPdfName(null);
      showToast("Successfully logged out.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Logout failed.", "error");
    }
  }, [showToast]);

  const value: AppContextValue = {
    language,
    setLanguage,
    t: translations[language],
    authenticated,
    authLoading,
    user,
    profile,
    setProfile,
    recommendations,
    recommendationsLoading,
    bookmarkedIds,
    localPdfData,
    localPdfName,
    uploadingResume,
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    refreshAuthMe,
    refreshRecommendations,
    uploadResumeFile,
    toggleBookmark,
    updateTargetRole,
    logoutUser,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within AppProvider");
  }
  return ctx;
}
