import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, LogOut, Shield, Trash2, Info } from 'lucide-react';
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
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A] dark:text-[#F0EDEA]">Settings</h1>
          <p className="text-xs text-[#6B6560] dark:text-[#9B9590] mt-1">Manage your account preferences and profile information</p>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Sidebar */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-[#E8E4DF] dark:border-[#2E2E2E] bg-[#FAFAF8] dark:bg-[#1A1A1A] p-3 space-y-1">
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full p-3 text-left rounded-xl transition-colors flex items-center gap-3 text-sm font-medium ${
                activeTab === 'profile'
                  ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-600 dark:text-coral-400 font-semibold'
                  : 'text-[#6B6560] dark:text-[#9B9590] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>

            <button
              onClick={() => setActiveTab('password')}
              className={`w-full p-3 text-left rounded-xl transition-colors flex items-center gap-3 text-sm font-medium ${
                activeTab === 'password'
                  ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-600 dark:text-coral-400 font-semibold'
                  : 'text-[#6B6560] dark:text-[#9B9590] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
              }`}
            >
              <Lock className="w-4 h-4" />
              <span>Security</span>
            </button>
            
            <button
              onClick={() => navigate('/settings/advanced')}
              className="w-full p-3 text-left rounded-xl transition-colors flex items-center gap-3 text-sm font-medium text-[#6B6560] dark:text-[#9B9590] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]"
            >
              <Shield className="w-4 h-4" />
              <span>Privacy & Advanced</span>
            </button>

            <button
              onClick={logout}
              className="w-full p-3 text-left rounded-xl transition-colors flex items-center gap-3 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20"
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.put('/auth/profile', {
        fullName,
        username,
        bio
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
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-3">
          Profile Photo
        </label>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center text-xl font-bold border border-coral-200 dark:border-coral-800 overflow-hidden">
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
              className="px-3.5 py-1.5 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-[#E8E4DF] dark:hover:bg-[#333333] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] transition-colors"
            >
              {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
            </button>
            {user?.profilePic && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors"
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
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] focus:outline-none focus:border-coral-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-1.5">
            Username
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] focus:outline-none focus:border-coral-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-1.5">
            Bio
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows="3"
            placeholder="Tell us about yourself..."
            className="w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] focus:outline-none focus:border-coral-500 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 bg-coral-500 hover:bg-coral-600 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors shadow-sm"
        >
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

const ChangePasswordTab = () => {
  return (
    <div className="space-y-4 max-w-xl">
      <div className="p-4 rounded-xl bg-coral-50 dark:bg-coral-950/30 border border-coral-200 dark:border-coral-800/40 text-xs text-coral-800 dark:text-coral-300 flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <span>Password reset via email verification will be available in the upcoming security update.</span>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-1.5">
          Current Password
        </label>
        <input
          type="password"
          disabled
          placeholder="••••••••"
          className="w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] opacity-60 cursor-not-allowed"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-1.5">
          New Password
        </label>
        <input
          type="password"
          disabled
          placeholder="••••••••"
          className="w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] opacity-60 cursor-not-allowed"
        />
      </div>

      <button
        disabled
        className="px-6 py-2.5 bg-coral-500/50 text-white rounded-xl text-sm font-medium cursor-not-allowed"
        title="Coming soon"
      >
        Update Password (Coming Soon)
      </button>
    </div>
  );
};

export default SettingsPage;