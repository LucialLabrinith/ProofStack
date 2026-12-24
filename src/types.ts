export type ExperienceLevel = "Student / Fresher" | "1–3 Yrs" | "Senior / Lead";

export type OutreachTone =
  | "Bold & Direct"
  | "Warm & Consultative"
  | "Technical & Concise";

export type AnalysisMode = "fast" | "deep";

export interface PdfResumePayload {
  fileName: string;
  fileSize: number;
  base64Data: string;
  mimeType: "application/pdf";
}

export interface ApplicationRequest {
  jobTitle: string;
  companyName: string;
  jobUrl: string;
  jobDescription: string;
  candidateBackground: string;
  pdfResume: PdfResumePayload | null;
  experienceLevel: ExperienceLevel;
  outreachTone: OutreachTone;
  analysisMode: AnalysisMode;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface CompanyIntel {
  companySummary: string;
  recentLaunchesAndNews: string[];
  engineeringStackAndBlogSignals: string[];
  hiringPrioritiesAndInterviewPatterns: string[];
  sources: GroundingSource[];
}

export interface DimensionAudit {
  score: number;
  justification: string;
}

export interface ResumeSurgeryItem {
  sectionLabel: string;
  originalLine: string;
  whyRecruitersSkip: string;
  rewrittenXyzLine: string;
}

export interface SkillGroup {
  category: string;
  skills: string[];
}

export interface DeepProofProject {
  title: string;
  timeEstimate: string;
  companyAnchor: string;
  problemStatement: string;
  exactArchitecture: string;
  techStack: string[];
  stepByStepBuildPlan: string[];
  demoVideoScript: string;
  coldPitch: string;
}

export interface OutreachSequence {
  hiringManagerColdEmail: {
    subject: string;
    body: string;
  };
  teamLeadLinkedInDm: string;
  peerReferralRequest: string;
  followUpDay4: string;
  followUpDay9: string;
}

export interface WarRoomQuestion {
  question: string;
  focusArea: string;
  hiddenRedFlag: string;
  sampleWinningAnswer: string;
  smartQuestionsToAsk: string[];
}

export interface ApplicationPack {
  modelUsed: string;
  companyIntel: CompanyIntel;
  atsScore: number;
  scoreVerdict: string;
  dimensions: {
    hardTechMatch: DimensionAudit;
    quantifiedImpact: DimensionAudit;
    domainRelevance: DimensionAudit;
    resumeClarity: DimensionAudit;
    differentiationEdge: DimensionAudit;
  };
  missingCriticalKeywords: string[];
  professionalSummary: string;
  skillsMatrix: SkillGroup[];
  resumeSurgery: ResumeSurgeryItem[];
  proofProjects: DeepProofProject[];
  outreachSequence: OutreachSequence;
  interviewWarRoom: WarRoomQuestion[];
}

export type MentorVoice = "Kore" | "Puck" | "Charon" | "Fenrir" | "Zephyr";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  sources?: GroundingSource[];
  modelUsed?: string;
  usedSearch?: boolean;
}

