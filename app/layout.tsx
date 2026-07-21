import type { Metadata, Viewport } from 'next';
import './globals.css';
import Providers from './providers';

export const metadata: Metadata = {
  metadataBase: new URL('https://sh-maxamednur.example.com'),
  title: {
    default: 'Sh. Maxamednur Ibrahim — Islamic Lecture Library',
    template: '%s | Sh. Maxamednur Ibrahim',
  },
  description:
    'Stream Islamic sciences, books (Kutub), and lessons (Casharro) from Sh. Maxamednur Ibrahim — Fiqi, Xadiis, Caqiido, Tafsiir, and more.',
  openGraph: {
    title: 'Sh. Maxamednur Ibrahim — Islamic Lecture Library',
    description:
      'Stream Islamic sciences, books, and lessons from Sh. Maxamednur Ibrahim.',
    type: 'website',
    siteName: 'Sh. Maxamednur Ibrahim',
  },
  icons: {
    icon: '/sheikh.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0a0916',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="so">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
