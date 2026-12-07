// Writes the email templates as HTML files, for review and for the Supabase dashboard.
import { mkdirSync, writeFileSync } from 'node:fs';

import { layout, reportReceivedEmail, reportReplyEmail, welcomeEmail } from '../src/server/emails.ts';

const dir = new URL('../../email-templates/', import.meta.url);
mkdirSync(dir, { recursive: true });
const link = '{{ .ConfirmationURL }}';
const files = {
  'welcome.html': welcomeEmail('Axmed', 'https://example.com').html,
  'report-received.html': reportReceivedEmail('Cod aan shaqayn').html,
  'report-reply.html': reportReplyEmail('Cod aan shaqayn', 'Waa la hagaajiyay.').html,
  'supabase-confirm-signup.html': layout('Xaqiiji akoonkaaga', [
    'Riix badhanka hoose si aad u xaqiijiso email-kaaga.', 'Confirm your email to finish creating your account.',
  ], { label: 'Xaqiiji', url: link }),
  'supabase-reset-password.html': layout('Beddel furaha sirta', [
    'Riix badhanka si aad u dejiso fure cusub. Haddii aadan codsan, iska daa.',
    'Set a new password. If you did not ask for this, ignore the email.',
  ], { label: 'Fure cusub', url: link }),
};
for (const [name, html] of Object.entries(files)) writeFileSync(new URL(name, dir), html);
console.log(Object.keys(files).join('\n'));
