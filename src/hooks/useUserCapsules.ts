import { useAccount, useReadContract } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { BASE_SEPOLIA_CHAIN_ID } from '../config/constants';
import {
  CONTRACT_ADDRESS,
  isContractConfigured,
  newYearTimeCapsuleAbi,
} from '../config/contract';

/**
 * Reads every capsule owned by the connected wallet on Base Sepolia.
 * The query is enabled only when the wallet is connected to the right chain,
 * and refreshes periodically so unlock buttons become active without a reload.
 */
export function useUserCapsules() {
  const { address, isConnected, chainId } = useAccount();
  const enabled =
    isContractConfigured && isConnected && Boolean(address) && chainId === BASE_SEPOLIA_CHAIN_ID;

  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: newYearTimeCapsuleAbi,
    functionName: 'getUserCapsules',
    args: address ? [address] : undefined,
    chainId: baseSepolia.id,
    query: {
      enabled,
      refetchInterval: 15_000,
      refetchIntervalInBackground: false,
    },
  });
}
