// Signs up one real user with Neon Auth and reads that user back.
// You type the details; the password is hidden and never stored or printed.
// Run: npm run auth:test
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

const base = (process.env.NEON_AUTH_BASE_URL || process.env.EXPO_PUBLIC_NEON_AUTH_URL || '').trim().replace(/\/+$/, '');
if (!base.startsWith('https://')) {
  console.error('NEON_AUTH_BASE_URL is empty. Run "neon deploy" first.');
  process.exit(1);
}

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });
const ask = (question, secret = false) =>
  new Promise((resolve) => {
    rl.question(question, (answer) => {
      hidden = false;
      if (secret) process.stdout.write('\n');
      resolve(answer.trim());
    });
    hidden = secret;
  });

const name = await ask('Name: ');
const email = await ask('Email: ');
const password = await ask('Password (8+ characters, hidden): ', true);
rl.close();

const origin = 'http://localhost:8081';
const res = await fetch(`${base}/sign-up/email`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin },
  body: JSON.stringify({ name: name || email, email, password }),
});
const body = await res.json().catch(() => null);
if (!res.ok) {
  console.error(`Sign-up failed (HTTP ${res.status}): ${body?.message ?? 'no details'}`);
  process.exit(1);
}
console.log('Sign-up accepted. User id:', body?.user?.id ?? '(not returned)');

const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const session = await fetch(`${base}/get-session`, { headers: { cookie, origin } }).then((r) => r.json()).catch(() => null);
if (session?.user?.id === body?.user?.id && session.user.id) {
  console.log('PASS: read the current user back:', session.user.email);
} else {
  console.error('FAIL: signed up, but the current user could not be read back (is email verification required?).');
  process.exit(1);
}
