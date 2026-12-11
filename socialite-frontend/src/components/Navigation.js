import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, Search, PlusSquare, Heart, User, MessageCircle, 
  Settings, Compass, Bookmark, Video, Menu, X, Moon, Sun
} from 'lucide-react';
import { useTheme } from '../utils/theme';
import { mediaUrl } from '../utils/media';

const Navigation = ({ user }) => {
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showNotificationDot, setShowNotificationDot] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { id: 'home', path: '/', icon: Home, label: 'Home', showInMobile: true },
    { id: 'search', path: '/search', icon: Search, label: 'Search', showInMobile: true },
    { id: 'explore', path: '/explore', icon: Compass, label: 'Explore', showInMobile: true },
    { id: 'reels', path: '/reels', icon: Video, label: 'Reels', showInMobile: true },
    { id: 'messages', path: '/messages', icon: MessageCircle, label: 'Messages', showInMobile: true },
    { id: 'notifications', path: '/notifications', icon: Heart, label: 'Notifications', badge: showNotificationDot ? 1 : 0, showInMobile: false },
    { id: 'create', path: '/create', icon: PlusSquare, label: 'Create', showInMobile: false },
    { id: 'saved', path: '/saved', icon: Bookmark, label: 'Saved', showInMobile: false },
    { id: 'profile', path: user ? `/profile/${user.username}` : '/profile', icon: User, label: 'Profile', showInMobile: true },
  ];

  const handleNavigate = (path) => {
    navigate(path);
    setShowMobileMenu(false);
    if (path === '/notifications') setShowNotificationDot(false);
  };

  const isCurrentActive = (item) => {
    if (item.path === '/') return location.pathname === '/';
    return location.pathname.startsWith(item.path);
  };

  return (
    <>
      {/* Desktop Header */}
      <header className="bg-[#FFFFFF]/90 dark:bg-[#1E1E1E]/90 backdrop-blur-md border-b border-[#E8E4DF] dark:border-[#2E2E2E] sticky top-0 z-50 transition-colors">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo */}
          <button 
            onClick={() => handleNavigate('/')}
            className="text-3xl font-serif italic text-coral-500 hover:text-coral-600 transition-colors flex items-center gap-1.5 focus:outline-none"
          >
            <span>Socialite</span>
          </button>

          {/* Desktop Search Bar */}
          <div className="hidden md:block flex-1 max-w-xs mx-8">
            <div className="relative">
              <input
                type="text"
                placeholder="Search people, tags..."
                onClick={() => handleNavigate('/search')}
                readOnly
                className="w-full px-4 py-2 pl-9 bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-full text-sm placeholder-[#9B9590] text-[#1A1A1A] dark:text-[#F0EDEA] cursor-pointer hover:border-coral-400 dark:hover:border-coral-500 transition-colors"
              />
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#9B9590]" />
            </div>
          </div>

          {/* Desktop Navigation Icons */}
          <nav className="hidden md:flex items-center gap-5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isCurrentActive(item);
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.path)}
                  className="relative group p-1.5 rounded-lg hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors"
                  title={item.label}
                >
                  <div className={`relative ${isActive ? 'text-coral-500' : 'text-[#6B6560] dark:text-[#9B9590]'} group-hover:text-coral-500 transition-colors`}>
                    <Icon 
                      className="w-5 h-5" 
                      fill={isActive ? 'currentColor' : 'none'}
                      strokeWidth={isActive ? 0 : 2}
                    />
                    {item.badge > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-coral-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-coral-500 rounded-full"
                    />
                  )}
                </button>
              );
            })}
            
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg text-[#6B6560] dark:text-[#9B9590] hover:text-coral-500 hover:bg-[#F5F3F0] dark:hover:bg-[#262626] transition-colors"
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>

            {/* Profile Avatar */}
            <button
              onClick={() => handleNavigate(user ? `/profile/${user.username}` : '/profile')}
              className="p-0.5 rounded-full ring-2 ring-transparent hover:ring-coral-500 transition-all ml-1"
              title="Your Profile"
            >
              <div className="w-7 h-7 rounded-full bg-coral-100 dark:bg-coral-900/40 text-coral-600 dark:text-coral-400 flex items-center justify-center text-xs font-semibold overflow-hidden border border-coral-200 dark:border-coral-800">
                {user?.profilePic ? (
                  <img src={mediaUrl(user.profilePic)} alt={user.username} className="w-full h-full object-cover" />
                ) : (
                  <span>{user?.username?.[0]?.toUpperCase() || 'U'}</span>
                )}
              </div>
            </button>
          </nav>

          {/* Mobile Actions */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg text-[#6B6560] dark:text-[#9B9590] hover:text-coral-500"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="p-1.5 rounded-lg text-[#6B6560] dark:text-[#9B9590] hover:text-coral-500"
            >
              {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {showMobileMenu && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden bg-[#FFFFFF] dark:bg-[#1E1E1E] border-b border-[#E8E4DF] dark:border-[#2E2E2E] px-4 py-3 space-y-1 shadow-lg sticky top-[57px] z-40"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isCurrentActive(item);
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.path)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive 
                      ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-600 dark:text-coral-400' 
                      : 'text-[#6B6560] dark:text-[#9B9590] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              onClick={() => handleNavigate('/settings')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#6B6560] dark:text-[#9B9590] hover:bg-[#F5F3F0] dark:hover:bg-[#262626]"
            >
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#FFFFFF]/95 dark:bg-[#1E1E1E]/95 backdrop-blur-md border-t border-[#E8E4DF] dark:border-[#2E2E2E] z-50 px-3 py-2 flex items-center justify-around">
        {navItems.filter(item => item.showInMobile).map((item) => {
          const Icon = item.icon;
          const isActive = isCurrentActive(item);
          
          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.path)}
              className="relative p-2 flex flex-col items-center gap-0.5"
            >
              <div className={isActive ? 'text-coral-500' : 'text-[#6B6560] dark:text-[#9B9590]'}>
                <Icon 
                  className="w-6 h-6" 
                  fill={isActive ? 'currentColor' : 'none'}
                  strokeWidth={isActive ? 0 : 2}
                />
              </div>
              {isActive && (
                <motion.div
                  layoutId="mobileActiveDot"
                  className="w-1 h-1 bg-coral-500 rounded-full"
                />
              )}
            </button>
          );
        })}
        <button
          onClick={() => handleNavigate('/create')}
          className="p-2 flex flex-col items-center text-coral-500"
        >
          <PlusSquare className="w-6 h-6" />
        </button>
      </div>
    </>
  );
};

export default Navigation;