import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAccount } from 'wagmi';

interface SensitiveState {
  identity: string | null;
  passphrase: string | null;
  decryptedMessages: Readonly<Record<string, string>>;
}

interface PassphraseContextValue {
  /** Passphrase remembered for this tab and wallet, or null after a lock. */
  passphrase: string | null;
  rememberPassphrase: (passphrase: string) => void;
  decryptedMessages: Readonly<Record<string, string>>;
  rememberDecryptedMessage: (key: string, message: string) => void;
  forgetDecryptedMessage: (key: string) => void;
  /** Clear the passphrase and every locally decrypted message. */
  lock: () => void;
  hasSensitiveData: boolean;
}

const EMPTY_MESSAGES: Readonly<Record<string, string>> = Object.freeze({});
const EMPTY_STATE: SensitiveState = {
  identity: null,
  passphrase: null,
  decryptedMessages: EMPTY_MESSAGES,
};

const PassphraseContext = createContext<PassphraseContextValue | null>(null);

/**
 * Tab-only storage for decryption material. Nothing here touches localStorage,
 * sessionStorage, cookies, URLs, or the network. Switching accounts/chains,
 * disconnecting, reloading, closing the tab, or clicking "Lock" clears it.
 */
export function PassphraseProvider({ children }: { children: ReactNode }) {
  const { address, chainId, isConnected } = useAccount();
  const identity =
    isConnected && address ? `${chainId ?? 'unknown'}:${address.toLowerCase()}` : null;

  const [state, setState] = useState<SensitiveState>(EMPTY_STATE);

  useEffect(() => {
    setState((previous) =>
      previous.identity === identity
        ? previous
        : { identity, passphrase: null, decryptedMessages: EMPTY_MESSAGES },
    );
  }, [identity]);

  const rememberPassphrase = useCallback(
    (passphrase: string) => {
      if (!identity) return;
      setState((previous) => ({
        identity,
        passphrase,
        decryptedMessages:
          previous.identity === identity ? previous.decryptedMessages : EMPTY_MESSAGES,
      }));
    },
    [identity],
  );

  const rememberDecryptedMessage = useCallback(
    (key: string, message: string) => {
      if (!identity) return;
      setState((previous) => ({
        identity,
        passphrase: previous.identity === identity ? previous.passphrase : null,
        decryptedMessages: {
          ...(previous.identity === identity ? previous.decryptedMessages : EMPTY_MESSAGES),
          [key]: message,
        },
      }));
    },
    [identity],
  );

  const forgetDecryptedMessage = useCallback((key: string) => {
    setState((previous) => {
      if (!(key in previous.decryptedMessages)) return previous;
      const nextMessages = { ...previous.decryptedMessages };
      delete nextMessages[key];
      return { ...previous, decryptedMessages: nextMessages };
    });
  }, []);

  const lock = useCallback(() => {
    if (!identity) {
      setState(EMPTY_STATE);
      return;
    }
    setState({ identity, passphrase: null, decryptedMessages: EMPTY_MESSAGES });
  }, [identity]);

  const active = identity !== null && state.identity === identity ? state : EMPTY_STATE;

  const value = useMemo<PassphraseContextValue>(
    () => ({
      passphrase: active.passphrase,
      rememberPassphrase,
      decryptedMessages: active.decryptedMessages,
      rememberDecryptedMessage,
      forgetDecryptedMessage,
      lock,
      hasSensitiveData:
        active.passphrase !== null || Object.keys(active.decryptedMessages).length > 0,
    }),
    [
      active,
      rememberPassphrase,
      rememberDecryptedMessage,
      forgetDecryptedMessage,
      lock,
    ],
  );

  return <PassphraseContext.Provider value={value}>{children}</PassphraseContext.Provider>;
}

export function usePassphrase(): PassphraseContextValue {
  const context = useContext(PassphraseContext);
  if (!context) {
    throw new Error('usePassphrase must be used inside a PassphraseProvider.');
  }
  return context;
}
