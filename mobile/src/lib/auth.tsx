/** Sign-in with Neon Auth. Google's keys are held by Neon, never by this app. */
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { serverRequest, serverEnabled } from './server';
import { authError, signUpMessage, type AuthMessage } from './auth-errors';
import { neon, neonUrl, type Session } from './neon';

const web = Platform.OS === 'web';
WebBrowser.maybeCompleteAuthSession();

// Where Neon returns the person after Google or an email link.
const redirectTo = () => (web ? `${window.location.origin}/login` : Linking.createURL('login'));
const SITE = (process.env.EXPO_PUBLIC_SITE_URL || 'https://sh-maxamednur.vercel.app').replace(/\/+$/, '');
// Links in emails (confirm, reset) must point to a trusted https address: Neon refuses the app scheme.
const emailReturn = () => (web ? `${window.location.origin}/login` : `${SITE}/login`);

export type Result = { ok: boolean; message: AuthMessage };

export const auth = {
  async signIn(email: string, password: string): Promise<Result> {
    if (!neon) return { ok: false, message: 'authOff' };
    const { error } = await neon.signInWithPassword({ email: email.trim(), password });
    return error ? { ok: false, message: authError(error) } : { ok: true, message: 'signedIn' };
  },
  async register(name: string, email: string, password: string): Promise<Result> {
    if (!neon) return { ok: false, message: 'authOff' };
    if (password.length < 8) return { ok: false, message: 'weakPassword' };
    const { data, error } = await neon.signUp({
      email: email.trim(),
      password,
      options: { data: { displayName: name.trim() }, emailRedirectTo: emailReturn() },
    });
    if (error) {
      const message = signUpMessage(error);
      return { ok: message === 'confirmEmail', message };
    }
    return { ok: true, message: data.session ? 'registered' : 'confirmEmail' };
  },
  async google(): Promise<Result> {
    if (!neon) return { ok: false, message: 'authOff' };
    if (web) {
      // The browser leaves for Google and comes back to /login, where Neon completes the session.
      const { error } = await neon.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } });
      return error ? { ok: false, message: authError(error) } : { ok: true, message: 'signedIn' };
    }
    // Neon only returns to http(s) addresses, so Google lands on the website's /app-return page,
    // which hands the one-time code back to the app at shmaxamednur://login.
    const start = await fetch(`${neonUrl}/sign-in/social`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ provider: 'google', callbackURL: `${SITE}/app-return`, disableRedirect: true }),
    }).then((r) => r.json() as Promise<{ url?: string }>).catch(() => null);
    if (!start?.url) return { ok: false, message: 'authFailed' };
    const result = await WebBrowser.openAuthSessionAsync(start.url, redirectTo());
    if (result.type !== 'success') return { ok: false, message: 'cancelled' };
    // Neon hands back a one-time code; opening the session with it stores the sign-in on this phone.
    const verifier = new URL(result.url).searchParams.get('neon_auth_session_verifier');
    if (!verifier) return { ok: false, message: 'authFailed' };
    await fetch(`${neonUrl}/get-session?neon_auth_session_verifier=${encodeURIComponent(verifier)}`).catch(() => null);
    const { data } = await neon.getSession();
    return data.session ? { ok: true, message: 'signedIn' } : { ok: false, message: 'authFailed' };
  },
  /** Confirms a new email account with the code Neon sent, then signs the person in. */
  async verifyCode(email: string, code: string, password: string): Promise<Result> {
    if (!neon) return { ok: false, message: 'authOff' };
    const { data, error } = await neon.verifyOtp({ email: email.trim(), token: code.trim(), type: 'signup' });
    if (error) return { ok: false, message: authError(error) === 'tooMany' ? 'tooMany' : 'badCode' };
    if (data.session) return { ok: true, message: 'signedIn' };
    return auth.signIn(email, password);
  },
  async resendCode(email: string): Promise<Result> {
    const res = await fetch(`${neonUrl}/email-otp/send-verification-otp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), type: 'email-verification' }),
    }).catch(() => null);
    if (res?.status === 429) return { ok: false, message: 'tooMany' };
    return res?.ok ? { ok: true, message: 'codeSent' } : { ok: false, message: 'authFailed' };
  },
  async reset(email: string): Promise<Result> {
    if (!neon) return { ok: false, message: 'authOff' };
    const { error } = await neon.resetPasswordForEmail(email.trim(), { redirectTo: emailReturn() });
    return error ? { ok: false, message: authError(error) } : { ok: true, message: 'resetSent' };
  },
  async signOut() {
    await neon?.signOut();
  },
};

type State = {
  session: Session | null; ready: boolean; staff: boolean; welcome: boolean; dismissWelcome: () => void;
  /** Reads the session again, for sign-ins that finish without an auth event. */
  refresh: () => Promise<Session | null>;
};
const Context = createContext<State>({
  session: null, ready: false, staff: false, welcome: false, dismissWelcome: () => {}, refresh: async () => null,
});
export const useAuth = () => use(Context);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!neon);
  // Which account the server confirmed as staff; another account is never staff by mistake.
  const [staffFor, setStaffFor] = useState<string | null>(null);
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    if (!neon) return;
    neon.getSession().then(({ data }) => {
      setSession(data.session as Session | null);
      setReady(true);
    }).catch(() => setReady(true));
    const { data } = neon.onAuthStateChange((_event, next) => setSession(next as Session | null));
    return () => data.subscription.unsubscribe();
  }, []);

  const token = session?.access_token;
  const userId = session?.user.id;
  const signedIn = !!token;
  useEffect(() => {
    if (!userId || !serverEnabled) return;
    // Joining also triggers the one-time welcome email on the server.
    serverRequest<{ data: { created?: boolean } }>('POST', 'auth/join')
      .then((joined) => { if (joined.data.created) setWelcome(true); })
      .then(() => serverRequest<{ data: { staff: boolean } }>('GET', 'me'))
      .then((me) => setStaffFor(me.data.staff ? userId : null))
      .catch(() => {});
  }, [userId, signedIn]);

  const refresh = async () => {
    if (!neon) return null;
    const { data } = await neon.getSession();
    const next = (data.session as Session | null) ?? null;
    setSession(next);
    return next;
  };

  const staff = !!userId && staffFor === userId;
  return (
    <Context value={{ session, ready, staff, welcome, dismissWelcome: () => setWelcome(false), refresh }}>{children}</Context>
  );
}
