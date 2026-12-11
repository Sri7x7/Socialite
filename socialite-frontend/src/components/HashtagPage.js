import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Hash, Heart, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { mediaUrl } from '../utils/media';

const HashtagPage = () => {
  const { tag } = useParams();
  const [posts, setPosts] = useState([]);
  const [postsCount, setPostsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchHashtagPosts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/hashtags/${encodeURIComponent(tag)}`);
      setPosts(response.data.posts || []);
      setPostsCount(response.data.postsCount || (response.data.posts?.length || 0));
    } catch (error) {
      console.error('Error fetching hashtag posts:', error);
      toast.error('Failed to load hashtag');
    } finally {
      setLoading(false);
    }
  }, [tag]);

  useEffect(() => {
    if (tag) {
      fetchHashtagPosts();
    }
  }, [tag, fetchHashtagPosts]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="w-8 h-8 border-2 border-coral-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="card-base p-8 text-center mb-8 shadow-sm">
        <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-coral-50 dark:bg-coral-950/40 border border-coral-200 dark:border-coral-800/40 flex items-center justify-center text-coral-600 dark:text-coral-400">
          <Hash className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
          #{tag}
        </h1>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
          {postsCount} {postsCount === 1 ? 'post' : 'posts'} tagged with #{tag}
        </p>
      </div>

      {/* Posts Grid */}
      {posts.length === 0 ? (
        <div className="card-base p-12 text-center">
          <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F0EDEA]">No posts found</p>
          <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
            Be the first to create a post using #{tag}
          </p>
          <button
            onClick={() => navigate('/create')}
            className="mt-4 px-5 py-2.5 bg-coral-600 hover:bg-coral-700 text-white rounded-xl text-xs font-semibold min-h-[44px]"
          >
            Create Post
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4">
          {posts.map((post) => (
            <button
              key={post._id}
              type="button"
              onClick={() => navigate(`/post/${post._id}`)}
              aria-label={`View post by ${post.author?.username || 'creator'}`}
              className="relative aspect-square card-base overflow-hidden group cursor-pointer text-left"
            >
              {post.imageUrl ? (
                <img
                  src={mediaUrl(post.imageUrl)}
                  alt={post.caption || `Post tagged #${tag}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full p-4 flex items-center justify-center bg-[#F5F3F0] dark:bg-[#262626] text-xs text-center text-[#1A1A1A] dark:text-[#F0EDEA]">
                  {post.caption}
                </div>
              )}

              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white text-xs font-bold">
                <span className="flex items-center gap-1">
                  <Heart className="w-4 h-4 fill-heart text-heart" />
                  {post.likes?.length || 0}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="w-4 h-4 fill-white" />
                  {post.comments?.length || 0}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default HashtagPage;
