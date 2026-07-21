import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      // Raw Postgres rows (from `pg`) and catch-block errors are untyped by
      // nature throughout this codebase's mappers/route handlers — that's an
      // intentional, consistent pattern here, not an oversight to chase down
      // file by file.
      '@typescript-eslint/no-explicit-any': 'off',
      // Cover art, avatars, and gallery media are user-uploaded Cloudinary
      // URLs of arbitrary/unknown dimensions, so plain <img> (not next/image)
      // is the deliberate choice in those spots.
      '@next/next/no-img-element': 'off',
    },
  },
  {
    ignores: ['node_modules/**', '.next/**', 'out/**', 'build/**'],
  },
];

export default eslintConfig;
