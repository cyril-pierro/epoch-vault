import { parseEther } from 'viem';
import {
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MIN_UNLOCK_BUFFER_SECONDS,
} from '../config/constants';
import { parseDateTimeLocalToUnixSeconds } from './time';

export interface CapsuleDraft {
  name: string;
  message: string;
  unlockInput: string;
  stake: string;
}

export interface CapsuleDraftErrors {
  name?: string;
  message?: string;
  unlockInput?: string;
  stake?: string;
}

export interface ValidatedCapsuleDraft {
  name: string;
  message: string;
  unlockTime: number;
  stakeWei: bigint;
}

export type EthAmountResult =
  | { ok: true; wei: bigint }
  | { ok: false; error: string };

/**
 * Parse an optional ETH amount with at most 18 decimal places.
 * An empty string means "no stake" and returns 0n.
 */
export function parseEthAmount(input: string): EthAmountResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, wei: 0n };

  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) {
    return { ok: false, error: 'Enter a valid ETH amount, for example 0.01.' };
  }

  const normalized = trimmed.startsWith('.')
    ? `0${trimmed}`
    : trimmed.endsWith('.')
      ? trimmed.slice(0, -1)
      : trimmed;

  const decimals = normalized.split('.')[1]?.length ?? 0;
  if (decimals > 18) {
    return { ok: false, error: 'ETH supports at most 18 decimal places.' };
  }

  try {
    return { ok: true, wei: parseEther(normalized) };
  } catch {
    return { ok: false, error: 'Enter a valid ETH amount, for example 0.01.' };
  }
}

/**
 * Validate the capsule form and return both per-field errors and parsed values.
 * `values` is null whenever at least one field failed validation.
 */
export function validateCapsuleDraft(
  draft: CapsuleDraft,
  nowMs: number = Date.now(),
): { errors: CapsuleDraftErrors; values: ValidatedCapsuleDraft | null } {
  const errors: CapsuleDraftErrors = {};

  const name = draft.name.trim();
  if (!name) {
    errors.name = 'Give your capsule a name.';
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Keep the name to ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  const message = draft.message.trim();
  if (!message) {
    errors.message = 'Write a message to your future self.';
  } else if (message.length > MAX_MESSAGE_LENGTH) {
    errors.message = `Keep the message to ${MAX_MESSAGE_LENGTH} characters or fewer.`;
  }

  const unlockTime = parseDateTimeLocalToUnixSeconds(draft.unlockInput);
  const nowSeconds = Math.floor(nowMs / 1000);
  if (unlockTime === null) {
    errors.unlockInput = 'Choose a valid unlock date and time.';
  } else if (unlockTime <= nowSeconds) {
    errors.unlockInput = 'Unlock time must be in the future.';
  } else if (unlockTime < nowSeconds + MIN_UNLOCK_BUFFER_SECONDS) {
    errors.unlockInput = `Choose a time at least ${MIN_UNLOCK_BUFFER_SECONDS} seconds ahead so the transaction can confirm.`;
  }

  const stakeResult = parseEthAmount(draft.stake);
  if (!stakeResult.ok) {
    errors.stake = stakeResult.error;
  }

  const hasErrors = Object.keys(errors).length > 0;
  if (hasErrors || unlockTime === null || !stakeResult.ok) {
    return { errors, values: null };
  }

  return {
    errors,
    values: {
      name,
      message,
      unlockTime,
      stakeWei: stakeResult.wei,
    },
  };
}
