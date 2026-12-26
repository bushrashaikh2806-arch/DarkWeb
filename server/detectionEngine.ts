import type {
  CheckType,
  CompanyProfile,
  DetectionResult,
  EvidenceItem,
  FindingCategory,
  RiskBreakdownFactor,
  RiskLevel,
  UserMode,
} from '../src/types/cybersathi.ts';
import {
  SYNTHETIC_EXPOSURE_RECORDS,
  SYNTHETIC_THREAT_URLS,
  TRUSTED_BRAND_DOMAINS,
} from './data.ts';

const SUSPICIOUS_TLDS = new Set([
  'xyz', 'top', 'click', 'zip', 'tk', 'ml', 'ga', 'cf', 'gq', 'buzz', 'rest', 'support', 'work',
]);

const URL_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'is.gd', 'cutt.ly', 'shorturl.at',
]);

const URGENCY_KEYWORDS = [
  'urgent', 'immediately', 'suspend', 'suspended', 'verify your account', 'click here',
  'otp', 'one-time password', 'kyc', 'password expired', 'reset password', 'wire transfer',
  'unusual sign-in', 'limited time', 'won a prize', 'claim now', 'gift card', 'bank blocked',
  'action required', 'invoice overdue', 'update payment', 'account locked',
];

const URL_LURE_WORDS = [
  'login', 'signin', 'verify', 'kyc', 'update', 'reset', 'password', 'secure',
  'wallet', 'bank', 'payroll', 'otp', 'auth', 'claim', 'support', 'account',
];

export function maskSensitiveText(input: string): { masked: string; redactedCount: number } {
  let redactedCount = 0;
  let output = input;

  const patterns: Array<{ regex: RegExp; replacement: string }> = [
    { regex: /\b(AIza[0-9A-Za-z\-_]{20,})\b/g, replacement: '[REDACTED_API_KEY]' },
    { regex: /\b(sk-[0-9A-Za-z\-_]{16,})\b/g, replacement: '[REDACTED_TOKEN]' },
    { regex: /\b(ghp_[0-9A-Za-z]{20,})\b/g, replacement: '[REDACTED_TOKEN]' },
    { regex: /\b(eyJ[0-9A-Za-z\-_]+\.[0-9A-Za-z\-_]+\.[0-9A-Za-z\-_]*)\b/g, replacement: '[REDACTED_JWT]' },
    { regex: /(password\s*[:=]\s*)(\S+)/gi, replacement: '$1[REDACTED_PASSWORD]' },
    { regex: /(bearer\s+)([0-9A-Za-z\-_\.]{16,})/gi, replacement: '$1[REDACTED_TOKEN]' },
  ];

  for (const { regex, replacement } of patterns) {
    output = output.replace(regex, (match, ...args) => {
      redactedCount += 1;
      if (replacement.includes('$1')) {
        return replacement.replace('$1', String(args[0] ?? ''));
      }
      return replacement;
    });
  }

  return { masked: output, redactedCount };
}

function defangUrl(url: string): string {
  return url.replace(/^http:\/\//i, 'hxxp://').replace(/^https:\/\//i, 'hxxps://');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function normalizeHomoglyphs(domain: string): string {
  return domain
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
    .replace(/3/g, 'e')
    .replace(/5/g, 's');
}

function extractRootDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  const parts = clean.split('.');
  if (parts.length <= 2) return clean;
  // Handle two-part ccTLD like .co.in or .com.au
  const lastTwo = parts.slice(-2).join('.');
  if (['co.in', 'org.in', 'ac.in', 'co.uk', 'com.au'].includes(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function scoreToLevel(score: number): RiskLevel {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 30) return 'Medium';
  return 'Low';
}

function extractUrls(text: string): string[] {
  const urls = new Set<string>();
  const urlRegex = /(?:https?:\/\/|hxxps?:\/\/|www\.)[^\s<>"')\]}]+/gi;
  let match: RegExpExecArray | null;
  while ((match = urlRegex.exec(text)) !== null) {
    urls.add(match[0].replace(/^hxxp/i, 'http').replace(/[.,;!?]+$/, ''));
  }
  // Bare suspicious/domain-like references when no full URL found
  if (urls.size === 0) {
    const bareRegex = /\b([a-z0-9][a-z0-9-]{1,61}\.(?:com|in|org|net|xyz|top|click|io|co|ai|zip|tk|info|support|app|dev|sbi)(?:\/[^\s<>"')\]}]*)?)\b/gi;
    while ((match = bareRegex.exec(text)) !== null) {
      const candidate = match[1];
      if (!candidate.includes('@')) {
        urls.add(`https://${candidate}`);
      }
    }
  }
  return Array.from(urls).slice(0, 8);
}

function extractEmails(text: string): string[] {
  const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
  return Array.from(new Set(matches.map((e) => e.toLowerCase()))).slice(0, 10);
}

function detectEmailAuthHeaders(text: string): {
  present: boolean;
  spf?: string;
  dkim?: string;
  dmarc?: string;
} {
  const spfMatch = text.match(/spf\s*[=:]\s*(pass|fail|softfail|neutral|none|temperror|permerror)/i);
  const dkimMatch = text.match(/dkim\s*[=:]\s*(pass|fail|none|neutral|temperror|permerror)/i);
  const dmarcMatch = text.match(/dmarc\s*[=:]\s*(pass|fail|none|bestguesspass)/i);
  return {
    present: Boolean(spfMatch || dkimMatch || dmarcMatch),
    spf: spfMatch?.[1]?.toLowerCase(),
    dkim: dkimMatch?.[1]?.toLowerCase(),
    dmarc: dmarcMatch?.[1]?.toLowerCase(),
  };
}

export function classifyCheckType(query: string, explicitType?: CheckType): CheckType {
  if (explicitType) return explicitType;
  const q = query.toLowerCase();

  if (/(prepare|draft|generate|write).{0,25}(report|email draft|advisory|summary)/i.test(q)) {
    return 'report_request';
  }
  if (/(highest risk|asset risk|riskiest|company assets|security posture|which of our assets)/i.test(q)) {
    return 'asset_risk';
  }
  if (/(from:|reply-to:|subject:|spf=|dkim=|dmarc=|authentication-results|whatsapp|sms scam|phishing email|is this email genuine|suspicious email)/i.test(q)) {
    return 'email_analysis';
  }
  if (/(impersonat|lookalike|typosquat|fake company website|fake domain)/i.test(q)) {
    return 'domain_impersonation';
  }
  if (/(breach|leak|exposed|pwned|dark[- ]?web|credential|api key|api token)/i.test(q)) {
    return 'exposure_lookup';
  }
  const hasUrl = /(https?:\/\/|hxxps?:\/\/|www\.)/i.test(query);
  const hasBareDomain = /\b[a-z0-9][a-z0-9-]{1,61}\.(com|in|org|net|xyz|top|click|io|co|ai|zip|tk|info|support|app|dev|sbi)\b/i.test(query);
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(query);

  if (hasEmail && !hasUrl) return 'exposure_lookup';
  if (hasUrl || (hasBareDomain && /(safe|scan|check|website|link|url|click|domain)/i.test(q))) {
    return 'url_scan';
  }
  if (hasUrl || hasBareDomain) return 'url_scan';

  return 'general_guidance';
}

function makeEvidenceId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now()}-${idx}`;
}

export function runDetectionEngine(params: {
  query: string;
  mode: UserMode;
  company: CompanyProfile;
  explicitCheckType?: CheckType;
  pastedContent?: string;
}): DetectionResult {
  const combinedRaw = [params.query, params.pastedContent ?? ''].filter(Boolean).join('\n\n');
  const { masked: combinedText, redactedCount } = maskSensitiveText(combinedRaw);
  const checkType = classifyCheckType(combinedText, params.explicitCheckType);
  const lower = combinedText.toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  const evidence: EvidenceItem[] = [];
  const riskBreakdown: RiskBreakdownFactor[] = [];
  const matchedAssets: DetectionResult['matchedAssets'] = [];
  const extractedIndicators: DetectionResult['extractedIndicators'] = [];
  const checkedSources = new Set<string>();
  const recommendedActions: DetectionResult['recommendedActions'] = [];
  let duplicateGroup: DetectionResult['duplicateGroup'];
  let containsDemoData = false;

  const companyDomains = params.company.domains.map((d) => d.domain.toLowerCase());
  const urls = extractUrls(combinedText);
  const emails = extractEmails(combinedText);

  for (const e of emails) {
    // Only record domain part if sensitive masking is preferred in logs; keep readable for demo match
    extractedIndicators.push({ kind: 'email', value: e });
  }
  for (const u of urls) {
    extractedIndicators.push({ kind: 'url', value: defangUrl(u) });
  }
  if (redactedCount > 0) {
    extractedIndicators.push({
      kind: 'token_pattern',
      value: `${redactedCount} sensitive secret/token pattern(s) automatically redacted`,
    });
  }

  // Helper to check URLs statically (NO outbound server HTTP request — prevents SSRF)
  const inspectUrl = (rawUrl: string) => {
    checkedSources.add('CyberSathi URL & Lookalike Inspector');
    checkedSources.add('Demo Phishing Feed (OpenPhish-style)');

    if (/^\s*(javascript|data|vbscript):/i.test(rawUrl)) {
      evidence.push({
        id: makeEvidenceId('ev-scheme', evidence.length),
        source: 'CyberSathi URL & Lookalike Inspector',
        sourceType: 'Heuristic Analyzer',
        finding: 'Dangerous script or data URI scheme detected',
        detail: 'Non-web URI schemes can execute scripts or disguise payloads and should never be opened.',
        reliability: 'High',
        category: 'Confirmed Finding',
        observedDate: today,
        isDemoData: false,
      });
      riskBreakdown.push({ label: 'Unsafe URI scheme', points: 45, reason: 'Blocked script/data URI pattern.' });
      return;
    }

    let parsed: URL | null = null;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return;
    }
    const hostname = parsed.hostname.toLowerCase();
    const rootDomain = extractRootDomain(hostname);
    const tld = rootDomain.split('.').pop() ?? '';
    extractedIndicators.push({ kind: 'domain', value: hostname });

    // Match against synthetic phishing feed
    const feedHit = SYNTHETIC_THREAT_URLS.find(
      (entry) => hostname === entry.pattern || hostname.endsWith(`.${entry.pattern}`)
    );
    if (feedHit) {
      containsDemoData = true;
      checkedSources.add(feedHit.sourceName);
      evidence.push({
        id: makeEvidenceId('ev-feed', evidence.length),
        source: feedHit.sourceName,
        sourceType: 'Synthetic Demo Feed',
        finding: `Exact match: ${feedHit.label}`,
        detail: feedHit.details,
        reliability: feedHit.reliability,
        category: 'Confirmed Finding',
        observedDate: feedHit.observedDate,
        isDemoData: true,
      });
      riskBreakdown.push({
        label: 'Known demo threat feed match',
        points: feedHit.reliability === 'High' ? 42 : 30,
        reason: `Flagged in ${feedHit.sourceName} as ${feedHit.threatType}.`,
      });
      if (params.mode === 'business' && hostname.includes('demotech')) {
        matchedAssets.push({
          type: 'Domain',
          name: 'demotech.com (Impersonation target)',
          privilegeOrCriticality: 'Critical',
        });
        riskBreakdown.push({ label: 'Targets registered company brand', points: 25, reason: 'Lookalike targets DemoTech Pvt. Ltd.' });
      }
    }

    // Check plain HTTP
    if (parsed.protocol === 'http:') {
      evidence.push({
        id: makeEvidenceId('ev-http', evidence.length),
        source: 'CyberSathi URL & Lookalike Inspector',
        sourceType: 'Heuristic Analyzer',
        finding: 'Unencrypted HTTP link',
        detail: 'Traffic sent over HTTP is not encrypted. Avoid entering passwords or personal details.',
        reliability: 'Indicative',
        category: 'Potential Risk',
        observedDate: today,
        isDemoData: false,
      });
      riskBreakdown.push({ label: 'Unencrypted transport (HTTP)', points: 10, reason: 'Link lacks HTTPS encryption.' });
    }

    // Check IP-literal host
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      evidence.push({
        id: makeEvidenceId('ev-ip', evidence.length),
        source: 'CyberSathi URL & Lookalike Inspector',
        sourceType: 'Heuristic Analyzer',
        finding: 'Direct IP address used instead of domain name',
        detail: 'Legitimate services rarely ask users to sign in via raw IP addresses.',
        reliability: 'Medium',
        category: 'Unverified Indicator',
        observedDate: today,
        isDemoData: false,
      });
      riskBreakdown.push({ label: 'Raw IP hostname', points: 18, reason: 'Bypasses normal domain trust cues.' });
    }

    // Check shortener
    if (URL_SHORTENERS.has(hostname)) {
      evidence.push({
        id: makeEvidenceId('ev-short', evidence.length),
        source: 'CyberSathi URL & Lookalike Inspector',
        sourceType: 'Heuristic Analyzer',
        finding: 'Shortened URL hides final destination',
        detail: 'Because CyberSathi AI does not automatically follow untrusted links, the true destination could not be expanded safely.',
        reliability: 'Indicative',
        category: 'Unverified Indicator',
        observedDate: today,
        isDemoData: false,
      });
      riskBreakdown.push({ label: 'Hidden redirect (shortener)', points: 12, reason: 'Destination masked by URL shortener.' });
    }

    // Suspicious TLD
    if (SUSPICIOUS_TLDS.has(tld)) {
      evidence.push({
        id: makeEvidenceId('ev-tld', evidence.length),
        source: 'CyberSathi URL & Lookalike Inspector',
        sourceType: 'Heuristic Analyzer',
        finding: `Higher-risk domain extension (.${tld})`,
        detail: 'Low-cost extensions like .xyz, .click, and .top are frequently abused in temporary scam campaigns, though not every site using them is malicious.',
        reliability: 'Indicative',
        category: 'Potential Risk',
        observedDate: today,
        isDemoData: false,
      });
      riskBreakdown.push({ label: 'Risk-associated TLD', points: 12, reason: `Uses .${tld} extension.` });
    }

    // Sensitive path/host lures
    const combinedUrlPart = `${hostname}${parsed.pathname}`.toLowerCase();
    const lureHits = URL_LURE_WORDS.filter((w) => combinedUrlPart.includes(w));
    if (lureHits.length >= 2) {
      evidence.push({
        id: makeEvidenceId('ev-lure', evidence.length),
        source: 'CyberSathi URL & Lookalike Inspector',
        sourceType: 'Heuristic Analyzer',
        finding: `Credential/urgency keywords in URL (${lureHits.slice(0, 3).join(', ')})`,
        detail: 'Phishing links often combine trust words like "secure", "login", and "verify" to trick readers.',
        reliability: 'Medium',
        category: 'Potential Risk',
        observedDate: today,
        isDemoData: false,
      });
      riskBreakdown.push({ label: 'Lure keywords in URL', points: 12, reason: `Found: ${lureHits.slice(0, 3).join(', ')}.` });
    }

    // Lookalike / typosquatting check against registered company domains + major brands
    const compareList = [
      ...(params.mode === 'business' ? companyDomains : []),
      ...TRUSTED_BRAND_DOMAINS,
    ];
    const normalizedHost = normalizeHomoglyphs(rootDomain);
    const hostLabel = rootDomain.split('.')[0] ?? '';

    for (const target of compareList) {
      if (rootDomain === target) continue;
      const targetLabel = target.split('.')[0] ?? '';
      const dist = levenshtein(normalizeHomoglyphs(hostLabel), normalizeHomoglyphs(targetLabel));
      const containsBrandWithHyphen =
        hostLabel.includes(targetLabel) && hostLabel.length > targetLabel.length && hostLabel.includes('-');
      const exactHomoglyph = normalizedHost === normalizeHomoglyphs(target);

      if (exactHomoglyph || containsBrandWithHyphen || (targetLabel.length >= 5 && dist > 0 && dist <= 2)) {
        const isCompanyTarget = companyDomains.includes(target);
        evidence.push({
          id: makeEvidenceId('ev-typo', evidence.length),
          source: 'CyberSathi URL & Lookalike Inspector',
          sourceType: 'Domain Matcher',
          finding: `Possible lookalike of ${target}`,
          detail: exactHomoglyph
            ? 'Character substitution (homoglyph) closely mirrors a legitimate domain.'
            : containsBrandWithHyphen
              ? `Combines "${targetLabel}" with extra words or hyphens to appear official.`
              : `Edit distance of ${dist} character(s) from ${target}.`,
          reliability: exactHomoglyph || isCompanyTarget ? 'High' : 'Medium',
          category: isCompanyTarget ? 'Potential Risk' : 'Unverified Indicator',
          observedDate: today,
          isDemoData: false,
        });
        riskBreakdown.push({
          label: isCompanyTarget ? 'Company domain impersonation indicator' : 'Brand lookalike indicator',
          points: isCompanyTarget ? 28 : 16,
          reason: `Resembles ${target}.`,
        });
        if (isCompanyTarget && params.mode === 'business') {
          matchedAssets.push({
            type: 'Domain',
            name: target,
            privilegeOrCriticality: 'High',
          });
        }
        break;
      }
    }
  };

  // Run URL checks across detected URLs
  for (const url of urls) {
    inspectUrl(url);
  }

  // Email & phishing header analysis
  if (checkType === 'email_analysis') {
    checkedSources.add('CyberSathi Email & Header Analyzer');
    const auth = detectEmailAuthHeaders(combinedText);
    if (auth.present) {
      extractedIndicators.push({
        kind: 'header',
        value: `SPF: ${auth.spf ?? 'not provided'} · DKIM: ${auth.dkim ?? 'not provided'} · DMARC: ${auth.dmarc ?? 'not provided'}`,
      });
      const failedChecks = [
        auth.spf && ['fail', 'softfail', 'permerror'].includes(auth.spf) ? `SPF (${auth.spf})` : null,
        auth.dkim && ['fail', 'permerror'].includes(auth.dkim) ? `DKIM (${auth.dkim})` : null,
        auth.dmarc && auth.dmarc === 'fail' ? `DMARC (${auth.dmarc})` : null,
      ].filter(Boolean) as string[];

      if (failedChecks.length > 0) {
        evidence.push({
          id: makeEvidenceId('ev-auth', evidence.length),
          source: 'CyberSathi Email & Header Analyzer',
          sourceType: 'Header Parser',
          finding: `Email authentication failure: ${failedChecks.join(', ')}`,
          detail: 'Failed SPF, DKIM, or DMARC checks mean the sending server may not be authorised to send on behalf of the claimed domain.',
          reliability: 'High',
          category: 'Confirmed Finding',
          observedDate: today,
          isDemoData: false,
        });
        riskBreakdown.push({ label: 'Failed email authentication', points: 32, reason: failedChecks.join(', ') });
      } else {
        evidence.push({
          id: makeEvidenceId('ev-auth-ok', evidence.length),
          source: 'CyberSathi Email & Header Analyzer',
          sourceType: 'Header Parser',
          finding: 'Provided SPF/DKIM/DMARC values show no failure',
          detail: 'Note: Passing header checks alone do not rule out a compromised sender account or scam content.',
          reliability: 'Medium',
          category: 'No Known Threat Detected in Checked Sources',
          observedDate: today,
          isDemoData: false,
        });
      }
    }

    // Check From vs Reply-To domain mismatch
    const fromMatch = combinedText.match(/from\s*:\s*.*?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
    const replyMatch = combinedText.match(/reply-to\s*:\s*.*?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
    if (fromMatch && replyMatch) {
      const fromDom = fromMatch[1].split('@')[1].toLowerCase();
      const replyDom = replyMatch[1].split('@')[1].toLowerCase();
      if (fromDom !== replyDom) {
        evidence.push({
          id: makeEvidenceId('ev-reply', evidence.length),
          source: 'CyberSathi Email & Header Analyzer',
          sourceType: 'Header Parser',
          finding: 'Sender and Reply-To domains do not match',
          detail: `From uses ${fromDom}, while replies are redirected to ${replyDom}. This is a common spoofing indicator.`,
          reliability: 'High',
          category: 'Potential Risk',
          observedDate: today,
          isDemoData: false,
        });
        riskBreakdown.push({ label: 'Reply-To domain mismatch', points: 24, reason: `${fromDom} vs ${replyDom}` });
      }
    }

    // Urgency & social-engineering cues
    const matchedUrgency = URGENCY_KEYWORDS.filter((kw) => lower.includes(kw));
    if (matchedUrgency.length > 0) {
      evidence.push({
        id: makeEvidenceId('ev-urg', evidence.length),
        source: 'CyberSathi Email & Header Analyzer',
        sourceType: 'Heuristic Analyzer',
        finding: `Urgency or lure phrasing detected (${matchedUrgency.slice(0, 4).join(', ')})`,
        detail: 'Attackers use time pressure, account suspension threats, or payment lures to push readers into acting before verifying.',
        reliability: matchedUrgency.length >= 2 ? 'Medium' : 'Indicative',
        category: 'Potential Risk',
        observedDate: today,
        isDemoData: false,
      });
      riskBreakdown.push({
        label: 'Social-engineering language',
        points: matchedUrgency.length >= 3 ? 20 : 12,
        reason: `Matched: ${matchedUrgency.slice(0, 3).join(', ')}.`,
      });
    }
  }

  // Exposure lookup against synthetic demo feed
  if (checkType === 'exposure_lookup' || (params.mode === 'business' && emails.length > 0)) {
    checkedSources.add('Synthetic Exposure Feed (Hackathon Demo)');

    const candidateTargets = new Set<string>(emails);
    if (params.mode === 'business' && emails.length === 0) {
      // Allow domain-wide query like "Has demotech.com appeared in a breach?"
      for (const dom of companyDomains) {
        if (lower.includes(dom) || /(our company|employee accounts|exposed|breach|dark[- ]?web)/i.test(lower)) {
          candidateTargets.add(dom);
        }
      }
    }

    const matchingRecords = SYNTHETIC_EXPOSURE_RECORDS.filter((rec) => {
      if (params.mode === 'personal') {
        // Personal mode only checks exact submitted emails (never returns company records)
        return emails.includes(rec.emailOrDomain.toLowerCase());
      }
      // Business mode matches registered company domains or explicitly submitted emails
      for (const target of candidateTargets) {
        if (rec.emailOrDomain.toLowerCase() === target) return true;
        if (!target.includes('@') && rec.emailOrDomain.toLowerCase().endsWith(`@${target}`)) return true;
      }
      return false;
    });

    if (matchingRecords.length > 0) {
      containsDemoData = true;
      // Duplicate correlation by fingerprint
      const byFingerprint = new Map<string, typeof matchingRecords>();
      for (const rec of matchingRecords) {
        const list = byFingerprint.get(rec.fingerprint) ?? [];
        list.push(rec);
        byFingerprint.set(rec.fingerprint, list);
      }

      for (const [fp, recs] of byFingerprint.entries()) {
        if (recs.length > 1) {
          duplicateGroup = {
            fingerprint: fp,
            mergedCount: recs.length,
            sources: recs.map((r) => r.sourceName),
            note: `${recs.length} synthetic records matched the same account and exposure event. CyberSathi AI merged them into one finding to avoid duplicate alerts.`,
          };
        }
        const primary = recs[0];
        checkedSources.add(primary.sourceName);

        for (const rec of recs) {
          evidence.push({
            id: makeEvidenceId('ev-exp', evidence.length),
            source: rec.sourceName,
            sourceType: 'Synthetic Demo Feed',
            finding: `${rec.exposureType}: ${rec.breachName}`,
            detail: `${rec.details} Fields noted: ${rec.exposedFields.join(', ')}.`,
            reliability: rec.reliability,
            category: rec.reliability === 'Indicative' ? 'Unverified Indicator' : 'Confirmed Finding',
            observedDate: rec.observedDate,
            isDemoData: true,
          });
        }

        if (params.mode === 'business') {
          const matchedAcc = params.company.accounts.find(
            (a) => a.email.toLowerCase() === primary.emailOrDomain.toLowerCase()
          );
          const privilege = matchedAcc?.privilege ?? 'Employee';
          matchedAssets.push({
            type: 'Account',
            name: primary.emailOrDomain,
            privilegeOrCriticality: privilege,
          });

          const basePoints = primary.exposureType === 'Exposed API Token' ? 38 : 30;
          riskBreakdown.push({
            label: `${primary.exposureType} (${primary.breachName})`,
            points: basePoints,
            reason: `Matched in ${recs.length} synthetic source(s).`,
          });

          if (privilege === 'Administrator') {
            riskBreakdown.push({
              label: 'Administrator privilege multiplier',
              points: 30,
              reason: 'Compromised administrator accounts carry broad access to company systems.',
            });
          } else if (privilege === 'Service Account') {
            riskBreakdown.push({
              label: 'Service / automation account',
              points: 20,
              reason: 'Exposed service tokens can enable automated API or CI/CD abuse.',
            });
          } else {
            riskBreakdown.push({
              label: 'Standard employee account',
              points: 10,
              reason: 'Requires password reset and phishing awareness follow-up.',
            });
          }

          if (recs.length > 1) {
            riskBreakdown.push({
              label: 'Corroborated across multiple sources',
              points: 12,
              reason: `Correlated across ${recs.length} distinct demonstration feeds.`,
            });
          }

          if (primary.observedDate >= '2026-12-01') {
            riskBreakdown.push({
              label: 'Recent observation',
              points: 12,
              reason: `Observed on ${primary.observedDate} (recent).`,
            });
          }
        }
      }
    }
  }

  // Domain impersonation sweep for Business mode
  if (checkType === 'domain_impersonation' && params.mode === 'business') {
    checkedSources.add('CyberSathi URL & Lookalike Inspector');
    checkedSources.add('Demo Phishing Feed (OpenPhish-style)');
    const impersonationHits = SYNTHETIC_THREAT_URLS.filter((u) =>
      params.company.domains.some((d) => {
        const brand = d.domain.split('.')[0];
        return u.pattern.includes(brand);
      })
    );
    if (impersonationHits.length > 0 && evidence.length === 0) {
      containsDemoData = true;
      for (const hit of impersonationHits) {
        evidence.push({
          id: makeEvidenceId('ev-imp', evidence.length),
          source: hit.sourceName,
          sourceType: 'Synthetic Demo Feed',
          finding: `Impersonation domain flagged: ${hit.pattern}`,
          detail: hit.details,
          reliability: hit.reliability,
          category: 'Confirmed Finding',
          observedDate: hit.observedDate,
          isDemoData: true,
        });
        extractedIndicators.push({ kind: 'domain', value: hit.pattern });
      }
      matchedAssets.push({
        type: 'Domain',
        name: params.company.domains[0]?.domain ?? 'demotech.com',
        privilegeOrCriticality: 'Critical',
      });
      riskBreakdown.push(
        { label: 'Active impersonation domains in demo feed', points: 45, reason: `${impersonationHits.length} synthetic lookalike(s) matched.` },
        { label: 'Brand phishing impact', points: 28, reason: 'Targets employee SSO and payroll trust.' }
      );
    }
  }

  // Asset risk overview in Business mode
  if (checkType === 'asset_risk' && params.mode === 'business') {
    checkedSources.add('Company Security Profile');
    checkedSources.add('Synthetic Exposure Feed (Hackathon Demo)');
    containsDemoData = true;
    const criticalAssets = params.company.assets.filter((a) => a.criticality === 'Critical');
    for (const ast of criticalAssets) {
      matchedAssets.push({
        type: 'Application',
        name: `${ast.name} (${ast.urlOrHost})`,
        privilegeOrCriticality: ast.criticality,
      });
    }
    evidence.push(
      {
        id: makeEvidenceId('ev-ar1', 1),
        source: 'Synthetic Exposure Feed (Hackathon Demo)',
        sourceType: 'Synthetic Demo Feed',
        finding: 'Highest-risk account: admin.rajesh@demotech.com (Administrator)',
        detail: 'Linked to 2 correlated synthetic credential exposure records and Employee SSO Identity Portal.',
        reliability: 'High',
        category: 'Confirmed Finding',
        observedDate: '2026-12-22',
        isDemoData: true,
      },
      {
        id: makeEvidenceId('ev-ar2', 2),
        source: 'Demo Phishing Feed (OpenPhish-style)',
        sourceType: 'Synthetic Demo Feed',
        finding: 'Brand impersonation targeting Employee SSO',
        detail: 'Synthetic lookalike domains demotech-secure-login.com and demotech-payroll-verify.xyz flagged.',
        reliability: 'High',
        category: 'Confirmed Finding',
        observedDate: '2026-12-23',
        isDemoData: true,
      },
      {
        id: makeEvidenceId('ev-ar3', 3),
        source: 'Synthetic Exposure Feed (Hackathon Demo)',
        sourceType: 'Synthetic Demo Feed',
        finding: 'Staging service token exposure (api-deploy@demotech-cloud.in)',
        detail: 'Redacted token reference flagged on public snippet monitor (Demo Feed C).',
        reliability: 'High',
        category: 'Confirmed Finding',
        observedDate: '2026-12-21',
        isDemoData: true,
      }
    );
    riskBreakdown.push(
      { label: 'Critical administrator exposure', points: 42, reason: 'Privileged SSO access in correlated demo feeds.' },
      { label: 'Impersonation campaign indicators', points: 24, reason: 'Two lookalike domains targeting company users.' },
      { label: 'Exposed staging service token', points: 20, reason: 'Requires rotation and log review.' }
    );
  }

  if (checkedSources.size === 0) {
    checkedSources.add('CyberSathi Guidance Knowledge');
  }

  // Determine verdict category & summary strictly based on actual evidence
  const hasConfirmed = evidence.some((e) => e.category === 'Confirmed Finding');
  const hasPotential = evidence.some((e) => e.category === 'Potential Risk');
  const hasUnverified = evidence.some((e) => e.category === 'Unverified Indicator');

  let verdictCategory: FindingCategory = 'No Known Threat Detected in Checked Sources';
  let verdictTitle = 'No Known Threat Detected in Checked Sources';
  let summary =
    'No malicious indicators or matching exposure records were found in the checked sources. This does not guarantee complete safety — external live threat feeds are not connected in this prototype.';

  if (checkType === 'general_guidance' && evidence.length === 0) {
    verdictTitle = 'Cybersecurity Guidance';
    summary = 'Here is practical guidance tailored to your question. No specific URL, email header, or exposure record was flagged.';
  } else if (checkType === 'report_request' && evidence.length === 0) {
    verdictTitle = 'Security Report Preparation';
    summary = 'Use the Draft Security Report button to review, edit, and approve a formal incident summary before sending.';
  } else if (hasConfirmed) {
    verdictCategory = 'Confirmed Finding';
    verdictTitle = containsDemoData
      ? 'Threat Indicator Found (Includes Demonstration Data)'
      : 'High-Confidence Risk Indicator Found';
    summary = containsDemoData
      ? 'Evidence matched our configured detection rules and clearly labeled synthetic demonstration records.'
      : 'Multiple high-reliability rules flagged risky patterns in the submitted input.';
  } else if (hasPotential) {
    verdictCategory = 'Potential Risk';
    verdictTitle = 'Potential Risk Indicators Detected';
    summary = 'Heuristic checks spotted warning signs worth verifying before clicking, replying, or entering credentials.';
  } else if (hasUnverified) {
    verdictCategory = 'Unverified Indicator';
    verdictTitle = 'Unverified Indicators Need Manual Caution';
    summary = 'Some traits look unusual (such as shortened URLs or indicative records), so treat with caution until verified directly.';
  }

  // Recommended actions matched to threat type
  if (checkType === 'exposure_lookup' && hasConfirmed) {
    if (params.mode === 'business') {
      recommendedActions.push(
        { id: 'ra-1', title: 'Prioritise credential rotation', detail: 'Change affected passwords immediately, starting with administrator accounts.', priority: 'Immediate' },
        { id: 'ra-2', title: 'Invalidate active sessions & check logs', detail: 'Revoke active SSO/cloud tokens and review privileged sign-in history.', priority: 'Immediate' },
        { id: 'ra-3', title: 'Check password reuse & enforce MFA', detail: 'Ensure unique passwords and phishing-resistant MFA across critical services.', priority: 'High' }
      );
    } else {
      recommendedActions.push(
        { id: 'ra-p1', title: 'Change your password right away', detail: 'Pick a unique password you do not use on any other website.', priority: 'Immediate' },
        { id: 'ra-p2', title: 'Turn on two-factor authentication (2FA)', detail: 'Use an authenticator app or passkey where supported.', priority: 'High' },
        { id: 'ra-p3', title: 'Check recent login activity', detail: 'Sign out unfamiliar devices in your account security settings.', priority: 'Standard' }
      );
    }
  } else if ((checkType === 'url_scan' || checkType === 'email_analysis' || checkType === 'domain_impersonation') && (hasConfirmed || hasPotential || hasUnverified)) {
    recommendedActions.push(
      { id: 'ra-u1', title: 'Do not click suspicious links or share OTPs', detail: 'Pause before entering passwords, card numbers, or verification codes.', priority: 'Immediate' },
      { id: 'ra-u2', title: 'Verify directly from the official site or app', detail: 'Type the official address yourself or call the sender via a known phone number.', priority: 'High' },
      {
        id: 'ra-u3',
        title: params.mode === 'business' ? 'Preserve evidence & block sender/domain' : 'Report and block the sender',
        detail: params.mode === 'business'
          ? 'Keep original email headers for investigation and request a gateway block.'
          : 'Use the spam/phishing report option in your email or messaging app.',
        priority: 'Standard',
      }
    );
  } else if (checkType === 'asset_risk' && params.mode === 'business') {
    recommendedActions.push(
      { id: 'ra-a1', title: 'Resolve critical administrator exposure first', detail: 'Start with INC-2026-104 involving admin.rajesh@demotech.com.', priority: 'Immediate' },
      { id: 'ra-a2', title: 'Block lookalike SSO domains', detail: 'Add demotech-secure-login.com and demotech-payroll-verify.xyz to DNS/email blocks.', priority: 'High' },
      { id: 'ra-a3', title: 'Rotate staging API deployment token', detail: 'Complete containment on INC-2026-102 and inspect CI/CD logs.', priority: 'High' }
    );
  } else {
    recommendedActions.push(
      { id: 'ra-g1', title: 'Double-check unexpected messages', detail: 'Verify urgent requests for passwords, KYC updates, or payments through official channels.', priority: 'Standard' },
      { id: 'ra-g2', title: 'Keep unique passwords with 2FA', detail: 'Enable two-step verification on email, banking, and cloud accounts.', priority: 'Standard' }
    );
  }

  // Risk score is strictly for Business mode (0-100 prototype thresholds)
  let riskScore: number | null = null;
  let riskLevel: RiskLevel | null = null;
  if (params.mode === 'business') {
    const rawTotal = riskBreakdown.reduce((sum, f) => sum + f.points, 0);
    if (checkType === 'general_guidance' && evidence.length === 0) {
      riskScore = null;
      riskLevel = null;
    } else {
      riskScore = Math.max(0, Math.min(100, rawTotal));
      riskLevel = scoreToLevel(riskScore);
    }
  }

  return {
    checkType,
    verdictTitle,
    verdictCategory,
    summary,
    riskScore,
    riskLevel,
    riskBreakdown: params.mode === 'business' ? riskBreakdown : [],
    checkedSources: Array.from(checkedSources),
    evidence,
    matchedAssets: params.mode === 'business' ? matchedAssets : [],
    duplicateGroup,
    recommendedActions,
    extractedIndicators,
    containsDemoData,
    sanitizedNote:
      redactedCount > 0
        ? `Automatically redacted ${redactedCount} sensitive secret/password pattern(s) before storing or analysing.`
        : undefined,
  };
}
