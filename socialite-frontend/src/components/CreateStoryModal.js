import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, Loader2, Image } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { mediaUrl } from '../utils/media';

const CreateStoryModal = ({ onClose, onStoryCreated }) => {
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error('Image must be under 15MB');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setImageUrl('');
  };

  const handleCreate = async () => {
    if (!selectedFile && !imageUrl.trim()) {
      toast.error('Please upload an image or provide an image URL');
      return;
    }

    setUploading(true);
    let finalImageUrl = imageUrl.trim();

    try {
      if (selectedFile) {
        const formData = new FormData();
        formData.append('image', selectedFile);

        const uploadRes = await axios.post('/upload/story-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        finalImageUrl = uploadRes.data.imageUrl || uploadRes.data.url;
      }

      await axios.post('/stories', {
        imageUrl: finalImageUrl,
        caption: caption.trim()
      });

      toast.success('Story shared! Visible for 24 hours');
      if (onStoryCreated) onStoryCreated();
      onClose();
    } catch (err) {
      console.error('Create story error:', err);
      toast.error(err.message || 'Failed to create story');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add to Story"
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
    >
      <div className="card-base max-w-md w-full overflow-hidden shadow-2xl">
        <div className="p-4 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between">
          <h2 className="text-xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">
            Add to Story
          </h2>
          <button
            onClick={onClose}
            aria-label="Close Add to Story dialog"
            className="p-2 rounded-lg text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* File picker / preview */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-2">
              Story Image
            </label>

            {previewUrl || imageUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E8E4DF] dark:border-[#383838] bg-[#F5F3F0] dark:bg-[#141414] max-h-72 flex items-center justify-center">
                <img
                  src={mediaUrl(previewUrl || imageUrl)}
                  alt="Story preview"
                  className="w-full max-h-72 object-contain"
                />
                <button
                  type="button"
                  aria-label="Remove story image"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl('');
                    setImageUrl('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="absolute top-2 right-2 p-2 bg-black/65 text-white rounded-full hover:bg-black/85 min-w-[40px] min-h-[40px] flex items-center justify-center"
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
                className="border-2 border-dashed border-[#D6D2CC] dark:border-[#383838] hover:border-coral-500 rounded-xl p-6 text-center cursor-pointer bg-[#FAFAF8] dark:bg-[#1A1A1A]"
              >
                <div className="w-10 h-10 mx-auto rounded-full bg-coral-50 dark:bg-coral-950/50 text-coral-600 dark:text-coral-400 flex items-center justify-center mb-2">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">
                  Upload photo
                </p>
                <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-0.5">
                  Tap to browse image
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

          {!previewUrl && (
            <div>
              <label htmlFor="story-image-url" className="block text-xs text-[#5C5752] dark:text-[#A8A29E] mb-1">
                Or image link:
              </label>
              <div className="relative">
                <input
                  id="story-image-url"
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://…"
                  className="w-full px-3 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-lg text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 min-h-[44px]"
                />
                <Image className="absolute right-2.5 top-3 w-4 h-4 text-[#5C5752] dark:text-[#A8A29E]" />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="story-caption" className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-2">
              Caption (Optional)
            </label>
            <input
              id="story-caption"
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a quick note…"
              className="w-full px-3 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-lg text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 min-h-[44px]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={uploading}
              className="px-5 py-2 bg-coral-600 hover:bg-coral-700 disabled:opacity-50 text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 min-h-[44px]"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sharing…</span>
                </>
              ) : (
                <span>Post to Story</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateStoryModal;
