import type { Strings } from './strings.ts';

export type AuthMessage = keyof Strings;

/** Turns provider errors into one of our translated messages. */
export function authError(error: { message?: string; code?: string; status?: number }): AuthMessage {
  const text = `${error.code ?? ''} ${error.message ?? ''}`.toLowerCase();
  if (error.status === 429 || text.includes('rate limit')) return 'tooMany';
  if (text.includes('invalid_credentials') || text.includes('invalid login') ||
    text.includes('invalid_email_or_password') || text.includes('invalid email or password')) return 'badCredentials';
  if (text.includes('password_too_short') || text.includes('password too short')) return 'weakPassword';
  if (text.includes('not_confirmed') || text.includes('not confirmed') || text.includes('not verified') ||
    text.includes('not_verified')) return 'notConfirmed';
  if (text.includes('already') && (text.includes('registered') || text.includes('exists'))) return 'exists';
  if (text.includes('user_already_exists')) return 'exists';
  if (text.includes('weak_password') || text.includes('password should')) return 'weakPassword';
  if (text.includes('email') && text.includes('invalid')) return 'badEmail';
  return 'authFailed';
}

/**
 * After a sign-up, Neon Auth's adapter reports "session_not_found" when the account was made but
 * still needs its email code: that is the code step, not a failure.
 */
export function signUpMessage(error: { message?: string; code?: string; status?: number }): AuthMessage {
  if (error.code === 'session_not_found') return 'confirmEmail';
  return authError(error);
}
