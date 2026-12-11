import React, { useState, useEffect } from 'react';
import { 
  Shield, Bell, Globe, User, Lock, Eye, 
  MessageSquare, Heart, AtSign, Mail, AlertTriangle,
  ChevronRight, Check, X
} from 'lucide-react';
import axios from '../utils/axios';
import { useAuth } from '../App';

const AdvancedSettingsPage = () => {
  const [activeSection, setActiveSection] = useState('privacy');
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const { user, logout } = useAuth();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get('/auth/settings');
      setSettings(response.data.settings);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setLoading(false);
    }
  };

  const updateSettings = async (section, data) => {
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      await axios.put('/auth/settings', { [section]: data });

      setSettings({ ...settings, [section]: data });
      setMessage({ type: 'success', text: 'Settings saved successfully!' });
      
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to save settings' 
      });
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
      <div className="flex items-center justify-center h-screen">
        <div className="text-gray-500 dark:text-gray-400">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-300 dark:border-gray-700">
          <h1 className="text-2xl font-semibold dark:text-white">Advanced Settings</h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
            Manage your privacy, notifications, and account preferences
          </p>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Sidebar */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-gray-300 dark:border-gray-700">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between ${
                    activeSection === section.id 
                      ? 'border-l-2 border-blue-500 bg-gray-50 dark:bg-gray-700' 
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${
                      section.id === 'danger' ? 'text-red-500' : 'dark:text-gray-300'
                    }`} />
                    <span className={`font-medium ${
                      section.id === 'danger' ? 'text-red-500' : 'dark:text-white'
                    }`}>
                      {section.label}
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="flex-1 p-6">
            {message.text && (
              <div className={`mb-4 p-3 rounded-lg ${
                message.type === 'success' 
                  ? 'bg-green-50 dark:bg-green-900 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-700' 
                  : 'bg-red-50 dark:bg-red-900 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-700'
              }`}>
                {message.text}
              </div>
            )}

            {activeSection === 'privacy' && (
              <PrivacySettings 
                settings={settings.privacy} 
                onUpdate={(data) => updateSettings('privacy', data)}
                saving={saving}
              />
            )}

            {activeSection === 'notifications' && (
              <NotificationSettings 
                settings={settings.notifications} 
                onUpdate={(data) => updateSettings('notifications', data)}
                saving={saving}
              />
            )}

            {activeSection === 'account' && (
              <AccountSettings 
                settings={settings.account} 
                user={user}
                onUpdate={(data) => updateSettings('account', data)}
                saving={saving}
              />
            )}

            {activeSection === 'danger' && (
              <DangerZone user={user} logout={logout} />
            )}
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
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4 dark:text-white">Privacy & Security</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
          Control who can see your content and interact with you
        </p>
      </div>

      <SettingItem
        icon={<Lock className="w-5 h-5" />}
        title="Private Account"
        description="When your account is private, only people you approve can see your posts"
        action={
          <ToggleSwitch 
            enabled={localSettings.isPrivate} 
            onChange={() => handleToggle('isPrivate')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<Eye className="w-5 h-5" />}
        title="Activity Status"
        description="Show your activity status to others (online, last seen)"
        action={
          <ToggleSwitch 
            enabled={localSettings.showActivityStatus} 
            onChange={() => handleToggle('showActivityStatus')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<AtSign className="w-5 h-5" />}
        title="Allow Tagging"
        description="Let others tag you in their posts and stories"
        action={
          <ToggleSwitch 
            enabled={localSettings.allowTagging} 
            onChange={() => handleToggle('allowTagging')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<MessageSquare className="w-5 h-5" />}
        title="Who Can Comment"
        description="Control who can comment on your posts"
        action={
          <select
            value={localSettings.allowComments}
            onChange={(e) => handleSelectChange('allowComments', e.target.value)}
            disabled={saving}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4 dark:text-white">Notifications</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
          Choose what notifications you want to receive
        </p>
      </div>

      <SettingItem
        icon={<Heart className="w-5 h-5 text-red-500" />}
        title="Likes"
        description="Get notified when someone likes your posts"
        action={
          <ToggleSwitch 
            enabled={localSettings.likes} 
            onChange={() => handleToggle('likes')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<MessageSquare className="w-5 h-5 text-green-500" />}
        title="Comments"
        description="Get notified when someone comments on your posts"
        action={
          <ToggleSwitch 
            enabled={localSettings.comments} 
            onChange={() => handleToggle('comments')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<User className="w-5 h-5 text-blue-500" />}
        title="New Followers"
        description="Get notified when someone follows you"
        action={
          <ToggleSwitch 
            enabled={localSettings.follows} 
            onChange={() => handleToggle('follows')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<AtSign className="w-5 h-5 text-purple-500" />}
        title="Mentions"
        description="Get notified when someone mentions you"
        action={
          <ToggleSwitch 
            enabled={localSettings.mentions} 
            onChange={() => handleToggle('mentions')}
            disabled={saving}
          />
        }
      />

      <SettingItem
        icon={<Mail className="w-5 h-5 text-indigo-500" />}
        title="Direct Messages"
        description="Get notified for new direct messages"
        action={
          <ToggleSwitch 
            enabled={localSettings.directMessages} 
            onChange={() => handleToggle('directMessages')}
            disabled={saving}
          />
        }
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
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4 dark:text-white">Account</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
          Manage your account preferences
        </p>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
        <div className="flex items-start gap-3">
          {user?.isVerified ? (
            <Check className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
          ) : (
            <X className="w-5 h-5 text-gray-400 flex-shrink-0" />
          )}
          <div>
            <p className="font-semibold text-blue-900 dark:text-blue-300">
              {user?.isVerified ? 'Verified Account' : 'Account Not Verified'}
            </p>
            <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
              {user?.isVerified 
                ? 'Your account is verified with a blue checkmark' 
                : 'Verified accounts get a blue checkmark badge'}
            </p>
          </div>
        </div>
      </div>

      <SettingItem
        icon={<Globe className="w-5 h-5" />}
        title="Language"
        description="Choose your preferred language"
        action={
          <select
            value={localSettings.language}
            onChange={(e) => handleSelectChange('language', e.target.value)}
            disabled={saving}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
        icon={<Globe className="w-5 h-5" />}
        title="Timezone"
        description="Set your timezone for accurate timestamps"
        action={
          <select
            value={localSettings.timezone}
            onChange={(e) => handleSelectChange('timezone', e.target.value)}
            disabled={saving}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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

const DangerZone = ({ user, logout }) => {
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDeactivate = async () => {
    if (!password) {
      setError('Please enter your password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await axios.post('/auth/deactivate', { password });

      alert('Account deactivated. You will be logged out.');
      logout();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to deactivate account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4 text-red-600 dark:text-red-400">Danger Zone</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
          Irreversible actions that will affect your account
        </p>
      </div>

      <div className="border-2 border-red-200 dark:border-red-800 rounded-lg p-6 bg-red-50 dark:bg-red-900/20">
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="font-semibold text-red-900 dark:text-red-300 mb-1">
              Deactivate Account
            </h3>
            <p className="text-sm text-red-700 dark:text-red-400">
              Deactivating your account will hide your profile and content. You can reactivate anytime by logging back in.
            </p>
          </div>
        </div>

        {!showDeactivate ? (
          <button
            onClick={() => setShowDeactivate(true)}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
          >
            Deactivate Account
          </button>
        ) : (
          <div className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password to confirm"
              className="w-full px-4 py-2 border border-red-300 dark:border-red-700 dark:bg-red-900/30 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            {error && (
              <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={handleDeactivate}
                disabled={loading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold disabled:opacity-50"
              >
                {loading ? 'Deactivating...' : 'Confirm Deactivation'}
              </button>
              <button
                onClick={() => {
                  setShowDeactivate(false);
                  setPassword('');
                  setError('');
                }}
                className="px-4 py-2 bg-gray-300 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SettingItem = ({ icon, title, description, action }) => (
  <div className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700 last:border-0">
    <div className="flex items-start gap-3 flex-1">
      <div className="text-gray-600 dark:text-gray-400 mt-1">{icon}</div>
      <div className="flex-1">
        <h3 className="font-semibold dark:text-white">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{description}</p>
      </div>
    </div>
    <div className="ml-4">{action}</div>
  </div>
);

const ToggleSwitch = ({ enabled, onChange, disabled }) => (
  <button
    onClick={onChange}
    disabled={disabled}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 ${
      enabled ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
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