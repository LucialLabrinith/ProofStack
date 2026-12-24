import {
  AlertTriangle,
  Briefcase,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Hammer,
  Mail,
  MessageSquare,
  Printer,
  Scissors,
  Square,
  Target,
  Video,
  Wand2,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import type { ApplicationPack, ApplicationRequest } from "../types";
import { CopyButton } from "./CopyButton";
import { ScoreGauge } from "./ScoreGauge";
import { TiltCard } from "./TiltCard";

type ActiveTab = "audit" | "proof" | "outreach" | "warroom";

interface CommandCenterProps {
  pack: ApplicationPack | null;
  requestMeta: ApplicationRequest;
  isLoading: boolean;
  checkedQuestions: Record<number, boolean>;
  onToggleQuestion: (index: number) => void;
  onExportMarkdown: () => void;
  onPrintPdf: () => void;
  onLoadDemoAndRun: () => void;
  onCopied: (msg: string) => void;
}

const TABS: { id: ActiveTab; label: string; icon: typeof FileText }[] = [
  { id: "audit", label: "Forensic Audit & Surgery", icon: Scissors },
  { id: "proof", label: "48-Hour Proof-of-Work", icon: Hammer },
  { id: "outreach", label: "5-Step Outreach Sequence", icon: Mail },
  { id: "warroom", label: "Interview War Room (7)", icon: MessageSquare },
];

function countWordsInObject(value: unknown): number {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }
  if (Array.isArray(value)) {
    return value.reduce((sum, item) => sum + countWordsInObject(item), 0);
  }
  if (value && typeof value === "object") {
    return Object.values(value).reduce(
      (sum: number, item) => sum + countWordsInObject(item),
      0
    );
  }
  return 0;
}

function CollapsibleSection({
  title,
  subtitle,
  defaultExpanded = true,
  headerAction,
  children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  defaultExpanded?: boolean;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="rounded-xl glass-surface-subtle overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b border-white/[0.06]">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white">{title}</div>
          {subtitle && (
            <div className="text-xs text-slate-400 mt-0.5">{subtitle}</div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {headerAction}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-[11px] font-medium text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Collapse</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Expand Full Analysis</span>
              </>
            )}
          </button>
        </div>
      </div>
      {expanded && <div className="p-4 sm:p-5">{children}</div>}
    </div>
  );
}

export function CommandCenter({
  pack,
  requestMeta,
  isLoading,
  checkedQuestions,
  onToggleQuestion,
  onExportMarkdown,
  onPrintPdf,
  onLoadDemoAndRun,
  onCopied,
}: CommandCenterProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("audit");
  const [expandAllDimensions, setExpandAllDimensions] = useState(true);
  const [intelExpanded, setIntelExpanded] = useState(true);
  const [expandedQuestions, setExpandedQuestions] = useState<
    Record<number, boolean>
  >({ 0: true, 1: true });

  const stats = useMemo(() => {
    if (!pack) return { words: 0, insights: 0 };
    const words = countWordsInObject(pack);
    const insights =
      5 +
      pack.resumeSurgery.length +
      pack.proofProjects.length +
      5 +
      pack.interviewWarRoom.length +
      pack.companyIntel.recentLaunchesAndNews.length +
      pack.companyIntel.engineeringStackAndBlogSignals.length +
      pack.companyIntel.hiringPrioritiesAndInterviewPatterns.length;
    return { words, insights };
  }, [pack]);

  if (isLoading && !pack) {
    return (
      <section className="space-y-6">
        <div className="rounded-2xl glass-panel p-6 animate-pulse space-y-3">
          <div className="h-4 w-56 bg-white/10 rounded" />
          <div className="h-3.5 w-full bg-white/10 rounded" />
          <div className="h-3.5 w-5/6 bg-white/10 rounded" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 h-60 rounded-2xl glass-panel p-6 animate-pulse">
            <div className="h-4 w-40 bg-white/10 rounded mb-6" />
            <div className="flex items-center gap-6">
              <div className="w-32 h-32 rounded-full bg-white/10 shrink-0" />
              <div className="space-y-2.5 flex-1">
                <div className="h-3.5 w-full bg-white/10 rounded" />
                <div className="h-3.5 w-4/5 bg-white/10 rounded" />
                <div className="h-3.5 w-3/5 bg-white/10 rounded" />
              </div>
            </div>
          </div>
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl glass-panel p-5 animate-pulse"
              >
                <div className="h-3 w-28 bg-white/10 rounded mb-4" />
                <div className="h-6 w-16 bg-white/10 rounded mb-2" />
                <div className="h-2.5 w-full bg-white/10 rounded" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!pack) {
    return (
      <section className="rounded-2xl glass-panel p-8 sm:p-10 flex flex-col justify-between min-h-[600px]">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-400 mb-3">
            <Target className="w-4 h-4" />
            <span>Forensic Career Intelligence Engine</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white max-w-2xl text-balance">
            Upload a PDF resume, ground live company intel, and generate an
            executive-depth application dossier.
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mt-3 leading-relaxed">
            ProofStack inspects your native PDF resume alongside real-time
            Google Search intelligence on your target company to output a
            5-dimension forensic audit, line-by-line resume surgery, 3
            company-anchored 48-hour builds, a 5-message outreach sequence, and
            7 War-Room answers.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TiltCard spotlightColor="rgba(59, 130, 246, 0.14)" className="p-5">
              <p className="text-xs font-mono text-blue-400">
                01 · Live Google Search Intel
              </p>
              <h3 className="text-base font-semibold text-white mt-1.5">
                Real-Time Company &amp; Stack Briefing
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Researches recent launches, engineering blogs, and interview
                priorities with clickable source citations.
              </p>
            </TiltCard>

            <TiltCard spotlightColor="rgba(16, 185, 129, 0.14)" className="p-5">
              <p className="text-xs font-mono text-emerald-400">
                02 · PDF Forensic Surgery
              </p>
              <h3 className="text-base font-semibold text-white mt-1.5">
                5-Dimension Audit &amp; 6+ Line Rewrites
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Diagnoses weak lines from your actual PDF and rewrites them into
                quantified Action + Metric + Result bullets.
              </p>
            </TiltCard>

            <TiltCard spotlightColor="rgba(245, 158, 11, 0.14)" className="p-5">
              <p className="text-xs font-mono text-amber-400">
                03 · Company-Anchored Builds
              </p>
              <h3 className="text-base font-semibold text-white mt-1.5">
                3 Weekend Proof-of-Work Blueprints
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Targets real product bottlenecks with full architecture, build
                steps, Loom demo script, and cold pitch.
              </p>
            </TiltCard>

            <TiltCard spotlightColor="rgba(59, 130, 246, 0.14)" className="p-5">
              <p className="text-xs font-mono text-blue-300">
                04 · Outreach &amp; War Room
              </p>
              <h3 className="text-base font-semibold text-white mt-1.5">
                5 Outreach Scripts + 7 Trap Answers
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Complete hiring manager, team lead, peer referral, and Day 4/9
                follow-ups plus 150-word War-Room answers.
              </p>
            </TiltCard>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Briefcase className="w-4 h-4 text-slate-400" />
            <span>Multimodal PDF + Google Search Grounding</span>
          </div>
          <button
            type="button"
            onClick={onLoadDemoAndRun}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/20 text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-4 h-4 text-amber-400" />
            <span>Load Stripe Sample &amp; Run Deep Analysis</span>
          </button>
        </div>
      </section>
    );
  }

  const dimensionCards = [
    {
      title: "Hard Tech Match",
      data: pack.dimensions.hardTechMatch,
      barColor: "from-blue-500 to-blue-400",
      spotlight: "rgba(59, 130, 246, 0.16)",
    },
    {
      title: "Quantified Impact",
      data: pack.dimensions.quantifiedImpact,
      barColor: "from-emerald-500 to-emerald-400",
      spotlight: "rgba(16, 185, 129, 0.16)",
    },
    {
      title: "Domain Relevance",
      data: pack.dimensions.domainRelevance,
      barColor: "from-blue-400 to-emerald-400",
      spotlight: "rgba(59, 130, 246, 0.14)",
    },
    {
      title: "Resume Formatting & Clarity",
      data: pack.dimensions.resumeClarity,
      barColor: "from-emerald-400 to-amber-400",
      spotlight: "rgba(16, 185, 129, 0.14)",
    },
    {
      title: "Differentiation Edge",
      data: pack.dimensions.differentiationEdge,
      barColor: "from-amber-500 to-amber-400",
      spotlight: "rgba(245, 158, 11, 0.16)",
    },
  ];

  const rehearsedCount = pack.interviewWarRoom.filter(
    (_, idx) => checkedQuestions[idx]
  ).length;

  const allRewrittenBullets = pack.resumeSurgery
    .map((s) => `• ${s.rewrittenXyzLine}`)
    .join("\n");

  const fullSkillsText = pack.skillsMatrix
    .map((g) => `${g.category}: ${g.skills.join(", ")}`)
    .join("\n");

  return (
    <section className="space-y-6">
      {/* Export Toolbar + Live Forensic Counter Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl glass-panel px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <p className="text-xs text-slate-300 font-medium truncate">
            {requestMeta.jobTitle}
            {requestMeta.companyName ? ` · ${requestMeta.companyName}` : ""}
          </p>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/30 font-mono text-[11px] font-medium text-emerald-300 tabular-nums whitespace-nowrap">
            {stats.words.toLocaleString()} Words · {stats.insights} Forensic
            Insights
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Export Dossier (.md)</span>
          </button>
          <button
            type="button"
            onClick={onPrintPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-xs font-medium text-emerald-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>Print Clean PDF</span>
          </button>
        </div>
      </div>

      {/* Live Company Intel Briefing Card (Grounded via Google Search) */}
      <TiltCard
        spotlightColor="rgba(59, 130, 246, 0.14)"
        maxTilt={2.5}
        className="p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center shrink-0">
              <Globe className="w-4.5 h-4.5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Live Company Intel Briefing
              </h2>
              <p className="text-xs text-slate-400">
                Real-time Google Search grounding · {pack.modelUsed}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIntelExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            {intelExpanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Collapse Briefing</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Expand Full Briefing</span>
              </>
            )}
          </button>
        </div>

        <p className="text-sm text-slate-200 leading-relaxed">
          {pack.companyIntel.companySummary}
        </p>

        {intelExpanded && (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl glass-surface-subtle">
                <h3 className="text-xs font-semibold text-blue-300 mb-2">
                  Recent Launches &amp; News
                </h3>
                <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                  {pack.companyIntel.recentLaunchesAndNews.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-blue-400 shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl glass-surface-subtle">
                <h3 className="text-xs font-semibold text-emerald-300 mb-2">
                  Tech Stack &amp; Engineering Signals
                </h3>
                <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                  {pack.companyIntel.engineeringStackAndBlogSignals.map(
                    (item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono text-emerald-400 shrink-0">
                          0{idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="p-4 rounded-xl glass-surface-subtle">
                <h3 className="text-xs font-semibold text-amber-300 mb-2">
                  Hiring Priorities &amp; Patterns
                </h3>
                <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                  {pack.companyIntel.hiringPrioritiesAndInterviewPatterns.map(
                    (item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono text-amber-400 shrink-0">
                          0{idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            </div>

            {pack.companyIntel.sources.length > 0 && (
              <div className="pt-3 border-t border-white/10">
                <p className="text-xs font-medium text-slate-400 mb-2">
                  Grounded Web Sources ({pack.companyIntel.sources.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {pack.companyIntel.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-400/25 text-xs text-blue-200 transition-colors max-w-[260px]"
                    >
                      <span className="truncate">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-blue-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </TiltCard>

      {/* Top Hero Bento Row: Score Gauge + Missing Keywords + 5-Dimension Audit */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-5 flex flex-col gap-4">
          <ScoreGauge score={pack.atsScore} verdict={pack.scoreVerdict} />

          <TiltCard
            spotlightColor="rgba(245, 158, 11, 0.15)"
            className="p-5 flex-1"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-semibold text-slate-200">
                Missing Critical JD Keywords
              </h3>
              <span className="font-mono text-xs text-amber-300 tabular-nums">
                {pack.missingCriticalKeywords.length} gaps
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {pack.missingCriticalKeywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(kw).catch(() => {});
                    onCopied(`Copied keyword "${kw}"`);
                  }}
                  title="Click to copy keyword"
                  className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-amber-500/12 border border-amber-400/35 text-amber-200 shadow-[0_0_14px_rgba(245,158,11,0.16)] hover:bg-amber-500/20 hover:border-amber-300/55 transition-all whitespace-nowrap cursor-pointer"
                >
                  {kw}
                </button>
              ))}
            </div>
          </TiltCard>
        </div>

        <div className="xl:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-semibold text-slate-300">
              5-Dimension Forensic Audit
            </h3>
            <button
              type="button"
              onClick={() => setExpandAllDimensions((v) => !v)}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
            >
              {expandAllDimensions
                ? "Collapse All Justifications"
                : "Expand Full Analysis"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {dimensionCards.map((dim) => (
              <TiltCard
                key={dim.title}
                spotlightColor={dim.spotlight}
                maxTilt={3}
                className="p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold text-white">
                    {dim.title}
                  </h4>
                  <span className="font-mono text-base font-bold text-white tabular-nums">
                    {dim.data?.score ?? 0}
                    <span className="text-xs text-slate-500">/100</span>
                  </span>
                </div>
                <div className="my-2 h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${dim.barColor} transition-all duration-700 spring-transition`}
                    style={{
                      width: `${Math.max(
                        4,
                        Math.min(100, dim.data?.score ?? 0)
                      )}%`,
                    }}
                  />
                </div>
                {expandAllDimensions && (
                  <p className="text-xs text-slate-300 leading-relaxed mt-2">
                    {dim.data?.justification}
                  </p>
                )}
              </TiltCard>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive 4-Tab Glass Command Deck */}
      <div className="rounded-2xl glass-panel overflow-hidden">
        <div
          role="tablist"
          aria-label="Forensic Output Modules"
          className="flex items-center gap-1.5 p-2 border-b border-white/10 overflow-x-auto bg-black/20"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-200 spring-transition cursor-pointer ${
                  active
                    ? "bg-white/[0.1] text-white border border-white/20 shadow-[0_6px_20px_rgba(59,130,246,0.18)]"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    active ? "text-blue-400" : "text-slate-500"
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-7">
          {/* TAB 1: Forensic Audit, Executive Summary & Line-by-Line Resume Surgery */}
          {activeTab === "audit" && (
            <div key="tab-audit" className="space-y-6 tab-panel-enter">
              <CollapsibleSection
                title="ATS-Optimized Executive Summary"
                subtitle={`Calibrated for ${requestMeta.experienceLevel}`}
                headerAction={
                  <CopyButton
                    text={pack.professionalSummary}
                    label="Copy Summary"
                    onCopied={onCopied}
                    toastMessage="Executive summary copied!"
                  />
                }
              >
                <p className="font-mono text-xs sm:text-sm leading-relaxed text-slate-200">
                  {pack.professionalSummary}
                </p>
              </CollapsibleSection>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Line-by-Line Resume Surgery ({pack.resumeSurgery.length}{" "}
                      Lines)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Original resume phrasing → Recruiter diagnosis →
                      Quantified XYZ rewrite
                    </p>
                  </div>
                  <CopyButton
                    text={allRewrittenBullets}
                    label="Copy All XYZ Rewrites"
                    onCopied={onCopied}
                    toastMessage="All rewritten XYZ lines copied!"
                  />
                </div>

                {pack.resumeSurgery.map((item, idx) => (
                  <CollapsibleSection
                    key={idx}
                    defaultExpanded={true}
                    title={
                      <span className="inline-flex items-center gap-2">
                        <span className="font-mono text-xs text-blue-400">
                          Surgery 0{idx + 1}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span>{item.sectionLabel}</span>
                      </span>
                    }
                    headerAction={
                      <CopyButton
                        text={item.rewrittenXyzLine}
                        label="Copy Rewrite"
                        onCopied={onCopied}
                        toastMessage={`Rewritten line 0${idx + 1} copied!`}
                      />
                    }
                  >
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-lg bg-black/35 border border-white/10">
                        <p className="text-[11px] font-mono text-slate-400 mb-1">
                          Original Line
                        </p>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {item.originalLine}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-lg bg-amber-500/[0.07] border border-amber-400/20">
                        <p className="text-[11px] font-mono text-amber-300 mb-1">
                          Why Recruiters &amp; ATS Skip It
                        </p>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {item.whyRecruitersSkip}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-lg bg-emerald-500/[0.08] border border-emerald-400/25">
                        <p className="text-[11px] font-mono text-emerald-300 mb-1">
                          Rewritten High-Impact XYZ Line
                        </p>
                        <p className="font-mono text-xs sm:text-sm text-white leading-relaxed">
                          {item.rewrittenXyzLine}
                        </p>
                      </div>
                    </div>
                  </CollapsibleSection>
                ))}
              </div>

              <CollapsibleSection
                title="ATS-Aligned Skills Matrix"
                subtitle="Structured for automated parser extraction"
                headerAction={
                  <CopyButton
                    text={fullSkillsText}
                    label="Copy Matrix"
                    onCopied={onCopied}
                    toastMessage="Skills matrix copied!"
                  />
                }
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {pack.skillsMatrix.map((group) => (
                    <div
                      key={group.category}
                      className="p-4 rounded-xl bg-black/30 border border-white/10"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h4 className="text-xs font-semibold text-blue-300">
                          {group.category}
                        </h4>
                        <span className="font-mono text-[11px] text-slate-500">
                          {group.skills.length} skills
                        </span>
                      </div>
                      <p className="font-mono text-xs text-slate-200 leading-relaxed">
                        {group.skills.join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </CollapsibleSection>
            </div>
          )}

          {/* TAB 2: Deep 48-Hour Proof-of-Work Blueprints */}
          {activeTab === "proof" && (
            <div key="tab-proof" className="space-y-5 tab-panel-enter">
              <div>
                <h3 className="text-base font-bold text-white">
                  3 Company-Anchored 48-Hour Proof-of-Work Blueprints
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Each build targets a real product, feature, or bottleneck from
                  live Google Search intelligence.
                </p>
              </div>

              <div className="space-y-5">
                {pack.proofProjects.map((proj, idx) => (
                  <TiltCard
                    key={idx}
                    spotlightColor={
                      idx === 0
                        ? "rgba(59, 130, 246, 0.14)"
                        : idx === 1
                        ? "rgba(16, 185, 129, 0.14)"
                        : "rgba(245, 158, 11, 0.14)"
                    }
                    maxTilt={2.5}
                    className="p-5 sm:p-6"
                  >
                    <CollapsibleSection
                      defaultExpanded={true}
                      title={
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                            <span className="font-mono text-emerald-400">
                              Blueprint 0{idx + 1}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{proj.timeEstimate}</span>
                          </div>
                          <span className="text-base sm:text-lg font-bold text-white">
                            {proj.title}
                          </span>
                        </div>
                      }
                      subtitle={`Company Anchor: ${proj.companyAnchor}`}
                      headerAction={
                        <CopyButton
                          text={`# ${proj.title}\nCompany Anchor: ${proj.companyAnchor}\n\nProblem: ${proj.problemStatement}\n\nArchitecture: ${proj.exactArchitecture}\n\nStack: ${proj.techStack.join(", ")}\n\nBuild Plan:\n${proj.stepByStepBuildPlan
                            .map((s, i) => `${i + 1}. ${s}`)
                            .join("\n")}\n\nDemo Script:\n${proj.demoVideoScript}\n\nCold Pitch:\n${proj.coldPitch}`}
                          label="Copy Blueprint"
                          onCopied={onCopied}
                          toastMessage={`Blueprint 0${idx + 1} copied!`}
                        />
                      }
                    >
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-black/30 border border-white/10">
                            <p className="text-xs font-semibold text-blue-300 mb-1.5">
                              Problem Statement
                            </p>
                            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                              {proj.problemStatement}
                            </p>
                          </div>

                          <div className="p-4 rounded-xl bg-black/30 border border-white/10">
                            <p className="text-xs font-semibold text-emerald-300 mb-1.5">
                              Exact Architecture &amp; Tooling
                            </p>
                            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                              {proj.exactArchitecture}
                            </p>
                            <p className="font-mono text-[11px] text-blue-300 mt-2.5">
                              Stack: {proj.techStack.join(" · ")}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-black/30 border border-white/10">
                          <p className="text-xs font-semibold text-slate-200 mb-2.5">
                            Step-by-Step Weekend Build Plan
                          </p>
                          <ol className="space-y-2">
                            {proj.stepByStepBuildPlan.map((step, sIdx) => (
                              <li
                                key={sIdx}
                                className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed"
                              >
                                <span className="font-mono text-emerald-400 shrink-0 mt-0.5">
                                  0{sIdx + 1}.
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-black/30 border border-white/10">
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300">
                                <Video className="w-3.5 h-3.5" />
                                <span>60–90s Demo Video Script</span>
                              </p>
                              <CopyButton
                                text={proj.demoVideoScript}
                                label="Copy Script"
                                onCopied={onCopied}
                                toastMessage="Demo video script copied!"
                              />
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                              {proj.demoVideoScript}
                            </p>
                          </div>

                          <div className="p-4 rounded-xl bg-amber-500/[0.06] border border-amber-400/20">
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <p className="text-xs font-semibold text-amber-300">
                                Custom Cold Pitch Hook
                              </p>
                              <CopyButton
                                text={proj.coldPitch}
                                label="Copy Pitch"
                                onCopied={onCopied}
                                toastMessage="Custom cold pitch copied!"
                              />
                            </div>
                            <p className="font-mono text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                              {proj.coldPitch}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CollapsibleSection>
                  </TiltCard>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: 5-Message Multi-Channel Outreach & Referral Sequence */}
          {activeTab === "outreach" && (
            <div key="tab-outreach" className="space-y-4 tab-panel-enter">
              <div>
                <h3 className="text-base font-bold text-white">
                  5-Channel Outreach &amp; Referral Sequence
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tone: {requestMeta.outreachTone} · Grounded in your
                  Proof-of-Work and live company research
                </p>
              </div>

              <CollapsibleSection
                title="1. Hiring Manager Cold Email"
                subtitle={`Subject: ${pack.outreachSequence.hiringManagerColdEmail.subject}`}
                headerAction={
                  <CopyButton
                    text={`Subject: ${pack.outreachSequence.hiringManagerColdEmail.subject}\n\n${pack.outreachSequence.hiringManagerColdEmail.body}`}
                    label="Copy Email"
                    onCopied={onCopied}
                    toastMessage="Hiring manager cold email copied!"
                  />
                }
              >
                <div className="space-y-2.5 bg-black/30 p-4 rounded-lg border border-white/10">
                  <p className="font-mono text-xs text-blue-300">
                    Subject:{" "}
                    {pack.outreachSequence.hiringManagerColdEmail.subject}
                  </p>
                  <div className="h-px bg-white/10" />
                  <p className="font-mono text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                    {pack.outreachSequence.hiringManagerColdEmail.body}
                  </p>
                </div>
              </CollapsibleSection>

              <CollapsibleSection
                title="2. Engineering / Team Lead LinkedIn DM"
                subtitle={`${pack.outreachSequence.teamLeadLinkedInDm.length} characters`}
                headerAction={
                  <CopyButton
                    text={pack.outreachSequence.teamLeadLinkedInDm}
                    label="Copy LinkedIn DM"
                    onCopied={onCopied}
                    toastMessage="LinkedIn DM copied!"
                  />
                }
              >
                <p className="font-mono text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line bg-black/30 p-4 rounded-lg border border-white/10">
                  {pack.outreachSequence.teamLeadLinkedInDm}
                </p>
              </CollapsibleSection>

              <CollapsibleSection
                title="3. Peer Referral Request"
                subtitle="High-conversion outreach to an engineer or PM on the target team"
                headerAction={
                  <CopyButton
                    text={pack.outreachSequence.peerReferralRequest}
                    label="Copy Referral DM"
                    onCopied={onCopied}
                    toastMessage="Peer referral request copied!"
                  />
                }
              >
                <p className="font-mono text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line bg-black/30 p-4 rounded-lg border border-white/10">
                  {pack.outreachSequence.peerReferralRequest}
                </p>
              </CollapsibleSection>

              <CollapsibleSection
                title="4. Follow-Up #1 (Day 4 — With Proof-of-Work Link)"
                subtitle="Drops your live weekend build or Loom demo to earn a reply"
                headerAction={
                  <CopyButton
                    text={pack.outreachSequence.followUpDay4}
                    label="Copy Day 4 Follow-Up"
                    onCopied={onCopied}
                    toastMessage="Day 4 follow-up copied!"
                  />
                }
              >
                <p className="font-mono text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line bg-black/30 p-4 rounded-lg border border-white/10">
                  {pack.outreachSequence.followUpDay4}
                </p>
              </CollapsibleSection>

              <CollapsibleSection
                title="5. Follow-Up #2 (Day 9 — Value-Add)"
                subtitle="Polite final touchpoint adding a sharp technical observation"
                headerAction={
                  <CopyButton
                    text={pack.outreachSequence.followUpDay9}
                    label="Copy Day 9 Follow-Up"
                    onCopied={onCopied}
                    toastMessage="Day 9 follow-up copied!"
                  />
                }
              >
                <p className="font-mono text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line bg-black/30 p-4 rounded-lg border border-white/10">
                  {pack.outreachSequence.followUpDay9}
                </p>
              </CollapsibleSection>
            </div>
          )}

          {/* TAB 4: Deep-Dive Interview War Room (7 Tough Questions) */}
          {activeTab === "warroom" && (
            <div key="tab-warroom" className="space-y-5 tab-panel-enter">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Deep-Dive Interview War Room ({pack.interviewWarRoom.length}{" "}
                    Questions)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Grounded in {requestMeta.companyName || "the company"}&apos;s
                    stack &amp; news with ~150-word winning answers
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-emerald-300 tabular-nums">
                    {rehearsedCount} / {pack.interviewWarRoom.length} Ready
                  </span>
                  <div className="w-28 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-400 to-emerald-400 transition-all duration-300 spring-transition"
                      style={{
                        width: `${
                          (rehearsedCount /
                            Math.max(1, pack.interviewWarRoom.length)) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                {pack.interviewWarRoom.map((q, idx) => {
                  const isOpen = Boolean(expandedQuestions[idx]);
                  const isChecked = Boolean(checkedQuestions[idx]);
                  return (
                    <div
                      key={idx}
                      className="rounded-xl glass-surface-subtle overflow-hidden"
                    >
                      <div className="flex items-start gap-3 p-4">
                        <button
                          type="button"
                          onClick={() => onToggleQuestion(idx)}
                          aria-label={`Mark question ${idx + 1} as rehearsed`}
                          className="mt-0.5 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4.5 h-4.5 text-emerald-400" />
                          ) : (
                            <Square className="w-4.5 h-4.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedQuestions((prev) => ({
                              ...prev,
                              [idx]: !prev[idx],
                            }))
                          }
                          aria-expanded={isOpen}
                          className="flex-1 text-left flex items-start justify-between gap-3 cursor-pointer"
                        >
                          <div>
                            <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                              <span className="font-mono text-blue-400">
                                Q0{idx + 1}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{q.focusArea}</span>
                              {isChecked && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-emerald-400 font-medium">
                                    Rehearsed
                                  </span>
                                </>
                              )}
                            </div>
                            <p
                              className={`text-sm font-semibold leading-snug ${
                                isChecked ? "text-slate-300" : "text-white"
                              }`}
                            >
                              {q.question}
                            </p>
                          </div>

                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 shrink-0 mt-0.5">
                            <span>{isOpen ? "Collapse" : "Expand"}</span>
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-300 spring-transition ${
                                isOpen ? "rotate-180 text-white" : ""
                              }`}
                            />
                          </span>
                        </button>
                      </div>

                      {isOpen && (
                        <div className="px-4 pb-5 pt-2 border-t border-white/10 space-y-4 tab-panel-enter">
                          <div className="p-3.5 rounded-lg bg-amber-500/[0.08] border border-amber-400/25 flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-semibold text-amber-300 mb-1">
                                The Hidden Red Flag They Are Testing For
                              </p>
                              <p className="text-xs text-slate-200 leading-relaxed">
                                {q.hiddenRedFlag}
                              </p>
                            </div>
                          </div>

                          <div className="p-4 rounded-lg bg-black/35 border border-white/10 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-emerald-300">
                                Sample Winning Answer (~150 Words)
                              </p>
                              <CopyButton
                                text={q.sampleWinningAnswer}
                                label="Copy Answer"
                                onCopied={onCopied}
                                toastMessage={`Q0${idx + 1} sample answer copied!`}
                              />
                            </div>
                            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                              {q.sampleWinningAnswer}
                            </p>
                          </div>

                          <div className="p-3.5 rounded-lg bg-blue-500/[0.07] border border-blue-400/20">
                            <p className="text-xs font-semibold text-blue-300 mb-2">
                              Smart Questions to Ask the Interviewer
                            </p>
                            <ul className="space-y-1.5">
                              {q.smartQuestionsToAsk.map((sq, sIdx) => (
                                <li
                                  key={sIdx}
                                  className="text-xs text-slate-200 leading-relaxed flex items-start gap-2"
                                >
                                  <span className="font-mono text-blue-400 shrink-0">
                                    →
                                  </span>
                                  <span>{sq}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
