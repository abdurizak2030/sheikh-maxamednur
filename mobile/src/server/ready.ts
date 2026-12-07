/**
 * The new database is used only once the app's migrations have been applied.
 * Until then the API answers 503 instead of failing half-way.
 */
import type { Db } from './core.ts';

export async function schemaReady(db: Db): Promise<boolean> {
  const [row] = await db.query(`select to_regclass('public.reports') is not null
    and to_regclass('public.video_playlists') is not null
    and to_regclass('public.kitaab_completions') is not null as ready`);
  return row?.ready === true;
}
