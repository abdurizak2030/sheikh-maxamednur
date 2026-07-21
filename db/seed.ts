/**
 * Database seed script — Postgres/Neon side.
 * Populates sciences, books, and albums (still Postgres-backed, pending
 * their own migration to Firestore). Lessons and the Super Admin account
 * now live in Firebase — see `firebase/seed.ts` (`npm run db:seed:firebase`).
 *
 * Usage: npm run db:seed
 */
import { config } from 'dotenv';
// See db/migrate.ts for why this has to be a dynamic import: static imports
// are hoisted in ESM, so `../lib/db` would otherwise evaluate (and fail its
// required-env checks) before dotenv populates process.env.
config({ path: '.env.local' });

const { pool } = await import('../lib/db');

const SCIENCES = [
  { id: 'sci-fiqi', title: 'Fiqi', description: 'Jurisprudence (Islamic law) covering worship and transactions.', image: 'indigo' },
  { id: 'sci-xadiis', title: 'Xadiis', description: 'Study of the sayings and traditions of Prophet Muhammad (PBUH).', image: 'emerald' },
  { id: 'sci-caqiido', title: 'Caqiido', description: 'Islamic Creed and theology focusing on Monotheism (Tawheed).', image: 'amber' },
  { id: 'sci-tafsiir', title: 'Tafsiir', description: "Exegesis and understanding of the Holy Qur'an.", image: 'cyan' },
  { id: 'sci-usuul-fiqh', title: 'Usuulul Fiqh', description: 'Principles and sources of Islamic Jurisprudence.', image: 'purple' },
  { id: 'sci-usuul-xadiis', title: 'Usuulul Xadiis', description: 'Methodology and terminology of Hadith classification.', image: 'rose' },
  { id: 'sci-siiro', title: 'Siiro', description: 'The biography of the Prophet Muhammad (PBUH).', image: 'teal' },
  { id: 'sci-tajwiid', title: 'Tajwiid', description: 'The rules of reciting the Holy Quran correctly.', image: 'sky' },
  { id: 'sci-carabi', title: 'Luuqadda Carabiga', description: 'Arabic language grammar, morphology, and rhetoric.', image: 'violet' },
  { id: 'sci-tarbiyah', title: 'Tarbiyah', description: 'Self-purification, Islamic ethics, and character building.', image: 'orange' },
];

const BOOKS = [
  { id: 'book-bulugh', title: 'Buluughul Maraam', description: 'Bulugh al-Maram min Adillat al-Ahkam by Ibn Hajar al-Asqalani, detailing Hadiths concerning Islamic jurisprudence rules.', coverImage: '', scienceId: 'sci-fiqi', teacherName: 'Sh. Maxamednur Ibrahim' },
  { id: 'book-cumda', title: 'Cumdatul Axkaam', description: 'A concise collection of authentic Hadiths on rulings extracted from Sahih Al-Bukhari and Sahih Muslim.', coverImage: '', scienceId: 'sci-fiqi', teacherName: 'Sh. Maxamednur Ibrahim' },
  { id: 'book-tawhid', title: 'Kitaabut Tawxiid', description: 'The monumental script by Sh. Muhammad ibn Abdil Wahhab outlining the core aspects of Islamic Tawheed.', coverImage: '', scienceId: 'sci-caqiido', teacherName: 'Sh. Maxamednur Ibrahim' },
  { id: 'book-arbaciin', title: 'Arbaciin An-Nawawi', description: "Imam An-Nawawi's forty-two essential sayings of the Prophet summarizing the foundational principles of Islam.", coverImage: '', scienceId: 'sci-xadiis', teacherName: 'Sh. Maxamednur Ibrahim' },
  { id: 'book-riyaadh', title: 'Riyaadus Saalixiin', description: 'The Gardens of the Righteous by Imam An-Nawawi compiled with Quranic verses and authentic Hadiths on ethics and piety.', coverImage: '', scienceId: 'sci-xadiis', teacherName: 'Sh. Maxamednur Ibrahim' },
];

const ALBUMS = [
  { id: 'album-1', title: 'Seminaarkii Muqdisho 2026', description: "Seminaar diini ah oo uu Sheekhu u qabtay dhalinyarada iyo aqoon-yahannada ku nool Muqdisho.", coverImage: 'https://images.unsplash.com/photo-1577563908411-5077b6dc7624?w=500&q=80', images: ['https://images.unsplash.com/photo-1577563908411-5077b6dc7624?w=500&q=80', 'https://images.unsplash.com/photo-1540553016722-983e48a2cd10?w=500&q=80', 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&q=80'] },
  { id: 'album-2', title: 'Safarada Dacwada Gobolada', description: 'Safaradii dacwadeed ee kala duwanaa ee uu Sheikh Mohamednur Ibrahim ku booqday qaar ka mid ah gobolada dalka.', coverImage: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=500&q=80', images: ['https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=500&q=80', 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=500&q=80', 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=500&q=80'] },
];

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Seeding database...');
    await client.query('BEGIN');

    for (const s of SCIENCES) {
      await client.query(
        `INSERT INTO sciences (id, title, description, image) VALUES ($1,$2,$3,$4)
         ON CONFLICT (id) DO UPDATE SET title=$2, description=$3, image=$4`,
        [s.id, s.title, s.description, s.image]
      );
    }

    for (const b of BOOKS) {
      await client.query(
        `INSERT INTO books (id, title, description, cover_image, science_id, teacher_name) VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (id) DO UPDATE SET title=$2, description=$3, cover_image=$4, science_id=$5, teacher_name=$6`,
        [b.id, b.title, b.description, b.coverImage, b.scienceId, b.teacherName]
      );
    }

    for (const a of ALBUMS) {
      await client.query(
        `INSERT INTO albums (id, title, description, cover_image, images) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (id) DO UPDATE SET title=$2, description=$3, cover_image=$4, images=$5`,
        [a.id, a.title, a.description, a.coverImage, a.images]
      );
    }

    await client.query('COMMIT');
    console.log('✅ Postgres seed complete (sciences, books, albums).');
    console.log('   Run `npm run db:seed:firebase` to seed lessons + the Super Admin account.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
