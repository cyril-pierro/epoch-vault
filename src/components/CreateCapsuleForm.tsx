import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useAccount,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import {
  BASE_SEPOLIA_CHAIN_ID,
  DEMO_LOCK_SECONDS,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PASSPHRASE_LENGTH,
  MIN_PASSPHRASE_LENGTH,
  QUICK_STAKE_AMOUNTS,
} from '../config/constants';
import {
  CONTRACT_ADDRESS,
  basescanTxUrl,
  isContractConfigured,
  newYearTimeCapsuleAbi,
} from '../config/contract';
import { usePassphrase } from '../context/PassphraseContext';
import {
  encryptCapsuleMessage,
  getPassphraseStrength,
  getPassphraseValidationError,
} from '../lib/capsuleCrypto';
import { getErrorMessage } from '../lib/errors';
import {
  createDefaultUnlockInput,
  createDemoUnlockInput,
  formatLocalDateTime,
  formatUtcDateTime,
  parseDateTimeLocalToUnixSeconds,
} from '../lib/time';
import { validateCapsuleDraft, type CapsuleDraftErrors } from '../lib/validation';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BoltIcon,
  CapsuleIcon,
  CheckCircleIcon,
  EthereumIcon,
  InfoIcon,
  LockIcon,
  SpinnerIcon,
  WalletIcon,
  XIcon,
} from './Icons';

interface CreateCapsuleFormProps {
  onRequestConnect: () => void;
}

type CreateFieldErrors = CapsuleDraftErrors & {
  passphrase?: string;
  confirmPassphrase?: string;
};

interface FieldErrorProps {
  id: string;
  message?: string;
}

function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-rose-300">
      <AlertTriangleIcon className="mt-px h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export function CreateCapsuleForm({ onRequestConnect }: CreateCapsuleFormProps) {
  const { address, isConnected, chainId } = useAccount();
  const { switchChainAsync, isPending: isSwitchingNetwork } = useSwitchChain();
  const { rememberPassphrase } = usePassphrase();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [unlockInput, setUnlockInput] = useState(createDefaultUnlockInput);
  const [stake, setStake] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [errors, setErrors] = useState<CreateFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isEncrypting, setIsEncrypting] = useState(false);
  const processedHashRef = useRef<string | null>(null);
  const pendingPassphraseRef = useRef<string | null>(null);

  const {
    writeContract,
    data: hash,
    error: writeError,
    isPending,
    reset: resetWrite,
  } = useWriteContract();

  const {
    error: receiptError,
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({ hash, chainId: baseSepolia.id });

  const isCorrectNetwork = chainId === BASE_SEPOLIA_CHAIN_ID;
  const isBusy = isPending || isConfirming || isSwitchingNetwork || isEncrypting;
  const needsNetworkSwitch = isConnected && !isCorrectNetwork;
  const strength = useMemo(() => getPassphraseStrength(passphrase), [passphrase]);
  const strengthTone =
    strength.score === 0
      ? 'text-rose-300'
      : strength.score === 1
        ? 'text-amber-200'
        : strength.score === 2
          ? 'text-fuchsia-200'
          : 'text-emerald-200';
  const strengthBar =
    strength.score === 1
      ? 'bg-amber-300/80'
      : strength.score === 2
        ? 'bg-fuchsia-300/80'
        : 'bg-emerald-300/80';

  const unlockPreview = useMemo(() => {
    const timestamp = parseDateTimeLocalToUnixSeconds(unlockInput);
    if (timestamp === null) return null;
    return {
      local: formatLocalDateTime(timestamp),
      utc: formatUtcDateTime(timestamp),
    };
  }, [unlockInput]);

  // Once the create transaction is confirmed, clear the form and refresh the dashboard.
  useEffect(() => {
    if (!isSuccess || !hash || processedHashRef.current === hash) return;
    processedHashRef.current = hash;

    const usedPassphrase = pendingPassphraseRef.current;
    pendingPassphraseRef.current = null;
    if (usedPassphrase) rememberPassphrase(usedPassphrase);

    setName('');
    setMessage('');
    setPassphrase('');
    setConfirmPassphrase('');
    setShowPassphrase(false);
    setStake('');
    setUnlockInput(createDefaultUnlockInput());
    setDemoMode(false);
    setErrors({});
    setFormError(null);
    setNotice(null);

    void queryClient.invalidateQueries({ queryKey: ['readContract'] });
  }, [hash, isSuccess, queryClient, rememberPassphrase]);

  useEffect(() => {
    if (writeError || receiptError) pendingPassphraseRef.current = null;
  }, [writeError, receiptError]);

  function clearFieldError(field: keyof CreateFieldErrors) {
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function handleTestLock() {
    setUnlockInput(createDemoUnlockInput());
    setDemoMode(true);
    clearFieldError('unlockInput');
    setNotice(null);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setNotice(null);

    const { errors: draftErrors, values } = validateCapsuleDraft(
      { name, message, unlockInput, stake },
      Date.now(),
    );
    const passphraseErrors: CreateFieldErrors = {};
    const passphraseError = getPassphraseValidationError(passphrase);
    if (passphraseError) {
      passphraseErrors.passphrase = passphraseError;
    } else if (!confirmPassphrase) {
      passphraseErrors.confirmPassphrase = 'Re-enter your passphrase to confirm it.';
    } else if (confirmPassphrase !== passphrase) {
      passphraseErrors.confirmPassphrase = 'Passphrases do not match.';
    }
    setErrors({ ...draftErrors, ...passphraseErrors });
    if (!values || Object.keys(passphraseErrors).length > 0) return;

    if (!isContractConfigured) {
      setFormError(
        'No contract address is configured. Add VITE_CONTRACT_ADDRESS to .env and restart the dev server.',
      );
      return;
    }

    if (!isConnected || !address) {
      onRequestConnect();
      return;
    }

    if (!isCorrectNetwork) {
      try {
        await switchChainAsync({ chainId: baseSepolia.id });
        setNotice(
          'Network switched to Base Sepolia. Press "Encrypt & seal my capsule" again to continue.',
        );
      } catch (error) {
        setFormError(getErrorMessage(error));
      }
      return;
    }

    resetWrite();
    pendingPassphraseRef.current = null;
    setIsEncrypting(true);
    try {
      const encryptedMessage = await encryptCapsuleMessage(values.message, passphrase, {
        chainId: BASE_SEPOLIA_CHAIN_ID,
        contractAddress: CONTRACT_ADDRESS,
        creator: address,
        name: values.name,
        unlockTime: BigInt(values.unlockTime),
      });
      pendingPassphraseRef.current = passphrase;
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: newYearTimeCapsuleAbi,
        functionName: 'createCapsule',
        args: [values.name, encryptedMessage, BigInt(values.unlockTime)],
        value: values.stakeWei,
        chainId: baseSepolia.id,
      });
    } catch (error) {
      pendingPassphraseRef.current = null;
      setFormError(getErrorMessage(error));
    } finally {
      setIsEncrypting(false);
    }
  }

  const errorMessage =
    formError ??
    (writeError
      ? getErrorMessage(writeError)
      : receiptError
        ? getErrorMessage(receiptError)
        : null);

  const submitLabel = !isContractConfigured
    ? 'Contract not configured'
    : !isConnected
      ? 'Connect wallet to seal'
      : isSwitchingNetwork
        ? 'Switching to Base Sepolia...'
        : needsNetworkSwitch
          ? 'Switch to Base Sepolia'
          : isEncrypting
            ? 'Encrypting in your browser...'
            : isPending
              ? 'Confirm in your wallet...'
              : isConfirming
                ? 'Sealing on Base Sepolia...'
                : 'Encrypt & seal my capsule';

  return (
    <div className="glass-panel overflow-hidden p-5 sm:p-7 lg:p-8">
      <div
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-300/70 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-violet-500/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">New capsule</p>
            <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-[1.7rem]">
              Write it. Encrypt it. Open it in 2027.
            </h3>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-400">
              Your capsule name stays visible in your dashboard. Your message is encrypted
              in this browser before the ciphertext is stored on-chain.
            </p>
            <a
              href="#faucet"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
            >
              Need Base Sepolia test ETH?
              <ArrowRightIcon className="h-3 w-3" />
            </a>
          </div>
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-300/20 bg-gradient-to-br from-fuchsia-400/15 to-violet-500/10 text-fuchsia-100 sm:inline-flex">
            <CapsuleIcon className="h-5 w-5" />
          </span>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-6">
          <div>
            <div className="field-label">
              <label htmlFor="capsule-name">Capsule name</label>
              <span
                className={`text-[11px] tabular-nums ${
                  name.length >= MAX_NAME_LENGTH ? 'text-amber-200' : 'text-slate-500'
                }`}
              >
                {name.length}/{MAX_NAME_LENGTH}
              </span>
            </div>
            <input
              id="capsule-name"
              name="capsuleName"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError('name');
              }}
              maxLength={MAX_NAME_LENGTH}
              placeholder="e.g. My 2027 Career Goals"
              autoComplete="off"
              className={`field-input ${errors.name ? 'field-input-error' : ''}`}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'capsule-name-error' : 'capsule-name-hint'}
            />
            <p id="capsule-name-hint" className="mt-2 text-xs leading-relaxed text-slate-500">
              Visible on your dashboard card even while the capsule is locked.
            </p>
            <FieldError id="capsule-name-error" message={errors.name} />
          </div>

          <div>
            <div className="field-label">
              <label htmlFor="capsule-message">Your message</label>
              <span
                className={`text-[11px] tabular-nums ${
                  message.length >= MAX_MESSAGE_LENGTH ? 'text-amber-200' : 'text-slate-500'
                }`}
              >
                {message.length}/{MAX_MESSAGE_LENGTH}
              </span>
            </div>
            <textarea
              id="capsule-message"
              name="capsuleMessage"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                clearFieldError('message');
              }}
              rows={5}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="On New Year's Day 2027, I will..."
              className={`field-input min-h-[148px] resize-y leading-relaxed ${
                errors.message ? 'field-input-error' : ''
              }`}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={
                errors.message ? 'capsule-message-error' : 'capsule-message-hint'
              }
            />
            {errors.message ? (
              <FieldError id="capsule-message-error" message={errors.message} />
            ) : (
              <p
                id="capsule-message-hint"
                className="mt-2 text-xs leading-relaxed text-slate-500"
              >
                Encrypted locally with your passphrase. The chain only stores ciphertext.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-fuchsia-300/15 bg-fuchsia-400/[0.04] p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-fuchsia-300/20 bg-fuchsia-400/10 text-fuchsia-100">
                <LockIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      Encrypt it in your browser
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Your passphrase unlocks the message locally. It is never sent to the
                      chain or our server.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPassphrase((visible) => !visible)}
                    aria-label={showPassphrase ? 'Hide passphrases' : 'Show passphrases'}
                    aria-pressed={showPassphrase}
                    className="shrink-0 rounded-lg text-[11px] font-semibold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
                  >
                    {showPassphrase ? 'Hide' : 'Show'}
                  </button>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="field-label">
                      <label htmlFor="capsule-passphrase">Passphrase</label>
                      <span className="text-[11px] text-slate-500">
                        {MIN_PASSPHRASE_LENGTH}–{MAX_PASSPHRASE_LENGTH} chars
                      </span>
                    </div>
                    <input
                      id="capsule-passphrase"
                      name="capsulePassphrase"
                      type={showPassphrase ? 'text' : 'password'}
                      value={passphrase}
                      onChange={(event) => {
                        setPassphrase(event.target.value);
                        clearFieldError('passphrase');
                        clearFieldError('confirmPassphrase');
                      }}
                      maxLength={MAX_PASSPHRASE_LENGTH}
                      placeholder="A phrase you'll remember"
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={`field-input ${
                        errors.passphrase ? 'field-input-error' : ''
                      }`}
                      aria-invalid={Boolean(errors.passphrase)}
                      aria-describedby={
                        errors.passphrase
                          ? 'capsule-passphrase-hint capsule-passphrase-error'
                          : 'capsule-passphrase-hint'
                      }
                    />

                    {passphrase && (
                      <div className="mt-2.5">
                        <div className="flex items-center justify-between gap-3 text-[11px]">
                          <span className="text-slate-500">Strength</span>
                          <span className={`font-semibold ${strengthTone}`}>
                            {strength.label}
                          </span>
                        </div>
                        <div className="mt-1.5 grid grid-cols-3 gap-1.5" aria-hidden="true">
                          {[1, 2, 3].map((level) => (
                            <span
                              key={level}
                              className={`h-1 rounded-full ${
                                level <= strength.score
                                  ? strengthBar
                                  : 'bg-white/[0.08]'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                          {strength.hint}
                        </p>
                      </div>
                    )}

                    <p
                      id="capsule-passphrase-hint"
                      className="mt-2 text-[11px] leading-relaxed text-slate-500"
                    >
                      You need this exact passphrase to decrypt. There is no recovery.
                    </p>
                    <FieldError id="capsule-passphrase-error" message={errors.passphrase} />
                  </div>

                  <div>
                    <div className="field-label">
                      <label htmlFor="capsule-passphrase-confirm">Confirm passphrase</label>
                    </div>
                    <input
                      id="capsule-passphrase-confirm"
                      name="capsulePassphraseConfirm"
                      type={showPassphrase ? 'text' : 'password'}
                      value={confirmPassphrase}
                      onChange={(event) => {
                        setConfirmPassphrase(event.target.value);
                        clearFieldError('confirmPassphrase');
                      }}
                      maxLength={MAX_PASSPHRASE_LENGTH}
                      placeholder="Type it again"
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={`field-input ${
                        errors.confirmPassphrase ? 'field-input-error' : ''
                      }`}
                      aria-invalid={Boolean(errors.confirmPassphrase)}
                      aria-describedby={
                        errors.confirmPassphrase
                          ? 'capsule-passphrase-confirm-hint capsule-passphrase-confirm-error'
                          : 'capsule-passphrase-confirm-hint'
                      }
                    />
                    <p
                      id="capsule-passphrase-confirm-hint"
                      className="mt-2 text-[11px] leading-relaxed text-slate-500"
                    >
                      Kept in memory for this tab after sealing. Lock it from My Capsules or
                      close the tab to clear it.
                    </p>
                    <FieldError
                      id="capsule-passphrase-confirm-error"
                      message={errors.confirmPassphrase}
                    />
                  </div>
                </div>

                <p className="mt-3.5 flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
                  <InfoIcon className="mt-px h-3.5 w-3.5 shrink-0 text-fuchsia-200/70" />
                  Capsule name, unlock time, stake, and open status remain public on-chain.
                  Anyone with the passphrase can decrypt the ciphertext.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
            <div>
              <div className="field-label">
                <label htmlFor="unlock-time">Unlock date &amp; time</label>
                <span className="rounded-full border border-white/[0.08] bg-white/[0.035] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
                  Local time
                </span>
              </div>
              <input
                id="unlock-time"
                name="unlockTime"
                type="datetime-local"
                step={1}
                value={unlockInput}
                onChange={(event) => {
                  setUnlockInput(event.target.value);
                  setDemoMode(false);
                  clearFieldError('unlockInput');
                }}
                className={`field-input font-mono text-[13px] sm:text-sm ${
                  errors.unlockInput ? 'field-input-error' : ''
                }`}
                aria-invalid={Boolean(errors.unlockInput)}
                aria-describedby={
                  errors.unlockInput ? 'unlock-time-error' : 'unlock-time-preview'
                }
              />

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestLock}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-amber-200/[0.08] px-2.5 py-1 text-[11px] font-semibold text-amber-100 transition hover:border-amber-200/40 hover:bg-amber-200/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/70"
                >
                  <BoltIcon className="h-3 w-3" />
                  Test 1-Minute Lock
                </button>
                {demoMode && (
                  <span className="text-[11px] font-medium text-amber-200/80">Demo mode</span>
                )}
              </div>

              {unlockPreview ? (
                <p
                  id="unlock-time-preview"
                  className="mt-2.5 text-xs leading-relaxed text-slate-500"
                >
                  Unlocks{' '}
                  <span className="text-slate-300">{unlockPreview.local}</span> local
                  <span className="mx-1.5 text-slate-700">·</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {unlockPreview.utc}
                  </span>
                </p>
              ) : null}

              {demoMode && (
                <p className="mt-1.5 text-[11px] leading-relaxed text-amber-200/70">
                  Unlocks {DEMO_LOCK_SECONDS} seconds after you clicked the test button.
                  Encrypt and seal promptly, then keep the tab open to watch it unlock and
                  decrypt.
                </p>
              )}

              <FieldError id="unlock-time-error" message={errors.unlockInput} />
            </div>

            <div>
              <div className="field-label">
                <label htmlFor="stake-amount">
                  ETH stake <span className="font-normal text-slate-500">(optional)</span>
                </label>
              </div>
              <div className="relative">
                <input
                  id="stake-amount"
                  name="stakeAmount"
                  type="text"
                  inputMode="decimal"
                  value={stake}
                  onChange={(event) => {
                    setStake(event.target.value);
                    clearFieldError('stake');
                  }}
                  placeholder="0.00"
                  autoComplete="off"
                  spellCheck={false}
                  className={`field-input pr-16 font-mono ${
                    errors.stake ? 'field-input-error' : ''
                  }`}
                  aria-invalid={Boolean(errors.stake)}
                  aria-describedby={errors.stake ? 'stake-amount-error' : 'stake-amount-hint'}
                />
                <span className="pointer-events-none absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-xs font-semibold text-slate-400">
                  <EthereumIcon className="h-3.5 w-3.5 text-amber-200/80" />
                  ETH
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {QUICK_STAKE_AMOUNTS.map((amount) => {
                  const selected = stake === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => {
                        setStake(amount);
                        clearFieldError('stake');
                      }}
                      aria-pressed={selected}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[11px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/70 ${
                        selected
                          ? 'border-fuchsia-300/50 bg-fuchsia-400/15 text-fuchsia-100'
                          : 'border-white/[0.09] bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200'
                      }`}
                    >
                      {amount}
                    </button>
                  );
                })}
                {stake && (
                  <button
                    type="button"
                    onClick={() => {
                      setStake('');
                      clearFieldError('stake');
                    }}
                    className="rounded-full px-2 py-1 text-[11px] text-slate-500 transition hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/70"
                  >
                    Clear
                  </button>
                )}
              </div>

              <p id="stake-amount-hint" className="mt-2.5 text-xs leading-relaxed text-slate-500">
                A commitment device. The full stake is returned in the same transaction that
                opens the capsule. Testnet ETH only.
              </p>
              <FieldError id="stake-amount-error" message={errors.stake} />
            </div>
          </div>

          {notice && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-violet-300/20 bg-violet-400/10 px-4 py-3 text-[13px] leading-relaxed text-violet-100"
            >
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-violet-200" />
              <span>{notice}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-[13px] leading-relaxed text-rose-100"
            >
              <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{errorMessage}</span>
            </div>
          )}

          {isSuccess && hash && (
            <div
              role="status"
              className="relative rounded-2xl border border-emerald-300/25 bg-emerald-400/[0.09] px-4 py-4 pr-10 text-[13px] leading-relaxed text-emerald-50"
            >
              <div className="flex items-start gap-3">
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-emerald-100">
                    Capsule encrypted and sealed on-chain.
                  </p>
                  <p className="mt-1 text-emerald-50/75">
                    Ciphertext is stored on Base Sepolia. After it unlocks, open the capsule
                    and decrypt it with your passphrase. The passphrase is remembered in
                    this tab until you lock it or close the tab.
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <a
                      href="#capsules"
                      className="inline-flex items-center gap-1.5 font-semibold text-emerald-100 underline decoration-emerald-300/40 underline-offset-4 transition hover:text-white"
                    >
                      View in My Capsules
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={basescanTxUrl(hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-100/75 transition hover:text-white"
                    >
                      View transaction
                      <ArrowUpRightIcon className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetWrite()}
                aria-label="Dismiss success message"
                className="absolute right-3 top-3 rounded-lg p-1 text-emerald-100/60 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70"
              >
                <XIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={!isContractConfigured || isBusy}
              className="btn-primary w-full py-4 text-[15px]"
            >
              {isPending || isConfirming || isSwitchingNetwork || isEncrypting ? (
                <SpinnerIcon className="h-4 w-4" />
              ) : !isConnected ? (
                <WalletIcon className="h-4 w-4" />
              ) : (
                <CapsuleIcon className="h-4 w-4" />
              )}
              {submitLabel}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-slate-500">
              <InfoIcon className="h-3.5 w-3.5 shrink-0" />
              Encryption happens before your wallet opens. One transaction stores the
              ciphertext. No account or email required.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
