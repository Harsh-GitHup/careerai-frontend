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

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${API_PREFIX}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(init.headers);

  if (!(init.body instanceof FormData) && init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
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
    const errObj = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
    const message =
      (typeof errObj.error === "string" && errObj.error) ||
      (typeof errObj.detail === "string" && errObj.detail) ||
      `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

export const api = {
  // Auth & Session
  getAuthMe(): Promise<AuthMeResponse> {
    return request<AuthMeResponse>("/auth/me/");
  },

  login(payload: LoginPayload): Promise<AuthSuccessResponse> {
    return request<AuthSuccessResponse>("/login/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  register(payload: RegisterPayload): Promise<AuthSuccessResponse> {
    return request<AuthSuccessResponse>("/register/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  socialLogin(token: string): Promise<AuthSuccessResponse> {
    return request<AuthSuccessResponse>("/social-login/", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  },

  logout(): Promise<{ message: string }> {
    return request<{ message: string }>("/logout/", { method: "POST" });
  },

  // Profile & Academics
  getProfiles(): Promise<PaginatedResponse<StudentProfile> | StudentProfile[]> {
    return request<PaginatedResponse<StudentProfile> | StudentProfile[]>("/profiles/");
  },

  updateProfile(id: number, patch: StudentProfilePatch): Promise<StudentProfile> {
    return request<StudentProfile>(`/profiles/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  getAcademics(): Promise<PaginatedResponse<AcademicRecord> | AcademicRecord[]> {
    return request<PaginatedResponse<AcademicRecord> | AcademicRecord[]>("/academics/");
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
  uploadResume(file: File, userId?: number | null): Promise<UploadResumeResponse> {
    const formData = new FormData();
    formData.append("resume", file);
    if (userId) {
      formData.append("user_id", String(userId));
    }
    return request<UploadResumeResponse>("/upload-resume/", {
      method: "POST",
      body: formData,
    });
  },

  getResumeHistory(): Promise<PaginatedResponse<ResumeAnalysis> | ResumeAnalysis[]> {
    return request<PaginatedResponse<ResumeAnalysis> | ResumeAnalysis[]>("/resume-history/");
  },

  getCoverLetterHistory(): Promise<PaginatedResponse<ProfileMatch> | ProfileMatch[]> {
    return request<PaginatedResponse<ProfileMatch> | ProfileMatch[]>("/cover-letter-history/");
  },

  // Opportunities, Recommendations & Bookmarks
  getOpportunities(
    params: OpportunityListParams = {},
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
    );
  },

  getOpportunityTypes(): Promise<string[]> {
    return request<string[]>("/opportunities/types/");
  },

  getOpportunityProviders(): Promise<string[]> {
    return request<string[]>("/opportunities/providers/");
  },

  getRecommendations(): Promise<RecommendationsResponse> {
    return request<RecommendationsResponse>("/recommendations/");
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
  getCareerPaths(): Promise<CareerPathItem[] | { results?: CareerPathItem[]; career_paths?: CareerPathItem[] }> {
    return request<
      CareerPathItem[] | { results?: CareerPathItem[]; career_paths?: CareerPathItem[] }
    >("/career-paths/");
  },

  getCourses(params: { skill?: string; gaps_only?: boolean } = {}): Promise<
    CourseRecommendationItem[] | { results?: CourseRecommendationItem[]; courses?: CourseRecommendationItem[] }
  > {
    const qs = new URLSearchParams();
    if (params.skill?.trim()) qs.set("skill", params.skill.trim());
    if (params.gaps_only) qs.set("gaps_only", "true");
    const query = qs.toString();
    return request<
      CourseRecommendationItem[] | { results?: CourseRecommendationItem[]; courses?: CourseRecommendationItem[] }
    >(`/courses/${query ? `?${query}` : ""}`);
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
