import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Heart, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { mediaUrl } from '../utils/media';

const SavedPostsPage = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchSavedPosts = useCallback(async () => {
    try {
      const response = await axios.get('/posts/saved');
      setPosts(response.data.posts || []);
    } catch (error) {
      console.error('Error fetching saved posts:', error);
      toast.error('Failed to load saved posts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSavedPosts();
  }, [fetchSavedPosts]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="w-8 h-8 border-2 border-coral-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
          Saved Posts
        </h1>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
          Private collection — only visible to you
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="card-base p-12 text-center">
          <Bookmark className="w-12 h-12 text-[#5C5752] dark:text-[#A8A29E] mx-auto mb-3 opacity-40" />
          <h2 className="text-xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
            No saved posts yet
          </h2>
          <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] max-w-sm mx-auto mb-4">
            Tap the bookmark icon on any post in your feed to save it for later.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2.5 bg-coral-600 hover:bg-coral-700 text-white rounded-xl text-xs font-semibold min-h-[44px]"
          >
            Explore Feed
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4">
          {posts.map((post) => (
            <button
              key={post._id}
              type="button"
              onClick={() => navigate(`/post/${post._id}`)}
              aria-label={`Open saved post by ${post.author?.username || 'creator'}`}
              className="relative aspect-square card-base overflow-hidden group cursor-pointer text-left"
            >
              {post.imageUrl ? (
                <img
                  src={mediaUrl(post.imageUrl)}
                  alt={post.caption || 'Saved post'}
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

export default SavedPostsPage;
