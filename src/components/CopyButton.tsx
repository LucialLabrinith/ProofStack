import { Check, Copy } from "lucide-react";
import { useState } from "react";

interface CopyButtonProps {
  text: string;
  label?: string;
  onCopied?: (msg: string) => void;
  toastMessage?: string;
  className?: string;
}

export function CopyButton({
  text,
  label = "Copy",
  onCopied,
  toastMessage = "Copied to clipboard",
  className = "",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopied?.(toastMessage);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea copy
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      onCopied?.(toastMessage);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-all duration-200 spring-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60 cursor-pointer ${
        copied
          ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300 scale-[1.02]"
          : "bg-white/[0.04] border-white/15 text-slate-200 hover:bg-white/[0.09] hover:border-white/25"
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>Copied!</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5 text-slate-400" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
