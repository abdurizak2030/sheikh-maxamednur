/** Administrator routes. Every one of them requires a staff account. */
import { adminMedia } from './admin-media.ts';
import {
  HttpError, body, json, optionalInt, optionalText, requireStaff, text, uuid, type Deps, type Row,
} from './core.ts';

const UPLOADS = {
  documents: { types: ['application/pdf'], max: 50 * 1024 * 1024 },
  images: { types: ['image/jpeg', 'image/png', 'image/webp'], max: 5 * 1024 * 1024 },
  audio: { types: ['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg'], max: 300 * 1024 * 1024 },
  videos: { types: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v'], max: 2 * 1024 * 1024 * 1024 },
} as const;
const EXT: Record<string, string> = {
  'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg',
  'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/x-m4v': 'm4v',
};

/** A file may be attached only if this scholar uploaded it as that kind. */
async function fileKey(deps: Deps, value: unknown, kind: keyof typeof UPLOADS): Promise<string | null> {
  if (value === undefined || value === null || value === '') return null;
  const rows = await deps.db.query(
    `select object_key from public.media_objects where object_key = $1 and tenant_id = $2 and kind = $3 and status <> 'deleted'`,
    [String(value), deps.tenantId, kind],
  );
  if (!rows.length) throw new HttpError(422, `Unknown ${kind} file`);
  return rows[0].object_key;
}

async function owned(deps: Deps, table: 'cashirs' | 'kitaabs' | 'categories' | 'albums', id: string) {
  const rows = await deps.db.query(`select id from public.${table} where id = $1 and tenant_id = $2`, [id, deps.tenantId]);
  if (!rows.length) throw new HttpError(404, 'Not found');
}

const slug = (name: string) =>
  `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'fanni'}-${crypto.randomUUID().slice(0, 4)}`;

const STATUS = ['draft', 'published', 'archived'];
const THEMES = ['violet', 'pink', 'blue', 'teal', 'amber', 'rose'];

async function lessonValues(deps: Deps, data: Row) {
  const start = optionalInt(data.pdf_page_start, 'first page');
  const end = optionalInt(data.pdf_page_end, 'last page');
  if (start && end && end < start) throw new HttpError(422, 'Last page is before first page');
  return {
    pdf: await fileKey(deps, data.pdf_key, 'documents'),
    audio: await fileKey(deps, data.audio_key, 'audio'),
    start,
    end,
  };
}

export async function admin(deps: Deps, req: Request, path: string[]): Promise<Response> {
  const user = await requireStaff(deps, req);
  const [resource, id, extra] = path;
  if (extra) throw new HttpError(404, 'Not found');
  const t = deps.tenantId;
  const media = await adminMedia(deps, req, path, user);
  if (media) return media;

  // The numbers on the admin overview.
  if (resource === 'overview' && req.method === 'GET') {
    const [row] = await deps.db.query(
      `select
         (select count(*)::int from public.categories where tenant_id = $1) as subjects,
         (select count(*)::int from public.kitaabs where tenant_id = $1) as books,
         (select count(*)::int from public.cashirs where tenant_id = $1) as lessons,
         (select count(*)::int from public.video_lessons where tenant_id = $1) as videos,
         (select count(*)::int from public.album_photos where tenant_id = $1) as photos,
         (select count(*)::int from public.tenant_memberships where tenant_id = $1) as members,
         (select count(*)::int from public.reports where tenant_id = $1 and status = 'open') as open_reports,
         (select coalesce(sum(size_bytes), 0)::bigint from public.media_objects where tenant_id = $1 and status = 'uploaded') as storage_bytes`,
      [t]);
    return json({ data: row });
  }

  if (resource === 'content' && req.method === 'GET') {
    const [lessons, books, subjects, albums, files, videos, playlists, announcements] = await Promise.all([
      deps.db.query(
        `select id, kitaab_id, title, status, (audio_key is not null) as has_audio, (pdf_key is not null) as has_pdf,
                pdf_page_start, pdf_page_end, sort_order from public.cashirs where tenant_id = $1 order by created_at desc`, [t]),
      deps.db.query(
        'select id, title, author, description, status, (pdf_key is not null) as has_pdf, (cover_key is not null) as has_cover from public.kitaabs where tenant_id = $1 order by title', [t]),
      deps.db.query('select id, name as title, description, theme, (cover_key is not null) as has_cover from public.categories where tenant_id = $1 order by sort_order', [t]),
      deps.db.query(
        `select a.id, a.title, a.status, (a.cover_key is not null) as has_cover,
           coalesce((select json_agg(json_build_object('id', p.id, 'caption', p.caption, 'kind', p.kind) order by p.sort_order, p.created_at)
             from public.album_photos p where p.album_id = a.id), '[]') as photos
         from public.albums a where a.tenant_id = $1 order by a.sort_order, a.created_at desc`, [t]),
      deps.db.query(
        `select object_key, kind, size_bytes, status, created_at from public.media_objects
         where tenant_id = $1 and status <> 'deleted' order by created_at desc limit 100`, [t]),
      deps.db.query('select id, title, status, playlist_id from public.video_lessons where tenant_id = $1 order by created_at desc', [t]),
      deps.db.query('select id, title, status, category_id from public.video_playlists where tenant_id = $1 order by sort_order, title', [t]),
      deps.db.query('select id, title, body, status, published_at from public.announcements where tenant_id = $1 order by created_at desc limit 50', [t]),
    ]);
    return json({ data: { lessons, books, subjects, albums, files, videos, playlists, announcements } });
  }

  if (resource === 'uploads' && !id && req.method === 'POST') {
    const data = await body(req);
    const kind = data.kind as keyof typeof UPLOADS;
    const rule = Object.hasOwn(UPLOADS, kind) ? UPLOADS[kind] : null;
    if (!rule) throw new HttpError(422, 'Only PDF, image, audio and video uploads are allowed');
    if (!(rule.types as readonly string[]).includes(data.content_type)) throw new HttpError(422, 'File type not allowed');
    const size = Number(data.size_bytes);
    if (!Number.isInteger(size) || size < 1 || size > rule.max) throw new HttpError(422, 'File is too large');
    const now = new Date();
    // The server builds the key; the client never chooses where a file goes.
    const key = `tenants/${t}/${kind}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${EXT[data.content_type]}`;
    const url = await deps.sign(key, 'PUT', data.content_type);
    if (!url) throw new HttpError(503, 'File storage is not configured');
    await deps.db.query(
      `insert into public.media_objects (tenant_id, object_key, kind, content_type, size_bytes, status, uploaded_by)
       values ($1, $2, $3, $4, $5, 'pending', $6)`, [t, key, kind, data.content_type, size, user.id]);
    return json({ data: { object_key: key, upload_url: url } }, 201);
  }

  if (resource === 'uploads' && id === 'complete' && req.method === 'POST') {
    const data = await body(req);
    const rows = await deps.db.query(
      `update public.media_objects set status = 'uploaded' where object_key = $1 and tenant_id = $2 and status = 'pending'
       returning object_key`, [String(data.object_key), t]);
    if (!rows.length) throw new HttpError(404, 'Unknown upload');
    return json({ data: rows[0] });
  }

  if (resource === 'lessons' && !id && req.method === 'POST') {
    const data = await body(req);
    const book = uuid(data.kitaab_id, 'book');
    await owned(deps, 'kitaabs', book);
    const title = text(data.title, 'Title', 1, 300);
    const v = await lessonValues(deps, data);
    const [row] = await deps.db.query(
      `insert into public.cashirs (tenant_id, kitaab_id, title, audio_key, pdf_key, pdf_page_start, pdf_page_end,
         duration_seconds, status, visibility, published_at, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, 'published', 'public', now(), $9) returning id`,
      [t, book, title, v.audio, v.pdf, v.start, v.end, optionalInt(data.duration_seconds, 'duration'), user.id]);
    return json({ data: row }, 201);
  }

  if (resource === 'lessons' && id && req.method === 'PATCH') {
    const lesson = uuid(id);
    await owned(deps, 'cashirs', lesson);
    const data = await body(req);
    const v = await lessonValues(deps, data);
    const status = STATUS.includes(data.status) ? data.status : null;
    const title = data.title === undefined ? null : text(data.title, 'Title', 1, 300);
    const order = optionalInt(data.sort_order, 'lesson number');
    await deps.db.query(
      `update public.cashirs set
         title = coalesce($9, title),
         sort_order = coalesce($10, sort_order),
         pdf_key = case when $3 then null else coalesce($4, pdf_key) end,
         audio_key = coalesce($5, audio_key),
         pdf_page_start = coalesce($6, pdf_page_start),
         pdf_page_end = coalesce($7, pdf_page_end),
         status = coalesce($8, status),
         updated_at = now()
       where id = $1 and tenant_id = $2`,
      [lesson, t, data.remove_pdf === true, v.pdf, v.audio, v.start, v.end, status, title, order]);
    return json({ data: { id: lesson } });
  }

  if (resource === 'books' && id && req.method === 'PATCH') {
    const book = uuid(id);
    await owned(deps, 'kitaabs', book);
    const data = await body(req);
    const pdf = await fileKey(deps, data.pdf_key, 'documents');
    const cover = await fileKey(deps, data.cover_key, 'images');
    const status = STATUS.includes(data.status) ? data.status : null;
    const title = data.title === undefined ? null : text(data.title, 'Title', 1, 300);
    // Author and description may be cleared, so "not sent" and "empty" differ.
    const author = optionalText(data.author, 'Author', 200);
    const description = optionalText(data.description, 'Description', 2000);
    const changesText = data.author !== undefined || data.description !== undefined;
    if (!pdf && !cover && !status && !title && !changesText) throw new HttpError(422, 'Nothing to change');
    await deps.db.query(
      `update public.kitaabs set pdf_key = coalesce($3, pdf_key), cover_key = coalesce($4, cover_key), status = coalesce($5, status),
         title = coalesce($6, title), author = case when $7 then $8 else author end,
         description = case when $9 then $10 else description end, updated_at = now() where id = $1 and tenant_id = $2`,
      [book, t, pdf, cover, status, title, data.author !== undefined, author, data.description !== undefined, description]);
    return json({ data: { id: book } });
  }

  if (resource === 'subjects' && id && req.method === 'PATCH') {
    const subject = uuid(id);
    await owned(deps, 'categories', subject);
    const data = await body(req);
    const cover = await fileKey(deps, data.cover_key, 'images');
    const name = data.title === undefined || data.title === '' ? null : text(data.title, 'Name', 1, 200);
    if (data.theme !== undefined && !THEMES.includes(data.theme)) throw new HttpError(422, 'Invalid colour');
    const theme = data.theme ?? null;
    // A subject can be removed only while it holds no books, so nothing is lost with it.
    if (data.delete === true) {
      const [used] = await deps.db.query('select id from public.kitaabs where fanni_id = $1 limit 1', [subject]);
      if (used) throw new HttpError(409, 'This subject still has books');
      await deps.db.query('delete from public.categories where id = $1 and tenant_id = $2', [subject, t]);
      return json({ data: { id: subject } });
    }
    const description = optionalText(data.description, 'Description', 2000);
    if (!cover && !name && !theme && data.description === undefined) throw new HttpError(422, 'Nothing to change');
    await deps.db.query(
      `update public.categories set name = coalesce($3, name), cover_key = coalesce($4, cover_key), theme = coalesce($5, theme),
         description = case when $6 then $7 else description end, updated_at = now() where id = $1 and tenant_id = $2`,
      [subject, t, name, cover, theme, data.description !== undefined, description]);
    return json({ data: { id: subject } });
  }

  // Notices every reader sees under Notifications.
  if (resource === 'notifications' && !id && req.method === 'POST') {
    const data = await body(req);
    const [row] = await deps.db.query(
      `insert into public.announcements (tenant_id, title, body, status, visibility, published_at, created_by)
       values ($1, $2, $3, 'published', 'public', now(), $4) returning id`,
      [t, text(data.title, 'Title', 1, 300), text(data.body ?? '', 'Text', 0, 20000), user.id]);
    return json({ data: row }, 201);
  }
  if (resource === 'notifications' && id && req.method === 'PATCH') {
    const data = await body(req);
    if (!STATUS.includes(data.status)) throw new HttpError(422, 'Invalid status');
    const rows = await deps.db.query(
      'update public.announcements set status = $3, updated_at = now() where id = $1 and tenant_id = $2 returning id',
      [uuid(id), t, data.status]);
    if (!rows.length) throw new HttpError(404, 'Not found');
    return json({ data: rows[0] });
  }

  if (req.method === 'POST' && !id) {
    const data = await body(req);
    if (resource === 'subjects') {
      const name = text(data.title, 'Name', 1, 200);
      const [row] = await deps.db.query(
        'insert into public.categories (tenant_id, name, slug) values ($1, $2, $3) returning id', [t, name, slug(name)]);
      return json({ data: row }, 201);
    }
    if (resource === 'books') {
      const subject = uuid(data.subject_id, 'subject');
      await owned(deps, 'categories', subject);
      const [row] = await deps.db.query(
        `insert into public.kitaabs (tenant_id, fanni_id, title, author, status, visibility, published_at, created_by)
         values ($1, $2, $3, $4, 'published', 'public', now(), $5) returning id`,
        [t, subject, text(data.title, 'Title', 1, 300), optionalText(data.author, 'Author', 200), user.id]);
      return json({ data: row }, 201);
    }
    if (resource === 'albums') {
      const [row] = await deps.db.query(
        `insert into public.albums (tenant_id, title, description, created_by) values ($1, $2, $3, $4) returning id`,
        [t, text(data.title, 'Title', 1, 300), optionalText(data.description, 'Description', 2000), user.id]);
      return json({ data: row }, 201);
    }
    // A photo is an uploaded image added to one album.
    if (resource === 'album-photos') {
      const album = uuid(data.album_id, 'album');
      await owned(deps, 'albums', album);
      const kind = data.kind === 'videos' ? 'videos' : 'images';
      const file = await fileKey(deps, data.media_key, kind);
      if (!file) throw new HttpError(422, 'Upload a file first');
      const [row] = await deps.db.query(
        `insert into public.album_photos (tenant_id, album_id, media_key, kind, caption, sort_order)
         values ($1, $2, $3, $4, $5, (select coalesce(max(sort_order), 0) + 1 from public.album_photos where album_id = $2)) returning id`,
        [t, album, file, kind, optionalText(data.caption, 'Caption', 300)]);
      return json({ data: row }, 201);
    }
  }

  if (resource === 'albums' && id && req.method === 'PATCH') {
    const album = uuid(id);
    await owned(deps, 'albums', album);
    const data = await body(req);
    const status = STATUS.includes(data.status) ? data.status : null;
    const cover = await fileKey(deps, data.cover_key, 'images');
    const title = data.title === undefined || data.title === '' ? null : text(data.title, 'Title', 1, 300);
    if (!status && !cover && !title) throw new HttpError(422, 'Nothing to change');
    await deps.db.query(
      `update public.albums set status = coalesce($3, status), cover_key = coalesce($4, cover_key), title = coalesce($5, title),
         updated_at = now() where id = $1 and tenant_id = $2`, [album, t, status, cover, title]);
    return json({ data: { id: album } });
  }

  // Removing a photo takes it out of the album; the file itself stays in storage.
  if (resource === 'album-photos' && id && req.method === 'PATCH') {
    const data = await body(req);
    if (data.delete !== true) throw new HttpError(422, 'Nothing to change');
    const rows = await deps.db.query(
      'delete from public.album_photos where id = $1 and tenant_id = $2 returning id', [uuid(id), t]);
    if (!rows.length) throw new HttpError(404, 'Not found');
    return json({ data: rows[0] });
  }

  throw new HttpError(404, 'Not found');
}
