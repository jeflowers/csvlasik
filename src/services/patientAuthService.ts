import { supabase } from '../lib/supabase';
import { logPatientActivity } from './patientActivityService';

export interface PatientUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  createdAt: string;
}

export interface PatientAuthResponse {
  user: PatientUser | null;
  error: string | null;
  needsConfirmation?: boolean;
}

function confirmationRedirectUrl(): string {
  return `${window.location.origin}/portal`;
}

function metadataNames(meta: Record<string, unknown> | undefined): { first: string; last: string } {
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  let first = str(meta?.first_name) || str(meta?.given_name);
  let last = str(meta?.last_name) || str(meta?.family_name);
  if (!first && !last) {
    const parts = (str(meta?.full_name) || str(meta?.name)).split(/\s+/).filter(Boolean);
    first = parts[0] || '';
    last = parts.slice(1).join(' ');
  }
  return { first, last };
}

export async function ensurePatientProfile(authUser: { id: string; email?: string; user_metadata?: Record<string, unknown> }) {
  const { data: existing } = await supabase
    .from('patient_profiles')
    .select('id')
    .eq('id', authUser.id)
    .maybeSingle();

  if (existing) return;

  const names = metadataNames(authUser.user_metadata);
  const { error: profileError } = await supabase
    .from('patient_profiles')
    .insert({
      id: authUser.id,
      email: authUser.email || '',
      first_name: names.first,
      last_name: names.last,
    });

  if (profileError && !profileError.message.includes('duplicate')) {
    console.error('[patientAuthService] Failed to create patient profile:', profileError);
    return;
  }

  await logPatientActivity('account_created', 'Portal account created', {
    email: authUser.email,
  });
}

export function mapAuthUser(authUser: { id: string; email?: string; created_at: string; user_metadata?: Record<string, unknown> }): PatientUser {
  const names = metadataNames(authUser.user_metadata);
  return {
    id: authUser.id,
    email: authUser.email || '',
    firstName: names.first || undefined,
    lastName: names.last || undefined,
    createdAt: authUser.created_at,
  };
}

export async function signUpPatient(
  email: string,
  password: string,
  firstName: string,
  lastName: string
): Promise<PatientAuthResponse> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: confirmationRedirectUrl(),
        data: {
          first_name: firstName,
          last_name: lastName,
          account_type: 'patient',
        },
      },
    });

    if (error) {
      return { user: null, error: error.message };
    }

    if (!data.user) {
      return { user: null, error: 'Registration failed' };
    }

    if (!data.session) {
      return { user: null, error: null, needsConfirmation: true };
    }

    await ensurePatientProfile(data.user);

    return { user: mapAuthUser(data.user), error: null };
  } catch (err) {
    return {
      user: null,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export async function signInPatient(
  email: string,
  password: string
): Promise<PatientAuthResponse> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      if (error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message)) {
        return {
          user: null,
          error: 'Please confirm your email address first. Check your inbox for the confirmation link.',
          needsConfirmation: true,
        };
      }
      return { user: null, error: error.message };
    }

    if (!data.user) {
      return { user: null, error: 'Sign in failed' };
    }

    await ensurePatientProfile(data.user);

    return { user: mapAuthUser(data.user), error: null };
  } catch (err) {
    return {
      user: null,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export async function signInPatientWithGoogle(): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}`,
      },
    });
    return { error: error?.message || null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export async function signOutPatient(): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.signOut();
    return { error: error?.message || null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export async function getCurrentPatient(): Promise<PatientAuthResponse> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      return { user: null, error: null };
    }

    return { user: mapAuthUser(session.user), error: null };
  } catch (err) {
    return {
      user: null,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export async function resendPatientConfirmation(email: string): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: confirmationRedirectUrl() },
    });
    return { error: error?.message || null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export async function resetPatientPassword(email: string): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/portal/reset-password`,
    });
    return { error: error?.message || null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export async function updatePatientPassword(newPassword: string): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error: error?.message || null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}
