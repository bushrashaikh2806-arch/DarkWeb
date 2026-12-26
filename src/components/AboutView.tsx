import { Shield } from 'lucide-react';
import type { WorkspaceSnapshot } from '../types/cybersathi.ts';

interface AboutViewProps {
  sourcesCatalog: WorkspaceSnapshot['sourcesCatalog'];
}

const CAPABILITY_ROWS: Array<[string, string, string]> = [
  ['AI cybersecurity chatbot', 'Yes', 'Yes'],
  ['Email & phishing analysis', 'Yes', 'Yes'],
  ['Website & URL safety check', 'Yes', 'Yes'],
  ['Email exposure lookup (demo feed)', 'Yes', 'Yes'],
  ['Company domain monitoring', 'No', 'Yes'],
  ['Employee & admin exposure matching', 'No', 'Yes'],
  ['Prototype business risk scoring (0–100)', 'No', 'Yes'],
  ['Duplicate correlation & incident lifecycle', 'Basic', 'Advanced'],
  ['Security report email drafts', 'Basic', 'Detailed'],
  ['Audit logs & monitored asset registry', 'No', 'Yes'],
];

const WORKFLOW_STEPS = [
  'Search',
  'Detect',
  'Investigate',
  'Understand',
  'Prioritise',
  'Respond',
  'Report',
];

export function AboutView({ sourcesCatalog }: AboutViewProps) {
  return (
    <div className="max-w-[1000px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Editorial Hero Banner */}
      <div className="rounded-3xl overflow-hidden bg-white border border-[#E5E1F0] grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-7 sm:p-9 flex flex-col justify-center space-y-3">
          <div className="text-xs font-medium text-[#5B4CE6]">TRK-02 · Threat Intelligence & Credential Defense</div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1E1B2E] leading-tight" style={{ textWrap: 'balance' }}>
            One AI Assistant. Complete Cybersecurity Awareness, Detection & Response.
          </h1>
          <p className="text-sm text-[#58526E] leading-relaxed">
            CyberSathi AI turns complex cybersecurity investigation into one calm conversational workflow for both everyday individuals and small-to-medium businesses.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#3E31B0]">
            {WORKFLOW_STEPS.map((step, i) => (
              <span key={step} className="inline-flex items-center gap-2">
                <span>{step}</span>
                {i < WORKFLOW_STEPS.length - 1 && (
                  <span aria-hidden="true" className="text-[#C6BEE0]">→</span>
                )}
              </span>
            ))}
          </div>
        </div>
        <div className="md:col-span-5 relative min-h-[200px] bg-gradient-to-br from-[#F1ECFC] to-[#E6ECFB] flex items-center justify-center">
          <img
            src="/src/assets/images/cybersathi_abstract_hero_1798264521428.jpg"
            alt="Minimalist frosted lavender and blue protective glass geometry"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <Shield className="w-10 h-10 text-[#5B4CE6]/40 absolute pointer-events-none -z-10" />
        </div>
      </div>

      {/* Personal vs Business Matrix */}
      <section className="rounded-2xl bg-white border border-[#E5E1F0] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFEBF7]">
          <h2 className="text-base font-semibold text-[#1E1B2E]">Personal Mode vs. Business Mode</h2>
          <p className="text-xs text-[#58526E] mt-0.5">
            Both modes share one central AI assistant, while keeping permissions, company context, and risk scoring separate.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[#EFEBF7] text-xs text-[#78728F]">
                <th className="py-3 px-6 font-medium">Capability</th>
                <th className="py-3 px-6 font-medium">Personal Mode</th>
                <th className="py-3 px-6 font-medium">Business Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEBF7]">
              {CAPABILITY_ROWS.map(([cap, pers, biz]) => (
                <tr key={cap}>
                  <td className="py-3 px-6 text-[#1E1B2E]">{cap}</td>
                  <td className="py-3 px-6 text-[#58526E]">{pers}</td>
                  <td className="py-3 px-6 font-medium text-[#3E31B0]">{biz}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sources & Transparency */}
      <section className="rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#1E1B2E]">Detection Sources & Transparency</h2>
          <p className="text-xs text-[#58526E] mt-0.5">
            CyberSathi AI separates verified rule-engine results from AI explanations and clearly labels demonstration data.
          </p>
        </div>
        <div className="divide-y divide-[#EFEBF7] border-t border-[#EFEBF7]">
          {sourcesCatalog.map((src) => (
            <div key={src.name} className="py-3.5 space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-[#1E1B2E]">{src.name}</span>
                <span className="text-xs text-[#58526E]">{src.type} · {src.status}</span>
              </div>
              <p className="text-xs text-[#58526E] leading-relaxed">{src.description}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-[#FAF9FD] border border-[#E5E1F0] px-4 py-3 text-xs text-[#58526E] leading-relaxed">
          <span className="font-semibold text-[#1E1B2E]">Important scope note: </span>
          CyberSathi AI does not claim to scan the entire dark web. Tor is not a universal search API, and this platform never crawls illegal marketplaces or stores real leaked passwords. When no match is found in checked sources, the system reports that no known threat was detected in those sources — never that a site or account is completely safe. Risk score bands (0–29 Low, 30–49 Medium, 50–74 High, 75–100 Critical) are configurable prototype thresholds.
        </div>
      </section>
    </div>
  );
}
