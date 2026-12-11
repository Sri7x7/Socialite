import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, TrendingUp, Hash, CornerDownLeft, Clock, Users } from 'lucide-react';
import axios from '../utils/axios';
import { useAuth } from '../App';
import { useDebounce } from '../utils/hooks';
import { mediaUrl } from '../utils/media';

const SearchPage = () => {
  const { user: currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'people' | 'tags'
  const [results, setResults] = useState({ users: [], tags: [] });
  const [trending, setTrending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const debouncedQuery = useDebounce(query, 250);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('socialite_recent_searches');
      if (saved) setRecent(JSON.parse(saved));
    } catch {}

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

  useEffect(() => {
    const cleanQuery = debouncedQuery.trim().replace(/^#/, '');
    if (!cleanQuery) {
      setResults({ users: [], tags: [] });
      return;
    }

    const executeSearch = async () => {
      setLoading(true);
      try {
        const [usersRes, tagsRes] = await Promise.allSettled([
          axios.get(`/messages/users/search?query=${encodeURIComponent(cleanQuery)}`),
          axios.get(`/hashtags/search/${encodeURIComponent(cleanQuery)}`),
        ]);

        const users =
          usersRes.status === 'fulfilled'
            ? (usersRes.value.data.users || []).filter((u) => u._id !== currentUser?.id)
            : [];
        const tags =
          tagsRes.status === 'fulfilled' ? tagsRes.value.data.hashtags || [] : [];

        setResults({ users, tags });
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
      const updated = [username, ...recent.filter((r) => r !== username)].slice(0, 5);
      setRecent(updated);
      localStorage.setItem('socialite_recent_searches', JSON.stringify(updated));
    } catch {}
    navigate(`/profile/${username}`);
  };

  const handleSelectTag = (tag) => {
    navigate(`/hashtag/${tag}`);
  };

  const clearRecent = () => {
    setRecent([]);
    localStorage.removeItem('socialite_recent_searches');
  };

  const showUsers = filter === 'all' || filter === 'people';
  const showTags = filter === 'all' || filter === 'tags';
  const visibleUsers = showUsers ? results.users : [];
  const visibleTags = showTags ? results.tags : [];
  const hasResults = visibleUsers.length > 0 || visibleTags.length > 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-1">
          Discover
        </h1>
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
          Find friends, creators, and conversations across Socialite
        </p>
      </div>

      {/* Prominent Search Input Bar */}
      <div className="relative mb-4">
        <label htmlFor="socialite-search-input" className="sr-only">
          Search for people or tags
        </label>
        <input
          id="socialite-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for people or tags…"
          autoFocus
          className="w-full px-5 py-3.5 pl-12 pr-11 bg-[#FFFFFF] dark:bg-[#1E1E1E] border border-[#E8E4DF] dark:border-[#2E2E2E] rounded-2xl text-sm text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] focus:outline-none focus:border-coral-500 shadow-sm transition-all min-h-[48px]"
        />
        <Search className="absolute left-4 top-3.5 w-5 h-5 text-[#5C5752] dark:text-[#A8A29E]" />
        {query && (
          <button
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2 top-1.5 p-2 text-[#5C5752] dark:text-[#A8A29E] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA] min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 mb-6" role="tablist" aria-label="Search filters">
        {[
          { id: 'all', label: 'All' },
          { id: 'people', label: 'People', icon: Users },
          { id: 'tags', label: 'Tags', icon: Hash },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors min-h-[40px] ${
                active
                  ? 'bg-coral-600 text-white shadow-sm'
                  : 'bg-[#FFFFFF] dark:bg-[#1E1E1E] border border-[#E8E4DF] dark:border-[#2E2E2E] text-[#5C5752] dark:text-[#A8A29E] hover:border-coral-400'
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Results Column */}
        <div className="md:col-span-2 space-y-4">
          {loading && (
            <div className="card-base p-8 text-center">
              <div className="w-6 h-6 border-2 border-coral-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-3">Searching…</p>
            </div>
          )}

          {!loading && query.trim() && !hasResults && (
            <div className="card-base p-10 text-center">
              <Search className="w-8 h-8 text-[#5C5752] dark:text-[#A8A29E] mx-auto mb-2 opacity-60" />
              <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F0EDEA]">No matches found</p>
              <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mt-1">
                Try another username, name, or hashtag
              </p>
            </div>
          )}

          {!loading && visibleUsers.length > 0 && (
            <div className="card-base p-3 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] px-3 py-2">
                People
              </p>
              {visibleUsers.map((user) => (
                <button
                  key={user._id}
                  onClick={() => handleSelectUser(user.username)}
                  className="w-full text-left flex items-center justify-between p-3 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-h-[48px]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center font-bold text-sm border border-coral-200 dark:border-coral-800 overflow-hidden flex-shrink-0">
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
                      <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">{user.fullName}</p>
                    </div>
                  </div>
                  <CornerDownLeft className="w-4 h-4 text-[#5C5752] dark:text-[#A8A29E] opacity-60" />
                </button>
              ))}
            </div>
          )}

          {!loading && visibleTags.length > 0 && (
            <div className="card-base p-3 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E] px-3 py-2">
                Hashtags
              </p>
              {visibleTags.map((hashtag) => (
                <button
                  key={hashtag._id || hashtag.tag}
                  onClick={() => handleSelectTag(hashtag.tag)}
                  className="w-full text-left flex items-center justify-between p-3 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-h-[48px]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-calm-100 dark:bg-calm-800/60 text-calm-700 dark:text-calm-200 flex items-center justify-center flex-shrink-0">
                      <Hash className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F0EDEA]">
                        #{hashtag.tag}
                      </p>
                      <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">
                        {hashtag.postsCount || 0} {hashtag.postsCount === 1 ? 'post' : 'posts'}
                      </p>
                    </div>
                  </div>
                  <CornerDownLeft className="w-4 h-4 text-[#5C5752] dark:text-[#A8A29E] opacity-60" />
                </button>
              ))}
            </div>
          )}

          {/* Recent Searches (when not searching) */}
          {!query && recent.length > 0 && (
            <div className="card-base p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5C5752] dark:text-[#A8A29E]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Recent Searches</span>
                </div>
                <button
                  onClick={clearRecent}
                  className="text-xs text-coral-600 dark:text-coral-400 hover:underline font-semibold"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((username, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectUser(username)}
                    className="px-3.5 py-2 bg-[#F5F3F0] dark:bg-[#262626] hover:bg-coral-50 hover:text-coral-700 dark:hover:bg-coral-950/30 rounded-xl text-xs font-medium text-[#1A1A1A] dark:text-[#F0EDEA] transition-colors min-h-[36px]"
                  >
                    @{username}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Trending Tags Sidebar */}
        <aside className="space-y-4">
          <div className="card-base p-4">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-coral-600 dark:text-coral-400" />
              <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A] dark:text-[#F0EDEA]">
                Trending Topics
              </p>
            </div>

            {trending.length === 0 ? (
              <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">No trending tags yet</p>
            ) : (
              <div className="space-y-1.5">
                {trending.slice(0, 8).map((hashtag) => (
                  <button
                    key={hashtag._id}
                    onClick={() => handleSelectTag(hashtag.tag)}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors flex items-center justify-between group min-h-[44px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-coral-600 dark:text-coral-400" />
                      <span className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] group-hover:text-coral-600 dark:group-hover:text-coral-400 transition-colors">
                        {hashtag.tag}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">
                      {hashtag.postsCount || 0} posts
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default SearchPage;
