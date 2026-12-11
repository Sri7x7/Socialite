import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Trash2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { mediaUrl } from '../utils/media';

const StoryViewer = ({ userStory, onClose, onNavigateToProfile }) => {
  const [stories, setStories] = useState(userStory.stories || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [viewers, setViewers] = useState([]);
  const [showViewers, setShowViewers] = useState(false);
  const viewedStoryIds = useRef(new Set());
  const { user } = useAuth();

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

  // Progress timer: no side-effects in setState updater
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
    <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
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
          className="flex items-center gap-2.5"
        >
          <div className="w-8 h-8 rounded-full bg-coral-500 text-white flex items-center justify-center text-xs font-bold overflow-hidden">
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

        <div className="flex items-center gap-3">
          {isOwnStory && (
            <button 
              onClick={handleDelete}
              className="p-1 text-white hover:text-red-400 transition-colors"
              title="Delete story"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          <button 
            onClick={onClose}
            className="p-1 text-white hover:opacity-75"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Story Image */}
      <div 
        className="w-full h-full flex items-center justify-center cursor-pointer select-none"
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
        <img
          src={mediaUrl(currentStory.imageUrl)}
          alt="Story"
          className="max-h-full max-w-full object-contain"
        />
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
            className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-full text-white text-xs"
          >
            <Eye className="w-4 h-4" />
            <span>{currentStory.viewersCount ?? (currentStory.views?.length || 0)} viewers</span>
          </button>
        </div>
      )}

      {/* Viewers modal */}
      {showViewers && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-end z-30">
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
                className="p-1 text-[#6B6560] dark:text-[#9B9590]"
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
                    <div className="w-7 h-7 rounded-full bg-coral-100 text-coral-600 flex items-center justify-center font-bold text-xs overflow-hidden">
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
    </div>
  );
};

export default StoryViewer;
