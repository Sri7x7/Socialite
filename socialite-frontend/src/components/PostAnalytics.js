import React, { useState, useEffect, useCallback } from 'react';
import { X, Eye, Heart, MessageCircle, Repeat, Bookmark, TrendingUp } from 'lucide-react';
import axios from '../utils/axios';

const PostAnalytics = ({ postId, onClose }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    try {
      const response = await axios.get(`/posts/${postId}/analytics`);
      setAnalytics(response.data.analytics);
    } catch (err) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (loading) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Loading post insights"
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
      >
        <div className="card-base p-8 flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-coral-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">Loading insights…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Post insights error"
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      >
        <div className="card-base p-6 max-w-md w-full text-center">
          <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>
          <button
            onClick={onClose}
            className="w-full bg-coral-600 hover:bg-coral-700 text-white py-2.5 rounded-xl text-xs font-semibold min-h-[44px]"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const { overview, engagement, topLikers, topCommenters, viewsByDay, recentViewers } = analytics;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Post Insights"
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
    >
      <div className="card-base max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-[#FFFFFF] dark:bg-[#1E1E1E] border-b border-[#E8E4DF] dark:border-[#2E2E2E] p-4 flex items-center justify-between z-10">
          <h2 className="text-2xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">
            Post Insights
          </h2>
          <button
            onClick={onClose}
            aria-label="Close insights"
            className="p-2 hover:bg-[#F5F3F0] dark:hover:bg-[#262626] rounded-full min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5 text-[#5C5752] dark:text-[#A8A29E]" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Overview Cards */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-3">
              Overview
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <StatCard icon={<Eye className="w-5 h-5 text-calm-600 dark:text-calm-400" />} label="Views" value={overview.views} />
              <StatCard icon={<Heart className="w-5 h-5 text-heart" />} label="Likes" value={overview.likes} />
              <StatCard icon={<MessageCircle className="w-5 h-5 text-coral-600 dark:text-coral-400" />} label="Comments" value={overview.comments} />
              <StatCard icon={<Repeat className="w-5 h-5 text-calm-600 dark:text-calm-400" />} label="Reposts" value={overview.reposts} />
              <StatCard icon={<Bookmark className="w-5 h-5 text-coral-600 dark:text-coral-400" />} label="Saves" value={overview.saves} />
            </div>
          </div>

          {/* Engagement Rate */}
          <div className="bg-coral-50 dark:bg-coral-950/30 border border-coral-200 dark:border-coral-800/40 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mb-1">Engagement Rate</p>
                <p className="text-3xl font-bold text-coral-700 dark:text-coral-300">
                  {overview.engagementRate}%
                </p>
              </div>
              <TrendingUp className="w-10 h-10 text-coral-600 dark:text-coral-400" />
            </div>
            <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-2">
              {engagement.totalEngagements} total interactions from {overview.views} views
            </p>
          </div>

          {/* Engagement Breakdown */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-3">
              Engagement Breakdown
            </h3>
            <div className="space-y-3">
              <ProgressBar label="Like Rate" percentage={parseFloat(engagement.likesPercentage)} barClass="bg-heart" />
              <ProgressBar label="Comment Rate" percentage={parseFloat(engagement.commentsPercentage)} barClass="bg-coral-600" />
              <ProgressBar label="Save Rate" percentage={parseFloat(engagement.savesPercentage)} barClass="bg-calm-600" />
            </div>
          </div>

          {/* Views Last 7 Days */}
          {Object.keys(viewsByDay).length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-3">
                Views (Last 7 Days)
              </h3>
              <div className="card-raised p-4 space-y-2">
                {Object.entries(viewsByDay).map(([day, count]) => (
                  <div key={day} className="flex items-center justify-between text-xs">
                    <span className="text-[#5C5752] dark:text-[#A8A29E]">
                      {new Date(day).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-3 flex-1 ml-4">
                      <div className="flex-1 bg-[#E8E4DF] dark:bg-[#333333] rounded-full h-2">
                        <div
                          className="bg-coral-600 h-2 rounded-full"
                          style={{ width: `${Math.min((count / overview.views) * 100, 100)}%` }}
                        />
                      </div>
                      <span className="font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] w-14 text-right">
                        {count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Likers */}
          {topLikers.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-3">
                People Who Liked
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {topLikers.map((liker) => (
                  <div key={liker.id} className="flex flex-col items-center p-3 card-raised">
                    <div className="w-10 h-10 bg-coral-600 rounded-full flex items-center justify-center text-white font-semibold mb-1.5 text-sm">
                      {liker.username?.[0]?.toUpperCase()}
                    </div>
                    <p className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] truncate w-full text-center">
                      {liker.username}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Commenters */}
          {topCommenters.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-3">
                Top Commenters
              </h3>
              <div className="card-raised divide-y divide-[#E8E4DF] dark:divide-[#383838]">
                {topCommenters.map((commenter, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-coral-600 dark:text-coral-400">#{idx + 1}</span>
                      <span className="font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">{commenter.username}</span>
                    </div>
                    <span className="text-[#5C5752] dark:text-[#A8A29E]">{commenter.count} comments</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Viewers */}
          {recentViewers.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-3">
                Recent Viewers
              </h3>
              <div className="card-raised divide-y divide-[#E8E4DF] dark:divide-[#383838]">
                {recentViewers.map((viewer, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">{viewer.username}</span>
                    <span className="text-[#5C5752] dark:text-[#A8A29E]">
                      {new Date(viewer.viewedAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value }) => (
  <div className="card-raised p-4 text-center">
    <div className="flex justify-center mb-1.5">{icon}</div>
    <p className="text-xl font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">{value}</p>
    <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">{label}</p>
  </div>
);

const ProgressBar = ({ label, percentage, barClass }) => (
  <div>
    <div className="flex justify-between text-xs mb-1">
      <span className="font-medium text-[#1A1A1A] dark:text-[#F0EDEA]">{label}</span>
      <span className="text-[#5C5752] dark:text-[#A8A29E]">{percentage}%</span>
    </div>
    <div className="w-full bg-[#E8E4DF] dark:bg-[#2E2E2E] rounded-full h-2">
      <div
        className={`${barClass} h-2 rounded-full transition-all`}
        style={{ width: `${Math.min(percentage, 100)}%` }}
      />
    </div>
  </div>
);

export default PostAnalytics;
