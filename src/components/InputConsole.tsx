import React, { useRef, useState } from "react";
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  FileUp,
  KeyRound,
  Link2,
  Loader2,
  Sparkles,
  Trash2,
  Wand2,
  Zap,
} from "lucide-react";
import {
  EXPERIENCE_LEVELS,
  GENERATION_STAGES,
  OUTREACH_TONES,
} from "../constants";
import type { ApplicationRequest } from "../types";

interface InputConsoleProps {
  form: ApplicationRequest;
  onChange: (updated: ApplicationRequest) => void;
  onSubmit: () => void;
  onDemoFill: () => void;
  onOpenVault: () => void;
  isLoading: boolean;
  stageIndex: number;
  error: string | null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function InputConsole({
  form,
  onChange,
  onSubmit,
  onDemoFill,
  onOpenVault,
  isLoading,
  stageIndex,
  error,
}: InputConsoleProps) {
  const ctaRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [magneticOffset, setMagneticOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const handleMagneticMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (
      isLoading ||
      (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      return;
    }
    const rect = ctaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.08;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
    setMagneticOffset({ x: dx, y: dy });
  };

  const resetMagnetic = () => setMagneticOffset({ x: 0, y: 0 });

  const processPdfFile = (file: File | undefined | null) => {
    if (!file) return;
    setPdfError(null);

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setPdfError("Please upload a valid .pdf resume file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setPdfError("PDF exceeds the 10 MB limit. Please compress or trim it.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      const base64Data = commaIdx !== -1 ? result.slice(commaIdx + 1) : result;
      if (!base64Data) {
        setPdfError("Unable to read PDF contents.");
        return;
      }
      onChange({
        ...form,
        pdfResume: {
          fileName: file.name,
          fileSize: file.size,
          base64Data,
          mimeType: "application/pdf",
        },
      });
    };
    reader.onerror = () => {
      setPdfError("Failed to read PDF file.");
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processPdfFile(file);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const stageProgress = ((stageIndex + 1) / GENERATION_STAGES.length) * 100;

  return (
    <aside className="rounded-2xl glass-panel p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-white">
            Forensic Input Console
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            PDF resume · Live company search · Role brief
          </p>
        </div>
        <button
          type="button"
          onClick={onDemoFill}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/[0.09] hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Wand2 className="w-3.5 h-3.5 text-amber-400" />
          <span>Demo Fill</span>
        </button>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-4">
        {/* Multimodal Drag-and-Drop PDF Resume Uploader */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-slate-300">
              Native PDF Resume Upload
            </span>
            <span className="text-[11px] font-mono text-blue-300">
              Reads layout &amp; gaps
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => {
              processPdfFile(e.target.files?.[0]);
              e.target.value = "";
            }}
            className="hidden"
          />

          {form.pdfResume ? (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 shadow-[0_0_24px_rgba(16,185,129,0.14)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-300" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {form.pdfResume.fileName}
                  </p>
                  <p className="text-[11px] font-mono text-emerald-300">
                    {formatBytes(form.pdfResume.fileSize)} · PDF Inline Ready
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...form, pdfResume: null })}
                aria-label="Remove uploaded PDF"
                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 border border-white/10 text-slate-300 hover:text-rose-300 transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`group rounded-xl border border-dashed p-4 text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                isDragging
                  ? "bg-blue-500/15 border-blue-400 shadow-[0_0_30px_rgba(59,130,246,0.28)]"
                  : "bg-black/30 border-white/20 hover:border-blue-400/55 hover:bg-blue-500/[0.06]"
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center mx-auto mb-2 group-hover:scale-105 transition-transform">
                <FileUp className="w-4 h-4 text-blue-300" />
              </div>
              <p className="text-xs font-medium text-slate-200">
                Drop your <span className="text-blue-300 font-semibold">.pdf</span>{" "}
                resume here or click to browse
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Gemini inspects layout, dates, GPA, projects &amp; gaps (max 10 MB)
              </p>
            </div>
          )}

          {pdfError && (
            <p className="text-xs text-rose-400 mt-1.5">{pdfError}</p>
          )}
        </div>

        {/* Target Company, Role Title, Job URL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="company-name"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Target Company
            </label>
            <input
              id="company-name"
              type="text"
              value={form.companyName}
              onChange={(e) =>
                onChange({ ...form, companyName: e.target.value })
              }
              placeholder="e.g. Stripe, Linear, Vercel"
              className="w-full px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="job-title"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Role Title
            </label>
            <input
              id="job-title"
              type="text"
              required
              value={form.jobTitle}
              onChange={(e) =>
                onChange({ ...form, jobTitle: e.target.value })
              }
              placeholder="e.g. Senior Product Engineer"
              className="w-full px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="job-url"
            className="block text-xs font-medium text-slate-300 mb-1.5"
          >
            Job Posting URL{" "}
            <span className="text-slate-500 font-normal">(optional)</span>
          </label>
          <div className="relative">
            <Link2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="job-url"
              type="url"
              value={form.jobUrl}
              onChange={(e) => onChange({ ...form, jobUrl: e.target.value })}
              placeholder="https://company.com/careers/role"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-black/35 border border-white/15 text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="job-description"
              className="text-xs font-medium text-slate-300"
            >
              Full Job Description
            </label>
            <span className="text-[11px] font-mono text-slate-500">
              {form.jobDescription.length} chars
            </span>
          </div>
          <textarea
            id="job-description"
            required
            rows={4}
            value={form.jobDescription}
            onChange={(e) =>
              onChange({ ...form, jobDescription: e.target.value })
            }
            placeholder="Paste responsibilities, requirements, and tech stack..."
            className="w-full px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/20 transition-all resize-y leading-relaxed"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="candidate-background"
              className="text-xs font-medium text-slate-300"
            >
              {form.pdfResume
                ? "Extra Context / Links (optional with PDF)"
                : "Text-Paste Resume Fallback"}
            </label>
            <span className="text-[11px] font-mono text-slate-500">
              {form.candidateBackground.length} chars
            </span>
          </div>
          <textarea
            id="candidate-background"
            required={!form.pdfResume}
            rows={4}
            value={form.candidateBackground}
            onChange={(e) =>
              onChange({ ...form, candidateBackground: e.target.value })
            }
            placeholder={
              form.pdfResume
                ? "Add GitHub links, portfolio URLs, or target highlights not on your PDF..."
                : "Or paste your resume bullets, projects, GPA, and tech stack here..."
            }
            className="w-full px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/20 transition-all resize-y leading-relaxed"
          />
        </div>

        {/* Model Depth Selector */}
        <div>
          <span className="block text-xs font-medium text-slate-300 mb-1.5">
            Model Reasoning Depth
          </span>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10">
            <button
              type="button"
              onClick={() => onChange({ ...form, analysisMode: "fast" })}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap truncate transition-all duration-200 spring-transition cursor-pointer ${
                form.analysisMode === "fast"
                  ? "bg-blue-500/25 text-white border border-blue-400/40 shadow-[0_0_18px_rgba(59,130,246,0.2)]"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Fast Mode</span>
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...form, analysisMode: "deep" })}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap truncate transition-all duration-200 spring-transition cursor-pointer ${
                form.analysisMode === "deep"
                  ? "bg-emerald-500/20 text-emerald-100 border border-emerald-400/45 shadow-[0_0_20px_rgba(16,185,129,0.22)]"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <Brain className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Deep Forensic (+Thinking)</span>
            </button>
          </div>
        </div>

        {/* Experience Level */}
        <div>
          <span className="block text-xs font-medium text-slate-300 mb-1.5">
            Experience Level
          </span>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10">
            {EXPERIENCE_LEVELS.map((level) => {
              const active = form.experienceLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onChange({ ...form, experienceLevel: level })}
                  className={`px-2 py-2 rounded-lg text-xs font-medium whitespace-nowrap truncate transition-all duration-200 spring-transition cursor-pointer ${
                    active
                      ? "bg-blue-500/25 text-white border border-blue-400/40"
                      : "text-slate-400 hover:text-slate-200 border border-transparent"
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>

        {/* Outreach Tone */}
        <div>
          <span className="block text-xs font-medium text-slate-300 mb-1.5">
            Outreach Tone
          </span>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10">
            {OUTREACH_TONES.map((tone) => {
              const active = form.outreachTone === tone;
              return (
                <button
                  key={tone}
                  type="button"
                  onClick={() => onChange({ ...form, outreachTone: tone })}
                  className={`px-2 py-2 rounded-lg text-xs font-medium whitespace-nowrap truncate transition-all duration-200 spring-transition cursor-pointer ${
                    active
                      ? "bg-emerald-500/20 text-emerald-100 border border-emerald-400/40"
                      : "text-slate-400 hover:text-slate-200 border border-transparent"
                  }`}
                >
                  {tone}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-200 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{error}</p>
            </div>
            {(error.toLowerCase().includes("key") ||
              error.toLowerCase().includes("permission") ||
              error.toLowerCase().includes("403")) && (
              <button
                type="button"
                onClick={onOpenVault}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200 underline underline-offset-2 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Open API Key Vault</span>
              </button>
            )}
          </div>
        )}

        <div className="pt-1">
          <button
            ref={ctaRef}
            type="submit"
            disabled={isLoading}
            onMouseMove={handleMagneticMove}
            onMouseLeave={resetMagnetic}
            style={{
              transform: `translate3d(${magneticOffset.x}px, ${magneticOffset.y}px, 0)`,
              transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className="relative w-full overflow-hidden rounded-xl px-5 py-3.5 bg-gradient-to-r from-blue-500 via-blue-600 to-emerald-500 text-white text-sm font-semibold shadow-[0_12px_36px_-8px_rgba(59,130,246,0.55)] hover:shadow-[0_16px_44px_-6px_rgba(16,185,129,0.5)] hover:brightness-110 disabled:opacity-80 disabled:cursor-wait transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <span className="relative z-10 flex items-center justify-center gap-2 whitespace-nowrap">
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span className="truncate">
                    {GENERATION_STAGES[stageIndex]}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Run Forensic Career Analysis</span>
                </>
              )}
            </span>
          </button>

          {isLoading && (
            <div className="mt-3 space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-400 via-emerald-400 to-amber-400 transition-all duration-500 spring-transition"
                  style={{ width: `${stageProgress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>
                  Stage {stageIndex + 1} of {GENERATION_STAGES.length}
                </span>
                <span>
                  {form.analysisMode === "deep"
                    ? "Deep Thinking + Search"
                    : "Fast Flash + Search"}
                </span>
              </div>
            </div>
          )}
        </div>
      </form>
    </aside>
  );
}
