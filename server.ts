import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_TTS_VOICES = new Set([
  "Kore",
  "Puck",
  "Charon",
  "Fenrir",
  "Zephyr",
]);

const sharedAi = process.env.GEMINI_API_KEY?.trim()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY.trim(),
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

// Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
const sharedAudioAi = process.env.GEMINI_API_KEY?.trim()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY.trim(),
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

function getAiClient(userProvidedKey?: string): GoogleGenAI | null {
  if (userProvidedKey) {
    return new GoogleGenAI({
      apiKey: userProvidedKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return sharedAi;
}

function getAudioAiClient(userProvidedKey?: string): GoogleGenAI | null {
  if (userProvidedKey) {
    return new GoogleGenAI({
      apiKey: userProvidedKey,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return sharedAudioAi;
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^[#>*\-\d.]+\s+/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 1200);
}

interface GroundingSource {
  title: string;
  url: string;
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenceMatches = Array.from(
    trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)
  );
  const candidate =
    fenceMatches.length > 0
      ? fenceMatches.reduce((best, m) =>
          m[1].length > best.length ? m[1] : best
        , "").trim()
      : trimmed;

  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(
        candidate.slice(firstBrace, lastBrace + 1)
      ) as Record<string, unknown>;
    }
    throw new Error("Could not parse structured JSON from model output.");
  }
}

function extractUrlCitations(interaction: unknown): GroundingSource[] {
  const sourcesByUrl = new Map<string, GroundingSource>();
  const steps =
    (interaction as { steps?: Array<Record<string, unknown>> })?.steps ?? [];

  for (const step of steps) {
    if (step.type === "model_output") {
      const content =
        (step.content as Array<Record<string, unknown>> | undefined) ?? [];
      for (const block of content) {
        if (block.type === "text") {
          const annotations =
            (block.annotations as Array<Record<string, unknown>> | undefined) ??
            [];
          for (const ann of annotations) {
            if (
              ann.type === "url_citation" &&
              typeof ann.url === "string" &&
              ann.url.startsWith("http")
            ) {
              if (!sourcesByUrl.has(ann.url)) {
                let fallbackTitle = ann.url;
                try {
                  fallbackTitle = new URL(ann.url).hostname.replace(
                    /^www\./,
                    ""
                  );
                } catch {
                  // keep raw url
                }
                sourcesByUrl.set(ann.url, {
                  url: ann.url,
                  title:
                    typeof ann.title === "string" && ann.title.trim()
                      ? ann.title.trim()
                      : fallbackTitle,
                });
              }
            }
          }
        }
      }
    } else if (step.type === "google_search_result") {
      const results =
        (step.result as Array<Record<string, unknown>> | undefined) ?? [];
      for (const item of results) {
        if (typeof item.url === "string" && item.url.startsWith("http")) {
          if (!sourcesByUrl.has(item.url)) {
            sourcesByUrl.set(item.url, {
              url: item.url,
              title:
                typeof item.title === "string" && item.title.trim()
                  ? item.title.trim()
                  : item.url,
            });
          }
        }
      }
    }
  }

  return Array.from(sourcesByUrl.values()).slice(0, 10);
}

async function runWithModelFallback(
  ai: GoogleGenAI,
  params: {
    analysisMode: "fast" | "deep";
    input: unknown;
    systemInstruction: string;
    tools?: Array<{ type: "google_search" } | { type: "url_context" }>;
  }
) {
  const candidates: Array<{
    model: string;
    thinkingLevel?: "low" | "high";
    useTools: boolean;
  }> =
    params.analysisMode === "deep"
      ? [
          { model: "gemini-4-hydrogen", thinkingLevel: "high", useTools: true },
          { model: "gemini-helium", thinkingLevel: "high", useTools: true },
          { model: "gemini-3.5-flash-lite", useTools: true },
          { model: "gemini-4-hydrogen", thinkingLevel: "high", useTools: false },
          { model: "gemini-3.5-flash-lite", useTools: false },
        ]
      : [
          { model: "gemini-helium", thinkingLevel: "low", useTools: true },
          { model: "gemini-4-hydrogen", thinkingLevel: "low", useTools: true },
          { model: "gemini-3.5-flash-lite", useTools: true },
          { model: "gemini-helium", thinkingLevel: "low", useTools: false },
          { model: "gemini-3.5-flash-lite", useTools: false },
        ];

  let lastError: unknown;
  let skipTools = false;

  for (const candidate of candidates) {
    if (skipTools && candidate.useTools && params.tools?.length) {
      continue;
    }
    try {
      const interaction = await ai.interactions.create({
        model: candidate.model,
        input: params.input as string,
        system_instruction: params.systemInstruction,
        ...(candidate.useTools && params.tools ? { tools: params.tools } : {}),
        ...(candidate.thinkingLevel
          ? { generation_config: { thinking_level: candidate.thinkingLevel } }
          : {}),
        store: false,
      });

      if (interaction.output_text?.trim()) {
        return {
          interaction,
          modelUsed: candidate.model,
          usedSearch: Boolean(candidate.useTools && params.tools?.length),
        };
      }
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : "";
      const isQuota =
        msg.includes("429") || msg.includes("too_many_requests");
      if (isQuota && candidate.useTools && params.tools?.length) {
        skipTools = true;
      }
      const isRecoverable =
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("high demand") ||
        isQuota ||
        msg.includes("404") ||
        msg.includes("not found");
      if (!isRecoverable) {
        throw err;
      }
    }
  }

  if (lastError) throw lastError;
  throw new Error("Gemini returned an empty response.");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasServerKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post("/api/analyze", async (req, res) => {
    try {
      const userProvidedKey = req.header("x-gemini-api-key")?.trim();
      const apiKey = userProvidedKey || process.env.GEMINI_API_KEY?.trim();

      if (!apiKey) {
        res.status(400).json({
          error:
            "No Gemini API key detected. Open the API Key Vault in the top bar to save your free Gemini API key.",
        });
        return;
      }

      const {
        jobTitle,
        companyName,
        jobUrl,
        jobDescription,
        candidateBackground,
        pdfResume,
        experienceLevel,
        outreachTone,
        analysisMode,
      } = req.body ?? {};

      const hasPdf = Boolean(
        pdfResume &&
          typeof pdfResume.base64Data === "string" &&
          pdfResume.base64Data.length > 0
      );
      const hasTextBackground =
        typeof candidateBackground === "string" &&
        candidateBackground.trim().length > 0;

      if (
        typeof jobTitle !== "string" ||
        !jobTitle.trim() ||
        typeof jobDescription !== "string" ||
        !jobDescription.trim() ||
        (!hasPdf && !hasTextBackground)
      ) {
        res.status(400).json({
          error:
            "Please provide Target Role Title, Full Job Description, and either upload a PDF resume or paste your experience.",
        });
        return;
      }

      const ai = getAiClient(userProvidedKey);
      if (!ai) {
        res.status(400).json({
          error:
            "No Gemini API key detected. Open the API Key Vault in the top bar to save your free Gemini API key.",
        });
        return;
      }

      const mode: "fast" | "deep" = analysisMode === "fast" ? "fast" : "deep";
      const targetCompany = companyName?.trim() || "";
      const cleanJobUrl =
        typeof jobUrl === "string" && jobUrl.trim().startsWith("http")
          ? jobUrl.trim()
          : "";

      const searchTools: Array<
        { type: "google_search" } | { type: "url_context" }
      > = [{ type: "google_search" }];
      if (cleanJobUrl) {
        searchTools.push({ type: "url_context" });
      }

      const forensicSystemInstruction = `You are an elite Staff Technical Recruiter, Principal Hiring Manager, and Executive Career Strategist.
First, use Google Search to research ${
        targetCompany || "the target company/role"
      } in real time—finding recent product launches, funding/earnings news, engineering blog posts, actual tech stack, and known interview patterns for "${jobTitle.trim()}".
Then inspect the candidate's attached PDF resume (layout, dates, GPA, projects, subtle gaps) and/or pasted experience, and cross-examine it against the Job Description.

NON-NEGOTIABLE DEPTH & ARRAY REQUIREMENTS:
1. NO shallow summaries or truncated bullets. Write deeply analytical, executive-grade prose.
2. "dimensions": All 5 dimensions MUST each include an integer score (0-100) and a 3-4 sentence analytical justification citing concrete evidence.
3. "resumeSurgery": MUST contain AT LEAST 6 items extracted directly from the candidate's PDF or text, showing Original Line -> Why Recruiters Skip It (2-3 sentences) -> Rewritten High-Impact XYZ Line.
4. "proofProjects": MUST contain EXACTLY 3 complete 48-hour builds. Each build MUST directly reference a real product, feature, or bottleneck discovered from your Google Search of ${
        targetCompany || "the target domain"
      }, with problemStatement, exactArchitecture, techStack, 5 stepByStepBuildPlan items, 60-90s demoVideoScript, and custom coldPitch.
5. "outreachSequence": MUST contain ALL 5 complete, non-generic scripts matching tone "${
        outreachTone || "Bold & Direct"
      }": hiringManagerColdEmail, teamLeadLinkedInDm, peerReferralRequest, followUpDay4, and followUpDay9.
6. "interviewWarRoom": MUST contain EXACTLY 7 tough, company-grounded questions, each with hiddenRedFlag, a full ~150-word sampleWinningAnswer grounded in the candidate's real background, and 2-3 smartQuestionsToAsk.

Output ONLY a single JSON object wrapped in \`\`\`json ... \`\`\` tags matching this exact schema:
\`\`\`json
{
  "companyIntel": {
    "companySummary": "3-4 sentence executive briefing...",
    "recentLaunchesAndNews": ["item 1", "item 2", "item 3"],
    "engineeringStackAndBlogSignals": ["item 1", "item 2", "item 3"],
    "hiringPrioritiesAndInterviewPatterns": ["item 1", "item 2", "item 3"]
  },
  "atsScore": 72,
  "scoreVerdict": "2-3 sentence executive verdict...",
  "dimensions": {
    "hardTechMatch": { "score": 78, "justification": "3-4 sentences..." },
    "quantifiedImpact": { "score": 65, "justification": "3-4 sentences..." },
    "domainRelevance": { "score": 80, "justification": "3-4 sentences..." },
    "resumeClarity": { "score": 74, "justification": "3-4 sentences..." },
    "differentiationEdge": { "score": 60, "justification": "3-4 sentences..." }
  },
  "missingCriticalKeywords": ["keyword 1", "keyword 2", "keyword 3", "keyword 4", "keyword 5", "keyword 6"],
  "professionalSummary": "4-sentence executive summary...",
  "skillsMatrix": [
    { "category": "Core Engineering", "skills": ["Skill 1", "Skill 2"] }
  ],
  "resumeSurgery": [
    {
      "sectionLabel": "Experience · Company",
      "originalLine": "...",
      "whyRecruitersSkip": "...",
      "rewrittenXyzLine": "..."
    }
  ],
  "proofProjects": [
    {
      "title": "...",
      "timeEstimate": "16–20 hrs · 1 Weekend",
      "companyAnchor": "...",
      "problemStatement": "...",
      "exactArchitecture": "...",
      "techStack": ["..."],
      "stepByStepBuildPlan": ["...", "...", "...", "...", "..."],
      "demoVideoScript": "...",
      "coldPitch": "..."
    }
  ],
  "outreachSequence": {
    "hiringManagerColdEmail": { "subject": "...", "body": "..." },
    "teamLeadLinkedInDm": "...",
    "peerReferralRequest": "...",
    "followUpDay4": "...",
    "followUpDay9": "..."
  },
  "interviewWarRoom": [
    {
      "question": "...",
      "focusArea": "...",
      "hiddenRedFlag": "...",
      "sampleWinningAnswer": "~150-word winning answer...",
      "smartQuestionsToAsk": ["...", "..."]
    }
  ]
}
\`\`\``;

      const textContextPrompt = `TARGET ROLE TITLE: ${jobTitle.trim()}
COMPANY NAME: ${targetCompany || "Not specified"}
JOB URL: ${cleanJobUrl || "Not specified"}
EXPERIENCE LEVEL: ${experienceLevel || "Senior / Lead"}
OUTREACH TONE: ${outreachTone || "Bold & Direct"}
ANALYSIS MODE: ${mode === "deep" ? "Deep Forensic Mode" : "Fast Mode"}

FULL JOB DESCRIPTION:
${jobDescription.trim()}

${
  hasTextBackground
    ? `CANDIDATE PASTED RESUME / ADDITIONAL CONTEXT:\n${candidateBackground.trim()}`
    : "CANDIDATE RESUME: Inspect the attached PDF document carefully."
}`;

      const inputPayload = hasPdf
        ? [
            {
              type: "document",
              mime_type: "application/pdf",
              data: pdfResume.base64Data,
            },
            {
              type: "text",
              text: textContextPrompt,
            },
          ]
        : textContextPrompt;

      const result = await runWithModelFallback(ai, {
        analysisMode: mode,
        input: inputPayload,
        systemInstruction: forensicSystemInstruction,
        tools: searchTools,
      });

      const parsed = extractJsonObject(result.interaction.output_text ?? "{}");
      const groundingSources = extractUrlCitations(result.interaction);

      const companyIntelObj =
        (parsed.companyIntel as Record<string, unknown>) ?? {};

      const responsePayload = {
        modelUsed: `${result.modelUsed} · ${
          mode === "deep" ? "Deep Thinking" : "Fast"
        }${result.usedSearch ? " · Search Grounded" : ""}`,
        companyIntel: {
          companySummary:
            typeof companyIntelObj.companySummary === "string"
              ? companyIntelObj.companySummary
              : "",
          recentLaunchesAndNews: Array.isArray(
            companyIntelObj.recentLaunchesAndNews
          )
            ? companyIntelObj.recentLaunchesAndNews
            : [],
          engineeringStackAndBlogSignals: Array.isArray(
            companyIntelObj.engineeringStackAndBlogSignals
          )
            ? companyIntelObj.engineeringStackAndBlogSignals
            : [],
          hiringPrioritiesAndInterviewPatterns: Array.isArray(
            companyIntelObj.hiringPrioritiesAndInterviewPatterns
          )
            ? companyIntelObj.hiringPrioritiesAndInterviewPatterns
            : [],
          sources: groundingSources,
        },
        atsScore: Number(parsed.atsScore) || 70,
        scoreVerdict:
          typeof parsed.scoreVerdict === "string" ? parsed.scoreVerdict : "",
        dimensions: parsed.dimensions,
        missingCriticalKeywords: Array.isArray(parsed.missingCriticalKeywords)
          ? parsed.missingCriticalKeywords
          : [],
        professionalSummary:
          typeof parsed.professionalSummary === "string"
            ? parsed.professionalSummary
            : "",
        skillsMatrix: Array.isArray(parsed.skillsMatrix)
          ? parsed.skillsMatrix
          : [],
        resumeSurgery: Array.isArray(parsed.resumeSurgery)
          ? parsed.resumeSurgery
          : [],
        proofProjects: Array.isArray(parsed.proofProjects)
          ? parsed.proofProjects
          : [],
        outreachSequence: parsed.outreachSequence,
        interviewWarRoom: Array.isArray(parsed.interviewWarRoom)
          ? parsed.interviewWarRoom
          : [],
      };

      res.json(responsePayload);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to generate forensic career pack.";
      const status =
        message.includes("API_KEY_INVALID") || message.includes("400")
          ? 400
          : message.includes("PERMISSION_DENIED") || message.includes("403")
          ? 403
          : message.includes("RESOURCE_EXHAUSTED") || message.includes("429")
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const userProvidedKey = req.header("x-gemini-api-key")?.trim();
      const ai = getAiClient(userProvidedKey);

      if (!ai) {
        res.status(400).json({
          error:
            "No Gemini API key detected. Open the API Key Vault in the top bar to save your free Gemini API key.",
        });
        return;
      }

      const { messages, targetField, context, pdfResume, useSearch } =
        req.body ?? {};

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({
          error: "Please send at least one message to the career mentor.",
        });
        return;
      }

      const sanitizedMessages = messages
        .filter(
          (m): m is { role: "user" | "assistant"; content: string } =>
            Boolean(m) &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string" &&
            m.content.trim().length > 0
        )
        .slice(-12);

      if (sanitizedMessages.length === 0) {
        res.status(400).json({
          error: "Message content cannot be empty.",
        });
        return;
      }

      const latestUserMessage =
        sanitizedMessages[sanitizedMessages.length - 1]?.content ?? "";

      const hasPdf = Boolean(
        pdfResume &&
          typeof pdfResume.base64Data === "string" &&
          pdfResume.base64Data.length > 0
      );

      const safeTargetField =
        typeof targetField === "string" && targetField.trim()
          ? targetField.trim()
          : "";

      const ctxObj =
        context && typeof context === "object"
          ? (context as Record<string, string | undefined>)
          : {};

      const contextLines: string[] = [];
      if (safeTargetField) {
        contextLines.push(`Target Field / Career Goal: ${safeTargetField}`);
      }
      if (ctxObj.experienceLevel?.trim()) {
        contextLines.push(
          `Experience Level: ${ctxObj.experienceLevel.trim()}`
        );
      }
      if (ctxObj.jobTitle?.trim()) {
        contextLines.push(`Target Role Title: ${ctxObj.jobTitle.trim()}`);
      }
      if (ctxObj.companyName?.trim()) {
        contextLines.push(`Target Company: ${ctxObj.companyName.trim()}`);
      }
      if (ctxObj.jobDescription?.trim()) {
        contextLines.push(
          `Job Description Excerpt:\n${ctxObj.jobDescription.trim().slice(0, 1800)}`
        );
      }
      if (ctxObj.candidateBackground?.trim()) {
        contextLines.push(
          `Candidate Pasted Resume / Background:\n${ctxObj.candidateBackground.trim().slice(0, 2600)}`
        );
      }
      if (ctxObj.auditSummary?.trim()) {
        contextLines.push(
          `Latest ProofStack Forensic Audit Summary:\n${ctxObj.auditSummary.trim().slice(0, 1800)}`
        );
      }
      if (hasPdf) {
        contextLines.push(
          `Attached Resume PDF: ${
            typeof pdfResume.fileName === "string"
              ? pdfResume.fileName
              : "resume.pdf"
          } (attached directly to this conversation so you can inspect layout, dates, GPA, projects, and phrasing).`
        );
      }

      const systemInstruction = `You are the ProofStack AI Personal Career Mentor — a warm, sharp, deeply knowledgeable advisor combining the instincts of a Staff Hiring Manager, Resume Coach, and Academic/Career Counselor.

Your role:
- Have a natural, personal 1-on-1 conversation with the user about THEIR specific resume, target career field, courses, certifications, degrees (Bachelor's/Master's/bootcamps), study roadmaps, projects, internships, career switches, and interview readiness.
- Use live Google Search whenever recommending courses, certifications, university programs, salaries, industry trends, tech stacks, or company news so recommendations are real, current, and linkable. Never invent fake URLs or course prices.
- Be honest, specific, and encouraging: point out exact lines or gaps in their resume when provided, suggest concrete before/after rewrites, and give practical step-by-step plans tailored to their experience level.
- Format cleanly with concise paragraphs, bold highlights, and scannable bullet points so replies are easy to read AND sound natural when read aloud by text-to-speech. Keep replies focused (usually 150–380 words unless the user asks for a full syllabus or deep rewrite).

${
  contextLines.length > 0
    ? `USER CAREER CONTEXT:\n${contextLines.join("\n\n")}`
    : "USER CAREER CONTEXT: The user has not attached a resume or target role yet. Help them explore fields, courses, and career plans, and gently invite them to drop a PDF resume or mention their target field for tailored feedback."
}`;

      // Build stateless multi-turn input steps so context & PDF stay accurate across turns
      const conversationTurns = sanitizedMessages.map((msg, idx) => {
        const isFirstUser = idx === 0 && msg.role === "user";
        if (msg.role === "user") {
          const contentBlocks: Array<
            | { type: "text"; text: string }
            | { type: "document"; mime_type: "application/pdf"; data: string }
          > = [];
          if (isFirstUser && hasPdf) {
            contentBlocks.push({
              type: "document",
              mime_type: "application/pdf",
              data: pdfResume.base64Data,
            });
          }
          contentBlocks.push({ type: "text", text: msg.content });
          return {
            type: "user_input" as const,
            content: contentBlocks,
          };
        }
        return {
          type: "model_output" as const,
          content: [{ type: "text" as const, text: msg.content }],
        };
      });

      // Ensure PDF is attached even if the first message in the sliced window was assistant
      if (hasPdf && sanitizedMessages[0]?.role !== "user") {
        conversationTurns.unshift({
          type: "user_input" as const,
          content: [
            {
              type: "document",
              mime_type: "application/pdf",
              data: pdfResume.base64Data,
            },
            {
              type: "text",
              text: "Here is my resume PDF for reference throughout our mentoring session.",
            },
          ],
        });
      }

      const enableSearch = useSearch !== false;
      const tools: Array<{ type: "google_search" } | { type: "url_context" }> =
        [];
      if (enableSearch) {
        tools.push({ type: "google_search" });
        if (/https?:\/\/[^\s)]+/i.test(latestUserMessage)) {
          tools.push({ type: "url_context" });
        }
      }

      const result = await runWithModelFallback(ai, {
        analysisMode: "fast",
        input: conversationTurns,
        systemInstruction,
        tools: tools.length > 0 ? tools : undefined,
      });

      const replyText = result.interaction.output_text?.trim() ?? "";
      const sources = extractUrlCitations(result.interaction);

      res.json({
        reply: replyText,
        sources,
        modelUsed: result.modelUsed,
        usedSearch: result.usedSearch,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to get a response from the career mentor.";
      const status =
        message.includes("API_KEY_INVALID") || message.includes("400")
          ? 400
          : message.includes("PERMISSION_DENIED") || message.includes("403")
          ? 403
          : message.includes("RESOURCE_EXHAUSTED") || message.includes("429")
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/speak", async (req, res) => {
    try {
      const userProvidedKey = req.header("x-gemini-api-key")?.trim();
      const audioAi = getAudioAiClient(userProvidedKey);

      if (!audioAi) {
        res.status(400).json({
          error:
            "No Gemini API key detected. Open the API Key Vault to add your key for voice playback.",
        });
        return;
      }

      const { text, voice } = req.body ?? {};
      if (typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Text is required to synthesize speech." });
        return;
      }

      const spokenText = cleanTextForSpeech(text);
      if (!spokenText) {
        res.status(400).json({ error: "No speakable text found in message." });
        return;
      }

      const selectedVoice =
        typeof voice === "string" && ALLOWED_TTS_VOICES.has(voice)
          ? voice
          : "Kore";

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: spokenText,
            annotations: [
              {
                type: "speech_metadata",
                style:
                  "Warm, articulate, encouraging personal career mentor speaking clearly at a natural conversational pace",
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: "en-US",
              voice: selectedVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({
          error: "Voice synthesis returned no audio data. Please try again.",
        });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
        voice: selectedVoice,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to synthesize voice response.";
      const status =
        message.includes("API_KEY_INVALID") || message.includes("400")
          ? 400
          : message.includes("PERMISSION_DENIED") || message.includes("403")
          ? 403
          : message.includes("RESOURCE_EXHAUSTED") || message.includes("429")
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ProofStack AI running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
