import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Share2, Volume2, VolumeX, Play, X } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { parseText } from '../utils/textParser';
import { mediaUrl } from '../utils/media';
import CreateReelModal from './CreateReelModal';

const ReelsPage = () => {
  const [reels, setReels] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchReels = useCallback(async () => {
    try {
      const response = await axios.get('/reels');
      setReels(response.data.reels || []);
    } catch (error) {
      console.error('Error fetching reels:', error);
      toast.error('Failed to load reels');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReels();
  }, [fetchReels]);

  const handleScroll = (e) => {
    const scrollPosition = e.target.scrollTop;
    const reelHeight = window.innerHeight;
    const newIndex = Math.round(scrollPosition / reelHeight);
    
    if (newIndex !== currentIndex && newIndex < reels.length) {
      setCurrentIndex(newIndex);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-60px)] bg-black">
        <div className="w-8 h-8 border-2 border-coral-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-64px)] md:h-screen bg-[#141414] text-white px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4 text-coral-400">
          <Play className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-serif italic mb-1">No Reels Shared Yet</h1>
        <p className="text-xs text-[#A8A29E] mb-6">Create the first vertical video reel for the community!</p>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-5 py-2.5 bg-coral-600 hover:bg-coral-700 text-white rounded-xl text-xs font-semibold transition-colors min-h-[44px]"
        >
          Create Reel
        </button>
        {showCreateModal && (
          <CreateReelModal
            onClose={() => setShowCreateModal(false)}
            onReelCreated={fetchReels}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="h-[calc(100vh-60px)] overflow-y-scroll snap-y snap-mandatory bg-black scrollbar-hide"
      onScroll={handleScroll}
    >
      {reels.map((reel, index) => (
        <ReelItem
          key={reel._id}
          reel={reel}
          isActive={index === currentIndex}
          currentUserId={user?.id}
          onNavigateToProfile={(uname) => navigate(`/profile/${uname}`)}
          onNavigateToHashtag={(tag) => navigate(`/hashtag/${tag}`)}
        />
      ))}
    </div>
  );
};

const ReelItem = ({ reel, isActive, currentUserId, onNavigateToProfile, onNavigateToHashtag }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isLiked, setIsLiked] = useState(
    reel.likes?.some(id => (id._id || id) === currentUserId)
  );
  const [likesCount, setLikesCount] = useState(reel.likes?.length || 0);
  const [comments, setComments] = useState(reel.comments || []);
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    if (isActive) {
      videoRef.current?.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      axios.post(`/reels/${reel._id}/view`).catch(() => {});
    } else {
      videoRef.current?.pause();
      setIsPlaying(false);
    }
  }, [isActive, reel._id]);

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play().then(() => setIsPlaying(true));
      }
    }
  };

  const handleLike = async () => {
    try {
      const response = await axios.post(`/reels/${reel._id}/like`);
      setIsLiked(response.data.isLiked);
      setLikesCount(response.data.likes);
    } catch (error) {
      console.error('Like reel error:', error);
    }
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;
    try {
      const response = await axios.post(`/reels/${reel._id}/comment`, {
        text: commentText.trim()
      });
      setComments(prev => [...prev, response.data.comment]);
      setCommentText('');
    } catch (error) {
      console.error('Comment reel error:', error);
      toast.error('Failed to post comment');
    }
  };

  return (
    <div className="h-full snap-start relative flex items-center justify-center bg-black overflow-hidden">
      <video
        ref={videoRef}
        src={mediaUrl(reel.videoUrl)}
        poster={reel.thumbnailUrl ? mediaUrl(reel.thumbnailUrl) : undefined}
        className="h-full w-auto max-w-full object-contain cursor-pointer"
        loop
        muted={isMuted}
        playsInline
        onClick={togglePlayPause}
      />

      {/* Play Overlay indicator */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20">
          <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
            <Play className="w-8 h-8 text-white ml-1" />
          </div>
        </div>
      )}

      {/* Top Author Tag */}
      <div className="absolute top-4 left-4 z-10">
        <button
          onClick={() => onNavigateToProfile(reel.author?.username)}
          className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full"
        >
          <div className="w-7 h-7 rounded-full bg-coral-500 text-white flex items-center justify-center text-xs font-bold overflow-hidden">
            {reel.author?.profilePic ? (
              <img src={mediaUrl(reel.author.profilePic)} alt={reel.author.username} className="w-full h-full object-cover" />
            ) : (
              reel.author?.username?.[0]?.toUpperCase()
            )}
          </div>
          <span className="text-white text-xs font-semibold">
            {reel.author?.username}
          </span>
        </button>
      </div>

      {/* Controls on Right */}
      <div className="absolute right-4 bottom-16 flex flex-col gap-4 items-center z-10">
        <button onClick={handleLike} className="flex flex-col items-center gap-1 group">
          <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform">
            <Heart className={`w-6 h-6 ${isLiked ? 'fill-heart text-heart' : 'text-white'}`} />
          </div>
          <span className="text-white text-[11px] font-bold">{likesCount}</span>
        </button>

        <button onClick={() => setShowComments(true)} className="flex flex-col items-center gap-1 group">
          <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-[11px] font-bold">{comments.length}</span>
        </button>

        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.href);
            toast.success('Reel link copied!');
          }}
          className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center hover:scale-110 transition-transform"
        >
          <Share2 className="w-5 h-5 text-white" />
        </button>

        <button
          onClick={() => setIsMuted(!isMuted)}
          className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center hover:scale-110 transition-transform"
        >
          {isMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
        </button>
      </div>

      {/* Caption at Bottom */}
      {reel.caption && (
        <div className="absolute bottom-4 left-4 right-20 z-10 bg-gradient-to-t from-black/80 to-transparent p-2 rounded-lg">
          <div className="text-white text-xs leading-relaxed">
            <span className="font-bold mr-1.5">{reel.author?.username}</span>
            {parseText(reel.caption, onNavigateToHashtag, onNavigateToProfile)}
          </div>
          <div className="text-white/60 text-[10px] mt-1">
            {reel.views || 0} views
          </div>
        </div>
      )}

      {/* Comments Drawer */}
      {showComments && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-end z-30">
          <div className="card-base w-full max-h-[60vh] rounded-t-2xl flex flex-col shadow-2xl">
            <div className="p-3.5 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">
                Comments ({comments.length})
              </h3>
              <button
                onClick={() => setShowComments(false)}
                className="p-1 rounded-lg text-[#6B6560] dark:text-[#9B9590]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
              {comments.length === 0 ? (
                <p className="text-xs text-[#6B6560] dark:text-[#9B9590] text-center py-6">No comments yet</p>
              ) : (
                comments.map((comment, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs">
                    <div className="w-6 h-6 rounded-full bg-coral-100 text-coral-600 flex items-center justify-center text-[10px] font-bold flex-shrink-0 overflow-hidden">
                      {comment.user?.profilePic ? (
                        <img src={mediaUrl(comment.user.profilePic)} alt={comment.user.username} className="w-full h-full object-cover" />
                      ) : (
                        comment.user?.username?.[0]?.toUpperCase()
                      )}
                    </div>
                    <div className="flex-1">
                      <span className="font-bold text-[#1A1A1A] dark:text-[#F0EDEA] mr-1.5">
                        {comment.user?.username}
                      </span>
                      <span className="text-[#6B6560] dark:text-[#9B9590]">{comment.text}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 border-t border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleComment()}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-1.5 bg-[#F5F3F0] dark:bg-[#262626] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] focus:outline-none focus:border-coral-500"
              />
              <button
                onClick={handleComment}
                disabled={!commentText.trim()}
                className="text-xs font-semibold text-coral-500 hover:text-coral-600 disabled:opacity-40"
              >
                Post
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReelsPage;