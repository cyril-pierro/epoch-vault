import { describe, expect, it } from 'vitest';
import {
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MIN_UNLOCK_BUFFER_SECONDS,
} from '../config/constants';
import { toDateTimeLocalValue } from './time';
import {
  parseEthAmount,
  validateCapsuleDraft,
  type CapsuleDraft,
} from './validation';

const NOW_MS = new Date(2026, 11, 1, 12, 0, 0).getTime();

function validDraft(overrides: Partial<CapsuleDraft> = {}): CapsuleDraft {
  return {
    name: '  My 2027 Career Goals  ',
    message: '  Ship something meaningful.  ',
    unlockInput: toDateTimeLocalValue(new Date(NOW_MS + 3_600_000)),
    stake: '0.01',
    ...overrides,
  };
}

describe('parseEthAmount', () => {
  it('treats empty input as no stake', () => {
    expect(parseEthAmount('')).toEqual({ ok: true, wei: 0n });
    expect(parseEthAmount('   ')).toEqual({ ok: true, wei: 0n });
    expect(parseEthAmount('0')).toEqual({ ok: true, wei: 0n });
  });

  it('parses whole and fractional amounts including shorthand forms', () => {
    expect(parseEthAmount('1')).toEqual({ ok: true, wei: 1_000_000_000_000_000_000n });
    expect(parseEthAmount('0.01')).toEqual({ ok: true, wei: 10_000_000_000_000_000n });
    expect(parseEthAmount('.5')).toEqual({ ok: true, wei: 500_000_000_000_000_000n });
    expect(parseEthAmount('1.')).toEqual({ ok: true, wei: 1_000_000_000_000_000_000n });
    expect(parseEthAmount('0.123456789012345678')).toEqual({
      ok: true,
      wei: 123_456_789_012_345_678n,
    });
  });

  it('rejects malformed values and amounts with more than 18 decimals', () => {
    for (const bad of ['abc', '-1', '1,5', '.', '1.2.3', '1e3', '0x10']) {
      expect(parseEthAmount(bad).ok).toBe(false);
    }
    expect(parseEthAmount('0.1234567890123456789').ok).toBe(false);
  });
});

describe('validateCapsuleDraft', () => {
  it('returns parsed values for a valid draft and trims text fields', () => {
    const result = validateCapsuleDraft(validDraft(), NOW_MS);

    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      name: 'My 2027 Career Goals',
      message: 'Ship something meaningful.',
      unlockTime: Math.floor((NOW_MS + 3_600_000) / 1000),
      stakeWei: 10_000_000_000_000_000n,
    });
  });

  it('allows an empty stake', () => {
    const result = validateCapsuleDraft(validDraft({ stake: '' }), NOW_MS);
    expect(result.errors).toEqual({});
    expect(result.values?.stakeWei).toBe(0n);
  });

  it('accepts the default January 1, 2027 unlock time', () => {
    const result = validateCapsuleDraft(
      validDraft({ unlockInput: '2027-01-01T00:00:00' }),
      NOW_MS,
    );
    expect(result.errors).toEqual({});
    expect(result.values?.unlockTime).toBe(
      Math.floor(new Date(2027, 0, 1, 0, 0, 0).getTime() / 1000),
    );
  });

  it('rejects empty or whitespace-only names and messages', () => {
    const result = validateCapsuleDraft(validDraft({ name: '   ', message: '\n\t ' }), NOW_MS);
    expect(result.values).toBeNull();
    expect(result.errors.name).toMatch(/name/i);
    expect(result.errors.message).toMatch(/message/i);
  });

  it('enforces maximum text lengths', () => {
    const longName = validateCapsuleDraft(
      validDraft({ name: 'a'.repeat(MAX_NAME_LENGTH + 1) }),
      NOW_MS,
    );
    expect(longName.values).toBeNull();
    expect(longName.errors.name).toBeDefined();

    const longMessage = validateCapsuleDraft(
      validDraft({ message: 'b'.repeat(MAX_MESSAGE_LENGTH + 1) }),
      NOW_MS,
    );
    expect(longMessage.values).toBeNull();
    expect(longMessage.errors.message).toBeDefined();

    const atLimit = validateCapsuleDraft(
      validDraft({
        name: 'a'.repeat(MAX_NAME_LENGTH),
        message: 'b'.repeat(MAX_MESSAGE_LENGTH),
      }),
      NOW_MS,
    );
    expect(atLimit.errors).toEqual({});
  });

  it('rejects missing, malformed, past, and too-soon unlock times', () => {
    for (const unlockInput of ['', 'not-a-date']) {
      const result = validateCapsuleDraft(validDraft({ unlockInput }), NOW_MS);
      expect(result.values).toBeNull();
      expect(result.errors.unlockInput).toMatch(/valid unlock date/i);
    }

    const past = validateCapsuleDraft(
      validDraft({ unlockInput: toDateTimeLocalValue(new Date(NOW_MS - 1_000)) }),
      NOW_MS,
    );
    expect(past.errors.unlockInput).toMatch(/future/i);

    const tooSoon = validateCapsuleDraft(
      validDraft({
        unlockInput: toDateTimeLocalValue(new Date(NOW_MS + (MIN_UNLOCK_BUFFER_SECONDS - 1) * 1000)),
      }),
      NOW_MS,
    );
    expect(tooSoon.errors.unlockInput).toMatch(/at least/i);

    const atBuffer = validateCapsuleDraft(
      validDraft({ unlockInput: toDateTimeLocalValue(new Date(NOW_MS + MIN_UNLOCK_BUFFER_SECONDS * 1000)) }),
      NOW_MS,
    );
    expect(atBuffer.errors).toEqual({});
  });

  it('surfaces stake parsing errors', () => {
    const result = validateCapsuleDraft(validDraft({ stake: 'not-eth' }), NOW_MS);
    expect(result.values).toBeNull();
    expect(result.errors.stake).toBeDefined();
  });
});
