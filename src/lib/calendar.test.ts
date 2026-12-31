import { describe, expect, it } from 'vitest';
import { buildCapsuleReminderIcs, escapeIcsText } from './calendar';

const CAPSULE = {
  id: 42n,
  name: 'My 2027 goals',
  unlockTime: BigInt(Date.UTC(2027, 0, 1, 0, 0, 0) / 1000),
};

describe('calendar reminders', () => {
  it('builds a calendar event at the capsule unlock time', () => {
    const ics = buildCapsuleReminderIcs(CAPSULE, {
      nowMs: Date.UTC(2026, 11, 31, 12, 0, 0),
      appUrl: 'https://capsules.example/app',
      uidDomain: 'capsules.example',
    });

    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('VERSION:2.0\r\n');
    expect(ics).toContain('UID:time-capsule-42@capsules.example\r\n');
    expect(ics).toContain('DTSTAMP:20261231T120000Z\r\n');
    expect(ics).toContain('DTSTART:20270101T000000Z\r\n');
    expect(ics).toContain('DTEND:20270101T001500Z\r\n');
    expect(ics).toContain('SUMMARY:Time capsule unlocks: My 2027 goals\r\n');
    expect(ics).toContain('URL:https://capsules.example/app#capsules\r\n');
    expect(ics).toContain('TRIGGER:-PT15M\r\n');
    expect(ics).toContain('END:VCALENDAR\r\n');
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });

  it('escapes calendar text and omits private capsule fields', () => {
    expect(escapeIcsText('Goals, plans; and \\ dreams\nnext line')).toBe(
      'Goals\\, plans\\; and \\\\ dreams\\nnext line',
    );

    const ics = buildCapsuleReminderIcs(
      { ...CAPSULE, name: 'Plan A, Plan B; secret?' },
      { nowMs: Date.UTC(2026, 11, 31, 12, 0, 0), uidDomain: 'example.test' },
    );
    expect(ics).toContain('Plan A\\, Plan B\\; secret?');
    expect(ics).not.toContain('passphrase:');
    expect(ics).not.toContain('On New Year');
  });

  it('folds long UTF-8 lines to 75 octets or fewer', () => {
    const ics = buildCapsuleReminderIcs(
      { ...CAPSULE, name: '🎉'.repeat(40) + ' a very long capsule title' },
      { nowMs: Date.UTC(2026, 11, 31, 12, 0, 0), uidDomain: 'example.test' },
    );

    expect(ics).toContain('\r\n ');
    const encoder = new TextEncoder();
    for (const line of ics.split('\r\n')) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('rejects unlock times outside the calendar date range', () => {
    expect(() =>
      buildCapsuleReminderIcs({ ...CAPSULE, unlockTime: 0n }, { nowMs: 1_800_000_000_000 }),
    ).toThrow(RangeError);
    expect(() =>
      buildCapsuleReminderIcs(
        { ...CAPSULE, unlockTime: 9_000_000_000_000n },
        { nowMs: 1_800_000_000_000 },
      ),
    ).toThrow(RangeError);
  });
});
