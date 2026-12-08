export type AppView = "landing" | "dashboard";

export type DashboardTab =
  | "profile"
  | "careers"
  | "skills"
  | "courses"
  | "jobs"
  | "resume"
  | "interview"
  | "government";

export type Language = "en" | "hi";

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

export interface AcademicRecord {
  id: number;
  degree: string;
  institution: string;
  graduation_year: number;
  cgpa: string | number;
}

export interface AcademicRecordPayload {
  degree: string;
  institution: string;
  graduation_year: number;
  cgpa: number;
}

export interface InterviewFeedbackEntry {
  answer: string;
  feedback: string;
}

export type StructuredEntry = string | Record<string, unknown>;

export interface StudentProfile {
  id: number;
  first_name?: string;
  last_name?: string;
  full_name: string;
  bio: string;
  target_role: string;
  current_skills: string[];
  skill_gaps: string[];
  resume_improvements: string[];
  interview_questions: string[];
  interview_feedbacks: Record<string, InterviewFeedbackEntry>;
  projects: StructuredEntry[];
  experience: StructuredEntry[];
  readiness_score: number;
  employability_score: number | null;
  academics: AcademicRecord[];
}

export interface StudentProfilePatch {
  full_name?: string;
  bio?: string;
  target_role?: string;
  current_skills?: string[];
  skill_gaps?: string[];
}

export interface AuthMeResponse {
  authenticated: boolean;
  user_id: number | null;
  username: string | null;
  email: string | null;
  profile: StudentProfile | null;
}

export interface AuthSuccessResponse {
  message: string;
  user_id: number;
  username: string;
  email?: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email?: string;
  password: string;
}

export interface RecommendedCourseFromUpload {
  skill?: string;
  title?: string;
  course_title?: string;
  provider?: string;
  url?: string;
}

export interface UploadResumeResponse {
  profile_id: number;
  full_name: string;
  target_role: string;
  readiness_score: number;
  extracted_skills: string[];
  current_skills?: string[];
  skill_gaps: string[];
  recommended_courses: Array<RecommendedCourseFromUpload | string>;
  resume_improvements: string[];
  interview_questions: string[];
  bio: string;
  projects: StructuredEntry[];
  experience: StructuredEntry[];
  academic_records: Array<Omit<AcademicRecord, "id"> & { id?: number }>;
  academics?: AcademicRecord[];
}

export interface ResumeAnalysis {
  id: number;
  user: number;
  resume_file: string | null;
  target_role: string;
  current_skills: string[];
  skill_gaps: string[];
  resume_improvements: string[];
  interview_questions: string[];
  interview_feedbacks: Record<string, InterviewFeedbackEntry>;
  projects: StructuredEntry[];
  experience: StructuredEntry[];
  readiness_score: number;
  created_at: string;
}

export interface Opportunity {
  id: number;
  title: string;
  provider: string;
  opportunity_type: string;
  is_free: boolean;
  stipend_or_cost: string;
  mode: string;
  location: string;
  deadline: string | null;
  url: string;
  description: string;
  eligibility: string;
  required_skills: string[];
  has_cover_letter: boolean;
  created_at?: string;
}

export interface ProfileMatch {
  id: number;
  relevance_score: number;
  matching_skills: string[];
  reasoning: string;
  is_bookmarked: boolean;
  opportunity: Opportunity;
  cover_letter: string;
  created_at: string;
}

export interface RecommendationsResponse {
  schemes: ProfileMatch[];
  opportunities: ProfileMatch[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface OpportunityListParams {
  page?: number;
  search?: string;
  type?: string;
  provider?: string;
  is_free?: string;
  ordering?: string;
}

export interface CareerPathItem {
  id?: number;
  title: string;
  description?: string;
  match_score?: number;
  match_percentage?: number;
  match?: number;
  matching_skills?: string[];
  missing_skills?: string[];
  required_skills?: string[];
}

export interface CourseRecommendationItem {
  id?: number;
  skill_name: string;
  course_title: string;
  url: string;
  provider: string;
}

export interface InterviewEvaluatePayload {
  question: string;
  answer: string;
  analysis_id?: number;
}
