import { useEffect, useRef } from 'react';
import { useAccount, useSwitchChain } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { BASE_SEPOLIA_CHAIN_ID } from '../config/constants';

/**
 * Ensures a connected wallet is on Base Sepolia.
 *
 * When a wallet connects (or reconnects) on another chain, we attempt one
 * automatic switch per wrong chain. If the user rejects that prompt, we do not
 * loop; the network banner offers a manual retry instead.
 */
export function useEnsureBaseSepolia() {
  const { isConnected, chainId } = useAccount();
  const { switchChain, isPending, error, reset } = useSwitchChain();
  const attemptedChainRef = useRef<number | null>(null);

  const isWrongNetwork =
    isConnected && chainId !== undefined && chainId !== BASE_SEPOLIA_CHAIN_ID;

  useEffect(() => {
    if (!isConnected || chainId === undefined) {
      attemptedChainRef.current = null;
      return;
    }

    if (chainId === BASE_SEPOLIA_CHAIN_ID) {
      attemptedChainRef.current = null;
      return;
    }

    if (attemptedChainRef.current === chainId) return;
    attemptedChainRef.current = chainId;

    reset();
    switchChain({ chainId: baseSepolia.id });
  }, [isConnected, chainId, reset, switchChain]);

  function switchToBaseSepolia() {
    reset();
    switchChain({ chainId: baseSepolia.id });
  }

  return {
    isWrongNetwork,
    switchToBaseSepolia,
    isSwitching: isPending,
    switchError: error,
    resetSwitchError: reset,
  };
}
