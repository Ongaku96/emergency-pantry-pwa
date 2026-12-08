import React, { useState } from 'react';
import { X, Lock, Mail, UserPlus, LogIn, Leaf, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onOpenSettings }) => {
  const { signIn, signUp, enterDemoMode, configured } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!configured) {
      setError(
        'Supabase credentials are not configured yet. Set your URL and Anon Key in Settings or use Offline Demo Mode.'
      );
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { error: signUpError, user } = await signUp(email, password);
        if (signUpError) {
          setError(signUpError.message);
        } else if (user) {
          setMessage('Account created! Please check your email inbox to confirm.');
          setTimeout(() => {
            onClose();
          }, 2000);
        }
      } else {
        const { error: signInError } = await signIn(email, password);
        if (signInError) {
          setError(signInError.message);
        } else {
          onClose();
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoClick = () => {
    enterDemoMode();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1E]/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFDF8] border border-[#DDD4C0] rounded-3xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#EDE6D6]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#4E8C44] flex items-center justify-center text-white">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1F2D1E] m-0">
                {isSignUp ? 'Create Account' : 'Sign In'}
              </h2>
              <p className="text-xs text-[#566353] m-0">Cloud sync via Supabase</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-[#566353] hover:text-[#1F2D1E] hover:bg-[#EDE6D6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex bg-[#EDE6D6] p-1 rounded-xl mt-4">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(false);
              setError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              !isSignUp ? 'bg-[#FFFDF8] text-[#1F2D1E]' : 'text-[#566353] hover:text-[#1F2D1E]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignUp(true);
              setError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              isSignUp ? 'bg-[#FFFDF8] text-[#1F2D1E]' : 'text-[#566353] hover:text-[#1F2D1E]'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mt-3 p-2.5 rounded-xl bg-[#F9E4E2] border border-[#E6BEBC] text-[#A83835] text-xs">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-3 p-2.5 rounded-xl bg-[#E3F0DD] border border-[#B8D8AE] text-[#2F5E28] text-xs">
            {message}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#566353] mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#7B8576] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3.5 py-2.5 bg-[#F6F2E9] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] placeholder-[#7B8576] focus:outline-none focus:border-[#4E8C44]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566353] mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#7B8576] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3.5 py-2.5 bg-[#F6F2E9] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] placeholder-[#7B8576] focus:outline-none focus:border-[#4E8C44]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#4E8C44] hover:bg-[#407737] text-white font-semibold text-sm transition-colors disabled:opacity-50 mt-1"
          >
            {loading ? (
              'Authenticating...'
            ) : isSignUp ? (
              <>
                <UserPlus className="w-4 h-4" /> Create Account
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" /> Sign In
              </>
            )}
          </button>
        </form>

        {/* Demo Mode */}
        <div className="mt-4 pt-4 border-t border-[#EDE6D6] text-center">
          <button
            type="button"
            onClick={handleDemoClick}
            className="w-full py-2.5 px-3 rounded-xl bg-[#EDE6D6] hover:bg-[#E3DAC6] text-[#1F2D1E] font-semibold text-xs transition-colors flex items-center justify-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4E8C44]" />
            Continue in Offline / Demo Mode
          </button>

          {!configured && (
            <p className="text-[11px] text-[#7B8576] mt-2.5 m-0">
              Want to connect Supabase?{' '}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="text-[#4E8C44] font-semibold hover:underline"
              >
                Configure in Settings
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
