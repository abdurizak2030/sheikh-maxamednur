/** Password strength for the sign-up form: weak (red), fair (yellow) or strong (green). */
export type Strength = 'weak' | 'fair' | 'strong';

export function passwordStrength(password: string): Strength {
  if (password.length < 8) return 'weak';
  let score = 1;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score >= 4 ? 'strong' : score >= 3 ? 'fair' : 'weak';
}
