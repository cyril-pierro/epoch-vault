import {
  BaseError,
  ContractFunctionRevertedError,
  InsufficientFundsError,
  UserRejectedRequestError,
} from 'viem';

const REVERT_MESSAGES: Record<string, string> = {
  EmptyName: 'The capsule name cannot be empty.',
  NameTooLong: 'That capsule name is too long. Shorten it and try again.',
  EmptyEncryptedMessage: 'The encrypted capsule payload is missing. Please try again.',
  EncryptedMessageTooLong:
    'That encrypted message is too large to store on-chain. Shorten it and try again.',
  UnlockTimeNotInFuture:
    'That unlock time has already passed on-chain. Pick a later time and try again.',
  CapsuleDoesNotExist: 'That capsule does not exist.',
  NotCapsuleCreator: 'Only the wallet that created this capsule can open it.',
  CapsuleStillLocked: 'This capsule is still locked.',
  CapsuleAlreadyOpened: 'This capsule has already been opened.',
  StakeTransferFailed: 'The stake transfer failed. Please try again.',
  DirectDepositNotAllowed: 'This contract does not accept direct ETH transfers.',
};

/**
 * Turn wallet, RPC, and contract errors into short, human-readable messages.
 * viem wraps the useful details in a cause chain, which `walk` unwraps safely.
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof BaseError) {
    const rejected = error.walk((cause) => cause instanceof UserRejectedRequestError);
    if (rejected) return 'Request cancelled in your wallet.';

    const reverted = error.walk((cause) => cause instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError) {
      const revertName = reverted.data?.errorName;
      if (revertName && REVERT_MESSAGES[revertName]) return REVERT_MESSAGES[revertName];
      return reverted.shortMessage || 'The contract rejected this transaction.';
    }

    const insufficientFunds = error.walk((cause) => cause instanceof InsufficientFundsError);
    if (insufficientFunds) {
      return 'Insufficient Base Sepolia ETH to cover the stake plus gas. Use the free faucet links to top up your test wallet.';
    }

    const details = `${error.shortMessage ?? ''} ${error.message ?? ''}`;

    if (/provider not found|no injected provider|no provider/i.test(details)) {
      return 'No browser wallet was detected. Install MetaMask or use Coinbase Wallet.';
    }
    if (/already pending|already connected|request already pending/i.test(details)) {
      return 'A wallet request is already open. Check your wallet and try again.';
    }
    if (/chain .*not configured|unsupported chain/i.test(details)) {
      return 'Base Sepolia is not available in your wallet yet. Add chain ID 84532 and try again.';
    }
    if (/failed to fetch|network error|timeout|http request failed/i.test(details)) {
      return 'Could not reach the Base Sepolia network. Check your connection and try again.';
    }

    return error.shortMessage || error.message;
  }

  if (error instanceof Error) {
    const message = error.message ?? '';
    if (/user rejected|user denied|rejected the request/i.test(message)) {
      return 'Request cancelled in your wallet.';
    }
    if (/provider not found/i.test(message)) {
      return 'No browser wallet was detected. Install MetaMask or use Coinbase Wallet.';
    }
    return message || 'Something went wrong. Please try again.';
  }

  return 'Something went wrong. Please try again.';
}
