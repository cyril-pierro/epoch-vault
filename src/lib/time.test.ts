import { describe, expect, it } from 'vitest';
import {
  createDefaultUnlockInput,
  createDemoUnlockInput,
  formatCompactCountdown,
  formatLocalDateTime,
  formatUtcDateTime,
  getCountdown,
  getNewYearCountdown,
  pad2,
  parseDateTimeLocalToUnixSeconds,
  toDateTimeLocalValue,
  unlockTimeToMs,
} from './time';
import { NEW_YEAR_TARGET_MS, NEW_YEAR_TARGET_SECONDS } from '../config/constants';

describe('getCountdown', () => {
  it('breaks remaining time into days, hours, minutes, and seconds', () => {
    const now = 1_800_000_000_000;
    const target = now + ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000;
    const parts = getCountdown(target, now);

    expect(parts).toMatchObject({
      days: 2,
      hours: 3,
      minutes: 4,
      seconds: 5,
      totalSeconds: 2 * 86_400 + 3 * 3_600 + 4 * 60 + 5,
      isComplete: false,
    });
  });

  it('rounds partial seconds up while the target is still in the future', () => {
    const now = 1_000_000;
    expect(getCountdown(now + 1, now)).toMatchObject({ totalSeconds: 1, isComplete: false });
    expect(getCountdown(now + 499, now)).toMatchObject({ totalSeconds: 1, isComplete: false });
    expect(getCountdown(now + 1_001, now)).toMatchObject({ totalSeconds: 2, isComplete: false });
  });

  it('reports completion at and after the target time', () => {
    expect(getCountdown(1_000, 1_000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
      isComplete: true,
    });
    expect(getCountdown(1_000, 5_000)).toMatchObject({ totalSeconds: 0, isComplete: true });
  });
});

describe('formatCompactCountdown', () => {
  it('shows every unit from days down to seconds when needed', () => {
    const parts = getCountdown(
      Date.UTC(2027, 0, 1) + ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000,
      Date.UTC(2027, 0, 1),
    );
    expect(formatCompactCountdown(parts)).toBe('2d 03h 04m 05s');
  });

  it('omits leading zero units and keeps seconds visible', () => {
    const base = Date.UTC(2027, 0, 1);
    expect(formatCompactCountdown(getCountdown(base + (3 * 3600 + 4 * 60 + 5) * 1000, base))).toBe(
      '03h 04m 05s',
    );
    expect(formatCompactCountdown(getCountdown(base + (4 * 60 + 5) * 1000, base))).toBe('04m 05s');
    expect(formatCompactCountdown(getCountdown(base + 5_000, base))).toBe('05s');
    expect(formatCompactCountdown(getCountdown(base, base))).toBe('00s');
  });
});

describe('datetime-local helpers', () => {
  it('pads values to two digits', () => {
    expect(pad2(0)).toBe('00');
    expect(pad2(7)).toBe('07');
    expect(pad2(42)).toBe('42');
  });

  it('round-trips a local date through the picker format', () => {
    const date = new Date(2027, 6, 4, 9, 5, 3);
    const value = toDateTimeLocalValue(date);

    expect(value).toBe('2027-07-04T09:05:03');
    expect(parseDateTimeLocalToUnixSeconds(value)).toBe(Math.floor(date.getTime() / 1000));
  });

  it('returns null for empty or invalid picker values', () => {
    expect(parseDateTimeLocalToUnixSeconds('')).toBeNull();
    expect(parseDateTimeLocalToUnixSeconds('not-a-date')).toBeNull();
  });

  it('defaults the picker to January 1 two years ahead at local midnight', () => {
    expect(createDefaultUnlockInput(new Date(2026, 11, 30, 12, 30))).toBe(
      '2028-01-01T00:00:00',
    );
    expect(createDefaultUnlockInput(new Date(2027, 0, 1, 0, 0))).toBe(
      '2029-01-01T00:00:00',
    );
  });

  it('builds a demo lock exactly 60 seconds after the supplied time', () => {
    const now = new Date(2027, 11, 31, 23, 59, 0).getTime();
    const input = createDemoUnlockInput(now);
    expect(parseDateTimeLocalToUnixSeconds(input)).toBe(Math.floor((now + 60_000) / 1000));
  });
});

describe('display and conversion helpers', () => {
  it('formats the global target in UTC', () => {
    expect(NEW_YEAR_TARGET_SECONDS).toBe(1_798_761_600);
    expect(formatUtcDateTime(NEW_YEAR_TARGET_SECONDS)).toBe('2027-01-01 00:00 UTC');
  });

  it('formats a local date and time with and without seconds', () => {
    const localMidnight = Math.floor(new Date(2027, 0, 1, 0, 0, 0).getTime() / 1000);
    expect(formatLocalDateTime(localMidnight)).toContain('2027');
    expect(formatLocalDateTime(localMidnight)).toContain('00:00:00');
    expect(formatLocalDateTime(localMidnight, { seconds: false })).toContain('00:00');
    expect(formatLocalDateTime(localMidnight, { seconds: false })).not.toContain('00:00:00');
  });

  it('counts down to January 1, 2027 UTC', () => {
    const oneMinuteBefore = NEW_YEAR_TARGET_MS - 60_000;
    const parts = getNewYearCountdown(oneMinuteBefore);
    expect(parts).toMatchObject({ minutes: 1, seconds: 0, isComplete: false });
    expect(getNewYearCountdown(NEW_YEAR_TARGET_MS).isComplete).toBe(true);
  });

  it('converts on-chain timestamps to milliseconds and clamps absurd values', () => {
    expect(unlockTimeToMs(1_835_443_200n)).toBe(1_835_443_200_000);
    expect(unlockTimeToMs(2n ** 255n)).toBe(
      Math.floor(Number.MAX_SAFE_INTEGER / 1000) * 1000,
    );
  });
});
