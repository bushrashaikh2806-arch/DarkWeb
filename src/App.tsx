import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  Clock,
  FileText,
  Home,
  Info,
  Menu,
  Plus,
  Settings,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  ChatMessage,
  CheckType,
  CompanyProfile,
  IncidentRecord,
  IncidentStatus,
  InvestigationRecord,
  NavSection,
  ReportRecord,
  UserMode,
  UserProfile,
  WorkspaceSnapshot,
} from './types/cybersathi.ts';
import { ChatWorkspace } from './components/ChatWorkspace.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { IncidentsView } from './components/IncidentsView.tsx';
import { AssetsView } from './components/AssetsView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { AboutView } from './components/AboutView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { formatDateTime, riskTextColor } from './components/SeverityText.tsx';

function CyberSathiMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M12 2.5L4.5 5.8V11.6C4.5 16.4 7.7 20.6 12 22C16.3 20.6 19.5 16.4 19.5 11.6V5.8L12 2.5Z"
        fill="#EFEBFD"
        stroke="#5B4CE6"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M9 12.2L11.1 14.3L15.4 9.8"
        stroke="#5B4CE6"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<UserMode>('personal');
  const [section, setSection] = useState<NavSection>('home');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [activeInvestigationId, setActiveInvestigationId] = useState<string | null>(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Unable to load workspace');
      const data = (await res.json()) as WorkspaceSnapshot;
      setWorkspace(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const handleModeSwitch = (nextMode: UserMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setActiveInvestigationId(null);
    setChatError(null);
    if (nextMode === 'personal' && (section === 'incidents' || section === 'assets')) {
      setSection('home');
    }
  };

  const handleSubmitQuery = async (params: {
    message: string;
    pastedContent?: string;
    checkType?: CheckType;
  }) => {
    setIsSubmitting(true);
    setChatError(null);
    try {
      const res = await fetch('/api/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          message: params.message,
          pastedContent: params.pastedContent,
          checkType: params.checkType,
          investigationId: activeInvestigationId ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data?.error || 'Could not run check.');
        return;
      }
      const updatedInv = data.investigation as InvestigationRecord;
      setWorkspace((prev) => {
        if (!prev) return prev;
        const others = prev.investigations.filter((i) => i.id !== updatedInv.id);
        return { ...prev, investigations: [updatedInv, ...others] };
      });
      setActiveInvestigationId(updatedInv.id);
      setSection('home');
    } catch {
      setChatError('Connection issue while running security check. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDraftReportFromMessage = async (msg: ChatMessage) => {
    if (!workspace || !msg.detection) return;
    const det = msg.detection;
    const res = await fetch('/api/reports/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        targetName:
          mode === 'business'
            ? det.matchedAssets[0]?.name || workspace.company.name
            : workspace.personalProfile.email,
        recipient:
          mode === 'business'
            ? 'IT Administration & Security Lead'
            : 'Personal Reference',
        threatType: det.verdictTitle,
        riskLevel: det.riskLevel ?? 'Informational',
        evidenceSummary:
          det.evidence.map((e) => `- ${e.source}: ${e.finding}`).join('\n') || det.summary,
        recommendedActions: det.recommendedActions.map((a) => `${a.title}: ${a.detail}`),
        linkedIncidentId: msg.linkedIncidentId,
      }),
    });
    if (!res.ok) {
      showToast('Could not draft report.');
      return;
    }
    const data = await res.json();
    const newReport = data.report as ReportRecord;
    setWorkspace((prev) =>
      prev ? { ...prev, reports: [newReport, ...prev.reports] } : prev
    );
    setSelectedReportId(newReport.id);
    setSection('reports');
    showToast('Draft report ready for your review.');
  };

  const handleDraftReportFromIncident = async (incident: IncidentRecord) => {
    const res = await fetch('/api/reports/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'business',
        targetName: incident.affectedAsset,
        recipient: 'IT Administration & Executive Leadership',
        threatType: `${incident.threatType} (${incident.id})`,
        riskLevel: incident.riskLevel,
        evidenceSummary: incident.evidenceSummary,
        recommendedActions: incident.recommendedActions,
        linkedIncidentId: incident.id,
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    const newReport = data.report as ReportRecord;
    setWorkspace((prev) =>
      prev ? { ...prev, reports: [newReport, ...prev.reports] } : prev
    );
    setSelectedReportId(newReport.id);
    setSection('reports');
    showToast(`Report drafted for ${incident.id}.`);
  };

  const handleCreateIncidentFromMessage = async (msg: ChatMessage) => {
    if (!msg.detection || !workspace) return;
    const det = msg.detection;
    const primaryAsset =
      det.matchedAssets[0]?.name || workspace.company.domains[0]?.domain || 'Company Asset';
    const res = await fetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: det.verdictTitle,
        threatType: det.checkType.replace(/_/g, ' '),
        affectedAsset: primaryAsset,
        affectedAccountPrivilege: det.matchedAssets[0]?.privilegeOrCriticality,
        riskScore: det.riskScore ?? 45,
        fingerprint: det.duplicateGroup?.fingerprint,
        sources: det.checkedSources,
        summary: msg.aiExplanation || det.summary,
        evidenceSummary: det.evidence.map((e) => `${e.source}: ${e.finding}`).join(' | '),
        recommendedActions: det.recommendedActions.map((a) => a.title),
        isDemoData: det.containsDemoData,
        linkedInvestigationId: activeInvestigationId ?? undefined,
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    const inc = data.incident as IncidentRecord;
    await fetchState();
    setSelectedIncidentId(inc.id);
    setSection('incidents');
    showToast(
      data.deduplicated
        ? `Duplicate merged into existing incident ${inc.id}.`
        : `Created incident ${inc.id}.`
    );
  };

  const handleUpdateIncidentStatus = async (id: string, status: IncidentStatus) => {
    const res = await fetch(`/api/incidents/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return;
    await fetchState();
    showToast(`Status updated to ${status}.`);
  };

  const handleToggleIncidentAction = async (incident: IncidentRecord, actionText: string) => {
    const exists = incident.completedActions.includes(actionText);
    const nextCompleted = exists
      ? incident.completedActions.filter((a) => a !== actionText)
      : [...incident.completedActions, actionText];
    const res = await fetch(`/api/incidents/${encodeURIComponent(incident.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completedActions: nextCompleted }),
    });
    if (!res.ok) return;
    await fetchState();
  };

  const handleSaveCompany = async (updated: CompanyProfile) => {
    const res = await fetch('/api/company', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (!res.ok) return;
    const data = await res.json();
    setWorkspace((prev) => (prev ? { ...prev, company: data.company } : prev));
  };

  const handleUpdateReport = async (
    id: string,
    patch: Partial<Pick<ReportRecord, 'body' | 'recipient' | 'status'>>
  ) => {
    const res = await fetch(`/api/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return;
    await fetchState();
  };

  const handleCreateBlankDraft = async () => {
    if (!workspace) return;
    const res = await fetch('/api/reports/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        targetName: mode === 'business' ? workspace.company.name : workspace.personalProfile.name,
        recipient: mode === 'business' ? 'IT Administration' : 'Personal Reference',
        threatType: 'Manual Security Summary',
        riskLevel: 'Informational',
        evidenceSummary: 'Add verified findings from your investigation before approving.',
        recommendedActions: ['Verify evidence', 'Notify relevant stakeholders'],
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    const newReport = data.report as ReportRecord;
    setWorkspace((prev) =>
      prev ? { ...prev, reports: [newReport, ...prev.reports] } : prev
    );
    setSelectedReportId(newReport.id);
  };

  const handleDeleteInvestigation = async (id: string) => {
    await fetch(`/api/investigations/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setWorkspace((prev) =>
      prev ? { ...prev, investigations: prev.investigations.filter((i) => i.id !== id) } : prev
    );
    if (activeInvestigationId === id) {
      setActiveInvestigationId(null);
    }
  };

  const handleUpdateProfile = async (targetMode: UserMode, patch: Partial<UserProfile>) => {
    const res = await fetch(`/api/profile/${targetMode}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return;
    const data = await res.json();
    setWorkspace((prev) => {
      if (!prev) return prev;
      return targetMode === 'personal'
        ? { ...prev, personalProfile: data.profile }
        : { ...prev, businessProfile: data.profile };
    });
  };

  const handleUpdateSettings = async (patch: Partial<AppSettings>) => {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return;
    const data = await res.json();
    setWorkspace((prev) => (prev ? { ...prev, settings: data.settings } : prev));
  };

  const handleMarkNotificationsRead = async () => {
    const res = await fetch('/api/notifications/read-all', { method: 'POST' });
    if (!res.ok) return;
    const data = await res.json();
    setWorkspace((prev) => (prev ? { ...prev, notifications: data.notifications } : prev));
  };

  const handleResetDemoData = async () => {
    const res = await fetch('/api/reset', { method: 'POST' });
    if (!res.ok) return;
    const data = (await res.json()) as WorkspaceSnapshot;
    setWorkspace(data);
    setActiveInvestigationId(null);
    setSelectedIncidentId(null);
    setSelectedReportId(null);
    showToast('Demonstration workspace restored.');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9FD] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-[#58526E]">
          <CyberSathiMark />
          <span>Loading CyberSathi AI…</span>
        </div>
      </div>
    );
  }

  if (loadError || !workspace) {
    return (
      <div className="min-h-screen bg-[#FAF9FD] flex items-center justify-center p-6">
        <div className="max-w-sm text-center space-y-3">
          <p className="text-sm text-[#B42318]">{loadError || 'Unable to reach CyberSathi AI server.'}</p>
          <button
            type="button"
            onClick={() => void fetchState()}
            className="px-4 py-2 rounded-xl bg-[#5B4CE6] text-white text-sm font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const activeProfile = mode === 'personal' ? workspace.personalProfile : workspace.businessProfile;
  const modeInvestigations = workspace.investigations.filter((i) => i.mode === mode);
  const activeInvestigation =
    workspace.investigations.find((i) => i.id === activeInvestigationId) ?? null;
  const openIncidents = workspace.incidents.filter((i) => i.status !== 'Resolved');
  const criticalIncidents = openIncidents.filter((i) => i.riskLevel === 'Critical');
  const unreadNotifs = workspace.notifications.filter((n) => !n.read).length;

  const navItems: Array<{ id: NavSection; label: string; icon: typeof Home; count?: number }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'history', label: 'History', icon: Clock },
    ...(mode === 'business'
      ? [
          {
            id: 'incidents' as NavSection,
            label: 'Incidents',
            icon: ShieldAlert,
            count: openIncidents.length,
          },
          { id: 'assets' as NavSection, label: 'Assets', icon: Building2 },
        ]
      : []),
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'about', label: 'About', icon: Info },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const sectionTitleMap: Record<NavSection, string> = {
    home: 'Home',
    history: 'History',
    incidents: 'Incidents',
    assets: 'Company Assets',
    reports: 'Reports',
    about: 'About',
    settings: 'Settings',
  };

  return (
    <div className="min-h-screen bg-[#FAF9FD] text-[#1E1B2E] flex">
      {/* Mobile sidebar backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-[#1E1B2E]/25 z-40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[252px] shrink-0 bg-white border-r border-[#E8E4F2] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#F1EEF7]">
          <button
            type="button"
            onClick={() => {
              setSection('home');
              setActiveInvestigationId(null);
              setMobileNavOpen(false);
            }}
            className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <CyberSathiMark />
            <span className="font-display text-[17px] font-bold tracking-tight text-[#1E1B2E]">
              CyberSathi AI
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-lg text-[#58526E] hover:bg-[#F3F1FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-4 pt-4 pb-2">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F3F1FA]" role="group" aria-label="Account mode">
            <button
              type="button"
              onClick={() => handleModeSwitch('personal')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'personal'
                  ? 'bg-white text-[#1E1B2E] shadow-xs'
                  : 'text-[#58526E] hover:text-[#1E1B2E]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Personal
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('business')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'business'
                  ? 'bg-white text-[#1E1B2E] shadow-xs'
                  : 'text-[#58526E] hover:text-[#1E1B2E]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Business
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#EFEBFD] text-[#3E31B0]'
                    : 'text-[#58526E] hover:bg-[#F6F4FB] hover:text-[#1E1B2E]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#5B4CE6]">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-[#F1EEF7]">
          <button
            type="button"
            onClick={() => {
              setSection('settings');
              setMobileNavOpen(false);
            }}
            className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#F6F4FB] transition-colors text-left cursor-pointer"
          >
            {activeProfile.avatarUrl ? (
              <img
                src={activeProfile.avatarUrl}
                alt={activeProfile.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover shrink-0 bg-[#EFEBFD]"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#EFEBFD] text-[#3E31B0] flex items-center justify-center text-xs font-semibold shrink-0">
                {activeProfile.name
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-medium text-[#1E1B2E] truncate">{activeProfile.name}</div>
              <div className="text-[11px] text-[#78728F] truncate">
                {mode === 'business' ? workspace.company.name : activeProfile.role}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#FAF9FD]/90 backdrop-blur-md border-b border-[#EAE6F3] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-[#58526E] hover:bg-[#ECE9F6] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#78728F] truncate whitespace-nowrap">
              <span>{mode === 'business' ? workspace.company.name : 'Personal Mode'}</span>
              <span className="mx-2 text-[#C8C2DC]">/</span>
              <span className="font-medium text-[#1E1B2E]">{sectionTitleMap[section]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifications"
              className="relative p-2 rounded-xl text-[#58526E] hover:bg-[#ECE9F6] hover:text-[#1E1B2E] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="sr-only">{unreadNotifs} unread notifications</span>
              )}
              {unreadNotifs > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#5B4CE6] text-white font-mono text-[10px] font-medium flex items-center justify-center tabular-nums">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('home');
                setActiveInvestigationId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B4CE6] text-white text-xs font-medium hover:bg-[#4B3CD1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Check</span>
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-[#E5E1F0] shadow-lg overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-[#EFEBF7] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1E1B2E]">Notifications</span>
                  <button
                    type="button"
                    onClick={() => void handleMarkNotificationsRead()}
                    className="text-xs text-[#5B4CE6] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-[#EFEBF7] max-h-72 overflow-y-auto">
                  {workspace.notifications.length === 0 ? (
                    <div className="p-4 text-xs text-[#78728F] text-center">No notifications.</div>
                  ) : (
                    workspace.notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (n.targetSection === 'incidents' && mode === 'personal') {
                            setMode('business');
                          }
                          setSection(n.targetSection);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-[#FAF9FD] cursor-pointer ${
                          !n.read ? 'bg-[#F8F6FE]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[#1E1B2E] truncate">{n.title}</span>
                          <span className={`shrink-0 ${riskTextColor(n.severity)}`}>{n.severity}</span>
                        </div>
                        <p className="text-[11px] text-[#58526E] mt-0.5 leading-snug">{n.detail}</p>
                        <div className="text-[10px] text-[#8C85A3] mt-1 tabular-nums">
                          {formatDateTime(n.timestamp)}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Quiet demo data notice when enabled */}
        {workspace.settings.showDemoBanner && section === 'home' && (
          <div className="px-4 sm:px-6 pt-3 max-w-[920px] mx-auto w-full">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#58526E] border-b border-[#EAE6F3] pb-2">
              <span>
                Hackathon prototype: Exposure lookups use clearly labeled synthetic demonstration records. No real leaked passwords are stored.
              </span>
              <button
                type="button"
                onClick={() => void handleUpdateSettings({ showDemoBanner: false })}
                className="text-[#5B4CE6] hover:underline whitespace-nowrap cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Active View */}
        <main className="flex-1">
          {section === 'home' && (
            <ChatWorkspace
              mode={mode}
              company={workspace.company}
              openIncidentsCount={openIncidents.length}
              criticalIncidentsCount={criticalIncidents.length}
              activeInvestigation={activeInvestigation}
              recentInvestigations={modeInvestigations}
              isSubmitting={isSubmitting}
              errorMessage={chatError}
              onSubmitQuery={handleSubmitQuery}
              onSelectInvestigation={(inv) => {
                setMode(inv.mode);
                setActiveInvestigationId(inv.id);
              }}
              onStartNewChat={() => setActiveInvestigationId(null)}
              onDraftReport={handleDraftReportFromMessage}
              onCreateIncident={handleCreateIncidentFromMessage}
              onOpenIncident={(id) => {
                setSelectedIncidentId(id);
                setSection('incidents');
              }}
              onNavigateSection={(sec) => setSection(sec)}
              incidents={workspace.incidents}
            />
          )}

          {section === 'history' && (
            <HistoryView
              investigations={workspace.investigations}
              mode={mode}
              onOpenInvestigation={(inv) => {
                setMode(inv.mode);
                setActiveInvestigationId(inv.id);
                setSection('home');
              }}
              onDeleteInvestigation={handleDeleteInvestigation}
            />
          )}

          {section === 'incidents' && mode === 'business' && (
            <IncidentsView
              incidents={workspace.incidents}
              auditLogs={workspace.auditLogs}
              selectedIncidentId={selectedIncidentId}
              onSelectIncident={setSelectedIncidentId}
              onUpdateStatus={handleUpdateIncidentStatus}
              onToggleAction={handleToggleIncidentAction}
              onDraftReportFromIncident={handleDraftReportFromIncident}
            />
          )}

          {section === 'assets' && mode === 'business' && (
            <AssetsView company={workspace.company} onSaveCompany={handleSaveCompany} />
          )}

          {section === 'reports' && (
            <ReportsView
              reports={workspace.reports}
              mode={mode}
              selectedReportId={selectedReportId}
              onSelectReport={setSelectedReportId}
              onUpdateReport={handleUpdateReport}
              onCreateBlankDraft={handleCreateBlankDraft}
            />
          )}

          {section === 'about' && <AboutView sourcesCatalog={workspace.sourcesCatalog} />}

          {section === 'settings' && (
            <SettingsView
              mode={mode}
              profile={activeProfile}
              settings={workspace.settings}
              onUpdateProfile={handleUpdateProfile}
              onUpdateSettings={handleUpdateSettings}
              onResetDemoData={handleResetDemoData}
            />
          )}
        </main>
      </div>

      {/* Subtle toast feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#1E1B2E] text-white px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
