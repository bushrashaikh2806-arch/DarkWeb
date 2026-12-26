import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import type {
  AppSettings,
  AuditLogEntry,
  ChatMessage,
  CheckType,
  CompanyProfile,
  IncidentRecord,
  IncidentStatus,
  InvestigationRecord,
  ReportRecord,
  UserMode,
  UserProfile,
  WorkspaceSnapshot,
} from './src/types/cybersathi.ts';
import {
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_COMPANY_PROFILE,
  DEFAULT_PERSONAL_PROFILE,
  DEFAULT_SETTINGS,
  INITIAL_AUDIT_LOGS,
  INITIAL_INCIDENTS,
  INITIAL_INVESTIGATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REPORTS,
  SOURCES_CATALOG,
} from './server/data.ts';
import { maskSensitiveText, runDetectionEngine } from './server/detectionEngine.ts';
import { generateInvestigationExplanation, generateSecurityReportDraft } from './server/gemini.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.resolve(DATA_DIR, 'cybersathi-state.json');

function cloneDefaults(): WorkspaceSnapshot {
  return {
    company: structuredClone(DEFAULT_COMPANY_PROFILE),
    personalProfile: structuredClone(DEFAULT_PERSONAL_PROFILE),
    businessProfile: structuredClone(DEFAULT_BUSINESS_PROFILE),
    investigations: structuredClone(INITIAL_INVESTIGATIONS),
    incidents: structuredClone(INITIAL_INCIDENTS),
    reports: structuredClone(INITIAL_REPORTS),
    auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
    notifications: structuredClone(INITIAL_NOTIFICATIONS),
    settings: structuredClone(DEFAULT_SETTINGS),
    sourcesCatalog: structuredClone(SOURCES_CATALOG),
  };
}

function loadState(): WorkspaceSnapshot {
  try {
    if (!STATE_FILE.startsWith(DATA_DIR + path.sep)) {
      return cloneDefaults();
    }
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot>;
      if (parsed.company && Array.isArray(parsed.investigations) && Array.isArray(parsed.incidents)) {
        return {
          ...cloneDefaults(),
          ...parsed,
          sourcesCatalog: structuredClone(SOURCES_CATALOG),
        };
      }
    }
  } catch {
    // Fall back to clean seeded defaults if unreadable
  }
  return cloneDefaults();
}

let state: WorkspaceSnapshot = loadState();

function persistState(): void {
  try {
    if (!STATE_FILE.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only environments
  }
}

function addAudit(actor: string, action: string, target: string, mode: UserMode): void {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    actor: actor.slice(0, 80),
    action: action.slice(0, 180),
    target: target.slice(0, 120),
    mode,
  };
  state.auditLogs.unshift(entry);
  state.auditLogs = state.auditLogs.slice(0, 80);
}

function makeShortTitle(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 58 ? `${clean.slice(0, 58)}…` : clean || 'Security Investigation';
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidMode(mode: unknown): mode is UserMode {
  return mode === 'personal' || mode === 'business';
}

const VALID_INCIDENT_STATUSES = new Set<IncidentStatus>([
  'New',
  'Under Investigation',
  'Action Required',
  'Containment in Progress',
  'Resolved',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers for API responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // GET workspace snapshot
  app.get('/api/state', (_req: Request, res: Response) => {
    res.json(state);
  });

  // POST reset demo workspace
  app.post('/api/reset', (_req: Request, res: Response) => {
    state = cloneDefaults();
    persistState();
    res.json(state);
  });

  // POST run investigation / chat turn
  app.post('/api/investigate', async (req: Request, res: Response) => {
    const mode: UserMode = isValidMode(req.body?.mode) ? req.body.mode : 'personal';
    const message = sanitizeString(req.body?.message, 4000);
    const pastedContent = sanitizeString(req.body?.pastedContent, 6000);
    const investigationId = sanitizeString(req.body?.investigationId, 100);
    const explicitCheckType = sanitizeString(req.body?.checkType, 40) as CheckType | '';

    if (!message && !pastedContent) {
      res.status(400).json({ error: 'Please enter a question, email, URL, or domain to check.' });
      return;
    }

    const allowedCheckTypes: CheckType[] = [
      'email_analysis',
      'url_scan',
      'domain_impersonation',
      'exposure_lookup',
      'asset_risk',
      'report_request',
      'general_guidance',
    ];
    const checkTypeArg = allowedCheckTypes.includes(explicitCheckType as CheckType)
      ? (explicitCheckType as CheckType)
      : undefined;

    const displayUserRaw = pastedContent
      ? `${message || 'Please analyse the submitted content:'}\n\n${pastedContent}`
      : message;
    const { masked: safeUserContent } = maskSensitiveText(displayUserRaw);

    const detection = runDetectionEngine({
      query: message || 'Analyse submitted content for cybersecurity risks',
      mode,
      company: state.company,
      explicitCheckType: checkTypeArg,
      pastedContent,
    });

    const aiResult = await generateInvestigationExplanation({
      userMessage: safeUserContent,
      mode,
      detection,
      company: state.company,
      plainLanguageLevel: state.settings.plainLanguageLevel,
    });

    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: state.settings.maskSensitiveData ? safeUserContent : displayUserRaw,
      timestamp: now,
      mode,
    };

    // Check if this business finding matches an existing incident fingerprint
    let linkedIncidentId: string | undefined;
    if (mode === 'business' && detection.duplicateGroup) {
      const existing = state.incidents.find(
        (inc) => inc.fingerprint === detection.duplicateGroup?.fingerprint
      );
      if (existing) {
        linkedIncidentId = existing.id;
      }
    }

    const assistantMsg: ChatMessage = {
      id: `msg-a-${Date.now() + 1}`,
      role: 'assistant',
      content: detection.summary,
      timestamp: new Date().toISOString(),
      mode,
      detection,
      aiExplanation: aiResult.text,
      aiStatus: aiResult.status,
      aiNotice: aiResult.notice,
      linkedIncidentId,
    };

    let investigation = investigationId
      ? state.investigations.find((inv) => inv.id === investigationId && inv.mode === mode)
      : undefined;

    if (investigation) {
      investigation.messages.push(userMsg, assistantMsg);
      investigation.updatedAt = assistantMsg.timestamp;
      investigation.verdictCategory = detection.verdictCategory;
      investigation.riskScore = detection.riskScore;
      investigation.riskLevel = detection.riskLevel;
      investigation.containsDemoData = investigation.containsDemoData || detection.containsDemoData;
    } else {
      investigation = {
        id: `inv-${Date.now()}`,
        title: makeShortTitle(message || detection.verdictTitle),
        mode,
        checkType: detection.checkType,
        verdictCategory: detection.verdictCategory,
        riskScore: detection.riskScore,
        riskLevel: detection.riskLevel,
        containsDemoData: detection.containsDemoData,
        createdAt: now,
        updatedAt: assistantMsg.timestamp,
        messages: [userMsg, assistantMsg],
      };
      state.investigations.unshift(investigation);
      state.investigations = state.investigations.slice(0, 60);
    }

    const actor = mode === 'business' ? state.businessProfile.name : state.personalProfile.name;
    addAudit(actor, `Ran ${detection.checkType.replace(/_/g, ' ')} check`, investigation.title, mode);
    persistState();

    res.json({ investigation, assistantMessage: assistantMsg });
  });

  // DELETE investigation
  app.delete('/api/investigations/:id', (req: Request, res: Response) => {
    const id = sanitizeString(req.params.id, 100);
    state.investigations = state.investigations.filter((i) => i.id !== id);
    persistState();
    res.json({ ok: true });
  });

  // POST create or correlate incident from investigation (Business Mode)
  app.post('/api/incidents', (req: Request, res: Response) => {
    const title = sanitizeString(req.body?.title, 140);
    const threatType = sanitizeString(req.body?.threatType, 80) || 'Security Indicator';
    const affectedAsset = sanitizeString(req.body?.affectedAsset, 160) || state.company.domains[0]?.domain || 'Company Asset';
    const affectedAccountPrivilege = sanitizeString(req.body?.affectedAccountPrivilege, 40) || undefined;
    const rawScore = Number(req.body?.riskScore);
    const riskScore = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 50;
    const riskLevel =
      riskScore >= 75 ? 'Critical' : riskScore >= 50 ? 'High' : riskScore >= 30 ? 'Medium' : 'Low';
    const fingerprint =
      sanitizeString(req.body?.fingerprint, 180) ||
      `${affectedAsset.toLowerCase()}::${threatType.toLowerCase().replace(/\s+/g, '_')}`;
    const sources: string[] = Array.isArray(req.body?.sources)
      ? req.body.sources.filter((s: unknown): s is string => typeof s === 'string').slice(0, 8)
      : ['CyberSathi AI Investigation'];
    const summary = sanitizeString(req.body?.summary, 800);
    const evidenceSummary = sanitizeString(req.body?.evidenceSummary, 1000);
    const recommendedActions: string[] = Array.isArray(req.body?.recommendedActions)
      ? req.body.recommendedActions.filter((a: unknown): a is string => typeof a === 'string').slice(0, 8)
      : ['Review evidence and assign owner'];
    const isDemoData = Boolean(req.body?.isDemoData);
    const linkedInvestigationId = sanitizeString(req.body?.linkedInvestigationId, 100) || undefined;

    if (!title) {
      res.status(400).json({ error: 'Incident title is required.' });
      return;
    }

    // Duplicate detection & merging
    const existing = state.incidents.find((inc) => inc.fingerprint === fingerprint);
    const now = new Date().toISOString();
    if (existing) {
      existing.duplicateCount += 1;
      existing.sources = Array.from(new Set([...existing.sources, ...sources]));
      existing.updatedAt = now;
      if (riskScore > existing.riskScore) {
        existing.riskScore = riskScore;
        existing.riskLevel = riskLevel;
      }
      addAudit(
        'Correlation Engine',
        `Merged duplicate alert (#${existing.duplicateCount})`,
        existing.id,
        'business'
      );
      persistState();
      res.json({ incident: existing, deduplicated: true });
      return;
    }

    const nextNum = 105 + state.incidents.length;
    const newIncident: IncidentRecord = {
      id: `INC-2026-${nextNum}`,
      title,
      threatType,
      status: 'New',
      riskScore,
      riskLevel,
      affectedAsset,
      affectedAccountPrivilege,
      fingerprint,
      duplicateCount: 1,
      sources,
      summary: summary || 'Escalated from CyberSathi AI investigation.',
      evidenceSummary: evidenceSummary || 'Evidence linked to investigation record.',
      recommendedActions,
      completedActions: [],
      isDemoData,
      detectedAt: now,
      updatedAt: now,
      linkedInvestigationId,
    };

    state.incidents.unshift(newIncident);
    state.notifications.unshift({
      id: `notif-${Date.now()}`,
      title: `New ${riskLevel} incident created`,
      detail: `${newIncident.id}: ${newIncident.title}`,
      timestamp: now,
      read: false,
      severity: riskLevel,
      targetSection: 'incidents',
    });
    addAudit(state.businessProfile.name, `Created incident ${newIncident.id}`, newIncident.title, 'business');
    persistState();
    res.status(201).json({ incident: newIncident, deduplicated: false });
  });

  // PATCH incident status or completed actions
  app.patch('/api/incidents/:id', (req: Request, res: Response) => {
    const id = sanitizeString(req.params.id, 60);
    const incident = state.incidents.find((inc) => inc.id === id);
    if (!incident) {
      res.status(404).json({ error: 'Incident not found.' });
      return;
    }

    const status = req.body?.status;
    if (typeof status === 'string' && VALID_INCIDENT_STATUSES.has(status as IncidentStatus)) {
      incident.status = status as IncidentStatus;
      addAudit(state.businessProfile.name, `Updated status to ${status}`, incident.id, 'business');
    }

    if (Array.isArray(req.body?.completedActions)) {
      incident.completedActions = req.body.completedActions
        .filter((a: unknown): a is string => typeof a === 'string')
        .slice(0, 20);
    }

    incident.updatedAt = new Date().toISOString();
    persistState();
    res.json({ incident });
  });

  // POST draft security report
  app.post('/api/reports/draft', async (req: Request, res: Response) => {
    const mode: UserMode = isValidMode(req.body?.mode) ? req.body.mode : 'business';
    const targetName = sanitizeString(req.body?.targetName, 140) || (mode === 'business' ? state.company.name : state.personalProfile.name);
    const recipient = sanitizeString(req.body?.recipient, 160) || (mode === 'business' ? 'IT Administration & Security Team' : 'Personal Reference');
    const threatType = sanitizeString(req.body?.threatType, 120) || 'Security Finding';
    const riskLevel = sanitizeString(req.body?.riskLevel, 40) || 'Informational';
    const evidenceSummary = sanitizeString(req.body?.evidenceSummary, 2000) || 'Refer to investigation findings.';
    const recommendedActions: string[] = Array.isArray(req.body?.recommendedActions)
      ? req.body.recommendedActions.filter((a: unknown): a is string => typeof a === 'string').slice(0, 10)
      : ['Review the evidence carefully before taking action'];
    const linkedIncidentId = sanitizeString(req.body?.linkedIncidentId, 60) || undefined;
    const incident = linkedIncidentId
      ? state.incidents.find((inc) => inc.id === linkedIncidentId)
      : undefined;

    const aiDraft = await generateSecurityReportDraft({
      mode,
      targetName,
      recipient,
      threatType,
      riskLevel,
      evidenceSummary,
      recommendedActions,
      incident,
    });

    const fallbackBody = `Subject: [Review Required] Security Summary — ${threatType} (${targetName})

Review Notice: Please review and verify every detail before sending this report. Synthetic demonstration entries, when present, are used only for prototype evaluation.

Affected Target: ${targetName}
Threat Type: ${threatType}
Risk Classification: ${riskLevel}${mode === 'business' ? ' (prototype threshold)' : ''}
Date Prepared: ${new Date().toISOString().slice(0, 10)}

Evidence Summary
${evidenceSummary}

Recommended Actions
${recommendedActions.map((a, idx) => `${idx + 1}. ${a}`).join('\n')}

Reporting Destination
${recipient}`;

    const report: ReportRecord = {
      id: `RPT-2026-0${state.reports.length + 1}`,
      title: `${threatType} — ${targetName}`.slice(0, 120),
      mode,
      targetName,
      recipient,
      threatType,
      riskLevel: (['Low', 'Medium', 'High', 'Critical', 'Informational'].includes(riskLevel)
        ? riskLevel
        : 'Informational') as ReportRecord['riskLevel'],
      status: 'Draft',
      createdAt: new Date().toISOString(),
      body: aiDraft.body || fallbackBody,
      linkedIncidentId,
    };

    state.reports.unshift(report);
    addAudit(
      mode === 'business' ? state.businessProfile.name : state.personalProfile.name,
      `Drafted report ${report.id}`,
      targetName,
      mode
    );
    persistState();

    res.status(201).json({
      report,
      aiStatus: aiDraft.status,
      aiNotice: aiDraft.notice,
    });
  });

  // PATCH update or approve report draft
  app.patch('/api/reports/:id', (req: Request, res: Response) => {
    const id = sanitizeString(req.params.id, 60);
    const report = state.reports.find((r) => r.id === id);
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    if (typeof req.body?.body === 'string') {
      report.body = req.body.body.slice(0, 8000);
    }
    if (typeof req.body?.recipient === 'string') {
      report.recipient = req.body.recipient.trim().slice(0, 160);
    }
    if (
      req.body?.status === 'Draft' ||
      req.body?.status === 'Reviewed' ||
      req.body?.status === 'Approved (Simulated Send)'
    ) {
      report.status = req.body.status;
      addAudit(
        report.mode === 'business' ? state.businessProfile.name : state.personalProfile.name,
        `Report status set to ${report.status}`,
        report.id,
        report.mode
      );
    }

    persistState();
    res.json({ report });
  });

  // PUT update company profile (Business Mode Onboarding/Editor)
  app.put('/api/company', (req: Request, res: Response) => {
    const incoming = req.body as Partial<CompanyProfile>;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid company payload.' });
      return;
    }

    if (typeof incoming.name === 'string' && incoming.name.trim()) {
      state.company.name = incoming.name.trim().slice(0, 120);
    }
    if (typeof incoming.website === 'string') {
      state.company.website = incoming.website.trim().slice(0, 200);
    }
    if (typeof incoming.industry === 'string') {
      state.company.industry = incoming.industry.trim().slice(0, 120);
    }
    if (typeof incoming.description === 'string') {
      state.company.description = incoming.description.trim().slice(0, 500);
    }
    if (typeof incoming.employeeCount === 'number' && Number.isFinite(incoming.employeeCount)) {
      state.company.employeeCount = Math.max(1, Math.round(incoming.employeeCount));
    }
    if (typeof incoming.adminCount === 'number' && Number.isFinite(incoming.adminCount)) {
      state.company.adminCount = Math.max(1, Math.round(incoming.adminCount));
    }
    if (Array.isArray(incoming.domains)) {
      state.company.domains = incoming.domains
        .filter((d) => d && typeof d.domain === 'string' && d.domain.trim())
        .slice(0, 30)
        .map((d, idx) => ({
          id: sanitizeString(d.id, 40) || `dom-${Date.now()}-${idx}`,
          domain: sanitizeString(d.domain, 120).toLowerCase(),
          purpose: sanitizeString(d.purpose, 160) || 'Corporate domain',
          verified: Boolean(d.verified),
          addedAt: sanitizeString(d.addedAt, 20) || new Date().toISOString().slice(0, 10),
        }));
    }
    if (Array.isArray(incoming.accounts)) {
      state.company.accounts = incoming.accounts
        .filter((a) => a && typeof a.email === 'string' && a.email.includes('@'))
        .slice(0, 100)
        .map((a, idx) => ({
          id: sanitizeString(a.id, 40) || `acc-${Date.now()}-${idx}`,
          email: sanitizeString(a.email, 140).toLowerCase(),
          name: sanitizeString(a.name, 100) || 'Team Member',
          department: sanitizeString(a.department, 80) || 'General',
          privilege:
            a.privilege === 'Administrator' || a.privilege === 'Service Account'
              ? a.privilege
              : 'Employee',
          notes: sanitizeString(a.notes, 200) || undefined,
        }));
    }
    if (Array.isArray(incoming.assets)) {
      state.company.assets = incoming.assets
        .filter((a) => a && typeof a.name === 'string' && a.name.trim())
        .slice(0, 60)
        .map((a, idx) => ({
          id: sanitizeString(a.id, 40) || `ast-${Date.now()}-${idx}`,
          name: sanitizeString(a.name, 120),
          category: ['Website', 'Portal', 'Internal App', 'API Service', 'Email Infrastructure'].includes(
            a.category
          )
            ? a.category
            : 'Internal App',
          urlOrHost: sanitizeString(a.urlOrHost, 160),
          criticality: ['Critical', 'High', 'Medium', 'Low'].includes(a.criticality)
            ? a.criticality
            : 'Medium',
          owner: sanitizeString(a.owner, 100) || 'IT Team',
        }));
    }

    addAudit(state.businessProfile.name, 'Updated company security profile', state.company.name, 'business');
    persistState();
    res.json({ company: state.company });
  });

  // PATCH user profile
  app.patch('/api/profile/:mode', (req: Request, res: Response) => {
    const mode = req.params.mode;
    if (!isValidMode(mode)) {
      res.status(400).json({ error: 'Invalid mode.' });
      return;
    }
    const target: UserProfile = mode === 'personal' ? state.personalProfile : state.businessProfile;
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      target.name = req.body.name.trim().slice(0, 80);
    }
    if (typeof req.body?.email === 'string' && req.body.email.includes('@')) {
      target.email = req.body.email.trim().toLowerCase().slice(0, 140);
    }
    if (typeof req.body?.isGuest === 'boolean' && mode === 'personal') {
      target.isGuest = req.body.isGuest;
      target.role = req.body.isGuest ? 'Guest Access' : 'Personal Account (Demo)';
    }
    persistState();
    res.json({ profile: target });
  });

  // PATCH settings
  app.patch('/api/settings', (req: Request, res: Response) => {
    const next = req.body as Partial<AppSettings>;
    if (typeof next.maskSensitiveData === 'boolean') state.settings.maskSensitiveData = next.maskSensitiveData;
    if (typeof next.showDemoBanner === 'boolean') state.settings.showDemoBanner = next.showDemoBanner;
    if (typeof next.emailDigest === 'boolean') state.settings.emailDigest = next.emailDigest;
    if (typeof next.highRiskAlerts === 'boolean') state.settings.highRiskAlerts = next.highRiskAlerts;
    if (
      next.plainLanguageLevel === 'Simple' ||
      next.plainLanguageLevel === 'Balanced' ||
      next.plainLanguageLevel === 'Detailed'
    ) {
      state.settings.plainLanguageLevel = next.plainLanguageLevel;
    }
    persistState();
    res.json({ settings: state.settings });
  });

  // POST mark all notifications read
  app.post('/api/notifications/read-all', (_req: Request, res: Response) => {
    for (const n of state.notifications) {
      n.read = true;
    }
    persistState();
    res.json({ notifications: state.notifications });
  });

  // Vite integration in development, static serve in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CyberSathi AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CyberSathi AI server:', err);
  process.exit(1);
});
