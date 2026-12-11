import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Image, Upload, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { mediaUrl } from '../utils/media';

const CreatePage = () => {
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const { user } = useAuth();
  const navigate = useNavigate();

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
    setImageUrl(''); // clear raw URL if file is selected
  };

  const handleRemoveMedia = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    setImageUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!caption.trim() && !selectedFile && !imageUrl.trim()) {
      toast.error('Please provide a caption or an image');
      return;
    }

    setSubmitting(true);
    let finalImageUrl = imageUrl.trim();

    try {
      // If a local file was selected, upload it first
      if (selectedFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append('image', selectedFile);

        const uploadRes = await axios.post('/upload/post-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        finalImageUrl = uploadRes.data.imageUrl || uploadRes.data.url;
        setUploadingImage(false);
      }

      // Create the post
      await axios.post('/posts', {
        caption: caption.trim(),
        imageUrl: finalImageUrl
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
        <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A] dark:text-[#F0EDEA] mb-6">
          Create Post
        </h1>

        {/* User preview header */}
        <div className="flex items-center gap-3 mb-6 pb-5 border-b border-[#E8E4DF] dark:border-[#2E2E2E]">
          <div className="w-10 h-10 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-semibold text-sm border border-coral-200 dark:border-coral-800 overflow-hidden">
            {user?.profilePic ? (
              <img src={mediaUrl(user.profilePic)} alt={user.username} className="w-full h-full object-cover" />
            ) : (
              <span>{user?.username?.[0]?.toUpperCase() || 'U'}</span>
            )}
          </div>
          <div>
            <p className="font-semibold text-sm text-[#1A1A1A] dark:text-[#F0EDEA]">{user?.fullName || user?.username}</p>
            <p className="text-xs text-[#6B6560] dark:text-[#9B9590]">@{user?.username}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Caption textarea */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-2">
              Caption
            </label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="What's on your mind? Use #hashtags and @mentions to connect..."
              rows="4"
              className="w-full px-4 py-3 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] focus:outline-none focus:border-coral-500 transition-colors resize-none"
            />
          </div>

          {/* Media upload area */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-2">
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
                  className="absolute top-3 right-3 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#D6D2CC] dark:border-[#383838] hover:border-coral-500 dark:hover:border-coral-500 rounded-xl p-8 text-center cursor-pointer transition-colors bg-[#FAFAF8] dark:bg-[#1A1A1A]"
              >
                <div className="w-12 h-12 mx-auto rounded-full bg-coral-50 dark:bg-coral-950/50 text-coral-500 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">
                  Click to upload an image
                </p>
                <p className="text-xs text-[#6B6560] dark:text-[#9B9590] mt-1">
                  PNG, JPG, WEBP, or GIF up to 15MB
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
          </div>

          {/* Or Image URL fallback */}
          {!previewUrl && (
            <div>
              <label className="block text-xs text-[#6B6560] dark:text-[#9B9590] mb-1.5">
                Or paste image URL:
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-4 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] focus:outline-none focus:border-coral-500 transition-colors"
                />
                <Image className="absolute right-3 top-2.5 w-4 h-4 text-[#9B9590]" />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8E4DF] dark:border-[#2E2E2E]">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-[#6B6560] dark:text-[#9B9590] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingImage}
              className="px-6 py-2.5 bg-coral-500 hover:bg-coral-600 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-2 shadow-sm"
            >
              {submitting || uploadingImage ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{uploadingImage ? 'Uploading image...' : 'Posting...'}</span>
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