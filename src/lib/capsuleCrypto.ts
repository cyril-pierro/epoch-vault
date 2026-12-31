import { argon2id } from 'hash-wasm';
import {
  bytesToHex,
  hexToBytes,
  isAddress,
  toHex,
  type Address,
  type Hex,
} from 'viem';
import {
  MAX_CAPSULE_NAME_BYTES,
  MAX_ENCRYPTED_MESSAGE_BYTES,
  MAX_PASSPHRASE_LENGTH,
  MIN_PASSPHRASE_LENGTH,
} from '../config/constants';

/**
 * Binary envelope (all integers little-endian):
 *
 *   0..3     magic "NYTC"
 *   4        format version (1)
 *   5        flags (0)
 *   6..9     Argon2id memory in KiB (uint32)
 *   10..13   Argon2id iterations (uint32)
 *   14       Argon2id parallelism (uint8)
 *   15       reserved (0)
 *   16..31   random salt (16 bytes)
 *   32..43   random KEK nonce (12 bytes)
 *   44..91   wrapped data key: AES-GCM ciphertext (32 bytes) + tag (16 bytes)
 *   92..103  random payload nonce (12 bytes)
 *   104..    message ciphertext + tag (16 bytes)
 *
 * The passphrase is stretched with Argon2id into a 256-bit key-encryption key
 * (KEK). A random 256-bit data-encryption key (DEK) encrypts the message, and
 * the KEK wraps that DEK. The authenticated additional data binds the format
 * header, both nonces, chain, contract, creator, capsule name, and unlock time.
 */
export const CAPSULE_ENVELOPE_VERSION = 1;
export const CAPSULE_ENVELOPE_OVERHEAD_BYTES = 120;

export const ARGON2_MEMORY_KIB = 19_456;
export const ARGON2_ITERATIONS = 2;
export const ARGON2_PARALLELISM = 1;

const MIN_ARGON2_MEMORY_KIB = 8_192;
const MAX_ARGON2_MEMORY_KIB = 262_144;
const MAX_ARGON2_ITERATIONS = 10;
const MAX_ARGON2_PARALLELISM = 4;

const SALT_BYTES = 16;
const NONCE_BYTES = 12;
const KEY_BYTES = 32;
const TAG_BYTES = 16;
const WRAPPED_KEY_BYTES = KEY_BYTES + TAG_BYTES;

const MAGIC = new Uint8Array([0x4e, 0x59, 0x54, 0x43]);
const AAD_DOMAIN = new TextEncoder().encode('NYTC/AAD/v1');

const OFFSET_VERSION = 4;
const OFFSET_FLAGS = 5;
const OFFSET_MEMORY = 6;
const OFFSET_ITERATIONS = 10;
const OFFSET_PARALLELISM = 14;
const OFFSET_RESERVED = 15;
const OFFSET_SALT = 16;
const OFFSET_KEK_NONCE = 32;
const OFFSET_WRAPPED_KEY = 44;
const OFFSET_PAYLOAD_NONCE = 92;
const OFFSET_PAYLOAD = 104;
const AUTHENTICATED_HEADER_BYTES = OFFSET_WRAPPED_KEY;

const encoder = new TextEncoder();
const maxUint256 = (1n << 256n) - 1n;
const DECRYPTION_ERROR_MESSAGE =
  'Could not decrypt this capsule. Check the passphrase and make sure the capsule details are unchanged.';

export type CapsuleCryptoErrorCode =
  | 'INVALID_PASSPHRASE'
  | 'INVALID_CONTEXT'
  | 'INVALID_MESSAGE'
  | 'INVALID_ENVELOPE'
  | 'DECRYPTION_FAILED';

export class CapsuleCryptoError extends Error {
  readonly code: CapsuleCryptoErrorCode;

  constructor(code: CapsuleCryptoErrorCode, message: string) {
    super(message);
    this.name = 'CapsuleCryptoError';
    this.code = code;
  }
}

export interface CapsuleCryptoContext {
  chainId: number | bigint;
  contractAddress: Address | string;
  creator: Address | string;
  name: string;
  unlockTime: number | bigint;
}

interface NormalizedContext {
  chainId: bigint;
  contractAddress: Uint8Array;
  creator: Uint8Array;
  nameBytes: Uint8Array;
  unlockTime: bigint;
}

interface EnvelopeHeader {
  memoryKiB: number;
  iterations: number;
  parallelism: number;
  salt: Uint8Array;
  kekNonce: Uint8Array;
  wrappedKey: Uint8Array;
  payloadNonce: Uint8Array;
  authenticatedHeader: Uint8Array;
}

/** User-facing passphrase check shared by the create and unlock forms. */
export function getPassphraseValidationError(passphrase: string): string | null {
  const length = Array.from(passphrase).length;
  if (length === 0) return 'Create a passphrase to encrypt your message.';
  if (passphrase.trim().length === 0) return 'Your passphrase cannot be only spaces.';
  if (length < MIN_PASSPHRASE_LENGTH) {
    return `Use at least ${MIN_PASSPHRASE_LENGTH} characters.`;
  }
  if (length > MAX_PASSPHRASE_LENGTH) {
    return `Use at most ${MAX_PASSPHRASE_LENGTH} characters.`;
  }
  return null;
}

export interface PassphraseStrength {
  score: 0 | 1 | 2 | 3;
  label: string;
  hint: string;
}

/** Lightweight guidance only: length and variety, never a security guarantee. */
export function getPassphraseStrength(passphrase: string): PassphraseStrength {
  const length = Array.from(passphrase).length;
  if (length < MIN_PASSPHRASE_LENGTH) {
    return {
      score: 0,
      label: length === 0 ? 'Not set' : 'Too short',
      hint: 'Use at least 12 characters — a multi-word phrase works well.',
    };
  }

  const characterClasses = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) =>
    pattern.test(passphrase),
  ).length;
  const words = passphrase
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  if (
    (words >= 4 && length >= 20) ||
    (length >= 20 && characterClasses >= 3) ||
    (length >= 24 && characterClasses >= 2)
  ) {
    return {
      score: 3,
      label: 'Strong',
      hint: 'Nice — long and varied. Store it somewhere safe; there is no recovery.',
    };
  }
  if (length >= 16 || characterClasses >= 3 || words >= 3) {
    return {
      score: 2,
      label: 'Good',
      hint: 'Add another word, length, or symbol for more strength.',
    };
  }
  return {
    score: 1,
    label: 'Fair',
    hint: 'Longer or more varied passphrases are stronger.',
  };
}

/**
 * Encrypt a message locally and return the bytes to store on-chain.
 * The passphrase, derived keys, and plaintext never leave this call.
 */
export async function encryptCapsuleMessage(
  message: string,
  passphrase: string,
  context: CapsuleCryptoContext,
): Promise<Hex> {
  assertPassphrase(passphrase);
  const normalizedContext = normalizeContext(context);

  const messageBytes = encoder.encode(message);
  if (messageBytes.length === 0) {
    throw new CapsuleCryptoError('INVALID_MESSAGE', 'Write a message to encrypt.');
  }
  if (CAPSULE_ENVELOPE_OVERHEAD_BYTES + messageBytes.length > MAX_ENCRYPTED_MESSAGE_BYTES) {
    throw new CapsuleCryptoError(
      'INVALID_MESSAGE',
      'The encrypted capsule is too large to store on-chain. Shorten the message.',
    );
  }

  const salt = randomBytes(SALT_BYTES);
  const kekNonce = randomBytes(NONCE_BYTES);
  const payloadNonce = randomBytes(NONCE_BYTES);
  const dataKey = randomBytes(KEY_BYTES);

  const authenticatedHeader = buildAuthenticatedHeader(
    salt,
    kekNonce,
    ARGON2_MEMORY_KIB,
    ARGON2_ITERATIONS,
    ARGON2_PARALLELISM,
  );
  const additionalData = buildAdditionalData(authenticatedHeader, payloadNonce, normalizedContext);

  const kek = await deriveKek(passphrase, salt, {
    memoryKiB: ARGON2_MEMORY_KIB,
    iterations: ARGON2_ITERATIONS,
    parallelism: ARGON2_PARALLELISM,
  });
  const kekKey = await importAesKey(kek);
  const wrappedKey = new Uint8Array(
    await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(kekNonce),
        additionalData: toArrayBuffer(additionalData),
      },
      kekKey,
      toArrayBuffer(dataKey),
    ),
  );

  const dataKeyHandle = await importAesKey(dataKey);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(payloadNonce),
        additionalData: toArrayBuffer(additionalData),
      },
      dataKeyHandle,
      toArrayBuffer(messageBytes),
    ),
  );

  const envelope = new Uint8Array(CAPSULE_ENVELOPE_OVERHEAD_BYTES + messageBytes.length);
  envelope.set(authenticatedHeader, 0);
  envelope.set(wrappedKey, OFFSET_WRAPPED_KEY);
  envelope.set(payloadNonce, OFFSET_PAYLOAD_NONCE);
  envelope.set(ciphertext, OFFSET_PAYLOAD);

  return bytesToHex(envelope);
}

/**
 * Decrypt an on-chain envelope. A wrong passphrase and any tampering with the
 * ciphertext or bound context all fail the AES-GCM authentication check.
 */
export async function decryptCapsuleMessage(
  encryptedMessage: Hex | string,
  passphrase: string,
  context: CapsuleCryptoContext,
): Promise<string> {
  assertPassphrase(passphrase);
  const normalizedContext = normalizeContext(context);

  let envelope: Uint8Array;
  try {
    envelope = hexToBytes(encryptedMessage as Hex);
  } catch {
    throw invalidEnvelope('The capsule payload is not valid hex data.');
  }

  const header = parseHeader(envelope);
  const additionalData = buildAdditionalData(
    header.authenticatedHeader,
    header.payloadNonce,
    normalizedContext,
  );

  const kek = await deriveKek(passphrase, header.salt, {
    memoryKiB: header.memoryKiB,
    iterations: header.iterations,
    parallelism: header.parallelism,
  });

  try {
    const kekKey = await importAesKey(kek);
    const dataKey = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: toArrayBuffer(header.kekNonce),
          additionalData: toArrayBuffer(additionalData),
        },
        kekKey,
        toArrayBuffer(header.wrappedKey),
      ),
    );

    const dataKeyHandle = await importAesKey(dataKey);
    const plaintext = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: toArrayBuffer(header.payloadNonce),
          additionalData: toArrayBuffer(additionalData),
        },
        dataKeyHandle,
        toArrayBuffer(envelope.subarray(OFFSET_PAYLOAD)),
      ),
    );

    return new TextDecoder('utf-8', { fatal: true }).decode(plaintext);
  } catch {
    throw new CapsuleCryptoError('DECRYPTION_FAILED', DECRYPTION_ERROR_MESSAGE);
  }
}

function assertPassphrase(passphrase: string): void {
  const error = getPassphraseValidationError(passphrase);
  if (error) throw new CapsuleCryptoError('INVALID_PASSPHRASE', error);
}

function normalizeContext(context: CapsuleCryptoContext): NormalizedContext {
  if (!isAddress(context.contractAddress, { strict: false })) {
    throw invalidContext('The contract address is not a valid EVM address.');
  }
  if (!isAddress(context.creator, { strict: false })) {
    throw invalidContext('The creator address is not a valid EVM address.');
  }

  const chainId = parseUint(context.chainId, 'chain ID', false);
  const unlockTime = parseUint(context.unlockTime, 'unlock time', false);

  const nameBytes = encoder.encode(context.name);
  if (nameBytes.length === 0) {
    throw invalidContext('The capsule name is empty.');
  }
  if (nameBytes.length > MAX_CAPSULE_NAME_BYTES) {
    throw invalidContext('The capsule name is too long.');
  }

  return {
    chainId,
    contractAddress: hexToBytes(context.contractAddress.toLowerCase() as Address),
    creator: hexToBytes(context.creator.toLowerCase() as Address),
    nameBytes,
    unlockTime,
  };
}

function parseUint(value: number | bigint, label: string, allowZero: boolean): bigint {
  if (typeof value === 'number' && !Number.isSafeInteger(value)) {
    throw invalidContext(`The ${label} must be a safe integer.`);
  }

  let parsed: bigint;
  try {
    parsed = BigInt(value);
  } catch {
    throw invalidContext(`The ${label} is invalid.`);
  }

  if (parsed < 0n || (!allowZero && parsed === 0n) || parsed > maxUint256) {
    throw invalidContext(`The ${label} is out of range.`);
  }
  return parsed;
}

function buildAuthenticatedHeader(
  salt: Uint8Array,
  kekNonce: Uint8Array,
  memoryKiB: number,
  iterations: number,
  parallelism: number,
): Uint8Array {
  const header = new Uint8Array(AUTHENTICATED_HEADER_BYTES);
  header.set(MAGIC, 0);
  header[OFFSET_VERSION] = CAPSULE_ENVELOPE_VERSION;
  header[OFFSET_FLAGS] = 0;
  header[OFFSET_RESERVED] = 0;

  const view = new DataView(header.buffer);
  view.setUint32(OFFSET_MEMORY, memoryKiB, true);
  view.setUint32(OFFSET_ITERATIONS, iterations, true);
  header[OFFSET_PARALLELISM] = parallelism;

  header.set(salt, OFFSET_SALT);
  header.set(kekNonce, OFFSET_KEK_NONCE);
  return header;
}

function buildAdditionalData(
  authenticatedHeader: Uint8Array,
  payloadNonce: Uint8Array,
  context: NormalizedContext,
): Uint8Array {
  return concatBytes(
    AAD_DOMAIN,
    authenticatedHeader,
    payloadNonce,
    fixedUint(context.chainId),
    context.contractAddress,
    context.creator,
    fixedUint(context.unlockTime),
    uint32(context.nameBytes.length),
    context.nameBytes,
  );
}

function parseHeader(envelope: Uint8Array): EnvelopeHeader {
  if (envelope.length < CAPSULE_ENVELOPE_OVERHEAD_BYTES) {
    throw invalidEnvelope('The encrypted capsule is too short.');
  }
  if (envelope.length > MAX_ENCRYPTED_MESSAGE_BYTES) {
    throw invalidEnvelope('The encrypted capsule exceeds the on-chain size limit.');
  }
  for (let index = 0; index < MAGIC.length; index += 1) {
    if (envelope[index] !== MAGIC[index]) {
      throw invalidEnvelope('The encrypted capsule has an unknown format.');
    }
  }
  if (envelope[OFFSET_VERSION] !== CAPSULE_ENVELOPE_VERSION) {
    throw invalidEnvelope('This capsule uses an unsupported encryption format.');
  }
  if (envelope[OFFSET_FLAGS] !== 0 || envelope[OFFSET_RESERVED] !== 0) {
    throw invalidEnvelope('The encrypted capsule header is invalid.');
  }

  const view = new DataView(envelope.buffer, envelope.byteOffset, envelope.byteLength);
  const memoryKiB = view.getUint32(OFFSET_MEMORY, true);
  const iterations = view.getUint32(OFFSET_ITERATIONS, true);
  const parallelism = envelope[OFFSET_PARALLELISM];

  if (
    memoryKiB < MIN_ARGON2_MEMORY_KIB ||
    memoryKiB > MAX_ARGON2_MEMORY_KIB ||
    iterations < 1 ||
    iterations > MAX_ARGON2_ITERATIONS ||
    parallelism < 1 ||
    parallelism > MAX_ARGON2_PARALLELISM
  ) {
    throw invalidEnvelope('The encrypted capsule has invalid key-derivation settings.');
  }

  return {
    memoryKiB,
    iterations,
    parallelism,
    salt: envelope.slice(OFFSET_SALT, OFFSET_SALT + SALT_BYTES),
    kekNonce: envelope.slice(OFFSET_KEK_NONCE, OFFSET_KEK_NONCE + NONCE_BYTES),
    wrappedKey: envelope.slice(
      OFFSET_WRAPPED_KEY,
      OFFSET_WRAPPED_KEY + WRAPPED_KEY_BYTES,
    ),
    payloadNonce: envelope.slice(OFFSET_PAYLOAD_NONCE, OFFSET_PAYLOAD_NONCE + NONCE_BYTES),
    authenticatedHeader: envelope.slice(0, AUTHENTICATED_HEADER_BYTES),
  };
}

interface Argon2Settings {
  memoryKiB: number;
  iterations: number;
  parallelism: number;
}

async function deriveKek(
  passphrase: string,
  salt: Uint8Array,
  settings: Argon2Settings,
): Promise<Uint8Array> {
  return argon2id({
    password: encoder.encode(passphrase),
    salt,
    memorySize: settings.memoryKiB,
    iterations: settings.iterations,
    parallelism: settings.parallelism,
    hashLength: KEY_BYTES,
    outputType: 'binary',
  });
}

async function importAesKey(rawKey: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', toArrayBuffer(rawKey), { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function fixedUint(value: bigint): Uint8Array {
  return hexToBytes(toHex(value, { size: 32 }));
}

function uint32(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, true);
  return bytes;
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    combined.set(part, offset);
    offset += part.length;
  }
  return combined;
}

function invalidContext(message: string): CapsuleCryptoError {
  return new CapsuleCryptoError('INVALID_CONTEXT', message);
}

function invalidEnvelope(message: string): CapsuleCryptoError {
  return new CapsuleCryptoError('INVALID_ENVELOPE', message);
}
