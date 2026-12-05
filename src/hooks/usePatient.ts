import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  PatientUser,
  signInPatient,
  signUpPatient,
  signOutPatient,
  getCurrentPatient,
  resendPatientConfirmation,
  signInPatientWithGoogle,
  ensurePatientProfile,
  mapAuthUser,
} from '../services/patientAuthService';
import { logPatientActivity } from '../services/patientActivityService';

export interface UsePatientReturn {
  user: PatientUser | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, firstName: string, lastName: string) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  pendingConfirmationEmail: string | null;
  resendConfirmation: () => Promise<boolean>;
  clearPendingConfirmation: () => void;
}

export function usePatient(): UsePatientReturn {
  const [user, setUser] = useState<PatientUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const { user: current, error: authError } = await getCurrentPatient();
        if (mounted) {
          if (authError) {
            setError(authError);
          } else {
            setUser(current);
          }
          setLoading(false);
        }
      } catch {
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
      }
    }

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
        setUser(null);
        setError(null);
      } else if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
        const authUser = session.user;
        setUser(mapAuthUser(authUser));
        setError(null);
        if (event === 'SIGNED_IN' && authUser.app_metadata?.provider === 'google') {
          (async () => {
            await ensurePatientProfile(authUser);
          })();
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);

    const { user: loggedIn, error: loginError, needsConfirmation } = await signInPatient(email, password);

    if (loginError) {
      setError(loginError);
      if (needsConfirmation) setPendingConfirmationEmail(email);
      setLoading(false);
      return false;
    }

    setUser(loggedIn);
    setPendingConfirmationEmail(null);
    setLoading(false);
    if (loggedIn) {
      logPatientActivity('login', 'Signed in to patient portal');
    }
    return true;
  }, []);

  const register = useCallback(async (
    email: string,
    password: string,
    firstName: string,
    lastName: string
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);

    const { user: registered, error: regError, needsConfirmation } = await signUpPatient(email, password, firstName, lastName);

    if (regError) {
      setError(regError);
      setLoading(false);
      return false;
    }

    if (needsConfirmation) {
      setPendingConfirmationEmail(email);
      setLoading(false);
      return false;
    }

    setUser(registered);
    setLoading(false);
    if (registered) {
      logPatientActivity('login', 'Created account and signed in');
    }
    return true;
  }, []);

  const loginWithGoogle = useCallback(async (): Promise<boolean> => {
    setError(null);
    const { error: oauthError } = await signInPatientWithGoogle();
    if (oauthError) {
      setError(oauthError);
      return false;
    }
    return true;
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    setError(null);

    await logPatientActivity('logout', 'Signed out of patient portal');
    const { error: logoutError } = await signOutPatient();
    if (logoutError) {
      setError(logoutError);
    }
    setUser(null);
    setLoading(false);
  }, []);

  const resendConfirmation = useCallback(async (): Promise<boolean> => {
    if (!pendingConfirmationEmail) return false;
    setError(null);
    const { error: resendError } = await resendPatientConfirmation(pendingConfirmationEmail);
    if (resendError) {
      setError(resendError);
      return false;
    }
    return true;
  }, [pendingConfirmationEmail]);

  const clearPendingConfirmation = useCallback(() => {
    setPendingConfirmationEmail(null);
    setError(null);
  }, []);

  return {
    user,
    loading,
    error,
    login,
    register,
    loginWithGoogle,
    logout,
    pendingConfirmationEmail,
    resendConfirmation,
    clearPendingConfirmation,
  };
}
