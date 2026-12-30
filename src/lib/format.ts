import { formatEther } from 'viem';

/** Shorten an EVM address for compact UI, e.g. "0x1234…abcd". */
export function shortenAddress(address: string, leading = 6, trailing = 4): string {
  if (address.length <= leading + trailing + 1) return address;
  return `${address.slice(0, leading)}…${address.slice(-trailing)}`;
}

/**
 * Format wei as a compact ETH amount. Zero stays "0"; tiny non-zero amounts
 * collapse to "<0.0001" instead of displaying a misleading zero.
 */
export function formatEth(wei: bigint, maxDecimals = 4): string {
  if (wei === 0n) return '0';

  const raw = formatEther(wei);
  const [whole = '0', fraction = ''] = raw.split('.');
  const trimmedFraction = fraction.replace(/0+$/, '');

  if (!trimmedFraction || maxDecimals <= 0) return whole;

  const shownFraction = trimmedFraction.slice(0, maxDecimals);
  if (/^0+$/.test(shownFraction)) {
    return `<0.${'0'.repeat(maxDecimals - 1)}1`;
  }

  return `${whole}.${shownFraction}`;
}
