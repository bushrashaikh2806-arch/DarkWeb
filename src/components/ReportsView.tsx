import { useEffect, useState } from 'react';
import { Check, Copy, Plus } from 'lucide-react';
import type { ReportRecord, UserMode } from '../types/cybersathi.ts';
import { formatShortDate, riskTextColor } from './SeverityText.tsx';

interface ReportsViewProps {
  reports: ReportRecord[];
  mode: UserMode;
  selectedReportId: string | null;
  onSelectReport: (id: string | null) => void;
  onUpdateReport: (id: string, patch: Partial<Pick<ReportRecord, 'body' | 'recipient' | 'status'>>) => Promise<void>;
  onCreateBlankDraft: () => Promise<void>;
}

export function ReportsView({
  reports,
  mode,
  selectedReportId,
  onSelectReport,
  onUpdateReport,
  onCreateBlankDraft,
}: ReportsViewProps) {
  const modeReports = reports.filter((r) => (mode === 'business' ? true : r.mode === 'personal'));
  const active =
    reports.find((r) => r.id === selectedReportId) ??
    modeReports[0] ??
    null;

  const [draftBody, setDraftBody] = useState(active?.body ?? '');
  const [recipient, setRecipient] = useState(active?.recipient ?? '');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraftBody(active?.body ?? '');
    setRecipient(active?.recipient ?? '');
  }, [active?.id, active?.body, active?.recipient]);

  const handleSave = async (status?: ReportRecord['status']) => {
    if (!active) return;
    setSaving(true);
    try {
      await onUpdateReport(active.id, {
        body: draftBody,
        recipient,
        status: status ?? active.status,
      });
      setNotice(
        status === 'Approved (Simulated Send)'
          ? 'Approved for simulated delivery. No external email was sent.'
          : 'Report saved.'
      );
      setTimeout(() => setNotice(null), 2800);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftBody);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE6F3] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1E1B2E]">Security Reports & Email Drafts</h1>
          <p className="mt-1 text-sm text-[#58526E]">
            Always review and approve report drafts before sending externally. Delivery is simulated in this prototype.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onCreateBlankDraft()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B4CE6] text-white text-xs font-medium hover:bg-[#4B3CD1] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Report Draft
        </button>
      </div>

      {modeReports.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E5E1F0] p-10 text-center space-y-3">
          <p className="text-sm text-[#58526E]">
            No report drafts yet for {mode === 'personal' ? 'Personal Mode' : 'Business Mode'}. Run a check in Home and click “Draft Security Report”.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-2xl bg-white border border-[#E5E1F0] divide-y divide-[#EFEBF7] overflow-hidden">
            {modeReports.map((rpt) => (
              <button
                key={rpt.id}
                type="button"
                onClick={() => onSelectReport(rpt.id)}
                className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                  active?.id === rpt.id ? 'bg-[#F5F2FD]' : 'hover:bg-[#FAF9FD]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums mb-1">
                  <span className="font-mono text-[#78728F]">{rpt.id}</span>
                  <span className={riskTextColor(rpt.riskLevel)}>{rpt.riskLevel}</span>
                </div>
                <div className="text-sm font-medium text-[#1E1B2E] leading-snug">{rpt.title}</div>
                <div className="mt-1 text-[11px] text-[#78728F]">
                  {rpt.status} · {formatShortDate(rpt.createdAt)}
                </div>
              </button>
            ))}
          </div>

          {active && (
            <div className="lg:col-span-8 rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEBF7] pb-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#1E1B2E]">{active.title}</h2>
                  <div className="text-xs text-[#78728F]">
                    Status: <span className="font-medium text-[#1E1B2E]">{active.status}</span> · {active.threatType}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#58526E] hover:bg-[#F3F1FA] cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Draft'}
                </button>
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#58526E]">
                <span>Reporting destination / recipient</span>
                <input
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-[#D2CCE4] text-sm font-normal text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6]"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[#58526E]">
                <span>Editable report content</span>
                <textarea
                  rows={15}
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-[#D2CCE4] font-mono text-xs leading-relaxed text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6]"
                />
              </label>

              {notice && <p className="text-xs font-medium text-[#15803D]">{notice}</p>}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('Draft')}
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#D2CCE4] text-xs font-medium text-[#1E1B2E] hover:bg-[#F3F1FA] cursor-pointer"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('Reviewed')}
                  className="px-3.5 py-2 rounded-lg bg-[#EFEBFD] text-xs font-medium text-[#3E31B0] hover:bg-[#E4DDFB] cursor-pointer"
                >
                  Mark Reviewed
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('Approved (Simulated Send)')}
                  className="px-4 py-2 rounded-lg bg-[#5B4CE6] text-xs font-medium text-white hover:bg-[#4B3CD1] cursor-pointer ml-auto"
                >
                  Approve & Simulate Send
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
