import React, { useEffect, useMemo, useState } from 'react';
import {
  Settings,
  Shield,
  Globe,
  Server,
  Bell,
  Save,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  Loader2,
  Info,
  Lock,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface SystemSettings {
  site_name: string;
  site_description: string;
  admin_email: string;
  maintenance_mode: boolean;
  registration_enabled: boolean;
  max_upload_size: number;
  session_timeout: number;
  backup_frequency: string;
  email_notifications: boolean;
  security_alerts: boolean;
}

const EDITABLE_FIELDS: (keyof SystemSettings)[] = [
  'site_name',
  'site_description',
  'admin_email',
  'maintenance_mode',
  'registration_enabled',
  'max_upload_size',
  'session_timeout',
  'backup_frequency',
  'email_notifications',
  'security_alerts',
];

const BACKUP_OPTIONS = ['hourly', 'daily', 'weekly', 'monthly'];
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'es-MX', name: 'Spanish (Mexico)' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ar', name: 'Arabic' },
  { code: 'he', name: 'Hebrew' },
  { code: 'tl', name: 'Tagalog' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'hy', name: 'Armenian' },
];

type Banner = { type: 'success' | 'error'; message: string } | null;
type FieldErrors = Partial<Record<keyof SystemSettings, string>>;

const pickEditable = (row: Record<string, unknown>): SystemSettings => ({
  site_name: String(row.site_name ?? ''),
  site_description: String(row.site_description ?? ''),
  admin_email: String(row.admin_email ?? ''),
  maintenance_mode: Boolean(row.maintenance_mode),
  registration_enabled: Boolean(row.registration_enabled),
  max_upload_size: Number(row.max_upload_size ?? 50),
  session_timeout: Number(row.session_timeout ?? 24),
  backup_frequency: String(row.backup_frequency ?? 'daily'),
  email_notifications: Boolean(row.email_notifications),
  security_alerts: Boolean(row.security_alerts),
});

const validate = (s: SystemSettings): FieldErrors => {
  const errors: FieldErrors = {};
  const name = s.site_name.trim();
  if (!name) errors.site_name = 'Site name is required.';
  else if (name.length > 120) errors.site_name = 'Site name must be 120 characters or fewer.';
  if (s.site_description.length > 500) errors.site_description = 'Description must be 500 characters or fewer.';
  if (!EMAIL_PATTERN.test(s.admin_email.trim())) errors.admin_email = 'Enter a valid email address.';
  if (!Number.isInteger(s.session_timeout) || s.session_timeout < 1 || s.session_timeout > 168)
    errors.session_timeout = 'Choose a whole number between 1 and 168.';
  if (!Number.isInteger(s.max_upload_size) || s.max_upload_size < 1 || s.max_upload_size > 100)
    errors.max_upload_size = 'Choose a whole number between 1 and 100.';
  if (!BACKUP_OPTIONS.includes(s.backup_frequency)) errors.backup_frequency = 'Choose a valid frequency.';
  return errors;
};

const friendlyError = (err: { code?: string; message?: string } | null): string => {
  if (!err) return 'Something went wrong. Please try again.';
  if (err.code === '42501') return 'You do not have permission to change these settings.';
  if (err.code === '23514') return 'One of the values is outside the allowed range. Please check the form.';
  if (err.message?.toLowerCase().includes('fetch')) return 'Could not reach the server. Check your connection and try again.';
  return 'Could not save settings. Please try again.';
};

const inputClass = (hasError: boolean) =>
  `w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 transition-colors ${
    hasError
      ? 'border-red-400 focus:ring-red-200 focus:border-red-500'
      : 'border-gray-300 focus:ring-teal-200 focus:border-teal-500'
  }`;

const FieldError: React.FC<{ message?: string }> = ({ message }) =>
  message ? <p className="mt-1 text-xs text-red-600">{message}</p> : null;

interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint: string;
}

const Toggle: React.FC<ToggleProps> = ({ checked, onChange, label, hint }) => (
  <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-teal-300 hover:bg-teal-50/40 transition-colors cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
    />
    <span>
      <span className="block text-sm font-medium text-gray-800">{label}</span>
      <span className="block text-xs text-gray-500 mt-0.5">{hint}</span>
    </span>
  </label>
);

const SettingsPanel: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [saved, setSaved] = useState<SystemSettings | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [activeTab, setActiveTab] = useState('general');

  const fetchSettings = async () => {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await supabase
      .from('system_settings')
      .select('*')
      .eq('id', true)
      .maybeSingle();
    if (error) {
      setLoadError('Could not load settings. Please refresh and try again.');
    } else if (!data) {
      setLoadError('Settings are only available to administrators. Sign in with an admin account to continue.');
    } else {
      const values = pickEditable(data);
      setSettings(values);
      setSaved(values);
      setUpdatedAt(data.updated_at ?? null);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    if (banner?.type !== 'success') return;
    const timer = window.setTimeout(() => setBanner(null), 4000);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const isDirty = useMemo(
    () => !!settings && !!saved && EDITABLE_FIELDS.some((k) => settings[k] !== saved[k]),
    [settings, saved]
  );

  const update = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const updateNumber = (key: 'session_timeout' | 'max_upload_size', raw: string) => {
    const parsed = raw === '' ? NaN : Number(raw);
    update(key, parsed);
  };

  const handleReset = () => {
    if (!saved) return;
    setSettings(saved);
    setFieldErrors({});
    setBanner(null);
  };

  const handleSave = async () => {
    if (!settings || !isDirty) return;
    const errors = validate(settings);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setBanner({ type: 'error', message: 'Please fix the highlighted fields before saving.' });
      return;
    }

    setSaving(true);
    setBanner(null);
    const payload: SystemSettings = {
      ...settings,
      site_name: settings.site_name.trim(),
      site_description: settings.site_description.trim(),
      admin_email: settings.admin_email.trim(),
    };
    const { data, error } = await supabase
      .from('system_settings')
      .update(payload)
      .eq('id', true)
      .select('*')
      .maybeSingle();
    setSaving(false);

    if (error) {
      setBanner({ type: 'error', message: friendlyError(error) });
      return;
    }
    if (!data) {
      setBanner({ type: 'error', message: 'You do not have permission to change these settings.' });
      return;
    }
    const values = pickEditable(data);
    setSettings(values);
    setSaved(values);
    setUpdatedAt(data.updated_at ?? null);
    setBanner({ type: 'success', message: 'Settings saved.' });
  };

  const tabs = [
    { id: 'general', name: 'General', icon: Settings },
    { id: 'security', name: 'Security', icon: Shield },
    { id: 'translation', name: 'Translation', icon: Globe },
    { id: 'system', name: 'System', icon: Server },
    { id: 'notifications', name: 'Notifications', icon: Bell },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>Loading settings...</span>
      </div>
    );
  }

  if (loadError || !settings) {
    return (
      <div className="max-w-xl mx-auto mt-12 bg-white rounded-lg shadow p-8 text-center">
        <Lock className="h-10 w-10 text-gray-400 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Settings unavailable</h2>
        <p className="text-sm text-gray-600 mb-6">{loadError}</p>
        <button
          onClick={fetchSettings}
          className="px-4 py-2 rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
          <p className="text-gray-600">Configure system-wide settings and preferences</p>
          {updatedAt && (
            <p className="text-xs text-gray-400 mt-1">
              Last saved {new Date(updatedAt).toLocaleString()}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isDirty && <span className="text-xs font-medium text-amber-600">Unsaved changes</span>}
          <button
            onClick={handleReset}
            disabled={!isDirty || saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!isDirty || saving}
            className="inline-flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-lg border p-4 text-sm ${
            banner.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <span>{banner.message}</span>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="border-b border-gray-200 overflow-x-auto">
          <nav className="flex gap-8 px-6">
            {tabs.map((tab) => {
              const hasError =
                (tab.id === 'general' && (fieldErrors.site_name || fieldErrors.admin_email || fieldErrors.site_description)) ||
                (tab.id === 'security' && (fieldErrors.session_timeout || fieldErrors.max_upload_size)) ||
                (tab.id === 'system' && fieldErrors.backup_frequency);
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? 'border-teal-500 text-teal-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.name}
                  {hasError && <span className="h-2 w-2 rounded-full bg-red-500" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Site Name</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={settings.site_name}
                    onChange={(e) => update('site_name', e.target.value)}
                    className={inputClass(!!fieldErrors.site_name)}
                  />
                  <FieldError message={fieldErrors.site_name} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Admin Email</label>
                  <input
                    type="email"
                    value={settings.admin_email}
                    onChange={(e) => update('admin_email', e.target.value)}
                    className={inputClass(!!fieldErrors.admin_email)}
                  />
                  <FieldError message={fieldErrors.admin_email} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Site Description</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={settings.site_description}
                  onChange={(e) => update('site_description', e.target.value)}
                  className={inputClass(!!fieldErrors.site_description)}
                />
                <div className="flex justify-between">
                  <FieldError message={fieldErrors.site_description} />
                  <span className="ms-auto mt-1 text-xs text-gray-400">{settings.site_description.length}/500</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Toggle
                  checked={settings.maintenance_mode}
                  onChange={(v) => update('maintenance_mode', v)}
                  label="Maintenance Mode"
                  hint="Intended to disable public access"
                />
                <Toggle
                  checked={settings.registration_enabled}
                  onChange={(v) => update('registration_enabled', v)}
                  label="User Registration"
                  hint="Intended to allow new user signups"
                />
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Session Timeout (hours)</label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    step={1}
                    value={Number.isNaN(settings.session_timeout) ? '' : settings.session_timeout}
                    onChange={(e) => updateNumber('session_timeout', e.target.value)}
                    className={inputClass(!!fieldErrors.session_timeout)}
                  />
                  <FieldError message={fieldErrors.session_timeout} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Max Upload Size (MB)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={Number.isNaN(settings.max_upload_size) ? '' : settings.max_upload_size}
                    onChange={(e) => updateNumber('max_upload_size', e.target.value)}
                    className={inputClass(!!fieldErrors.max_upload_size)}
                  />
                  <FieldError message={fieldErrors.max_upload_size} />
                </div>
              </div>
              <Toggle
                checked={settings.security_alerts}
                onChange={(v) => update('security_alerts', v)}
                label="Security Alerts"
                hint="Email notifications for security events"
              />
            </div>
          )}

          {activeTab === 'translation' && (
            <div className="space-y-6">
              <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                <Info className="h-5 w-5 shrink-0" />
                <p>
                  Dynamic translation runs through the site's secure translation service. Service keys are managed
                  on the server and are not editable here.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Supported Languages</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {LANGUAGES.map((lang) => (
                    <div key={lang.code} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                      <span className="text-xs font-mono text-gray-500 w-12">{lang.code}</span>
                      <span className="text-sm text-gray-800">{lang.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className="max-w-sm">
                <label className="block text-sm font-medium text-gray-700 mb-2">Backup Frequency</label>
                <select
                  value={settings.backup_frequency}
                  onChange={(e) => update('backup_frequency', e.target.value)}
                  className={inputClass(!!fieldErrors.backup_frequency)}
                >
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
                <FieldError message={fieldErrors.backup_frequency} />
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Toggle
                checked={settings.email_notifications}
                onChange={(v) => update('email_notifications', v)}
                label="Email Notifications"
                hint="Receive email alerts for important events"
              />
              <Toggle
                checked={settings.security_alerts}
                onChange={(v) => update('security_alerts', v)}
                label="Security Alerts"
                hint="Immediate notifications for security events"
              />
            </div>
          )}
        </div>

        <div className="flex items-start gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4 text-xs text-gray-500">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            These preferences are saved securely and only administrators can view or change them. Maintenance mode,
            registration, session timeout, upload size, backup frequency and notification preferences are stored
            for reference and do not yet change how the site behaves.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
