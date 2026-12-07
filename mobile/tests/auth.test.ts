import assert from 'node:assert/strict';
import { test } from 'node:test';

import { authError } from '../src/lib/auth-errors.ts';
import { escapeHtml, reportReplyEmail, welcomeEmail } from '../src/server/emails.ts';

test('sign-in errors become clear messages', () => {
  assert.equal(authError({ code: 'invalid_credentials' }), 'badCredentials');
  assert.equal(authError({ message: 'Email not confirmed' }), 'notConfirmed');
  assert.equal(authError({ status: 429 }), 'tooMany');
  assert.equal(authError({ message: 'User already registered' }), 'exists');
  assert.equal(authError({ message: 'something odd' }), 'authFailed');
  // Neon Auth (Better Auth) codes
  assert.equal(authError({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' }), 'badCredentials');
  assert.equal(authError({ code: 'PASSWORD_TOO_SHORT' }), 'weakPassword');
  assert.equal(authError({ code: 'EMAIL_NOT_VERIFIED', message: 'Email not verified' }), 'notConfirmed');
});

test('emails escape what people type', () => {
  assert.equal(escapeHtml('<a b="c">'), '&lt;a b=&quot;c&quot;&gt;');
  assert.ok(!welcomeEmail('<script>', 'https://x.test').html.includes('<script>'));
  assert.ok(!reportReplyEmail('s', '<img src=x>').html.includes('<img'));
});
