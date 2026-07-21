/**
 * Firebase seed script.
 * Populates the `lessons` collection in Firestore and creates the default
 * Super Admin account (Firebase Authentication + a matching Firestore
 * `users/{uid}` profile document).
 *
 * Usage: npm run db:seed:firebase
 *
 * Requires .env.local to have FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL,
 * FIREBASE_PRIVATE_KEY, and SUPER_ADMIN_NAME/EMAIL/PASSWORD/PHONE set.
 */
import { config } from 'dotenv';
// Same reasoning as db/migrate.ts / db/seed.ts: dynamic import so dotenv
// populates process.env before lib/firebaseAdmin.ts's lazy getters run.
config({ path: '.env.local' });

const { getAdminAuth, getAdminDb } = await import('../lib/firebaseAdmin');

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}\n` +
        'Set SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD, and SUPER_ADMIN_PHONE in .env.local before running db:seed:firebase.'
    );
  }
  return value;
}

const SUPER_ADMIN = {
  name: requireEnv('SUPER_ADMIN_NAME'),
  email: requireEnv('SUPER_ADMIN_EMAIL'),
  password: requireEnv('SUPER_ADMIN_PASSWORD'),
  phone: requireEnv('SUPER_ADMIN_PHONE'),
};

const LESSONS = [
  { id: 'les-bulugh-1', title: 'Hordhaca Kitaabka iyo Shuruudaha Daahirnimada', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', duration: '45:30', lessonNumber: 1, bookId: 'book-bulugh' },
  { id: 'les-bulugh-2', title: 'Udug-goynta biyaha iyo xukunkooda', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', duration: '42:15', lessonNumber: 2, bookId: 'book-bulugh' },
  { id: 'les-bulugh-3', title: 'Al-Wudu: Wajibaadka iyo Sunnooyinka', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', duration: '50:11', lessonNumber: 3, bookId: 'book-bulugh' },
  { id: 'les-bulugh-4', title: 'Nijaasada iyo sida loo nadiifiyo', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', duration: '48:22', lessonNumber: 4, bookId: 'book-bulugh' },
  { id: 'les-cumda-1', title: 'Casharka 1aad: Cutubka Niyadda', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', duration: '38:40', lessonNumber: 1, bookId: 'book-cumda' },
  { id: 'les-cumda-2', title: 'Casharka 2aad: Baabul-Miyaah (Biyaha)', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', duration: '41:10', lessonNumber: 2, bookId: 'book-cumda' },
  { id: 'les-tawhid-1', title: 'Fadliga Tawxiidka iyo Wixii Danbi ah ee uu Dhaqo', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3', duration: '52:05', lessonNumber: 1, bookId: 'book-tawhid' },
  { id: 'les-tawhid-2', title: 'Baab: Cabashada ku saabsan Shirkiga', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', duration: '47:19', lessonNumber: 2, bookId: 'book-tawhid' },
  { id: 'les-arbaciin-1', title: "Xadiiska 1aad: \"Innamal A'maalu Bin-Niyyaat\"", audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3', duration: '35:20', lessonNumber: 1, bookId: 'book-arbaciin' },
  { id: 'les-arbaciin-2', title: 'Xadiiska 2aad: Tiirarka Islaamka, Iimaanka iyo Axsaanka', audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3', duration: '44:15', lessonNumber: 2, bookId: 'book-arbaciin' },
];

async function seed() {
  console.log('🌱 Seeding Firebase...');
  const db = getAdminDb();
  const auth = getAdminAuth();

  for (const l of LESSONS) {
    await db.collection('lessons').doc(l.id).set({
      title: l.title,
      audioUrl: l.audioUrl,
      duration: l.duration,
      lessonNumber: l.lessonNumber,
      bookId: l.bookId,
      videoUrl: null,
    });
  }
  console.log(`   ✓ ${LESSONS.length} lessons seeded.`);

  // Super Admin: create (or reuse) the Firebase Auth user, then upsert the
  // matching Firestore profile with role 'super_admin'.
  let uid: string;
  try {
    const existing = await auth.getUserByEmail(SUPER_ADMIN.email);
    uid = existing.uid;
    await auth.updateUser(uid, { password: SUPER_ADMIN.password, displayName: SUPER_ADMIN.name });
    console.log(`   ✓ Reused existing Firebase Auth user for ${SUPER_ADMIN.email}.`);
  } catch {
    const created = await auth.createUser({
      email: SUPER_ADMIN.email,
      password: SUPER_ADMIN.password,
      displayName: SUPER_ADMIN.name,
    });
    uid = created.uid;
    console.log(`   ✓ Created Firebase Auth user for ${SUPER_ADMIN.email}.`);
  }

  await db.collection('users').doc(uid).set(
    {
      name: SUPER_ADMIN.name,
      email: SUPER_ADMIN.email.toLowerCase(),
      phone: SUPER_ADMIN.phone,
      role: 'super_admin',
      isActive: true,
      avatarUrl: '',
      favorites: [],
      downloads: [],
      createdAt: new Date().toISOString(),
      notifyNewLessons: true,
      language: 'so',
      stats: { totalListeningTime: 0, playedItems: {}, completedBooks: [] },
    },
    { merge: true }
  );

  console.log('✅ Firebase seed complete.');
  console.log(`   Super Admin login: ${SUPER_ADMIN.email} / (password as configured)`);
}

seed().catch((err) => {
  console.error('❌ Firebase seed failed:', err);
  process.exitCode = 1;
});
