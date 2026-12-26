import type { FindingCategory, IncidentStatus, RiskLevel } from '../types/cybersathi.ts';

export function riskTextColor(level: RiskLevel | 'Informational' | 'Info' | null): string {
  switch (level) {
    case 'Critical':
      return 'text-[#B42318]';
    case 'High':
      return 'text-[#C2410C]';
    case 'Medium':
      return 'text-[#B45309]';
    case 'Low':
      return 'text-[#15803D]';
    default:
      return 'text-[#58526E]';
  }
}

export function riskBarColor(level: RiskLevel | null): string {
  switch (level) {
    case 'Critical':
      return 'bg-[#B42318]';
    case 'High':
      return 'bg-[#C2410C]';
    case 'Medium':
      return 'bg-[#B45309]';
    case 'Low':
      return 'bg-[#15803D]';
    default:
      return 'bg-[#5B4CE6]';
  }
}

export function verdictTextColor(category: FindingCategory): string {
  switch (category) {
    case 'Confirmed Finding':
      return 'text-[#B42318]';
    case 'Potential Risk':
      return 'text-[#C2410C]';
    case 'Unverified Indicator':
      return 'text-[#B45309]';
    default:
      return 'text-[#15803D]';
  }
}

export function statusTextColor(status: IncidentStatus): string {
  switch (status) {
    case 'Action Required':
      return 'text-[#B42318]';
    case 'Containment in Progress':
      return 'text-[#B45309]';
    case 'Under Investigation':
      return 'text-[#3E31B0]';
    case 'Resolved':
      return 'text-[#15803D]';
    default:
      return 'text-[#58526E]';
  }
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
