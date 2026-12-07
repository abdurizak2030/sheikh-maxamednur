/** Administration of categories, video playlists, videos and users. */
import { HttpError, body, json, optionalInt, text, uuid, type Deps, type User } from './core.ts';

const STATUS = ['draft', 'published', 'archived'];

async function owned(deps: Deps, table: 'categories' | 'video_playlists' | 'video_lessons', value: unknown): Promise<string> {
  const id = uuid(value);
  const rows = await deps.db.query(`select id from public.${table} where id = $1 and tenant_id = $2`, [id, deps.tenantId]);
  if (!rows.length) throw new HttpError(404, 'Not found');
  return id;
}

const optionalOwned = (deps: Deps, table: 'categories' | 'video_playlists', value: unknown) =>
  value === undefined || value === null || value === '' ? Promise.resolve(null) : owned(deps, table, value);

/** Only YouTube and Vimeo pages: the app opens this address for every viewer. */
export function videoLink(value: unknown): string {
  const link = text(value, 'Video link', 12, 2048);
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    throw new HttpError(422, 'Invalid video link');
  }
  const hosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'vimeo.com', 'www.vimeo.com', 'player.vimeo.com'];
  if (url.protocol !== 'https:' || url.username || !hosts.includes(url.hostname)) {
    throw new HttpError(422, 'Use an https YouTube or Vimeo link');
  }
  return url.toString();
}

/** A video file or cover may be attached only if this scholar uploaded it as that kind. */
async function uploaded(deps: Deps, value: unknown, kind: 'videos' | 'images'): Promise<string | null> {
  if (value === undefined || value === null || value === '') return null;
  const rows = await deps.db.query(
    `select object_key from public.media_objects where object_key = $1 and tenant_id = $2 and kind = $3 and status = 'uploaded'`,
    [String(value), deps.tenantId, kind]);
  if (!rows.length) throw new HttpError(422, `Unknown ${kind} file`);
  return rows[0].object_key;
}

/** Managing people needs more than editing rights. */
async function requireManager(deps: Deps, userId: string) {
  const rows = await deps.db.query(
    `select 1 from public.platform_admins where user_id = $1
     union all select 1 from public.tenant_memberships
      where user_id = $1 and tenant_id = $2 and status = 'active' and role = 'scholar_admin'`,
    [userId, deps.tenantId]);
  if (!rows.length) throw new HttpError(403, 'Only an administrator can manage users');
}

export async function adminMedia(deps: Deps, req: Request, path: string[], user: User): Promise<Response | null> {
  const [resource, id] = path;
  const t = deps.tenantId;

  if (resource === 'users') {
    await requireManager(deps, user.id);
    if (req.method === 'GET' && !id) {
      const rows = await deps.db.query(
        `select m.user_id as id, p.full_name, a.email, m.role, m.status,
                exists(select 1 from public.platform_admins x where x.user_id = m.user_id) as super
           from public.tenant_memberships m
           join public.profiles p on p.id = m.user_id
           left join private.auth_users a on a.id = m.user_id
          where m.tenant_id = $1 order by p.full_name nulls last limit 500`, [t]);
      return json({ data: rows });
    }
    if (req.method === 'PATCH' && id) {
      const target = uuid(id);
      if (target === user.id) throw new HttpError(403, 'You cannot change your own access');
      const data = await body(req);
      const role = ['user', 'content_editor'].includes(data.role) ? data.role : null;
      const status = ['active', 'suspended'].includes(data.status) ? data.status : null;
      if (!role && !status) throw new HttpError(422, 'Nothing to change');
      const rows = await deps.db.query(
        `update public.tenant_memberships m set role = coalesce($3, m.role), status = coalesce($4, m.status)
          where m.user_id = $1 and m.tenant_id = $2 and m.role <> 'scholar_admin'
            and not exists (select 1 from public.platform_admins x where x.user_id = m.user_id)
          returning m.user_id as id, m.role, m.status`, [target, t, role, status]);
      if (!rows.length) throw new HttpError(403, 'This account cannot be changed here');
      return json({ data: rows[0] });
    }
    return null;
  }

  if (resource === 'video-playlists') {
    if (req.method === 'POST' && !id) {
      const data = await body(req);
      const category = await owned(deps, 'categories', data.category_id);
      const [row] = await deps.db.query(
        'insert into public.video_playlists (tenant_id, category_id, title, sort_order) values ($1, $2, $3, $4) returning id',
        [t, category, text(data.title, 'Title', 1, 300), optionalInt(data.sort_order, 'order') ?? 0]);
      return json({ data: row }, 201);
    }
    if (req.method === 'PATCH' && id) {
      const playlist = await owned(deps, 'video_playlists', id);
      const data = await body(req);
      const status = STATUS.includes(data.status) ? data.status : null;
      const title = data.title === undefined ? null : text(data.title, 'Title', 1, 300);
      if (!status && !title) throw new HttpError(422, 'Nothing to change');
      await deps.db.query(
        'update public.video_playlists set title = coalesce($3, title), status = coalesce($4, status) where id = $1 and tenant_id = $2',
        [playlist, t, title, status]);
      return json({ data: { id: playlist } });
    }
    return null;
  }

  if (resource === 'videos') {
    if (req.method === 'POST' && !id) {
      const data = await body(req);
      const category = await optionalOwned(deps, 'categories', data.category_id);
      const playlist = await optionalOwned(deps, 'video_playlists', data.playlist_id);
      // Either an uploaded file or a YouTube/Vimeo link (or both).
      const file = await uploaded(deps, data.media_key, 'videos');
      const hasLink = data.external_url !== undefined && data.external_url !== null && data.external_url !== '';
      if (!file && !hasLink) throw new HttpError(422, 'Upload a video file or give a link');
      const link = hasLink ? videoLink(data.external_url) : null;
      const cover = await uploaded(deps, data.cover_key, 'images');
      const [row] = await deps.db.query(
        `insert into public.video_lessons (tenant_id, category_id, playlist_id, title, external_url, media_key, cover_key, status, visibility, published_at, created_by)
         values ($1, coalesce($2::uuid, (select category_id from public.video_playlists where id = $3)), $3, $4, $5, $6, $7, 'published', 'public', now(), $8)
         returning id`,
        [t, category, playlist, text(data.title, 'Title', 1, 300), link, file, cover, user.id]);
      return json({ data: row }, 201);
    }
    if (req.method === 'PATCH' && id) {
      const video = await owned(deps, 'video_lessons', id);
      const data = await body(req);
      const status = STATUS.includes(data.status) ? data.status : null;
      const playlist = await optionalOwned(deps, 'video_playlists', data.playlist_id);
      if (!status && !playlist) throw new HttpError(422, 'Nothing to change');
      await deps.db.query(
        `update public.video_lessons set status = coalesce($3, status), playlist_id = coalesce($4::uuid, playlist_id),
           category_id = coalesce((select category_id from public.video_playlists where id = $4), category_id)
         where id = $1 and tenant_id = $2`, [video, t, status, playlist]);
      return json({ data: { id: video } });
    }
  }
  return null;
}
