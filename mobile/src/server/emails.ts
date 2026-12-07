/** Branded email templates. Pure functions so they can be tested and previewed. */
export type Mail = { subject: string; html: string; text: string };

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** One layout for every message: ink header, accent rule, plain readable body. */
export function layout(title: string, paragraphs: string[], button?: { label: string; url: string }): string {
  const p = paragraphs
    .map((x) => `<p style="margin:0 0 14px;line-height:1.7" dir="auto">${x}</p>`)
    .join('');
  const b = button
    ? `<p style="margin:24px 0 0"><a href="${escapeHtml(button.url)}" style="background:#FFD02F;color:#061B49;text-decoration:none;font-weight:bold;padding:12px 28px;border-radius:999px;display:inline-block">${escapeHtml(button.label)}</a></p>`
    : '';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#EEF1F8;font-family:Segoe UI,Tahoma,Arial,sans-serif;color:#10213F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:16px;overflow:hidden">
<tr><td align="center" style="background:#061B49;padding:28px 16px;border-bottom:4px solid #FFD02F">
<div style="color:#FFD02F;font-size:26px;font-weight:bold;letter-spacing:2px">SH MAXAMEDNUR</div>
<div style="color:#FFFFFF;font-size:16px" dir="rtl" lang="ar">تطبيق الشيخ محمد نور إبراهيم</div></td></tr>
<tr><td style="padding:28px 24px;font-size:15px">
<h1 style="margin:0 0 18px;font-size:20px;color:#073B91" dir="auto">${escapeHtml(title)}</h1>${p}${b}</td></tr>
<tr><td align="center" style="padding:16px;background:#F5F7FC;color:#5B6785;font-size:12px">SH MAXAMEDNUR · Sheikh Maxamednur Ibrahim</td></tr>
</table></td></tr></table></body></html>`;
}

function mail(subject: string, title: string, lines: string[], button?: { label: string; url: string }): Mail {
  return {
    subject,
    html: layout(title, lines.map(escapeHtml), button),
    text: [title, ...lines, button ? `${button.label}: ${button.url}` : '', 'SH MAXAMEDNUR'].filter(Boolean).join('\n\n'),
  };
}

export const welcomeEmail = (name: string | null, siteUrl: string): Mail =>
  mail(
    'Ku soo dhawoow SH MAXAMEDNUR',
    name ? `Ku soo dhawoow, ${name}` : 'Ku soo dhawoow',
    [
      'السلام عليكم ورحمة الله وبركاته',
      'Akoonkaaga waa la sameeyay. Waxaad hadda dhegaysan kartaa duruusta, akhrisan kartaa kutubta, soona dejisan kartaa.',
      'Your account is ready. You can listen to lessons, read the books and download them.',
    ],
    siteUrl ? { label: 'Fur SH MAXAMEDNUR', url: siteUrl } : undefined,
  );

export const reportReceivedEmail = (subject: string): Mail =>
  mail('Waan helnay fariintaada', 'Fariintaada waa la helay', [
    `Mawduuca: ${subject}`,
    'Maamulka ayaa dib kuugu soo jawaabi doona.',
    'We received your message and the administrator will reply.',
  ]);

export const reportReplyEmail = (subject: string, reply: string): Mail =>
  mail('Jawaab ka timid maamulka SH MAXAMEDNUR', 'Jawaab cusub', [`Mawduuca: ${subject}`, reply]);

export const adminReportEmail = (kind: string, subject: string, siteUrl: string): Mail =>
  mail(
    `New ${kind}: ${subject}`,
    `New ${kind}`,
    [subject, 'Open the admin area to read and answer it.'],
    siteUrl ? { label: 'Open admin', url: `${siteUrl}/admin` } : undefined,
  );
