import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Trash2, Eye, ImageOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { mediaUrl } from '../utils/media';
import { usePrefersReducedMotion } from '../utils/hooks';

const StoryViewer = ({ userStory, onClose, onNavigateToProfile }) => {
  const [stories, setStories] = useState(userStory.stories || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [viewers, setViewers] = useState([]);
  const [showViewers, setShowViewers] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const viewedStoryIds = useRef(new Set());
  const { user } = useAuth();
  const reducedMotion = usePrefersReducedMotion();

  const currentStory = stories[currentIndex];
  const currentUserId = user?.id;
  const isOwnStory = (userStory.author?._id || userStory.author?.id) === currentUserId;

  const handleNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setProgress(0);
    }
  }, [currentIndex]);

  // Reset image load state on story switch
  useEffect(() => {
    setImageLoaded(false);
    setImageFailed(false);
  }, [currentStory?._id]);

  // Keyboard accessibility: Escape closes, Left/Right navigates
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showViewers) {
          setShowViewers(false);
          setIsPaused(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showViewers, onClose, handleNext, handlePrev]);

  // Mark story as viewed once per story
  useEffect(() => {
    if (!currentStory || isOwnStory) return;
    const storyId = currentStory._id;
    if (!viewedStoryIds.current.has(storyId) && !currentStory.hasViewed) {
      viewedStoryIds.current.add(storyId);
      axios.post(`/stories/${storyId}/view`).catch(error => {
        console.error('Error marking story as viewed:', error);
      });
    }
  }, [currentStory, isOwnStory]);

  // Progress timer: no side-effects inside setState updater
  useEffect(() => {
    if (isPaused || !currentStory) return;

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) return 100;
        return prev + 1;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [currentIndex, isPaused, currentStory]);

  // Advance story when progress hits 100
  useEffect(() => {
    if (progress >= 100) {
      handleNext();
      setProgress(0);
    }
  }, [progress, handleNext]);

  const fetchViewers = async (storyId) => {
    try {
      const response = await axios.get(`/stories/${storyId}/viewers`);
      setViewers(response.data.viewers || []);
      setShowViewers(true);
      setIsPaused(true);
    } catch (error) {
      console.error('Error fetching viewers:', error);
    }
  };

  const handleDelete = async () => {
    if (!isOwnStory) return;

    if (window.confirm('Delete this story?')) {
      try {
        await axios.delete(`/stories/${currentStory._id}`);
        toast.success('Story deleted');

        if (stories.length <= 1) {
          onClose();
        } else {
          const updated = stories.filter((_, idx) => idx !== currentIndex);
          setStories(updated);
          setCurrentIndex(Math.min(currentIndex, updated.length - 1));
          setProgress(0);
        }
      } catch (error) {
        console.error('Error deleting story:', error);
        toast.error('Failed to delete story');
      }
    }
  };

  if (!currentStory) return null;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${userStory.author?.username || 'User'}'s story`}
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reducedMotion ? undefined : { opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.22 }}
      drag={reducedMotion ? false : 'y'}
      dragConstraints={{ top: 0, bottom: 200 }}
      dragElastic={0.25}
      onDragEnd={(_, info) => {
        if (info.offset.y > 90) onClose();
      }}
      className="fixed inset-0 bg-black z-50 flex items-center justify-center"
    >
      {/* Progress Bars */}
      <div className="absolute top-4 left-4 right-4 flex gap-1 z-20">
        {stories.map((_, idx) => (
          <div key={idx} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-all duration-75"
              style={{
                width: idx === currentIndex
                  ? `${progress}%`
                  : idx < currentIndex
                    ? '100%'
                    : '0%'
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-8 left-4 right-4 flex items-center justify-between z-20">
        <button
          onClick={() => onNavigateToProfile && onNavigateToProfile(userStory.author?.username)}
          className="flex items-center gap-2.5 min-h-[44px]"
        >
          <div className="w-8 h-8 rounded-full bg-coral-600 text-white flex items-center justify-center text-xs font-bold overflow-hidden">
            {userStory.author?.profilePic ? (
              <img
                src={mediaUrl(userStory.author.profilePic)}
                alt={userStory.author.username}
                className="w-full h-full object-cover"
              />
            ) : (
              userStory.author?.username?.[0]?.toUpperCase()
            )}
          </div>
          <span className="text-white text-xs font-semibold drop-shadow-md">
            {userStory.author?.username}
          </span>
        </button>

        <div className="flex items-center gap-2">
          {isOwnStory && (
            <button
              onClick={handleDelete}
              aria-label="Delete story"
              className="p-2 text-white hover:text-red-400 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              title="Delete story"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={onClose}
            aria-label="Close story"
            className="p-2 text-white hover:opacity-75 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Story Image with shimmer preload & fallback */}
      <div
        className="w-full h-full flex items-center justify-center cursor-pointer select-none relative"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          if (x < rect.width / 3) {
            handlePrev();
          } else {
            handleNext();
          }
        }}
      >
        {!imageLoaded && !imageFailed && (
          <div className="absolute inset-x-6 inset-y-20 max-w-md mx-auto rounded-2xl animate-shimmer opacity-30" />
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={currentStory._id}
            initial={reducedMotion ? false : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, x: -18 }}
            transition={{ duration: reducedMotion ? 0 : 0.24, ease: 'easeOut' }}
            className="w-full h-full flex items-center justify-center"
          >
            {imageFailed ? (
              <div className="flex flex-col items-center gap-2 text-white/80 p-6">
                <ImageOff className="w-10 h-10 opacity-60" />
                <p className="text-xs">Unable to load story image</p>
              </div>
            ) : (
              <img
                src={mediaUrl(currentStory.imageUrl)}
                alt={currentStory.caption || 'Story'}
                onLoad={() => setImageLoaded(true)}
                onError={() => {
                  setImageFailed(true);
                  setImageLoaded(true);
                }}
                className="max-h-full max-w-full object-contain"
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Story Caption */}
      {currentStory.caption && (
        <div className="absolute bottom-16 left-4 right-4 text-center z-20">
          <p className="inline-block bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl text-white text-xs">
            {currentStory.caption}
          </p>
        </div>
      )}

      {/* Viewers bar for author */}
      {isOwnStory && (
        <div className="absolute bottom-4 left-4 z-20">
          <button
            onClick={() => fetchViewers(currentStory._id)}
            className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-3.5 py-2 rounded-full text-white text-xs min-h-[44px]"
          >
            <Eye className="w-4 h-4" />
            <span>{currentStory.viewersCount ?? (currentStory.views?.length || 0)} viewers</span>
          </button>
        </div>
      )}

      {/* Viewers modal */}
      {showViewers && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Story viewers"
          className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-end z-30"
        >
          <div className="card-base w-full max-h-[50vh] rounded-t-2xl p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E4DF] dark:border-[#2E2E2E]">
              <h3 className="text-xs font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">
                Viewers ({viewers.length})
              </h3>
              <button
                onClick={() => {
                  setShowViewers(false);
                  setIsPaused(false);
                }}
                aria-label="Close viewers list"
                className="p-2 text-[#5C5752] dark:text-[#A8A29E] min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#E8E4DF] dark:divide-[#2E2E2E]">
              {viewers.map((viewer) => {
                const viewerUser = viewer.user || viewer;
                const viewerId = viewer._id || viewerUser._id || viewer.viewedAt;
                return (
                  <div key={viewerId} className="py-2.5 flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-coral-100 text-coral-700 flex items-center justify-center font-bold text-xs overflow-hidden">
                      {viewerUser.profilePic ? (
                        <img
                          src={mediaUrl(viewerUser.profilePic)}
                          alt={viewerUser.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        viewerUser.username?.[0]?.toUpperCase()
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA]">
                      {viewerUser.username}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default StoryViewer;
