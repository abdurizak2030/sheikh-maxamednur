# SH MAXAMEDNUR

Lessons of Sheikh Maxamednur Ibraahim as one Expo app: Android, iOS and the website.

- Website: https://sh-maxamednur.vercel.app
- Expo SDK 58, Expo Router, NativeWind, TanStack Query
- Data and sign-in: Neon Postgres and Neon Auth. Files: Cloudflare R2.

## Commands

```bash
npm install
cp .env.example .env     # then fill the values
npm run r2:check        # confirms the R2 keys reach both buckets
npm run db:setup         # creates the tables and copies the old content (needs R2 keys)
npx expo start           # phone (development build or Expo Go, if it supports SDK 58)
npx expo start --web     # website
npm run typecheck
npm test
```

## Layout

- `src/app/` screens, and the API in `src/app/api/v1`
- `src/server/` API code (content, admin, library, member)
- `src/components/`, `src/lib/` interface and client logic; Somali, Arabic and English strings
- `db/migrations/` database changes
- `tests/` API and logic tests on an in-memory Postgres

## Release

Website: `npx vercel deploy --prod`. Android: `eas build -p android --profile preview` (APK) or
`--profile production` (AAB), or `npx expo prebuild -p android` and Gradle on your own computer.
Signing keys and `.env` are never committed.
