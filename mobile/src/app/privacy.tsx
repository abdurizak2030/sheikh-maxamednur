/**
 * Privacy policy. Google Play needs a public address for it: https://sh-maxamednur.vercel.app/privacy
 * Keep it true to what the code does; update it when data handling changes.
 */
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

const SO = [
  ['Waxa aan ururino', 'Marka aad gasho: magacaaga, iimaylkaaga iyo (haddii aad Google isticmaasho) sawirka akoonkaaga Google. Waxa aad app-ka ku keydiso: jecelyada, liisaska, meesha aad ka joogsatay dhageysiga, iyo fariimaha aad u dirto maamulka.'],
  ['Sababta', 'Si aad u gasho, si xogtaadu ugu raacdo qalab kasta, iyo si maamulku uga jawaabo fariimahaaga. Xayeysiis ma jiro, xogtaadana lama iibiyo.'],
  ['Meesha lagu keydiyo', 'Neon (database iyo gelitaanka), Cloudflare R2 (codadka iyo kutubta), Vercel (website-ka iyo API-ga), Resend (iimaylada). Waxyaabaha aad soo dejiso iyo sawirka astaanta waxay ku jiraan qalabkaaga oo keliya.'],
  ['Tirtiridda', 'Waxaad akoonkaaga iyo xogtiisa ka tirtiri kartaa app-ka: Dejinta → Tirtir akoonka, ama https://sh-maxamednur.vercel.app/delete-account.'],
  ['La xiriir', 'Qaybta "Caawimo" ee app-ka ayaad noogu soo diri kartaa su\'aal.'],
];

const EN = [
  ['What we collect', 'When you sign in: your name, email and (with Google) your Google profile picture. What you save in the app: favorites, playlists, where you stopped listening, and messages you send to the administrators.'],
  ['Why', 'To sign you in, to keep your data across devices, and to answer your messages. There are no ads and your data is not sold.'],
  ['Where it is kept', 'Neon (database and sign-in), Cloudflare R2 (audio and books), Vercel (website and API), Resend (emails). Downloads and your profile photo stay on your device only.'],
  ['Deletion', 'You can delete your account and its data in the app: Settings → Delete account, or at https://sh-maxamednur.vercel.app/delete-account.'],
  ['Contact', 'Use "Help" in the app to send us a question.'],
];

export default function Privacy() {
  const { t, lang } = useI18n();
  const sections = lang === 'so' ? SO : EN;
  return (
    <Screen back narrow title={t.privacy}>
      {sections.map(([title, body]) => (
        <Card key={title}>
          <T className="font-bold text-accent">{title}</T>
          <T className="text-white">{body}</T>
        </Card>
      ))}
    </Screen>
  );
}
