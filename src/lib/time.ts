import { DEMO_LOCK_SECONDS, NEW_YEAR_TARGET_MS } from '../config/constants';

export { NEW_YEAR_TARGET_SECONDS } from '../config/constants';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Whole seconds remaining, rounded up so the display reads 00:01 until the target is reached. */
  totalSeconds: number;
  isComplete: boolean;
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Break the remaining time between `nowMs` and `targetMs` into calendar-like units.
 * `isComplete` is driven by the raw millisecond comparison, so the UI never enables
 * an action before the real timestamp has passed.
 */
export function getCountdown(targetMs: number, nowMs: number): CountdownParts {
  const remainingMs = targetMs - nowMs;
  const isComplete = remainingMs <= 0;
  const totalSeconds = isComplete ? 0 : Math.ceil(remainingMs / 1000);

  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, totalSeconds, isComplete };
}

/** Compact "367d 04h 21m 09s" style label used on locked capsule cards. */
export function formatCompactCountdown(parts: CountdownParts): string {
  if (parts.isComplete) return '00s';

  const segments: string[] = [];
  if (parts.days > 0) segments.push(`${parts.days}d`);
  if (parts.days > 0 || parts.hours > 0) segments.push(`${pad2(parts.hours)}h`);
  if (parts.days > 0 || parts.hours > 0 || parts.minutes > 0) {
    segments.push(`${pad2(parts.minutes)}m`);
  }
  segments.push(`${pad2(parts.seconds)}s`);
  return segments.join(' ');
}

/** Convert a Date to the `YYYY-MM-DDTHH:mm:ss` format used by `<input type="datetime-local">`. */
export function toDateTimeLocalValue(date: Date): string {
  return [
    date.getFullYear(),
    pad2(date.getMonth() + 1),
    pad2(date.getDate()),
  ].join('-') + `T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

/** Parse a `datetime-local` value as local time and return Unix seconds, or null if invalid. */
export function parseDateTimeLocalToUnixSeconds(value: string): number | null {
  if (!value) return null;
  const milliseconds = new Date(value).getTime();
  if (!Number.isFinite(milliseconds)) return null;
  return Math.floor(milliseconds / 1000);
}

/** Default picker value: January 1 two years after the current year, at local midnight. */
export function createDefaultUnlockInput(now: Date = new Date()): string {
  return toDateTimeLocalValue(new Date(now.getFullYear() + 2, 0, 1, 0, 0, 0));
}

/** Picker value for the demo lock: 60 seconds from `nowMs`. */
export function createDemoUnlockInput(nowMs: number = Date.now()): string {
  return toDateTimeLocalValue(new Date(nowMs + DEMO_LOCK_SECONDS * 1000));
}

/** Human-friendly local date and time, e.g. "Jan 1, 2027, 00:00:00". */
export function formatLocalDateTime(
  unixSeconds: number,
  options: { seconds?: boolean } = {},
): string {
  const { seconds = true } = options;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...(seconds ? { second: '2-digit' as const } : {}),
    hourCycle: 'h23',
  }).format(new Date(unixSeconds * 1000));
}

/** Unambiguous UTC rendering, e.g. "2027-01-01 00:00 UTC". */
export function formatUtcDateTime(unixSeconds: number): string {
  return `${new Date(unixSeconds * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

/**
 * Convert an on-chain unlock timestamp to milliseconds for UI comparisons.
 * Capsule timestamps outside JavaScript's safe range are clamped, which keeps
 * the countdown math finite without affecting any realistic unlock date.
 */
export function unlockTimeToMs(unlockTime: bigint): number {
  const maxSeconds = BigInt(Math.floor(Number.MAX_SAFE_INTEGER / 1000));
  return Number(unlockTime > maxSeconds ? maxSeconds : unlockTime) * 1000;
}

export function getNewYearCountdown(nowMs: number): CountdownParts {
  return getCountdown(NEW_YEAR_TARGET_MS, nowMs);
}
