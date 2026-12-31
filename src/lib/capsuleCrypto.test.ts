import { describe, expect, it } from 'vitest';
import { bytesToHex, hexToBytes } from 'viem';
import {
  CAPSULE_ENVELOPE_OVERHEAD_BYTES,
  CAPSULE_ENVELOPE_VERSION,
  CapsuleCryptoError,
  decryptCapsuleMessage,
  encryptCapsuleMessage,
  getPassphraseStrength,
  getPassphraseValidationError,
  type CapsuleCryptoContext,
} from './capsuleCrypto';

const PASSPHRASE = 'correct horse battery staple';
const MESSAGE = 'On New Year’s Day 2027, I will finally learn to sail. 🚀\n\nNo excuses.';

const CONTEXT: CapsuleCryptoContext = {
  chainId: 84532,
  contractAddress: '0x1111111111111111111111111111111111111111',
  creator: '0x2222222222222222222222222222222222222222',
  name: 'My 2027 Capsule',
  unlockTime: 1_798_761_600n,
};

function expectCryptoError(code: string) {
  return expect.objectContaining({ name: 'CapsuleCryptoError', code });
}

describe('capsuleCrypto', () => {
  it('round trips UTF-8 messages and preserves exact whitespace', async () => {
    const message = `  ${MESSAGE}  `;
    const encrypted = await encryptCapsuleMessage(message, PASSPHRASE, CONTEXT);
    const decrypted = await decryptCapsuleMessage(encrypted, PASSPHRASE, CONTEXT);
    expect(decrypted).toBe(message);
  });

  it('produces a versioned binary envelope with random ciphertext each time', async () => {
    const first = await encryptCapsuleMessage(MESSAGE, PASSPHRASE, CONTEXT);
    const second = await encryptCapsuleMessage(MESSAGE, PASSPHRASE, CONTEXT);
    const bytes = hexToBytes(first);

    expect(bytes.length).toBe(
      CAPSULE_ENVELOPE_OVERHEAD_BYTES + new TextEncoder().encode(MESSAGE).length,
    );
    expect(bytesToHex(bytes.slice(0, 4))).toBe('0x4e595443');
    expect(bytes[4]).toBe(CAPSULE_ENVELOPE_VERSION);
    expect(first).not.toBe(second);
    expect(first).not.toContain(MESSAGE);
    expect(await decryptCapsuleMessage(second, PASSPHRASE, CONTEXT)).toBe(MESSAGE);
  });

  it('rejects a wrong passphrase', async () => {
    const encrypted = await encryptCapsuleMessage(MESSAGE, PASSPHRASE, CONTEXT);
    await expect(
      decryptCapsuleMessage(encrypted, 'this is the wrong passphrase', CONTEXT),
    ).rejects.toEqual(expectCryptoError('DECRYPTION_FAILED'));
  });

  it('rejects tampered ciphertext and wrapped keys', async () => {
    const encrypted = await encryptCapsuleMessage(MESSAGE, PASSPHRASE, CONTEXT);

    const tamperedPayload = hexToBytes(encrypted);
    tamperedPayload[tamperedPayload.length - 1] ^= 0x01;
    await expect(
      decryptCapsuleMessage(bytesToHex(tamperedPayload), PASSPHRASE, CONTEXT),
    ).rejects.toEqual(expectCryptoError('DECRYPTION_FAILED'));

    const tamperedWrappedKey = hexToBytes(encrypted);
    tamperedWrappedKey[60] ^= 0x01;
    await expect(
      decryptCapsuleMessage(bytesToHex(tamperedWrappedKey), PASSPHRASE, CONTEXT),
    ).rejects.toEqual(expectCryptoError('DECRYPTION_FAILED'));
  });

  it('rejects malformed, truncated, unsupported, and dangerous envelopes', async () => {
    const encrypted = await encryptCapsuleMessage(MESSAGE, PASSPHRASE, CONTEXT);
    const valid = hexToBytes(encrypted);

    await expect(decryptCapsuleMessage('0x1234', PASSPHRASE, CONTEXT)).rejects.toEqual(
      expectCryptoError('INVALID_ENVELOPE'),
    );

    const truncated = valid.slice(0, CAPSULE_ENVELOPE_OVERHEAD_BYTES - 1);
    await expect(
      decryptCapsuleMessage(bytesToHex(truncated), PASSPHRASE, CONTEXT),
    ).rejects.toEqual(expectCryptoError('INVALID_ENVELOPE'));

    const missingTagByte = valid.slice(0, valid.length - 1);
    await expect(
      decryptCapsuleMessage(bytesToHex(missingTagByte), PASSPHRASE, CONTEXT),
    ).rejects.toEqual(expectCryptoError('DECRYPTION_FAILED'));

    const wrongMagic = valid.slice();
    wrongMagic[0] = 0x00;
    await expect(
      decryptCapsuleMessage(bytesToHex(wrongMagic), PASSPHRASE, CONTEXT),
    ).rejects.toEqual(expectCryptoError('INVALID_ENVELOPE'));

    const unsupportedVersion = valid.slice();
    unsupportedVersion[4] = CAPSULE_ENVELOPE_VERSION + 1;
    await expect(
      decryptCapsuleMessage(bytesToHex(unsupportedVersion), PASSPHRASE, CONTEXT),
    ).rejects.toEqual(expectCryptoError('INVALID_ENVELOPE'));

    const hostileMemory = valid.slice();
    new DataView(hostileMemory.buffer).setUint32(6, 4_000_000_000, true);
    await expect(
      decryptCapsuleMessage(bytesToHex(hostileMemory), PASSPHRASE, CONTEXT),
    ).rejects.toEqual(expectCryptoError('INVALID_ENVELOPE'));
  });

  it('binds the chain, contract, creator, name, and unlock time into decryption', async () => {
    const encrypted = await encryptCapsuleMessage(MESSAGE, PASSPHRASE, CONTEXT);
    const variants: CapsuleCryptoContext[] = [
      { ...CONTEXT, chainId: 8453 },
      {
        ...CONTEXT,
        contractAddress: '0x3333333333333333333333333333333333333333',
      },
      { ...CONTEXT, creator: '0x4444444444444444444444444444444444444444' },
      { ...CONTEXT, name: 'My 2027 Capsule ' },
      { ...CONTEXT, unlockTime: BigInt(CONTEXT.unlockTime) + 1n },
    ];

    for (const variant of variants) {
      await expect(
        decryptCapsuleMessage(encrypted, PASSPHRASE, variant),
      ).rejects.toEqual(expectCryptoError('DECRYPTION_FAILED'));
    }
  });

  it('validates passphrases', () => {
    expect(getPassphraseValidationError('')).toMatch(/passphrase/i);
    expect(getPassphraseValidationError('short')).toMatch(/at least 12/);
    expect(getPassphraseValidationError('            ')).toMatch(/spaces/);
    expect(getPassphraseValidationError('a'.repeat(129))).toMatch(/at most 128/);
    expect(getPassphraseValidationError('twelve chars')).toBeNull();
    expect(getPassphraseValidationError('é'.repeat(12))).toBeNull();

    return expect(
      encryptCapsuleMessage(MESSAGE, 'short', CONTEXT),
    ).rejects.toEqual(expectCryptoError('INVALID_PASSPHRASE'));
  });

  it('rejects empty, oversized, and invalid inputs before deriving a key', async () => {
    await expect(encryptCapsuleMessage('', PASSPHRASE, CONTEXT)).rejects.toEqual(
      expectCryptoError('INVALID_MESSAGE'),
    );
    await expect(
      encryptCapsuleMessage('a'.repeat(16_384), PASSPHRASE, CONTEXT),
    ).rejects.toEqual(expectCryptoError('INVALID_MESSAGE'));
    await expect(
      encryptCapsuleMessage('hello', PASSPHRASE, { ...CONTEXT, contractAddress: '0x1234' }),
    ).rejects.toEqual(expectCryptoError('INVALID_CONTEXT'));
    await expect(
      encryptCapsuleMessage('hello', PASSPHRASE, { ...CONTEXT, chainId: 0 }),
    ).rejects.toEqual(expectCryptoError('INVALID_CONTEXT'));
    await expect(
      encryptCapsuleMessage('hello', PASSPHRASE, { ...CONTEXT, unlockTime: 0 }),
    ).rejects.toEqual(expectCryptoError('INVALID_CONTEXT'));
    await expect(
      encryptCapsuleMessage('hello', PASSPHRASE, { ...CONTEXT, name: 'é'.repeat(161) }),
    ).rejects.toEqual(expectCryptoError('INVALID_CONTEXT'));
  });

  it('gives passphrase strength guidance without pretending to be a guarantee', () => {
    expect(getPassphraseStrength('').score).toBe(0);
    expect(getPassphraseStrength('short').label).toBe('Too short');
    expect(getPassphraseStrength('aaaaaaaaaaaa').label).toBe('Fair');
    expect(getPassphraseStrength('correct horse battery staple').label).toBe('Strong');
    expect(getPassphraseStrength('Longer phrase with 42!').score).toBeGreaterThanOrEqual(2);
  });

  it('exposes a typed crypto error', () => {
    const error = new CapsuleCryptoError('INVALID_CONTEXT', 'bad context');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('CapsuleCryptoError');
    expect(error.code).toBe('INVALID_CONTEXT');
  });
});
