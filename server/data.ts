import type {
  CompanyProfile,
  IncidentRecord,
  InvestigationRecord,
  ReportRecord,
  AuditLogEntry,
  NotificationItem,
  AppSettings,
  UserProfile,
} from '../src/types/cybersathi.ts';

export interface SyntheticExposureRecord {
  id: string;
  emailOrDomain: string;
  maskedIdentifier: string;
  sourceName: string;
  exposureType: 'Credential Exposure' | 'Exposed API Token' | 'Paste Reference' | 'Phishing Target';
  breachName: string;
  exposedFields: string[];
  observedDate: string;
  reliability: 'High' | 'Medium' | 'Indicative';
  fingerprint: string;
  isDemoData: true;
  details: string;
}

export interface SyntheticThreatUrl {
  pattern: string;
  label: string;
  sourceName: string;
  threatType: 'Phishing' | 'Domain Impersonation' | 'Malicious Redirect' | 'Scam Portal';
  observedDate: string;
  reliability: 'High' | 'Medium';
  isDemoData: true;
  details: string;
}

export const SOURCES_CATALOG = [
  {
    name: 'CyberSathi Email & Header Analyzer',
    type: 'Local Rule Engine',
    status: 'Active',
    description: 'Inspects sender mismatch, urgency wording, embedded links, and pasted SPF/DKIM/DMARC headers without leaving the server.',
  },
  {
    name: 'CyberSathi URL & Lookalike Inspector',
    type: 'Local Rule Engine',
    status: 'Active',
    description: 'Checks URL scheme, HTTPS usage, suspicious TLDs, path lures, and edit-distance lookalike domains statically without fetching untrusted sites.',
  },
  {
    name: 'Synthetic Exposure Feed (Hackathon Demo)',
    type: 'Demonstration Data',
    status: 'Active (Labeled Demo)',
    description: 'Controlled fictional breach and exposed-token records created solely for TRK-02 demonstration. Contains zero real leaked passwords.',
  },
  {
    name: 'Have I Been Pwned / VirusTotal / URLhaus / OTX',
    type: 'Optional External Connectors',
    status: 'Not Configured',
    description: 'Planned production connectors that can be enabled via server-side API keys. No external queries are claimed unless configured.',
  },
];

export const SYNTHETIC_EXPOSURE_RECORDS: SyntheticExposureRecord[] = [
  {
    id: 'demo-exp-001',
    emailOrDomain: 'admin.rajesh@demotech.com',
    maskedIdentifier: 'a***j@demotech.com',
    sourceName: 'Demo Feed A — Breach Archive Snapshot',
    exposureType: 'Credential Exposure',
    breachName: 'VendorPortal-2026 (Synthetic)',
    exposedFields: ['Work email', 'Password hash (not stored here)', 'Role label'],
    observedDate: '2026-12-18',
    reliability: 'High',
    fingerprint: 'demotech.com::admin.rajesh::credential_exposure',
    isDemoData: true,
    details: 'Demonstration record simulating a privileged administrator email appearing in a third-party vendor credential dump. No plaintext passwords exist in CyberSathi AI.',
  },
  {
    id: 'demo-exp-002',
    emailOrDomain: 'admin.rajesh@demotech.com',
    maskedIdentifier: 'a***j@demotech.com',
    sourceName: 'Demo Feed B — Credential Stuffing List',
    exposureType: 'Credential Exposure',
    breachName: 'ComboMirror-Dec2026 (Synthetic)',
    exposedFields: ['Work email', 'Historical login timestamp'],
    observedDate: '2026-12-22',
    reliability: 'Medium',
    fingerprint: 'demotech.com::admin.rajesh::credential_exposure',
    isDemoData: true,
    details: 'Second demonstration record referencing the same administrator exposure to showcase duplicate detection and correlation merging.',
  },
  {
    id: 'demo-exp-003',
    emailOrDomain: 'priya.mehta@demotech.com',
    maskedIdentifier: 'p***a@demotech.com',
    sourceName: 'Demo Feed A — Breach Archive Snapshot',
    exposureType: 'Credential Exposure',
    breachName: 'TravelBooking-2025 (Synthetic)',
    exposedFields: ['Email address', 'Display name'],
    observedDate: '2026-11-11',
    reliability: 'Medium',
    fingerprint: 'demotech.com::priya.mehta::credential_exposure',
    isDemoData: true,
    details: 'Demonstration record simulating an employee email found in an older external travel booking incident.',
  },
  {
    id: 'demo-exp-004',
    emailOrDomain: 'api-deploy@demotech-cloud.in',
    maskedIdentifier: 'api-***@demotech-cloud.in',
    sourceName: 'Demo Feed C — Public Code Paste Monitor',
    exposureType: 'Exposed API Token',
    breachName: 'PublicSnippet-2026 (Synthetic)',
    exposedFields: ['Redacted token prefix', 'Staging service label'],
    observedDate: '2026-12-21',
    reliability: 'High',
    fingerprint: 'demotech-cloud.in::api-deploy::exposed_api_token',
    isDemoData: true,
    details: 'Demonstration indicator simulating a redacted staging API token committed to a public snippet.',
  },
  {
    id: 'demo-exp-005',
    emailOrDomain: 'student.demo@example.com',
    maskedIdentifier: 's***o@example.com',
    sourceName: 'Demo Feed A — Personal Breach Snapshot',
    exposureType: 'Credential Exposure',
    breachName: 'CampusQuizApp-2025 (Synthetic)',
    exposedFields: ['Email address', 'Username', 'Password hash (not stored here)'],
    observedDate: '2026-09-14',
    reliability: 'Medium',
    fingerprint: 'example.com::student.demo::credential_exposure',
    isDemoData: true,
    details: 'Sample personal demonstration record so individuals can test the breach explanation flow without entering real sensitive data.',
  },
  {
    id: 'demo-exp-006',
    emailOrDomain: 'arjun.k@gmail-demo.invalid',
    maskedIdentifier: 'a***k@gmail-demo.invalid',
    sourceName: 'Demo Feed B — Personal Breach Snapshot',
    exposureType: 'Paste Reference',
    breachName: 'ForumList-2026 (Synthetic)',
    exposedFields: ['Email address only'],
    observedDate: '2026-12-02',
    reliability: 'Indicative',
    fingerprint: 'gmail-demo.invalid::arjun.k::paste_reference',
    isDemoData: true,
    details: 'Indicative demonstration listing where only the email address was observed without confirmed password exposure.',
  },
];

export const SYNTHETIC_THREAT_URLS: SyntheticThreatUrl[] = [
  {
    pattern: 'demotech-secure-login.com',
    label: 'Lookalike SSO Login Page',
    sourceName: 'Demo Phishing Feed (URLhaus-style)',
    threatType: 'Domain Impersonation',
    observedDate: '2026-12-23',
    reliability: 'High',
    isDemoData: true,
    details: 'Fictional lookalike domain targeting DemoTech Pvt. Ltd. employees with a fake single sign-on reset form.',
  },
  {
    pattern: 'demotech-payroll-verify.xyz',
    label: 'Payroll Phishing Link',
    sourceName: 'Demo Phishing Feed (OpenPhish-style)',
    threatType: 'Phishing',
    observedDate: '2026-12-20',
    reliability: 'High',
    isDemoData: true,
    details: 'Synthetic malicious URL reported in a simulated HR payroll phishing campaign.',
  },
  {
    pattern: 'paytm-kyc-verify-now.xyz',
    label: 'Consumer KYC Scam Portal',
    sourceName: 'Demo Phishing Feed (OpenPhish-style)',
    threatType: 'Scam Portal',
    observedDate: '2026-12-19',
    reliability: 'High',
    isDemoData: true,
    details: 'Synthetic consumer scam site impersonating a payment wallet KYC verification page.',
  },
  {
    pattern: 'micros0ft-account-alert.click',
    label: 'Homoglyph Sign-In Lure',
    sourceName: 'Demo Threat Intel Feed',
    threatType: 'Phishing',
    observedDate: '2026-12-22',
    reliability: 'Medium',
    isDemoData: true,
    details: 'Synthetic phishing domain substituting the digit 0 for the letter o.',
  },
  {
    pattern: 'claim-free-prize-win.top',
    label: 'Malicious Prize Redirect',
    sourceName: 'Demo Threat Intel Feed',
    threatType: 'Malicious Redirect',
    observedDate: '2026-12-15',
    reliability: 'Medium',
    isDemoData: true,
    details: 'Synthetic scam link commonly circulated in fake WhatsApp forward messages.',
  },
];

export const TRUSTED_BRAND_DOMAINS = [
  'google.com',
  'microsoft.com',
  'paypal.com',
  'apple.com',
  'amazon.com',
  'hdfcbank.com',
  'onlinesbi.sbi',
  'paytm.com',
  'whatsapp.com',
  'github.com',
  'linkedin.com',
];

export const DEFAULT_PERSONAL_PROFILE: UserProfile = {
  name: 'Guest User',
  email: 'student.demo@example.com',
  role: 'Personal Account (Demo)',
  isGuest: true,
};

export const DEFAULT_BUSINESS_PROFILE: UserProfile = {
  name: 'Ananya Deshmukh',
  email: 'ananya.security@demotech.com',
  role: 'Security Lead · DemoTech Pvt. Ltd.',
  isGuest: false,
  avatarUrl: '/src/assets/images/avatar_security_lead_1798264521585.jpg',
};

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  name: 'DemoTech Pvt. Ltd.',
  website: 'https://demotech.com',
  industry: 'Software and IT Services',
  description: 'Fictional B2B SaaS and managed IT services provider used to demonstrate CyberSathi AI Business Mode.',
  employeeCount: 100,
  adminCount: 5,
  domains: [
    { id: 'dom-1', domain: 'demotech.com', purpose: 'Primary corporate website & employee email', verified: true, addedAt: '2026-11-01' },
    { id: 'dom-2', domain: 'demotech-cloud.in', purpose: 'Cloud applications & API services', verified: true, addedAt: '2026-11-05' },
    { id: 'dom-3', domain: 'demotech-support.com', purpose: 'Customer helpdesk portal', verified: true, addedAt: '2026-11-12' },
  ],
  accounts: [
    { id: 'acc-1', email: 'admin.rajesh@demotech.com', name: 'Rajesh Iyer', department: 'IT Administration', privilege: 'Administrator', notes: 'Primary cloud & identity administrator' },
    { id: 'acc-2', email: 'ananya.security@demotech.com', name: 'Ananya Deshmukh', department: 'Information Security', privilege: 'Administrator', notes: 'Security operations lead' },
    { id: 'acc-3', email: 'cfo.vikram@demotech.com', name: 'Vikram Nair', department: 'Finance', privilege: 'Administrator', notes: 'Payroll and billing approvals' },
    { id: 'acc-4', email: 'devops.root@demotech-cloud.in', name: 'DevOps Admin Group', department: 'Platform Engineering', privilege: 'Administrator', notes: 'CI/CD release approvals' },
    { id: 'acc-5', email: 'helpdesk.admin@demotech-support.com', name: 'Support Admin', department: 'Customer Success', privilege: 'Administrator', notes: 'Ticketing platform admin' },
    { id: 'acc-6', email: 'priya.mehta@demotech.com', name: 'Priya Mehta', department: 'Human Resources', privilege: 'Employee' },
    { id: 'acc-7', email: 'rohan.sharma@demotech.com', name: 'Rohan Sharma', department: 'Sales', privilege: 'Employee' },
    { id: 'acc-8', email: 'api-deploy@demotech-cloud.in', name: 'CI Deploy Service', department: 'Platform Engineering', privilege: 'Service Account', notes: 'Staging build automation' },
  ],
  assets: [
    { id: 'ast-1', name: 'Company Website', category: 'Website', urlOrHost: 'demotech.com', criticality: 'High', owner: 'Marketing & Web' },
    { id: 'ast-2', name: 'Employee SSO Identity Portal', category: 'Portal', urlOrHost: 'sso.demotech.com', criticality: 'Critical', owner: 'IT Administration' },
    { id: 'ast-3', name: 'Customer Portal', category: 'Portal', urlOrHost: 'app.demotech-cloud.in', criticality: 'Critical', owner: 'Product Engineering' },
    { id: 'ast-4', name: 'Billing & Invoicing API', category: 'API Service', urlOrHost: 'api.demotech-cloud.in', criticality: 'Critical', owner: 'Platform Team' },
    { id: 'ast-5', name: 'Corporate Email Gateway', category: 'Email Infrastructure', urlOrHost: 'mail.demotech.com', criticality: 'High', owner: 'IT Administration' },
    { id: 'ast-6', name: 'Support Helpdesk Portal', category: 'Portal', urlOrHost: 'demotech-support.com', criticality: 'High', owner: 'Customer Success' },
    { id: 'ast-7', name: 'HR & Payroll Application', category: 'Internal App', urlOrHost: 'hr.demotech.com', criticality: 'High', owner: 'HR Operations' },
    { id: 'ast-8', name: 'Staging CI/CD Runner', category: 'Internal App', urlOrHost: 'ci.demotech-cloud.in', criticality: 'Medium', owner: 'Platform Engineering' },
    { id: 'ast-9', name: 'Analytics Reporting Hub', category: 'Internal App', urlOrHost: 'bi.demotech-cloud.in', criticality: 'Medium', owner: 'Data Team' },
    { id: 'ast-10', name: 'Partner Documentation Site', category: 'Website', urlOrHost: 'docs.demotech-support.com', criticality: 'Low', owner: 'Developer Relations' },
  ],
  sensitiveDataTypes: [
    'Employee business contact records',
    'Customer account identifiers & support tickets',
    'Invoicing & subscription metadata',
    'Internal API service credentials (stored in vault)',
  ],
  existingControls: [
    'Multi-factor authentication enabled for core SSO',
    'Automated SPF & DMARC reporting configured on demotech.com',
    'Quarterly access review for administrator roles',
  ],
  onboardedAt: '2026-11-01',
};

export const INITIAL_INCIDENTS: IncidentRecord[] = [
  {
    id: 'INC-2026-104',
    title: 'Administrator Email Exposure — Rajesh Iyer',
    threatType: 'Credential Exposure',
    status: 'Action Required',
    riskScore: 86,
    riskLevel: 'Critical',
    affectedAsset: 'admin.rajesh@demotech.com (Employee SSO Identity Portal)',
    affectedAccountPrivilege: 'Administrator',
    fingerprint: 'demotech.com::admin.rajesh::credential_exposure',
    duplicateCount: 2,
    sources: ['Demo Feed A — Breach Archive Snapshot', 'Demo Feed B — Credential Stuffing List'],
    summary: 'Two synthetic demonstration feeds reference the same administrator account (a***j@demotech.com). Records were automatically correlated into one critical incident instead of creating duplicate alerts.',
    evidenceSummary: 'Confirmed match in VendorPortal-2026 (Synthetic) on 2026-12-18 and repeated in ComboMirror-Dec2026 (Synthetic) on 2026-12-22. No plaintext passwords stored.',
    recommendedActions: [
      'Rotate password for admin.rajesh@demotech.com immediately',
      'Invalidate active SSO and cloud console sessions',
      'Review privileged audit logs from the last 14 days',
      'Verify hardware/app MFA enforcement on the account',
    ],
    completedActions: ['Verify hardware/app MFA enforcement on the account'],
    isDemoData: true,
    detectedAt: '2026-12-18T09:15:00Z',
    updatedAt: '2026-12-22T14:20:00Z',
  },
  {
    id: 'INC-2026-103',
    title: 'Lookalike Domain Impersonating DemoTech SSO',
    threatType: 'Domain Impersonation & Phishing',
    status: 'Under Investigation',
    riskScore: 76,
    riskLevel: 'Critical',
    affectedAsset: 'demotech.com (Employee SSO Identity Portal)',
    fingerprint: 'demotech.com::demotech-secure-login.com::impersonation',
    duplicateCount: 1,
    sources: ['Demo Phishing Feed (URLhaus-style)', 'CyberSathi URL & Lookalike Inspector'],
    summary: 'Synthetic phishing feed flagged demotech-secure-login.com posing as an urgent single sign-on reset portal targeting corporate users.',
    evidenceSummary: 'Brand match against demotech.com plus authentication lure keyword "secure-login".',
    recommendedActions: [
      'Preserve original email headers and alert employees not to open the link',
      'Block demotech-secure-login.com at email gateway and DNS filter',
      'Prepare a takedown notification draft for the registrar',
    ],
    completedActions: [],
    isDemoData: true,
    detectedAt: '2026-12-23T06:40:00Z',
    updatedAt: '2026-12-23T11:10:00Z',
  },
  {
    id: 'INC-2026-102',
    title: 'Redacted Staging API Token Reference',
    threatType: 'Exposed API Token',
    status: 'Containment in Progress',
    riskScore: 68,
    riskLevel: 'High',
    affectedAsset: 'api-deploy@demotech-cloud.in (Staging CI/CD Runner)',
    affectedAccountPrivilege: 'Service Account',
    fingerprint: 'demotech-cloud.in::api-deploy::exposed_api_token',
    duplicateCount: 1,
    sources: ['Demo Feed C — Public Code Paste Monitor'],
    summary: 'A demonstration snippet monitor flagged a redacted staging deployment token tied to api-deploy@demotech-cloud.in.',
    evidenceSummary: 'Synthetic record PublicSnippet-2026 observed 2026-12-21 with masked prefix metadata.',
    recommendedActions: [
      'Revoke the affected staging token immediately',
      'Issue a scoped replacement token inside the secrets manager',
      'Inspect CI/CD and API gateway logs for unexpected requests',
    ],
    completedActions: ['Revoke the affected staging token immediately'],
    isDemoData: true,
    detectedAt: '2026-12-21T16:05:00Z',
    updatedAt: '2026-12-24T08:30:00Z',
  },
  {
    id: 'INC-2026-101',
    title: 'Employee Email Observed in Older Vendor Breach',
    threatType: 'Credential Exposure',
    status: 'Resolved',
    riskScore: 38,
    riskLevel: 'Medium',
    affectedAsset: 'priya.mehta@demotech.com',
    affectedAccountPrivilege: 'Employee',
    fingerprint: 'demotech.com::priya.mehta::credential_exposure',
    duplicateCount: 1,
    sources: ['Demo Feed A — Breach Archive Snapshot'],
    summary: 'Standard employee email appeared in a synthetic older travel booking incident without administrator privileges.',
    evidenceSummary: 'TravelBooking-2025 (Synthetic) contained email address and display name only.',
    recommendedActions: [
      'Confirm the employee did not reuse corporate password externally',
      'Monitor for targeted phishing messages',
    ],
    completedActions: [
      'Confirm the employee did not reuse corporate password externally',
      'Monitor for targeted phishing messages',
    ],
    isDemoData: true,
    detectedAt: '2026-11-11T10:00:00Z',
    updatedAt: '2026-11-14T17:45:00Z',
  },
];

export const INITIAL_REPORTS: ReportRecord[] = [
  {
    id: 'RPT-2026-01',
    title: 'Security Advisory Draft — Admin Exposure INC-2026-104',
    mode: 'business',
    targetName: 'DemoTech Pvt. Ltd.',
    recipient: 'IT Administration & Executive Leadership',
    threatType: 'Credential Exposure (Correlated Duplicate)',
    riskLevel: 'Critical',
    status: 'Draft',
    createdAt: '2026-12-23T12:00:00Z',
    linkedIncidentId: 'INC-2026-104',
    body: `Subject: [Review Required] Critical Exposure Alert — admin.rajesh@demotech.com (INC-2026-104)

Note: This report references synthetic demonstration records created for prototype walkthroughs. Please review and approve before sending.

Summary
CyberSathi AI correlated 2 duplicate exposure records matching the administrator account admin.rajesh@demotech.com (prototype risk score: 86/100 — Critical).

Evidence Summary
- Demo Feed A — Breach Archive Snapshot (VendorPortal-2026, Synthetic, observed 2026-12-18)
- Demo Feed B — Credential Stuffing List (ComboMirror-Dec2026, Synthetic, observed 2026-12-22)
- Asset matched: Employee SSO Identity Portal (Administrator privilege)
- No plaintext passwords are stored or transmitted by CyberSathi AI.

Recommended Immediate Actions
1. Rotate the affected administrator password immediately.
2. Invalidate active SSO and cloud console sessions.
3. Audit privileged sign-in activity across the last 14 days.
4. Confirm phishing-resistant MFA enforcement.

Reporting Destination
Internal IT Administration Queue · Security Lead Review`,
  },
];

export const INITIAL_INVESTIGATIONS: InvestigationRecord[] = [
  {
    id: 'inv-demo-personal-1',
    title: 'Is paytm-kyc-verify-now.xyz safe to open?',
    mode: 'personal',
    checkType: 'url_scan',
    verdictCategory: 'Confirmed Finding',
    riskScore: null,
    riskLevel: null,
    containsDemoData: true,
    createdAt: '2026-12-24T10:12:00Z',
    updatedAt: '2026-12-24T10:12:00Z',
    messages: [
      {
        id: 'msg-p-1',
        role: 'user',
        content: 'Is this link safe? https://paytm-kyc-verify-now.xyz/update',
        timestamp: '2026-12-24T10:12:00Z',
        mode: 'personal',
      },
      {
        id: 'msg-p-2',
        role: 'assistant',
        content: 'This link shows strong signs of a phishing scam and matches a demonstration phishing feed record.',
        timestamp: '2026-12-24T10:12:01Z',
        mode: 'personal',
        aiStatus: 'ok',
        aiExplanation: 'Do not open this link or enter any personal details. The address uses a lookalike brand name combined with urgent KYC wording and a low-trust .xyz domain. It also matches a synthetic phishing feed entry in our demonstration dataset. Always open your official banking or payment app directly instead of tapping links in messages.',
        detection: {
          checkType: 'url_scan',
          verdictTitle: 'Suspicious Link — Matches Demo Phishing Record',
          verdictCategory: 'Confirmed Finding',
          summary: 'The submitted URL triggered both static phishing heuristics and a synthetic demonstration phishing feed entry.',
          riskScore: null,
          riskLevel: null,
          riskBreakdown: [],
          checkedSources: ['CyberSathi URL & Lookalike Inspector', 'Demo Phishing Feed (OpenPhish-style)'],
          evidence: [
            {
              id: 'ev-p1',
              source: 'Demo Phishing Feed (OpenPhish-style)',
              sourceType: 'Synthetic Demo Feed',
              finding: 'Exact domain match: Consumer KYC Scam Portal',
              detail: 'Synthetic consumer scam site impersonating a payment wallet KYC verification page.',
              reliability: 'High',
              category: 'Confirmed Finding',
              observedDate: '2026-12-19',
              isDemoData: true,
            },
            {
              id: 'ev-p2',
              source: 'CyberSathi URL & Lookalike Inspector',
              sourceType: 'Heuristic Analyzer',
              finding: 'Brand lure & risky TLD (.xyz)',
              detail: 'Contains trusted brand keyword "paytm" paired with urgent path "/update" and "kyc-verify".',
              reliability: 'Medium',
              category: 'Potential Risk',
              observedDate: '2026-12-24',
              isDemoData: false,
            },
          ],
          matchedAssets: [],
          recommendedActions: [
            { id: 'act-p1', title: 'Do not click the link', detail: 'Close the message without entering OTPs, PINs, or login details.', priority: 'Immediate' },
            { id: 'act-p2', title: 'Verify through the official app', detail: 'Open the official app manually if you need to check KYC status.', priority: 'High' },
            { id: 'act-p3', title: 'Report and block the sender', detail: 'Mark the message as spam inside WhatsApp, SMS, or email.', priority: 'Standard' },
          ],
          extractedIndicators: [
            { kind: 'url', value: 'hxxps://paytm-kyc-verify-now.xyz/update' },
            { kind: 'domain', value: 'paytm-kyc-verify-now.xyz' },
          ],
          containsDemoData: true,
        },
      },
    ],
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  { id: 'aud-1', timestamp: '2026-12-24T08:30:00Z', actor: 'Ananya Deshmukh', action: 'Completed action: Revoke affected staging token', target: 'INC-2026-102', mode: 'business' },
  { id: 'aud-2', timestamp: '2026-12-23T12:00:00Z', actor: 'CyberSathi AI', action: 'Generated draft security advisory', target: 'RPT-2026-01', mode: 'business' },
  { id: 'aud-3', timestamp: '2026-12-22T14:20:00Z', actor: 'Correlation Engine', action: 'Merged duplicate exposure record into existing incident', target: 'INC-2026-104', mode: 'business' },
  { id: 'aud-4', timestamp: '2026-12-18T09:15:00Z', actor: 'Demo Feed A', action: 'Ingested synthetic exposure observation (Admin)', target: 'admin.rajesh@demotech.com', mode: 'business' },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Duplicate admin exposure merged',
    detail: 'ComboMirror-Dec2026 (Synthetic) correlated with INC-2026-104.',
    timestamp: '2026-12-22T14:20:00Z',
    read: false,
    severity: 'Critical',
    targetSection: 'incidents',
  },
  {
    id: 'notif-2',
    title: 'Lookalike domain flagged',
    detail: 'demotech-secure-login.com matched demo phishing feed.',
    timestamp: '2026-12-23T06:40:00Z',
    read: false,
    severity: 'High',
    targetSection: 'incidents',
  },
  {
    id: 'notif-3',
    title: 'Security report draft ready for review',
    detail: 'Review RPT-2026-01 before approving delivery.',
    timestamp: '2026-12-23T12:00:00Z',
    read: true,
    severity: 'Info',
    targetSection: 'reports',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  maskSensitiveData: true,
  showDemoBanner: true,
  emailDigest: true,
  highRiskAlerts: true,
  plainLanguageLevel: 'Simple',
};
