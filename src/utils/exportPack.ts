import type { ApplicationPack, ApplicationRequest } from "../types";

export function buildApplicationMarkdown(
  pack: ApplicationPack,
  req: ApplicationRequest
): string {
  const company = req.companyName.trim() || "Target Company";
  const lines: string[] = [
    `# ProofStack AI — Forensic Career Intelligence Dossier`,
    ``,
    `**Role:** ${req.jobTitle}  `,
    `**Company:** ${company}  `,
    `**Experience Level:** ${req.experienceLevel}  `,
    `**Outreach Tone:** ${req.outreachTone}  `,
    `**Model Mode:** ${pack.modelUsed}`,
    ``,
    `---`,
    ``,
    `## 1. Live Company Intel Briefing`,
    ``,
    `${pack.companyIntel.companySummary}`,
    ``,
    `### Recent Launches & News`,
    ...pack.companyIntel.recentLaunchesAndNews.map((item) => `- ${item}`),
    ``,
    `### Engineering Stack & Blog Signals`,
    ...pack.companyIntel.engineeringStackAndBlogSignals.map((item) => `- ${item}`),
    ``,
    `### Hiring Priorities & Interview Patterns`,
    ...pack.companyIntel.hiringPrioritiesAndInterviewPatterns.map(
      (item) => `- ${item}`
    ),
    ``,
  ];

  if (pack.companyIntel.sources.length > 0) {
    lines.push(`### Grounded Sources`);
    pack.companyIntel.sources.forEach((s) => {
      lines.push(`- [${s.title}](${s.url})`);
    });
    lines.push(``);
  }

  lines.push(
    `---`,
    ``,
    `## 2. 5-Dimension Forensic ATS & Recruiter Audit`,
    ``,
    `- **Overall Score:** ${pack.atsScore}/100 — ${pack.scoreVerdict}`,
    `- **Hard Tech Match:** ${pack.dimensions.hardTechMatch.score}/100 — ${pack.dimensions.hardTechMatch.justification}`,
    `- **Quantified Impact:** ${pack.dimensions.quantifiedImpact.score}/100 — ${pack.dimensions.quantifiedImpact.justification}`,
    `- **Domain Relevance:** ${pack.dimensions.domainRelevance.score}/100 — ${pack.dimensions.domainRelevance.justification}`,
    `- **Resume Formatting & Clarity:** ${pack.dimensions.resumeClarity.score}/100 — ${pack.dimensions.resumeClarity.justification}`,
    `- **Differentiation Edge:** ${pack.dimensions.differentiationEdge.score}/100 — ${pack.dimensions.differentiationEdge.justification}`,
    `- **Missing Critical Keywords:** ${pack.missingCriticalKeywords.join(", ")}`,
    ``,
    `### Executive Professional Summary`,
    `${pack.professionalSummary}`,
    ``,
    `### Line-by-Line Resume Surgery`,
    ``
  );

  pack.resumeSurgery.forEach((item, idx) => {
    lines.push(`#### ${idx + 1}. ${item.sectionLabel}`);
    lines.push(`- **Original Line:** ${item.originalLine}`);
    lines.push(`- **Why Recruiters Skip It:** ${item.whyRecruitersSkip}`);
    lines.push(`- **Rewritten XYZ Line:** ${item.rewrittenXyzLine}`);
    lines.push(``);
  });

  lines.push(`### Optimized Skills Matrix`);
  pack.skillsMatrix.forEach((g) => {
    lines.push(`- **${g.category}:** ${g.skills.join(", ")}`);
  });

  lines.push(
    ``,
    `---`,
    ``,
    `## 3. 48-Hour Proof-of-Work Blueprints`,
    ``
  );

  pack.proofProjects.forEach((p, idx) => {
    lines.push(`### ${idx + 1}. ${p.title} (${p.timeEstimate})`);
    lines.push(`**Company Anchor:** ${p.companyAnchor}`);
    lines.push(``);
    lines.push(`**Problem Statement:** ${p.problemStatement}`);
    lines.push(``);
    lines.push(`**Architecture & Tooling:** ${p.exactArchitecture}`);
    lines.push(`**Tech Stack:** ${p.techStack.join(", ")}`);
    lines.push(``);
    lines.push(`**Step-by-Step Weekend Build Plan:**`);
    p.stepByStepBuildPlan.forEach((step, sIdx) => {
      lines.push(`${sIdx + 1}. ${step}`);
    });
    lines.push(``);
    lines.push(`**Demo Video Script:** ${p.demoVideoScript}`);
    lines.push(``);
    lines.push(`**Custom Cold Pitch:** ${p.coldPitch}`);
    lines.push(``);
  });

  lines.push(
    `---`,
    ``,
    `## 4. 5-Channel Outreach & Referral Sequence`,
    ``,
    `### 1) Hiring Manager Cold Email`,
    `**Subject:** ${pack.outreachSequence.hiringManagerColdEmail.subject}`,
    ``,
    pack.outreachSequence.hiringManagerColdEmail.body,
    ``,
    `### 2) Engineering / Team Lead LinkedIn DM`,
    pack.outreachSequence.teamLeadLinkedInDm,
    ``,
    `### 3) Peer Referral Request`,
    pack.outreachSequence.peerReferralRequest,
    ``,
    `### 4) Follow-Up #1 (Day 4 with Proof-of-Work Link)`,
    pack.outreachSequence.followUpDay4,
    ``,
    `### 5) Follow-Up #2 (Day 9 Value-Add)`,
    pack.outreachSequence.followUpDay9,
    ``,
    `---`,
    ``,
    `## 5. Deep-Dive Interview War Room`,
    ``
  );

  pack.interviewWarRoom.forEach((q, idx) => {
    lines.push(`### Q${idx + 1}: ${q.question} [${q.focusArea}]`);
    lines.push(`**Hidden Red Flag:** ${q.hiddenRedFlag}`);
    lines.push(``);
    lines.push(`**Sample Winning Answer:** ${q.sampleWinningAnswer}`);
    lines.push(``);
    lines.push(`**Smart Questions to Ask:**`);
    q.smartQuestionsToAsk.forEach((sq) => {
      lines.push(`- ${sq}`);
    });
    lines.push(``);
  });

  return lines.join("\n");
}
