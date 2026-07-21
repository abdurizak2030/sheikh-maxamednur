import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // All uploaded media now lives on Cloudinary (res.cloudinary.com), plus
    // we allow any https source since admins may also paste external image
    // URLs directly (e.g. a science's cover art or a book's PDF thumbnail).
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
    ],
  },
};

export default nextConfig;
