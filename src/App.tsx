import { useCallback, useState } from 'react';
import { Background } from './components/Background';
import { ConfigBanner, NetworkBanner } from './components/Banners';
import { CapsuleDashboard } from './components/CapsuleDashboard';
import { ConnectWalletModal } from './components/ConnectWalletModal';
import { CreateCapsuleForm } from './components/CreateCapsuleForm';
import { FaucetPanel } from './components/FaucetPanel';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { PrivacyFaqSection } from './components/PrivacyFaqSection';
import { isContractConfigured } from './config/contract';
import { useEnsureBaseSepolia } from './hooks/useEnsureBaseSepolia';

export default function App() {
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const openWalletModal = useCallback(() => setWalletModalOpen(true), []);
  const closeWalletModal = useCallback(() => setWalletModalOpen(false), []);

  const {
    isWrongNetwork,
    switchToBaseSepolia,
    isSwitching,
    switchError,
  } = useEnsureBaseSepolia();

  return (
    <>
      <Background />

      <div className="relative flex min-h-screen flex-col">
        <Header isWrongNetwork={isWrongNetwork} onConnect={openWalletModal} />

        {!isContractConfigured && <ConfigBanner />}

        {isWrongNetwork && (
          <NetworkBanner
            isSwitching={isSwitching}
            error={switchError}
            onSwitch={switchToBaseSepolia}
          />
        )}

        <main className="flex-1">
          <Hero />

          <div className="container-page" aria-hidden="true">
            <div className="h-px bg-gradient-to-r from-transparent via-white/[0.09] to-transparent" />
          </div>

          <section id="create" className="container-page scroll-mt-24 pb-20 pt-16 sm:pb-24 sm:pt-20">
            <div className="mb-8 max-w-2xl">
              <p className="eyebrow">Start sealing</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Create a capsule
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-[15px]">
                Write a private message, choose a passphrase, and pick the exact moment it
                unlocks. Encryption happens in this browser before anything reaches the chain.
                Try the one-minute test lock to watch the whole flow.
              </p>
            </div>

            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.85fr)] lg:gap-7 xl:gap-8">
              <CreateCapsuleForm onRequestConnect={openWalletModal} />
              <div className="lg:sticky lg:top-24">
                <HowItWorks />
              </div>
            </div>
          </section>

          <CapsuleDashboard
            onRequestConnect={openWalletModal}
            isWrongNetwork={isWrongNetwork}
            isSwitchingNetwork={isSwitching}
            onSwitchNetwork={switchToBaseSepolia}
          />

          <FaucetPanel onRequestConnect={openWalletModal} />

          <PrivacyFaqSection />
        </main>

        <Footer />
      </div>

      <ConnectWalletModal open={walletModalOpen} onClose={closeWalletModal} />
    </>
  );
}
