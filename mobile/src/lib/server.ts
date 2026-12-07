/** Calls to the new SH MAXAMEDNUR API (reports and administration). */
import { Platform } from 'react-native';


import { neon } from './neon';

const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';
// The website is served together with the API, so it can always use its own address.
export const serverBase = configured || (Platform.OS === 'web' ? '/api/v1' : '');
export const serverEnabled = !!serverBase;

export async function serverRequest<T>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown): Promise<T> {
  if (!serverBase) throw new Error('server-off');
  const { data } = (await neon?.getSession()) ?? { data: { session: null } };
  const res = await fetch(`${serverBase}/${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(data.session ? { authorization: `Bearer ${data.session.access_token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const out = (await res.json().catch(() => null)) as (T & { error?: { message: string } }) | null;
  if (!res.ok || !out) throw new Error(out?.error?.message ?? `HTTP ${res.status}`);
  return out;
}
