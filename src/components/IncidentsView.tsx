import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, FileText, Layers, Search } from 'lucide-react';
import type { AuditLogEntry, IncidentRecord, IncidentStatus } from '../types/cybersathi.ts';
import { formatDateTime, formatShortDate, riskTextColor, statusTextColor } from './SeverityText.tsx';

interface IncidentsViewProps {
  incidents: IncidentRecord[];
  auditLogs: AuditLogEntry[];
  selectedIncidentId: string | null;
  onSelectIncident: (id: string | null) => void;
  onUpdateStatus: (id: string, status: IncidentStatus) => Promise<void>;
  onToggleAction: (incident: IncidentRecord, actionText: string) => Promise<void>;
  onDraftReportFromIncident: (incident: IncidentRecord) => Promise<void>;
}

const ALL_STATUSES: Array<'All' | IncidentStatus> = [
  'All',
  'New',
  'Under Investigation',
  'Action Required',
  'Containment in Progress',
  'Resolved',
];

export function IncidentsView({
  incidents,
  auditLogs,
  selectedIncidentId,
  onSelectIncident,
  onUpdateStatus,
  onToggleAction,
  onDraftReportFromIncident,
}: IncidentsViewProps) {
  const [filterStatus, setFilterStatus] = useState<'All' | IncidentStatus>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [busyReport, setBusyReport] = useState(false);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return incidents
      .filter((inc) => (filterStatus === 'All' ? true : inc.status === filterStatus))
      .filter((inc) =>
        q
          ? `${inc.id} ${inc.title} ${inc.affectedAsset} ${inc.threatType}`.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => b.riskScore - a.riskScore);
  }, [incidents, filterStatus, searchTerm]);

  const activeIncident = useMemo(
    () =>
      incidents.find((inc) => inc.id === selectedIncidentId) ??
      filtered[0] ??
      null,
    [incidents, selectedIncidentId, filtered]
  );

  const openCount = incidents.filter((i) => i.status !== 'Resolved').length;
  const mergedDuplicates = incidents.reduce((sum, i) => sum + Math.max(0, i.duplicateCount - 1), 0);

  return (
    <div className="max-w-[1160px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE6F3] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1E1B2E]">Incident Tracking</h1>
          <p className="mt-1 text-sm text-[#58526E]">
            Track correlated threats from detection to resolution. Actions below are simulated for prototype evaluation.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#58526E] tabular-nums">
          <span>{openCount} open</span>
          <span aria-hidden="true">·</span>
          <span>{incidents.filter((i) => i.riskLevel === 'Critical' && i.status !== 'Resolved').length} critical</span>
          <span aria-hidden="true">·</span>
          <span>{mergedDuplicates} duplicate(s) merged</span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F2EFFA] w-fit">
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterStatus === st
                  ? 'bg-white text-[#1E1B2E] shadow-xs'
                  : 'text-[#58526E] hover:text-[#1E1B2E]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#8C85A3] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search incident or asset..."
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-[#E5E1F0] text-sm text-[#1E1B2E] placeholder:text-[#8C85A3] focus:outline-none focus:border-[#5B4CE6]"
          />
        </div>
      </div>

      {/* Split view: Compact table + Detail inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E5E1F0] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#78728F]">
              No incidents match this filter.
            </div>
          ) : (
            <div className="divide-y divide-[#EFEBF7]">
              {filtered.map((inc) => {
                const selected = activeIncident?.id === inc.id;
                return (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => onSelectIncident(inc.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      selected ? 'bg-[#F5F2FD]' : 'hover:bg-[#FAF9FD]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums mb-1">
                      <span className="font-mono text-[#78728F]">{inc.id}</span>
                      <span className={`font-semibold ${riskTextColor(inc.riskLevel)}`}>
                        {inc.riskScore}/100 · {inc.riskLevel}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#1E1B2E] leading-snug">
                      {inc.title}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#78728F]">
                      <span className={`font-medium ${statusTextColor(inc.status)}`}>{inc.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{inc.threatType}</span>
                      {inc.duplicateCount > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#3E31B0]">{inc.duplicateCount} merged</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-7 space-y-6">
          {activeIncident ? (
            <div className="rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEBF7] pb-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#78728F] tabular-nums">
                    <span className="font-mono">{activeIncident.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>Detected {formatShortDate(activeIncident.detectedAt)}</span>
                    {activeIncident.isDemoData && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#3E31B0]">Synthetic Demo Data</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-xl font-semibold tracking-tight text-[#1E1B2E]">
                    {activeIncident.title}
                  </h2>
                  <p className="text-sm text-[#58526E]">
                    Affected: <span className="font-medium text-[#1E1B2E]">{activeIncident.affectedAsset}</span>
                    {activeIncident.affectedAccountPrivilege ? ` (${activeIncident.affectedAccountPrivilege})` : ''}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className={`font-mono text-3xl font-semibold tabular-nums leading-none ${riskTextColor(activeIncident.riskLevel)}`}>
                    {activeIncident.riskScore}
                  </div>
                  <div className={`text-xs font-medium mt-1 ${riskTextColor(activeIncident.riskLevel)}`}>
                    {activeIncident.riskLevel} (prototype score)
                  </div>
                </div>
              </div>

              {/* Status selector */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs font-medium text-[#58526E]">
                  <span>Lifecycle status</span>
                  <select
                    value={activeIncident.status}
                    onChange={(e) => void onUpdateStatus(activeIncident.id, e.target.value as IncidentStatus)}
                    className="h-9 px-3 rounded-lg bg-[#FAF9FD] border border-[#D2CCE4] text-sm font-medium text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6] cursor-pointer"
                  >
                    {ALL_STATUSES.filter((s) => s !== 'All').map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  disabled={busyReport}
                  onClick={async () => {
                    setBusyReport(true);
                    try {
                      await onDraftReportFromIncident(activeIncident);
                    } finally {
                      setBusyReport(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5B4CE6] text-white text-xs font-medium hover:bg-[#4B3CD1] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {busyReport ? 'Drafting…' : 'Draft Report Email'}
                </button>
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-[#2C2740]">
                <div>
                  <div className="text-xs font-medium text-[#78728F] mb-1">Summary</div>
                  <p>{activeIncident.summary}</p>
                </div>
                <div>
                  <div className="text-xs font-medium text-[#78728F] mb-1">Evidence & Correlation</div>
                  <p className="text-[#58526E]">{activeIncident.evidenceSummary}</p>
                  {activeIncident.duplicateCount > 1 && (
                    <div className="mt-2 rounded-xl bg-[#F5F2FD] px-3.5 py-2.5 text-xs text-[#3E31B0] flex items-start gap-2">
                      <Layers className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Correlated {activeIncident.duplicateCount} duplicate records across{' '}
                        {activeIncident.sources.join(' and ')}.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Response actions checklist */}
              <div className="pt-2 border-t border-[#EFEBF7]">
                <div className="text-xs font-medium text-[#78728F] mb-2.5">
                  Recommended Response Actions ({activeIncident.completedActions.length}/{activeIncident.recommendedActions.length} completed)
                </div>
                <div className="space-y-2">
                  {activeIncident.recommendedActions.map((act) => {
                    const done = activeIncident.completedActions.includes(act);
                    return (
                      <button
                        key={act}
                        type="button"
                        onClick={() => void onToggleAction(activeIncident, act)}
                        className="w-full text-left flex items-start gap-2.5 py-1.5 group cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#B8B1CE] group-hover:text-[#5B4CE6] shrink-0 mt-0.5" />
                        )}
                        <span className={`text-sm ${done ? 'line-through text-[#78728F]' : 'text-[#1E1B2E]'}`}>
                          {act}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          {/* Recent Audit Trail */}
          <div className="rounded-2xl bg-white border border-[#E5E1F0] p-5">
            <h3 className="text-sm font-semibold text-[#1E1B2E] mb-3">Recent Audit Log</h3>
            <div className="divide-y divide-[#EFEBF7]">
              {auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <div className="text-[#2C2740]">
                    <span className="font-medium">{log.actor}</span> — {log.action}{' '}
                    <span className="font-mono text-[#5B4CE6]">{log.target}</span>
                  </div>
                  <span className="text-[#78728F] tabular-nums">{formatDateTime(log.timestamp)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
