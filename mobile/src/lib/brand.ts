/**
 * SH MAXAMEDNUR colours: the night-violet look of the original website, purple to pink.
 * Screens use these roles, never raw hex values.
 */
export const colors = {
  ink: '#0A0916', // page background
  deep: '#121021', // side bar and darkest panels
  card: '#181530', // cards and rows
  line: '#2A2547', // borders
  accent: '#B248F2', // purple: actions, current tab, headings
  green: '#EC4899', // pink: progress and highlights (name kept for older screens)
  pink: '#EC4899',
  white: '#FFFFFF',
  muted: '#9C99B3',
  good: '#7CE0B8',
  bad: '#FF9B9B',
};

/** The purple-to-pink gradient of buttons, the active tab and artwork. */
export const gradient = ['#8B5CF6', '#EC4899'] as const;

/** Colour pairs a subject (fanni) can wear, as on the old website. */
export const themes = {
  violet: ['#8B5CF6', '#6D28D9'],
  pink: ['#EC4899', '#BE185D'],
  blue: ['#3B82F6', '#1D4ED8'],
  teal: ['#14B8A6', '#0F766E'],
  amber: ['#F59E0B', '#B45309'],
  rose: ['#F43F5E', '#BE123C'],
} as const;
export type Theme = keyof typeof themes;
export const themeOf = (name: string | null | undefined, i = 0): readonly [string, string] =>
  themes[(name as Theme) in themes ? (name as Theme) : (Object.keys(themes)[i % 6] as Theme)];
