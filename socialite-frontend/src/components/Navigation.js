import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Search,
  PlusSquare,
  Heart,
  User,
  MessageCircle,
  Settings,
  Compass,
  Bookmark,
  Video,
  Menu,
  X,
  Moon,
  Sun,
} from 'lucide-react';
import axios from '../utils/axios';
import { useTheme } from '../utils/theme';
import { mediaUrl } from '../utils/media';
import { usePrefersReducedMotion } from '../utils/hooks';
import BrandLogo from './common/BrandLogo';

/**
 * Navigation Shell:
 * - Mobile: 5 primary thumb-reachable bottom tabs (Home, Search, Reels, Messages, Profile)
 *   + compact top header with BrandLogo, Notifications (live badge dot), Theme Toggle, and "More" drawer
 *   for secondary destinations (Explore, Saved, Create, Settings).
 * - Desktop (md+): Sticky left-side navigation rail keeping the exact same visual hierarchy.
 */
const Navigation = ({ user }) => {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = usePrefersReducedMotion();

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await axios.get('/notifications');
      const list = res.data.notifications || [];
      setUnreadNotifications(list.filter((n) => !n.read).length);
    } catch {
      // Ignore background count fetch errors
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount, location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowMoreMenu(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const primaryTabs = [
    { id: 'home', path: '/', icon: Home, label: 'Home' },
    { id: 'search', path: '/search', icon: Search, label: 'Search' },
    { id: 'reels', path: '/reels', icon: Video, label: 'Reels' },
    { id: 'messages', path: '/messages', icon: MessageCircle, label: 'Messages' },
    {
      id: 'profile',
      path: user ? `/profile/${user.username}` : '/profile',
      icon: User,
      label: 'Profile',
    },
  ];

  const secondaryItems = [
    { id: 'explore', path: '/explore', icon: Compass, label: 'Explore' },
    {
      id: 'notifications',
      path: '/notifications',
      icon: Heart,
      label: 'Notifications',
      badge: unreadNotifications,
    },
    { id: 'saved', path: '/saved', icon: Bookmark, label: 'Saved' },
    { id: 'create', path: '/create', icon: PlusSquare, label: 'Create Post' },
    { id: 'settings', path: '/settings', icon: Settings, label: 'Settings' },
  ];

  const handleNavigate = (path) => {
    navigate(path);
    setShowMoreMenu(false);
    if (path === '/notifications') {
      setUnreadNotifications(0);
    }
  };

  const isCurrentActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Desktop Left-Side Navigation Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex flex-col justify-between w-20 lg:w-64 flex-shrink-0 bg-[#FFFFFF] dark:bg-[#1E1E1E] border-r border-[#E8E4DF] dark:border-[#2E2E2E] sticky top-0 h-screen px-3 lg:px-4 py-5 z-40"
      >
        <div className="space-y-6">
          {/* Logo */}
          <button
            onClick={() => handleNavigate('/')}
            aria-label="Socialite Home"
            className="w-full flex items-center justify-center lg:justify-start px-2 py-1.5 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-h-[44px]"
          >
            <span className="lg:hidden">
              <BrandLogo layout="icon" variant="auto" size="md" />
            </span>
            <span className="hidden lg:inline-flex">
              <BrandLogo layout="horizontal" variant="auto" size="md" />
            </span>
          </button>

          {/* Primary + Secondary Links */}
          <nav className="space-y-1">
            {[...primaryTabs.slice(0, 4), ...secondaryItems.slice(0, 3), primaryTabs[4]].map((item) => {
              const Icon = item.icon;
              const isActive = isCurrentActive(item.path);
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`w-full flex items-center justify-center lg:justify-start gap-3.5 px-3 py-2.5 rounded-xl text-sm transition-colors min-h-[44px] ${
                    isActive
                      ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-700 dark:text-coral-300 font-semibold'
                      : 'text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] hover:text-[#1A1A1A] dark:hover:text-[#F0EDEA]'
                  }`}
                  title={item.label}
                >
                  <div className="relative flex-shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 2} />
                    {item.badge > 0 && (
                      <span
                        aria-label={`${item.badge} unread notifications`}
                        className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 bg-coral-600 text-white text-[10px] rounded-full flex items-center justify-center font-bold"
                      >
                        {item.badge > 9 ? '9+' : item.badge}
                      </span>
                    )}
                  </div>
                  <span className="hidden lg:inline truncate">{item.label}</span>
                </button>
              );
            })}

            {/* Primary Create CTA */}
            <button
              onClick={() => handleNavigate('/create')}
              aria-current={isCurrentActive('/create') ? 'page' : undefined}
              aria-label="Create Post"
              className="w-full mt-3 flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold bg-coral-600 hover:bg-coral-700 text-white shadow-sm transition-colors min-h-[44px]"
              title="Create Post"
            >
              <PlusSquare className="w-5 h-5 flex-shrink-0" />
              <span className="hidden lg:inline">Create</span>
            </button>
          </nav>
        </div>

        {/* Bottom Rail: Settings, Theme Toggle, Profile Card */}
        <div className="space-y-1.5 pt-4 border-t border-[#E8E4DF] dark:border-[#2E2E2E]">
          <button
            onClick={() => handleNavigate('/settings')}
            aria-current={isCurrentActive('/settings') ? 'page' : undefined}
            aria-label="Settings"
            className={`w-full flex items-center justify-center lg:justify-start gap-3.5 px-3 py-2.5 rounded-xl text-sm transition-colors min-h-[44px] ${
              isCurrentActive('/settings')
                ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-700 dark:text-coral-300 font-semibold'
                : 'text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
            }`}
            title="Settings"
          >
            <Settings className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">Settings</span>
          </button>

          <button
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="w-full flex items-center justify-center lg:justify-start gap-3.5 px-3 py-2.5 rounded-xl text-sm text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-h-[44px]"
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
          >
            {theme === 'light' ? (
              <Moon className="w-5 h-5 flex-shrink-0" />
            ) : (
              <Sun className="w-5 h-5 flex-shrink-0" />
            )}
            <span className="hidden lg:inline">{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>

          {user && (
            <button
              onClick={() => handleNavigate(`/profile/${user.username}`)}
              aria-label={`Signed in as ${user.username}`}
              className="w-full flex items-center justify-center lg:justify-start gap-3 px-2.5 py-2 rounded-xl hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors min-h-[44px]"
            >
              <div className="w-8 h-8 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-700 dark:text-coral-300 flex items-center justify-center text-xs font-bold overflow-hidden border border-coral-200 dark:border-coral-800 flex-shrink-0">
                {user.profilePic ? (
                  <img src={mediaUrl(user.profilePic)} alt={user.username} className="w-full h-full object-cover" />
                ) : (
                  <span>{user.username?.[0]?.toUpperCase() || 'U'}</span>
                )}
              </div>
              <div className="hidden lg:block text-left min-w-0">
                <p className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] truncate">
                  {user.fullName || user.username}
                </p>
                <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] truncate">
                  @{user.username}
                </p>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden bg-[#FFFFFF]/95 dark:bg-[#1E1E1E]/95 backdrop-blur-md border-b border-[#E8E4DF] dark:border-[#2E2E2E] sticky top-0 z-40">
        <div className="px-4 py-2.5 flex items-center justify-between">
          <button
            onClick={() => handleNavigate('/')}
            aria-label="Socialite Home"
            className="flex items-center min-h-[44px]"
          >
            <BrandLogo layout="horizontal" variant="auto" size="sm" />
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => handleNavigate('/notifications')}
              aria-label="Notifications"
              className="relative p-2.5 rounded-xl text-[#5C5752] dark:text-[#A8A29E] hover:text-coral-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Heart className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-coral-600 rounded-full ring-2 ring-white dark:ring-[#1E1E1E]" />
              )}
            </button>

            <button
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="p-2.5 rounded-xl text-[#5C5752] dark:text-[#A8A29E] hover:text-coral-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>

            <button
              onClick={() => setShowMoreMenu((prev) => !prev)}
              aria-label={showMoreMenu ? 'Close More menu' : 'Open More menu'}
              aria-expanded={showMoreMenu}
              className="p-2.5 rounded-xl text-[#5C5752] dark:text-[#A8A29E] hover:text-coral-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {showMoreMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile "More" Secondary Menu Drawer */}
        <AnimatePresence>
          {showMoreMenu && (
            <motion.nav
              aria-label="More destinations"
              initial={reducedMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: reducedMotion ? 0 : 0.16, ease: 'easeOut' }}
              className="bg-[#FFFFFF] dark:bg-[#1E1E1E] border-t border-[#E8E4DF] dark:border-[#2E2E2E] px-4 py-3 space-y-1 shadow-lg"
            >
              {secondaryItems.map((item) => {
                const Icon = item.icon;
                const isActive = isCurrentActive(item.path);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.path)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium min-h-[44px] transition-colors ${
                      isActive
                        ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-700 dark:text-coral-300'
                        : 'text-[#5C5752] dark:text-[#A8A29E] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge > 0 && (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-coral-600 text-white rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Bottom Tab Bar (Strictly 5 primary thumb-reachable tabs) */}
      <nav
        aria-label="Bottom tab bar"
        className="md:hidden fixed bottom-0 left-0 right-0 bg-[#FFFFFF]/95 dark:bg-[#1E1E1E]/95 backdrop-blur-md border-t border-[#E8E4DF] dark:border-[#2E2E2E] z-40 px-2 py-1 flex items-center justify-around"
      >
        {primaryTabs.map((item) => {
          const Icon = item.icon;
          const isActive = isCurrentActive(item.path);

          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.path)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              className="relative flex flex-col items-center justify-center min-w-[52px] min-h-[48px] px-2 py-1 rounded-xl transition-colors"
            >
              <div className={isActive ? 'text-coral-600 dark:text-coral-400' : 'text-[#5C5752] dark:text-[#A8A29E]'}>
                <Icon className="w-6 h-6" strokeWidth={isActive ? 2.4 : 1.9} />
              </div>
              <span
                className={`text-[10px] mt-0.5 font-medium ${
                  isActive ? 'text-coral-600 dark:text-coral-400' : 'text-[#5C5752] dark:text-[#A8A29E]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

export default Navigation;
