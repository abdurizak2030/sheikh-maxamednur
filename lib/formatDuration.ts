// Formats a duration in seconds as "MM:SS", or "H:MM:SS" once it reaches an hour.
// Returns null for anything that isn't a usable positive number, so callers can
// fall back gracefully instead of saving a nonsense value like "NaN:NaN".
export function formatDuration(totalSeconds: number | undefined | null): string | null {
  if (typeof totalSeconds !== 'number' || !Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return null;
  }

  const rounded = Math.round(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}
