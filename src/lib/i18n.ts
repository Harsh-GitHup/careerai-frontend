import type { DashboardTab, Language } from "@/types/api";

export interface TranslationDictionary {
  brandTagline: string;
  navFeatures: string;
  navForInstitutions: string;
  navPortal: string;
  getStarted: string;
  openDashboard: string;
  signInRegister: string;
  logout: string;
  uploadResume: string;
  uploadingResume: string;
  heroBadge: string;
  heroTitleLine1: string;
  heroTitleHighlight: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  analyzeMyProfile: string;
  exploreOpportunities: string;
  tabs: Record<DashboardTab, string>;
  shortTabs: Record<DashboardTab, string>;
  readinessScore: string;
  closeGapsHint: string;
  targetCareerPath: string;
  editRole: string;
  save: string;
  cancel: string;
  academicsTitle: string;
  addAcademic: string;
  noAcademics: string;
  uploadPromptTitle: string;
  uploadPromptDesc: string;
  chatbotTitle: string;
  chatbotWelcome: string;
  chatbotPlaceholder: string;
  chatbotLoginPrompt: string;
}

const en: TranslationDictionary = {
  brandTagline: "Accelerate your career",
  navFeatures: "Features",
  navForInstitutions: "Modules",
  navPortal: "Dashboard",
  getStarted: "Get Started →",
  openDashboard: "Open Dashboard →",
  signInRegister: "Login / Register",
  logout: "Logout",
  uploadResume: "Upload Resume",
  uploadingResume: "Analyzing...",
  heroBadge: "AI-Powered · Career Intelligence",
  heroTitleLine1: "Your Career,",
  heroTitleHighlight: "Intelligently",
  heroTitleLine2: "Guided.",
  heroSubtitle:
    "CareerAI analyzes your resume, academics, and skills to build a personalized roadmap — from skill gaps and courses to job offers and government schemes.",
  analyzeMyProfile: "Analyze My Profile →",
  exploreOpportunities: "Browse Opportunities",
  tabs: {
    profile: "My Profile",
    careers: "Career Paths",
    skills: "Skill Gaps",
    courses: "Courses",
    jobs: "Jobs & Internships",
    resume: "AI Resume",
    interview: "Mock Interview",
    government: "Govt. Schemes",
  },
  shortTabs: {
    profile: "Profile",
    careers: "Careers",
    skills: "Gaps",
    courses: "Courses",
    jobs: "Jobs",
    resume: "Resume",
    interview: "Interview",
    government: "Schemes",
  },
  readinessScore: "Readiness Score",
  closeGapsHint: "Upload or update your resume to recalculate readiness",
  targetCareerPath: "Target Career Path",
  editRole: "Edit Role",
  save: "Save",
  cancel: "Cancel",
  academicsTitle: "Academic Records",
  addAcademic: "Add Record",
  noAcademics: "No academic records added yet.",
  uploadPromptTitle: "Upload your resume PDF",
  uploadPromptDesc:
    "Extract skills, projects, academics, tailored mock interview questions, and AI recommendations automatically.",
  chatbotTitle: "CareerAI Assistant",
  chatbotWelcome:
    "Hi! I'm CareerAI. Upload your resume or ask me any career, interview, or skill-gap questions!",
  chatbotPlaceholder: "Ask something about your career...",
  chatbotLoginPrompt: "Sign in to chat with CareerAI using your personalized profile context.",
};

const hi: TranslationDictionary = {
  brandTagline: "अपने करियर को गति दें",
  navFeatures: "विशेषताएँ",
  navForInstitutions: "मॉड्यूल",
  navPortal: "डैशबोर्ड",
  getStarted: "शुरू करें →",
  openDashboard: "डैशबोर्ड खोलें →",
  signInRegister: "लॉगिन / रजिस्टर",
  logout: "लॉगआउट",
  uploadResume: "रिज्यूमे अपलोड करें",
  uploadingResume: "विश्लेषण जारी...",
  heroBadge: "AI-संचालित · करियर इंटेलिजेंस",
  heroTitleLine1: "आपका करियर,",
  heroTitleHighlight: "बुद्धिमत्ता से",
  heroTitleLine2: "निर्देशित।",
  heroSubtitle:
    "CareerAI आपके रिज्यूमे, शैक्षणिक रिकॉर्ड और कौशल का विश्लेषण कर कौशल अंतर, पाठ्यक्रम, नौकरियों और सरकारी योजनाओं का व्यक्तिगत रोडमैप तैयार करता है।",
  analyzeMyProfile: "मेरी प्रोफ़ाइल विश्लेषण करें →",
  exploreOpportunities: "अवसर देखें",
  tabs: {
    profile: "मेरी प्रोफ़ाइल",
    careers: "करियर पथ",
    skills: "कौशल अंतर",
    courses: "पाठ्यक्रम",
    jobs: "नौकरियाँ व इंटर्नशिप",
    resume: "AI रिज्यूमे",
    interview: "मॉक इंटरव्यू",
    government: "सरकारी योजनाएँ",
  },
  shortTabs: {
    profile: "प्रोफ़ाइल",
    careers: "करियर",
    skills: "कौशल",
    courses: "कोर्स",
    jobs: "नौकरियाँ",
    resume: "रिज्यूमे",
    interview: "इंटरव्यू",
    government: "योजनाएँ",
  },
  readinessScore: "तैयारी स्कोर",
  closeGapsHint: "स्कोर अपडेट करने के लिए रिज्यूमे अपलोड करें",
  targetCareerPath: "लक्ष्य करियर पथ",
  editRole: "भूमिका बदलें",
  save: "सहेजें",
  cancel: "रद्द करें",
  academicsTitle: "शैक्षणिक रिकॉर्ड",
  addAcademic: "रिकॉर्ड जोड़ें",
  noAcademics: "अभी तक कोई शैक्षणिक रिकॉर्ड नहीं जोड़ा गया है।",
  uploadPromptTitle: "अपना रिज्यूमे PDF अपलोड करें",
  uploadPromptDesc:
    "कौशल, प्रोजेक्ट, शैक्षणिक विवरण, मॉक इंटरव्यू प्रश्न और AI सुझाव स्वतः प्राप्त करें।",
  chatbotTitle: "CareerAI सहायक",
  chatbotWelcome:
    "नमस्ते! मैं CareerAI हूँ। अपना रिज्यूमे अपलोड करें या करियर, इंटरव्यू व कौशल से जुड़ा कोई भी प्रश्न पूछें!",
  chatbotPlaceholder: "करियर से जुड़ा प्रश्न पूछें...",
  chatbotLoginPrompt: "अपनी प्रोफ़ाइल के अनुसार AI सलाह पाने के लिए कृपया लॉगिन करें।",
};

export const translations: Record<Language, TranslationDictionary> = { en, hi };
