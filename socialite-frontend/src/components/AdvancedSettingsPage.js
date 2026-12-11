import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Bell, Globe, User, Lock, Eye,
  MessageSquare, Heart, AtSign, Mail, AlertTriangle,
  ChevronRight, Check, X, ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { usePrefersReducedMotion } from '../utils/hooks';

const AdvancedSettingsPage = () => {
  const [activeSection, setActiveSection] = useState('privacy');
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  const fetchSettings = useCallback(async () => {
    try {
      const response = await axios.get('/auth/settings');
      setSettings(response.data.settings || {
        privacy: { isPrivate: false, showActivityStatus: true, allowTagging: true, allowComments: 'everyone' },
        notifications: { likes: true, comments: true, follows: true, mentions: true, directMessages: true },
        account: { language: 'en', timezone: 'UTC' },
      });
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSettings = async (section, data) => {
    setSaving(true);
    try {
      await axios.put('/auth/settings', { [section]: data });
      setSettings(prev => ({ ...prev, [section]: data }));
      toast.success('Settings saved');
    } catch (error) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const sections = [
    { id: 'privacy', icon: Shield, label: 'Privacy & Security' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'account', icon: User, label: 'Account' },
    { id: 'danger', icon: AlertTriangle, label: 'Danger Zone' },
  ];

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="w-8 h-8 border-2 border-coral-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/settings')}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C5752] dark:text-[#A8A29E] hover:text-coral-600 transition-colors mb-4 min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Settings</span>
      </button>

      <div className="card-base overflow-hidden shadow-sm">
        {/* Header */}
        <div className="p-6 border-b border-[#E8E4DF] dark:border-[#2E2E2E]">
          <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">
            Privacy &amp; Advanced
          </h1>
          <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
            Control privacy, notification preferences, and account safety
          </p>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Sidebar */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-[#E8E4DF] dark:border-[#2E2E2E] bg-[#FAFAF8] dark:bg-[#1A1A1A] p-3 space-y-1">
            {sections.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full p-3 text-left rounded-xl transition-colors flex items-center justify-between text-xs font-semibold min-h-[44px] ${
                    isActive
                      ? section.id === 'danger'
                        ? 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                        : 'bg-coral-50 dark:bg-coral-950/40 text-coral-700 dark:text-coral-300'
                      : 'text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${section.id === 'danger' ? 'text-red-600 dark:text-red-400' : ''}`} />
                    <span>{section.label}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-50" />
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="flex-1 p-6 md:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16, ease: 'easeOut' }}
              >
                {activeSection === 'privacy' && (
                  <PrivacySettings
                    settings={settings.privacy || {}}
                    onUpdate={(data) => updateSettings('privacy', data)}
                    saving={saving}
                  />
                )}

                {activeSection === 'notifications' && (
                  <NotificationSettings
                    settings={settings.notifications || {}}
                    onUpdate={(data) => updateSettings('notifications', data)}
                    saving={saving}
                  />
                )}

                {activeSection === 'account' && (
                  <AccountSettings
                    settings={settings.account || {}}
                    user={user}
                    onUpdate={(data) => updateSettings('account', data)}
                    saving={saving}
                  />
                )}

                {activeSection === 'danger' && (
                  <DangerZone logout={logout} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

const PrivacySettings = ({ settings, onUpdate, saving }) => {
  const [localSettings, setLocalSettings] = useState(settings);

  const handleToggle = (key) => {
    const updated = { ...localSettings, [key]: !localSettings[key] };
    setLocalSettings(updated);
    onUpdate(updated);
  };

  const handleSelectChange = (key, value) => {
    const updated = { ...localSettings, [key]: value };
    setLocalSettings(updated);
    onUpdate(updated);
  };

  return (
    <div className="space-y-2">
      <div className="mb-4">
        <h2 className="text-xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">Privacy &amp; Security</h2>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
          Control who can see your content and interact with you
        </p>
      </div>

      <SettingItem
        icon={<Lock className="w-4 h-4" />}
        title="Private Account"
        description="Only approved followers can see your posts"
        action={
          <ToggleSwitch
            label="Toggle private account"
            enabled={!!localSettings.isPrivate}
            onChange={() => handleToggle('isPrivate')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<Eye className="w-4 h-4" />}
        title="Activity Status"
        description="Show your activity status to others"
        action={
          <ToggleSwitch
            label="Toggle activity status"
            enabled={!!localSettings.showActivityStatus}
            onChange={() => handleToggle('showActivityStatus')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<AtSign className="w-4 h-4" />}
        title="Allow Tagging"
        description="Let others tag you in their posts and stories"
        action={
          <ToggleSwitch
            label="Toggle allow tagging"
            enabled={!!localSettings.allowTagging}
            onChange={() => handleToggle('allowTagging')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<MessageSquare className="w-4 h-4" />}
        title="Who Can Comment"
        description="Control who can comment on your posts"
        action={
          <select
            aria-label="Who can comment"
            value={localSettings.allowComments || 'everyone'}
            onChange={(e) => handleSelectChange('allowComments', e.target.value)}
            disabled={saving}
            className="px-3 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] text-[#1A1A1A] dark:text-[#F0EDEA] rounded-xl text-xs focus:outline-none focus:border-coral-500 min-h-[40px]"
          >
            <option value="everyone">Everyone</option>
            <option value="following">People I Follow</option>
            <option value="off">Off</option>
          </select>
        }
      />
    </div>
  );
};

const NotificationSettings = ({ settings, onUpdate, saving }) => {
  const [localSettings, setLocalSettings] = useState(settings);

  const handleToggle = (key) => {
    const updated = { ...localSettings, [key]: !localSettings[key] };
    setLocalSettings(updated);
    onUpdate(updated);
  };

  return (
    <div className="space-y-2">
      <div className="mb-4">
        <h2 className="text-xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">Notifications</h2>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
          Choose which activity alerts you receive
        </p>
      </div>

      <SettingItem
        icon={<Heart className="w-4 h-4 text-heart" />}
        title="Likes"
        description="Notify when someone likes your posts"
        action={<ToggleSwitch label="Likes notifications" enabled={!!localSettings.likes} onChange={() => handleToggle('likes')} disabled={saving} />}
      />

      <SettingItem
        icon={<MessageSquare className="w-4 h-4 text-coral-600 dark:text-coral-400" />}
        title="Comments"
        description="Notify when someone comments on your posts"
        action={<ToggleSwitch label="Comments notifications" enabled={!!localSettings.comments} onChange={() => handleToggle('comments')} disabled={saving} />}
      />

      <SettingItem
        icon={<User className="w-4 h-4 text-calm-600 dark:text-calm-400" />}
        title="New Followers"
        description="Notify when someone starts following you"
        action={<ToggleSwitch label="Follower notifications" enabled={!!localSettings.follows} onChange={() => handleToggle('follows')} disabled={saving} />}
      />

      <SettingItem
        icon={<AtSign className="w-4 h-4 text-calm-600 dark:text-calm-400" />}
        title="Mentions"
        description="Notify when someone mentions @you"
        action={<ToggleSwitch label="Mention notifications" enabled={!!localSettings.mentions} onChange={() => handleToggle('mentions')} disabled={saving} />}
      />

      <SettingItem
        icon={<Mail className="w-4 h-4 text-coral-600 dark:text-coral-400" />}
        title="Direct Messages"
        description="Notify for new direct messages"
        action={<ToggleSwitch label="Direct message notifications" enabled={!!localSettings.directMessages} onChange={() => handleToggle('directMessages')} disabled={saving} />}
      />
    </div>
  );
};

const AccountSettings = ({ settings, user, onUpdate, saving }) => {
  const [localSettings, setLocalSettings] = useState(settings);

  const handleSelectChange = (key, value) => {
    const updated = { ...localSettings, [key]: value };
    setLocalSettings(updated);
    onUpdate(updated);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">Account</h2>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
          Manage your language, timezone, and account verification status
        </p>
      </div>

      <div className="bg-calm-50 dark:bg-calm-900/30 border border-calm-200 dark:border-calm-700/50 rounded-xl p-4">
        <div className="flex items-start gap-3">
          {user?.isVerified ? (
            <Check className="w-5 h-5 text-coral-600 dark:text-coral-400 flex-shrink-0" />
          ) : (
            <X className="w-5 h-5 text-[#5C5752] dark:text-[#A8A29E] flex-shrink-0" />
          )}
          <div>
            <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">
              {user?.isVerified ? 'Verified Account' : 'Standard Account'}
            </p>
            <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-0.5">
              Signed in as @{user?.username} ({user?.email})
            </p>
          </div>
        </div>
      </div>

      <SettingItem
        icon={<Globe className="w-4 h-4" />}
        title="Language"
        description="Preferred interface language"
        action={
          <select
            aria-label="Language"
            value={localSettings.language || 'en'}
            onChange={(e) => handleSelectChange('language', e.target.value)}
            disabled={saving}
            className="px-3 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] text-[#1A1A1A] dark:text-[#F0EDEA] rounded-xl text-xs focus:outline-none focus:border-coral-500 min-h-[40px]"
          >
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
            <option value="de">Deutsch</option>
            <option value="pt">Português</option>
          </select>
        }
      />

      <SettingItem
        icon={<Globe className="w-4 h-4" />}
        title="Timezone"
        description="Used for post and message timestamps"
        action={
          <select
            aria-label="Timezone"
            value={localSettings.timezone || 'UTC'}
            onChange={(e) => handleSelectChange('timezone', e.target.value)}
            disabled={saving}
            className="px-3 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] text-[#1A1A1A] dark:text-[#F0EDEA] rounded-xl text-xs focus:outline-none focus:border-coral-500 min-h-[40px]"
          >
            <option value="UTC">UTC</option>
            <option value="America/New_York">Eastern Time</option>
            <option value="America/Chicago">Central Time</option>
            <option value="America/Denver">Mountain Time</option>
            <option value="America/Los_Angeles">Pacific Time</option>
            <option value="Europe/London">London</option>
            <option value="Asia/Kolkata">India</option>
          </select>
        }
      />
    </div>
  );
};

const DangerZone = ({ logout }) => {
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDeactivate = async (e) => {
    e.preventDefault();
    if (!password) {
      setError('Please enter your password to confirm');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await axios.post('/auth/deactivate', { password });
      toast.success('Account deactivated. Signing you out…');
      logout();
    } catch (err) {
      setError(err.message || 'Failed to deactivate account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-serif italic text-red-600 dark:text-red-400">Danger Zone</h2>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
          Sensitive account actions require password confirmation
        </p>
      </div>

      <div className="border border-red-200 dark:border-red-900/60 rounded-2xl p-5 bg-red-50/60 dark:bg-red-950/20">
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-sm text-red-900 dark:text-red-200 mb-1">
              Deactivate Account
            </h3>
            <p className="text-xs text-red-800 dark:text-red-300 leading-relaxed">
              Deactivating hides your profile and signs you out across sessions. You can reactivate by signing back in.
            </p>
          </div>
        </div>

        {!showDeactivate ? (
          <button
            onClick={() => setShowDeactivate(true)}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold transition-colors min-h-[44px]"
          >
            Deactivate Account
          </button>
        ) : (
          <form onSubmit={handleDeactivate} className="space-y-3">
            <label htmlFor="deactivate-password" className="sr-only">
              Confirm password
            </label>
            <input
              id="deactivate-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password to confirm"
              className="w-full px-4 py-2.5 bg-[#FFFFFF] dark:bg-[#1E1E1E] border border-red-300 dark:border-red-800 rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] focus:outline-none focus:border-red-500 min-h-[44px]"
            />
            {error && (
              <p role="alert" className="text-red-700 dark:text-red-400 text-xs font-medium">{error}</p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50 min-h-[44px]"
              >
                {loading ? 'Deactivating…' : 'Confirm Deactivation'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeactivate(false);
                  setPassword('');
                  setError('');
                }}
                className="px-4 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] text-[#1A1A1A] dark:text-[#F0EDEA] rounded-xl text-xs font-medium border border-[#E8E4DF] dark:border-[#383838] min-h-[44px]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

const SettingItem = ({ icon, title, description, action }) => (
  <div className="flex items-center justify-between py-4 border-b border-[#E8E4DF] dark:border-[#2E2E2E] last:border-0 gap-4">
    <div className="flex items-start gap-3 flex-1 min-w-0">
      <div className="text-[#5C5752] dark:text-[#A8A29E] mt-0.5 flex-shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">{title}</h3>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-0.5">{description}</p>
      </div>
    </div>
    <div className="flex-shrink-0">{action}</div>
  </div>
);

const ToggleSwitch = ({ label, enabled, onChange, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    aria-label={label}
    onClick={onChange}
    disabled={disabled}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50 ${
      enabled ? 'bg-coral-600' : 'bg-[#D6D2CC] dark:bg-[#383838]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
        enabled ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

export default AdvancedSettingsPage;
