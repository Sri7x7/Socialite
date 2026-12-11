import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, LogOut, Shield, Trash2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { mediaUrl } from '../utils/media';

const SettingsPage = () => {
  const { user, logout, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="card-base overflow-hidden shadow-sm">
        {/* Header */}
        <div className="p-6 border-b border-[#E8E4DF] dark:border-[#2E2E2E]">
          <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">Settings</h1>
          <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
            Manage your account preferences, security, and profile information
          </p>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Sidebar */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-[#E8E4DF] dark:border-[#2E2E2E] bg-[#FAFAF8] dark:bg-[#1A1A1A] p-3 space-y-1">
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full p-3 text-left rounded-xl transition-colors flex items-center gap-3 text-sm font-medium min-h-[44px] ${
                activeTab === 'profile'
                  ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-700 dark:text-coral-300 font-semibold'
                  : 'text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>

            <button
              onClick={() => setActiveTab('password')}
              className={`w-full p-3 text-left rounded-xl transition-colors flex items-center gap-3 text-sm font-medium min-h-[44px] ${
                activeTab === 'password'
                  ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-700 dark:text-coral-300 font-semibold'
                  : 'text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
              }`}
            >
              <Lock className="w-4 h-4" />
              <span>Password &amp; Security</span>
            </button>

            <button
              onClick={() => navigate('/settings/advanced')}
              className="w-full p-3 text-left rounded-xl transition-colors flex items-center gap-3 text-sm font-medium text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] min-h-[44px]"
            >
              <Shield className="w-4 h-4" />
              <span>Privacy &amp; Advanced</span>
            </button>

            <button
              onClick={logout}
              className="w-full p-3 text-left rounded-xl transition-colors flex items-center gap-3 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 min-h-[44px]"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 p-6 md:p-8">
            {activeTab === 'profile' && <EditProfileTab user={user} updateUser={updateUser} />}
            {activeTab === 'password' && <ChangePasswordTab />}
          </div>
        </div>
      </div>
    </div>
  );
};

const EditProfileTab = ({ user, updateUser }) => {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [loading, setLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef(null);

  const isFullNameValid = fullName.trim().length >= 2;
  const isUsernameValid = /^[a-zA-Z0-9_]{3,30}$/.test(username);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFullNameValid || !isUsernameValid) {
      toast.error('Please enter a valid name and username (3–30 alphanumeric/underscore)');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.put('/auth/profile', {
        fullName: fullName.trim(),
        username: username.trim(),
        bio: bio.trim(),
      });

      if (updateUser) {
        updateUser(response.data.user);
      }
      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB');
      return;
    }

    setUploadingPhoto(true);
    const formData = new FormData();
    formData.append('photo', file);

    try {
      const response = await axios.post('/upload/profile-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (updateUser) {
        updateUser(response.data.user);
      }
      toast.success('Profile picture updated!');
    } catch (error) {
      toast.error(error.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!window.confirm('Remove profile photo?')) return;

    setUploadingPhoto(true);
    try {
      const response = await axios.delete('/upload/profile-photo');
      if (updateUser) {
        updateUser(response.data.user);
      }
      toast.success('Profile photo removed');
    } catch (error) {
      toast.error(error.message || 'Failed to remove photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <div className="space-y-6 max-w-xl">
      {/* Profile Photo */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-3">
          Profile Photo
        </label>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center text-xl font-bold border border-coral-200 dark:border-coral-800 overflow-hidden">
            {user?.profilePic ? (
              <img src={mediaUrl(user.profilePic)} alt={user.username} className="w-full h-full object-cover" />
            ) : (
              <span>{user?.username?.[0]?.toUpperCase()}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="px-4 py-2 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-[#E8E4DF] dark:hover:bg-[#333333] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] transition-colors min-h-[40px]"
            >
              {uploadingPhoto ? 'Uploading…' : 'Change Photo'}
            </button>
            {user?.profilePic && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                aria-label="Remove profile photo"
                className="p-2.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
                title="Remove photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="settings-fullname" className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-1.5">
            Full Name
          </label>
          <input
            id="settings-fullname"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={`w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] focus:outline-none min-h-[44px] ${
              isFullNameValid
                ? 'border-emerald-600/60 focus:border-emerald-600'
                : 'border-red-500 focus:border-red-500'
            }`}
            required
          />
        </div>

        <div>
          <label htmlFor="settings-username" className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-1.5">
            Username
          </label>
          <input
            id="settings-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={`w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] focus:outline-none min-h-[44px] ${
              isUsernameValid
                ? 'border-emerald-600/60 focus:border-emerald-600'
                : 'border-red-500 focus:border-red-500'
            }`}
            required
          />
        </div>

        <div>
          <label htmlFor="settings-bio" className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-1.5">
            Bio
          </label>
          <textarea
            id="settings-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows="3"
            maxLength={150}
            placeholder="Tell us about yourself…"
            className="w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] focus:outline-none focus:border-coral-500 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 bg-coral-600 hover:bg-coral-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors shadow-sm min-h-[44px]"
        >
          {loading ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

const ChangePasswordTab = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const isNewValid = newPassword.length >= 6 && newPassword !== currentPassword;
  const isConfirmValid = confirmPassword.length >= 6 && confirmPassword === newPassword;
  const canSubmit = currentPassword.length > 0 && isNewValid && isConfirmValid && !saving;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSaving(true);
    try {
      const response = await axios.put('/auth/password', {
        currentPassword,
        newPassword,
      });
      toast.success(response.data.message || 'Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error(error.message || 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-xl" noValidate>
      <div className="p-4 rounded-xl bg-calm-50 dark:bg-calm-900/30 border border-calm-200 dark:border-calm-700/50 text-xs text-calm-800 dark:text-calm-200 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-calm-600 dark:text-calm-400" />
        <span>Use at least 6 characters with a password you haven&apos;t used elsewhere.</span>
      </div>

      <div>
        <label htmlFor="current-password" className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-1.5">
          Current Password
        </label>
        <input
          id="current-password"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Enter your current password"
          className="w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 min-h-[44px]"
          required
        />
      </div>

      <div>
        <label htmlFor="new-password" className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-1.5">
          New Password
        </label>
        <input
          id="new-password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Minimum 6 characters"
          className={`w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none min-h-[44px] ${
            !newPassword
              ? 'border-[#E8E4DF] dark:border-[#383838] focus:border-coral-500'
              : isNewValid
              ? 'border-emerald-600/70 focus:border-emerald-600'
              : 'border-red-500 focus:border-red-500'
          }`}
          required
        />
        {newPassword && newPassword === currentPassword && (
          <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
            New password must differ from current password
          </p>
        )}
      </div>

      <div>
        <label htmlFor="confirm-password" className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-1.5">
          Confirm New Password
        </label>
        <input
          id="confirm-password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter new password"
          className={`w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none min-h-[44px] ${
            !confirmPassword
              ? 'border-[#E8E4DF] dark:border-[#383838] focus:border-coral-500'
              : isConfirmValid
              ? 'border-emerald-600/70 focus:border-emerald-600'
              : 'border-red-500 focus:border-red-500'
          }`}
          required
        />
        {confirmPassword && confirmPassword !== newPassword && (
          <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
            Passwords do not match
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="px-6 py-2.5 bg-coral-600 hover:bg-coral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-medium transition-colors shadow-sm min-h-[44px]"
      >
        {saving ? 'Updating Password…' : 'Update Password'}
      </button>
    </form>
  );
};

export default SettingsPage;
