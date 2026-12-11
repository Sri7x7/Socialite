import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, Loader2, Video as VideoIcon, Camera, StopCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { mediaUrl } from '../utils/media';

/**
 * Capture a first-frame JPEG Blob from a video source using HTML5 Canvas.
 * Returns null gracefully if browser canvas/video decoding isn't available.
 */
async function captureFirstFrame(videoSrc) {
  return new Promise((resolve) => {
    try {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.playsInline = true;
      video.src = videoSrc;

      const cleanup = () => {
        video.removeAttribute('src');
        video.load();
      };

      const timeout = setTimeout(() => {
        cleanup();
        resolve(null);
      }, 4000);

      video.onloadeddata = () => {
        try {
          video.currentTime = Math.min(0.2, video.duration || 0);
        } catch {
          clearTimeout(timeout);
          cleanup();
          resolve(null);
        }
      };

      video.onseeked = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth || 720;
          canvas.height = video.videoHeight || 1280;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            cleanup();
            resolve(blob || null);
          }, 'image/jpeg', 0.85);
        } catch {
          cleanup();
          resolve(null);
        }
      };

      video.onerror = () => {
        clearTimeout(timeout);
        cleanup();
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

const CreateReelModal = ({ onClose, onReelCreated }) => {
  const [videoUrl, setVideoUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [thumbnailBlob, setThumbnailBlob] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [recording, setRecording] = useState(false);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const liveVideoRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [onClose]);

  const attachPreviewAndThumb = async (fileOrBlob, objUrl) => {
    setPreviewUrl(objUrl);
    const thumb = await captureFirstFrame(objUrl);
    if (thumb) {
      setThumbnailBlob(thumb);
      setThumbnailPreview(URL.createObjectURL(thumb));
    }
  };

  const handleFileSelect = async (e) => {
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
    setVideoUrl('');
    const objUrl = URL.createObjectURL(file);
    await attachPreviewAndThumb(file, objUrl);
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.error('Camera recording is unavailable in this browser. Choose a video file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setRecording(true);
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
      }

      const chunks = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (evt) => {
        if (evt.data.size > 0) chunks.push(evt.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const file = new File([blob], `recorded-reel-${Date.now()}.webm`, { type: 'video/webm' });
        setSelectedFile(file);
        const objUrl = URL.createObjectURL(file);
        await attachPreviewAndThumb(file, objUrl);
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setRecording(false);
      };

      recorder.start();
    } catch {
      toast.error('Could not access camera/microphone');
      setRecording(false);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
  };

  const handleCreate = async () => {
    if (!selectedFile && !videoUrl.trim()) {
      toast.error('Please select/record a video or provide a video URL');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    let finalVideoUrl = videoUrl.trim();
    let finalThumbnailUrl = '';

    try {
      if (selectedFile) {
        const formData = new FormData();
        formData.append('video', selectedFile);
        if (thumbnailBlob) {
          formData.append('thumbnail', thumbnailBlob, 'thumb.jpg');
        }

        const uploadRes = await axios.post('/upload/reel-video', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (evt) => {
            if (evt.total) {
              setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
            }
          },
        });
        finalVideoUrl = uploadRes.data.videoUrl || uploadRes.data.url;
        finalThumbnailUrl = uploadRes.data.thumbnailUrl || '';
      }

      await axios.post('/reels', {
        videoUrl: finalVideoUrl,
        thumbnailUrl: finalThumbnailUrl,
        caption: caption.trim(),
      });

      toast.success('Reel published successfully!');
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create Reel"
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
    >
      <div className="card-base max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-4 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between sticky top-0 bg-[#FFFFFF] dark:bg-[#1E1E1E] z-10">
          <h2 className="text-xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">
            Create Reel
          </h2>
          <button
            onClick={onClose}
            aria-label="Close Create Reel dialog"
            className="p-2 rounded-lg text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Video file picker / recorder / preview */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-2">
              Video
            </label>

            {recording ? (
              <div className="relative rounded-xl overflow-hidden bg-black">
                <video ref={liveVideoRef} autoPlay muted playsInline className="w-full max-h-72 object-cover" />
                <button
                  type="button"
                  onClick={stopRecording}
                  className="mt-3 w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <StopCircle className="w-4 h-4" /> Stop Recording
                </button>
              </div>
            ) : previewUrl || videoUrl ? (
              <div className="space-y-2">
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
                      setThumbnailBlob(null);
                      setThumbnailPreview('');
                    }}
                    aria-label="Remove video"
                    className="absolute top-2.5 right-2.5 p-2 bg-black/65 hover:bg-black/85 text-white rounded-full min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {thumbnailPreview && (
                  <div className="flex items-center gap-2 text-[11px] text-[#5C5752] dark:text-[#A8A29E]">
                    <img src={thumbnailPreview} alt="Auto-captured reel thumbnail" className="w-9 h-12 rounded object-cover border border-[#E8E4DF] dark:border-[#383838]" />
                    <span>Cover thumbnail captured automatically</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                  className="border-2 border-dashed border-[#D6D2CC] dark:border-[#383838] hover:border-coral-500 rounded-xl p-6 text-center cursor-pointer transition-colors bg-[#FAFAF8] dark:bg-[#141414]"
                >
                  <Upload className="w-7 h-7 text-coral-600 dark:text-coral-400 mx-auto mb-2" />
                  <p className="text-xs font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">
                    Select a short video
                  </p>
                  <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] mt-1">
                    MP4, WebM, MOV up to 100MB
                  </p>
                </div>

                <button
                  type="button"
                  onClick={startRecording}
                  className="w-full py-2.5 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-[#E8E4DF] dark:hover:bg-[#333333] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <Camera className="w-4 h-4 text-coral-600 dark:text-coral-400" />
                  <span>Record Video</span>
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!previewUrl && !recording && (
              <div className="mt-3">
                <div className="relative flex items-center">
                  <VideoIcon className="absolute left-3 w-4 h-4 text-[#5C5752] dark:text-[#A8A29E]" />
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="Or paste video URL (https://…)"
                    aria-label="Video URL"
                    className="w-full pl-9 pr-3 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 min-h-[44px]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Caption */}
          <div>
            <label
              htmlFor="create-reel-caption"
              className="block text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-1.5"
            >
              Caption
            </label>
            <textarea
              id="create-reel-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption… Use #hashtags"
              rows="2"
              className="w-full px-3.5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 resize-none"
            />
          </div>

          {uploading && (
            <div className="space-y-1.5" role="progressbar" aria-valuenow={uploadProgress} aria-valuemin={0} aria-valuemax={100}>
              <div className="flex justify-between text-xs text-[#5C5752] dark:text-[#A8A29E]">
                <span>Uploading reel…</span>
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

          <button
            onClick={handleCreate}
            disabled={uploading || (!selectedFile && !videoUrl.trim())}
            className="w-full py-2.5 bg-coral-600 hover:bg-coral-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors min-h-[44px]"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Publishing Reel…</span>
              </>
            ) : (
              <span>Publish Reel</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateReelModal;
