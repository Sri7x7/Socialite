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
      setNotifications(notifications.map(n => 
        n._id === notificationId ? { ...n, read: true } : n
      ));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.put('/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, read: true })));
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
        return <MessageCircle className="w-4 h-4 text-coral-500 fill-coral-500/20" />;
      case 'follow':
        return <UserPlus className="w-4 h-4 text-emerald-500" />;
      case 'mention':
        return <AtSign className="w-4 h-4 text-indigo-500" />;
      case 'repost':
        return <Repeat className="w-4 h-4 text-coral-500" />;
      default:
        return <Bell className="w-4 h-4 text-[#9B9590]" />;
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
        <div className="w-8 h-8 border-2 border-coral-500 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="card-base overflow-hidden shadow-sm">
        {/* Header */}
        <div className="p-4 md:p-5 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">Notifications</h1>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-coral-500 text-white text-[10px] font-bold rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-coral-500 text-xs font-semibold hover:underline"
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* List */}
        {notifications.length === 0 ? (
          <div className="p-12 text-center text-[#6B6560] dark:text-[#9B9590]">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-30 text-coral-500" />
            <h3 className="text-sm font-bold text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">Quiet for now</h3>
            <p className="text-xs">
              When someone likes, comments, or connects with you, you'll see it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8E4DF] dark:divide-[#2E2E2E]">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                onClick={() => {
                  if (!notification.read) markAsRead(notification._id);
                  if (notification.sender?.username) {
                    navigate(`/profile/${notification.sender.username}`);
                  }
                }}
                className={`p-4 flex items-center gap-3.5 hover:bg-[#F5F3F0] dark:hover:bg-[#262626] cursor-pointer transition-colors ${
                  !notification.read ? 'bg-coral-50/50 dark:bg-coral-950/20' : ''
                }`}
              >
                {/* Icon badge */}
                <div className="w-8 h-8 rounded-full bg-[#F5F3F0] dark:bg-[#262626] flex items-center justify-center flex-shrink-0">
                  {getNotificationIcon(notification.type)}
                </div>

                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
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
                    <span className="font-bold hover:underline">
                      {notification.sender?.username}
                    </span>{' '}
                    <span>{getNotificationText(notification)}</span>
                  </p>
                </div>

                {/* Unread indicator */}
                {!notification.read && (
                  <div className="w-2 h-2 rounded-full bg-coral-500 flex-shrink-0" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;