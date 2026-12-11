import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Image, Upload, X, Loader2, MapPin, Hash } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { mediaUrl } from '../utils/media';

const CreatePage = () => {
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [hashtagSuggestions, setHashtagSuggestions] = useState([]);
  const [activeTagQuery, setActiveTagQuery] = useState(null);
  const fileInputRef = useRef(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const firstName = user?.fullName?.split(' ')[0] || user?.username || 'friend';

  // Fetch trending or matching hashtags when user types #tag
  useEffect(() => {
    const match = caption.match(/#([a-zA-Z0-9_]*)$/);
    if (!match) {
      setActiveTagQuery(null);
      setHashtagSuggestions([]);
      return;
    }

    const q = match[1];
    setActiveTagQuery(q);

    const timer = setTimeout(async () => {
      try {
        const res = q
          ? await axios.get(`/hashtags/search/${encodeURIComponent(q)}`)
          : await axios.get('/hashtags/trending');
        setHashtagSuggestions((res.data.hashtags || []).slice(0, 6));
      } catch {
        setHashtagSuggestions([]);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [caption]);

  const insertHashtag = (tag) => {
    setCaption((prev) => prev.replace(/#([a-zA-Z0-9_]*)$/, `#${tag} `));
    setHashtagSuggestions([]);
    setActiveTagQuery(null);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (JPEG, PNG, WEBP, GIF)');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error('Image size must be less than 15MB');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setImageUrl('');
  };

  const handleRemoveMedia = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    setImageUrl('');
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isCaptionValid = caption.trim().length <= 2200;
  const isFormValid = (caption.trim().length > 0 || !!selectedFile || imageUrl.trim().length > 0) && isCaptionValid;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isFormValid) {
      toast.error('Please add a caption or an image');
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);
    let finalImageUrl = imageUrl.trim();

    try {
      if (selectedFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append('image', selectedFile);

        const uploadRes = await axios.post('/upload/post-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (evt) => {
            if (evt.total) {
              setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
            }
          },
        });
        finalImageUrl = uploadRes.data.imageUrl || uploadRes.data.url;
        setUploadingImage(false);
      }

      await axios.post('/posts', {
        caption: caption.trim(),
        imageUrl: finalImageUrl,
        location: location.trim(),
      });

      toast.success('Post shared with the community!');
      navigate('/');
    } catch (err) {
      console.error('Create post error:', err);
      toast.error(err.message || 'Failed to create post');
    } finally {
      setUploadingImage(false);
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="card-base p-6 md:p-8 shadow-sm">
        <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-6">
          Create Post
        </h1>

        {/* User preview header */}
        <div className="flex items-center gap-3 mb-6 pb-5 border-b border-[#E8E4DF] dark:border-[#2E2E2E]">
          <div className="w-10 h-10 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center font-semibold text-sm border border-coral-200 dark:border-coral-800 overflow-hidden">
            {user?.profilePic ? (
              <img src={mediaUrl(user.profilePic)} alt={user.username} className="w-full h-full object-cover" />
            ) : (
              <span>{user?.username?.[0]?.toUpperCase() || 'U'}</span>
            )}
          </div>
          <div>
            <p className="font-semibold text-sm text-[#1A1A1A] dark:text-[#F0EDEA]">
              {user?.fullName || user?.username}
            </p>
            <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">@{user?.username}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Caption textarea + hashtag dropdown */}
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="create-post-caption"
                className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E]"
              >
                Caption
              </label>
              <span
                className={`text-[11px] ${
                  isCaptionValid ? 'text-[#5C5752] dark:text-[#A8A29E]' : 'text-red-600 dark:text-red-400 font-semibold'
                }`}
              >
                {caption.length}/2200
              </span>
            </div>
            <textarea
              id="create-post-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={`Share a moment, ${firstName}… Use #hashtags and @mentions`}
              rows="4"
              className={`w-full px-4 py-3 bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none transition-colors resize-none ${
                caption
                  ? isCaptionValid
                    ? 'border-emerald-600/60 focus:border-emerald-600'
                    : 'border-red-500 focus:border-red-500'
                  : 'border-[#E8E4DF] dark:border-[#383838] focus:border-coral-500'
              }`}
            />

            {/* Hashtag Suggestions Dropdown */}
            {activeTagQuery !== null && hashtagSuggestions.length > 0 && (
              <div
                role="listbox"
                aria-label="Hashtag suggestions"
                className="mt-1.5 card-base shadow-lg p-2 flex flex-wrap gap-1.5 z-20"
              >
                {hashtagSuggestions.map((item) => (
                  <button
                    key={item._id || item.tag}
                    type="button"
                    onClick={() => insertHashtag(item.tag)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F3F0] dark:bg-[#262626] hover:bg-coral-50 dark:hover:bg-coral-950/40 text-xs font-medium text-[#1A1A1A] dark:text-[#F0EDEA] border border-[#E8E4DF] dark:border-[#383838] min-h-[36px]"
                  >
                    <Hash className="w-3 h-3 text-coral-600 dark:text-coral-400" />
                    <span>{item.tag}</span>
                    <span className="text-[10px] text-[#5C5752] dark:text-[#A8A29E]">({item.postsCount || 0})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Optional Location */}
          <div>
            <label
              htmlFor="create-post-location"
              className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-2"
            >
              Location (Optional)
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-[#5C5752] dark:text-[#A8A29E]" />
              <input
                id="create-post-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={120}
                placeholder="Add city or place…"
                className="w-full pl-10 pr-4 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 min-h-[44px]"
              />
            </div>
          </div>

          {/* Media upload area */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-2">
              Photo
            </label>

            {previewUrl || imageUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E8E4DF] dark:border-[#383838] bg-[#F5F3F0] dark:bg-[#141414] max-h-96 flex items-center justify-center">
                <img
                  src={mediaUrl(previewUrl || imageUrl)}
                  alt="Post preview"
                  className="w-full max-h-96 object-contain"
                />
                <button
                  type="button"
                  onClick={handleRemoveMedia}
                  aria-label="Remove selected media"
                  className="absolute top-3 right-3 p-2 bg-black/65 hover:bg-black/85 text-white rounded-full transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                  title="Remove photo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className="border-2 border-dashed border-[#D6D2CC] dark:border-[#383838] hover:border-coral-500 dark:hover:border-coral-500 rounded-xl p-8 text-center cursor-pointer transition-colors bg-[#FAFAF8] dark:bg-[#141414]"
              >
                <Upload className="w-8 h-8 text-coral-600 dark:text-coral-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">
                  Click to upload an image
                </p>
                <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
                  JPEG, PNG, WEBP, GIF up to 15MB (auto-optimized)
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!previewUrl && (
              <div className="mt-4">
                <div className="relative flex items-center">
                  <Image className="absolute left-3.5 w-4 h-4 text-[#5C5752] dark:text-[#A8A29E]" />
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste an image URL (https://…)"
                    aria-label="Image URL"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 min-h-[44px]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Upload Progress Bar */}
          {uploadingImage && (
            <div className="space-y-1.5" role="progressbar" aria-valuenow={uploadProgress} aria-valuemin={0} aria-valuemax={100}>
              <div className="flex justify-between text-xs text-[#5C5752] dark:text-[#A8A29E]">
                <span>Uploading photo…</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E8E4DF] dark:bg-[#2E2E2E] overflow-hidden">
                <div
                  className="h-full bg-coral-600 transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8E4DF] dark:border-[#2E2E2E]">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !isFormValid}
              className="px-6 py-2.5 bg-coral-600 hover:bg-coral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-medium flex items-center gap-2 transition-colors shadow-sm min-h-[44px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{uploadingImage ? 'Uploading…' : 'Publishing…'}</span>
                </>
              ) : (
                <span>Share Post</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePage;
