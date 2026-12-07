import { admin } from './admin.ts';
import { content } from './content.ts';
import { library } from './library.ts';
import { join } from './member.ts';
import {
  HttpError, body, isStaff, json, requireStaff, requireUser, text, uuid, type Deps, type User,
} from './core.ts';
import { adminReportEmail, reportReceivedEmail, reportReplyEmail, welcomeEmail, type Mail } from './emails.ts';

const WELCOME_TITLE = 'Ku soo dhawoow SH MAXAMEDNUR · مرحباً بك';
const WELCOME_BODY =
  'Akoonkaaga waa la sameeyay. Halkan waxaad ka heli doontaa duruusta Sheekh Maxamednuur Ibraahim: fanniyada, kutubta iyo casharrada. ' +
  'Your account is ready: the lessons of Sheikh Maxamednur Ibrahim in one place.';

/** Sends once per dedupe key and records the result without storing the address. */
export async function deliver(deps: Deps, kind: 'welcome' | 'admin_notice', key: string, to: string, mail: Mail) {
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(to.toLowerCase()))),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('');
  // A failed send may be retried; a queued or sent one may not.
  const claimed = await deps.db.query(
    `insert into public.email_logs (tenant_id, kind, locale, recipient_hash, recipient_domain, dedupe_key, status)
     values ($1, $2, 'so', $3, $4, $5, 'queued')
     on conflict (dedupe_key) do update set status = 'queued' where email_logs.status = 'failed'
     returning id`,
    [deps.tenantId, kind, hash, to.split('@')[1] ?? '', key],
  );
  if (!claimed.length) return;
  let provider: string | null = null;
  try {
    provider = await deps.send(to, mail.subject, mail.html, mail.text);
  } catch {
    provider = null;
  }
  await deps.db.query(
    `update public.email_logs set status = $2, provider_id = $3, sent_at = case when $2 = 'sent' then now() end where id = $1`,
    [claimed[0].id, provider ? 'sent' : 'failed', provider],
  );
}

async function reports(deps: Deps, req: Request, id?: string): Promise<Response> {
  if (req.method === 'GET' && !id) {
    const user = await requireUser(deps, req);
    const all = new URL(req.url).searchParams.get('all') === '1';
    if (all && !(await isStaff(deps, user.id))) throw new HttpError(403, 'Administrators only');
    const rows = await deps.db.query(
      `select r.id, r.kind, r.subject, r.message, r.status, r.reply, r.created_at, r.replied_at,
              case when $3 then p.full_name end as from_name
         from public.reports r join public.profiles p on p.id = r.user_id
        where r.tenant_id = $1 and ($3 or r.user_id = $2)
        order by r.created_at desc limit 200`,
      [deps.tenantId, user.id, all],
    );
    return json({ data: rows });
  }
  if (req.method === 'POST' && !id) {
    const user = await requireUser(deps, req);
    const data = await body(req);
    const kind = ['report', 'question', 'issue'].includes(data.kind) ? (data.kind as string) : null;
    if (!kind) throw new HttpError(422, 'Choose report, question or issue');
    const subject = text(data.subject, 'Subject', 3, 150);
    const message = text(data.message, 'Message', 5, 4000);
    await join(deps, user);
    const [{ recent }] = await deps.db.query(
      `select count(*)::int as recent from public.reports where user_id = $1 and created_at > now() - interval '1 hour'`,
      [user.id],
    );
    if (recent >= 5) throw new HttpError(429, 'Too many messages. Try again later.');
    const [row] = await deps.db.query(
      `insert into public.reports (tenant_id, user_id, kind, subject, message) values ($1, $2, $3, $4, $5)
       returning id, kind, subject, status, created_at`,
      [deps.tenantId, user.id, kind, subject, message],
    );
    await deliver(deps, 'admin_notice', `report:${row.id}`, user.email, reportReceivedEmail(subject));
    const admins = await deps.db.query(
      `select a.email from private.auth_users a join public.platform_admins p on p.user_id = a.id where a.email is not null`,
    );
    for (const [i, a] of admins.entries()) {
      await deliver(deps, 'admin_notice', `report-admin:${row.id}:${i}`, a.email, adminReportEmail(kind, subject, deps.siteUrl));
    }
    return json({ data: row }, 201);
  }
  if (req.method === 'PATCH' && id) {
    const staff = await requireStaff(deps, req);
    const data = await body(req);
    const reply = data.reply === undefined ? null : text(data.reply, 'Reply', 2, 4000);
    const status = ['open', 'answered', 'closed'].includes(data.status) ? data.status : reply ? 'answered' : null;
    if (!status && !reply) throw new HttpError(422, 'Nothing to change');
    const [row] = await deps.db.query(
      `update public.reports set
         status = coalesce($3, status),
         reply = coalesce($4, reply),
         replied_by = case when $4::text is null then replied_by else $5::uuid end,
         replied_at = case when $4::text is null then replied_at else now() end
       where id = $1 and tenant_id = $2 returning id, user_id, subject, status, reply, replied_at`,
      [uuid(id), deps.tenantId, status, reply, staff.id],
    );
    if (!row) throw new HttpError(404, 'Not found');
    if (reply) {
      const [owner] = await deps.db.query('select email from private.auth_users where id = $1', [row.user_id]);
      if (owner?.email) {
        await deliver(deps, 'admin_notice', `reply:${row.id}:${new Date(row.replied_at).getTime()}`, owner.email,
          reportReplyEmail(row.subject, reply));
      }
    }
    return json({ data: { id: row.id, status: row.status, reply: row.reply } });
  }
  throw new HttpError(405, 'Method not allowed');
}

export async function handle(deps: Deps, req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/api\/v1\/?/, '').split('/').filter(Boolean);
    const [resource, id, extra] = path;

    if (resource === 'me' && !id && req.method === 'GET') {
      const user = await requireUser(deps, req);
      return json({ data: { id: user.id, email: user.email, name: user.name, staff: await isStaff(deps, user.id) } });
    }
    if (resource === 'me' && id === 'delete' && req.method === 'POST') {
      // Google Play requires that people can delete their account from inside the app.
      const user = await requireUser(deps, req);
      const [admin] = await deps.db.query('select 1 from public.platform_admins where user_id = $1', [user.id]);
      if (admin) throw new HttpError(409, 'The main administrator account cannot be deleted here');
      // App data goes with the account (favorites, playlists, history, profile, reports); content
      // the person published stays, with the author left empty.
      await deps.db.query('delete from private.auth_users where id = $1', [user.id]);
      await deps.db.query('delete from neon_auth."user" where id = $1', [user.neonId ?? user.id]);
      return json({ data: { deleted: true } });
    }
    if (resource === 'auth' && id === 'join' && req.method === 'POST') {
      const user = await requireUser(deps, req);
      const created = await join(deps, user);
      if (created) {
        // A personal welcome under Notifications; the email goes too when email sending is set up.
        const [note] = await deps.db.query(
          `insert into public.notifications (tenant_id, title, body, kind, audience, status, sent_count, sent_at)
           values ($1, $2, $3, 'message', 'single', 'sent', 1, now()) returning id`,
          [deps.tenantId, WELCOME_TITLE, WELCOME_BODY]);
        await deps.db.query(
          'insert into public.notification_recipients (notification_id, tenant_id, user_id) values ($1, $2, $3) on conflict do nothing',
          [note.id, deps.tenantId, user.id]);
      }
      await deliver(deps, 'welcome', `welcome:${user.id}`, user.email, welcomeEmail(user.name, deps.siteUrl));
      return json({ data: { joined: true, created } });
    }
    if (resource === 'me' && id === 'notifications' && req.method === 'GET') {
      const user = await requireUser(deps, req);
      const rows = await deps.db.query(
        `select n.id, n.title, n.body, n.sent_at as published_at from public.notifications n
           join public.notification_recipients r on r.notification_id = n.id
          where r.user_id = $1 and n.tenant_id = $2 order by n.created_at desc limit 50`,
        [user.id, deps.tenantId]);
      return json({ data: rows });
    }
    if (resource === 'reports' && !extra) return await reports(deps, req, id);
    if (resource === 'admin') return await admin(deps, req, path.slice(1));
    if (resource === 'library') return await library(deps, req, path.slice(1));
    if (req.method === 'GET') {
      const res = await content(deps, path, url);
      if (res) return res;
    }
    throw new HttpError(404, 'Not found');
  } catch (e) {
    if (e instanceof HttpError) return json({ error: { message: e.message } }, e.status);
    // Never echo internal errors: they can contain connection details.
    console.error('API error', e instanceof Error ? e.name : 'unknown');
    return json({ error: { message: 'Server error' } }, 500);
  }
}
