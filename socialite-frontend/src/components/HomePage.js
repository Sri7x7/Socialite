import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, MessageCircle, Bookmark, Share2, Repeat,
  Send, Zap, Sparkles
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { parseText } from '../utils/textParser';
import StoriesBar from './StoriesBar';
import StoryViewer from './StoryViewer';
import CreateStoryModal from './CreateStoryModal';
import LazyImage from './common/LazyImage';
import { CardSkeleton } from './common/LoadingSpinner';
import { mediaUrl } from '../utils/media';

const HomePage = () => {
  const [posts, setPosts] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [viewingStory, setViewingStory] = useState(null);
  const [showCreateStory, setShowCreateStory] = useState(false);
  const [refreshStoriesKey, setRefreshStoriesKey] = useState(0);
  const { user } = useAuth();
  const lastPostRef = useRef();
  const navigate = useNavigate();

  const handleRefreshStories = () => setRefreshStoriesKey(k => k + 1);

  const fetchPosts = useCallback(async (pageNum, isInitial = false) => {
    setLoading(true);

    try {
      const response = await axios.get(`/posts?page=${pageNum}&limit=10`);
      const newPosts = response.data.posts || [];
      
      setPosts(prev => isInitial ? newPosts : [...prev, ...newPosts]);
      setHasMore(response.data.hasMore ?? (newPosts.length > 0));
      setPage(pageNum + 1);
    } catch (error) {
      console.error('Fetch posts error:', error);
      toast.error('Failed to load feed');
    } finally {
      setLoading(false);
      if (isInitial) setInitialLoading(false);
    }
  }, []);

  const fetchSuggestions = useCallback(async () => {
    try {
      const response = await axios.get('/users/suggestions/list');
      setSuggestions(response.data.suggestions || []);
    } catch (error) {
      console.error('Fetch suggestions error:', error);
    }
  }, []);

  useEffect(() => {
    fetchPosts(1, true);
    fetchSuggestions();
  }, [fetchPosts, fetchSuggestions]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (loading || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchPosts(page);
        }
      },
      { threshold: 0.1 }
    );

    const targetNode = lastPostRef.current;
    if (targetNode) {
      observer.observe(targetNode);
    }

    return () => {
      if (targetNode) {
        observer.unobserve(targetNode);
      }
    };
  }, [loading, hasMore, page, fetchPosts]);

  const handleLike = async (postId) => {
    const userId = user?.id;
    let snapshot;
    setPosts(prev => prev.map(p => {
      if (p._id !== postId) return p;
      snapshot = p;
      const alreadyLiked = p.likes?.some(id => (id?._id || id) === userId);
      return {
        ...p,
        likes: alreadyLiked
          ? (p.likes || []).filter(id => (id?._id || id) !== userId)
          : [...(p.likes || []), userId],
      };
    }));

    try {
      await axios.post(`/posts/${postId}/like`);
    } catch (error) {
      console.error('Like error:', error);
      if (snapshot) {
        setPosts(prev => prev.map(p => p._id === postId ? snapshot : p));
      }
      toast.error('Could not update like');
    }
  };

  const handleComment = async (postId, text) => {
    try {
      const response = await axios.post(`/posts/${postId}/comment`, { text });
      const newComment = response.data.comment;

      setPosts(prev => prev.map(p => {
        if (p._id === postId) {
          return {
            ...p,
            comments: [...p.comments, newComment]
          };
        }
        return p;
      }));
      toast.success('Comment posted');
    } catch (error) {
      console.error('Comment error:', error);
      toast.error('Failed to post comment');
    }
  };

  const handleSave = async (postId) => {
    try {
      const response = await axios.post(`/posts/${postId}/save`);
      const isSaved = response.data.isSaved;

      setPosts(prev => prev.map(p => {
        if (p._id === postId) {
          return {
            ...p,
            isSaved
          };
        }
        return p;
      }));
      toast.success(isSaved ? 'Saved to bookmarks' : 'Removed from bookmarks');
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save post');
    }
  };

  const handleFollow = async (userId) => {
    try {
      await axios.post(`/users/${userId}/follow`);
      setSuggestions(prev => prev.filter(s => s.id !== userId && s._id !== userId));
      toast.success('Followed user!');
    } catch (error) {
      console.error('Follow error:', error);
      toast.error('Failed to follow user');
    }
  };

  const handleNavigateToProfile = (username) => {
    if (username) navigate(`/profile/${username}`);
  };

  const handleNavigateToHashtag = (tag) => {
    if (tag) navigate(`/hashtag/${tag}`);
  };

  if (initialLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 flex gap-8">
      {/* Main Feed */}
      <div className="flex-1 max-w-2xl mx-auto">
        {/* Stories Bar */}
        <StoriesBar 
          key={refreshStoriesKey}
          onViewStory={(story) => setViewingStory(story)}
          onCreateStory={() => setShowCreateStory(true)}
          onStoryCreated={handleRefreshStories}
        />

        {/* Posts */}
        {posts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-6 mt-6">
            {posts.map((post, index) => (
              <div
                key={post._id}
                ref={index === posts.length - 1 ? lastPostRef : null}
              >
                <Post 
                  post={post} 
                  currentUserId={user?.id}
                  onLike={handleLike}
                  onComment={handleComment}
                  onSave={handleSave}
                  onNavigateToProfile={handleNavigateToProfile}
                  onNavigateToHashtag={handleNavigateToHashtag}
                />
              </div>
            ))}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex justify-center py-6">
                <div className="w-6 h-6 border-2 border-coral-500 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {/* End of feed */}
            {!hasMore && posts.length > 0 && (
              <div className="text-center py-10">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-coral-50 dark:bg-coral-950/30 rounded-full border border-coral-200 dark:border-coral-800/30">
                  <Zap className="w-4 h-4 text-coral-500" />
                  <p className="text-xs text-[#6B6560] dark:text-[#9B9590] font-medium">You're all caught up!</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Suggestions Sidebar */}
      <div className="hidden lg:block w-72 flex-shrink-0">
        <div className="sticky top-20 space-y-5">
          {/* Current User Card */}
          <div 
            onClick={() => handleNavigateToProfile(user?.username)}
            className="flex items-center gap-3 p-3 card-base cursor-pointer hover:border-coral-300 dark:hover:border-coral-700 transition-colors"
          >
            <div className="w-11 h-11 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-bold text-sm border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
              {user?.profilePic ? (
                <img src={mediaUrl(user.profilePic)} alt={user.username} className="w-full h-full object-cover" />
              ) : (
                <span>{user?.username?.[0]?.toUpperCase()}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA] truncate">
                {user?.username}
              </p>
              <p className="text-[11px] text-[#6B6560] dark:text-[#9B9590] truncate">{user?.fullName}</p>
            </div>
          </div>

          {/* Suggestions */}
          {suggestions.length > 0 && (
            <div className="card-base p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590]">Suggested for you</p>
              </div>

              <div className="space-y-3">
                {suggestions.slice(0, 5).map((suggestion) => (
                  <div
                    key={suggestion.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <button 
                      onClick={() => handleNavigateToProfile(suggestion.username)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity text-left"
                    >
                      <div className="w-8 h-8 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center text-xs font-bold flex-shrink-0 border border-coral-200 dark:border-coral-800 overflow-hidden">
                        {suggestion.profilePic ? (
                          <img src={mediaUrl(suggestion.profilePic)} alt={suggestion.username} className="w-full h-full object-cover" />
                        ) : (
                          suggestion.username[0].toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA] truncate">
                          {suggestion.username}
                        </p>
                        <p className="text-[10px] text-[#6B6560] dark:text-[#9B9590] truncate">
                          {suggestion.followersCount || 0} followers
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => handleFollow(suggestion.id)}
                      className="px-2.5 py-1 bg-coral-500 hover:bg-coral-600 text-white text-[11px] font-semibold rounded-lg transition-colors flex-shrink-0"
                    >
                      Follow
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="text-[11px] text-[#6B6560] dark:text-[#9B9590] space-y-1.5 px-2">
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              <span>About</span>
              <span>•</span>
              <span>Help</span>
              <span>•</span>
              <span>Terms</span>
              <span>•</span>
              <span>Privacy</span>
            </div>
            <p className="font-medium text-[#9B9590]">© 2025 Socialite Platform</p>
          </div>
        </div>
      </div>

      {/* Story Viewer Modal */}
      <AnimatePresence>
        {viewingStory && (
          <StoryViewer
            userStory={viewingStory}
            onClose={() => {
              setViewingStory(null);
              handleRefreshStories();
            }}
            onNavigateToProfile={handleNavigateToProfile}
          />
        )}
      </AnimatePresence>

      {/* Create Story Modal */}
      <AnimatePresence>
        {showCreateStory && (
          <CreateStoryModal 
            onClose={() => setShowCreateStory(false)} 
            onStoryCreated={handleRefreshStories}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Empty State Component
const EmptyState = () => {
  const navigate = useNavigate();
  return (
    <div className="card-base p-10 text-center mt-4">
      <div className="w-14 h-14 mx-auto mb-4 bg-coral-50 dark:bg-coral-950/40 border border-coral-200 dark:border-coral-800/40 rounded-full flex items-center justify-center text-coral-500">
        <Sparkles className="w-6 h-6" />
      </div>
      <h2 className="text-lg font-bold text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
        Welcome to your feed!
      </h2>
      <p className="text-xs text-[#6B6560] dark:text-[#9B9590] max-w-sm mx-auto mb-4">
        Follow creators or create your first post to bring your community to life.
      </p>
      <button
        onClick={() => navigate('/create')}
        className="px-4 py-2 bg-coral-500 hover:bg-coral-600 text-white rounded-xl text-xs font-semibold transition-colors"
      >
        Create Post
      </button>
    </div>
  );
};

// Modern Post Component
const Post = ({ post, currentUserId, onLike, onComment, onSave, onNavigateToProfile, onNavigateToHashtag }) => {
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  
  const isLiked = post.likes?.some(id => id === currentUserId || id?._id === currentUserId);
  const isSaved = post.isSaved || false;
  const likesCount = post.likes?.length || 0;
  const isRepost = post.isRepost || false;
  const originalPost = post.originalPost;

  const handleLikeClick = async () => {
    if (isLiking) return;
    setIsLiking(true);
    await onLike(post._id);
    setTimeout(() => setIsLiking(false), 200);
  };

  const handleSubmitComment = () => {
    if (commentText.trim()) {
      onComment(post._id, commentText);
      setCommentText('');
    }
  };

  const handleRepost = async () => {
    try {
      const postId = isRepost ? originalPost._id : post._id;
      await axios.post(`/posts/${postId}/repost`, { caption: '' });
      setShowShareMenu(false);
      toast.success('Reposted to feed!');
    } catch (error) {
      console.error('Error reposting:', error);
      toast.error(error.message || 'Failed to repost');
    }
  };

  const displayPost = isRepost && originalPost ? originalPost : post;

  return (
    <div className="card-base overflow-hidden shadow-sm transition-all hover:border-[#D6D2CC] dark:hover:border-[#383838]">
      {/* Repost Header */}
      {isRepost && (
        <div className="px-4 pt-3 flex items-center gap-2 text-[#6B6560] dark:text-[#9B9590] text-xs">
          <Repeat className="w-3.5 h-3.5 text-coral-500" />
          <button 
            onClick={() => onNavigateToProfile && onNavigateToProfile(post.author?.username)}
            className="font-semibold hover:underline"
          >
            {post.author?.username}
          </button>
          <span>reposted</span>
        </div>
      )}

      {/* Post Author Header */}
      <div className="flex items-center justify-between p-4">
        <button 
          onClick={() => onNavigateToProfile && onNavigateToProfile(displayPost?.author?.username)}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity text-left"
        >
          <div className="w-9 h-9 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
            {displayPost?.author?.profilePic ? (
              <img src={mediaUrl(displayPost.author.profilePic)} alt={displayPost.author.username} className="w-full h-full object-cover" />
            ) : (
              <span>{displayPost?.author?.username?.[0]?.toUpperCase() || 'U'}</span>
            )}
          </div>
          <div>
            <p className="font-bold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">
              {displayPost?.author?.username}
            </p>
            <p className="text-[11px] text-[#6B6560] dark:text-[#9B9590]">
              {displayPost?.createdAt ? formatDistanceToNow(new Date(displayPost.createdAt), { addSuffix: true }) : ''}
            </p>
          </div>
        </button>
      </div>

      {/* Post Image */}
      {displayPost?.imageUrl && (
        <div className="relative bg-black/5 dark:bg-black/30 aspect-square max-h-[500px] flex items-center justify-center overflow-hidden">
          <LazyImage 
            src={mediaUrl(displayPost.imageUrl)} 
            alt="Post content" 
            className="w-full h-full object-contain"
          />
        </div>
      )}

      {/* Actions */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <button 
              onClick={handleLikeClick}
              className="hover:scale-110 active:scale-95 transition-transform"
              title="Like"
            >
              <Heart 
                className={`w-6 h-6 ${isLiked ? 'fill-heart text-heart' : 'text-[#1A1A1A] dark:text-[#F0EDEA] hover:text-heart'} transition-colors`}
              />
            </button>
            <button 
              onClick={() => setShowComments(!showComments)}
              className="hover:scale-110 active:scale-95 transition-transform text-[#1A1A1A] dark:text-[#F0EDEA]"
              title="Comments"
            >
              <MessageCircle className="w-6 h-6" />
            </button>
            
            {/* Share / Repost */}
            <div className="relative">
              <button 
                onClick={() => setShowShareMenu(!showShareMenu)}
                className="hover:scale-110 active:scale-95 transition-transform text-[#1A1A1A] dark:text-[#F0EDEA]"
                title="Share"
              >
                <Send className="w-6 h-6" />
              </button>
              
              <AnimatePresence>
                {showShareMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: -5 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="absolute left-0 top-8 card-base shadow-xl z-20 min-w-44 overflow-hidden py-1"
                  >
                    <button
                      onClick={handleRepost}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#F5F3F0] dark:hover:bg-[#262626] flex items-center gap-2.5 text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA]"
                    >
                      <Repeat className="w-4 h-4 text-coral-500" />
                      <span>Repost to feed</span>
                    </button>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.origin + '/post/' + post._id);
                        setShowShareMenu(false);
                        toast.success('Link copied to clipboard!');
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#F5F3F0] dark:hover:bg-[#262626] flex items-center gap-2.5 text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] border-t border-[#E8E4DF] dark:border-[#2E2E2E]"
                    >
                      <Share2 className="w-4 h-4 text-coral-500" />
                      <span>Copy link</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <button 
            onClick={() => onSave && onSave(post._id)}
            className="hover:scale-110 active:scale-95 transition-transform"
            title="Bookmark"
          >
            <Bookmark 
              className={`w-6 h-6 ${isSaved ? 'fill-coral-500 text-coral-500' : 'text-[#1A1A1A] dark:text-[#F0EDEA]'} transition-colors`}
            />
          </button>
        </div>

        {/* Likes Count */}
        {likesCount > 0 && (
          <p className="font-bold text-xs text-[#1A1A1A] dark:text-[#F0EDEA] mb-1.5">
            {likesCount.toLocaleString()} {likesCount === 1 ? 'like' : 'likes'}
          </p>
        )}

        {/* Caption */}
        {displayPost?.caption && (
          <div className="text-xs text-[#1A1A1A] dark:text-[#F0EDEA] mb-2 leading-relaxed">
            <button 
              onClick={() => onNavigateToProfile && onNavigateToProfile(displayPost?.author?.username)}
              className="font-bold mr-1.5 hover:underline"
            >
              {displayPost?.author?.username}
            </button>
            {parseText(
              displayPost.caption,
              (tag) => onNavigateToHashtag && onNavigateToHashtag(tag),
              (username) => onNavigateToProfile && onNavigateToProfile(username)
            )}
          </div>
        )}

        {/* Comments Toggle */}
        {post.comments?.length > 0 && (
          <button 
            onClick={() => setShowComments(!showComments)}
            className="text-[11px] font-medium text-[#6B6560] dark:text-[#9B9590] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA] mb-2"
          >
            {showComments ? 'Hide comments' : `View all ${post.comments.length} comments`}
          </button>
        )}

        {/* Comments List */}
        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-1.5 mb-3 max-h-48 overflow-y-auto pr-1"
            >
              {post.comments?.map((comment, idx) => (
                <div key={idx} className="text-xs text-[#1A1A1A] dark:text-[#F0EDEA] flex items-start gap-1.5">
                  <button 
                    onClick={() => onNavigateToProfile && onNavigateToProfile(comment.user?.username)}
                    className="font-bold hover:underline flex-shrink-0"
                  >
                    {comment.user?.username}
                  </button>
                  <span className="text-[#6B6560] dark:text-[#9B9590]">{comment.text}</span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add Comment Input */}
        <div className="flex items-center gap-2 pt-2.5 border-t border-[#E8E4DF] dark:border-[#2E2E2E]">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 bg-transparent text-xs outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590]"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSubmitComment();
              }
            }}
          />
          <button
            onClick={handleSubmitComment}
            disabled={!commentText.trim()}
            className="text-xs font-semibold text-coral-500 hover:text-coral-600 disabled:opacity-40 disabled:hover:text-coral-500 transition-colors"
          >
            Post
          </button>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
