/** Public content reads: subjects, books, lessons, videos, albums and notices. */
import { json, uuid, HttpError, type Deps, type Row } from './core.ts';

const LIVE = `status = 'published' and visibility = 'public'`;

async function signed(deps: Deps, rows: Row[], fields: Record<string, string>): Promise<Row[]> {
  return Promise.all(
    rows.map(async (r) => {
      const out = { ...r };
      for (const [keyColumn, urlField] of Object.entries(fields)) {
        const key = r[keyColumn];
        out[urlField] = key ? await deps.sign(key, 'GET') : null;
        delete out[keyColumn];
      }
      return out;
    }),
  );
}

// A lesson shows its own PDF; otherwise pages of its book's PDF.
const LESSON = `select c.*, coalesce(c.pdf_key, k.pdf_key) as doc_key,
    json_build_object('id', k.id, 'title', k.title, 'title_ar', k.title_ar, 'title_so', k.title_so) as kitaab
  from public.cashirs c join public.kitaabs k on k.id = c.kitaab_id
  where c.tenant_id = $1 and c.status = 'published' and c.visibility = 'public'
    and k.status = 'published' and k.visibility = 'public'`;

const lessonFields = { audio_key: 'audio_url', video_key: 'video_url', cover_key: 'cover_url', doc_key: 'pdf_url' };

function clean(rows: Row[]) {
  return rows.map(({ pdf_key, transcript, created_by, ...r }) => r);
}

export async function content(deps: Deps, path: string[], url: URL): Promise<Response | null> {
  const [resource, id, extra] = path;
  if (extra) return null;
  const t = deps.tenantId;
  const list = (data: Row[]) => json({ data, page: 1, pageSize: data.length, total: data.length });
  const filter = (name: string) => {
    const v = url.searchParams.get(name);
    return v ? uuid(v, name) : null;
  };

  if (resource === 'albums' && id) {
    const [album] = await deps.db.query(
      `select id, title, description, published_at from public.albums
        where id = $1 and tenant_id = $2 and status = 'published'`, [uuid(id), t]);
    if (!album) throw new HttpError(404, 'Not found');
    const photos = await deps.db.query(
      'select id, kind, media_key, caption from public.album_photos where album_id = $1 and tenant_id = $2 order by sort_order, created_at',
      [album.id, t]);
    return json({ data: { ...album, photos: await signed(deps, photos, { media_key: 'url' }) } });
  }

  if (resource === 'cashirs') {
    if (id) {
      const rows = await deps.db.query(`${LESSON} and c.id = $2`, [t, uuid(id)]);
      if (!rows.length) throw new HttpError(404, 'Not found');
      return json({ data: clean(await signed(deps, rows, lessonFields))[0] });
    }
    const rows = await deps.db.query(
      `${LESSON} and ($2::uuid is null or c.kitaab_id = $2) order by c.sort_order, c.published_at`,
      [t, filter('kitaab')],
    );
    return list(clean(await signed(deps, rows, lessonFields)));
  }
  if (id) return null;

  switch (resource) {
    case 'config': {
      const [tenant] = await deps.db.query(
        'select id, name, name_ar, slug, profile_image_url from public.tenants where id = $1', [t]);
      return json({ tenant });
    }
    case 'categories': {
      const rows = await deps.db.query(
        `select s.id, s.name, s.name_ar, s.name_so, s.description, s.sort_order, s.cover_key, s.theme,
           json_build_array(json_build_object('count',
             (select count(*)::int from public.kitaabs k where k.fanni_id = s.id and k.status = 'published' and k.visibility = 'public'))) as kitaabs
         from public.categories s where s.tenant_id = $1 order by s.sort_order, s.name`, [t]);
      return list(await signed(deps, rows, { cover_key: 'cover_url' }));
    }
    case 'kitaabs': {
      const rows = await deps.db.query(
        `select k.id, k.fanni_id, k.title, k.title_ar, k.title_so, k.author, k.description, k.published_at, k.cover_key, k.pdf_key,
           json_build_array(json_build_object('count',
             (select count(*)::int from public.cashirs c where c.kitaab_id = k.id and c.status = 'published' and c.visibility = 'public'))) as cashirs
         from public.kitaabs k where k.tenant_id = $1 and k.${LIVE.replace(' and ', ' and k.')}
           and ($2::uuid is null or k.fanni_id = $2) order by k.sort_order, k.title`, [t, filter('fanni')]);
      return list(await signed(deps, rows, { cover_key: 'cover_url', pdf_key: 'pdf_url' }));
    }
    case 'video-playlists': {
      const rows = await deps.db.query(
        `select id, category_id, title, sort_order from public.video_playlists
         where tenant_id = $1 and status = 'published' order by sort_order, title`, [t]);
      return list(rows);
    }
    case 'video-lessons': {
      const rows = await deps.db.query(
        `select id, category_id, playlist_id, title, title_ar, description, external_url, duration_seconds, published_at, media_key, cover_key
         from public.video_lessons where tenant_id = $1 and ${LIVE} order by published_at desc`, [t]);
      return list(await signed(deps, rows, { media_key: 'media_url', cover_key: 'cover_url' }));
    }
    case 'albums': {
      // The cover is the chosen image, else the album's first photo.
      const rows = await deps.db.query(
        `select a.id, a.title, a.description, a.published_at,
           coalesce(a.cover_key, (select p.media_key from public.album_photos p where p.album_id = a.id and p.kind = 'images' order by p.sort_order, p.created_at limit 1)) as cover_key,
           (select count(*)::int from public.album_photos p where p.album_id = a.id) as photo_count
         from public.albums a where a.tenant_id = $1 and a.status = 'published' order by a.sort_order, a.published_at desc`, [t]);
      return list(await signed(deps, rows, { cover_key: 'cover_url' }));
    }
    case 'announcements': {
      const rows = await deps.db.query(
        `select id, title, body, published_at from public.announcements where tenant_id = $1 and ${LIVE}
           and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
         order by published_at desc`, [t]);
      return list(rows);
    }
    default:
      return null;
  }
}
