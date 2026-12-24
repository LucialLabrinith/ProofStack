import type { ApplicationPack, ApplicationRequest } from "../types";

interface PrintablePackProps {
  pack: ApplicationPack | null;
  requestMeta: ApplicationRequest;
}

export function PrintablePack({ pack, requestMeta }: PrintablePackProps) {
  if (!pack) return null;

  return (
    <div className="hidden print-only bg-white text-slate-900 p-2 space-y-6">
      <header className="border-b-2 border-slate-900 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          {requestMeta.jobTitle}
          {requestMeta.companyName ? ` — ${requestMeta.companyName}` : ""}
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          ATS Resonance Score: {pack.atsScore}/100 · Experience Level:{" "}
          {requestMeta.experienceLevel} · {pack.modelUsed}
        </p>
      </header>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800 border-b border-slate-300 pb-1">
          Executive Professional Summary
        </h2>
        <p className="text-sm leading-relaxed text-slate-800">
          {pack.professionalSummary}
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800 border-b border-slate-300 pb-1">
          Quantified XYZ Resume Surgery Rewrites
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-800">
          {pack.resumeSurgery.map((item, idx) => (
            <li key={idx}>{item.rewrittenXyzLine}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800 border-b border-slate-300 pb-1">
          Technical &amp; Domain Skills
        </h2>
        <div className="space-y-1 text-sm text-slate-800">
          {pack.skillsMatrix.map((g) => (
            <p key={g.category}>
              <strong>{g.category}:</strong> {g.skills.join(", ")}
            </p>
          ))}
        </div>
      </section>

      <section className="space-y-3 pt-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800 border-b border-slate-300 pb-1">
          Interview War Room &amp; Sample Winning Answers
        </h2>
        {pack.interviewWarRoom.map((q, idx) => (
          <div key={idx} className="space-y-1 text-xs text-slate-800 pb-2">
            <p className="font-bold text-sm">
              Q{idx + 1}. {q.question}
            </p>
            <p className="text-slate-600">
              <strong>Hidden Red Flag:</strong> {q.hiddenRedFlag}
            </p>
            <p className="leading-relaxed">
              <strong>Winning Answer:</strong> {q.sampleWinningAnswer}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
