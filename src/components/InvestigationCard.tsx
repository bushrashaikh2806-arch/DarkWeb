import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import type { ChatMessage, UserMode } from '../types/cybersathi.ts';
import { riskBarColor, riskTextColor, verdictTextColor } from './SeverityText.tsx';

interface InvestigationCardProps {
  message: ChatMessage;
  mode: UserMode;
  onDraftReport: (msg: ChatMessage) => Promise<void>;
  onCreateIncident: (msg: ChatMessage) => Promise<void>;
  onOpenIncident: (incidentId: string) => void;
}

export function InvestigationCard({
  message,
  mode,
  onDraftReport,
  onCreateIncident,
  onOpenIncident,
}: InvestigationCardProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showEvidence, setShowEvidence] = useState(true);
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<'report' | 'incident' | null>(null);

  const det = message.detection;
  if (!det) {
    return (
      <div className="rounded-2xl bg-white border border-[#E5E1F0] px-5 py-4 text-[15px] leading-relaxed text-[#1E1B2E]">
        {message.content}
      </div>
    );
  }

  const handleCopy = async () => {
    const lines = [
      `CyberSathi AI Summary — ${det.verdictTitle}`,
      `Category: ${det.verdictCategory}`,
      det.riskScore !== null ? `Risk Score: ${det.riskScore}/100 (${det.riskLevel}, prototype threshold)` : '',
      '',
      message.aiExplanation || det.summary,
      '',
      'Recommended Actions:',
      ...det.recommendedActions.map((a) => `- ${a.title}: ${a.detail}`),
    ].filter((l) => l !== '');
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleDraftClick = async () => {
    setBusyAction('report');
    try {
      await onDraftReport(message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleIncidentClick = async () => {
    setBusyAction('incident');
    try {
      await onCreateIncident(message);
    } finally {
      setBusyAction(null);
    }
  };

  const isSafeNoHit = det.verdictCategory === 'No Known Threat Detected in Checked Sources';

  return (
    <div className="rounded-2xl bg-white border border-[#E5E1F0] overflow-hidden">
      {/* Header verdict */}
      <div className="px-6 pt-5 pb-4 border-b border-[#EFEBF7]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium mb-1.5">
          <span className={verdictTextColor(det.verdictCategory)}>{det.verdictCategory}</span>
          <span aria-hidden="true" className="text-[#B8B1CE]">·</span>
          <span className="text-[#58526E]">{det.checkType.replace(/_/g, ' ')}</span>
          {det.containsDemoData && (
            <>
              <span aria-hidden="true" className="text-[#B8B1CE]">·</span>
              <span className="text-[#3E31B0]">Includes synthetic demonstration data</span>
            </>
          )}
        </div>

        <div className="flex items-start justify-between gap-4">
          <h3 className="text-[18px] font-semibold tracking-tight text-[#1E1B2E] leading-snug">
            {det.verdictTitle}
          </h3>
          {mode === 'business' && det.riskScore !== null && det.riskLevel && (
            <div className="text-right shrink-0">
              <div className={`font-mono text-2xl font-semibold tabular-nums leading-none ${riskTextColor(det.riskLevel)}`}>
                {det.riskScore}
                <span className="text-xs font-normal text-[#78728F]">/100</span>
              </div>
              <div className={`text-xs font-medium mt-1 ${riskTextColor(det.riskLevel)}`}>
                {det.riskLevel} risk
              </div>
            </div>
          )}
        </div>

        {/* Business Risk Bar + Breakdown toggle */}
        {mode === 'business' && det.riskScore !== null && det.riskLevel && (
          <div className="mt-4">
            <div className="h-1.5 w-full rounded-full bg-[#EFEBF7] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${riskBarColor(det.riskLevel)}`}
                style={{ width: `${det.riskScore}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#78728F]">
              <span>Prototype thresholds: Low 0–29 · Medium 30–49 · High 50–74 · Critical 75–100</span>
              {det.riskBreakdown.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowBreakdown((v) => !v)}
                  className="inline-flex items-center gap-1 text-[#5B4CE6] hover:text-[#3E31B0] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showBreakdown ? 'Hide score breakdown' : 'Why this score?'}
                  {showBreakdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
            {showBreakdown && det.riskBreakdown.length > 0 && (
              <div className="mt-3 rounded-xl bg-[#FAF9FD] px-4 py-3 space-y-2 border border-[#ECE8F5]">
                {det.riskBreakdown.map((factor, idx) => (
                  <div key={`${factor.label}-${idx}`} className="flex items-start justify-between gap-4 text-xs">
                    <div>
                      <span className="font-medium text-[#1E1B2E]">{factor.label}</span>
                      <span className="text-[#58526E]"> — {factor.reason}</span>
                    </div>
                    <span className="font-mono font-medium text-[#3E31B0] tabular-nums shrink-0">
                      +{factor.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main explanation */}
      <div className="px-6 py-4 space-y-4">
        {det.sanitizedNote && (
          <div className="rounded-xl bg-[#F3F1FA] px-3.5 py-2.5 text-xs text-[#3E31B0] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{det.sanitizedNote}</span>
          </div>
        )}

        <div className="text-[15px] leading-relaxed text-[#2C2740] whitespace-pre-line">
          {message.aiExplanation ? message.aiExplanation : det.summary}
        </div>

        {message.aiNotice && (
          <div className="rounded-xl bg-[#FAF7EE] px-3.5 py-2.5 text-xs text-[#7A4F01] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{message.aiNotice}</span>
          </div>
        )}

        {/* Duplicate correlation summary */}
        {det.duplicateGroup && (
          <div className="rounded-xl bg-[#F5F2FD] px-4 py-3 text-xs text-[#2C2740]">
            <div className="flex items-center gap-1.5 font-semibold text-[#3E31B0] mb-1">
              <Layers className="w-3.5 h-3.5" />
              <span>Duplicate Detection Merged {det.duplicateGroup.mergedCount} Records</span>
            </div>
            <p className="text-[#58526E] leading-relaxed">{det.duplicateGroup.note}</p>
            <div className="mt-1.5 text-[#78728F]">
              Sources: {det.duplicateGroup.sources.join(' · ')}
            </div>
          </div>
        )}

        {/* Matched Company Assets */}
        {mode === 'business' && det.matchedAssets.length > 0 && (
          <div className="pt-1">
            <div className="text-xs font-medium text-[#58526E] mb-2">Matched Company Assets</div>
            <div className="divide-y divide-[#EFEBF7] border-y border-[#EFEBF7]">
              {det.matchedAssets.map((asset, idx) => (
                <div key={`${asset.name}-${idx}`} className="py-2 flex items-center justify-between gap-4 text-sm">
                  <span className="text-[#1E1B2E] font-medium truncate">{asset.name}</span>
                  <span className="text-xs text-[#58526E] shrink-0 whitespace-nowrap">
                    {asset.type} · {asset.privilegeOrCriticality}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Evidence Table */}
        {det.evidence.length > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowEvidence((v) => !v)}
              className="flex items-center justify-between w-full text-left text-xs font-medium text-[#58526E] hover:text-[#1E1B2E] cursor-pointer mb-2"
            >
              <span>Evidence & Source Findings ({det.evidence.length})</span>
              {showEvidence ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {showEvidence && (
              <div className="divide-y divide-[#EFEBF7] border-y border-[#EFEBF7]">
                {det.evidence.map((ev) => (
                  <div key={ev.id} className="py-3 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-[#1E1B2E]">{ev.finding}</span>
                      <span className={`text-xs font-medium shrink-0 ${verdictTextColor(ev.category)}`}>
                        {ev.category}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#58526E]">{ev.detail}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#78728F] tabular-nums">
                      <span>{ev.source}</span>
                      <span aria-hidden="true">·</span>
                      <span>Reliability: {ev.reliability}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.observedDate}</span>
                      {ev.isDemoData && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#3E31B0]">Demo Data</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Inert extracted indicators */}
        {det.extractedIndicators.length > 0 && (
          <div className="pt-1">
            <div className="text-xs font-medium text-[#58526E] mb-1.5">Extracted Indicators (Safe Text Only)</div>
            <div className="space-y-1 font-mono text-xs text-[#3D3752] break-all">
              {det.extractedIndicators.map((ind, idx) => (
                <div key={`${ind.kind}-${idx}`} className="flex items-start gap-2">
                  <span className="text-[#78728F] shrink-0 w-16">{ind.kind}:</span>
                  <span>{ind.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommended actions */}
        {det.recommendedActions.length > 0 && (
          <div className="pt-1">
            <div className="text-xs font-medium text-[#58526E] mb-2">Recommended Next Steps</div>
            <ul className="space-y-2">
              {det.recommendedActions.map((act) => (
                <li key={act.id} className="text-sm text-[#1E1B2E] flex items-start justify-between gap-4">
                  <div>
                    <span className="font-medium">{act.title}</span>
                    <span className="text-[#58526E]"> — {act.detail}</span>
                  </div>
                  <span className="text-xs text-[#78728F] shrink-0 whitespace-nowrap">{act.priority}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Checked sources footer */}
        <div className="pt-2 border-t border-[#EFEBF7] text-[11px] text-[#78728F]">
          Checked sources: {det.checkedSources.join(' · ')}
          {isSafeNoHit && (
            <span> · Note: No match does not guarantee absolute safety.</span>
          )}
        </div>
      </div>

      {/* Action bar */}
      <div className="px-6 py-3 bg-[#FAF9FD] border-t border-[#EFEBF7] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleDraftClick}
          disabled={busyAction !== null}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5B4CE6] text-white text-xs font-medium hover:bg-[#4B3CD1] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5" />
          {busyAction === 'report' ? 'Drafting…' : 'Draft Security Report'}
        </button>

        {mode === 'business' && !message.linkedIncidentId && det.evidence.length > 0 && (
          <button
            type="button"
            onClick={handleIncidentClick}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#D2CCE4] text-[#1E1B2E] text-xs font-medium hover:bg-[#F3F1FA] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {busyAction === 'incident' ? 'Saving…' : 'Track as Incident'}
          </button>
        )}

        {mode === 'business' && message.linkedIncidentId && (
          <button
            type="button"
            onClick={() => onOpenIncident(message.linkedIncidentId!)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#D2CCE4] text-[#3E31B0] text-xs font-medium hover:bg-[#F3F1FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open {message.linkedIncidentId}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[#58526E] hover:text-[#1E1B2E] hover:bg-[#ECE9F6] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-auto"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy Summary'}
        </button>
      </div>
    </div>
  );
}
