import { createConfig, http } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { coinbaseWallet, injected } from 'wagmi/connectors';

const rpcUrl = import.meta.env.VITE_BASE_SEPOLIA_RPC_URL?.trim() || 'https://sepolia.base.org';
const appLogoUrl =
  typeof window === 'undefined' ? undefined : `${window.location.origin}/favicon.svg`;

/**
 * Wagmi configuration for Base Sepolia.
 *
 * - `injected()` covers MetaMask and other EIP-1193 browser wallets.
 * - `coinbaseWallet()` supports the Coinbase Wallet extension and mobile app.
 * - `multiInjectedProviderDiscovery` is disabled so the connect modal stays
 *   deterministic (one browser-wallet entry plus Coinbase Wallet).
 */
export const wagmiConfig = createConfig({
  chains: [baseSepolia],
  connectors: [
    injected({ shimDisconnect: true }),
    coinbaseWallet({
      appName: 'New Year Time Capsule',
      appLogoUrl,
      preference: 'all',
    }),
  ],
  multiInjectedProviderDiscovery: false,
  transports: {
    [baseSepolia.id]: http(rpcUrl),
  },
});
