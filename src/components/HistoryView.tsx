import { useState } from 'react';
import { ArrowUpRight, Search, Trash2 } from 'lucide-react';
import type { InvestigationRecord, UserMode } from '../types/cybersathi.ts';
import { formatDateTime, riskTextColor, verdictTextColor } from './SeverityText.tsx';

interface HistoryViewProps {
  investigations: InvestigationRecord[];
  mode: UserMode;
  onOpenInvestigation: (inv: InvestigationRecord) => void;
  onDeleteInvestigation: (id: string) => Promise<void>;
}

export function HistoryView({
  investigations,
  mode,
  onOpenInvestigation,
  onDeleteInvestigation,
}: HistoryViewProps) {
  const [filterScope, setFilterScope] = useState<'current' | 'all'>('current');
  const [search, setSearch] = useState('');

  const rows = investigations
    .filter((inv) => (filterScope === 'current' ? inv.mode === mode : true))
    .filter((inv) =>
      search.trim()
        ? `${inv.title} ${inv.checkType} ${inv.verdictCategory}`.toLowerCase().includes(search.trim().toLowerCase())
        : true
    );

  return (
    <div className="max-w-[1040px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-[#EAE6F3] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1E1B2E]">Investigation History</h1>
        <p className="mt-1 text-sm text-[#58526E]">
          Reopen previous checks, review evidence sources, or draft follow-up reports.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F2EFFA] w-fit">
          <button
            type="button"
            onClick={() => setFilterScope('current')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              filterScope === 'current' ? 'bg-white text-[#1E1B2E] shadow-xs' : 'text-[#58526E]'
            }`}
          >
            {mode === 'personal' ? 'Personal Mode' : 'Business Mode'}
          </button>
          <button
            type="button"
            onClick={() => setFilterScope('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              filterScope === 'all' ? 'bg-white text-[#1E1B2E] shadow-xs' : 'text-[#58526E]'
            }`}
          >
            All Modes
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#8C85A3] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search history..."
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-[#E5E1F0] text-sm focus:outline-none focus:border-[#5B4CE6]"
          />
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-[#E5E1F0] overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#78728F]">
            No investigations recorded yet. Run a check from Home to get started.
          </div>
        ) : (
          <div className="divide-y divide-[#EFEBF7]">
            {rows.map((inv) => (
              <div
                key={inv.id}
                className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF9FD] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenInvestigation(inv)}
                  className="text-left min-w-0 flex-1 cursor-pointer group"
                >
                  <div className="flex items-center gap-2 text-sm font-medium text-[#1E1B2E] group-hover:text-[#5B4CE6] transition-colors">
                    <span className="truncate">{inv.title}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 shrink-0" />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#78728F] tabular-nums">
                    <span>{inv.mode === 'personal' ? 'Personal' : 'Business'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{inv.checkType.replace(/_/g, ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className={verdictTextColor(inv.verdictCategory)}>
                      {inv.verdictCategory === 'No Known Threat Detected in Checked Sources'
                        ? 'No threat in checked sources'
                        : inv.verdictCategory}
                    </span>
                    {inv.riskScore !== null && inv.riskLevel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={riskTextColor(inv.riskLevel)}>
                          {inv.riskScore}/100 ({inv.riskLevel})
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatDateTime(inv.updatedAt)}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void onDeleteInvestigation(inv.id)}
                  aria-label={`Delete ${inv.title}`}
                  className="p-2 rounded-lg text-[#78728F] hover:text-[#B42318] hover:bg-[#FDECEC] shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
