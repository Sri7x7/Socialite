import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, UserPlus, AtSign, Repeat, Bell } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { mediaUrl } from '../utils/media';

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await axios.get('/notifications');
      setNotifications(response.data.notifications || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (notificationId) => {
    try {
      await axios.put(`/notifications/${notificationId}/read`);
      setNotifications(prev => prev.map(n =>
        n._id === notificationId ? { ...n, read: true } : n
      ));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      toast.success('All marked as read');
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'like':
        return <Heart className="w-4 h-4 text-heart fill-heart" />;
      case 'comment':
        return <MessageCircle className="w-4 h-4 text-coral-600 dark:text-coral-400" />;
      case 'follow':
        return <UserPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'mention':
        return <AtSign className="w-4 h-4 text-calm-600 dark:text-calm-400" />;
      case 'repost':
        return <Repeat className="w-4 h-4 text-coral-600 dark:text-coral-400" />;
      default:
        return <Bell className="w-4 h-4 text-[#5C5752] dark:text-[#A8A29E]" />;
    }
  };

  const getNotificationText = (notification) => {
    switch (notification.type) {
      case 'like':
        return 'liked your post';
      case 'comment':
        return 'commented on your post';
      case 'follow':
        return 'started following you';
      case 'mention':
        return 'mentioned you in a post';
      case 'repost':
        return 'reposted your post';
      default:
        return 'interacted with your profile';
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="w-8 h-8 border-2 border-coral-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="card-base overflow-hidden shadow-sm">
        {/* Header */}
        <div className="p-4 md:p-5 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-coral-600 text-white text-[10px] font-bold rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-coral-600 dark:text-coral-400 text-xs font-semibold hover:underline min-h-[36px] px-2"
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* List */}
        {notifications.length === 0 ? (
          <div className="p-12 text-center text-[#5C5752] dark:text-[#A8A29E]">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-35 text-coral-600 dark:text-coral-400" />
            <h2 className="text-lg font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
              Quiet for now
            </h2>
            <p className="text-xs">
              When someone likes, comments, or connects with you, you&apos;ll see it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8E4DF] dark:divide-[#2E2E2E]">
            {notifications.map((notification) => (
              <button
                key={notification._id}
                onClick={() => {
                  if (!notification.read) markAsRead(notification._id);
                  if (notification.post?._id && notification.type !== 'follow') {
                    navigate(`/post/${notification.post._id}`);
                  } else if (notification.sender?.username) {
                    navigate(`/profile/${notification.sender.username}`);
                  }
                }}
                className={`w-full text-left p-4 flex items-center gap-3.5 hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-h-[60px] ${
                  !notification.read ? 'bg-coral-50/60 dark:bg-coral-950/20' : ''
                }`}
              >
                {/* Icon badge */}
                <div className="w-8 h-8 rounded-full bg-[#F5F3F0] dark:bg-[#262626] flex items-center justify-center flex-shrink-0">
                  {getNotificationIcon(notification.type)}
                </div>

                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
                  {notification.sender?.profilePic ? (
                    <img
                      src={mediaUrl(notification.sender.profilePic)}
                      alt={notification.sender.username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{notification.sender?.username?.[0]?.toUpperCase() || 'U'}</span>
                  )}
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0 text-xs">
                  <p className="text-[#1A1A1A] dark:text-[#F0EDEA] leading-relaxed">
                    <span className="font-bold mr-1">
                      {notification.sender?.username}
                    </span>
                    <span className="text-[#5C5752] dark:text-[#A8A29E]">
                      {getNotificationText(notification)}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] mt-0.5">
                    {new Date(notification.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {!notification.read && (
                  <div className="w-2 h-2 rounded-full bg-coral-600 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
