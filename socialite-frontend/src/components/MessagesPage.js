import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  Send,
  Plus,
  ArrowLeft,
  X,
  MessageSquare,
  Loader2,
  Smile,
  Image as ImageIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { mediaUrl } from '../utils/media';

const EMOJI_GROUPS = [
  { label: 'Reactions', items: ['❤️', '🔥', '👏', '🙌', '✨', '🎉', '💯', '🤩'] },
  { label: 'Faces', items: ['😊', '😂', '🥰', '😎', '🤔', '🥹', '😍', '🙏'] },
  { label: 'Moments', items: ['📸', '🎬', '☕', '🌿', '🌙', '☀️', '💬', '👋'] },
];

const MessagesPage = () => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const mediaInputRef = useRef(null);
  const { user } = useAuth();

  const fetchConversations = useCallback(async () => {
    try {
      const response = await axios.get('/messages/conversations');
      setConversations(response.data.conversations || []);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMessages = useCallback(async (conversationId) => {
    try {
      const response = await axios.get(`/messages/conversations/${conversationId}`);
      setMessages(response.data.messages || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  }, []);

  const markAsRead = useCallback(async (conversationId) => {
    try {
      await axios.post(`/messages/conversations/${conversationId}/read`);
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (selectedConversation) {
      const convId = selectedConversation._id;
      fetchMessages(convId);
      markAsRead(convId);

      const interval = setInterval(() => {
        if (!document.hidden) {
          fetchMessages(convId);
        }
      }, 15000);
      return () => clearInterval(interval);
    }
  }, [selectedConversation, fetchMessages, markAsRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (!newMessage.trim() || !selectedConversation || sending) return;

    setSending(true);
    setShowEmojiPicker(false);
    const textToSend = newMessage.trim();
    setNewMessage('');

    try {
      const response = await axios.post(
        `/messages/conversations/${selectedConversation._id}/messages`,
        { text: textToSend }
      );

      setMessages(prev => [...prev, response.data.message]);
      fetchConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error(error.message || 'Failed to send message');
      setNewMessage(textToSend);
    } finally {
      setSending(false);
    }
  };

  const handleImageAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedConversation) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const uploadRes = await axios.post('/upload/post-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const attachedUrl = uploadRes.data.imageUrl || uploadRes.data.url;
      const msgRes = await axios.post(
        `/messages/conversations/${selectedConversation._id}/messages`,
        { text: newMessage.trim(), mediaUrl: attachedUrl, mediaType: 'image' }
      );
      setNewMessage('');
      setMessages(prev => [...prev, msgRes.data.message]);
      fetchConversations();
    } catch (err) {
      toast.error(err.message || 'Failed to send photo');
    } finally {
      setUploadingMedia(false);
      if (mediaInputRef.current) mediaInputRef.current.value = '';
    }
  };

  const getOtherUser = (conversation) => {
    const currentId = user?.id;
    return conversation.participants?.find(p => (p._id || p.id) !== currentId) || conversation.participants?.[0];
  };

  const createConversation = async (otherUserId) => {
    try {
      const response = await axios.post('/messages/conversations', { userId: otherUserId });
      setSelectedConversation(response.data.conversation);
      fetchConversations();
    } catch (error) {
      console.error('Error creating conversation:', error);
      toast.error('Failed to open chat');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="w-8 h-8 border-2 border-coral-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="card-base overflow-hidden shadow-sm flex h-[80vh]">
        {/* Left: Conversations list */}
        <div className={`${selectedConversation ? 'hidden md:flex' : 'flex'} w-full md:w-80 flex-col border-r border-[#E8E4DF] dark:border-[#2E2E2E] bg-[#FAFAF8] dark:bg-[#1A1A1A]`}>
          <div className="p-4 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between">
            <h1 className="text-2xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">Messages</h1>
            <button
              onClick={() => setShowNewChat(true)}
              aria-label="Start new message"
              className="p-2 rounded-xl bg-coral-50 dark:bg-coral-950/40 text-coral-600 dark:text-coral-400 hover:bg-coral-100 dark:hover:bg-coral-900/50 transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
              title="New message"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E8E4DF] dark:divide-[#2E2E2E]">
            {conversations.length === 0 ? (
              <div className="p-8 text-center text-[#5C5752] dark:text-[#A8A29E]">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-medium">No messages yet</p>
                <button
                  onClick={() => setShowNewChat(true)}
                  className="mt-3 text-xs text-coral-600 dark:text-coral-400 hover:underline font-semibold min-h-[36px]"
                >
                  Start a conversation
                </button>
              </div>
            ) : (
              conversations.map((conversation) => {
                const otherUser = getOtherUser(conversation);
                const isSelected = selectedConversation?._id === conversation._id;

                return (
                  <button
                    key={conversation._id}
                    onClick={() => setSelectedConversation(conversation)}
                    className={`w-full p-3.5 flex items-center gap-3 text-left transition-colors min-h-[60px] ${
                      isSelected
                        ? 'bg-coral-50 dark:bg-coral-950/30'
                        : 'hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
                      {otherUser?.profilePic ? (
                        <img src={mediaUrl(otherUser.profilePic)} alt={otherUser.username} className="w-full h-full object-cover" />
                      ) : (
                        <span>{otherUser?.username?.[0]?.toUpperCase() || 'U'}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA] truncate">
                        {otherUser?.username}
                      </p>
                      <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] truncate">
                        {conversation.lastMessage || 'Start chatting'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Chat Area */}
        {selectedConversation ? (
          <div className="flex-1 flex flex-col bg-[#FFFFFF] dark:bg-[#1E1E1E] relative">
            {/* Header */}
            <div className="p-3.5 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedConversation(null)}
                  aria-label="Back to conversations"
                  className="md:hidden p-2 text-[#5C5752] dark:text-[#A8A29E] min-w-[40px] min-h-[40px] flex items-center justify-center"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-9 h-9 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden">
                  {getOtherUser(selectedConversation)?.profilePic ? (
                    <img
                      src={mediaUrl(getOtherUser(selectedConversation).profilePic)}
                      alt={getOtherUser(selectedConversation).username || 'User'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{getOtherUser(selectedConversation)?.username?.[0]?.toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <p className="font-bold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">
                    {getOtherUser(selectedConversation)?.username}
                  </p>
                  <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">
                    {getOtherUser(selectedConversation)?.fullName}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-calm-100 dark:bg-calm-800/60 text-calm-700 dark:text-calm-200 text-[10px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Direct Chat
              </span>
            </div>

            {/* Messages body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => {
                const currentId = user?.id;
                const isOwn = (msg.sender?._id || msg.sender) === currentId;

                return (
                  <div
                    key={msg._id}
                    className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-xs md:max-w-md px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        isOwn
                          ? 'bg-coral-600 text-white rounded-br-sm'
                          : 'bg-[#F5F3F0] dark:bg-[#262626] text-[#1A1A1A] dark:text-[#F0EDEA] rounded-bl-sm'
                      }`}
                    >
                      {msg.mediaUrl && (
                        <div className="mb-1.5 rounded-lg overflow-hidden">
                          <img src={mediaUrl(msg.mediaUrl)} alt="Chat attachment" className="max-h-60 object-cover" />
                        </div>
                      )}
                      {msg.text && <p>{msg.text}</p>}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Emoji Picker Popover */}
            {showEmojiPicker && (
              <div
                role="dialog"
                aria-label="Emoji picker"
                className="mx-3 mb-2 p-3 card-base shadow-xl space-y-2 z-20"
              >
                {EMOJI_GROUPS.map((group) => (
                  <div key={group.label}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] mb-1">
                      {group.label}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {group.items.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setNewMessage(prev => prev + emoji)}
                          className="w-8 h-8 rounded-lg hover:bg-[#F5F3F0] dark:hover:bg-[#262626] flex items-center justify-center text-base"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Compose bar */}
            <form onSubmit={sendMessage} className="p-3 border-t border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(prev => !prev)}
                aria-label="Toggle emoji picker"
                className="p-2 rounded-xl text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <Smile className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => mediaInputRef.current?.click()}
                disabled={uploadingMedia}
                aria-label="Attach photo"
                className="p-2 rounded-xl text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] min-w-[40px] min-h-[40px] flex items-center justify-center disabled:opacity-50"
              >
                {uploadingMedia ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
              </button>
              <input
                ref={mediaInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageAttachment}
                className="hidden"
              />

              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message…"
                aria-label="Message text"
                className="flex-1 px-4 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 min-h-[42px]"
              />
              <button
                type="submit"
                disabled={!newMessage.trim() || sending}
                aria-label="Send message"
                className="p-2.5 bg-coral-600 hover:bg-coral-700 disabled:opacity-40 text-white rounded-xl transition-colors flex-shrink-0 min-w-[42px] min-h-[42px] flex items-center justify-center"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </div>
        ) : (
          <div className="hidden md:flex flex-1 flex-col items-center justify-center p-8 text-center bg-[#FFFFFF] dark:bg-[#1E1E1E]">
            <div className="w-14 h-14 rounded-full bg-coral-50 dark:bg-coral-950/40 text-coral-600 dark:text-coral-400 flex items-center justify-center mb-3">
              <MessageSquare className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">
              Your Direct Messages
            </h2>
            <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1 max-w-xs">
              Send private notes, photos, and reactions to friends on Socialite.
            </p>
            <button
              onClick={() => setShowNewChat(true)}
              className="mt-4 px-5 py-2.5 bg-coral-600 hover:bg-coral-700 text-white rounded-xl text-xs font-semibold transition-colors min-h-[44px]"
            >
              New Message
            </button>
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <NewChatModal
          onClose={() => setShowNewChat(false)}
          onSelectUser={(userId) => {
            createConversation(userId);
            setShowNewChat(false);
          }}
        />
      )}
    </div>
  );
};

const NewChatModal = ({ onClose, onSelectUser }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await axios.get(`/messages/users/search?query=${encodeURIComponent(searchQuery.trim())}`);
        setSearchResults(response.data.users || []);
      } catch (err) {
        console.error('User search failed:', err);
      } finally {
        setSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New Conversation"
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
    >
      <div className="card-base w-full max-w-md max-h-96 flex flex-col shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between">
          <h3 className="text-lg font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA]">New Conversation</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#5C5752] dark:text-[#A8A29E] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA] min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[#E8E4DF] dark:border-[#2E2E2E]">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user to message…"
              autoFocus
              className="w-full px-3 py-2 pl-8 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 min-h-[40px]"
            />
            <Search className="absolute left-2.5 top-3 w-3.5 h-3.5 text-[#5C5752] dark:text-[#A8A29E]" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E8E4DF] dark:divide-[#2E2E2E]">
          {searching ? (
            <div className="p-6 text-center text-xs text-[#5C5752] dark:text-[#A8A29E]">Searching…</div>
          ) : searchResults.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#5C5752] dark:text-[#A8A29E]">
              {searchQuery ? 'No users found' : 'Type a username to start chatting'}
            </div>
          ) : (
            searchResults.map((user) => (
              <button
                key={user._id}
                onClick={() => onSelectUser(user._id)}
                className="w-full p-3 flex items-center gap-3 hover:bg-[#F5F3F0] dark:hover:bg-[#262626] text-left transition-colors min-h-[52px]"
              >
                <div className="w-8 h-8 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 flex-shrink-0 overflow-hidden">
                  {user.profilePic ? (
                    <img src={mediaUrl(user.profilePic)} alt={user.username} className="w-full h-full object-cover" />
                  ) : (
                    user.username?.[0]?.toUpperCase()
                  )}
                </div>
                <div>
                  <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">{user.username}</p>
                  <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">{user.fullName}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;
