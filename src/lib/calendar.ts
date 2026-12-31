const REMINDER_DURATION_SECONDS = 15 * 60;
const MAX_DATE_SECONDS = 8_640_000_000_000;
const encoder = new TextEncoder();

export interface ReminderCapsule {
  id: bigint;
  name: string;
  unlockTime: bigint;
}

export interface BuildCapsuleReminderOptions {
  nowMs?: number;
  appUrl?: string;
  uidDomain?: string;
}

/**
 * Turn a capsule's public metadata into a downloadable calendar reminder.
 * The file never contains the encrypted payload, plaintext, or passphrase.
 */
export function buildCapsuleReminderIcs(
  capsule: ReminderCapsule,
  options: BuildCapsuleReminderOptions = {},
): string {
  const startSeconds = capsule.unlockTime;
  const endSeconds = startSeconds + BigInt(REMINDER_DURATION_SECONDS);
  if (startSeconds <= 0n || endSeconds > BigInt(MAX_DATE_SECONDS)) {
    throw new RangeError('The capsule unlock time is outside the calendar date range.');
  }

  const nowMs = options.nowMs ?? Date.now();
  const stampSeconds = Math.floor(nowMs / 1000);
  if (!Number.isFinite(nowMs) || stampSeconds <= 0 || stampSeconds > MAX_DATE_SECONDS) {
    throw new RangeError('The current time is outside the calendar date range.');
  }

  const uidDomain =
    options.uidDomain ??
    (typeof window !== 'undefined' && window.location.hostname
      ? window.location.hostname
      : 'new-year-time-capsule.local');
  const appUrl =
    options.appUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '');
  const safeAppUrl = appUrl.replace(/[\r\n]/g, '');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//New Year Time Capsule//Encrypted Capsules 1.0//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:time-capsule-${capsule.id.toString()}@${uidDomain}`,
    `DTSTAMP:${formatIcsUtc(stampSeconds)}`,
    `DTSTART:${formatIcsUtc(Number(startSeconds))}`,
    `DTEND:${formatIcsUtc(Number(endSeconds))}`,
    `SUMMARY:${escapeIcsText(`Time capsule unlocks: ${capsule.name}`)}`,
    `DESCRIPTION:${escapeIcsText(
      'Your encrypted time capsule is ready to open on Base Sepolia. Open it on-chain, then decrypt the message with your passphrase.',
    )}`,
  ];

  if (safeAppUrl) lines.push(`URL:${safeAppUrl}#capsules`);

  lines.push(
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT15M',
    'DESCRIPTION:Time capsule unlocks in 15 minutes',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  );

  return `${lines.flatMap(foldIcsLine).join('\r\n')}\r\n`;
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function downloadCapsuleReminderIcs(
  capsule: ReminderCapsule,
  options: BuildCapsuleReminderOptions = {},
): void {
  const ics = buildCapsuleReminderIcs(capsule, options);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `time-capsule-${capsule.id.toString()}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatIcsUtc(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('The calendar timestamp is invalid.');
  }
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/** RFC 5545: content lines are limited to 75 octets, with folded lines starting with a space. */
function foldIcsLine(line: string): string[] {
  const lines: string[] = [];
  let current = '';
  let currentOctets = 0;
  let prefix = '';

  for (const character of line) {
    const octets = encoder.encode(character).length;
    const limit = prefix ? 74 : 75;
    if (current.length > 0 && currentOctets + octets > limit) {
      lines.push(`${prefix}${current}`);
      prefix = ' ';
      current = '';
      currentOctets = 0;
    }
    current += character;
    currentOctets += octets;
  }

  lines.push(`${prefix}${current}`);
  return lines;
}
