/** Moods 4 (tired) and 5 (overwhelmed) are the heavy ones. */
const HEAVY = 4;
/** Look back this many days, including today. */
const WINDOW_DAYS = 4;
/** How many of those days need to have felt heavy. */
const HEAVY_DAYS = 3;

/**
 * Whether to gently offer support: today feels heavy, and most of the last few days did too.
 * Based only on moods the person chose; it never guesses at anything more serious.
 */
export function needsGentleSupport(moods: { day: string; mood: number }[], recentDays: string[]): boolean {
  const window = recentDays.slice(-WINDOW_DAYS);
  const today = window[window.length - 1];
  const byDay = new Map(moods.map((m) => [m.day, m.mood]));
  if ((byDay.get(today) ?? 0) < HEAVY) return false;
  return window.filter((d) => (byDay.get(d) ?? 0) >= HEAVY).length >= HEAVY_DAYS;
}
