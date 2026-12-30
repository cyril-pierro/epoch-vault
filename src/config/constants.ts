export const BASE_SEPOLIA_CHAIN_ID = 84532 as const;

/** January 1, 2028 at 00:00:00 UTC, expressed in milliseconds. */
export const NEW_YEAR_TARGET_MS = Date.UTC(2028, 0, 1, 0, 0, 0);

/** January 1, 2028 at 00:00:00 UTC, expressed in whole seconds. */
export const NEW_YEAR_TARGET_SECONDS = Math.floor(NEW_YEAR_TARGET_MS / 1000);

export const MAX_NAME_LENGTH = 80;
export const MAX_MESSAGE_LENGTH = 2000;

/**
 * The contract only requires `unlockTime > block.timestamp`. The UI asks for a
 * small buffer so a transaction that takes a few seconds to confirm cannot
 * land after the chosen unlock time.
 */
export const MIN_UNLOCK_BUFFER_SECONDS = 15;

/** Length of the built-in demo lock, in seconds. */
export const DEMO_LOCK_SECONDS = 60;

/** Suggested testnet stakes, in ETH. */
export const QUICK_STAKE_AMOUNTS = ['0.001', '0.01', '0.05'] as const;

export const BASESCAN_URL = 'https://sepolia.basescan.org';
