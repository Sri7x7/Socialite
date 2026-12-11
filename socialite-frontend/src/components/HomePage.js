import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, MessageCircle, Bookmark, Share2, Repeat,
  Send, Zap, Sparkles, MapPin
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { parseText } from '../utils/textParser';
import { useInfiniteScroll, usePrefersReducedMotion } from '../utils/hooks';
import StoriesBar from './StoriesBar';
import StoryViewer from './StoryViewer';
import CreateStoryModal from './CreateStoryModal';
import LazyImage from './common/LazyImage';
import LoadingSpinner, { CardSkeleton } from './common/LoadingSpinner';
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
  const navigate = useNavigate();

  const handleRefreshStories = () => setRefreshStoriesKey(k => k + 1);

  const fetchPosts = useCallback(async (pageNum, isInitial = false) => {
    setLoading(true);
    try {
      const response = await axios.get(`/posts?page=${pageNum}&limit=10`);
      const newPosts = response.data.posts || [];

      setPosts(prev => isInitial ? newPosts : [...prev, ...newPosts]);
      setHasMore(
        response.data.pagination?.hasMore ?? response.data.hasMore ?? (newPosts.length > 0)
      );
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

  // Infinite scroll using reusable IntersectionObserver hook
  const lastPostRef = useInfiniteScroll(
    () => fetchPosts(page),
    { hasMore, loading }
  );

  const handleLike = async (postId, onlyLike = false) => {
    const userId = user?.id;
    let snapshot;
    let changed = false;

    setPosts(prev => prev.map(p => {
      if (p._id !== postId) return p;
      const alreadyLiked = p.likes?.some(id => (id?._id || id) === userId);
      if (onlyLike && alreadyLiked) return p;
      snapshot = p;
      changed = true;
      return {
        ...p,
        likes: alreadyLiked
          ? (p.likes || []).filter(id => (id?._id || id) !== userId)
          : [...(p.likes || []), userId],
      };
    }));

    if (!changed) return;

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
          return { ...p, isSaved };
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
      <div className="flex-1 max-w-2xl mx-auto min-w-0">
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
                  onOpenDetail={(id) => navigate(`/post/${id}`)}
                />
              </div>
            ))}

            {/* Bottom Loading Indicator while fetching next page */}
            {loading && (
              <div className="flex justify-center py-6">
                <LoadingSpinner size="small" color="coral" text="Loading more moments…" />
              </div>
            )}

            {/* End of feed */}
            {!hasMore && posts.length > 0 && (
              <div className="text-center py-10">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-coral-50 dark:bg-coral-950/30 rounded-full border border-coral-200 dark:border-coral-800/30">
                  <Zap className="w-4 h-4 text-coral-600 dark:text-coral-400" />
                  <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] font-medium">You&apos;re all caught up!</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Suggestions Sidebar */}
      <aside className="hidden lg:block w-72 flex-shrink-0" aria-label="Discover people">
        <div className="sticky top-6 space-y-5">
          {/* Current User Card */}
          <button
            onClick={() => handleNavigateToProfile(user?.username)}
            className="w-full flex items-center gap-3 p-3.5 card-base text-left hover:border-coral-300 dark:hover:border-coral-700 transition-colors"
          >
            <div className="w-11 h-11 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center font-bold text-sm border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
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
              <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] truncate">{user?.fullName}</p>
            </div>
          </button>

          {/* Suggestions */}
          {suggestions.length > 0 && (
            <div className="card-base p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E]">
                  Suggested for you
                </p>
              </div>

              <div className="space-y-3">
                {suggestions.slice(0, 5).map((suggestion) => (
                  <div
                    key={suggestion.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <button
                      onClick={() => handleNavigateToProfile(suggestion.username)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity text-left min-h-[44px]"
                    >
                      <div className="w-8 h-8 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center text-xs font-bold flex-shrink-0 border border-coral-200 dark:border-coral-800 overflow-hidden">
                        {suggestion.profilePic ? (
                          <img src={mediaUrl(suggestion.profilePic)} alt={suggestion.username} className="w-full h-full object-cover" />
                        ) : (
                          suggestion.username?.[0]?.toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA] truncate">
                          {suggestion.username}
                        </p>
                        <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] truncate">
                          {suggestion.followersCount || 0} followers
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => handleFollow(suggestion.id)}
                      className="px-3 py-1.5 bg-coral-600 hover:bg-coral-700 text-white text-[11px] font-semibold rounded-lg transition-colors flex-shrink-0 min-h-[36px]"
                    >
                      Follow
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] space-y-1 px-2">
            <p className="font-medium">© 2026 Socialite</p>
          </div>
        </div>
      </aside>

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

const EmptyState = () => {
  const navigate = useNavigate();

  return (
    <div className="card-base p-10 text-center mt-6 shadow-sm">
      <div className="w-16 h-16 bg-coral-50 dark:bg-coral-950/40 rounded-full flex items-center justify-center mx-auto mb-4">
        <Sparkles className="w-8 h-8 text-coral-600 dark:text-coral-400" />
      </div>
      <h2 className="text-2xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-2">
        Welcome to your feed
      </h2>
      <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] max-w-sm mx-auto mb-6 leading-relaxed">
        Follow creators, explore tags, or share your first moment to start filling your feed.
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={() => navigate('/explore')}
          className="px-5 py-2.5 bg-coral-600 hover:bg-coral-700 text-white text-xs font-semibold rounded-xl transition-colors min-h-[44px]"
        >
          Explore Creators
        </button>
        <button
          onClick={() => navigate('/create')}
          className="px-5 py-2.5 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-[#E8E4DF] dark:hover:bg-[#333333] text-[#1A1A1A] dark:text-[#F0EDEA] text-xs font-semibold rounded-xl border border-[#E8E4DF] dark:border-[#383838] transition-colors min-h-[44px]"
        >
          Share a Post
        </button>
      </div>
    </div>
  );
};

// Modern Post Component with Double-Tap Like Heart Pulse
const Post = ({
  post,
  currentUserId,
  onLike,
  onComment,
  onSave,
  onNavigateToProfile,
  onNavigateToHashtag,
  onOpenDetail,
}) => {
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const commentInputRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  const isLiked = post.likes?.some(id => id === currentUserId || id?._id === currentUserId);
  const isSaved = post.isSaved || false;
  const likesCount = post.likes?.length || 0;
  const isRepost = post.isRepost || false;
  const originalPost = post.originalPost;

  const handleLikeClick = async () => {
    if (isLiking) return;
    setIsLiking(true);
    await onLike(post._id, false);
    setTimeout(() => setIsLiking(false), 200);
  };

  const handleDoubleTapLike = async () => {
    setShowHeartBurst(true);
    setTimeout(() => setShowHeartBurst(false), 600);
    await onLike(post._id, true);
  };

  const handleSubmitComment = () => {
    if (commentText.trim()) {
      onComment(post._id, commentText);
      setCommentText('');
    }
  };

  const handleRepost = async () => {
    try {
      const targetId = isRepost ? originalPost._id : post._id;
      await axios.post(`/posts/${targetId}/repost`, { caption: '' });
      setShowShareMenu(false);
      toast.success('Reposted to feed!');
    } catch (error) {
      toast.error(error.message || 'Failed to repost');
    }
  };

  const displayPost = isRepost && originalPost ? originalPost : post;
  const authorName = displayPost?.author?.username || 'User';

  return (
    <article className="card-base overflow-hidden shadow-sm transition-all hover:border-[#D6D2CC] dark:hover:border-[#383838]">
      {/* Repost Header */}
      {isRepost && (
        <div className="px-4 pt-3 flex items-center gap-2 text-[#5C5752] dark:text-[#A8A29E] text-xs">
          <Repeat className="w-3.5 h-3.5 text-coral-600 dark:text-coral-400" />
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
          className="flex items-center gap-3 hover:opacity-85 transition-opacity text-left min-h-[44px]"
        >
          <div className="w-9 h-9 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
            {displayPost?.author?.profilePic ? (
              <img
                src={mediaUrl(displayPost.author.profilePic)}
                alt={`${authorName}'s avatar`}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{authorName[0]?.toUpperCase() || 'U'}</span>
            )}
          </div>
          <div>
            <p className="font-bold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">
              {authorName}
            </p>
            <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] flex items-center gap-1 flex-wrap">
              <span>
                {displayPost?.createdAt
                  ? formatDistanceToNow(new Date(displayPost.createdAt), { addSuffix: true })
                  : ''}
              </span>
              {displayPost?.location && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-calm-600 dark:text-calm-400">
                    <MapPin className="w-3 h-3" />
                    {displayPost.location}
                  </span>
                </>
              )}
            </p>
          </div>
        </button>

        <button
          onClick={() => onOpenDetail && onOpenDetail(post._id)}
          className="text-[11px] font-medium text-calm-600 dark:text-calm-400 hover:text-coral-600 dark:hover:text-coral-400 px-2 py-1 rounded-lg min-h-[36px]"
        >
          View
        </button>
      </div>

      {/* Post Image (supports double-tap to like) */}
      {displayPost?.imageUrl && (
        <div
          onDoubleClick={handleDoubleTapLike}
          className="relative bg-black/5 dark:bg-black/30 aspect-square max-h-[500px] flex items-center justify-center overflow-hidden select-none cursor-pointer"
        >
          <LazyImage
            src={mediaUrl(displayPost.imageUrl)}
            alt={`${authorName}'s post image`}
            className="w-full h-full object-contain"
          />

          <AnimatePresence>
            {showHeartBurst && (
              <motion.div
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.4 }}
                animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1.15 }}
                exit={{ opacity: 0, scale: reducedMotion ? 1 : 1.4 }}
                transition={{ duration: reducedMotion ? 0.1 : 0.25, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <Heart className="w-20 h-20 text-heart fill-heart drop-shadow-xl" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Actions */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <motion.button
              whileTap={reducedMotion ? undefined : { scale: 0.85 }}
              onClick={handleLikeClick}
              aria-label={isLiked ? 'Unlike post' : 'Like post'}
              aria-pressed={isLiked}
              className="p-1.5 -ml-1.5 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              title="Like"
            >
              <Heart
                className={`w-6 h-6 transition-colors ${
                  isLiked
                    ? 'fill-heart text-heart'
                    : 'text-[#1A1A1A] dark:text-[#F0EDEA] hover:text-heart'
                }`}
              />
            </motion.button>

            <button
              onClick={() => {
                setShowComments(true);
                setTimeout(() => commentInputRef.current?.focus(), 60);
              }}
              aria-label="Comment on post"
              className="p-1.5 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors text-[#1A1A1A] dark:text-[#F0EDEA] hover:text-coral-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
              title="Comment"
            >
              <MessageCircle className="w-6 h-6" />
            </button>

            {/* Share Menu */}
            <div className="relative">
              <button
                onClick={() => setShowShareMenu(!showShareMenu)}
                aria-label="Share or repost"
                aria-expanded={showShareMenu}
                className="p-1.5 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors text-[#1A1A1A] dark:text-[#F0EDEA] hover:text-coral-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
                title="Share"
              >
                <Send className="w-6 h-6" />
              </button>

              <AnimatePresence>
                {showShareMenu && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: reducedMotion ? 0 : 0.15 }}
                    className="absolute left-0 top-11 card-base shadow-xl z-20 min-w-44 overflow-hidden py-1"
                  >
                    <button
                      onClick={handleRepost}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#F5F3F0] dark:hover:bg-[#262626] flex items-center gap-2.5 text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] min-h-[44px]"
                    >
                      <Repeat className="w-4 h-4 text-coral-600" />
                      <span>Repost to feed</span>
                    </button>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/post/${post._id}`);
                        setShowShareMenu(false);
                        toast.success('Link copied to clipboard!');
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#F5F3F0] dark:hover:bg-[#262626] flex items-center gap-2.5 text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] border-t border-[#E8E4DF] dark:border-[#2E2E2E] min-h-[44px]"
                    >
                      <Share2 className="w-4 h-4 text-coral-600" />
                      <span>Copy link</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Save */}
          <button
            onClick={() => onSave(post._id)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save post'}
            aria-pressed={isSaved}
            className="p-1.5 -mr-1.5 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            title="Bookmark"
          >
            <Bookmark
              className={`w-6 h-6 transition-colors ${
                isSaved ? 'fill-coral-600 text-coral-600 dark:fill-coral-400 dark:text-coral-400' : 'text-[#1A1A1A] dark:text-[#F0EDEA]'
              }`}
            />
          </button>
        </div>

        {/* Likes */}
        {likesCount > 0 && (
          <p className="font-bold text-xs text-[#1A1A1A] dark:text-[#F0EDEA] mb-1.5">
            {likesCount.toLocaleString()} {likesCount === 1 ? 'like' : 'likes'}
          </p>
        )}

        {/* Caption */}
        {displayPost?.caption && (
          <div className="text-xs text-[#1A1A1A] dark:text-[#F0EDEA] mb-2.5 leading-relaxed">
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
            className="text-xs font-medium text-[#5C5752] dark:text-[#A8A29E] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA] mb-2"
          >
            {showComments ? 'Hide comments' : `View all ${post.comments.length} comments`}
          </button>
        )}

        {/* Comments List */}
        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
              className="space-y-1.5 mb-3 max-h-48 overflow-y-auto pr-1"
            >
              {post.comments?.map((comment, idx) => (
                <div key={comment._id || idx} className="text-xs text-[#1A1A1A] dark:text-[#F0EDEA] flex items-start gap-1.5">
                  <button
                    onClick={() => onNavigateToProfile && onNavigateToProfile(comment.user?.username)}
                    className="font-bold hover:underline flex-shrink-0"
                  >
                    {comment.user?.username}
                  </button>
                  <span className="text-[#5C5752] dark:text-[#A8A29E]">{comment.text}</span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add Comment Input */}
        <div className="flex items-center gap-2 pt-2.5 border-t border-[#E8E4DF] dark:border-[#2E2E2E]">
          <input
            ref={commentInputRef}
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Add a comment…"
            aria-label="Add a comment"
            className="flex-1 bg-transparent text-xs outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] min-h-[36px]"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSubmitComment();
              }
            }}
          />
          <button
            onClick={handleSubmitComment}
            disabled={!commentText.trim()}
            className="text-xs font-semibold text-coral-600 dark:text-coral-400 hover:text-coral-700 disabled:opacity-40 min-h-[36px] px-2"
          >
            Post
          </button>
        </div>
      </div>
    </article>
  );
};

export default HomePage;
