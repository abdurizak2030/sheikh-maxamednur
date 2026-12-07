/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // The app is always ink. 'class' stops NativeWind failing on web when the scheme is set.
  darkMode: 'class',
  theme: {
    extend: {
      colors: { ink: '#0A0916', deep: '#121021', card: '#181530', line: '#2A2547', accent: '#B248F2', green: '#EC4899', pink: '#EC4899', muted: '#9C99B3', good: '#7CE0B8' },
    },
  },
};
