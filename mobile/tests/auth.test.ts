import assert from 'node:assert/strict';
import { test } from 'node:test';

import { authError } from '../src/lib/auth-errors.ts';
import { passwordStrength } from '../src/lib/password.ts';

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

test('password strength goes red, yellow, green', () => {
  assert.equal(passwordStrength('abc12'), 'weak');
  assert.equal(passwordStrength('abcdefgh'), 'weak');
  assert.equal(passwordStrength('abcdefg1'), 'weak');
  assert.equal(passwordStrength('Abcdefg1'), 'fair');
  assert.equal(passwordStrength('Abcdefg1!xyz'), 'strong');
});
