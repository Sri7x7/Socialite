import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, Plus, ArrowLeft, X, MessageSquare, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { mediaUrl } from '../utils/media';

const MessagesPage = () => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation._id);
      markAsRead(selectedConversation._id);
      
      const interval = setInterval(() => {
        if (!document.hidden) {
          fetchMessages(selectedConversation._id);
        }
      }, 15000);
      return () => clearInterval(interval);
    }
  }, [selectedConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const response = await axios.get('/messages/conversations');
      setConversations(response.data.conversations || []);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await axios.get(`/messages/conversations/${conversationId}`);
      setMessages(response.data.messages || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const markAsRead = async (conversationId) => {
    try {
      await axios.post(`/messages/conversations/${conversationId}/read`);
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (!newMessage.trim() || !selectedConversation || sending) return;

    setSending(true);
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
      setNewMessage(textToSend); // Restore if failed
    } finally {
      setSending(false);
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
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <div className="w-8 h-8 border-2 border-coral-500 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="card-base overflow-hidden shadow-sm flex h-[80vh]">
        {/* Left: Conversations list */}
        <div className={`${selectedConversation ? 'hidden md:flex' : 'flex'} w-full md:w-80 flex-col border-r border-[#E8E4DF] dark:border-[#2E2E2E] bg-[#FAFAF8] dark:bg-[#1A1A1A]`}>
          <div className="p-4 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">Messages</h2>
            <button
              onClick={() => setShowNewChat(true)}
              className="p-1.5 rounded-xl bg-coral-50 dark:bg-coral-950/40 text-coral-600 dark:text-coral-400 hover:bg-coral-100 dark:hover:bg-coral-900/50 transition-colors"
              title="New message"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E8E4DF] dark:divide-[#2E2E2E]">
            {conversations.length === 0 ? (
              <div className="p-8 text-center text-[#6B6560] dark:text-[#9B9590]">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-medium">No messages yet</p>
                <button
                  onClick={() => setShowNewChat(true)}
                  className="mt-3 text-xs text-coral-500 hover:underline font-semibold"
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
                    className={`w-full p-3.5 flex items-center gap-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-coral-50 dark:bg-coral-950/30'
                        : 'hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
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
                      <p className="text-[11px] text-[#6B6560] dark:text-[#9B9590] truncate">
                        {conversation.lastMessage || 'Sent a message'}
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
          <div className="flex-1 flex flex-col bg-[#FFFFFF] dark:bg-[#1E1E1E]">
            {/* Header */}
            <div className="p-3.5 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center gap-3">
              <button
                onClick={() => setSelectedConversation(null)}
                className="md:hidden p-1 text-[#6B6560] dark:text-[#9B9590]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="w-8 h-8 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 overflow-hidden">
                {getOtherUser(selectedConversation)?.profilePic ? (
                  <img
                    src={mediaUrl(getOtherUser(selectedConversation).profilePic)}
                    alt="User"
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
                <p className="text-[10px] text-[#6B6560] dark:text-[#9B9590]">
                  {getOtherUser(selectedConversation)?.fullName}
                </p>
              </div>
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
                      className={`max-w-xs md:max-w-md px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                        isOwn
                          ? 'bg-coral-500 text-white rounded-br-xs'
                          : 'bg-[#F5F3F0] dark:bg-[#262626] text-[#1A1A1A] dark:text-[#F0EDEA] rounded-bl-xs'
                      }`}
                    >
                      {msg.mediaUrl && (
                        <div className="mb-1 rounded-lg overflow-hidden">
                          <img src={mediaUrl(msg.mediaUrl)} alt="Attachment" className="max-h-60 object-cover" />
                        </div>
                      )}
                      <p>{msg.text}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Compose bar */}
            <form onSubmit={sendMessage} className="p-3 border-t border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-4 py-2 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] focus:outline-none focus:border-coral-500"
              />
              <button
                type="submit"
                disabled={!newMessage.trim() || sending}
                className="p-2 bg-coral-500 hover:bg-coral-600 disabled:opacity-40 text-white rounded-xl transition-colors flex-shrink-0"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </div>
        ) : (
          <div className="hidden md:flex flex-1 flex-col items-center justify-center p-8 text-center bg-[#FFFFFF] dark:bg-[#1E1E1E]">
            <div className="w-14 h-14 rounded-full bg-coral-50 dark:bg-coral-950/40 text-coral-500 flex items-center justify-center mb-3">
              <MessageSquare className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">Your Direct Messages</h3>
            <p className="text-xs text-[#6B6560] dark:text-[#9B9590] mt-1 max-w-xs">
              Send private notes, reactions, and ideas to friends on Socialite.
            </p>
            <button
              onClick={() => setShowNewChat(true)}
              className="mt-4 px-4 py-2 bg-coral-500 hover:bg-coral-600 text-white rounded-xl text-xs font-semibold transition-colors"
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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card-base w-full max-w-md max-h-96 flex flex-col shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-[#E8E4DF] dark:border-[#2E2E2E] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#1A1A1A] dark:text-[#F0EDEA]">New Conversation</h3>
          <button onClick={onClose} className="p-1 text-[#6B6560] dark:text-[#9B9590] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[#E8E4DF] dark:border-[#2E2E2E]">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user to message..."
              autoFocus
              className="w-full px-3 py-2 pl-8 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl text-xs text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] focus:outline-none focus:border-coral-500"
            />
            <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-[#9B9590]" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E8E4DF] dark:divide-[#2E2E2E]">
          {searching ? (
            <div className="p-6 text-center text-xs text-[#6B6560] dark:text-[#9B9590]">Searching...</div>
          ) : searchResults.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6B6560] dark:text-[#9B9590]">
              {searchQuery ? 'No users found' : 'Type a username to start chatting'}
            </div>
          ) : (
            searchResults.map((user) => (
              <button
                key={user._id}
                onClick={() => onSelectUser(user._id)}
                className="w-full p-3 flex items-center gap-3 hover:bg-[#F5F3F0] dark:hover:bg-[#262626] text-left transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-bold text-xs border border-coral-200 dark:border-coral-800 flex-shrink-0">
                  {user.username[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">{user.username}</p>
                  <p className="text-[10px] text-[#6B6560] dark:text-[#9B9590]">{user.fullName}</p>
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