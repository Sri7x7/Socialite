import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, MessageCircle, Bookmark, Share2, Repeat,
  Send, ArrowLeft, AlertCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { parseText } from '../utils/textParser';
import LazyImage from './common/LazyImage';
import { CardSkeleton } from './common/LoadingSpinner';
import { mediaUrl } from '../utils/media';

const PostDetailPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  useEffect(() => {
    const fetchPost = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(`/posts/${postId}`);
        setPost(response.data.post);
      } catch (err) {
        console.error('Fetch post error:', err);
        if (err.response?.status === 404) {
          setError('Post not found');
        } else {
          setError(err.message || 'Failed to load post');
        }
      } finally {
        setLoading(false);
      }
    };

    if (postId) {
      fetchPost();
    }
  }, [postId]);

  const currentUserId = user?.id;
  const isLiked = post?.likes?.some(
    (id) => id === currentUserId || id?._id === currentUserId
  );
  const isSaved = post?.isSaved || false;
  const likesCount = post?.likes?.length || 0;
  const isRepost = post?.isRepost || false;
  const displayPost =
    isRepost && post?.originalPost ? post.originalPost : post;

  const handleLike = async () => {
    if (isLiking || !post) return;
    setIsLiking(true);
    const snapshot = post;
    const alreadyLiked = post.likes?.some(
      (id) => id === currentUserId || id?._id === currentUserId
    );
    setPost((prev) => ({
      ...prev,
      likes: alreadyLiked
        ? (prev.likes || []).filter((id) => (id?._id || id) !== currentUserId)
        : [...(prev.likes || []), currentUserId],
    }));

    try {
      await axios.post(`/posts/${post._id}/like`);
    } catch (err) {
      console.error('Like error:', err);
      setPost(snapshot);
      toast.error('Could not update like');
    } finally {
      setTimeout(() => setIsLiking(false), 200);
    }
  };

  const handleComment = async () => {
    if (!commentText.trim() || !post) return;
    try {
      const response = await axios.post(`/posts/${post._id}/comment`, {
        text: commentText,
      });
      const newComment = response.data.comment;
      setPost((prev) => ({
        ...prev,
        comments: [...(prev.comments || []), newComment],
      }));
      setCommentText('');
      toast.success('Comment posted');
    } catch (err) {
      console.error('Comment error:', err);
      toast.error('Failed to post comment');
    }
  };

  const handleSave = async () => {
    if (!post) return;
    try {
      const response = await axios.post(`/posts/${post._id}/save`);
      const saved = response.data.isSaved;
      setPost((prev) => ({ ...prev, isSaved: saved }));
      toast.success(saved ? 'Saved to bookmarks' : 'Removed from bookmarks');
    } catch (err) {
      console.error('Save error:', err);
      toast.error('Failed to save post');
    }
  };

  const handleRepost = async () => {
    if (!post) return;
    try {
      const targetId = isRepost ? post.originalPost?._id : post._id;
      await axios.post(`/posts/${targetId}/repost`, { caption: '' });
      setShowShareMenu(false);
      toast.success('Reposted to feed!');
    } catch (err) {
      console.error('Repost error:', err);
      toast.error(err.message || 'Failed to repost');
    }
  };

  const handleNavigateToProfile = (username) => {
    if (username) navigate(`/profile/${username}`);
  };

  const handleNavigateToHashtag = (tag) => {
    if (tag) navigate(`/hashtag/${tag}`);
  };

  // ── Loading state ──
  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-xs font-semibold text-[#6B6560] dark:text-[#9B9590] hover:text-coral-500 transition-colors mb-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <CardSkeleton />
      </div>
    );
  }

  // ── Error state ──
  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="card-base p-10 inline-block">
          <AlertCircle className="w-10 h-10 text-coral-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
            {error}
          </h2>
          <p className="text-xs text-[#6B6560] dark:text-[#9B9590] mb-4">
            The post you're looking for may have been removed or doesn't exist.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-coral-500 hover:bg-coral-600 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            Go to Feed
          </button>
        </div>
      </div>
    );
  }

  if (!post) return null;

  // ── Post detail ──
  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-xs font-semibold text-[#6B6560] dark:text-[#9B9590] hover:text-coral-500 transition-colors mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="card-base overflow-hidden shadow-sm">
        {/* Repost header */}
        {isRepost && (
          <div className="px-4 pt-3 flex items-center gap-2 text-[#6B6560] dark:text-[#9B9590] text-xs">
            <Repeat className="w-3.5 h-3.5 text-coral-500" />
            <button
              onClick={() =>
                handleNavigateToProfile(post.author?.username)
              }
              className="font-semibold hover:underline"
            >
              {post.author?.username}
            </button>
            <span>reposted</span>
          </div>
        )}

        {/* Author header */}
        <div className="flex items-center justify-between p-4">
          <button
            onClick={() =>
              handleNavigateToProfile(displayPost?.author?.username)
            }
            className="flex items-center gap-3 hover:opacity-80 transition-opacity text-left"
          >
            <div className="w-9 h-9 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
              {displayPost?.author?.profilePic ? (
                <img
                  src={mediaUrl(displayPost.author.profilePic)}
                  alt={displayPost.author.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>
                  {displayPost?.author?.username?.[0]?.toUpperCase() || 'U'}
                </span>
              )}
            </div>
            <div>
              <p className="font-bold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">
                {displayPost?.author?.username}
              </p>
              <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">
                {displayPost?.createdAt
                  ? formatDistanceToNow(new Date(displayPost.createdAt), {
                      addSuffix: true,
                    })
                  : ''}
                {displayPost?.location ? ` · ${displayPost.location}` : ''}
              </p>
            </div>
          </button>
        </div>

        {/* Post image */}
        {displayPost?.imageUrl && (
          <div className="relative bg-black/5 dark:bg-black/30 aspect-square max-h-[500px] flex items-center justify-center overflow-hidden">
            <LazyImage
              src={mediaUrl(displayPost.imageUrl)}
              alt={`${displayPost?.author?.username || 'User'}'s post image`}
              className="w-full h-full object-contain"
            />
          </div>
        )}

        {/* Actions & content */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-4">
              {/* Like */}
              <button
                onClick={handleLike}
                className="hover:scale-110 active:scale-95 transition-transform"
                title="Like"
              >
                <Heart
                  className={`w-6 h-6 ${
                    isLiked
                      ? 'fill-heart text-heart'
                      : 'text-[#1A1A1A] dark:text-[#F0EDEA] hover:text-heart'
                  } transition-colors`}
                />
              </button>

              {/* Comment scroll-to */}
              <button
                onClick={() => {
                  document
                    .getElementById('post-detail-comment-input')
                    ?.focus();
                }}
                className="hover:scale-110 active:scale-95 transition-transform text-[#1A1A1A] dark:text-[#F0EDEA]"
                title="Comment"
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
                          navigator.clipboard.writeText(
                            window.location.href
                          );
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

            {/* Bookmark */}
            <button
              onClick={handleSave}
              className="hover:scale-110 active:scale-95 transition-transform"
              title="Bookmark"
            >
              <Bookmark
                className={`w-6 h-6 ${
                  isSaved
                    ? 'fill-coral-500 text-coral-500'
                    : 'text-[#1A1A1A] dark:text-[#F0EDEA]'
                } transition-colors`}
              />
            </button>
          </div>

          {/* Likes count */}
          {likesCount > 0 && (
            <p className="font-bold text-xs text-[#1A1A1A] dark:text-[#F0EDEA] mb-1.5">
              {likesCount.toLocaleString()}{' '}
              {likesCount === 1 ? 'like' : 'likes'}
            </p>
          )}

          {/* Caption */}
          {displayPost?.caption && (
            <div className="text-xs text-[#1A1A1A] dark:text-[#F0EDEA] mb-3 leading-relaxed">
              <button
                onClick={() =>
                  handleNavigateToProfile(displayPost?.author?.username)
                }
                className="font-bold mr-1.5 hover:underline"
              >
                {displayPost?.author?.username}
              </button>
              {parseText(
                displayPost.caption,
                (tag) => handleNavigateToHashtag(tag),
                (username) => handleNavigateToProfile(username)
              )}
            </div>
          )}

          {/* View count */}
          {displayPost?.viewCount > 0 && (
            <p className="text-[11px] text-[#6B6560] dark:text-[#9B9590] mb-3">
              {displayPost.viewCount.toLocaleString()} views
            </p>
          )}

          {/* ── Comments section (always visible on detail page) ── */}
          {post.comments?.length > 0 && (
            <div className="border-t border-[#E8E4DF] dark:border-[#2E2E2E] pt-3 mb-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] mb-2">
                Comments ({post.comments.length})
              </p>
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {post.comments.map((comment, idx) => (
                  <div
                    key={comment._id || idx}
                    className="text-xs text-[#1A1A1A] dark:text-[#F0EDEA] flex items-start gap-2"
                  >
                    <button
                      onClick={() =>
                        handleNavigateToProfile(comment.user?.username)
                      }
                      className="w-6 h-6 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0 border border-coral-200 dark:border-coral-800 overflow-hidden"
                    >
                      {comment.user?.profilePic ? (
                        <img
                          src={mediaUrl(comment.user.profilePic)}
                          alt={comment.user.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        comment.user?.username?.[0]?.toUpperCase() || 'U'
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        onClick={() =>
                          handleNavigateToProfile(comment.user?.username)
                        }
                        className="font-bold hover:underline mr-1.5"
                      >
                        {comment.user?.username}
                      </button>
                      <span className="text-[#6B6560] dark:text-[#9B9590]">
                        {comment.text}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comment input */}
          <div className="flex items-center gap-2 pt-2.5 border-t border-[#E8E4DF] dark:border-[#2E2E2E]">
            <input
              id="post-detail-comment-input"
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 bg-transparent text-xs outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590]"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleComment();
              }}
            />
            <button
              onClick={handleComment}
              disabled={!commentText.trim()}
              className="text-xs font-semibold text-coral-500 hover:text-coral-600 disabled:opacity-40 disabled:hover:text-coral-500 transition-colors"
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostDetailPage;
