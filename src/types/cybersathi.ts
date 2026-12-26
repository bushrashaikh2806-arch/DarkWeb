export type UserMode = 'personal' | 'business';

export type NavSection =
  | 'home'
  | 'history'
  | 'incidents'
  | 'assets'
  | 'reports'
  | 'about'
  | 'settings';

export type FindingCategory =
  | 'Confirmed Finding'
  | 'Unverified Indicator'
  | 'Potential Risk'
  | 'No Known Threat Detected in Checked Sources';

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type IncidentStatus =
  | 'New'
  | 'Under Investigation'
  | 'Action Required'
  | 'Containment in Progress'
  | 'Resolved';

export type CheckType =
  | 'email_analysis'
  | 'url_scan'
  | 'domain_impersonation'
  | 'exposure_lookup'
  | 'asset_risk'
  | 'report_request'
  | 'general_guidance';

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  isGuest: boolean;
  avatarUrl?: string;
}

export interface MonitoredDomain {
  id: string;
  domain: string;
  purpose: string;
  verified: boolean;
  addedAt: string;
}

export interface MonitoredAccount {
  id: string;
  email: string;
  name: string;
  department: string;
  privilege: 'Administrator' | 'Employee' | 'Service Account';
  notes?: string;
}

export interface DigitalAsset {
  id: string;
  name: string;
  category: 'Website' | 'Portal' | 'Internal App' | 'API Service' | 'Email Infrastructure';
  urlOrHost: string;
  criticality: 'Critical' | 'High' | 'Medium' | 'Low';
  owner: string;
}

export interface CompanyProfile {
  name: string;
  website: string;
  industry: string;
  description: string;
  employeeCount: number;
  adminCount: number;
  domains: MonitoredDomain[];
  accounts: MonitoredAccount[];
  assets: DigitalAsset[];
  sensitiveDataTypes: string[];
  existingControls: string[];
  onboardedAt: string;
}

export interface EvidenceItem {
  id: string;
  source: string;
  sourceType: 'Heuristic Analyzer' | 'Header Parser' | 'Domain Matcher' | 'Synthetic Demo Feed';
  finding: string;
  detail: string;
  reliability: 'High' | 'Medium' | 'Indicative';
  category: FindingCategory;
  observedDate: string;
  isDemoData: boolean;
}

export interface RiskBreakdownFactor {
  label: string;
  points: number;
  reason: string;
}

export interface DetectionResult {
  checkType: CheckType;
  verdictTitle: string;
  verdictCategory: FindingCategory;
  summary: string;
  riskScore: number | null; // Business mode only (0-100)
  riskLevel: RiskLevel | null;
  riskBreakdown: RiskBreakdownFactor[];
  checkedSources: string[];
  evidence: EvidenceItem[];
  matchedAssets: Array<{
    type: 'Domain' | 'Account' | 'Application';
    name: string;
    privilegeOrCriticality: string;
  }>;
  duplicateGroup?: {
    fingerprint: string;
    mergedCount: number;
    sources: string[];
    note: string;
  };
  recommendedActions: Array<{
    id: string;
    title: string;
    detail: string;
    priority: 'Immediate' | 'High' | 'Standard';
  }>;
  extractedIndicators: Array<{
    kind: 'email' | 'url' | 'domain' | 'token_pattern' | 'header';
    value: string;
  }>;
  containsDemoData: boolean;
  sanitizedNote?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode: UserMode;
  detection?: DetectionResult;
  aiExplanation?: string;
  aiStatus?: 'ok' | 'unavailable' | 'error';
  aiNotice?: string;
  linkedIncidentId?: string;
}

export interface InvestigationRecord {
  id: string;
  title: string;
  mode: UserMode;
  checkType: CheckType;
  verdictCategory: FindingCategory;
  riskScore: number | null;
  riskLevel: RiskLevel | null;
  containsDemoData: boolean;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface IncidentRecord {
  id: string;
  title: string;
  threatType: string;
  status: IncidentStatus;
  riskScore: number;
  riskLevel: RiskLevel;
  affectedAsset: string;
  affectedAccountPrivilege?: string;
  fingerprint: string;
  duplicateCount: number;
  sources: string[];
  summary: string;
  evidenceSummary: string;
  recommendedActions: string[];
  completedActions: string[];
  isDemoData: boolean;
  detectedAt: string;
  updatedAt: string;
  linkedInvestigationId?: string;
}

export interface ReportRecord {
  id: string;
  title: string;
  mode: UserMode;
  targetName: string;
  recipient: string;
  threatType: string;
  riskLevel: RiskLevel | 'Informational';
  status: 'Draft' | 'Reviewed' | 'Approved (Simulated Send)';
  createdAt: string;
  body: string;
  linkedIncidentId?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  mode: UserMode;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
  severity: RiskLevel | 'Info';
  targetSection: NavSection;
}

export interface AppSettings {
  maskSensitiveData: boolean;
  showDemoBanner: boolean;
  emailDigest: boolean;
  highRiskAlerts: boolean;
  plainLanguageLevel: 'Simple' | 'Balanced' | 'Detailed';
}

export interface WorkspaceSnapshot {
  company: CompanyProfile;
  personalProfile: UserProfile;
  businessProfile: UserProfile;
  investigations: InvestigationRecord[];
  incidents: IncidentRecord[];
  reports: ReportRecord[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  settings: AppSettings;
  sourcesCatalog: Array<{
    name: string;
    type: string;
    status: string;
    description: string;
  }>;
}
