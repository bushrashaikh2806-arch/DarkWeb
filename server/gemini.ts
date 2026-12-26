import { GoogleGenAI } from '@google/genai';
import type {
  CompanyProfile,
  DetectionResult,
  IncidentRecord,
  UserMode,
} from '../src/types/cybersathi.ts';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function generateInvestigationExplanation(params: {
  userMessage: string;
  mode: UserMode;
  detection: DetectionResult;
  company: CompanyProfile;
  plainLanguageLevel: 'Simple' | 'Balanced' | 'Detailed';
}): Promise<{ text?: string; status: 'ok' | 'unavailable' | 'error'; notice?: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 'unavailable',
      notice: 'AI narrative is unavailable because no Gemini API key is configured. Showing verified detection-engine findings above.',
    };
  }

  const systemInstruction =
    params.mode === 'personal'
      ? `You are CyberSathi AI, a calm, friendly personal cybersecurity assistant.
Audience: Everyday individual (student or professional). Reading level: ${params.plainLanguageLevel}.
Rules:
- Explain findings in clear, simple, reassuring everyday language with minimal jargon.
- ONLY reference the structured evidence supplied to you. NEVER invent breach hits, threat intelligence results, or claim you scanned the entire dark web.
- If the verdict says "No Known Threat Detected in Checked Sources", explicitly explain that no threat was found in the checked sources, NOT that the site/email is 100% safe.
- Mention when any evidence comes from clearly labeled synthetic demonstration data.
- Keep your answer concise (2 short paragraphs or 3-5 crisp plain-text bullets), no markdown hash headers, no code blocks.`
      : `You are CyberSathi AI, an evidence-grounded cybersecurity investigation assistant in Business Mode for ${params.company.name} (${params.company.industry}, domains: ${params.company.domains.map((d) => d.domain).join(', ')}).
Detail level: ${params.plainLanguageLevel}.
Rules:
- Base every claim strictly on the supplied structured detection output and company asset context.
- Clearly distinguish Confirmed Findings, Unverified Indicators, and Potential Risks.
- Note administrator/service privilege impact, duplicate correlation when present, and clearly label any synthetic demonstration data.
- Never claim full dark-web access or invent unverified breaches.
- Keep it executive-friendly, crisp, and actionable (2 short paragraphs + concrete next-step priorities). No markdown hash headers.`;

  const promptPayload = {
    userQuestion: params.userMessage,
    verdictCategory: params.detection.verdictCategory,
    verdictTitle: params.detection.verdictTitle,
    riskScore: params.detection.riskScore,
    riskLevel: params.detection.riskLevel,
    checkedSources: params.detection.checkedSources,
    matchedAssets: params.detection.matchedAssets,
    duplicateGroup: params.detection.duplicateGroup ?? null,
    evidence: params.detection.evidence.map((e) => ({
      source: e.source,
      category: e.category,
      reliability: e.reliability,
      isDemoData: e.isDemoData,
      finding: e.finding,
      detail: e.detail,
    })),
    recommendedActions: params.detection.recommendedActions.map((a) => a.title),
  };

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `Explain these structured CyberSathi AI detection results clearly and honestly:\n${JSON.stringify(promptPayload, null, 2)}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    const text = interaction.output_text?.trim();
    if (!text) {
      return {
        status: 'error',
        notice: 'AI explanation returned an empty response. Structured detection evidence is shown above.',
      };
    }
    return { text, status: 'ok' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upstream error';
    return {
      status: 'error',
      notice: `AI explanation could not be generated (${msg}). Check Settings > Secrets if the API key is missing or expired.`,
    };
  }
}

export async function generateSecurityReportDraft(params: {
  mode: UserMode;
  targetName: string;
  recipient: string;
  threatType: string;
  riskLevel: string;
  evidenceSummary: string;
  recommendedActions: string[];
  incident?: IncidentRecord;
}): Promise<{ body?: string; status: 'ok' | 'unavailable' | 'error'; notice?: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 'unavailable',
      notice: 'Gemini API key is not configured. Using structured template draft instead.',
    };
  }

  const systemInstruction = `You are CyberSathi AI drafting a clear, professional cybersecurity report/email draft for human review before sending.
Rules:
- Plain text only (clean section labels, no markdown # headers, no code fences).
- Never claim complete dark-web access or fabricate evidence.
- If demo/synthetic data is mentioned, keep an explicit disclaimer that it is demonstration data.
- Always include: Subject line, Summary, Evidence Summary, Risk Level (note prototype threshold if Business mode), Recommended Actions, and Reporting Destination / Review Notice.`;

  const input = JSON.stringify(
    {
      mode: params.mode,
      targetName: params.targetName,
      recipient: params.recipient,
      threatType: params.threatType,
      riskLevel: params.riskLevel,
      evidenceSummary: params.evidenceSummary,
      recommendedActions: params.recommendedActions,
      incidentId: params.incident?.id ?? null,
      duplicateCount: params.incident?.duplicateCount ?? 1,
      isDemoData: params.incident?.isDemoData ?? true,
    },
    null,
    2
  );

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `Draft a concise review-ready security report email based strictly on this JSON:\n${input}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    const text = interaction.output_text?.trim();
    if (!text) {
      return { status: 'error', notice: 'Empty draft returned by model.' };
    }
    return { body: text, status: 'ok' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upstream error';
    return { status: 'error', notice: `Report drafting unavailable (${msg}).` };
  }
}
