import React, { useState, useEffect } from 'react';
import { X, Eye, Heart, MessageCircle, Repeat, Bookmark, TrendingUp } from 'lucide-react';
import axios from '../utils/axios';

const PostAnalytics = ({ postId, onClose }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalytics();
  }, [postId]);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`/posts/${postId}/analytics`);
      setAnalytics(response.data.analytics);
      setLoading(false);
    } catch (error) {
      setError(error.message || 'Failed to load analytics');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-8">
          <p className="text-gray-600 dark:text-gray-400">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-8 max-w-md">
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={onClose}
            className="w-full bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const { overview, engagement, topLikers, topCommenters, viewsByDay, recentViewers } = analytics;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between z-10">
          <h2 className="text-xl font-bold dark:text-white">Post Insights</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
          >
            <X className="w-6 h-6 dark:text-white" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Overview Cards */}
          <div>
            <h3 className="text-lg font-semibold mb-4 dark:text-white">Overview</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <StatCard
                icon={<Eye className="w-6 h-6 text-blue-500" />}
                label="Views"
                value={overview.views}
              />
              <StatCard
                icon={<Heart className="w-6 h-6 text-red-500" />}
                label="Likes"
                value={overview.likes}
              />
              <StatCard
                icon={<MessageCircle className="w-6 h-6 text-green-500" />}
                label="Comments"
                value={overview.comments}
              />
              <StatCard
                icon={<Repeat className="w-6 h-6 text-purple-500" />}
                label="Reposts"
                value={overview.reposts}
              />
              <StatCard
                icon={<Bookmark className="w-6 h-6 text-yellow-500" />}
                label="Saves"
                value={overview.saves}
              />
            </div>
          </div>

          {/* Engagement Rate */}
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900 dark:to-pink-900 border border-purple-200 dark:border-purple-700 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              <div>
                <p className="text-sm text-purple-600 dark:text-purple-400 font-medium">Engagement Rate</p>
                <p className="text-3xl font-bold text-purple-700 dark:text-purple-300">{overview.engagementRate}%</p>
              </div>
            </div>
            <p className="text-sm text-purple-600 dark:text-purple-400 mt-2">
              {engagement.totalEngagements} total engagements from {overview.views} views
            </p>
          </div>

          {/* Engagement Breakdown */}
          <div>
            <h3 className="text-lg font-semibold mb-4 dark:text-white">Engagement Breakdown</h3>
            <div className="space-y-3">
              <EngagementBar
                label="Likes"
                percentage={engagement.likesPercentage}
                color="bg-red-500"
              />
              <EngagementBar
                label="Comments"
                percentage={engagement.commentsPercentage}
                color="bg-green-500"
              />
              <EngagementBar
                label="Saves"
                percentage={engagement.savesPercentage}
                color="bg-yellow-500"
              />
            </div>
          </div>

          {/* Views Over Time */}
          {Object.keys(viewsByDay).length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4 dark:text-white">Views Over Time (Last 7 Days)</h3>
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                <div className="flex items-end justify-between gap-2 h-32">
                  {Object.entries(viewsByDay).map(([day, count]) => {
                    const maxViews = Math.max(...Object.values(viewsByDay));
                    const height = (count / maxViews) * 100;
                    return (
                      <div key={day} className="flex-1 flex flex-col items-center">
                        <div className="text-xs font-semibold mb-1 dark:text-white">{count}</div>
                        <div 
                          className="w-full bg-blue-500 rounded-t"
                          style={{ height: `${height}%` }}
                        />
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {new Date(day).getDate()}/{new Date(day).getMonth() + 1}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Top Likers */}
          {topLikers.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4 dark:text-white">Top Likers</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {topLikers.map((user) => (
                  <div key={user.id} className="flex flex-col items-center p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <div className="w-12 h-12 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 rounded-full p-0.5 mb-2">
                      <div className="w-full h-full bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-sm font-bold dark:text-white">
                        {user.username[0].toUpperCase()}
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-center truncate w-full dark:text-white">
                      {user.username}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Commenters */}
          {topCommenters.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4 dark:text-white">Top Commenters</h3>
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-2">
                {topCommenters.map((commenter, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-tr from-green-400 to-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {commenter.username[0].toUpperCase()}
                      </div>
                      <span className="font-medium dark:text-white">{commenter.username}</span>
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {commenter.count} {commenter.count === 1 ? 'comment' : 'comments'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Viewers */}
          {recentViewers.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4 dark:text-white">Recent Viewers</h3>
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-2">
                {recentViewers.slice(0, 5).map((viewer, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <span className="font-medium dark:text-white">{viewer.username}</span>
                    <span className="text-gray-500 dark:text-gray-400">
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
  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4 flex flex-col items-center">
    {icon}
    <p className="text-2xl font-bold mt-2 dark:text-white">{value}</p>
    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{label}</p>
  </div>
);

const EngagementBar = ({ label, percentage, color }) => (
  <div>
    <div className="flex items-center justify-between mb-1">
      <span className="text-sm font-medium dark:text-white">{label}</span>
      <span className="text-sm text-gray-600 dark:text-gray-400">{percentage}%</span>
    </div>
    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
      <div 
        className={`${color} h-2 rounded-full transition-all duration-500`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  </div>
);

export default PostAnalytics;