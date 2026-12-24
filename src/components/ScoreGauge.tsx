import { useEffect, useState } from "react";
import { TiltCard } from "./TiltCard";

interface ScoreGaugeProps {
  score: number;
  verdict: string;
}

export function ScoreGauge({ score, verdict }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const [displayScore, setDisplayScore] = useState(0);
  const [animatedProgress, setAnimatedProgress] = useState(0);

  useEffect(() => {
    setDisplayScore(0);
    setAnimatedProgress(0);

    const raf1 = requestAnimationFrame(() => {
      setAnimatedProgress(clamped);
    });

    const duration = 900;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(eased * clamped));
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(frameId);
    };
  }, [clamped]);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (animatedProgress / 100) * circumference;

  const tierInfo =
    clamped >= 80
      ? {
          label: "High Resonance",
          accentClass: "text-emerald-400",
          strokeStart: "#3B82F6",
          strokeEnd: "#10B981",
          spotlight: "rgba(16, 185, 129, 0.16)",
        }
      : clamped >= 60
      ? {
          label: "Strong Contender",
          accentClass: "text-blue-400",
          strokeStart: "#3B82F6",
          strokeEnd: "#10B981",
          spotlight: "rgba(59, 130, 246, 0.16)",
        }
      : {
          label: "Needs Proof Boost",
          accentClass: "text-amber-400",
          strokeStart: "#F59E0B",
          strokeEnd: "#3B82F6",
          spotlight: "rgba(245, 158, 11, 0.16)",
        };

  return (
    <TiltCard
      spotlightColor={tierInfo.spotlight}
      maxTilt={4}
      className="p-6 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <p className="text-xs font-medium text-slate-400">
            ATS &amp; Recruiter Resonance
          </p>
          <p className={`text-sm font-semibold mt-0.5 ${tierInfo.accentClass}`}>
            {tierInfo.label}
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400">0–100 Index</span>
      </div>

      <div className="flex items-center gap-6 my-auto">
        <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
          <svg
            className="w-full h-full -rotate-90 drop-shadow-[0_0_18px_rgba(59,130,246,0.28)]"
            viewBox="0 0 140 140"
            aria-label={`ATS Resonance Score ${clamped} out of 100`}
          >
            <defs>
              <linearGradient id="scoreArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={tierInfo.strokeStart} />
                <stop offset="100%" stopColor={tierInfo.strokeEnd} />
              </linearGradient>
            </defs>
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="10"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="url(#scoreArcGrad)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{
                transition:
                  "stroke-dashoffset 1000ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums">
              {displayScore}
            </span>
            <span className="text-[11px] font-mono text-slate-400">/ 100</span>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-slate-300">{verdict}</p>
      </div>
    </TiltCard>
  );
}
