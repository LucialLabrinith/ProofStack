import {
  Check,
  HelpCircle,
  KeyRound,
  Layers,
  MessageSquareText,
  Wand2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CareerMentorChat } from "./components/CareerMentorChat";
import { CommandCenter } from "./components/CommandCenter";
import { InputConsole } from "./components/InputConsole";
import {
  ApiKeyVaultModal,
  HowItWorksModal,
  LicenseGateOverlay,
} from "./components/Modals";
import { PrintablePack } from "./components/PrintablePack";
import {
  DEMO_INPUT,
  GENERATION_STAGES,
  LOCAL_STORAGE_API_KEY,
  LOCAL_STORAGE_CHECKLIST_KEY,
  LOCAL_STORAGE_LICENSE_KEY,
  REQUIRE_LICENSE,
} from "./constants";
import type { ApplicationPack, ApplicationRequest } from "./types";
import { buildApplicationMarkdown } from "./utils/exportPack";

export default function App() {
  const [form, setForm] = useState<ApplicationRequest>({
    jobTitle: "",
    companyName: "",
    jobUrl: "",
    jobDescription: "",
    candidateBackground: "",
    pdfResume: null,
    experienceLevel: "Senior / Lead",
    outreachTone: "Bold & Direct",
    analysisMode: "deep",
  });

  const [pack, setPack] = useState<ApplicationPack | null>(null);
  const [lastRequestMeta, setLastRequestMeta] =
    useState<ApplicationRequest>(form);
  const [isLoading, setIsLoading] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_API_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [hasServerKey, setHasServerKey] = useState(false);

  const [licenseUnlocked, setLicenseUnlocked] = useState<boolean>(() => {
    if (!REQUIRE_LICENSE) return true;
    try {
      return Boolean(localStorage.getItem(LOCAL_STORAGE_LICENSE_KEY));
    } catch {
      return false;
    }
  });

  const [checkedQuestions, setCheckedQuestions] = useState<
    Record<number, boolean>
  >(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_CHECKLIST_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        if (typeof data?.hasServerKey === "boolean") {
          setHasServerKey(data.hasServerKey);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isLoading) return;
    setStageIndex(0);
    const interval = setInterval(() => {
      setStageIndex((prev) =>
        prev < GENERATION_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 2400);
    return () => clearInterval(interval);
  }, [isLoading]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2200);
  };

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    try {
      localStorage.setItem(LOCAL_STORAGE_API_KEY, key);
    } catch {
      // Ignore storage failures
    }
    showToast("Gemini API key saved to Vault");
  };

  const handleClearApiKey = () => {
    setApiKey("");
    try {
      localStorage.removeItem(LOCAL_STORAGE_API_KEY);
    } catch {
      // Ignore storage failures
    }
    showToast("Saved API key removed");
  };

  const handleUnlockLicense = (licenseKey: string) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_LICENSE_KEY, licenseKey);
    } catch {
      // Ignore storage failures
    }
    setLicenseUnlocked(true);
    showToast("ProofStack AI Studio unlocked");
  };

  const handleDemoFill = () => {
    setForm(DEMO_INPUT);
    setError(null);
    showToast("Loaded Stripe Senior Product Engineer sample");
  };

  const runAnalysis = async (payload: ApplicationRequest) => {
    setError(null);
    setIsLoading(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (apiKey.trim()) {
        headers["x-gemini-api-key"] = apiKey.trim();
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Failed to run forensic analysis.");
      }

      setPack(data as ApplicationPack);
      setLastRequestMeta(payload);
      setCheckedQuestions({});
      try {
        localStorage.removeItem(LOCAL_STORAGE_CHECKLIST_KEY);
      } catch {
        // Ignore
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unexpected error running forensic career analysis."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadDemoAndRun = () => {
    setForm(DEMO_INPUT);
    runAnalysis(DEMO_INPUT);
  };

  const handleToggleQuestion = (idx: number) => {
    setCheckedQuestions((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      try {
        localStorage.setItem(LOCAL_STORAGE_CHECKLIST_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleExportMarkdown = () => {
    if (!pack) return;
    const md = buildApplicationMarkdown(pack, lastRequestMeta);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const slug = (lastRequestMeta.companyName || lastRequestMeta.jobTitle || "role")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const link = document.createElement("a");
    link.href = url;
    link.download = `proofstack-forensic-${slug}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Exported Forensic Dossier (.md)");
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <>
      <div className="no-print relative min-h-screen bg-[#050811] text-slate-100 overflow-x-hidden">
        {/* Ambient Obsidian & Sapphire / Emerald / Amber Aurora Canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
        >
          <div className="aurora-orb-1 absolute -top-36 -left-24 w-[34rem] h-[34rem] rounded-full bg-blue-500/20 blur-[140px]" />
          <div className="aurora-orb-2 absolute top-1/3 -right-28 w-[30rem] h-[30rem] rounded-full bg-emerald-500/15 blur-[140px]" />
          <div className="aurora-orb-3 absolute -bottom-32 left-1/3 w-[28rem] h-[28rem] rounded-full bg-amber-500/12 blur-[150px]" />
        </div>

        {/* Top Floating Glass Navbar */}
        <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4">
          <div className="mx-auto max-w-[1440px] rounded-2xl glass-panel px-4 sm:px-6 py-3 flex items-center justify-between gap-4 sm:gap-8">
            <a
              href="#top"
              className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg"
            >
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 via-blue-600 to-emerald-500 flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.45)] border border-white/25">
                <Layers className="w-4 h-4 text-white" />
              </span>
              <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                ProofStack AI
              </span>
            </a>

            <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium text-slate-300">
              <button
                type="button"
                onClick={handleDemoFill}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Live Demo Fill</span>
              </button>
              <button
                type="button"
                onClick={() => setMentorOpen(true)}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquareText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Career Mentor</span>
              </button>
              <button
                type="button"
                onClick={() => setHowItWorksOpen(true)}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
                <span>How It Works</span>
              </button>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setHowItWorksOpen(true)}
                aria-label="How It Works"
                className="md:hidden p-2 rounded-xl bg-white/[0.04] border border-white/15 text-slate-200 hover:bg-white/[0.09] transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-blue-400" />
              </button>

              <button
                type="button"
                onClick={() => setVaultOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <KeyRound
                  className={`w-3.5 h-3.5 ${
                    apiKey || hasServerKey
                      ? "text-emerald-400"
                      : "text-amber-400"
                  }`}
                />
                <span>API Key Vault</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Spatial Workspace */}
        <main
          id="top"
          className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16"
        >
          <div className="mb-6 sm:mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-blue-400">
                Forensic Career Intelligence Engine
              </p>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mt-1 text-balance max-w-3xl">
                Multimodal PDF surgery, live company intel, and 48-hour proof of
                work.
              </h1>
            </div>
            <p className="text-xs text-slate-400 whitespace-nowrap">
              {apiKey
                ? "Personal BYOK Key Active"
                : hasServerKey
                ? "Studio Gemini Key Ready"
                : "Add Free Key in Vault to Run"}
              {" · "}
              Live Google Search Grounded
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 xl:col-span-4 lg:sticky lg:top-24">
              <InputConsole
                form={form}
                onChange={setForm}
                onSubmit={() => runAnalysis(form)}
                onDemoFill={handleDemoFill}
                onOpenVault={() => setVaultOpen(true)}
                isLoading={isLoading}
                stageIndex={stageIndex}
                error={error}
              />
            </div>

            <div className="lg:col-span-8 xl:col-span-8">
              <CommandCenter
                pack={pack}
                requestMeta={lastRequestMeta}
                isLoading={isLoading}
                checkedQuestions={checkedQuestions}
                onToggleQuestion={handleToggleQuestion}
                onExportMarkdown={handleExportMarkdown}
                onPrintPdf={handlePrintPdf}
                onLoadDemoAndRun={handleLoadDemoAndRun}
                onCopied={showToast}
              />
            </div>
          </div>
        </main>

        {/* Floating Career Mentor Launcher */}
        {!mentorOpen && (
          <button
            type="button"
            onClick={() => setMentorOpen(true)}
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-blue-500 via-blue-600 to-emerald-500 text-white text-sm font-semibold shadow-[0_14px_38px_-6px_rgba(16,185,129,0.45)] border border-white/25 hover:brightness-110 hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <MessageSquareText className="w-4 h-4 shrink-0" />
            <span>Ask Career Mentor</span>
          </button>
        )}

        {/* Spring Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 right-5 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-panel border-emerald-400/35 text-xs font-medium text-emerald-200 modal-spring-enter"
          >
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Personal Career Mentor Chat & Voice Drawer */}
        <CareerMentorChat
          open={mentorOpen}
          onClose={() => setMentorOpen(false)}
          form={form}
          pack={pack}
          apiKey={apiKey}
          onAttachPdf={(pdf) => setForm((prev) => ({ ...prev, pdfResume: pdf }))}
          onOpenVault={() => setVaultOpen(true)}
          onToast={showToast}
        />

        {/* Glass Modals */}
        <HowItWorksModal
          open={howItWorksOpen}
          onClose={() => setHowItWorksOpen(false)}
        />
        <ApiKeyVaultModal
          open={vaultOpen}
          onClose={() => setVaultOpen(false)}
          apiKey={apiKey}
          hasServerKey={hasServerKey}
          onSaveKey={handleSaveApiKey}
          onClearKey={handleClearApiKey}
        />
        {REQUIRE_LICENSE && !licenseUnlocked && (
          <LicenseGateOverlay onUnlock={handleUnlockLicense} />
        )}
      </div>

      {/* Print-Only Clean Resume & Prep PDF View */}
      <PrintablePack pack={pack} requestMeta={lastRequestMeta} />
    </>
  );
}
