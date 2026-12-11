import React, { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import axios from '../utils/axios';
import { mediaUrl } from '../utils/media';

const StoriesBar = ({ onViewStory, onCreateStory, onStoryCreated }) => {
  const [groups, setGroups] = useState([]);

  const fetchStories = useCallback(async () => {
    try {
      const response = await axios.get('/stories');
      setGroups(response.data.stories || []);
    } catch (error) {
      console.error('Error fetching stories:', error);
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  return (
    <div className="card-base p-4 shadow-sm overflow-hidden mb-4">
      <div className="flex gap-4 overflow-x-auto pb-1 scrollbar-hide">
        {/* Create Story */}
        <button
          onClick={onCreateStory}
          className="flex-shrink-0 flex flex-col items-center group cursor-pointer"
        >
          <div className="w-14 h-14 rounded-full border-2 border-dashed border-coral-400 dark:border-coral-600 flex items-center justify-center p-0.5 group-hover:border-coral-500 transition-colors">
            <div className="w-full h-full rounded-full bg-coral-50 dark:bg-coral-950/40 text-coral-500 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] mt-1.5 text-[#1A1A1A] dark:text-[#F0EDEA] font-medium text-center">
            Your Story
          </p>
        </button>

        {/* User Stories Groups */}
        {groups.map((group) => {
          const author = group.author || {};
          const authorId = author._id || author.id;
          const hasUnviewed = !!group.hasUnviewed;

          return (
            <button
              key={authorId}
              onClick={() => onViewStory(group)}
              className="flex-shrink-0 flex flex-col items-center group cursor-pointer"
            >
              <div
                className={`w-14 h-14 rounded-full p-0.5 flex items-center justify-center ${
                  hasUnviewed
                    ? 'bg-gradient-to-tr from-coral-500 to-amber-500'
                    : 'bg-[#D6D2CC] dark:bg-[#383838]'
                }`}
              >
                <div className="w-full h-full rounded-full bg-[#FFFFFF] dark:bg-[#1E1E1E] p-0.5 flex items-center justify-center overflow-hidden">
                  {author.profilePic ? (
                    <img
                      src={mediaUrl(author.profilePic)}
                      alt={author.username}
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center text-xs font-bold">
                      {author.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                </div>
              </div>
              <p className="text-[11px] mt-1.5 text-[#1A1A1A] dark:text-[#F0EDEA] font-medium text-center truncate max-w-[56px]">
                {author.username}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default StoriesBar;
