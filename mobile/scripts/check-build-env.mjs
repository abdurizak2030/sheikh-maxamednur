// Runs on EAS before installing. Stops a store build that would ship without sign-in.
// Local .env files are not uploaded: these values must be set on Expo (eas env:create).
const production = process.env.EAS_BUILD_PROFILE === 'production';
const missing = ['EXPO_PUBLIC_NEON_AUTH_URL', 'EXPO_PUBLIC_API_URL'].filter((n) => !process.env[n]?.trim());

if (missing.length) {
  console.log(`Missing EAS environment variables: ${missing.join(', ')}`);
  if (production) {
    console.error('A production build needs them. Set them with "eas env:create" and build again.');
    process.exit(1);
  }
}
