import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { AppSettings, UserMode, UserProfile } from '../types/cybersathi.ts';

interface SettingsViewProps {
  mode: UserMode;
  profile: UserProfile;
  settings: AppSettings;
  onUpdateProfile: (mode: UserMode, patch: Partial<UserProfile>) => Promise<void>;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onResetDemoData: () => Promise<void>;
}

export function SettingsView({
  mode,
  profile,
  settings,
  onUpdateProfile,
  onUpdateSettings,
  onResetDemoData,
}: SettingsViewProps) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setEmail(profile.email);
  }, [mode, profile.name, profile.email]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile(mode, { name, email });
    setSavedNotice('Profile saved.');
    setTimeout(() => setSavedNotice(null), 2200);
  };

  return (
    <div className="max-w-[820px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-[#EAE6F3] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1E1B2E]">Settings</h1>
        <p className="mt-1 text-sm text-[#58526E]">
          Manage your active {mode === 'personal' ? 'Personal' : 'Business'} account profile, privacy controls, and explanation style.
        </p>
      </div>

      {/* Profile section */}
      <form onSubmit={handleSaveProfile} className="rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1E1B2E]">
            {mode === 'personal' ? 'Personal Account Profile' : 'Business Administrator Profile'}
          </h2>
          {savedNotice && <span className="text-xs font-medium text-[#15803D]">{savedNotice}</span>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5 text-sm">
            <span className="text-xs font-medium text-[#58526E]">Display name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#D2CCE4] text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6]"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-xs font-medium text-[#58526E]">Email address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#D2CCE4] text-[#1E1B2E] focus:outline-none focus:border-[#5B4CE6]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {mode === 'personal' ? (
            <label className="inline-flex items-center gap-2 text-xs text-[#58526E] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.isGuest}
                onChange={(e) => void onUpdateProfile('personal', { isGuest: e.target.checked })}
                className="accent-[#5B4CE6]"
              />
              <span>Use as guest session</span>
            </label>
          ) : (
            <span className="text-xs text-[#78728F]">{profile.role}</span>
          )}
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#5B4CE6] text-white text-xs font-medium hover:bg-[#4B3CD1] cursor-pointer"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Preferences */}
      <div className="rounded-2xl bg-white border border-[#E5E1F0] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#1E1B2E]">Assistant & Privacy Preferences</h2>

        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-[#EFEBF7]">
          <div>
            <div className="text-sm font-medium text-[#1E1B2E]">AI explanation detail</div>
            <div className="text-xs text-[#58526E]">Choose how simple or detailed the assistant answers should be.</div>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F2EFFA]">
            {(['Simple', 'Balanced', 'Detailed'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => void onUpdateSettings({ plainLanguageLevel: level })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  settings.plainLanguageLevel === level
                    ? 'bg-white text-[#1E1B2E] shadow-xs'
                    : 'text-[#58526E]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {(
          [
            ['maskSensitiveData', 'Automatically redact pasted passwords & API keys', 'Strips likely secrets before saving investigations or requesting AI summaries.'],
            ['showDemoBanner', 'Show demonstration data label banner', 'Keeps a subtle reminder that synthetic breach feeds are for demo purposes.'],
            ['highRiskAlerts', 'Highlight high & critical incident alerts', 'Prioritises administrator and impersonation notifications inside the app.'],
            ['emailDigest', 'Prepare weekly safety digest (simulated)', 'Preferences stored locally for future email connector integration.'],
          ] as const
        ).map(([key, title, desc]) => (
          <label
            key={key}
            className="flex items-center justify-between gap-4 py-2 border-b border-[#EFEBF7] last:border-b-0 cursor-pointer"
          >
            <div>
              <div className="text-sm font-medium text-[#1E1B2E]">{title}</div>
              <div className="text-xs text-[#58526E]">{desc}</div>
            </div>
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={(e) => void onUpdateSettings({ [key]: e.target.checked })}
              className="w-4 h-4 accent-[#5B4CE6] shrink-0"
            />
          </label>
        ))}
      </div>

      {/* Reset Demo State */}
      <div className="rounded-2xl bg-white border border-[#E5E1F0] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#1E1B2E]">Reset Demonstration Workspace</h2>
          <p className="text-xs text-[#58526E] mt-0.5">
            Restore DemoTech Pvt. Ltd. seed assets, synthetic incidents, and starter history.
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#D2CCE4] text-xs font-medium text-[#1E1B2E] hover:bg-[#F3F1FA] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded-lg text-xs text-[#58526E] hover:bg-[#F3F1FA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await onResetDemoData();
                setConfirmReset(false);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-[#B42318] text-white text-xs font-medium hover:bg-[#912018] cursor-pointer"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
