/**
 * Neon Auth (managed Better Auth) is the only sign-in. The adapter keeps the familiar
 * session shape: `access_token` is a signed token the server checks against Neon's public keys.
 * Nothing secret lives here: the address below is public, and Google's keys stay with Neon.
 */
import { createAuthClient } from '@neon/auth';
import { SupabaseAuthAdapter } from '@neon/auth/vanilla/adapters';

export const neonUrl = process.env.EXPO_PUBLIC_NEON_AUTH_URL?.trim() ?? '';

export const neon = neonUrl ? createAuthClient(neonUrl, { adapter: SupabaseAuthAdapter() }) : null;

export type Session = {
  access_token: string;
  user: { id: string; email?: string; user_metadata?: { full_name?: string; name?: string } };
};
