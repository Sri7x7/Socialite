import React, { useState, useRef } from 'react';
import { X, Upload, Loader2, Video as VideoIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { mediaUrl } from '../utils/media';

const CreateReelModal = ({ onClose, onReelCreated }) => {
  const [videoUrl, setVideoUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [thumbnailUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      toast.error('Please select a valid video file (MP4, WebM, MOV)');
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      toast.error('Video must be under 100MB');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setVideoUrl('');
  };

  const handleCreate = async () => {
    if (!selectedFile && !videoUrl.trim()) {
      toast.error('Please select a video file or provide a video URL');
      return;
    }

    setUploading(true);
    let finalVideoUrl = videoUrl.trim();

    try {
      if (selectedFile) {
        const formData = new FormData();
        formData.append('video', selectedFile);

        const uploadRes = await axios.post('/upload/reel-video', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        finalVideoUrl = uploadRes.data.videoUrl || uploadRes.data.url;
      }

      await axios.post('/reels', {
        videoUrl: finalVideoUrl,
        thumbnailUrl: thumbnailUrl.trim(),
        caption: caption.trim()
      });

      toast.success('Reel published successfully! 🎬');
      if (onReelCreated) onReelCreated();
      onClose();
    } catch (err) {
      console.error('Create reel error:', err);
      toast.error(err.message || 'Failed to publish reel');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card-base max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-4 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between sticky top-0 bg-[#FFFFFF] dark:bg-[#1E1E1E] z-10">
          <h2 className="text-base font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">
            Create Reel
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#6B6560] dark:text-[#9B9590] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Video file picker / preview */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-2">
              Video File
            </label>

            {previewUrl || videoUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E8E4DF] dark:border-[#383838] bg-black max-h-72 flex items-center justify-center">
                <video
                  src={mediaUrl(previewUrl || videoUrl)}
                  controls
                  className="w-full max-h-72 object-contain"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl('');
                    setVideoUrl('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="absolute top-2 right-2 p-1 bg-black/60 text-white rounded-full hover:bg-black/80 z-20"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#D6D2CC] dark:border-[#383838] hover:border-coral-500 rounded-xl p-6 text-center cursor-pointer bg-[#FAFAF8] dark:bg-[#1A1A1A]"
              >
                <div className="w-10 h-10 mx-auto rounded-full bg-coral-50 dark:bg-coral-950/50 text-coral-500 flex items-center justify-center mb-2">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">
                  Select video to upload
                </p>
                <p className="text-xs text-[#6B6560] dark:text-[#9B9590] mt-0.5">
                  MP4, WebM, MOV up to 100MB
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {!previewUrl && (
            <div>
              <label className="block text-xs text-[#6B6560] dark:text-[#9B9590] mb-1">
                Or video URL:
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://.../video.mp4"
                  className="w-full px-3 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-lg text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] focus:outline-none focus:border-coral-500"
                />
                <VideoIcon className="absolute right-2.5 top-2.5 w-4 h-4 text-[#9B9590]" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-2">
              Caption
            </label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add caption, tags #socialite..."
              rows="3"
              className="w-full px-3 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-lg text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] focus:outline-none focus:border-coral-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E8E4DF] dark:border-[#2E2E2E]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#6B6560] dark:text-[#9B9590] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={uploading}
              className="px-5 py-2 bg-coral-500 hover:bg-coral-600 disabled:opacity-50 text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <span>Publish Reel</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateReelModal;