import React, { useState } from 'react';
import { Check, ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { SupportedLanguage } from '../../lib/i18n.ts';
import { useRouter } from '../../lib/router.tsx';
import { User } from '../../types/biznest.ts';

export function SettingsView({
  user,
  onUpdated,
}: {
  user: User;
  onUpdated: (user: User) => void;
}) {
  const { authFetch, logout } = useAuth();
  const { navigate } = useRouter();

  const [name, setName] = useState(user.name || '');
  const [preferredLang, setPreferredLang] = useState<SupportedLanguage>(
    user.preferredLang === 'hi' ? 'hi' : 'en'
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const res = await authFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          preferredLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update settings.');
      onUpdated(data.user);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Business Settings</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your account profile, language preferences, and session.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}
      {saved && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4" />
          Settings saved.
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Account Owner Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Registered Email Address
          </label>
          <input
            type="email"
            disabled
            value={user.email}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Dashboard Language
          </label>
          <select
            value={preferredLang}
            onChange={(e) => setPreferredLang(e.target.value as SupportedLanguage)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="en">English (Primary)</option>
            <option value="hi">हिन्दी — Hindi (Navigation Labels)</option>
          </select>
          <p className="text-xs text-slate-500 mt-1.5">
            BizNest uses a modular translation dictionary ready for full regional language rollout.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Sample Storefront Reference</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Preview &ldquo;The Urban Salon&rdquo; demo page anytime for inspiration.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/b/urban-salon')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
        >
          Open Demo Storefront
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Sign Out</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            End your active BizNest session on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
