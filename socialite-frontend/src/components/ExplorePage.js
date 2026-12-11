import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Heart, MessageCircle, Play, Flame, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import LazyImage from './common/LazyImage';
import { mediaUrl } from '../utils/media';

const ExplorePage = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const navigate = useNavigate();

  const fetchExplorePosts = useCallback(async () => {
    try {
      const response = await axios.get('/posts/explore');
      setPosts(response.data.posts || []);
    } catch (error) {
      console.error('Error fetching explore posts:', error);
      toast.error('Failed to load explore posts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExplorePosts();
  }, [fetchExplorePosts]);

  const categories = [
    { id: 'all', label: 'All', icon: Sparkles },
    { id: 'trending', label: 'Trending', icon: TrendingUp },
    { id: 'popular', label: 'Popular', icon: Flame },
  ];

  const filteredPosts = posts.filter(post => {
    if (selectedCategory === 'trending') return (post.likes?.length || 0) >= 3;
    if (selectedCategory === 'popular') return (post.likes?.length || 0) >= 5 || (post.comments?.length || 0) >= 2;
    return true;
  });

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="aspect-square card-base animate-shimmer rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-24 md:pb-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
          Explore
        </h1>
        <p className="text-xs text-[#6B6560] dark:text-[#9B9590]">
          Discover photographs, stories, and conversations across the community
        </p>
      </div>

      {/* Category Filter Chips */}
      <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-hide pb-1">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isActive = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex-shrink-0 ${
                isActive
                  ? 'bg-coral-500 text-white shadow-sm'
                  : 'card-base text-[#6B6560] dark:text-[#9B9590] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {filteredPosts.length === 0 ? (
        <div className="text-center py-16 card-base">
          <p className="text-sm text-[#6B6560] dark:text-[#9B9590]">No posts found in this category</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredPosts.map((post) => (
            <ExploreCard
              key={post._id}
              post={post}
              onNavigate={(username) => navigate(`/profile/${username}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const ExploreCard = ({ post, onNavigate }) => {
  const [showOverlay, setShowOverlay] = useState(false);

  return (
    <div
      className="relative aspect-square card-base overflow-hidden cursor-pointer group rounded-xl"
      onMouseEnter={() => setShowOverlay(true)}
      onMouseLeave={() => setShowOverlay(false)}
      onClick={() => onNavigate(post.author?.username)}
    >
      {post.imageUrl ? (
        <LazyImage
          src={mediaUrl(post.imageUrl)}
          alt={post.caption || 'Explore post'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-4 bg-[#F5F3F0] dark:bg-[#262626]">
          <p className="text-[#1A1A1A] dark:text-[#F0EDEA] font-medium text-xs text-center line-clamp-4">
            {post.caption}
          </p>
        </div>
      )}

      {/* Overlay */}
      {showOverlay && (
        <div className="absolute inset-0 bg-black/60 flex flex-col justify-between p-3 transition-opacity">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-coral-100 text-coral-600 flex items-center justify-center text-[10px] font-bold">
              {post.author?.username?.[0]?.toUpperCase()}
            </div>
            <span className="text-white text-xs font-semibold truncate">
              {post.author?.username}
            </span>
          </div>

          <div className="flex items-center justify-between text-white text-xs font-bold">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 fill-heart text-heart" />
                {post.likes?.length || 0}
              </span>
              <span className="flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5 fill-white" />
                {post.comments?.length || 0}
              </span>
            </div>

            {post.isReel && (
              <div className="p-1 bg-white/20 rounded-full">
                <Play className="w-3 h-3 text-white" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExplorePage;