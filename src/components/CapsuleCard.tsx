import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { BASE_SEPOLIA_CHAIN_ID, MAX_PASSPHRASE_LENGTH } from '../config/constants';
import {
  CONTRACT_ADDRESS,
  basescanTxUrl,
  newYearTimeCapsuleAbi,
  type Capsule,
} from '../config/contract';
import { usePassphrase } from '../context/PassphraseContext';
import { downloadCapsuleReminderIcs } from '../lib/calendar';
import {
  decryptCapsuleMessage,
  getPassphraseValidationError,
} from '../lib/capsuleCrypto';
import { getErrorMessage } from '../lib/errors';
import { formatEth } from '../lib/format';
import {
  formatCompactCountdown,
  formatLocalDateTime,
  getCountdown,
  unlockTimeToMs,
} from '../lib/time';
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  EthereumIcon,
  KeyIcon,
  LockIcon,
  LockOpenIcon,
  QuoteIcon,
  SpinnerIcon,
} from './Icons';

interface CapsuleCardProps {
  capsule: Capsule;
  now: number;
  canTransact: boolean;
  index: number;
}

/**
 * One capsule in the dashboard.
 *
 * Only ciphertext comes from the contract. Locked cards never attempt to
 * decrypt anything; opened cards decrypt in the browser with the passphrase
 * and keep the plaintext in tab-only memory until hidden or locked.
 */
export function CapsuleCard({ capsule, now, canTransact, index }: CapsuleCardProps) {
  const queryClient = useQueryClient();
  const {
    passphrase: rememberedPassphrase,
    decryptedMessages,
    rememberPassphrase,
    rememberDecryptedMessage,
    forgetDecryptedMessage,
  } = usePassphrase();
  const [localError, setLocalError] = useState<string | null>(null);
  const [passphraseInput, setPassphraseInput] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [decryptError, setDecryptError] = useState<string | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const processedHashRef = useRef<string | null>(null);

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

  const unlockMs = unlockTimeToMs(capsule.unlockTime);
  const unlockSeconds = Math.floor(unlockMs / 1000);
  const countdown = getCountdown(unlockMs, now);
  const isTimeReached = now >= unlockMs;
  const memoryKey = `${capsule.creator.toLowerCase()}:${capsule.id.toString()}`;
  const decryptedMessage = decryptedMessages[memoryKey];
  const passphraseFieldId = `capsule-passphrase-${capsule.id.toString()}`;

  // `isSuccess` flips as soon as the receipt confirms, so reflect the open
  // immediately rather than waiting for the dashboard query to refetch.
  const isOpened = capsule.isOpened || isSuccess;
  const hasStake = capsule.stakedAmount > 0n;
  const stakeLabel = `${formatEth(capsule.stakedAmount)} ETH`;
  const busy = isPending || isConfirming;

  useEffect(() => {
    if (!isSuccess || !hash || processedHashRef.current === hash) return;
    processedHashRef.current = hash;
    setLocalError(null);
    void queryClient.invalidateQueries({ queryKey: ['readContract'] });
  }, [hash, isSuccess, queryClient]);

  function handleOpen() {
    if (!canTransact || !isTimeReached || isOpened || busy) return;

    setLocalError(null);
    setDecryptError(null);
    resetWrite();
    try {
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: newYearTimeCapsuleAbi,
        functionName: 'openCapsule',
        args: [capsule.id],
        chainId: baseSepolia.id,
      });
    } catch (error) {
      setLocalError(getErrorMessage(error));
    }
  }

  function handleAddReminder() {
    setLocalError(null);
    try {
      downloadCapsuleReminderIcs({
        id: capsule.id,
        name: capsule.name,
        unlockTime: capsule.unlockTime,
      });
    } catch {
      setLocalError('Could not create a calendar reminder for this capsule.');
    }
  }

  async function handleDecrypt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOpened || isDecrypting) return;

    setDecryptError(null);
    const candidate = passphraseInput || rememberedPassphrase || '';
    if (!candidate) {
      setDecryptError('Enter the passphrase for this capsule.');
      return;
    }

    const passphraseError = getPassphraseValidationError(candidate);
    if (passphraseError) {
      setDecryptError(passphraseError);
      return;
    }

    setIsDecrypting(true);
    try {
      const plaintext = await decryptCapsuleMessage(capsule.encryptedMessage, candidate, {
        chainId: BASE_SEPOLIA_CHAIN_ID,
        contractAddress: CONTRACT_ADDRESS,
        creator: capsule.creator,
        name: capsule.name,
        unlockTime: capsule.unlockTime,
      });
      rememberPassphrase(candidate);
      rememberDecryptedMessage(memoryKey, plaintext);
      setPassphraseInput('');
      setShowPassphrase(false);
    } catch (error) {
      setDecryptError(
        error instanceof Error
          ? error.message
          : 'Could not decrypt this capsule. Check the passphrase and try again.',
      );
    } finally {
      setIsDecrypting(false);
    }
  }

  const errorMessage =
    localError ??
    (writeError
      ? getErrorMessage(writeError)
      : receiptError
        ? getErrorMessage(receiptError)
        : null);

  const status = isOpened
    ? {
        label: 'Opened',
        className: 'border-emerald-300/25 bg-emerald-400/10 text-emerald-200',
        Icon: CheckCircleIcon,
      }
    : isTimeReached
      ? {
          label: 'Ready to open',
          className: 'border-amber-200/30 bg-amber-200/10 text-amber-100',
          Icon: KeyIcon,
        }
      : {
          label: 'Locked',
          className: 'border-white/[0.09] bg-white/[0.04] text-slate-300',
          Icon: LockIcon,
        };

  const StatusIcon = status.Icon;
  const capsuleNumber = capsule.id.toString().padStart(4, '0');
  const unlockLabel = formatLocalDateTime(unlockSeconds, { seconds: false });
  const unlockLabelWithSeconds = formatLocalDateTime(unlockSeconds);

  const cardTone = isOpened
    ? 'border-emerald-300/20'
    : isTimeReached
      ? 'border-amber-200/25 shadow-[0_30px_80px_-42px_rgba(246,207,122,0.45)]'
      : 'border-white/[0.09] hover:border-fuchsia-300/25';

  const topLine = isOpened
    ? 'via-emerald-300/60'
    : isTimeReached
      ? 'via-amber-200/70'
      : 'via-fuchsia-300/50';

  const openButtonLabel = isPending
    ? 'Confirm in your wallet...'
    : isConfirming
      ? 'Opening on Base Sepolia...'
      : hasStake
        ? 'Open capsule & claim stake'
        : 'Open capsule';

  return (
    <article
      className={`relative flex animate-rise flex-col overflow-hidden rounded-[1.75rem] border bg-white/[0.035] p-5 shadow-card backdrop-blur-xl transition duration-300 sm:p-6 ${cardTone}`}
      style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}
    >
      <div
        className={`pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${topLine}`}
        aria-hidden="true"
      />
      <div
        className={`pointer-events-none absolute -right-20 -top-24 h-48 w-48 rounded-full blur-3xl ${
          isOpened ? 'bg-emerald-400/10' : isTimeReached ? 'bg-amber-300/10' : 'bg-violet-500/10'
        }`}
        aria-hidden="true"
      />

      <header className="relative">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Capsule #{capsuleNumber}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${status.className}`}
          >
            <StatusIcon className="h-3 w-3" />
            {status.label}
          </span>
        </div>

        <h3 className="mt-4 break-words font-display text-xl font-semibold leading-snug tracking-tight text-white sm:text-[1.35rem]">
          {capsule.name}
        </h3>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CalendarIcon className="h-3.5 w-3.5 text-fuchsia-200/70" />
            <span>{unlockLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <EthereumIcon className="h-3.5 w-3.5 text-amber-200/80" />
            <span className="font-mono">{hasStake ? stakeLabel : 'No stake'}</span>
          </span>
        </div>
      </header>

      <div className="relative mt-5 flex-1">
        {isOpened ? (
          decryptedMessage !== undefined ? (
            <div className="relative flex h-full min-h-[180px] flex-col overflow-hidden rounded-2xl border border-emerald-300/[0.14] bg-gradient-to-br from-emerald-400/[0.06] via-black/20 to-black/25 p-5 pb-10">
              <div className="relative flex items-center justify-between gap-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/75">
                  Decrypted locally
                </span>
                <button
                  type="button"
                  onClick={() => {
                    forgetDecryptedMessage(memoryKey);
                    setDecryptError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-100 transition hover:border-emerald-200/40 hover:bg-emerald-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70"
                  aria-label="Hide decrypted message"
                >
                  <LockIcon className="h-3 w-3" />
                  Hide
                </button>
              </div>
              <p className="relative mt-3 whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-100">
                {decryptedMessage}
              </p>
              <QuoteIcon
                className="pointer-events-none absolute bottom-3 right-4 h-9 w-9 text-emerald-200/[0.12]"
                aria-hidden="true"
              />
            </div>
          ) : (
            <div className="relative flex min-h-[198px] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl border border-emerald-300/[0.14] bg-gradient-to-br from-emerald-400/[0.05] via-black/20 to-black/25 p-5 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-100">
                <LockIcon className="h-5 w-5" />
              </span>
              <p className="mt-1.5 font-display text-base font-semibold text-emerald-50">
                Message still encrypted
              </p>
              <p className="max-w-[260px] text-xs leading-relaxed text-slate-400">
                The capsule is open on-chain. Enter its passphrase below to decrypt the
                message in this browser.
              </p>
            </div>
          )
        ) : (
          <div
            role="group"
            aria-label={
              isTimeReached
                ? 'Encrypted message. The unlock time has passed; open the capsule on-chain, then decrypt it with your passphrase.'
                : `Encrypted message. Unlocks in ${formatCompactCountdown(countdown)}.`
            }
            className="relative min-h-[198px] overflow-hidden rounded-2xl border border-white/[0.07] bg-black/25 p-5"
          >
            <div className="select-none space-y-3.5 opacity-50 blur-[6px]" aria-hidden="true">
              <div className="h-2.5 w-11/12 rounded-full bg-gradient-to-r from-fuchsia-300/70 via-violet-300/45 to-transparent" />
              <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-violet-300/60 via-fuchsia-300/35 to-transparent" />
              <div className="h-2.5 w-9/12 rounded-full bg-gradient-to-r from-rose-300/55 via-violet-300/35 to-transparent" />
              <div className="h-2.5 w-10/12 rounded-full bg-gradient-to-r from-amber-200/55 via-fuchsia-300/30 to-transparent" />
              <div className="h-2.5 w-6/12 rounded-full bg-gradient-to-r from-fuchsia-300/55 via-violet-300/30 to-transparent" />
              <div className="h-2.5 w-8/12 rounded-full bg-gradient-to-r from-violet-300/50 via-rose-300/30 to-transparent" />
            </div>

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#080515]/55 px-5 text-center backdrop-blur-[2px]">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                  isTimeReached
                    ? 'border-amber-200/30 bg-amber-200/10 text-amber-100'
                    : 'border-white/[0.1] bg-white/[0.05] text-slate-200'
                }`}
              >
                {isTimeReached ? (
                  <LockOpenIcon className="h-5 w-5" />
                ) : (
                  <LockIcon className="h-5 w-5" />
                )}
              </span>

              {isTimeReached ? (
                <>
                  <p className="mt-1.5 font-display text-base font-semibold text-amber-100">
                    Ready to open
                  </p>
                  <p className="max-w-[260px] text-xs leading-relaxed text-slate-300/80">
                    The unlock time has passed. Open the capsule on-chain, then decrypt it
                    with your passphrase.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                    Unlocks in
                  </p>
                  <p className="font-mono text-base font-semibold tabular-nums text-white sm:text-lg">
                    {formatCompactCountdown(countdown)}
                  </p>
                  <p className="max-w-[260px] text-[11px] leading-relaxed text-slate-400">
                    Encrypted on-chain · sealed until {unlockLabelWithSeconds}.
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <footer className="relative mt-5">
        {isOpened ? (
          <>
            {decryptedMessage === undefined && (
              <form onSubmit={handleDecrypt} noValidate className="space-y-3">
                <div>
                  <div className="field-label">
                    <label htmlFor={passphraseFieldId}>Passphrase to decrypt</label>
                    <button
                      type="button"
                      onClick={() => setShowPassphrase((visible) => !visible)}
                      aria-label={showPassphrase ? 'Hide passphrase' : 'Show passphrase'}
                      aria-pressed={showPassphrase}
                      className="rounded-lg text-[11px] font-semibold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
                    >
                      {showPassphrase ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <input
                    id={passphraseFieldId}
                    name={`capsulePassphrase-${capsule.id.toString()}`}
                    type={showPassphrase ? 'text' : 'password'}
                    value={passphraseInput}
                    onChange={(event) => {
                      setPassphraseInput(event.target.value);
                      setDecryptError(null);
                    }}
                    placeholder={
                      rememberedPassphrase
                        ? 'Leave blank to use the remembered passphrase'
                        : 'Enter the capsule passphrase'
                    }
                    maxLength={MAX_PASSPHRASE_LENGTH}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className={`field-input ${decryptError ? 'field-input-error' : ''}`}
                    aria-invalid={Boolean(decryptError)}
                    aria-describedby={`capsule-passphrase-helper-${capsule.id.toString()}`}
                  />
                  <p
                    id={`capsule-passphrase-helper-${capsule.id.toString()}`}
                    className="mt-2 text-[11px] leading-relaxed text-slate-500"
                  >
                    {rememberedPassphrase
                      ? 'A passphrase is remembered for this tab. Leave blank to try it, or type a different one.'
                      : 'Decryption happens in your browser. The passphrase is never sent anywhere.'}
                  </p>
                  {decryptError && (
                    <div
                      role="alert"
                      className="mt-2.5 flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
                    >
                      <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                      <span>{decryptError}</span>
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isDecrypting}
                  className="btn-primary w-full"
                >
                  {isDecrypting ? (
                    <SpinnerIcon className="h-4 w-4" />
                  ) : (
                    <KeyIcon className="h-4 w-4" />
                  )}
                  {isDecrypting ? 'Decrypting in your browser...' : 'Decrypt message'}
                </button>
                <p className="text-center text-[11px] leading-relaxed text-slate-500">
                  A wrong passphrase will not decrypt this capsule. There is no recovery if
                  it is lost.
                </p>
              </form>
            )}

            <div
              className={`${
                decryptedMessage === undefined ? 'mt-4' : ''
              } flex items-start gap-2.5 rounded-2xl border border-emerald-300/15 bg-emerald-400/[0.07] px-4 py-3`}
            >
              <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <div className="min-w-0 text-[13px] leading-relaxed">
                <p className="font-medium text-emerald-100">Capsule opened</p>
                <p className="mt-0.5 text-xs text-emerald-50/65">
                  {hasStake
                    ? `${stakeLabel} returned to your wallet in the same transaction.`
                    : 'No stake was attached.'}
                </p>
                {isSuccess && hash && (
                  <a
                    href={basescanTxUrl(hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-100 underline decoration-emerald-300/40 underline-offset-4 transition hover:text-white"
                  >
                    View transaction
                    <ArrowUpRightIcon className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            {!isTimeReached && (
              <button
                type="button"
                onClick={handleAddReminder}
                className="btn-secondary mb-2.5 w-full py-3 text-xs"
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                Add unlock reminder to calendar
              </button>
            )}

            <button
              type="button"
              onClick={handleOpen}
              disabled={!isTimeReached || !canTransact || busy}
              className={
                isTimeReached && canTransact
                  ? 'btn-primary w-full'
                  : 'inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-5 py-3.5 text-sm font-semibold text-slate-400'
              }
            >
              {busy ? (
                <SpinnerIcon className="h-4 w-4" />
              ) : isTimeReached ? (
                <KeyIcon className="h-4 w-4" />
              ) : (
                <LockIcon className="h-4 w-4" />
              )}
              {isTimeReached ? openButtonLabel : 'Locked until unlock time'}
            </button>

            <p className="mt-2.5 text-center text-[11px] leading-relaxed text-slate-500">
              {isTimeReached
                ? hasStake
                  ? `Opens the capsule and returns ${stakeLabel}. Decryption still needs your passphrase.`
                  : 'No stake attached — opening enables decryption with your passphrase.'
                : `Unlocks in ${formatCompactCountdown(countdown)}. Reminder exports only public capsule details.`}
            </p>

            {isConfirming && hash && (
              <p className="mt-2 text-center text-xs leading-relaxed text-fuchsia-200/80">
                Transaction submitted. Waiting for confirmation.{' '}
                <a
                  href={basescanTxUrl(hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-fuchsia-300/40 underline-offset-4 transition hover:text-white"
                >
                  View on BaseScan
                </a>
              </p>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
              >
                <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                <span>{errorMessage}</span>
              </div>
            )}
          </>
        )}
      </footer>
    </article>
  );
}
