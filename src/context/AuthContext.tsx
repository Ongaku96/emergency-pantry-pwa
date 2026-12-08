import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { getSupabase, isSupabaseConfigured } from '../lib/supabase';

export const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isDemoUser: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null; user: User | null }>;
  signOut: () => Promise<void>;
  enterDemoMode: () => void;
  configured: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_USER: User = {
  id: DEMO_USER_ID,
  app_metadata: {},
  user_metadata: { full_name: 'Prepared Citizen (Demo)' },
  aud: 'authenticated',
  created_at: new Date().toISOString(),
  email: 'survivor@sentinelpantry.local',
  phone: '',
  role: 'authenticated',
  updated_at: new Date().toISOString(),
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoUser, setIsDemoUser] = useState(false);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (!configured) {
      // Check if demo user was active
      const wasDemo = localStorage.getItem('sentinel_is_demo_mode') === 'true';
      if (wasDemo || !localStorage.getItem('sentinel_first_run_seen')) {
        setUser(DEMO_USER);
        setIsDemoUser(true);
        localStorage.setItem('sentinel_current_user_id', DEMO_USER.id);
        localStorage.setItem('sentinel_is_demo_mode', 'true');
        localStorage.setItem('sentinel_first_run_seen', 'true');
      }
      setLoading(false);
      return;
    }

    const supabase = getSupabase();

    // Check existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        setUser(session.user);
        setIsDemoUser(false);
        localStorage.setItem('sentinel_current_user_id', session.user.id);
        localStorage.removeItem('sentinel_is_demo_mode');
      } else {
        const wasDemo = localStorage.getItem('sentinel_is_demo_mode') === 'true';
        if (wasDemo || !localStorage.getItem('sentinel_first_run_seen')) {
          setUser(DEMO_USER);
          setIsDemoUser(true);
          localStorage.setItem('sentinel_current_user_id', DEMO_USER.id);
          localStorage.setItem('sentinel_is_demo_mode', 'true');
          localStorage.setItem('sentinel_first_run_seen', 'true');
        }
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        setUser(session.user);
        setIsDemoUser(false);
        localStorage.setItem('sentinel_current_user_id', session.user.id);
        localStorage.removeItem('sentinel_is_demo_mode');
      } else {
        const wasDemo = localStorage.getItem('sentinel_is_demo_mode') === 'true';
        if (wasDemo) {
          setUser(DEMO_USER);
          setIsDemoUser(true);
        } else {
          setUser(null);
          localStorage.removeItem('sentinel_current_user_id');
        }
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [configured]);

  const signIn = async (email: string, password: string) => {
    if (!configured) {
      return { error: new Error('Supabase is not configured yet. Set credentials in Settings.') };
    }
    const supabase = getSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) {
      setIsDemoUser(false);
      localStorage.removeItem('sentinel_is_demo_mode');
    }
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    if (!configured) {
      return {
        error: new Error('Supabase is not configured yet. Set credentials in Settings.'),
        user: null,
      };
    }
    const supabase = getSupabase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (!error && data.user) {
      setIsDemoUser(false);
      localStorage.removeItem('sentinel_is_demo_mode');
    }
    return { error, user: data.user };
  };

  const signOut = async () => {
    if (configured) {
      const supabase = getSupabase();
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    setIsDemoUser(false);
    localStorage.removeItem('sentinel_current_user_id');
    localStorage.removeItem('sentinel_is_demo_mode');
  };

  const enterDemoMode = () => {
    setUser(DEMO_USER);
    setIsDemoUser(true);
    localStorage.setItem('sentinel_current_user_id', DEMO_USER.id);
    localStorage.setItem('sentinel_is_demo_mode', 'true');
  };

  const isAuthenticated = Boolean(configured && session?.user && !isDemoUser);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isDemoUser,
        isAuthenticated,
        signIn,
        signUp,
        signOut,
        enterDemoMode,
        configured,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
