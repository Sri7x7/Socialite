import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { PlusSquare } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';

// Import enhanced axios
import axios from './utils/axios';

// Import theme
import { ThemeProvider } from './utils/theme';

// Import components
import Navigation from './components/Navigation';
import HomePage from './components/HomePage';
import ProfilePage from './components/ProfilePage';
import MessagesPage from './components/MessagesPage';
import NotificationsPage from './components/NotificationsPage';
import SettingsPage from './components/SettingsPage';
import SearchPage from './components/SearchPage';
import CreatePage from './components/CreatePage';
import ExplorePage from './components/ExplorePage';
import HashtagPage from './components/HashtagPage';
import SavedPostsPage from './components/SavedPostsPage';
import ReelsPage from './components/ReelsPage';
import CreateReelModal from './components/CreateReelModal';
import AdvancedSettingsPage from './components/AdvancedSettingsPage';
import PostDetailPage from './components/PostDetailPage';

// Import common components
import ErrorBoundary from './components/common/ErrorBoundary';

// Auth Context
const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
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
      toast.success('Welcome back! 👋');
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
      toast.success('Account created! Welcome to Socialite ✨');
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
    toast('See you soon! 👋');
  };

  const updateUser = (updatedUser) => {
    setUser(prev => ({ ...prev, ...updatedUser }));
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

// Modern Login Component
const LoginPage = ({ onSwitchToSignup }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, isLoading } = useAuth();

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
          <div className="text-center mb-8">
            <h1 className="text-5xl font-serif italic text-coral-500 mb-2">
              Socialite
            </h1>
            <p className="text-xs text-[#6B6560] dark:text-[#9B9590]">
              Sign in to see moments from your circle
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl focus:outline-none focus:border-coral-500 text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] disabled:opacity-50 transition-colors"
                required
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl focus:outline-none focus:border-coral-500 text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] disabled:opacity-50 transition-colors"
                required
              />
            </div>
            
            {error && (
              <p className="text-red-500 text-xs text-center py-1">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-coral-500 hover:bg-coral-600 text-white font-semibold py-3 rounded-xl text-xs disabled:opacity-50 disabled:cursor-not-allowed mt-2 transition-colors shadow-sm"
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="flex items-center my-6">
            <div className="flex-1 border-t border-[#E8E4DF] dark:border-[#2E2E2E]"></div>
            <span className="px-3 text-[#9B9590] text-[10px] font-bold uppercase tracking-wider">or</span>
            <div className="flex-1 border-t border-[#E8E4DF] dark:border-[#2E2E2E]"></div>
          </div>

          <div className="text-center" title="Password reset coming soon in a future update">
            <button
              type="button"
              disabled
              className="text-xs text-[#9B9590] hover:text-coral-500 cursor-not-allowed transition-colors"
            >
              Forgot password? (Coming soon)
            </button>
          </div>
        </div>

        <div className="card-base p-5 text-center shadow-sm">
          <p className="text-xs text-[#6B6560] dark:text-[#9B9590]">
            Don't have an account?{' '}
            <button
              onClick={onSwitchToSignup}
              className="text-coral-500 font-semibold hover:underline"
            >
              Sign up
            </button>
          </p>
        </div>

        <div className="text-center mt-6">
          <p className="text-[11px] text-[#9B9590]">© 2025 Socialite Platform</p>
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

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError('');
    
    if (!email || !fullName || !username || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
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
          <div className="text-center mb-6">
            <h1 className="text-5xl font-serif italic text-coral-500 mb-2">
              Socialite
            </h1>
            <p className="text-xs text-[#6B6560] dark:text-[#9B9590]">
              Sign up to connect, share moments, and explore stories.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl focus:outline-none focus:border-coral-500 text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] disabled:opacity-50 transition-colors"
              required
            />
            <input
              type="text"
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl focus:outline-none focus:border-coral-500 text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] disabled:opacity-50 transition-colors"
              required
            />
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl focus:outline-none focus:border-coral-500 text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] disabled:opacity-50 transition-colors"
              required
            />
            <input
              type="password"
              placeholder="Password (minimum 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-3 text-xs bg-[#F5F3F0] dark:bg-[#262626] border border-[#E8E4DF] dark:border-[#383838] rounded-xl focus:outline-none focus:border-coral-500 text-[#1A1A1A] dark:text-[#F0EDEA] placeholder-[#9B9590] disabled:opacity-50 transition-colors"
              required
            />
            
            {error && (
              <p className="text-red-500 text-xs text-center py-1">
                {error}
              </p>
            )}

            <p className="text-[11px] text-[#9B9590] text-center py-1">
              By joining, you agree to our Terms and Privacy Guidelines.
            </p>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-coral-500 hover:bg-coral-600 text-white font-semibold py-3 rounded-xl text-xs disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {isLoading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        </div>

        <div className="card-base p-5 text-center shadow-sm">
          <p className="text-xs text-[#6B6560] dark:text-[#9B9590]">
            Already have an account?{' '}
            <button
              onClick={onSwitchToLogin}
              className="text-coral-500 font-semibold hover:underline"
            >
              Log in
            </button>
          </p>
        </div>

        <div className="text-center mt-6">
          <p className="text-[11px] text-[#9B9590]">© 2025 Socialite Platform</p>
        </div>
      </div>
    </div>
  );
};

// Main App with Real Client-Side React Router
const MainApp = () => {
  const [showCreateReel, setShowCreateReel] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[#FAFAF8] dark:bg-[#141414] text-[#1A1A1A] dark:text-[#F0EDEA] pb-16 md:pb-0">
      <Navigation user={user} />
      
      <main>
        <ErrorBoundary>
          <Routes>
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
        </ErrorBoundary>
      </main>

      {/* Floating Create Reel Button when viewing /reels */}
      {location.pathname === '/reels' && (
        <button
          onClick={() => setShowCreateReel(true)}
          className="fixed bottom-20 md:bottom-8 right-8 w-13 h-13 bg-coral-500 hover:bg-coral-600 text-white rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 z-40 p-3"
          title="Create Reel"
        >
          <PlusSquare className="w-6 h-6" />
        </button>
      )}

      {/* Create Reel Modal */}
      {showCreateReel && (
        <CreateReelModal onClose={() => setShowCreateReel(false)} />
      )}
    </div>
  );
};

// Root App Component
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

const FullScreenSpinner = () => (
  <div className="fixed inset-0 bg-[#FAFAF8] dark:bg-[#141414] flex items-center justify-center z-50">
    <div className="w-10 h-10 border-2 border-coral-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

const AuthRouter = ({ authView, setAuthView }) => {
  const { user, isBootstrapping } = useAuth();

  if (isBootstrapping) return <FullScreenSpinner />;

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