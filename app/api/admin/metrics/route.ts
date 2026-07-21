import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { withRoute, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);

  const [users, books, lessons, albums, downloads, mostPlayed, distribution] = await Promise.all([
    pool.query(`SELECT
      COUNT(*) FILTER (WHERE role = 'user')::int AS user_count,
      COUNT(*) FILTER (WHERE role != 'user')::int AS admin_count
      FROM users`),
    pool.query('SELECT COUNT(*)::int AS count FROM books'),
    pool.query('SELECT COUNT(*)::int AS count FROM lessons'),
    pool.query('SELECT COUNT(*)::int AS count FROM albums'),
    pool.query('SELECT COALESCE(SUM(array_length(downloads, 1)), 0)::int AS count FROM users'),
    pool.query('SELECT title FROM lessons ORDER BY lesson_number ASC LIMIT 3'),
    pool.query(`
      SELECT s.title AS name, COUNT(b.id)::int AS books
      FROM sciences s LEFT JOIN books b ON b.science_id = s.id
      GROUP BY s.title ORDER BY s.title`),
  ]);

  return NextResponse.json({
    totalUsers: users.rows[0].user_count,
    totalAdmins: users.rows[0].admin_count,
    totalBooks: books.rows[0].count,
    totalLessons: lessons.rows[0].count,
    totalDownloads: downloads.rows[0].count,
    totalAlbums: albums.rows[0].count,
    mostPlayed: mostPlayed.rows.map((r: any) => ({ title: r.title, plays: 0 })),
    booksDistribution: distribution.rows,
  });
});
