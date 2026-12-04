// Tantangan Harian — one new mission every day, the same for every player.
// The date picks the seed, the seed picks the target, and the best score and
// the win streak for that date live in this browser only. Nothing here touches
// the DOM: main.js owns the storage, the run and the screens, and the pure
// parts below are unit-tested from tests/logic.mjs.
import { createRandom } from './random.js';

/** Bonus score for finishing a daily run, added to the run's own score. */
export const DAILY_BONUS = 150;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const WORLDS = ['Aruna', 'Bima', 'Srikandi', 'Mahesa', 'Candra', 'Laras', 'Wisanggeni', 'Nara', 'Vayu', 'Tara'];

/** 'YYYY-MM-DD' in local time: the identity of one daily challenge. */
export function dailyKey(when) {
  const y = when.getFullYear();
  const m = String(when.getMonth() + 1).padStart(2, '0');
  const d = String(when.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** A short human label for a date, e.g. 'Jum, 5 Des 2026'. */
export function dailyLabel(when) {
  return `${WEEKDAYS[when.getDay()]}, ${when.getDate()} ${MONTHS[when.getMonth()]} ${when.getFullYear()}`;
}

/** The previous day's key ('YYYY-MM-DD'), for walking a win streak back. */
export function dailyPrevKey(key) {
  const [y, m, d] = key.split('-').map((n) => Number.parseInt(n, 10));
  const prev = new Date(y, m - 1, d - 1);
  return dailyKey(prev);
}

/** The day's seed: a 32-bit hash of its key, the same on every machine. */
export function dailySeed(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return h >>> 0;
}

/**
 * The day's target, drawn from the seed: chart 4-6 worlds and mine 30-60 ore
 * in a single run, starting from one focus world. The same seed always gives
 * the same target.
 */
export function dailyTarget(seed) {
  const rand = createRandom(seed);
  return {
    planets: 4 + Math.floor(rand() * 3),
    ore: 30 + 5 * Math.floor(rand() * 7),
    focus: WORLDS[Math.floor(rand() * WORLDS.length)],
  };
}

/** Everything one day's challenge needs: key, seed, target, focus and label. */
export function dailyBrief(key) {
  const seed = dailySeed(key);
  const target = dailyTarget(seed);
  const [y, m, d] = key.split('-').map((n) => Number.parseInt(n, 10));
  const when = new Date(y, m - 1, d);
  return {
    key,
    seed,
    planets: target.planets,
    ore: target.ore,
    focus: target.focus,
    bonus: DAILY_BONUS,
    label: dailyLabel(when),
  };
}

/** The day's goal as one sentence, for the title screen. */
export function dailyGoalText(brief) {
  return `Petakan ${brief.planets} dunia, kumpulkan ${brief.ore} bijih — mulai dari ${brief.focus}.`;
}

/** Time left until the next local midnight, as hours/minutes/seconds. */
export function dailyCountdown(when) {
  const next = new Date(when.getFullYear(), when.getMonth(), when.getDate() + 1);
  const left = Math.max(0, next - when);
  return {
    h: Math.floor(left / 3600000),
    m: Math.floor(left / 60000) % 60,
    s: Math.floor(left / 1000) % 60,
  };
}

/** A countdown as 'H:MM:SS', e.g. '7:23:11'. */
export function dailyClock(left) {
  const mm = String(left.m).padStart(2, '0');
  const ss = String(left.s).padStart(2, '0');
  return `${left.h}:${mm}:${ss}`;
}

/** Live progress of a daily run, read from the world's state. */
export function dailyProgress(state) {
  const found = (state.planets || []).filter((p) => p.discovered).length
    + (state.planetsOther || []).filter((p) => p.discovered).length;
  return { surveyed: found, ore: state.ship ? state.ship.ore : 0 };
}

/** Whether a run's progress meets the day's target. */
export function dailyComplete(progress, target) {
  return progress.surveyed >= target.planets && progress.ore >= target.ore;
}

/** One line of status for the log: what is done, what is left. */
export function dailySummary(brief, progress) {
  const worldsLeft = Math.max(0, brief.planets - progress.surveyed);
  const oreLeft = Math.max(0, brief.ore - progress.ore);
  if (worldsLeft === 0 && oreLeft === 0) return `Tantangan ${brief.label} selesai!`;
  if (worldsLeft === 0) return `Tantangan ${brief.label}: ${oreLeft} bijih lagi.`;
  if (oreLeft === 0) return `Tantangan ${brief.label}: ${worldsLeft} dunia lagi.`;
  return `Tantangan ${brief.label}: ${worldsLeft} dunia dan ${oreLeft} bijih lagi.`;
}

/** The storage key holding one day's best score. */
export function dailyBestKey(key) {
  return `astra-cartographer.daily-best:${key}`;
}

/** One day's best score from a storage-like object (0 when none). */
export function dailyBest(storage, key) {
  try {
    const n = Number(storage.getItem(dailyBestKey(key)));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

/** Remember a day's best score in a storage-like object. */
export function dailySaveBest(storage, key, score) {
  try {
    storage.setItem(dailyBestKey(key), String(Math.floor(score)));
  } catch {
    // Without storage the day's best is forgotten on reload.
  }
}

/** The storage key marking a day's challenge as finished. */
export function dailyDoneKey(key) {
  return `astra-cartographer.daily-done:${key}`;
}

/** Mark a day's challenge finished in a storage-like object. */
export function dailyMarkDone(storage, key) {
  try {
    storage.setItem(dailyDoneKey(key), '1');
  } catch {
    // Without storage the streak is forgotten on reload.
  }
}

/** Whether a day's challenge was finished (in this browser). */
export function dailyDone(storage, key) {
  try {
    return storage.getItem(dailyDoneKey(key)) === '1';
  } catch {
    return false;
  }
}

/**
 * The win streak: consecutive finished days ending today, or yesterday when
 * today is not finished yet (the streak is still alive until midnight).
 */
export function dailyStreak(storage, key) {
  let streak = 0;
  let cursor = dailyDone(storage, key) ? key : dailyPrevKey(key);
  while (dailyDone(storage, cursor)) {
    streak += 1;
    if (streak >= 365) break;
    cursor = dailyPrevKey(cursor);
  }
  return streak;
}
