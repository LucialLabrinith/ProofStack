import type { ApplicationRequest, ExperienceLevel, OutreachTone } from "./types";

/**
 * Optional Gumroad / Polar License Gate Toggle.
 * Set to `true` to require a license key before accessing the studio.
 */
export const REQUIRE_LICENSE = false;

export const LOCAL_STORAGE_API_KEY = "proofstack_gemini_api_key";
export const LOCAL_STORAGE_LICENSE_KEY = "proofstack_license_key";
export const LOCAL_STORAGE_CHECKLIST_KEY = "proofstack_interview_checklist";
export const LOCAL_STORAGE_CHAT_KEY = "proofstack_mentor_chat_history";
export const LOCAL_STORAGE_TARGET_FIELD_KEY = "proofstack_mentor_target_field";
export const LOCAL_STORAGE_VOICE_KEY = "proofstack_mentor_voice";

export const MENTOR_VOICES = [
  { id: "Kore", label: "Kore · Warm & Clear" },
  { id: "Puck", label: "Puck · Upbeat Coach" },
  { id: "Charon", label: "Charon · Calm Strategist" },
  { id: "Zephyr", label: "Zephyr · Crisp Advisor" },
  { id: "Fenrir", label: "Fenrir · Direct Executive" },
] as const;

export const MENTOR_STARTER_PROMPTS = [
  "Review my resume and tell me the top 3 changes I should make right now",
  "Recommend the best courses and certifications for my target field in 2026",
  "Build me a realistic 90-day study and portfolio project roadmap",
  "Should I pursue a Master's degree or focus on projects and certifications?",
];

export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  "Student / Fresher",
  "1–3 Yrs",
  "Senior / Lead",
];

export const OUTREACH_TONES: OutreachTone[] = [
  "Bold & Direct",
  "Warm & Consultative",
  "Technical & Concise",
];

export const GENERATION_STAGES = [
  "Grounding Live Company & Tech Intel via Google Search...",
  "Reading Resume Structure & Extracting Gaps...",
  "Running 5-Dimension Forensic Audit & Resume Surgery...",
  "Architecting 48-Hour Proof-of-Work Blueprints...",
  "Drafting 5-Channel Outreach & 7 War-Room Answers...",
];

export const DEMO_INPUT: ApplicationRequest = {
  jobTitle: "Senior Product Engineer (Checkout & Billing Infrastructure)",
  companyName: "Stripe",
  jobUrl: "https://stripe.com/jobs",
  jobDescription: `We are seeking a Senior Product Engineer to build high-reliability, low-latency merchant experiences across Stripe Checkout, Adaptive Acceptance, and Billing workflows.

What You'll Do:
- Design resilient, accessible React + TypeScript interfaces capable of handling millions of daily payment sessions with zero layout shift and sub-100ms interaction latency.
- Partner with distributed backend teams on idempotent payment APIs, webhook state machines, and real-time revenue recovery dashboards.
- Improve conversion and developer ergonomics across Payment Element, Link one-click checkout, and usage-based billing portals.
- Conduct deep performance profiling, error-boundary instrumentation, and experiment-driven UX iterations.

Requirements:
- 4+ years shipping production full-stack web products with TypeScript, React, Node.js/Ruby/Go, and relational data modeling.
- Deep understanding of state machines, retry/idempotency semantics, web accessibility (WCAG), and Core Web Vitals optimization.
- Track record of translating ambiguous merchant pain points into measurable conversion or revenue lifts.`,
  candidateBackground: `Senior Full-Stack Software Engineer — FlowPay B2B SaaS (2022–Present)
- Built checkout and subscription management UI in React, TypeScript, and Tailwind CSS for 1,400+ SMB merchants.
- Improved dashboard loading speed and fixed bugs in webhook retry logic, cutting failed invoice alerts.
- Created a usage metering billing calculator with Node.js, PostgreSQL, and Redis caching.
- Worked on Stripe Connect onboarding flow and reduced support tickets by helping merchants verify tax IDs faster.

Software Engineer — NovaLedger (2020–2022)
- Developed React component library and form validation hooks for financial reporting workflows.
- Maintained REST APIs in Express and PostgreSQL, wrote unit tests with Jest and Playwright.
- Education: B.S. Computer Science (GPA 3.7/4.0).`,
  pdfResume: null,
  experienceLevel: "Senior / Lead",
  outreachTone: "Bold & Direct",
  analysisMode: "deep",
};
