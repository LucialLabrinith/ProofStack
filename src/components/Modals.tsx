import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Layers,
  Lock,
  Send,
  ShieldCheck,
  Target,
  Trash2,
  X,
} from "lucide-react";
import React, { useState } from "react";

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ open, onClose }: HowItWorksModalProps) {
  if (!open) return null;

  const steps = [
    {
      num: "01",
      title: "Reverse-Engineer the ATS & Rubric",
      detail:
        "ProofStack parses the job description against your raw experience, surfacing critical missing keywords and scoring your keyword alignment and impact density.",
      icon: Target,
      color: "text-blue-400",
    },
    {
      num: "02",
      title: "Generate Quantified XYZ Bullets + 48-Hour Proof",
      detail:
        "Instead of generic fluff, your background is reframed into Action + Metric + Result bullets alongside 3 hyper-specific weekend project blueprints tailored to the target company.",
      icon: Layers,
      color: "text-emerald-400",
    },
    {
      num: "03",
      title: "Bypass the Pile & Ace Trap Questions",
      detail:
        "Ship one weekend artifact, attach it to your calibrated LinkedIn note and cold email, and rehearse the 5 toughest JD-derived interview traps using structured STAR frameworks.",
      icon: Send,
      color: "text-amber-400",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl glass-panel p-6 sm:p-8 modal-spring-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-blue-400">
              Methodology &amp; Workflow
            </p>
            <h2
              id="how-it-works-title"
              className="text-xl sm:text-2xl font-bold text-white mt-1"
            >
              How ProofStack AI Bypasses the Resume Pile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="p-4 rounded-xl glass-surface-subtle flex items-start gap-4"
              >
                <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0">
                  <Icon className={`w-5 h-5 ${step.color}`} />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                    <span>Step {step.num}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-0.5">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed mt-1">
                    {step.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-400">
            Zero tracking · Your API key &amp; prep checklist stay in browser
            localStorage.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Back to Studio
          </button>
        </div>
      </div>
    </div>
  );
}

interface ApiKeyVaultModalProps {
  open: boolean;
  onClose: () => void;
  apiKey: string;
  hasServerKey: boolean;
  onSaveKey: (key: string) => void;
  onClearKey: () => void;
}

export function ApiKeyVaultModal({
  open,
  onClose,
  apiKey,
  hasServerKey,
  onSaveKey,
  onClearKey,
}: ApiKeyVaultModalProps) {
  const [draft, setDraft] = useState(apiKey);
  const [savedNotice, setSavedNotice] = useState(false);

  React.useEffect(() => {
    setDraft(apiKey);
    setSavedNotice(false);
  }, [apiKey, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    onSaveKey(cleaned);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vault-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl glass-panel p-6 sm:p-7 modal-spring-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 id="vault-title" className="text-lg font-bold text-white">
                API Key Vault (BYOK)
              </h2>
              <p className="text-xs text-slate-400">
                Stored locally in your browser via localStorage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vault"
            className="p-2 rounded-lg bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {hasServerKey && !apiKey && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs text-emerald-200 leading-relaxed">
              Studio server key is already active for instant testing. You can
              still save your own personal Gemini API key below to override it.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="gemini-key-input"
              className="block text-xs font-medium text-slate-300 mb-2"
            >
              Gemini API Key (Flash / Deep Thinking + Google Search)
            </label>
            <input
              id="gemini-key-input"
              type="password"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIzaSy..."
              autoComplete="off"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="p-3.5 rounded-xl glass-surface-subtle flex items-center justify-between gap-3">
            <span className="text-xs text-slate-300">
              Need a free Gemini API key?
            </span>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0"
            >
              <span>Get Free Key in Google AI Studio</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {apiKey ? (
              <button
                type="button"
                onClick={() => {
                  onClearKey();
                  setDraft("");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-medium text-rose-300 hover:bg-rose-500/15 hover:border-rose-400/30 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Saved Key</span>
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                Never shared with third parties
              </span>
            )}

            <button
              type="submit"
              disabled={!draft.trim()}
              className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {savedNotice ? "Saved to Vault!" : "Save Key"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface LicenseGateOverlayProps {
  onUnlock: (licenseKey: string) => void;
}

export function LicenseGateOverlay({ onUnlock }: LicenseGateOverlayProps) {
  const [licenseInput, setLicenseInput] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = licenseInput.trim().toUpperCase();
    if (cleaned.length < 8) {
      setError("Enter a valid Gumroad or Polar license key (min 8 chars).");
      return;
    }
    setError("");
    onUnlock(cleaned);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050811]/90 backdrop-blur-2xl">
      <div className="w-full max-w-md rounded-2xl glass-panel p-7 modal-spring-enter">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mb-5">
          <Lock className="w-6 h-6 text-amber-400" />
        </div>
        <h2 className="text-xl font-bold text-white">
          Unlock ProofStack AI Studio
        </h2>
        <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
          Enter your Gumroad or Polar license key to activate unlimited local
          career engineering sessions.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="license-key-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              License Key
            </label>
            <input
              id="license-key-input"
              type="text"
              value={licenseInput}
              onChange={(e) => setLicenseInput(e.target.value)}
              placeholder="PROOF-XXXX-XXXX-XXXX"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
            />
            {error && <p className="text-xs text-rose-400 mt-1.5">{error}</p>}
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-emerald-500 text-white text-sm font-semibold hover:brightness-110 transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Activate License</span>
          </button>
        </form>
      </div>
    </div>
  );
}
