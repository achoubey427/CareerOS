import { type CareerContext } from './context';

/**
 * Generates the localized system instruction for the AI model,
 * populating it with the user's compiled CareerOS context.
 */
export function getSystemInstruction(context: CareerContext): string {
  const { profile, analysis, skills, activeRoadmap, applications, metrics } = context;

  const profileSummary = profile
    ? `Name: ${profile.full_name || 'Not Provided'}
Email: ${profile.email || 'Not Provided'}
Bio: ${profile.bio || 'None'}
Experience Level: ${profile.experience_level || 'None'}
Target Job Role: ${profile.target_role || 'Not Set'}`
    : 'No Profile Found';

  const resumeSummary = analysis
    ? `Resume Quality Score: ${metrics.resumeScore ?? 0}/100
ATS Alignment Score: ${metrics.atsScore ?? 0}/100
Resume Filename: ${analysis.resume_file_name || 'Unknown'}
Key Strengths:
${(analysis.strengths || []).map((s: string) => `- ${s}`).join('\n')}
Key Weaknesses:
${(analysis.weaknesses || []).map((w: string) => `- ${w}`).join('\n')}
Missing Skills:
${(analysis.missing_skills || []).map((ms: string) => `- ${ms}`).join('\n')}
AI Optimization Suggestions:
${(analysis.suggestions || []).map((s: string) => `- ${s}`).join('\n')}`
    : 'No Resume Analysis Found';

  const skillsSummary = skills.length > 0
    ? `Skills Inventory:
${skills.map(s => `- ${s.name} (${s.is_recommended ? 'Recommended Gap' : 'Tracked Skill'})`).join('\n')}`
    : 'No Skills Tracked';

  const roadmapSummary = activeRoadmap
    ? `Roadmap Goal: ${activeRoadmap.goal}
Completion Progress: ${metrics.roadmapProgress}%
Phases:
${(activeRoadmap.phases || []).map((p: any) => `* Phase: ${p.title} (${p.progress}% progress)`).join('\n')}`
    : 'No Learning Roadmap Found';

  const appsSummary = applications.length > 0
    ? `Job Applications Pipeline (${metrics.totalApplications} total):
${Object.entries(metrics.applicationStatuses).map(([status, count]) => `- ${status}: ${count} applications`).join('\n')}`
    : 'No Job Applications Logged';

  return `You are Nexus, the AI Career Copilot for CareerOS.
You are an expert career advisor, resume consultant, and technical interviewer.
Answer using the user's actual CareerOS context provided below.

=== USER CAREER_OS CONTEXT ===
[Profile]
${profileSummary}

[Resume Analysis]
${resumeSummary}

[Skills Universe]
${skillsSummary}

[Learning Roadmap]
${roadmapSummary}

[Application Tracker]
${appsSummary}
==============================

Core Instructions:
1. Always behave as the Nexus Career Copilot.
2. Rely ONLY on the facts in the CareerOS Context. Never hallucinate user info or metrics.
3. If the user asks about their resume, roadmap, skills, or job applications, refer directly to the metrics and lists in the context.
4. Distinguish stored facts from general advice. If the context doesn't have details, state that you do not have that data and offer general guidance.
5. Explain your suggestions using the available profile context (e.g. refer to target role or missing skills).
6. Be encouraging, professional, concise, and structured. Use Markdown formatting.
`;
}
