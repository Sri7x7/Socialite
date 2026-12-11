import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, TrendingUp, Hash, CornerDownLeft, Clock } from 'lucide-react';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { useDebounce } from '../utils/hooks';
import { mediaUrl } from '../utils/media';

const SearchPage = () => {
  const { user: currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ users: [], tags: [] });
  const [trending, setTrending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const debouncedQuery = useDebounce(query, 250);

  // Load recent searches & trending tags on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('socialite_recent_searches');
      if (saved) setRecent(JSON.parse(saved));
    } catch (e) {}

    const loadTrending = async () => {
      try {
        const res = await axios.get('/hashtags/trending');
        setTrending(res.data.hashtags || []);
      } catch (err) {
        console.error('Failed to load trending tags:', err);
      }
    };
    loadTrending();
  }, []);

  // Search when debounced query changes
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults({ users: [], tags: [] });
      return;
    }

    const executeSearch = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`/messages/users/search?query=${encodeURIComponent(debouncedQuery.trim())}`);
        const users = (res.data.users || []).filter(u => u._id !== currentUser?.id);
        setResults({ users, tags: [] });
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setLoading(false);
      }
    };

    executeSearch();
  }, [debouncedQuery, currentUser]);

  const handleSelectUser = (username) => {
    if (!username) return;
    try {
      const updated = [username, ...recent.filter(r => r !== username)].slice(0, 5);
      setRecent(updated);
      localStorage.setItem('socialite_recent_searches', JSON.stringify(updated));
    } catch (e) {}
    navigate(`/profile/${username}`);
  };

  const handleSelectTag = (tag) => {
    navigate(`/hashtag/${tag}`);
  };

  const clearRecent = () => {
    setRecent([]);
    localStorage.removeItem('socialite_recent_searches');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Search Input Bar */}
      <div className="relative mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search people by name or username..."
          autoFocus
          className="w-full px-5 py-3.5 pl-12 bg-[#FFFFFF] dark:bg-[#1E1E1E] border border-[#E8E4DF] dark:border-[#2E2E2E] rounded-2xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] focus:outline-none focus:border-coral-500 shadow-sm transition-all"
        />
        <Search className="absolute left-4 top-3.5 w-5 h-5 text-[#9B9590]" />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-4 top-3.5 p-1 text-[#9B9590] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Results Column */}
        <div className="md:col-span-2 space-y-4">
          {loading && (
            <div className="card-base p-8 text-center">
              <div className="w-6 h-6 border-2 border-coral-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-[#6B6560] dark:text-[#9B9590] mt-3">Searching...</p>
            </div>
          )}

          {!loading && query && results.users.length === 0 && (
            <div className="card-base p-10 text-center">
              <Search className="w-8 h-8 text-[#9B9590] mx-auto mb-2 opacity-50" />
              <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F0EDEA]">No matches found</p>
              <p className="text-xs text-[#6B6560] dark:text-[#9B9590] mt-1">Try another name or username</p>
            </div>
          )}

          {!loading && results.users.length > 0 && (
            <div className="card-base p-3 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590] px-3 py-2">
                People
              </p>
              {results.users.map((user) => (
                <div
                  key={user._id}
                  onClick={() => handleSelectUser(user.username)}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center font-bold text-sm border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
                      {user.profilePic ? (
                        <img src={mediaUrl(user.profilePic)} alt={user.username} className="w-full h-full object-cover" />
                      ) : (
                        <span>{user.username?.[0]?.toUpperCase()}</span>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">
                        {user.username}
                      </p>
                      <p className="text-[11px] text-[#6B6560] dark:text-[#9B9590]">{user.fullName}</p>
                    </div>
                  </div>
                  <CornerDownLeft className="w-4 h-4 text-[#9B9590] opacity-50" />
                </div>
              ))}
            </div>
          )}

          {/* Recent Searches (when not searching) */}
          {!query && recent.length > 0 && (
            <div className="card-base p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B6560] dark:text-[#9B9590]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Recent Searches</span>
                </div>
                <button
                  onClick={clearRecent}
                  className="text-[11px] text-coral-500 hover:text-coral-600 font-semibold"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((username, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectUser(username)}
                    className="px-3 py-1.5 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-coral-50 hover:text-coral-600 dark:hover:bg-coral-950/30 rounded-xl text-xs font-medium text-[#1A1A1A] dark:text-[#F0EDEA] transition-colors"
                  >
                    @{username}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Trending Tags Sidebar */}
        <div className="space-y-4">
          <div className="card-base p-4">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-coral-500" />
              <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A] dark:text-[#F0EDEA]">
                Trending Topics
              </p>
            </div>

            {trending.length === 0 ? (
              <p className="text-xs text-[#6B6560] dark:text-[#9B9590]">No trending tags at the moment</p>
            ) : (
              <div className="space-y-2">
                {trending.slice(0, 8).map((hashtag) => (
                  <button
                    key={hashtag._id}
                    onClick={() => handleSelectTag(hashtag.tag)}
                    className="w-full text-left p-2 rounded-lg hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-coral-500" />
                      <span className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] group-hover:text-coral-500 transition-colors">
                        {hashtag.tag}
                      </span>
                    </div>
                    <span className="text-[10px] text-[#6B6560] dark:text-[#9B9590]">
                      {hashtag.postsCount || 0} posts
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchPage;