import type {
  AcademicRecord,
  AcademicRecordPayload,
  AuthMeResponse,
  AuthSuccessResponse,
  CareerPathItem,
  CourseRecommendationItem,
  InterviewEvaluatePayload,
  LoginPayload,
  Opportunity,
  OpportunityListParams,
  PaginatedResponse,
  ProfileMatch,
  RecommendationsResponse,
  RegisterPayload,
  ResumeAnalysis,
  StudentProfile,
  StudentProfilePatch,
  UploadResumeResponse,
} from "@/types/api";

const rawBase = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/$/, "");
const API_PREFIX = rawBase ? `${rawBase}/api` : "/api";
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
let cachedCsrfToken: string | null = null;

async function ensureCsrfToken(signal?: AbortSignal): Promise<string> {
  if (cachedCsrfToken) return cachedCsrfToken;
  const response = await fetch(`${API_PREFIX}/auth/csrf/`, {
    method: "GET",
    credentials: "include",
    signal,
  });
  if (!response.ok) {
    throw new ApiError("Failed to initialize CSRF token", response.status);
  }
  const data = (await response.json()) as { csrfToken?: string };
  cachedCsrfToken = typeof data.csrfToken === "string" ? data.csrfToken : "";
  return cachedCsrfToken;
}

export function clearCsrfTokenCache(): void {
  cachedCsrfToken = null;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

function flattenErrorValue(value: unknown): string[] {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return [String(value)];
  }
  if (Array.isArray(value)) {
    return value.flatMap(flattenErrorValue);
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => {
      const nested = flattenErrorValue(v);
      if (nested.length === 0) return [];
      return k === "non_field_errors" ? nested : [`${k}: ${nested.join(", ")}`];
    });
  }
  return [];
}

function extractApiErrorMessage(data: unknown, status: number): string {
  if (Array.isArray(data)) {
    const parts = flattenErrorValue(data);
    if (parts.length > 0) return parts.join("; ");
  }
  if (data && typeof data === "object") {
    const errObj = data as Record<string, unknown>;
    if (typeof errObj.error === "string" && errObj.error.trim()) {
      return errObj.error.trim();
    }
    if (typeof errObj.detail === "string" && errObj.detail.trim()) {
      return errObj.detail.trim();
    }
    const fieldMessages = Object.entries(errObj).flatMap(([key, val]) => {
      const msgs = flattenErrorValue(val);
      if (msgs.length === 0) return [];
      if (key === "non_field_errors" || key === "detail" || key === "error") {
        return msgs;
      }
      return [`${key}: ${msgs.join(", ")}`];
    });
    if (fieldMessages.length > 0) {
      return fieldMessages.join("; ");
    }
  }
  return `Request failed (${status})`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${API_PREFIX}${path.startsWith("/") ? path : `/${path}`}`;
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);

  if (!(init.body instanceof FormData) && init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (MUTATING_METHODS.has(method) && !headers.has("X-CSRFToken")) {
    const token = await ensureCsrfToken(init.signal ?? undefined);
    if (token) {
      headers.set("X-CSRFToken", token);
    }
  }

  const response = await fetch(url, {
    ...init,
    method,
    headers,
    credentials: "include",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  let data: unknown = null;
  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { detail: text } : null;
  }

  if (!response.ok) {
    throw new ApiError(
      extractApiErrorMessage(data, response.status),
      response.status,
      data,
    );
  }

  return data as T;
}

export const api = {
  // Auth & Session
  getAuthMe(signal?: AbortSignal): Promise<AuthMeResponse> {
    return request<AuthMeResponse>("/auth/me/", { signal });
  },

  async login(payload: LoginPayload): Promise<AuthSuccessResponse> {
    const res = await request<AuthSuccessResponse>("/login/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    clearCsrfTokenCache();
    return res;
  },

  async register(payload: RegisterPayload): Promise<AuthSuccessResponse> {
    const res = await request<AuthSuccessResponse>("/register/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    clearCsrfTokenCache();
    return res;
  },

  async socialLogin(token: string): Promise<AuthSuccessResponse> {
    const res = await request<AuthSuccessResponse>("/social-login/", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
    clearCsrfTokenCache();
    return res;
  },

  async logout(): Promise<{ message: string }> {
    const res = await request<{ message: string }>("/logout/", { method: "POST" });
    clearCsrfTokenCache();
    return res;
  },

  // Profile & Academics
  getProfiles(
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<StudentProfile> | StudentProfile[]> {
    return request<PaginatedResponse<StudentProfile> | StudentProfile[]>(
      "/profiles/",
      { signal },
    );
  },

  updateProfile(id: number, patch: StudentProfilePatch): Promise<StudentProfile> {
    return request<StudentProfile>(`/profiles/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  getAcademics(
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<AcademicRecord> | AcademicRecord[]> {
    return request<PaginatedResponse<AcademicRecord> | AcademicRecord[]>(
      "/academics/",
      { signal },
    );
  },

  createAcademic(payload: AcademicRecordPayload): Promise<AcademicRecord> {
    return request<AcademicRecord>("/academics/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateAcademic(
    id: number,
    payload: Partial<AcademicRecordPayload>,
  ): Promise<AcademicRecord> {
    return request<AcademicRecord>(`/academics/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteAcademic(id: number): Promise<void> {
    return request<void>(`/academics/${id}/`, {
      method: "DELETE",
    });
  },

  // Resume Upload & History
  uploadResume(file: File): Promise<UploadResumeResponse> {
    const formData = new FormData();
    formData.append("resume", file);
    return request<UploadResumeResponse>("/upload-resume/", {
      method: "POST",
      body: formData,
    });
  },

  getResumeHistory(
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<ResumeAnalysis> | ResumeAnalysis[]> {
    return request<PaginatedResponse<ResumeAnalysis> | ResumeAnalysis[]>(
      "/resume-history/",
      { signal },
    );
  },

  getCoverLetterHistory(
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<ProfileMatch> | ProfileMatch[]> {
    return request<PaginatedResponse<ProfileMatch> | ProfileMatch[]>(
      "/cover-letter-history/",
      { signal },
    );
  },

  // Opportunities, Recommendations & Bookmarks
  getOpportunities(
    params: OpportunityListParams = {},
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<Opportunity> | Opportunity[]> {
    const qs = new URLSearchParams();
    if (params.page && params.page > 1) qs.set("page", String(params.page));
    if (params.search?.trim()) qs.set("search", params.search.trim());
    if (params.type?.trim()) qs.set("type", params.type.trim());
    if (params.provider?.trim()) qs.set("provider", params.provider.trim());
    if (params.is_free === "true" || params.is_free === "false") {
      qs.set("is_free", params.is_free);
    }
    if (params.ordering?.trim()) qs.set("ordering", params.ordering.trim());
    const query = qs.toString();
    return request<PaginatedResponse<Opportunity> | Opportunity[]>(
      `/opportunities/${query ? `?${query}` : ""}`,
      { signal },
    );
  },

  getOpportunityTypes(signal?: AbortSignal): Promise<string[]> {
    return request<string[]>("/opportunities/types/", { signal });
  },

  getOpportunityProviders(signal?: AbortSignal): Promise<string[]> {
    return request<string[]>("/opportunities/providers/", { signal });
  },

  getRecommendations(signal?: AbortSignal): Promise<RecommendationsResponse> {
    return request<RecommendationsResponse>("/recommendations/", { signal });
  },

  toggleBookmark(oppId: number): Promise<{ is_bookmarked: boolean }> {
    return request<{ is_bookmarked: boolean }>(`/bookmark/${oppId}/`, {
      method: "POST",
    });
  },

  generateCoverLetter(oppId: number): Promise<{ cover_letter: string }> {
    return request<{ cover_letter: string }>(`/cover-letter/${oppId}/`, {
      method: "POST",
    });
  },

  // Career Paths & Courses
  getCareerPaths(
    signal?: AbortSignal,
    skills?: string[],
  ): Promise<CareerPathItem[] | { results?: CareerPathItem[]; career_paths?: CareerPathItem[] }> {
    const query =
      skills && skills.length > 0
        ? `?skills=${encodeURIComponent(skills.join(","))}`
        : "";
    return request<
      CareerPathItem[] | { results?: CareerPathItem[]; career_paths?: CareerPathItem[] }
    >(`/career-paths/${query}`, { signal });
  },

  getCourses(
    params: { skill?: string; search?: string; gaps_only?: boolean; page?: number } = {},
    signal?: AbortSignal,
  ): Promise<
    | PaginatedResponse<CourseRecommendationItem>
    | CourseRecommendationItem[]
    | {
        results?: CourseRecommendationItem[];
        courses?: CourseRecommendationItem[];
        count?: number;
        next?: string | null;
        previous?: string | null;
      }
  > {
    const qs = new URLSearchParams();
    if (params.page && params.page > 1) qs.set("page", String(params.page));
    if (params.search?.trim()) qs.set("search", params.search.trim());
    if (params.skill?.trim()) qs.set("skill", params.skill.trim());
    if (params.gaps_only) qs.set("gaps_only", "true");
    const query = qs.toString();
    return request<
      | PaginatedResponse<CourseRecommendationItem>
      | CourseRecommendationItem[]
      | {
          results?: CourseRecommendationItem[];
          courses?: CourseRecommendationItem[];
          count?: number;
          next?: string | null;
          previous?: string | null;
        }
    >(`/courses/${query ? `?${query}` : ""}`, { signal });
  },

  // Mock Interview & Chatbot
  evaluateInterview(payload: InterviewEvaluatePayload): Promise<{ feedback: string }> {
    return request<{ feedback: string }>("/interview-evaluate/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  sendChatbotMessage(message: string): Promise<{ response: string }> {
    return request<{ response: string }>("/chatbot/", {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  },
};
