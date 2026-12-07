/**
 * A person's own favorites, playlists, listening history and name.
 * The server connects as the database owner, so every statement here is limited
 * to the signed-in user and this scholar.
 */
import { HttpError, body, json, requireUser, text, uuid, type Deps } from './core.ts';
import { requireMember } from './member.ts';

const TYPES = ['cashir', 'audio', 'video', 'fanni', 'kitaab'];

function item(data: Record<string, any>) {
  if (!TYPES.includes(data.content_type)) throw new HttpError(422, 'Invalid content type');
  return { type: data.content_type as string, id: uuid(data.content_id, 'content'), on: data.on === true };
}

export async function library(deps: Deps, req: Request, path: string[]): Promise<Response> {
  const user = await requireUser(deps, req);
  await requireMember(deps, user);
  const [resource, id, extra] = path;
  const t = deps.tenantId;
  const done = () => json({ data: { ok: true } });

  const ownPlaylist = async (value: string) => {
    const playlist = uuid(value, 'playlist');
    const rows = await deps.db.query(
      'select id from public.playlists where id = $1 and user_id = $2 and tenant_id = $3', [playlist, user.id, t]);
    if (!rows.length) throw new HttpError(404, 'Not found');
    return playlist;
  };

  if (req.method === 'GET' && !resource) {
    const [favorites, playlists, items, history, profile, finished] = await Promise.all([
      deps.db.query(
        `select content_type, content_id, created_at from public.favorites
          where user_id = $1 and tenant_id = $2 order by created_at desc`, [user.id, t]),
      deps.db.query('select id, name from public.playlists where user_id = $1 and tenant_id = $2 order by created_at', [user.id, t]),
      deps.db.query(
        `select i.playlist_id, i.content_type, i.content_id from public.playlist_items i
           join public.playlists p on p.id = i.playlist_id
          where p.user_id = $1 and p.tenant_id = $2 order by i.position`, [user.id, t]),
      deps.db.query(
        `select cashir_id, position_seconds, completed, updated_at from public.listening_history
          where user_id = $1 and tenant_id = $2 and cashir_id is not null order by updated_at desc limit 100`, [user.id, t]),
      deps.db.query(
        `select p.full_name,
                case when exists(select 1 from public.platform_admins a where a.user_id = p.id) then 'super'
                     else coalesce((select m.role from public.tenant_memberships m where m.user_id = p.id and m.tenant_id = $2), 'user')
                end as role
           from public.profiles p where p.id = $1`, [user.id, t]),
      deps.db.query('select kitaab_id from public.kitaab_completions where user_id = $1 and tenant_id = $2', [user.id, t]),
    ]);
    return json({
      data: {
        favorites,
        playlists: playlists.map((p) => ({ ...p, items: items.filter((i) => i.playlist_id === p.id) })),
        history,
        finished: finished.map((f) => f.kitaab_id),
        profile: profile[0] ?? { full_name: user.name, role: 'user' },
      },
    });
  }

  if (resource === 'favorites' && !id && req.method === 'POST') {
    const x = item(await body(req));
    await deps.db.query(
      x.on
        ? `insert into public.favorites (user_id, tenant_id, content_type, content_id) values ($1, $2, $3, $4) on conflict do nothing`
        : `delete from public.favorites where user_id = $1 and tenant_id = $2 and content_type = $3 and content_id = $4`,
      [user.id, t, x.type, x.id]);
    return done();
  }

  if (resource === 'playlists' && !id && req.method === 'POST') {
    const name = text((await body(req)).name, 'Name', 1, 200);
    const [{ n }] = await deps.db.query('select count(*)::int as n from public.playlists where user_id = $1', [user.id]);
    if (n >= 100) throw new HttpError(429, 'Too many playlists');
    await deps.db.query('insert into public.playlists (user_id, tenant_id, name) values ($1, $2, $3)', [user.id, t, name]);
    return done();
  }

  if (resource === 'playlists' && id && !extra && req.method === 'POST') {
    const playlist = await ownPlaylist(id);
    const data = await body(req);
    if (data.delete === true) {
      await deps.db.query('delete from public.playlist_items where playlist_id = $1', [playlist]);
      await deps.db.query('delete from public.playlists where id = $1 and user_id = $2', [playlist, user.id]);
      return done();
    }
    const x = item(data);
    await deps.db.query(
      x.on
        ? `insert into public.playlist_items (playlist_id, tenant_id, content_type, content_id, position)
           values ($1, $2, $3, $4, (select count(*) from public.playlist_items where playlist_id = $1))
           on conflict do nothing`
        : `delete from public.playlist_items where playlist_id = $1 and tenant_id = $2 and content_type = $3 and content_id = $4`,
      [playlist, t, x.type, x.id]);
    return done();
  }

  if (resource === 'history' && !id && req.method === 'POST') {
    const data = await body(req);
    const lesson = uuid(data.cashir_id, 'lesson');
    const seconds = Math.floor(Number(data.position_seconds));
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 1_000_000) throw new HttpError(422, 'Invalid position');
    const found = await deps.db.query('select id from public.cashirs where id = $1 and tenant_id = $2', [lesson, t]);
    if (!found.length) throw new HttpError(404, 'Not found');
    await deps.db.query(
      `insert into public.listening_history (user_id, tenant_id, cashir_id, position_seconds, completed, updated_at)
       values ($1, $2, $3, $4, $5, now())
       on conflict (user_id, tenant_id, cashir_id)
       do update set position_seconds = excluded.position_seconds, completed = excluded.completed, updated_at = now()`,
      [user.id, t, lesson, seconds, data.completed === true]);
    return done();
  }

  // A book marked as finished, or unmarked.
  if (resource === 'finished' && !id && req.method === 'POST') {
    const data = await body(req);
    const book = uuid(data.kitaab_id, 'book');
    const found = await deps.db.query('select id from public.kitaabs where id = $1 and tenant_id = $2', [book, t]);
    if (!found.length) throw new HttpError(404, 'Not found');
    await deps.db.query(
      data.on === true
        ? 'insert into public.kitaab_completions (user_id, tenant_id, kitaab_id) values ($1, $2, $3) on conflict do nothing'
        : 'delete from public.kitaab_completions where user_id = $1 and tenant_id = $2 and kitaab_id = $3',
      [user.id, t, book]);
    return done();
  }

  if (resource === 'profile' && !id && req.method === 'POST') {
    const name = text((await body(req)).full_name, 'Name', 1, 200);
    await deps.db.query('update public.profiles set full_name = $2 where id = $1', [user.id, name]);
    return done();
  }

  throw new HttpError(404, 'Not found');
}
