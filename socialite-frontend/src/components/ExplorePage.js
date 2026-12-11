import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Heart, MessageCircle, Flame, Sparkles } from 'lucide-react';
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

  const sortedPosts = useMemo(() => {
    const copy = [...posts];
    if (selectedCategory === 'popular') {
      return copy.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
    }
    if (selectedCategory === 'trending') {
      const score = (p) => (p.likes?.length || 0) * 2 + (p.comments?.length || 0) * 3 + (p.views || 0);
      return copy.sort((a, b) => score(b) - score(a));
    }
    return copy;
  }, [posts, selectedCategory]);

  const categories = [
    { id: 'all', label: 'All', icon: Sparkles },
    { id: 'trending', label: 'Trending', icon: TrendingUp },
    { id: 'popular', label: 'Popular', icon: Flame },
  ];

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="columns-2 sm:columns-3 gap-4 space-y-4">
          {[...Array(9)].map((_, i) => (
            <div
              key={i}
              className={`break-inside-avoid rounded-2xl animate-shimmer ${
                i % 3 === 0 ? 'h-72' : i % 2 === 0 ? 'h-56' : 'h-48'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
          Explore
        </h1>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
          Discover stories, visual inspiration, and new creators
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1 scrollbar-hide" role="tablist" aria-label="Explore filter">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap min-h-[40px] ${
                active
                  ? 'bg-coral-600 text-white shadow-sm'
                  : 'card-base text-[#5C5752] dark:text-[#A8A29E] hover:border-coral-400 hover:text-coral-600'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Multi-column Masonry Grid */}
      {sortedPosts.length === 0 ? (
        <div className="card-base p-12 text-center shadow-sm">
          <Sparkles className="w-12 h-12 text-coral-600 dark:text-coral-400 mx-auto mb-3 opacity-60" />
          <h2 className="text-xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
            Nothing to explore yet
          </h2>
          <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
            Check back soon for new moments shared by the community.
          </p>
        </div>
      ) : (
        <div className="columns-2 sm:columns-3 gap-3 md:gap-4 space-y-3 md:space-y-4">
          {sortedPosts.map((post, idx) => (
            <ExploreGridItem
              key={post._id}
              post={post}
              tall={idx % 4 === 0}
              onOpen={() => navigate(`/post/${post._id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const ExploreGridItem = ({ post, tall, onOpen }) => {
  const [showOverlay, setShowOverlay] = useState(false);
  const authorName = post.author?.username || 'Creator';

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => setShowOverlay(true)}
      onMouseLeave={() => setShowOverlay(false)}
      aria-label={`Open ${authorName}'s post`}
      className={`relative block w-full text-left break-inside-avoid card-base overflow-hidden cursor-pointer group rounded-2xl ${
        post.imageUrl ? (tall ? 'aspect-[3/4]' : 'aspect-square') : 'min-h-[160px]'
      }`}
    >
      {post.imageUrl ? (
        <LazyImage
          src={mediaUrl(post.imageUrl)}
          alt={`${authorName}'s explore post`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-5 bg-[#F5F3F0] dark:bg-[#262626]">
          <p className="text-[#1A1A1A] dark:text-[#F0EDEA] font-medium text-xs text-center line-clamp-5">
            {post.caption}
          </p>
        </div>
      )}

      {showOverlay && (
        <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-white p-3">
          <div className="flex items-center gap-5 text-sm font-bold">
            <div className="flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-heart fill-heart" />
              <span>{post.likes?.length || 0}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 fill-white" />
              <span>{post.comments?.length || 0}</span>
            </div>
          </div>
          <p className="text-[11px] text-white/85 font-medium">@{authorName}</p>
        </div>
      )}
    </button>
  );
};

export default ExplorePage;
