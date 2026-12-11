import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Grid,
  Bookmark,
  Heart,
  MessageCircle,
  Settings,
  UserPlus,
  UserMinus,
  TrendingUp,
  LogOut
} from 'lucide-react';
import toast from 'react-hot-toast';
import PostAnalytics from './PostAnalytics';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { mediaUrl } from '../utils/media';

const ProfilePage = () => {
  const { username: paramUsername } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, logout } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followLoading, setFollowLoading] = useState(false);
  const [selectedPostAnalytics, setSelectedPostAnalytics] = useState(null);

  const targetUsername = paramUsername || currentUser?.username;
  const isOwnProfile = !paramUsername || targetUsername === currentUser?.username;

  const loadProfileAndPosts = useCallback(async () => {
    setLoading(true);
    try {
      const userRes = await axios.get(`/users/${targetUsername}`);
      const userData = userRes.data.user;
      setProfileUser(userData);
      setIsFollowing(userData.isFollowing);
      setFollowersCount(userData.followersCount || 0);
      setFollowingCount(userData.followingCount || 0);

      const postsRes = await axios.get(`/posts/user/${userData.id}`);
      setPosts(postsRes.data.posts || []);
    } catch (err) {
      console.error('Fetch profile error:', err);
      toast.error(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [targetUsername]);

  useEffect(() => {
    if (targetUsername) {
      loadProfileAndPosts();
    }
  }, [targetUsername, loadProfileAndPosts]);

  const handleFollowToggle = async () => {
    if (!profileUser || followLoading) return;
    setFollowLoading(true);

    try {
      const userId = profileUser.id;
      if (isFollowing) {
        await axios.delete(`/users/${userId}/follow`);
        setIsFollowing(false);
        setFollowersCount(prev => Math.max(0, prev - 1));
        toast.success(`Unfollowed @${profileUser.username}`);
      } else {
        await axios.post(`/users/${userId}/follow`);
        setIsFollowing(true);
        setFollowersCount(prev => prev + 1);
        toast.success(`Following @${profileUser.username}`);
      }
    } catch (err) {
      console.error('Follow error:', err);
      toast.error(err.message || 'Action failed');
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 flex justify-center items-center min-h-[50vh]">
        <div className="w-8 h-8 rounded-full border-2 border-coral-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center card-base mt-6">
        <p className="text-lg font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">User not found</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-4 py-2 bg-coral-500 text-white rounded-xl text-sm"
        >
          Back to Feed
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Profile Header */}
      <div className="card-base p-6 md:p-8 mb-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 md:gap-10">
          {/* Avatar */}
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full p-1 border-2 border-coral-500/40 dark:border-coral-500/60 flex-shrink-0">
            <div className="w-full h-full rounded-full bg-coral-100 dark:bg-coral-950/60 text-coral-600 dark:text-coral-400 flex items-center justify-center text-3xl font-bold overflow-hidden">
              {profileUser.profilePic ? (
                <img
                  src={mediaUrl(profileUser.profilePic)}
                  alt={profileUser.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{profileUser.username?.[0]?.toUpperCase()}</span>
              )}
            </div>
          </div>

          {/* User Details */}
          <div className="flex-1 text-center sm:text-left space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">
                @{profileUser.username}
              </h1>

              <div className="flex items-center justify-center sm:justify-start gap-2">
                {isOwnProfile ? (
                  <>
                    <button
                      onClick={() => navigate('/settings')}
                      className="px-4 py-2 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-[#E8E4DF] dark:hover:bg-[#333333] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] transition-colors min-h-[40px]"
                    >
                      Edit Profile
                    </button>
                    <button
                      onClick={() => navigate('/settings')}
                      aria-label="Settings"
                      className="p-2 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-[#E8E4DF] dark:hover:bg-[#333333] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-[#5C5752] dark:text-[#A8A29E] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
                      title="Settings"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleFollowToggle}
                      disabled={followLoading}
                      className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 min-h-[40px] ${
                        isFollowing
                          ? 'bg-[#F5F3F0] dark:bg-[#262626] text-[#1A1A1A] dark:text-[#F0EDEA] border border-[#E8E4DF] dark:border-[#383838] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30'
                          : 'bg-coral-600 hover:bg-coral-700 text-white'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserMinus className="w-3.5 h-3.5" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => navigate('/messages')}
                      className="px-4 py-1.5 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-[#E8E4DF] dark:hover:bg-[#333333] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] transition-colors"
                    >
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Counts */}
            <div className="flex justify-center sm:justify-start gap-8 text-sm">
              <div>
                <span className="font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">{posts.length}</span>{' '}
                <span className="text-[#6B6560] dark:text-[#9B9590]">posts</span>
              </div>
              <div>
                <span className="font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">{followersCount}</span>{' '}
                <span className="text-[#6B6560] dark:text-[#9B9590]">followers</span>
              </div>
              <div>
                <span className="font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">{followingCount}</span>{' '}
                <span className="text-[#6B6560] dark:text-[#9B9590]">following</span>
              </div>
            </div>

            {/* Bio & Full Name */}
            <div>
              <p className="font-semibold text-sm text-[#1A1A1A] dark:text-[#F0EDEA]">
                {profileUser.fullName}
              </p>
              <p className="text-sm text-[#6B6560] dark:text-[#9B9590] mt-1 whitespace-pre-line">
                {profileUser.bio || 'Living life one moment at a time.'}
              </p>
            </div>

            {isOwnProfile && (
              <div className="pt-2">
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg font-medium transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#E8E4DF] dark:border-[#2E2E2E] mb-6">
        <button
          onClick={() => setActiveTab('posts')}
          className={`flex items-center gap-2 py-3 px-6 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
            activeTab === 'posts'
              ? 'border-coral-500 text-coral-500'
              : 'border-transparent text-[#6B6560] dark:text-[#9B9590] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA]'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Posts</span>
        </button>

        {isOwnProfile && (
          <button
            onClick={() => navigate('/saved')}
            className="flex items-center gap-2 py-3 px-6 text-xs font-semibold uppercase tracking-wider border-b-2 border-transparent text-[#6B6560] dark:text-[#9B9590] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA] transition-colors"
          >
            <Bookmark className="w-4 h-4" />
            <span>Saved</span>
          </button>
        )}
      </div>

      {/* Posts Grid */}
      {posts.length === 0 ? (
        <div className="text-center py-16 card-base">
          <p className="text-[#6B6560] dark:text-[#9B9590] text-sm">No posts shared yet.</p>
          {isOwnProfile && (
            <button
              onClick={() => navigate('/create')}
              className="mt-4 px-4 py-2 bg-coral-500 hover:bg-coral-600 text-white rounded-xl text-xs font-medium transition-colors"
            >
              Create your first post
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {posts.map((post) => (
            <div
              key={post._id}
              onClick={() => navigate(`/post/${post._id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') navigate(`/post/${post._id}`);
              }}
              aria-label={`View post ${post.caption ? post.caption.slice(0, 30) : ''}`}
              className="relative aspect-square rounded-xl overflow-hidden card-base group cursor-pointer"
            >
              {post.imageUrl ? (
                <img
                  src={mediaUrl(post.imageUrl)}
                  alt={post.caption || 'Post'}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full p-4 flex items-center justify-center bg-[#F5F3F0] dark:bg-[#262626] text-xs text-center text-[#6B6560] dark:text-[#9B9590]">
                  {post.caption}
                </div>
              )}

              {/* Hover overlay with likes & comments */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6 text-white text-sm font-semibold">
                <div className="flex items-center gap-1.5">
                  <Heart className="w-5 h-5 text-heart fill-heart" />
                  <span>{post.likes?.length || 0}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MessageCircle className="w-5 h-5 fill-white" />
                  <span>{post.comments?.length || 0}</span>
                </div>
                {isOwnProfile && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPostAnalytics(post._id);
                    }}
                    className="p-1.5 bg-black/60 hover:bg-black/80 rounded-full"
                    title="View insights"
                  >
                    <TrendingUp className="w-4 h-4 text-coral-400" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Analytics Modal */}
      {selectedPostAnalytics && (
        <PostAnalytics
          postId={selectedPostAnalytics}
          onClose={() => setSelectedPostAnalytics(null)}
        />
      )}
    </div>
  );
};

export default ProfilePage;
