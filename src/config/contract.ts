import { isAddress, parseAbi, zeroAddress, type Address, type Hex } from 'viem';
import { BASESCAN_URL } from './constants';

const rawAddress = import.meta.env.VITE_CONTRACT_ADDRESS?.trim();

/** Deployed NewYearTimeCapsule address, or the zero address when not configured. */
export const CONTRACT_ADDRESS: Address =
  rawAddress && isAddress(rawAddress) ? rawAddress : zeroAddress;

/** True when a plausible non-zero contract address was provided in `.env`. */
export const isContractConfigured = CONTRACT_ADDRESS !== zeroAddress;

/**
 * Human-readable ABI for NewYearTimeCapsule.
 * Keeping it inline lets viem infer argument and return types for every call.
 */
export const newYearTimeCapsuleAbi = parseAbi([
  'function createCapsule(string _name, bytes _encryptedMessage, uint256 _unlockTime) payable returns (uint256 capsuleId)',
  'function openCapsule(uint256 _id)',
  'function getUserCapsules(address _user) view returns ((uint256 id, address creator, string name, bytes encryptedMessage, uint256 unlockTime, uint256 stakedAmount, bool isOpened)[])',
  'function getCapsule(uint256 _id) view returns ((uint256 id, address creator, string name, bytes encryptedMessage, uint256 unlockTime, uint256 stakedAmount, bool isOpened))',
  'event CapsuleCreated(uint256 indexed id, address indexed creator, string name, uint256 unlockTime)',
  'event CapsuleOpened(uint256 indexed id, address indexed creator, uint256 stakedAmount)',
  'error EmptyName()',
  'error NameTooLong(uint256 length, uint256 maxLength)',
  'error EmptyEncryptedMessage()',
  'error EncryptedMessageTooLong(uint256 length, uint256 maxLength)',
  'error UnlockTimeNotInFuture(uint256 unlockTime, uint256 currentTime)',
  'error CapsuleDoesNotExist(uint256 id)',
  'error NotCapsuleCreator(uint256 id, address caller)',
  'error CapsuleStillLocked(uint256 id, uint256 unlockTime)',
  'error CapsuleAlreadyOpened(uint256 id)',
  'error StakeTransferFailed(address recipient, uint256 amount)',
  'error DirectDepositNotAllowed()',
]);

/** Shape returned by `getCapsule` and each item returned by `getUserCapsules`. */
export interface Capsule {
  id: bigint;
  creator: Address;
  name: string;
  encryptedMessage: Hex;
  unlockTime: bigint;
  stakedAmount: bigint;
  isOpened: boolean;
}

export function basescanTxUrl(hash: string): string {
  return `${BASESCAN_URL}/tx/${hash}`;
}

export function basescanAddressUrl(address: string): string {
  return `${BASESCAN_URL}/address/${address}`;
}
