import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  ChevronUp,
  FileText,
  Globe,
  Mail,
  Paperclip,
  RotateCcw,
  SearchCheck,
  ShieldAlert,
} from 'lucide-react';
import type {
  ChatMessage,
  CheckType,
  CompanyProfile,
  IncidentRecord,
  InvestigationRecord,
  UserMode,
} from '../types/cybersathi.ts';
import { InvestigationCard } from './InvestigationCard.tsx';
import { formatShortDate, verdictTextColor } from './SeverityText.tsx';

interface ChatWorkspaceProps {
  mode: UserMode;
  company: CompanyProfile;
  openIncidentsCount: number;
  criticalIncidentsCount: number;
  activeInvestigation: InvestigationRecord | null;
  recentInvestigations: InvestigationRecord[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmitQuery: (params: {
    message: string;
    pastedContent?: string;
    checkType?: CheckType;
  }) => Promise<void>;
  onSelectInvestigation: (inv: InvestigationRecord) => void;
  onStartNewChat: () => void;
  onDraftReport: (msg: ChatMessage) => Promise<void>;
  onCreateIncident: (msg: ChatMessage) => Promise<void>;
  onOpenIncident: (incidentId: string) => void;
  onNavigateSection: (section: 'incidents' | 'assets' | 'history') => void;
  incidents: IncidentRecord[];
}

const SUGGESTED_ACTIONS: Array<{
  label: string;
  checkType: CheckType;
  personalPrompt: string;
  businessPrompt: string;
  openPaste?: boolean;
  icon: typeof Mail;
}> = [
  {
    label: 'Check Email',
    checkType: 'email_analysis',
    personalPrompt: 'Is this email genuine or phishing?',
    businessPrompt: 'Analyse this suspicious email sent to our employee.',
    openPaste: true,
    icon: Mail,
  },
  {
    label: 'Scan Website',
    checkType: 'url_scan',
    personalPrompt: 'Is this website safe? https://paytm-kyc-verify-now.xyz/update',
    businessPrompt: 'Scan this suspicious link: https://demotech-secure-login.com/sso',
    icon: Globe,
  },
  {
    label: 'Check Domain',
    checkType: 'domain_impersonation',
    personalPrompt: 'Check if micros0ft-account-alert.click looks like a fake website.',
    businessPrompt: 'Is our company demotech.com being impersonated by lookalike domains?',
    icon: SearchCheck,
  },
  {
    label: 'Check Exposure',
    checkType: 'exposure_lookup',
    personalPrompt: 'Has student.demo@example.com appeared in any known breach record?',
    businessPrompt: 'Check if admin.rajesh@demotech.com or our employee accounts are exposed.',
    icon: ShieldAlert,
  },
  {
    label: 'Generate Report',
    checkType: 'report_request',
    personalPrompt: 'Help me prepare a clear summary of a phishing message to report.',
    businessPrompt: 'Which of our assets have the highest risk and what should our team prioritise?',
    icon: FileText,
  },
];

interface SampleExample {
  label: string;
  prompt: string;
  type: CheckType;
  pastedContent?: string;
}

const PERSONAL_EXAMPLES: SampleExample[] = [
  {
    label: 'Check a suspicious KYC link',
    prompt: 'Is this website safe? https://paytm-kyc-verify-now.xyz/update',
    type: 'url_scan',
  },
  {
    label: 'Demo personal breach lookup',
    prompt: 'Has student.demo@example.com been exposed in a breach?',
    type: 'exposure_lookup',
  },
  {
    label: 'Inspect a scam message',
    prompt: 'Is this WhatsApp message a scam? "Urgent! Your bank account will be blocked today. Click http://claim-free-prize-win.top to share OTP."',
    type: 'email_analysis',
  },
];

const BUSINESS_EXAMPLES: SampleExample[] = [
  {
    label: 'Check duplicate admin exposure',
    prompt: 'Has admin.rajesh@demotech.com appeared in any breach or exposure records?',
    type: 'exposure_lookup',
  },
  {
    label: 'Scan impersonation domain',
    prompt: 'Check if our company demotech.com is being impersonated.',
    type: 'domain_impersonation',
  },
  {
    label: 'Inspect employee phishing email',
    prompt: 'Analyse this suspicious email sent to rohan.sharma@demotech.com',
    pastedContent:
      'From: IT Support <support@demotech-secure-login.com>\nReply-To: verify@claim-free-prize-win.top\nSubject: Urgent: Password expired — action required\nAuthentication-Results: spf=fail; dkim=fail; dmarc=fail\n\nPlease verify your account immediately at https://demotech-secure-login.com/reset',
    type: 'email_analysis',
  },
];

export function ChatWorkspace({
  mode,
  company,
  openIncidentsCount,
  criticalIncidentsCount,
  activeInvestigation,
  recentInvestigations,
  isSubmitting,
  errorMessage,
  onSubmitQuery,
  onSelectInvestigation,
  onStartNewChat,
  onDraftReport,
  onCreateIncident,
  onOpenIncident,
  onNavigateSection,
}: ChatWorkspaceProps) {
  const [query, setQuery] = useState('');
  const [pastedContent, setPastedContent] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [selectedActionType, setSelectedActionType] = useState<CheckType | undefined>(undefined);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (activeInvestigation && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeInvestigation?.messages.length, isSubmitting]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!query.trim() && !pastedContent.trim()) || isSubmitting) return;
    const msg = query.trim();
    const pasted = pastedContent.trim();
    const type = selectedActionType;
    setQuery('');
    setPastedContent('');
    setShowPasteBox(false);
    setSelectedActionType(undefined);
    await onSubmitQuery({ message: msg, pastedContent: pasted || undefined, checkType: type });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const applySuggestedAction = (action: (typeof SUGGESTED_ACTIONS)[number]) => {
    setSelectedActionType(action.checkType);
    setQuery(mode === 'personal' ? action.personalPrompt : action.businessPrompt);
    if (action.openPaste) {
      setShowPasteBox(true);
    }
    inputRef.current?.focus();
  };

  const examples = mode === 'personal' ? PERSONAL_EXAMPLES : BUSINESS_EXAMPLES;
  const hasConversation = Boolean(activeInvestigation && activeInvestigation.messages.length > 0);

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-4rem)] max-w-[920px] mx-auto w-full px-4 sm:px-6 lg:px-8">
      {!hasConversation ? (
        <div className="flex-1 flex flex-col justify-center py-10 sm:py-14">
          {/* Calm centered focal anchor */}
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h1
              className="text-[28px] sm:text-[38px] font-semibold tracking-tight text-[#1E1B2E] leading-[1.18]"
              style={{ textWrap: 'balance' }}
            >
              {mode === 'personal'
                ? 'How can I help keep you safe online today?'
                : `Investigate threats for ${company.name}`}
            </h1>
            <p className="mt-3 text-[15px] text-[#58526E] leading-relaxed">
              {mode === 'personal'
                ? 'Check suspicious emails, links, or breach exposure in simple, everyday language.'
                : 'One conversational assistant for asset-aware exposure checks, phishing analysis, risk scoring, and report drafting.'}
            </p>
          </div>

          {/* Primary AI Search / Chat Composer */}
          <form onSubmit={handleSubmit} className="w-full max-w-[780px] mx-auto">
            <div className="rounded-3xl bg-white border border-[#DCD6EC] shadow-[0_6px_28px_-14px_rgba(91,76,230,0.18)] focus-within:border-[#5B4CE6] focus-within:ring-2 focus-within:ring-[#5B4CE6]/15 transition-all">
              <div className="px-5 pt-4 pb-2">
                <textarea
                  ref={inputRef}
                  rows={2}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything about your cybersecurity..."
                  aria-label="Ask anything about your cybersecurity"
                  className="w-full resize-none bg-transparent text-[15px] text-[#1E1B2E] placeholder:text-[#8C85A3] focus:outline-none leading-relaxed"
                />
              </div>

              {showPasteBox && (
                <div className="px-5 pb-3 pt-1">
                  <div className="rounded-2xl bg-[#FAF9FD] border border-[#E5E1F0] p-3">
                    <div className="flex items-center justify-between text-xs text-[#58526E] mb-1.5">
                      <span>Paste email text, headers (SPF / DKIM / DMARC), or suspicious message</span>
                      <button
                        type="button"
                        onClick={() => setShowPasteBox(false)}
                        className="text-[#5B4CE6] hover:underline cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>
                    <textarea
                      rows={4}
                      value={pastedContent}
                      onChange={(e) => setPastedContent(e.target.value)}
                      placeholder="From: ...&#10;Reply-To: ...&#10;Authentication-Results: spf=fail; dkim=fail; dmarc=fail"
                      className="w-full resize-y bg-transparent font-mono text-xs text-[#1E1B2E] placeholder:text-[#9A94B0] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="px-4 pb-3.5 pt-1 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPasteBox((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#58526E] hover:bg-[#F3F1FA] hover:text-[#1E1B2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>{showPasteBox ? 'Email / Headers attached' : 'Paste email or headers'}</span>
                  </button>
                  {selectedActionType && (
                    <span className="text-xs text-[#5B4CE6] font-medium whitespace-nowrap hidden sm:inline">
                      {selectedActionType.replace(/_/g, ' ')}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={(!query.trim() && !pastedContent.trim()) || isSubmitting}
                  aria-label="Send message"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#5B4CE6] text-white text-sm font-medium hover:bg-[#4B3CD1] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isSubmitting ? 'Checking…' : 'Send'}</span>
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>

            {errorMessage && (
              <p className="mt-3 text-center text-xs text-[#B42318]">{errorMessage}</p>
            )}

            {/* 5 Suggested Action Buttons */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {SUGGESTED_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => applySuggestedAction(action)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E5E1F0] text-xs font-medium text-[#3D3752] hover:border-[#B9AFE3] hover:bg-[#F7F5FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#5B4CE6]" />
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
          </form>

          {/* Quiet Business Summary Strip (only in Business Mode) */}
          {mode === 'business' && (
            <div className="mt-9 max-w-[780px] mx-auto w-full border-t border-[#E5E1F0] pt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-[#58526E]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                <span className="font-medium text-[#1E1B2E]">{company.name}</span>
                <span aria-hidden="true">·</span>
                <span>{company.employeeCount} employees</span>
                <span aria-hidden="true">·</span>
                <span>{company.adminCount} admins</span>
                <span aria-hidden="true">·</span>
                <span>{company.domains.length} domains</span>
                <span aria-hidden="true">·</span>
                <span className={criticalIncidentsCount > 0 ? 'text-[#B42318] font-medium' : ''}>
                  {openIncidentsCount} open incidents ({criticalIncidentsCount} critical)
                </span>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigateSection('incidents')}
                  className="text-[#5B4CE6] hover:underline font-medium whitespace-nowrap cursor-pointer"
                >
                  View incidents
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('assets')}
                  className="text-[#58526E] hover:text-[#1E1B2E] font-medium whitespace-nowrap cursor-pointer"
                >
                  Manage assets
                </button>
              </div>
            </div>
          )}

          {/* Try these examples + Recent checks */}
          <div className="mt-10 max-w-[780px] mx-auto w-full grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xs font-medium text-[#78728F] mb-3">
                {mode === 'personal' ? 'Try a sample personal check' : 'Try a DemoTech investigation'}
              </h2>
              <div className="divide-y divide-[#EAE6F3]">
                {examples.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      void onSubmitQuery({
                        message: ex.prompt,
                        pastedContent: ex.pastedContent,
                        checkType: ex.type,
                      });
                    }}
                    className="w-full py-2.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <span className="text-sm text-[#2C2740] group-hover:text-[#5B4CE6] transition-colors truncate">
                      {ex.label}
                    </span>
                    <ArrowUp className="w-3.5 h-3.5 rotate-45 text-[#9A94B0] group-hover:text-[#5B4CE6] shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-medium text-[#78728F]">Recent history</h2>
                {recentInvestigations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection('history')}
                    className="text-xs text-[#5B4CE6] hover:underline cursor-pointer"
                  >
                    See all
                  </button>
                )}
              </div>
              {recentInvestigations.length === 0 ? (
                <p className="text-sm text-[#78728F] py-2">
                  Your recent {mode} investigations will appear here.
                </p>
              ) : (
                <div className="divide-y divide-[#EAE6F3]">
                  {recentInvestigations.slice(0, 3).map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => onSelectInvestigation(inv)}
                      className="w-full py-2.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm text-[#2C2740] group-hover:text-[#5B4CE6] transition-colors truncate">
                          {inv.title}
                        </div>
                        <div className="text-[11px] text-[#78728F] flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <span className={verdictTextColor(inv.verdictCategory)}>
                            {inv.riskLevel ? `${inv.riskLevel} (${inv.riskScore})` : inv.verdictCategory === 'No Known Threat Detected in Checked Sources' ? 'No match' : inv.verdictCategory}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDate(inv.updatedAt)}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <p className="mt-10 text-center text-[11px] text-[#8C85A3] max-w-xl mx-auto leading-relaxed">
            Never enter real passwords or private keys. Exposure lookups in this prototype use clearly labeled synthetic demonstration records.
          </p>
        </div>
      ) : (
        /* Active conversation stream */
        <div className="flex-1 flex flex-col py-6">
          <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#EAE6F3]">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#1E1B2E] truncate">
                {activeInvestigation?.title}
              </h2>
              <p className="text-xs text-[#78728F] tabular-nums">
                {mode === 'personal' ? 'Personal Mode' : `${company.name} · Business Mode`} · Started{' '}
                {formatShortDate(activeInvestigation!.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={onStartNewChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E1F0] text-xs font-medium text-[#3D3752] hover:bg-[#F3F1FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Check</span>
            </button>
          </div>

          <div className="flex-1 space-y-6 pb-6">
            {activeInvestigation?.messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[82%] rounded-2xl bg-[#EFEBFD] text-[#1E1B2E] px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="max-w-[96%]">
                  <InvestigationCard
                    message={msg}
                    mode={mode}
                    onDraftReport={onDraftReport}
                    onCreateIncident={onCreateIncident}
                    onOpenIncident={onOpenIncident}
                  />
                </div>
              )
            )}

            {isSubmitting && (
              <div className="rounded-2xl bg-white border border-[#E5E1F0] px-6 py-5 space-y-2.5 animate-pulse">
                <div className="h-3 w-36 rounded bg-[#ECE9F6]" />
                <div className="h-5 w-64 rounded bg-[#ECE9F6]" />
                <div className="h-3 w-full rounded bg-[#F3F1FA]" />
                <div className="h-3 w-4/5 rounded bg-[#F3F1FA]" />
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Sticky follow-up composer */}
          <form onSubmit={handleSubmit} className="sticky bottom-0 pt-2 pb-4 bg-gradient-to-t from-[#FAF9FD] via-[#FAF9FD] to-transparent">
            <div className="rounded-2xl bg-white border border-[#DCD6EC] shadow-[0_4px_20px_-10px_rgba(30,27,46,0.12)] focus-within:border-[#5B4CE6] transition-colors">
              {showPasteBox && (
                <div className="px-4 pt-3 pb-1">
                  <textarea
                    rows={3}
                    value={pastedContent}
                    onChange={(e) => setPastedContent(e.target.value)}
                    placeholder="Paste email headers or suspicious content..."
                    className="w-full resize-y rounded-xl bg-[#FAF9FD] border border-[#E5E1F0] p-2.5 font-mono text-xs text-[#1E1B2E] focus:outline-none"
                  />
                </div>
              )}
              <div className="flex items-end gap-2 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => setShowPasteBox((v) => !v)}
                  aria-label="Toggle pasted email headers"
                  title="Paste email or headers"
                  className="p-2 rounded-lg text-[#58526E] hover:bg-[#F3F1FA] hover:text-[#1E1B2E] shrink-0 cursor-pointer"
                >
                  {showPasteBox ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>
                <textarea
                  rows={1}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a follow-up question or paste another URL/email..."
                  className="flex-1 resize-none bg-transparent py-1.5 text-[15px] text-[#1E1B2E] placeholder:text-[#8C85A3] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={(!query.trim() && !pastedContent.trim()) || isSubmitting}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl bg-[#5B4CE6] text-white text-xs font-medium hover:bg-[#4B3CD1] disabled:opacity-45 shrink-0 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
            {errorMessage && (
              <p className="mt-2 text-xs text-[#B42318]">{errorMessage}</p>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
