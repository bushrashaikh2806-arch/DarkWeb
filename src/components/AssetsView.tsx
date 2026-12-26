import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { CompanyProfile, DigitalAsset, MonitoredAccount } from '../types/cybersathi.ts';

interface AssetsViewProps {
  company: CompanyProfile;
  onSaveCompany: (updated: CompanyProfile) => Promise<void>;
}

export function AssetsView({ company, onSaveCompany }: AssetsViewProps) {
  const [tab, setTab] = useState<'overview' | 'domains' | 'accounts' | 'apps'>('overview');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [newDomain, setNewDomain] = useState('');
  const [newDomainPurpose, setNewDomainPurpose] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccDept, setNewAccDept] = useState('');
  const [newAccPriv, setNewAccPriv] = useState<MonitoredAccount['privilege']>('Employee');

  const [newAssetName, setNewAssetName] = useState('');
  const [newAssetHost, setNewAssetHost] = useState('');
  const [newAssetCat, setNewAssetCat] = useState<DigitalAsset['category']>('Internal App');
  const [newAssetCrit, setNewAssetCrit] = useState<DigitalAsset['criticality']>('High');

  const [companyName, setCompanyName] = useState(company.name);
  const [industry, setIndustry] = useState(company.industry);
  const [website, setWebsite] = useState(company.website);
  const [description, setDescription] = useState(company.description);
  const [employeeCount, setEmployeeCount] = useState(company.employeeCount);
  const [adminCount, setAdminCount] = useState(company.adminCount);

  const commit = async (next: CompanyProfile, note: string) => {
    setSaving(true);
    setSavedMsg(null);
    try {
      await onSaveCompany(next);
      setSavedMsg(note);
      setTimeout(() => setSavedMsg(null), 2400);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOverview = async (e: React.FormEvent) => {
    e.preventDefault();
    await commit(
      { ...company, name: companyName, industry, website, description, employeeCount, adminCount },
      'Company profile updated.'
    );
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDomain.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (!cleaned || !cleaned.includes('.')) return;
    await commit(
      {
        ...company,
        domains: [
          ...company.domains,
          {
            id: `dom-${Date.now()}`,
            domain: cleaned,
            purpose: newDomainPurpose.trim() || 'Monitored corporate domain',
            verified: false,
            addedAt: new Date().toISOString().slice(0, 10),
          },
        ],
      },
      `Added ${cleaned}`
    );
    setNewDomain('');
    setNewDomainPurpose('');
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.includes('@')) return;
    await commit(
      {
        ...company,
        accounts: [
          ...company.accounts,
          {
            id: `acc-${Date.now()}`,
            email: newEmail.trim().toLowerCase(),
            name: newAccName.trim() || 'Team Member',
            department: newAccDept.trim() || 'General',
            privilege: newAccPriv,
          },
        ],
      },
      'Monitored account added.'
    );
    setNewEmail('');
    setNewAccName('');
    setNewAccDept('');
  };

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssetName.trim()) return;
    await commit(
      {
        ...company,
        assets: [
          ...company.assets,
          {
            id: `ast-${Date.now()}`,
            name: newAssetName.trim(),
            category: newAssetCat,
            urlOrHost: newAssetHost.trim() || 'internal',
            criticality: newAssetCrit,
            owner: 'IT Team',
          },
        ],
      },
      'Digital asset registered.'
    );
    setNewAssetName('');
    setNewAssetHost('');
  };

  return (
    <div className="max-w-[1040px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-[#EAE6F3] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1E1B2E]">Company Security Profile</h1>
          <p className="mt-1 text-sm text-[#58526E]">
            Register domains, key accounts, and applications so CyberSathi AI can match exposures accurately. Never enter real passwords or private keys.
          </p>
        </div>
        {savedMsg && <span className="text-xs font-medium text-[#15803D]">{savedMsg}</span>}
      </div>

      {/* Tab selector */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F2EFFA] w-fit">
        {(
          [
            ['overview', 'Profile'],
            ['domains', `Domains (${company.domains.length})`],
            ['accounts', `Key Accounts (${company.accounts.length})`],
            ['apps', `Applications (${company.assets.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id ? 'bg-white text-[#1E1B2E] shadow-xs' : 'text-[#58526E] hover:text-[#1E1B2E]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <form onSubmit={handleSaveOverview} className="rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-sm">
              <span className="text-xs font-medium text-[#58526E]">Company name</span>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D2CCE4] text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6]"
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="text-xs font-medium text-[#58526E]">Industry</span>
              <input
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D2CCE4] text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6]"
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="text-xs font-medium text-[#58526E]">Website</span>
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D2CCE4] text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-sm">
                <span className="text-xs font-medium text-[#58526E]">Total employees</span>
                <input
                  type="number"
                  min={1}
                  value={employeeCount}
                  onChange={(e) => setEmployeeCount(Number(e.target.value) || 1)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D2CCE4] text-[#1E1B2E] tabular-nums focus:outline-none focus:border-[#5B4CE6]"
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span className="text-xs font-medium text-[#58526E]">Admin accounts</span>
                <input
                  type="number"
                  min={1}
                  value={adminCount}
                  onChange={(e) => setAdminCount(Number(e.target.value) || 1)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D2CCE4] text-[#1E1B2E] tabular-nums focus:outline-none focus:border-[#5B4CE6]"
                />
              </label>
            </div>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="text-xs font-medium text-[#58526E]">Business description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-[#D2CCE4] text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 border-t border-[#EFEBF7] text-sm">
            <div>
              <h3 className="text-xs font-medium text-[#78728F] mb-2">Sensitive data handled</h3>
              <ul className="space-y-1.5 text-[#2C2740]">
                {company.sensitiveDataTypes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-medium text-[#78728F] mb-2">Existing security controls</h3>
              <ul className="space-y-1.5 text-[#2C2740]">
                {company.existingControls.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#5B4CE6] text-white text-sm font-medium hover:bg-[#4B3CD1] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save Company Profile'}
            </button>
          </div>
        </form>
      )}

      {tab === 'domains' && (
        <div className="rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-5">
          <form onSubmit={handleAddDomain} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="e.g. billing.demotech.com"
              className="sm:col-span-5 h-10 px-3 rounded-xl border border-[#D2CCE4] text-sm focus:outline-none focus:border-[#5B4CE6]"
            />
            <input
              value={newDomainPurpose}
              onChange={(e) => setNewDomainPurpose(e.target.value)}
              placeholder="Purpose (optional)"
              className="sm:col-span-5 h-10 px-3 rounded-xl border border-[#D2CCE4] text-sm focus:outline-none focus:border-[#5B4CE6]"
            />
            <button
              type="submit"
              disabled={saving}
              className="sm:col-span-2 h-10 px-4 rounded-xl bg-[#5B4CE6] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#4B3CD1] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <div className="divide-y divide-[#EFEBF7] border-t border-[#EFEBF7]">
            {company.domains.map((dom) => (
              <div key={dom.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <div className="font-mono font-medium text-[#1E1B2E]">{dom.domain}</div>
                  <div className="text-xs text-[#58526E]">
                    {dom.purpose} · {dom.verified ? 'Verified (Demo)' : 'Pending verification'} · Added {dom.addedAt}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void commit(
                      { ...company, domains: company.domains.filter((d) => d.id !== dom.id) },
                      `Removed ${dom.domain}`
                    )
                  }
                  aria-label={`Remove ${dom.domain}`}
                  className="p-2 rounded-lg text-[#78728F] hover:text-[#B42318] hover:bg-[#FDECEC] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'accounts' && (
        <div className="rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-5">
          <form onSubmit={handleAddAccount} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="name@demotech.com"
              className="sm:col-span-4 h-10 px-3 rounded-xl border border-[#D2CCE4] text-sm focus:outline-none focus:border-[#5B4CE6]"
            />
            <input
              value={newAccName}
              onChange={(e) => setNewAccName(e.target.value)}
              placeholder="Full name"
              className="sm:col-span-3 h-10 px-3 rounded-xl border border-[#D2CCE4] text-sm focus:outline-none focus:border-[#5B4CE6]"
            />
            <input
              value={newAccDept}
              onChange={(e) => setNewAccDept(e.target.value)}
              placeholder="Department"
              className="sm:col-span-2 h-10 px-3 rounded-xl border border-[#D2CCE4] text-sm focus:outline-none focus:border-[#5B4CE6]"
            />
            <select
              value={newAccPriv}
              onChange={(e) => setNewAccPriv(e.target.value as MonitoredAccount['privilege'])}
              className="sm:col-span-2 h-10 px-2 rounded-xl border border-[#D2CCE4] text-xs bg-white focus:outline-none focus:border-[#5B4CE6]"
            >
              <option value="Employee">Employee</option>
              <option value="Administrator">Administrator</option>
              <option value="Service Account">Service Account</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="sm:col-span-1 h-10 rounded-xl bg-[#5B4CE6] text-white inline-flex items-center justify-center hover:bg-[#4B3CD1] cursor-pointer"
              aria-label="Add monitored account"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="divide-y divide-[#EFEBF7] border-t border-[#EFEBF7]">
            {company.accounts.map((acc) => (
              <div key={acc.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-[#1E1B2E]">
                    {acc.name}{' '}
                    <span className="font-mono text-xs font-normal text-[#58526E]">({acc.email})</span>
                  </div>
                  <div className="text-xs text-[#78728F]">
                    {acc.department} ·{' '}
                    <span className={acc.privilege === 'Administrator' ? 'text-[#B42318] font-medium' : ''}>
                      {acc.privilege}
                    </span>
                    {acc.notes ? ` · ${acc.notes}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void commit(
                      { ...company, accounts: company.accounts.filter((a) => a.id !== acc.id) },
                      'Account removed.'
                    )
                  }
                  aria-label={`Remove ${acc.email}`}
                  className="p-2 rounded-lg text-[#78728F] hover:text-[#B42318] hover:bg-[#FDECEC] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'apps' && (
        <div className="rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-5">
          <form onSubmit={handleAddAsset} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              value={newAssetName}
              onChange={(e) => setNewAssetName(e.target.value)}
              placeholder="Application name"
              className="sm:col-span-4 h-10 px-3 rounded-xl border border-[#D2CCE4] text-sm focus:outline-none focus:border-[#5B4CE6]"
            />
            <input
              value={newAssetHost}
              onChange={(e) => setNewAssetHost(e.target.value)}
              placeholder="Host / URL"
              className="sm:col-span-3 h-10 px-3 rounded-xl border border-[#D2CCE4] text-sm focus:outline-none focus:border-[#5B4CE6]"
            />
            <select
              value={newAssetCat}
              onChange={(e) => setNewAssetCat(e.target.value as DigitalAsset['category'])}
              className="sm:col-span-2 h-10 px-2 rounded-xl border border-[#D2CCE4] text-xs bg-white focus:outline-none focus:border-[#5B4CE6]"
            >
              <option value="Website">Website</option>
              <option value="Portal">Portal</option>
              <option value="Internal App">Internal App</option>
              <option value="API Service">API Service</option>
              <option value="Email Infrastructure">Email Infrastructure</option>
            </select>
            <select
              value={newAssetCrit}
              onChange={(e) => setNewAssetCrit(e.target.value as DigitalAsset['criticality'])}
              className="sm:col-span-2 h-10 px-2 rounded-xl border border-[#D2CCE4] text-xs bg-white focus:outline-none focus:border-[#5B4CE6]"
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="sm:col-span-1 h-10 rounded-xl bg-[#5B4CE6] text-white inline-flex items-center justify-center hover:bg-[#4B3CD1] cursor-pointer"
              aria-label="Add digital asset"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="divide-y divide-[#EFEBF7] border-t border-[#EFEBF7]">
            {company.assets.map((asset) => (
              <div key={asset.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-[#1E1B2E]">
                    {asset.name}{' '}
                    <span className="font-mono text-xs font-normal text-[#58526E]">({asset.urlOrHost})</span>
                  </div>
                  <div className="text-xs text-[#78728F]">
                    {asset.category} · Criticality:{' '}
                    <span className={asset.criticality === 'Critical' ? 'text-[#B42318] font-medium' : ''}>
                      {asset.criticality}
                    </span>{' '}
                    · Owner: {asset.owner}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void commit(
                      { ...company, assets: company.assets.filter((a) => a.id !== asset.id) },
                      'Asset removed.'
                    )
                  }
                  aria-label={`Remove ${asset.name}`}
                  className="p-2 rounded-lg text-[#78728F] hover:text-[#B42318] hover:bg-[#FDECEC] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
