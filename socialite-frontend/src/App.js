import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import axios from './utils/axios';
import { ThemeProvider } from './utils/theme';
import { usePrefersReducedMotion } from './utils/hooks';

// Components
import Navigation from './components/Navigation';
import HomePage from './components/HomePage';
import ProfilePage from './components/ProfilePage';
import HashtagPage from './components/HashtagPage';
import ReelsPage from './components/ReelsPage';
import MessagesPage from './components/MessagesPage';
import NotificationsPage from './components/NotificationsPage';
import SettingsPage from './components/SettingsPage';
import AdvancedSettingsPage from './components/AdvancedSettingsPage';
import SearchPage from './components/SearchPage';
import CreatePage from './components/CreatePage';
import ExplorePage from './components/ExplorePage';
import SavedPostsPage from './components/SavedPostsPage';
import PostDetailPage from './components/PostDetailPage';
import CreateReelModal from './components/CreateReelModal';
import ErrorBoundary from './components/common/ErrorBoundary';
import BrandLogo from './components/common/BrandLogo';
import SplashScreen from './components/common/SplashScreen';

// Auth Context
const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// Normalise user shape: always use id consistently (matching login/signup/verify)
function normaliseUser(userData) {
  if (!userData) return null;
  const { _id, ...rest } = userData;
  return {
    ...rest,
    id: userData.id || _id,
  };
}

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  // isBootstrapping is true while we are waiting for /auth/verify to finish
  // (only relevant when a token already exists in localStorage).
  const [isBootstrapping, setIsBootstrapping] = useState(
    () => !!localStorage.getItem('token')
  );
  const [token, setToken] = useState(localStorage.getItem('token'));

  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const response = await axios.post('/auth/login', {
        email,
        password
      });

      const { token: userToken, user: userData } = response.data;
      localStorage.setItem('token', userToken);
      setToken(userToken);
      setUser(normaliseUser(userData));
      setIsLoading(false);
      toast.success('Welcome back!');
      return { success: true };
    } catch (error) {
      setIsLoading(false);
      const message = error.message || 'Login failed';
      toast.error(message);
      return {
        success: false,
        message
      };
    }
  };

  const signup = async (email, fullName, username, password) => {
    setIsLoading(true);
    try {
      const response = await axios.post('/auth/signup', {
        email,
        fullName,
        username,
        password
      });

      const { token: userToken, user: userData } = response.data;
      localStorage.setItem('token', userToken);
      setToken(userToken);
      setUser(normaliseUser(userData));
      setIsLoading(false);
      toast.success('Account created! Welcome to Socialite');
      return { success: true };
    } catch (error) {
      setIsLoading(false);
      const message = error.message || 'Signup failed';
      toast.error(message);
      return {
        success: false,
        message
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    toast('See you soon!');
  };

  const updateUser = (updatedUser) => {
    setUser(prev => normaliseUser({ ...prev, ...updatedUser }));
  };

  useEffect(() => {
    const verifyToken = async () => {
      if (token) {
        try {
          const response = await axios.get('/auth/verify');
          setUser(normaliseUser(response.data.user));
        } catch (error) {
          console.error('Token verification failed:', error);
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        } finally {
          setIsBootstrapping(false);
        }
      } else {
        setIsBootstrapping(false);
      }
    };

    verifyToken();
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, updateUser, isLoading, isBootstrapping }}>
      {children}
    </AuthContext.Provider>
  );
};

// Validation input helper
const getValidationBorder = (value, isValid) => {
  if (!value) return 'border-[#E8E4DF] dark:border-[#383838] focus:border-coral-500';
  return isValid
    ? 'border-emerald-600/70 dark:border-emerald-500/70 focus:border-emerald-600'
    : 'border-red-500/80 dark:border-red-400/80 focus:border-red-500';
};

// Modern Login Component
const LoginPage = ({ onSwitchToSignup }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, isLoading } = useAuth();

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isPasswordValid = password.length >= 6;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    const result = await login(email, password);
    if (!result.success) {
      setError(result.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] dark:bg-[#141414] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="card-base p-8 md:p-10 mb-4 shadow-xl">
          <div className="text-center mb-8 flex flex-col items-center">
            <BrandLogo layout="stacked" variant="auto" size="lg" showTagline className="mb-3" />
            <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
              Sign in to see moments from your circle
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="sr-only">Email address</label>
              <input
                id="login-email"
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className={`w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl focus:outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] disabled:opacity-50 transition-colors min-h-[44px] ${getValidationBorder(email, isEmailValid)}`}
                required
              />
            </div>
            <div>
              <label htmlFor="login-password" className="sr-only">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className={`w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl focus:outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] disabled:opacity-50 transition-colors min-h-[44px] ${getValidationBorder(password, isPasswordValid)}`}
                required
              />
            </div>

            {error && (
              <p role="alert" className="text-red-600 dark:text-red-400 text-xs text-center py-1 font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-coral-600 hover:bg-coral-700 text-white font-semibold py-3 rounded-xl text-xs disabled:opacity-50 disabled:cursor-not-allowed mt-2 transition-colors shadow-sm min-h-[44px]"
            >
              {isLoading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E] text-center mt-5">
            Update your password anytime from Settings once signed in.
          </p>
        </div>

        <div className="card-base p-5 text-center shadow-sm">
          <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
            Don&apos;t have an account?{' '}
            <button
              onClick={onSwitchToSignup}
              className="text-coral-600 dark:text-coral-400 font-semibold hover:underline"
            >
              Sign up
            </button>
          </p>
        </div>

        <div className="text-center mt-6">
          <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">© 2026 Socialite</p>
        </div>
      </div>
    </div>
  );
};

// Modern Signup Component
const SignupPage = ({ onSwitchToLogin }) => {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { signup, isLoading } = useAuth();

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isFullNameValid = fullName.trim().length >= 2;
  const isUsernameValid = /^[a-zA-Z0-9_]{3,30}$/.test(username);
  const isPasswordValid = password.length >= 6;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError('');

    if (!email || !fullName || !username || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (!isUsernameValid) {
      setError('Username must be 3–30 letters, numbers, or underscores');
      return;
    }

    if (!isPasswordValid) {
      setError('Password must be at least 6 characters');
      return;
    }

    const result = await signup(email, fullName, username, password);
    if (!result.success) {
      setError(result.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] dark:bg-[#141414] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="card-base p-8 md:p-10 mb-4 shadow-xl">
          <div className="text-center mb-6 flex flex-col items-center">
            <BrandLogo layout="stacked" variant="auto" size="lg" showTagline className="mb-3" />
            <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
              Join to connect, share moments, and explore stories.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <div>
              <label htmlFor="signup-email" className="sr-only">Email address</label>
              <input
                id="signup-email"
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className={`w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl focus:outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] disabled:opacity-50 transition-colors min-h-[44px] ${getValidationBorder(email, isEmailValid)}`}
                required
              />
            </div>
            <div>
              <label htmlFor="signup-fullname" className="sr-only">Full Name</label>
              <input
                id="signup-fullname"
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={isLoading}
                className={`w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl focus:outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] disabled:opacity-50 transition-colors min-h-[44px] ${getValidationBorder(fullName, isFullNameValid)}`}
                required
              />
            </div>
            <div>
              <label htmlFor="signup-username" className="sr-only">Username</label>
              <input
                id="signup-username"
                type="text"
                placeholder="Username (letters, numbers, _)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                className={`w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl focus:outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] disabled:opacity-50 transition-colors min-h-[44px] ${getValidationBorder(username, isUsernameValid)}`}
                required
              />
            </div>
            <div>
              <label htmlFor="signup-password" className="sr-only">Password</label>
              <input
                id="signup-password"
                type="password"
                placeholder="Password (minimum 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className={`w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border rounded-xl focus:outline-none text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#76706A] disabled:opacity-50 transition-colors min-h-[44px] ${getValidationBorder(password, isPasswordValid)}`}
                required
              />
            </div>

            {error && (
              <p role="alert" className="text-red-600 dark:text-red-400 text-xs text-center py-1 font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-coral-600 hover:bg-coral-700 text-white font-semibold py-3 rounded-xl text-xs disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm min-h-[44px]"
            >
              {isLoading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>
        </div>

        <div className="card-base p-5 text-center shadow-sm">
          <p className="text-xs text-[#5C5752] dark:text-[#A8A29E]">
            Already have an account?{' '}
            <button
              onClick={onSwitchToLogin}
              className="text-coral-600 dark:text-coral-400 font-semibold hover:underline"
            >
              Log in
            </button>
          </p>
        </div>

        <div className="text-center mt-6">
          <p className="text-[11px] text-[#5C5752] dark:text-[#A8A29E]">© 2026 Socialite</p>
        </div>
      </div>
    </div>
  );
};

// Main App with Real Client-Side React Router & Consistent Left Rail / Bottom Bar Layout
const MainApp = () => {
  const [showCreateReel, setShowCreateReel] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  const isReels = location.pathname === '/reels';
  const isCreate = location.pathname === '/create';

  return (
    <div className="min-h-screen bg-[#FAFAF8] dark:bg-[#141414] text-[#1A1A1A] dark:text-[#F0EDEA] md:flex">
      <Navigation user={user} />

      <div className="flex-1 min-w-0 pb-20 md:pb-6">
        <main className="min-h-screen">
          <ErrorBoundary>
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16, ease: 'easeOut' }}
              >
                <Routes location={location}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/profile/:username" element={<ProfilePage />} />
                  <Route path="/hashtag/:tag" element={<HashtagPage />} />
                  <Route path="/reels" element={<ReelsPage />} />
                  <Route path="/messages" element={<MessagesPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/settings/advanced" element={<AdvancedSettingsPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/create" element={<CreatePage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/saved" element={<SavedPostsPage />} />
                  <Route path="/post/:postId" element={<PostDetailPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </ErrorBoundary>
        </main>
      </div>

      {/* Floating Create Action Button on mobile (outside /create) & Create Reel FAB on /reels */}
      {isReels ? (
        <button
          onClick={() => setShowCreateReel(true)}
          aria-label="Create Reel"
          className="fixed bottom-20 md:bottom-8 right-6 w-12 h-12 bg-coral-600 hover:bg-coral-700 text-white rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 z-40"
          title="Create Reel"
        >
          <Plus className="w-6 h-6" />
        </button>
      ) : !isCreate && (
        <button
          onClick={() => navigate('/create')}
          aria-label="Create Post"
          className="md:hidden fixed bottom-20 right-4 w-12 h-12 bg-coral-600 hover:bg-coral-700 text-white rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 z-40"
          title="Create Post"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Create Reel Modal */}
      {showCreateReel && (
        <CreateReelModal onClose={() => setShowCreateReel(false)} />
      )}
    </div>
  );
};

// Root App Component with Launch Splash
const App = () => {
  const [authView, setAuthView] = useState('login');

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AuthRouter authView={authView} setAuthView={setAuthView} />
            <Toaster
              position="top-center"
              toastOptions={{
                duration: 3000,
                style: {
                  background: '#1E1E1E',
                  color: '#F0EDEA',
                  borderRadius: '12px',
                  border: '1px solid #2E2E2E',
                  fontSize: '13px'
                },
              }}
            />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

const AuthRouter = ({ authView, setAuthView }) => {
  const { user, isBootstrapping } = useAuth();
  const reducedMotion = usePrefersReducedMotion();
  const [splashDone, setSplashDone] = useState(() => {
    if (process.env.NODE_ENV === 'test') return true;
    return false;
  });

  useEffect(() => {
    if (splashDone) return;
    const duration = reducedMotion ? 200 : 1000;
    const timer = setTimeout(() => setSplashDone(true), duration);
    return () => clearTimeout(timer);
  }, [splashDone, reducedMotion]);

  if (isBootstrapping || !splashDone) {
    return (
      <SplashScreen
        statusText={isBootstrapping ? 'Restoring your session…' : 'Warming up Socialite…'}
      />
    );
  }

  if (user) {
    return <MainApp />;
  }

  return authView === 'login' ? (
    <LoginPage onSwitchToSignup={() => setAuthView('signup')} />
  ) : (
    <SignupPage onSwitchToLogin={() => setAuthView('login')} />
  );
};

export default App;
