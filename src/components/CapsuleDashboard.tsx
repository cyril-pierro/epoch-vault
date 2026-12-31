import { useMemo } from 'react';
import { useAccount } from 'wagmi';
import { isContractConfigured } from '../config/contract';
import { usePassphrase } from '../context/PassphraseContext';
import { useNow } from '../hooks/useNow';
import { useUserCapsules } from '../hooks/useUserCapsules';
import { getErrorMessage } from '../lib/errors';
import { formatEth } from '../lib/format';
import { unlockTimeToMs } from '../lib/time';
import { CapsuleCard } from './CapsuleCard';
import {
  AlertTriangleIcon,
  CapsuleIcon,
  EthereumIcon,
  KeyIcon,
  LockIcon,
  PlusIcon,
  RefreshIcon,
  SpinnerIcon,
  WalletIcon,
} from './Icons';

interface CapsuleDashboardProps {
  onRequestConnect: () => void;
  isWrongNetwork: boolean;
  isSwitchingNetwork: boolean;
  onSwitchNetwork: () => void;
}

function DashboardSkeleton() {
  return (
    <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div key={item} className="glass-panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-6 w-20 rounded-full" />
          </div>
          <div className="skeleton mt-5 h-6 w-3/4" />
          <div className="mt-4 flex gap-3">
            <div className="skeleton h-3 w-28" />
            <div className="skeleton h-3 w-16" />
          </div>
          <div className="skeleton mt-5 h-48 w-full rounded-2xl" />
          <div className="skeleton mt-5 h-12 w-full rounded-2xl" />
        </div>
      ))}
    </div>
  );
}

export function CapsuleDashboard({
  onRequestConnect,
  isWrongNetwork,
  isSwitchingNetwork,
  onSwitchNetwork,
}: CapsuleDashboardProps) {
  const { isConnected } = useAccount();
  const { hasSensitiveData, lock } = usePassphrase();
  const canRead = isConnected && !isWrongNetwork && isContractConfigured;
  const now = useNow(1000, canRead);
  const { data, isLoading, isError, error, refetch, isFetching } = useUserCapsules();

  const capsules = useMemo(() => {
    if (!data) return [];
    return Array.from(data).sort((a, b) => (a.id > b.id ? -1 : a.id < b.id ? 1 : 0));
  }, [data]);

  const stats = useMemo(() => {
    let locked = 0;
    let ready = 0;
    let unopenedStake = 0n;

    for (const capsule of capsules) {
      const unlockMs = unlockTimeToMs(capsule.unlockTime);
      if (!capsule.isOpened) {
        unopenedStake += capsule.stakedAmount;
        if (now >= unlockMs) ready += 1;
        else locked += 1;
      }
    }

    return { total: capsules.length, locked, ready, unopenedStake };
  }, [capsules, now]);

  const statItems = [
    {
      label: 'Capsules',
      value: String(stats.total),
      Icon: CapsuleIcon,
      tone: 'text-fuchsia-200',
    },
    { label: 'Locked', value: String(stats.locked), Icon: LockIcon, tone: 'text-slate-200' },
    {
      label: 'Ready to open',
      value: String(stats.ready),
      Icon: KeyIcon,
      tone: 'text-amber-200',
    },
    {
      label: 'Still staked',
      value: `${formatEth(stats.unopenedStake)} ETH`,
      Icon: EthereumIcon,
      tone: 'text-amber-200',
    },
  ];

  return (
    <section id="capsules" className="scroll-mt-24 pb-24 pt-6 sm:pb-28">
      <div className="container-page">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Your collection</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              My capsules
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
              Every capsule tied to your wallet. Messages are encrypted on-chain; names,
              unlock times, and stakes remain public.
            </p>
          </div>

          {canRead && (
            <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-auto">
              {hasSensitiveData && (
                <button
                  type="button"
                  onClick={lock}
                  className="btn-secondary px-4 py-2.5 text-xs"
                  aria-label="Clear the remembered passphrase and decrypted messages"
                  title="Clear the remembered passphrase and decrypted messages from this tab"
                >
                  <LockIcon className="h-3.5 w-3.5" />
                  Lock passphrases
                </button>
              )}
              <button
                type="button"
                onClick={() => void refetch()}
                disabled={isFetching}
                className="btn-secondary px-4 py-2.5 text-xs"
                aria-label="Refresh capsules"
              >
                <RefreshIcon className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                {isFetching ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          )}
        </div>

        {!isContractConfigured && (
          <div className="glass-panel mt-8 flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/20 bg-amber-200/[0.08] text-amber-100">
              <AlertTriangleIcon className="h-6 w-6" />
            </span>
            <p className="eyebrow mt-6 text-amber-100/70">Setup needed</p>
            <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
              Connect the contract first
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
              Deploy NewYearTimeCapsule on Base Sepolia, add its address as{' '}
              <code className="font-mono text-xs text-amber-100">VITE_CONTRACT_ADDRESS</code>{' '}
              in <code className="font-mono text-xs text-amber-100">.env</code>, then restart
              the dev server.
            </p>
          </div>
        )}

        {isContractConfigured && !isConnected && (
          <div className="glass-panel mt-8 flex flex-col items-center px-6 py-14 text-center">
            <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/15 text-fuchsia-100">
              <span
                className="absolute inset-0 rounded-2xl border border-fuchsia-300/20"
                aria-hidden="true"
              />
              <WalletIcon className="h-6 w-6" />
            </span>
            <p className="eyebrow mt-6">Your shelf is private</p>
            <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
              Connect to see your capsules
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
              Your capsules and their encrypted payloads live on Base Sepolia, tied to your
              wallet address. Connect the wallet you used to create them.
            </p>
            <button type="button" onClick={onRequestConnect} className="btn-primary mt-6">
              <WalletIcon className="h-4 w-4" />
              Connect Wallet
            </button>
          </div>
        )}

        {isContractConfigured && isConnected && isWrongNetwork && (
          <div className="glass-panel mt-8 flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/20 bg-amber-200/[0.08] text-amber-100">
              <AlertTriangleIcon className="h-6 w-6" />
            </span>
            <p className="eyebrow mt-6 text-amber-100/70">Network check</p>
            <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
              Switch to Base Sepolia
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
              Your wallet is connected to another network. Switch to Base Sepolia (Chain ID
              84532) to load your capsules.
            </p>
            <button
              type="button"
              onClick={onSwitchNetwork}
              disabled={isSwitchingNetwork}
              className="btn-primary mt-6"
            >
              {isSwitchingNetwork ? (
                <SpinnerIcon className="h-4 w-4" />
              ) : (
                <RefreshIcon className="h-4 w-4" />
              )}
              {isSwitchingNetwork ? 'Check your wallet...' : 'Switch to Base Sepolia'}
            </button>
          </div>
        )}

        {canRead && isLoading && <DashboardSkeleton />}

        {canRead && !isLoading && isError && (
          <div className="glass-panel mt-8 flex flex-col items-center px-6 py-14 text-center" role="alert">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/10 text-rose-200">
              <AlertTriangleIcon className="h-6 w-6" />
            </span>
            <p className="eyebrow mt-6 text-rose-200/75">Could not load capsules</p>
            <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
              The network did not answer
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
              {getErrorMessage(error)}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="btn-secondary mt-6"
              disabled={isFetching}
            >
              <RefreshIcon className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
              Try again
            </button>
          </div>
        )}

        {canRead && !isLoading && !isError && capsules.length === 0 && (
          <div className="glass-panel mt-8 flex flex-col items-center overflow-hidden px-6 py-14 text-center sm:py-16">
            <div
              className="pointer-events-none absolute left-1/2 top-0 h-56 w-96 -translate-x-1/2 rounded-full bg-fuchsia-500/10 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative">
              <span className="flex h-16 w-16 items-center justify-center rounded-[1.4rem] border border-fuchsia-300/25 bg-gradient-to-br from-fuchsia-400/15 to-violet-500/10 text-fuchsia-100 shadow-glow">
                <CapsuleIcon className="h-7 w-7" />
              </span>
              <span
                className="absolute -right-2 -top-1 h-2 w-2 rounded-full bg-amber-200 shadow-[0_0_14px_2px_rgba(246,207,122,0.7)]"
                aria-hidden="true"
              />
            </div>
            <p className="eyebrow relative mt-6">An empty shelf</p>
            <h3 className="relative mt-2 max-w-md font-display text-2xl font-semibold tracking-tight text-white sm:text-[1.7rem]">
              Your first capsule is waiting to be written
            </h3>
            <p className="relative mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Name it, encrypt it, and come back when the clock catches up. You can attach a
              testnet stake or keep it completely stake-free.
            </p>
            <a href="#create" className="btn-primary relative mt-6">
              <PlusIcon className="h-4 w-4" />
              Create your first capsule
            </a>
          </div>
        )}

        {canRead && !isLoading && !isError && capsules.length > 0 && (
          <>
            <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {statItems.map(({ label, value, Icon, tone }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3.5 backdrop-blur-sm"
                >
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    <Icon className={`h-3.5 w-3.5 ${tone}`} />
                    {label}
                  </div>
                  <p className="mt-2 break-words font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {capsules.map((capsule, index) => (
                <CapsuleCard
                  key={capsule.id.toString()}
                  capsule={capsule}
                  now={now}
                  canTransact={canRead}
                  index={index}
                />
              ))}
            </div>

            <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-600">
              Unlock status follows your device clock; the smart contract enforces the final
              timestamp on-chain. Decryption uses your passphrase in this tab only. The list
              refreshes automatically every 15 seconds.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
