export const BASE_SEPOLIA_CHAIN_ID = 84532 as const;

/** January 1, 2028 at 00:00:00 UTC, expressed in milliseconds. */
export const NEW_YEAR_TARGET_MS = Date.UTC(2028, 0, 1, 0, 0, 0);

/** January 1, 2028 at 00:00:00 UTC, expressed in whole seconds. */
export const NEW_YEAR_TARGET_SECONDS = Math.floor(NEW_YEAR_TARGET_MS / 1000);

export const MAX_NAME_LENGTH = 80;
export const MAX_MESSAGE_LENGTH = 2000;

/** On-chain limits from NewYearTimeCapsule, measured in UTF-8 bytes. */
export const MAX_CAPSULE_NAME_BYTES = 320;
export const MAX_ENCRYPTED_MESSAGE_BYTES = 16_384;

/** Passphrase rules for capsules encrypted in the browser. */
export const MIN_PASSPHRASE_LENGTH = 12;
export const MAX_PASSPHRASE_LENGTH = 128;

/** Base Sepolia faucet links for topping up test ETH. */
export const FAUCET_LINKS = [
  {
    label: 'Coinbase Developer Platform',
    url: 'https://portal.cdp.coinbase.com/onchain-tools/faucet',
    note: 'Sign in to claim 0.0001 ETH per request on Base Sepolia.',
  },
  {
    label: 'thirdweb',
    url: 'https://thirdweb.com/base-sepolia-testnet',
    note: 'Connect a wallet and claim 0.01 ETH per day.',
  },
  {
    label: 'Alchemy',
    url: 'https://www.alchemy.com/faucets/base-sepolia',
    note: '0.1 ETH every 24 hours. The wallet needs mainnet activity and a low testnet balance.',
  },
  {
    label: 'QuickNode',
    url: 'https://faucet.quicknode.com/base/sepolia',
    note: 'One claim every 12 hours. The wallet needs a small Ethereum mainnet balance.',
  },
] as const;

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
